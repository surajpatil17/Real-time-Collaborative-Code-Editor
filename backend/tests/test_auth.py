"""Tests for authentication endpoints: register, login, and profile."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
class TestRegister:
    """Test POST /api/auth/register endpoint."""

    async def test_register_success(self, client: AsyncClient):
        """Registering with valid data creates a user and returns a token."""
        response = await client.post("/api/auth/register", json={
            "username": "newuser",
            "email": "newuser@example.com",
            "password": "SecurePass123!",
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["user"]["username"] == "newuser"
        assert data["user"]["email"] == "newuser@example.com"

    async def test_register_duplicate_username(self, client: AsyncClient):
        """Registering with an existing username fails."""
        payload = {
            "username": "duplicate",
            "email": "first@example.com",
            "password": "SecurePass123!",
        }
        await client.post("/api/auth/register", json=payload)

        response = await client.post("/api/auth/register", json={
            **payload,
            "email": "second@example.com",
        })
        assert response.status_code == 400
        assert "already registered" in response.json()["detail"].lower()

    async def test_register_duplicate_email(self, client: AsyncClient):
        """Registering with an existing email fails."""
        payload = {
            "username": "user1",
            "email": "same@example.com",
            "password": "SecurePass123!",
        }
        await client.post("/api/auth/register", json=payload)

        response = await client.post("/api/auth/register", json={
            "username": "user2",
            "email": "same@example.com",
            "password": "SecurePass456!",
        })
        assert response.status_code == 400

    async def test_register_missing_fields(self, client: AsyncClient):
        """Registering without required fields returns validation error."""
        response = await client.post("/api/auth/register", json={
            "username": "incomplete",
        })
        assert response.status_code == 422

    async def test_register_short_username(self, client: AsyncClient):
        """Registering with a very short username may fail validation."""
        response = await client.post("/api/auth/register", json={
            "username": "",
            "email": "valid@example.com",
            "password": "SecurePass123!",
        })
        assert response.status_code in (400, 422)


@pytest.mark.asyncio
class TestLogin:
    """Test POST /api/auth/login endpoint."""

    async def test_login_success(self, client: AsyncClient):
        """Logging in with correct credentials returns a token."""
        # Register first
        await client.post("/api/auth/register", json={
            "username": "logintest",
            "email": "login@example.com",
            "password": "LoginPass123!",
        })
        # Login
        response = await client.post("/api/auth/login", json={
            "email": "login@example.com",
            "password": "LoginPass123!",
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    async def test_login_wrong_password(self, client: AsyncClient):
        """Logging in with wrong password fails."""
        await client.post("/api/auth/register", json={
            "username": "wrongpw",
            "email": "wrongpw@example.com",
            "password": "CorrectPass123!",
        })
        response = await client.post("/api/auth/login", json={
            "email": "wrongpw@example.com",
            "password": "WrongPass999!",
        })
        assert response.status_code == 401

    async def test_login_nonexistent_user(self, client: AsyncClient):
        """Logging in with an email that doesn't exist fails."""
        response = await client.post("/api/auth/login", json={
            "email": "ghost@example.com",
            "password": "AnyPass123!",
        })
        assert response.status_code == 401

    async def test_login_missing_email(self, client: AsyncClient):
        """Logging in without email returns validation error."""
        response = await client.post("/api/auth/login", json={
            "password": "AnyPass123!",
        })
        assert response.status_code == 422


@pytest.mark.asyncio
class TestProfile:
    """Test GET /api/auth/me endpoint."""

    async def test_get_profile_authenticated(self, client: AsyncClient):
        """Authenticated user can retrieve their profile."""
        # Register and get token
        reg = await client.post("/api/auth/register", json={
            "username": "profiletest",
            "email": "profile@example.com",
            "password": "ProfilePass123!",
        })
        token = reg.json()["access_token"]

        response = await client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["username"] == "profiletest"
        assert data["email"] == "profile@example.com"

    async def test_get_profile_no_token(self, client: AsyncClient):
        """Unauthenticated request to profile fails."""
        response = await client.get("/api/auth/me")
        assert response.status_code in (401, 403)

    async def test_get_profile_invalid_token(self, client: AsyncClient):
        """Request with an invalid token fails."""
        response = await client.get(
            "/api/auth/me",
            headers={"Authorization": "Bearer invalid.token.here"},
        )
        assert response.status_code in (401, 403)
