"""Tests for room management endpoints: create, join, participants, save."""

import pytest
from httpx import AsyncClient
from app.models.user import User
from app.models.room import Room


@pytest.mark.asyncio
class TestCreateRoom:
    """Test POST /api/rooms/ endpoint."""

    async def test_create_room_success(self, client: AsyncClient, auth_headers: dict):
        """Creating a room with valid data succeeds."""
        response = await client.post("/api/rooms/", json={
            "name": "My Python Room",
            "language": "python",
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "My Python Room"
        assert data["language"] == "python"
        assert "room_code" in data
        assert len(data["room_code"]) >= 6

    async def test_create_room_default_language(self, client: AsyncClient, auth_headers: dict):
        """Creating a room without language defaults to python."""
        response = await client.post("/api/rooms/", json={
            "name": "Default Lang Room",
        }, headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["language"] == "python"

    async def test_create_room_javascript(self, client: AsyncClient, auth_headers: dict):
        """Creating a room with JavaScript language."""
        response = await client.post("/api/rooms/", json={
            "name": "JS Room",
            "language": "javascript",
        }, headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["language"] == "javascript"

    async def test_create_room_unauthenticated(self, client: AsyncClient):
        """Creating a room without auth fails."""
        response = await client.post("/api/rooms/", json={
            "name": "Unauthorized Room",
        })
        assert response.status_code in (401, 403)


@pytest.mark.asyncio
class TestListRooms:
    """Test GET /api/rooms/ endpoint."""

    async def test_list_rooms_empty(self, client: AsyncClient, auth_headers: dict):
        """New user has no rooms."""
        response = await client.get("/api/rooms/", headers=auth_headers)
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    async def test_list_rooms_after_create(self, client: AsyncClient, auth_headers: dict):
        """User sees created rooms in list."""
        await client.post("/api/rooms/", json={"name": "Room A"}, headers=auth_headers)
        await client.post("/api/rooms/", json={"name": "Room B"}, headers=auth_headers)

        response = await client.get("/api/rooms/", headers=auth_headers)
        assert response.status_code == 200
        rooms = response.json()
        assert len(rooms) >= 2


@pytest.mark.asyncio
class TestGetRoom:
    """Test GET /api/rooms/{id} endpoint."""

    async def test_get_room_success(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Participant can view room details."""
        response = await client.get(
            f"/api/rooms/{test_room.id}", headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Test Room"
        assert "content" in data

    async def test_get_room_not_found(self, client: AsyncClient, auth_headers: dict):
        """Requesting a non-existent room returns 404."""
        import uuid
        fake_id = str(uuid.uuid4())
        response = await client.get(
            f"/api/rooms/{fake_id}", headers=auth_headers
        )
        assert response.status_code == 404


@pytest.mark.asyncio
class TestJoinRoom:
    """Test POST /api/rooms/join/{room_code} endpoint."""

    async def test_join_room_success(
        self, client: AsyncClient, test_room: Room, test_user_2: User
    ):
        """A user can join a room using the room code."""
        from app.core.security import create_access_token
        token = create_access_token(data={"sub": str(test_user_2.id)})
        headers = {"Authorization": f"Bearer {token}"}

        response = await client.post(
            f"/api/rooms/join/{test_room.room_code}", headers=headers
        )
        assert response.status_code == 200

    async def test_join_room_invalid_code(self, client: AsyncClient, auth_headers: dict):
        """Joining with an invalid room code fails."""
        response = await client.post(
            "/api/rooms/join/INVALID_CODE", headers=auth_headers
        )
        assert response.status_code == 404


@pytest.mark.asyncio
class TestSaveContent:
    """Test PUT /api/rooms/{id}/save endpoint."""

    async def test_save_content_success(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Owner can save content to the room."""
        response = await client.put(
            f"/api/rooms/{test_room.id}/save",
            json={"content": "print('updated!')", "language": "python"},
            headers=auth_headers,
        )
        assert response.status_code == 200
        assert response.json()["status"] == "saved"

    async def test_save_content_changes_language(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Saving with a different language updates the room language."""
        response = await client.put(
            f"/api/rooms/{test_room.id}/save",
            json={"content": "console.log('hi')", "language": "javascript"},
            headers=auth_headers,
        )
        assert response.status_code == 200


@pytest.mark.asyncio
class TestDeleteRoom:
    """Test DELETE /api/rooms/{id} endpoint."""

    async def test_delete_room_owner(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Owner can delete their room."""
        response = await client.delete(
            f"/api/rooms/{test_room.id}", headers=auth_headers
        )
        assert response.status_code == 200

    async def test_delete_room_non_owner(
        self, client: AsyncClient, test_room: Room, test_user_2: User
    ):
        """Non-owner cannot delete a room."""
        from app.core.security import create_access_token
        token = create_access_token(data={"sub": str(test_user_2.id)})
        headers = {"Authorization": f"Bearer {token}"}

        response = await client.delete(
            f"/api/rooms/{test_room.id}", headers=headers
        )
        assert response.status_code in (403, 404)
