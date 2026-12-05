import logging
from uuid import UUID

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select

from app.core.database import async_session_factory
from app.core.security import verify_token
from app.models.room import Room, RoomParticipant
from app.models.user import User
from app.services.yjs_server import yjs_server
from app.services.pubsub import pubsub_manager, INSTANCE_ID

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Yjs WebSocket"])


async def _authenticate(token: str) -> dict | None:
    """Authenticate via JWT and return user info."""
    try:
        payload = verify_token(token)
        user_id = payload.get("sub")
        if not user_id:
            return None

        async with async_session_factory() as db:
            result = await db.execute(
                select(User).where(User.id == UUID(user_id))
            )
            user = result.scalar_one_or_none()
            if not user:
                return None
            return {"id": str(user.id), "username": user.username}
    except Exception:
        return None


async def _check_access(room_id: str, user_id: str) -> bool:
    """Check if user is a participant of the room."""
    async with async_session_factory() as db:
        try:
            room_uuid = UUID(room_id)
            user_uuid = UUID(user_id)
        except ValueError:
            return False

        result = await db.execute(
            select(Room).where(Room.id == room_uuid, Room.is_active == True)
        )
        if not result.scalar_one_or_none():
            return False

        result = await db.execute(
            select(RoomParticipant).where(
                RoomParticipant.room_id == room_uuid,
                RoomParticipant.user_id == user_uuid,
            )
        )
        return result.scalar_one_or_none() is not None


async def _get_initial_content(room_id: str) -> str:
    """Load room content from database."""
    async with async_session_factory() as db:
        result = await db.execute(
            select(Room).where(Room.id == UUID(room_id))
        )
        room = result.scalar_one_or_none()
        return room.content if room else ""


async def _save_content_to_db(room_id: str, content: str):
    """Persist content to PostgreSQL."""
    async with async_session_factory() as db:
        try:
            result = await db.execute(
                select(Room).where(Room.id == UUID(room_id))
            )
            room = result.scalar_one_or_none()
            if room:
                room.content = content
                await db.commit()
                logger.info(f"[Yjs] Saved room {room_id} content to DB ({len(content)} chars)")
        except Exception as e:
            await db.rollback()
            logger.error(f"[Yjs] DB save error: {e}")


@router.websocket("/ws/yjs/{room_id}")
async def yjs_websocket_endpoint(websocket: WebSocket, room_id: str, token: str = ""):
    """Yjs CRDT synchronization endpoint.

    Handles the binary Yjs sync protocol:
    - Sync Step 1: Exchange state vectors
    - Sync Step 2: Exchange diffs
    - Sync Update: Incremental CRDT updates
    - Awareness: Cursor positions and user presence
    """
    # Authenticate
    if not token:
        await websocket.close(code=4001, reason="Missing token")
        return

    user_info = await _authenticate(token)
    if not user_info:
        await websocket.close(code=4001, reason="Invalid token")
        return

    # Check room access
    has_access = await _check_access(room_id, user_info["id"])
    if not has_access:
        await websocket.close(code=4003, reason="Not a participant")
        return

    # Get or create Yjs document for this room
    yjs_doc = yjs_server.get_or_create(room_id)

    # Initialize with DB content if first connection
    if not yjs_doc._initialized:
        initial_content = await _get_initial_content(room_id)
        yjs_doc.initialize_content(initial_content)

    # Accept WebSocket and perform initial sync
    await websocket.accept()
    await yjs_doc.add_connection(user_info["id"], websocket)

    logger.info(
        f"[Yjs] {user_info['username']} connected to room {room_id} "
        f"({yjs_doc.connection_count} clients)"
    )

    try:
        # Main message loop — receive binary Yjs protocol messages
        while True:
            data = await websocket.receive_bytes()
            await yjs_doc.handle_message(user_info["id"], data)

            # Publish updates to Redis for multi-instance sync
            try:
                await pubsub_manager.publish_update(room_id, data, INSTANCE_ID)
            except Exception:
                pass  # Non-critical: pub/sub failure shouldn't break editing

    except WebSocketDisconnect:
        logger.info(f"[Yjs] {user_info['username']} disconnected from room {room_id}")
    except Exception as e:
        logger.error(f"[Yjs] Error for {user_info['username']} in room {room_id}: {e}")
    finally:
        # Cleanup
        yjs_doc.remove_connection(user_info["id"])

        # Persist content to DB on disconnect
        try:
            content = yjs_doc.get_content()
            if content:
                await _save_content_to_db(room_id, content)
        except Exception as e:
            logger.error(f"[Yjs] Save on disconnect error: {e}")

        # Cleanup empty rooms
        if yjs_doc.connection_count == 0:
            yjs_server.cleanup_room(room_id)

        remaining = yjs_doc.connection_count if yjs_server.get_document(room_id) else 0
        logger.info(f"[Yjs] Room {room_id}: {remaining} clients remaining")
