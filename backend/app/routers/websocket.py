import logging
from uuid import UUID

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_factory
from app.core.security import verify_token
from app.models.document import Document, DocumentCollaborator
from app.models.user import User
from app.services.collaboration import (
    get_content_from_redis,
    manager,
    remove_cursor_from_redis,
    save_content_to_redis,
    save_cursor_to_redis,
)

logger = logging.getLogger(__name__)

router = APIRouter(tags=["WebSocket"])


async def _authenticate_ws(token: str, db: AsyncSession) -> User | None:
    """Authenticate WebSocket connection via JWT token."""
    try:
        payload = verify_token(token)
        user_id = payload.get("sub")
        if not user_id:
            return None
        result = await db.execute(
            select(User).where(User.id == UUID(user_id))
        )
        return result.scalar_one_or_none()
    except Exception:
        return None


async def _check_ws_access(
    document_id: UUID, user_id: UUID, db: AsyncSession
) -> bool:
    """Check if user has access to the document."""
    result = await db.execute(
        select(Document).where(Document.id == document_id)
    )
    document = result.scalar_one_or_none()
    if not document:
        return False

    # Owner always has access
    if document.owner_id == user_id:
        return True

    # Check collaborator
    result = await db.execute(
        select(DocumentCollaborator).where(
            DocumentCollaborator.document_id == document_id,
            DocumentCollaborator.user_id == user_id,
        )
    )
    return result.scalar_one_or_none() is not None


async def _get_document_content(document_id: str, db: AsyncSession) -> str:
    """Get document content from Redis cache or database."""
    # Try Redis first
    content = await get_content_from_redis(document_id)
    if content is not None:
        return content

    # Fallback to database
    result = await db.execute(
        select(Document).where(Document.id == UUID(document_id))
    )
    document = result.scalar_one_or_none()
    if document:
        # Cache in Redis
        await save_content_to_redis(document_id, document.content)
        return document.content
    return ""


async def _save_content_to_db(document_id: str, content: str):
    """Persist document content to the database."""
    async with async_session_factory() as db:
        try:
            result = await db.execute(
                select(Document).where(Document.id == UUID(document_id))
            )
            document = result.scalar_one_or_none()
            if document:
                document.content = content
                await db.commit()
        except Exception as e:
            await db.rollback()
            logger.error(f"Failed to save content to DB: {e}")


@router.websocket("/ws/{document_id}")
async def websocket_endpoint(websocket: WebSocket, document_id: str, token: str = ""):
    """WebSocket endpoint for real-time collaborative editing."""
    if not token:
        await websocket.close(code=4001, reason="Missing authentication token")
        return

    async with async_session_factory() as db:
        # Authenticate
        user = await _authenticate_ws(token, db)
        if not user:
            await websocket.close(code=4001, reason="Invalid authentication token")
            return

        # Check access
        try:
            doc_uuid = UUID(document_id)
        except ValueError:
            await websocket.close(code=4002, reason="Invalid document ID")
            return

        has_access = await _check_ws_access(doc_uuid, user.id, db)
        if not has_access:
            await websocket.close(code=4003, reason="Access denied")
            return

        user_id_str = str(user.id)
        username = user.username

    # Connect
    await manager.connect(document_id, user_id_str, username, websocket)

    try:
        # Send current document content to the new user
        async with async_session_factory() as db:
            content = await _get_document_content(document_id, db)

        await manager.send_to_user(
            document_id,
            user_id_str,
            {
                "type": "full_sync",
                "content": content,
                "active_users": manager.get_active_users(document_id),
            },
        )

        # Broadcast that a new user joined
        await manager.broadcast_to_document(
            document_id,
            {
                "type": "user_joined",
                "user_id": user_id_str,
                "username": username,
                "active_users": manager.get_active_users(document_id),
            },
            exclude_user=user_id_str,
        )

        # Listen for messages
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")

            if msg_type == "code_change":
                # Broadcast the change to other users
                await manager.broadcast_to_document(
                    document_id,
                    {
                        "type": "code_change",
                        "user_id": user_id_str,
                        "username": username,
                        "changes": data.get("changes"),
                        "full_content": data.get("full_content"),
                    },
                    exclude_user=user_id_str,
                )

                # Cache updated content in Redis
                full_content = data.get("full_content")
                if full_content is not None:
                    await save_content_to_redis(document_id, full_content)

            elif msg_type == "cursor_move":
                await save_cursor_to_redis(
                    document_id,
                    user_id_str,
                    {
                        "lineNumber": data.get("lineNumber"),
                        "column": data.get("column"),
                        "username": username,
                    },
                )
                await manager.broadcast_to_document(
                    document_id,
                    {
                        "type": "cursor_move",
                        "user_id": user_id_str,
                        "username": username,
                        "lineNumber": data.get("lineNumber"),
                        "column": data.get("column"),
                    },
                    exclude_user=user_id_str,
                )

            elif msg_type == "save":
                # Persist to database on explicit save
                full_content = data.get("full_content", "")
                await _save_content_to_db(document_id, full_content)
                await manager.send_to_user(
                    document_id,
                    user_id_str,
                    {"type": "save_ack", "status": "saved"},
                )

    except WebSocketDisconnect:
        logger.info(f"User {username} disconnected from document {document_id}")
    except Exception as e:
        logger.error(f"WebSocket error for user {username}: {e}")
    finally:
        # Clean up
        manager.disconnect(document_id, user_id_str)
        await remove_cursor_from_redis(document_id, user_id_str)

        # Save latest content to DB on disconnect
        cached_content = await get_content_from_redis(document_id)
        if cached_content is not None:
            await _save_content_to_db(document_id, cached_content)

        # Notify others
        await manager.broadcast_to_document(
            document_id,
            {
                "type": "user_left",
                "user_id": user_id_str,
                "username": username,
                "active_users": manager.get_active_users(document_id),
            },
        )
