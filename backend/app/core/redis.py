import asyncio
import logging
import time
from typing import Any

# pyrefly: ignore[missing-import]
import redis.asyncio as aioredis

from app.core.config import settings

logger = logging.getLogger(__name__)


class InMemoryPubSub:
    """In-memory Pub/Sub fallback matching the subset of redis.asyncio PubSub used by the app."""

    def __init__(self, store: "InMemoryRedis"):
        self._store = store
        self._channels: set[str] = set()
        self._queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue()

    async def subscribe(self, *channels: str):
        for channel in channels:
            self._channels.add(channel)
            self._store._subscribers.setdefault(channel, set()).add(self)

    async def unsubscribe(self, *channels: str):
        targets = channels if channels else tuple(self._channels)
        for channel in targets:
            self._channels.discard(channel)
            subs = self._store._subscribers.get(channel)
            if subs:
                subs.discard(self)
                if not subs:
                    self._store._subscribers.pop(channel, None)

    async def get_message(
        self, ignore_subscribe_messages: bool = True, timeout: float = 1.0
    ) -> dict[str, Any] | None:
        try:
            return await asyncio.wait_for(self._queue.get(), timeout=timeout)
        except asyncio.TimeoutError:
            return None

    async def close(self):
        await self.unsubscribe()


class InMemoryRedis:
    """In-memory fallback for Redis when no Redis server is reachable."""

    def __init__(self):
        self._values: dict[str, str] = {}
        self._hashes: dict[str, dict[str, str]] = {}
        self._expiry: dict[str, float] = {}
        self._subscribers: dict[str, set[InMemoryPubSub]] = {}

    def _purge_if_expired(self, key: str):
        expires_at = self._expiry.get(key)
        if expires_at is not None and time.monotonic() >= expires_at:
            self._values.pop(key, None)
            self._hashes.pop(key, None)
            self._expiry.pop(key, None)

    async def ping(self) -> bool:
        return True

    async def get(self, key: str) -> str | None:
        self._purge_if_expired(key)
        return self._values.get(key)

    async def set(self, key: str, value: str, ex: int | None = None):
        self._values[key] = str(value)
        if ex is not None:
            self._expiry[key] = time.monotonic() + ex
        else:
            self._expiry.pop(key, None)

    async def delete(self, *keys: str):
        for key in keys:
            self._values.pop(key, None)
            self._hashes.pop(key, None)
            self._expiry.pop(key, None)

    async def hset(
        self,
        name: str,
        key: str | None = None,
        value: str | None = None,
        mapping: dict[str, str] | None = None,
    ):
        self._purge_if_expired(name)
        bucket = self._hashes.setdefault(name, {})
        if key is not None and value is not None:
            bucket[str(key)] = str(value)
        if mapping:
            for k, v in mapping.items():
                bucket[str(k)] = str(v)

    async def hdel(self, name: str, *keys: str):
        self._purge_if_expired(name)
        bucket = self._hashes.get(name)
        if not bucket:
            return 0
        removed = 0
        for key in keys:
            if bucket.pop(str(key), None) is not None:
                removed += 1
        return removed

    async def hgetall(self, name: str) -> dict[str, str]:
        self._purge_if_expired(name)
        return dict(self._hashes.get(name, {}))

    async def expire(self, name: str, seconds: int) -> bool:
        self._purge_if_expired(name)
        if name in self._values or name in self._hashes:
            self._expiry[name] = time.monotonic() + seconds
            return True
        return False

    async def publish(self, channel: str, message: str) -> int:
        subs = list(self._subscribers.get(channel, ()))
        for sub in subs:
            await sub._queue.put(
                {"type": "message", "channel": channel, "data": message}
            )
        return len(subs)

    def pubsub(self) -> InMemoryPubSub:
        return InMemoryPubSub(self)

    async def close(self):
        self._values.clear()
        self._hashes.clear()
        self._expiry.clear()
        self._subscribers.clear()


redis_client: aioredis.Redis | InMemoryRedis | None = None


async def init_redis() -> aioredis.Redis | InMemoryRedis:
    """Connect to Redis if available, otherwise fall back to an in-memory store."""
    global redis_client
    client = aioredis.from_url(
        settings.REDIS_URL,
        encoding="utf-8",
        decode_responses=True,
        socket_connect_timeout=1.5,
    )
    try:
        await client.ping()
        redis_client = client
    except Exception as exc:
        logger.warning(
            "Redis unavailable at %s (%s); using in-memory fallback",
            settings.REDIS_URL,
            exc,
        )
        try:
            await client.close()
        except Exception:
            pass
        redis_client = InMemoryRedis()
    return redis_client


async def get_redis() -> aioredis.Redis | InMemoryRedis:
    if redis_client is None:
        return await init_redis()
    return redis_client


async def close_redis():
    global redis_client
    if redis_client:
        await redis_client.close()
        redis_client = None
