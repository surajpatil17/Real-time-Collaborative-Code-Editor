"""Tests for chat history endpoint."""

import pytest
from httpx import AsyncClient
from app.models.room import Room
from app.models.chat_message import ChatMessage


@pytest.mark.asyncio
class TestChatHistory:
    """Test GET /api/rooms/{room_id}/chat endpoint."""

    async def test_get_chat_history_empty(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Room with no messages returns empty list."""
        response = await client.get(
            f"/api/rooms/{test_room.id}/chat", headers=auth_headers
        )
        assert response.status_code == 200
        assert response.json() == []

    async def test_get_chat_history_with_messages(
        self, client: AsyncClient, auth_headers: dict, test_room: Room,
        test_chat_messages: list[ChatMessage],
    ):
        """Room with messages returns them in chronological order."""
        response = await client.get(
            f"/api/rooms/{test_room.id}/chat", headers=auth_headers
        )
        assert response.status_code == 200
        messages = response.json()
        assert len(messages) == 5
        assert messages[0]["message"] == "Test message 1"
        assert messages[4]["message"] == "Test message 5"
        # Each message should have username and timestamp
        for msg in messages:
            assert "username" in msg
            assert "timestamp" in msg

    async def test_get_chat_history_with_limit(
        self, client: AsyncClient, auth_headers: dict, test_room: Room,
        test_chat_messages: list[ChatMessage],
    ):
        """Limit parameter restricts number of messages returned."""
        response = await client.get(
            f"/api/rooms/{test_room.id}/chat?limit=3", headers=auth_headers
        )
        assert response.status_code == 200
        messages = response.json()
        assert len(messages) == 3

    async def test_get_chat_history_unauthenticated(
        self, client: AsyncClient, test_room: Room
    ):
        """Chat history without auth fails."""
        response = await client.get(f"/api/rooms/{test_room.id}/chat")
        assert response.status_code in (401, 403)
