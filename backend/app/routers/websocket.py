import logging
from datetime import datetime, timezone
from uuid import UUID

# pyrefly: ignore[missing-import]
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
# pyrefly: ignore[missing-import]
from sqlalchemy import select
# pyrefly: ignore[missing-import]
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_factory
from app.core.security import verify_token
from app.models.room import Room, RoomParticipant
from app.models.user import User
from app.models.chat_message import ChatMessage
from app.services.collaboration import (
    get_room_content_from_redis,
    manager,
    remove_cursor_from_redis,
    remove_user_presence,
    save_cursor_to_redis,
    save_room_content_to_redis,
    set_user_presence,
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


async def _check_room_access(
    room_id: UUID, user_id: UUID, db: AsyncSession
) -> bool:
    """Check if user is a participant of the room."""
    result = await db.execute(
        select(Room).where(Room.id == room_id, Room.is_active == True)
    )
    room = result.scalar_one_or_none()
    if not room:
        return False

    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.user_id == user_id,
            RoomParticipant.status == "approved",
        )
    )
    return result.scalar_one_or_none() is not None


async def _get_room_content(room_id: str, db: AsyncSession) -> tuple[str, str]:
    """Get room content and language from Redis cache or database."""
    content = await get_room_content_from_redis(room_id)
    if content is not None:
        result = await db.execute(
            select(Room).where(Room.id == UUID(room_id))
        )
        room = result.scalar_one_or_none()
        language = room.language if room else "python"
        return content, language

    result = await db.execute(
        select(Room).where(Room.id == UUID(room_id))
    )
    room = result.scalar_one_or_none()
    if room:
        await save_room_content_to_redis(room_id, room.content)
        return room.content, room.language
    return "", "python"


async def _save_content_to_db(room_id: str, content: str):
    """Persist room content to the database."""
    async with async_session_factory() as db:
        try:
            result = await db.execute(
                select(Room).where(Room.id == UUID(room_id))
            )
            room = result.scalar_one_or_none()
            if room:
                room.content = content
                await db.commit()
        except Exception as e:
            await db.rollback()
            logger.error(f"Failed to save content to DB: {e}")


@router.websocket("/ws/room/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str, token: str = ""):
    """WebSocket endpoint for real-time collaborative coding in a room."""
    if not token:
        await websocket.close(code=4001, reason="Missing authentication token")
        return

    async with async_session_factory() as db:
        # Authenticate
        user = await _authenticate_ws(token, db)
        if not user:
            await websocket.close(code=4001, reason="Invalid authentication token")
            return

        # Check room access
        try:
            room_uuid = UUID(room_id)
        except ValueError:
            await websocket.close(code=4002, reason="Invalid room ID")
            return

        has_access = await _check_room_access(room_uuid, user.id, db)
        if not has_access:
            await websocket.close(code=4003, reason="Access denied — not a room participant")
            return

        user_id_str = str(user.id)
        username = user.username

    # Connect to room
    await manager.connect(room_id, user_id_str, username, websocket)
    await set_user_presence(room_id, user_id_str, username)

    try:
        # Send current room content to the new user
        async with async_session_factory() as db:
            content, language = await _get_room_content(room_id, db)

        user_color = manager.get_user_color(room_id, user_id_str)

        await manager.send_to_user(
            room_id,
            user_id_str,
            {
                "type": "full_sync",
                "content": content,
                "language": language,
                "active_users": manager.get_active_users(room_id),
                "user_info": {
                    "user_id": user_id_str,
                    "username": username,
                    "color": user_color,
                },
            },
        )

        # Broadcast that a new user joined
        await manager.broadcast_to_room(
            room_id,
            {
                "type": "user_joined",
                "user_id": user_id_str,
                "username": username,
                "color": user_color,
                "active_users": manager.get_active_users(room_id),
            },
            exclude_user=user_id_str,
        )

        # Listen for messages
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")

            # Code sync is handled by the Yjs CRDT endpoint at /ws/yjs/{room_id}
            # This metadata WebSocket handles presence, cursors, language, save, chat

            if msg_type == "cursor_move":
                await save_cursor_to_redis(
                    room_id,
                    user_id_str,
                    {
                        "lineNumber": data.get("lineNumber"),
                        "column": data.get("column"),
                        "username": username,
                    },
                )
                await manager.broadcast_to_room(
                    room_id,
                    {
                        "type": "cursor_move",
                        "user_id": user_id_str,
                        "username": username,
                        "color": manager.get_user_color(room_id, user_id_str),
                        "lineNumber": data.get("lineNumber"),
                        "column": data.get("column"),
                    },
                    exclude_user=user_id_str,
                )

            elif msg_type == "language_change":
                new_language = data.get("language", "python")
                await manager.broadcast_to_room(
                    room_id,
                    {
                        "type": "language_change",
                        "user_id": user_id_str,
                        "username": username,
                        "language": new_language,
                    },
                    exclude_user=user_id_str,
                )

            elif msg_type == "save":
                content = data.get("content", "")
                await _save_content_to_db(room_id, content)
                await save_room_content_to_redis(room_id, content)
                await manager.send_to_user(
                    room_id,
                    user_id_str,
                    {"type": "save_ack", "status": "saved"},
                )

            elif msg_type == "chat":
                chat_text = data.get("message", "")
                timestamp = datetime.now(timezone.utc).isoformat()

                # Save chat message to PostgreSQL
                async with async_session_factory() as chat_db:
                    try:
                        chat_msg = ChatMessage(
                            room_id=UUID(room_id),
                            user_id=UUID(user_id_str),
                            message=chat_text,
                        )
                        chat_db.add(chat_msg)
                        await chat_db.commit()
                    except Exception as e:
                        await chat_db.rollback()
                        logger.error(f"Failed to save chat message: {e}")

                await manager.broadcast_to_room(
                    room_id,
                    {
                        "type": "chat",
                        "user_id": user_id_str,
                        "username": username,
                        "message": chat_text,
                        "color": manager.get_user_color(room_id, user_id_str),
                        "timestamp": timestamp,
                    },
                )

    except WebSocketDisconnect:
        logger.info(f"User {username} disconnected from room {room_id}")
    except Exception as e:
        logger.error(f"WebSocket error for user {username} in room {room_id}: {e}")
    finally:
        # Clean up
        manager.disconnect(room_id, user_id_str)
        await remove_user_presence(room_id, user_id_str)
        await remove_cursor_from_redis(room_id, user_id_str)

        # Save latest content to DB on disconnect
        cached_content = await get_room_content_from_redis(room_id)
        if cached_content is not None:
            await _save_content_to_db(room_id, cached_content)

        # Notify others
        await manager.broadcast_to_room(
            room_id,
            {
                "type": "user_left",
                "user_id": user_id_str,
                "username": username,
                "active_users": manager.get_active_users(room_id),
            },
        )
