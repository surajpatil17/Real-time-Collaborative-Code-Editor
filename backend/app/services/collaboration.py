import json
import logging
from typing import Optional

from fastapi import WebSocket

from app.core.redis import get_redis

logger = logging.getLogger(__name__)


class RoomConnectionManager:
    """Manages WebSocket connections for coding rooms."""

    COLORS = [
        "#58a6ff", "#3fb950", "#d29922", "#f85149", "#bc8cff",
        "#f778ba", "#ff9bce", "#79c0ff", "#56d364", "#e3b341",
    ]

    def __init__(self):
        # room_id -> {user_id: {"websocket": ws, "username": str, "color": str}}
        self.active_connections: dict[str, dict[str, dict]] = {}

    def _assign_color(self, room_id: str, user_id: str) -> str:
        """Assign a consistent color to each user in a room."""
        if room_id not in self.active_connections:
            return self.COLORS[0]
        idx = len(self.active_connections[room_id]) % len(self.COLORS)
        return self.COLORS[idx]

    async def connect(
        self, room_id: str, user_id: str, username: str, websocket: WebSocket
    ):
        """Accept WebSocket and add user to room."""
        await websocket.accept()
        color = self._assign_color(room_id, user_id)
        if room_id not in self.active_connections:
            self.active_connections[room_id] = {}
        self.active_connections[room_id][user_id] = {
            "websocket": websocket,
            "username": username,
            "color": color,
        }
        logger.info(f"User {username} ({user_id}) connected to room {room_id}")

    def disconnect(self, room_id: str, user_id: str):
        """Remove user from room."""
        if room_id in self.active_connections:
            self.active_connections[room_id].pop(user_id, None)
            if not self.active_connections[room_id]:
                del self.active_connections[room_id]

    async def broadcast_to_room(
        self,
        room_id: str,
        message: dict,
        exclude_user: Optional[str] = None,
    ):
        """Send message to all users in room except excluded."""
        if room_id not in self.active_connections:
            return

        disconnected = []
        for user_id, conn_info in self.active_connections[room_id].items():
            if user_id == exclude_user:
                continue
            try:
                await conn_info["websocket"].send_json(message)
            except Exception:
                disconnected.append(user_id)

        for uid in disconnected:
            self.disconnect(room_id, uid)

    def get_active_users(self, room_id: str) -> list[dict]:
        """Return list of {user_id, username, color} for connected users."""
        if room_id not in self.active_connections:
            return []
        return [
            {
                "user_id": uid,
                "username": info["username"],
                "color": info["color"],
            }
            for uid, info in self.active_connections[room_id].items()
        ]

    def get_user_color(self, room_id: str, user_id: str) -> str:
        """Get the assigned color for a user in a room."""
        if (
            room_id in self.active_connections
            and user_id in self.active_connections[room_id]
        ):
            return self.active_connections[room_id][user_id]["color"]
        return self.COLORS[0]

    async def send_to_user(self, room_id: str, user_id: str, message: dict):
        """Send message to a specific user."""
        if (
            room_id in self.active_connections
            and user_id in self.active_connections[room_id]
        ):
            try:
                ws = self.active_connections[room_id][user_id]["websocket"]
                await ws.send_json(message)
            except Exception:
                self.disconnect(room_id, user_id)


# --- Redis helpers for room content caching ---

async def save_room_content_to_redis(room_id: str, content: str):
    """Cache room code content in Redis."""
    redis = await get_redis()
    await redis.set(f"room:{room_id}:content", content, ex=3600)


async def get_room_content_from_redis(room_id: str) -> Optional[str]:
    """Get cached room code content from Redis."""
    redis = await get_redis()
    return await redis.get(f"room:{room_id}:content")


# --- Redis helpers for user presence ---

async def set_user_presence(room_id: str, user_id: str, username: str):
    """Mark a user as online in a room."""
    redis = await get_redis()
    await redis.hset(f"room:{room_id}:presence", user_id, username)
    await redis.expire(f"room:{room_id}:presence", 3600)


async def remove_user_presence(room_id: str, user_id: str):
    """Remove a user's online status from a room."""
    redis = await get_redis()
    await redis.hdel(f"room:{room_id}:presence", user_id)


async def get_online_users(room_id: str) -> list[str]:
    """Get list of online user IDs in a room."""
    redis = await get_redis()
    presence = await redis.hgetall(f"room:{room_id}:presence")
    return list(presence.keys())


# --- Redis helpers for cursor positions ---

async def save_cursor_to_redis(room_id: str, user_id: str, cursor_data: dict):
    """Save user cursor position in Redis."""
    redis = await get_redis()
    await redis.hset(f"room:{room_id}:cursors", user_id, json.dumps(cursor_data))
    await redis.expire(f"room:{room_id}:cursors", 3600)


async def remove_cursor_from_redis(room_id: str, user_id: str):
    """Remove user cursor from Redis."""
    redis = await get_redis()
    await redis.hdel(f"room:{room_id}:cursors", user_id)


# Singleton manager instance
manager = RoomConnectionManager()
