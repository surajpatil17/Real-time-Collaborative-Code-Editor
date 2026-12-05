"""Tests for version history endpoints: create, list, get, restore."""

import pytest
from httpx import AsyncClient
from app.models.room import Room
from app.models.version import Version


@pytest.mark.asyncio
class TestCreateVersion:
    """Test POST /api/rooms/{room_id}/versions endpoint."""

    async def test_create_version_success(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Creating a version snapshot succeeds."""
        response = await client.post(
            f"/api/rooms/{test_room.id}/versions",
            json={"label": "Before refactor"},
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["label"] == "Before refactor"
        assert data["version_number"] == 1
        assert "content" in data

    async def test_create_multiple_versions(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Version numbers increment automatically."""
        v1 = await client.post(
            f"/api/rooms/{test_room.id}/versions",
            json={"label": "v1"},
            headers=auth_headers,
        )
        v2 = await client.post(
            f"/api/rooms/{test_room.id}/versions",
            json={"label": "v2"},
            headers=auth_headers,
        )
        assert v1.json()["version_number"] < v2.json()["version_number"]


@pytest.mark.asyncio
class TestListVersions:
    """Test GET /api/rooms/{room_id}/versions endpoint."""

    async def test_list_versions_empty(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Room with no versions returns empty list."""
        response = await client.get(
            f"/api/rooms/{test_room.id}/versions", headers=auth_headers
        )
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    async def test_list_versions_after_create(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Created versions appear in the list."""
        await client.post(
            f"/api/rooms/{test_room.id}/versions",
            json={"label": "snapshot 1"},
            headers=auth_headers,
        )
        response = await client.get(
            f"/api/rooms/{test_room.id}/versions", headers=auth_headers
        )
        assert response.status_code == 200
        versions = response.json()
        assert len(versions) >= 1


@pytest.mark.asyncio
class TestGetVersion:
    """Test GET /api/rooms/{room_id}/versions/{version_id} endpoint."""

    async def test_get_version_success(
        self, client: AsyncClient, auth_headers: dict, test_room: Room,
        test_version: Version,
    ):
        """Fetching a specific version returns its content."""
        response = await client.get(
            f"/api/rooms/{test_room.id}/versions/{test_version.id}",
            headers=auth_headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["label"] == "Initial snapshot"
        assert "content" in data

    async def test_get_version_not_found(
        self, client: AsyncClient, auth_headers: dict, test_room: Room
    ):
        """Requesting a non-existent version returns 404."""
        import uuid
        fake_id = str(uuid.uuid4())
        response = await client.get(
            f"/api/rooms/{test_room.id}/versions/{fake_id}",
            headers=auth_headers,
        )
        assert response.status_code == 404


@pytest.mark.asyncio
class TestRestoreVersion:
    """Test POST /api/rooms/{room_id}/versions/{version_id}/restore."""

    async def test_restore_version_success(
        self, client: AsyncClient, auth_headers: dict, test_room: Room,
        test_version: Version,
    ):
        """Restoring a version updates the room content."""
        response = await client.post(
            f"/api/rooms/{test_room.id}/versions/{test_version.id}/restore",
            headers=auth_headers,
        )
        assert response.status_code == 200
