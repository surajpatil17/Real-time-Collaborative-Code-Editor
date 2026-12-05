import asyncio
import json
import logging
import uuid
from typing import Callable, Dict, Optional

from app.core.redis import get_redis

logger = logging.getLogger(__name__)


class PubSubManager:
    """Redis Pub/Sub for cross-instance communication.

    Architecture:
        React Clients
        /          \\
     User A       User B
        |            |
    FastAPI 1    FastAPI 2
        |            |
        +--- Redis --+
              |
          PostgreSQL

    When a Yjs update arrives at one FastAPI instance,
    it publishes to Redis. Other instances subscribe and
    apply the update to their local Yjs documents.
    """

    def __init__(self):
        self._subscriptions: Dict[str, asyncio.Task] = {}
        self._handlers: Dict[str, Callable] = {}
        self._pubsub = None
        self._running = False

    async def start(self):
        """Initialize the pub/sub listener."""
        redis = await get_redis()
        self._pubsub = redis.pubsub()
        self._running = True
        logger.info("[PubSub] Manager started")

    async def stop(self):
        """Stop the pub/sub listener."""
        self._running = False
        if self._pubsub:
            await self._pubsub.unsubscribe()
            await self._pubsub.close()
        for task in self._subscriptions.values():
            task.cancel()
        self._subscriptions.clear()
        logger.info("[PubSub] Manager stopped")

    async def subscribe_room(self, room_id: str, handler: Callable):
        """Subscribe to updates for a room."""
        channel = f"room:{room_id}:yjs_updates"
        self._handlers[channel] = handler

        if self._pubsub:
            await self._pubsub.subscribe(channel)

            if channel not in self._subscriptions:
                task = asyncio.create_task(self._listen(channel))
                self._subscriptions[channel] = task

        logger.info(f"[PubSub] Subscribed to {channel}")

    async def unsubscribe_room(self, room_id: str):
        """Unsubscribe from room updates."""
        channel = f"room:{room_id}:yjs_updates"
        self._handlers.pop(channel, None)

        if self._pubsub:
            await self._pubsub.unsubscribe(channel)

        task = self._subscriptions.pop(channel, None)
        if task:
            task.cancel()

    async def publish_update(self, room_id: str, update_data: bytes, source_instance: str):
        """Publish a Yjs update to other instances."""
        redis = await get_redis()
        channel = f"room:{room_id}:yjs_updates"
        message = json.dumps({
            "source": source_instance,
            "update": update_data.hex(),  # Binary as hex string
        })
        await redis.publish(channel, message)

    async def _listen(self, channel: str):
        """Listen for messages on a channel."""
        try:
            while self._running and self._pubsub:
                message = await self._pubsub.get_message(
                    ignore_subscribe_messages=True, timeout=1.0
                )
                if message and message["type"] == "message":
                    handler = self._handlers.get(channel)
                    if handler:
                        try:
                            data = json.loads(message["data"])
                            update_bytes = bytes.fromhex(data["update"])
                            await handler(update_bytes, data.get("source", ""))
                        except Exception as e:
                            logger.error(f"[PubSub] Handler error: {e}")
        except asyncio.CancelledError:
            pass
        except Exception as e:
            logger.error(f"[PubSub] Listen error on {channel}: {e}")


# Singleton
pubsub_manager = PubSubManager()

# Instance identifier (unique per process)
INSTANCE_ID = str(uuid.uuid4())[:8]
