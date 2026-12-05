import json
import logging
from typing import Optional

from fastapi import WebSocket

from app.core.redis import get_redis

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages WebSocket connections for real-time collaboration."""

    def __init__(self):
        # document_id -> {user_id: {"websocket": ws, "username": str}}
        self.active_connections: dict[str, dict[str, dict]] = {}

    async def connect(
        self, document_id: str, user_id: str, username: str, websocket: WebSocket
    ):
        await websocket.accept()
        if document_id not in self.active_connections:
            self.active_connections[document_id] = {}
        self.active_connections[document_id][user_id] = {
            "websocket": websocket,
            "username": username,
        }
        logger.info(f"User {username} ({user_id}) connected to document {document_id}")

    def disconnect(self, document_id: str, user_id: str):
        if document_id in self.active_connections:
            self.active_connections[document_id].pop(user_id, None)
            if not self.active_connections[document_id]:
                del self.active_connections[document_id]

    async def broadcast_to_document(
        self,
        document_id: str,
        message: dict,
        exclude_user: Optional[str] = None,
    ):
        if document_id not in self.active_connections:
            return

        disconnected = []
        for user_id, conn_info in self.active_connections[document_id].items():
            if user_id == exclude_user:
                continue
            try:
                await conn_info["websocket"].send_json(message)
            except Exception:
                disconnected.append(user_id)

        # Clean up broken connections
        for uid in disconnected:
            self.disconnect(document_id, uid)

    def get_active_users(self, document_id: str) -> list[dict]:
        if document_id not in self.active_connections:
            return []
        return [
            {"user_id": uid, "username": info["username"]}
            for uid, info in self.active_connections[document_id].items()
        ]

    async def send_to_user(
        self, document_id: str, user_id: str, message: dict
    ):
        if (
            document_id in self.active_connections
            and user_id in self.active_connections[document_id]
        ):
            try:
                ws = self.active_connections[document_id][user_id]["websocket"]
                await ws.send_json(message)
            except Exception:
                self.disconnect(document_id, user_id)


# Redis helper functions for document content caching

async def save_content_to_redis(document_id: str, content: str):
    """Cache document content in Redis."""
    redis = await get_redis()
    await redis.set(f"doc:{document_id}:content", content, ex=3600)  # 1 hour TTL


async def get_content_from_redis(document_id: str) -> Optional[str]:
    """Get cached document content from Redis."""
    redis = await get_redis()
    return await redis.get(f"doc:{document_id}:content")


async def save_cursor_to_redis(document_id: str, user_id: str, cursor_data: dict):
    """Save user cursor position in Redis."""
    redis = await get_redis()
    await redis.hset(
        f"doc:{document_id}:cursors",
        user_id,
        json.dumps(cursor_data),
    )
    await redis.expire(f"doc:{document_id}:cursors", 3600)


async def remove_cursor_from_redis(document_id: str, user_id: str):
    """Remove user cursor from Redis."""
    redis = await get_redis()
    await redis.hdel(f"doc:{document_id}:cursors", user_id)


# Singleton manager instance
manager = ConnectionManager()
