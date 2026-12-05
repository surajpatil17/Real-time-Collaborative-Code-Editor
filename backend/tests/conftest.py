"""
Shared test fixtures for the Collaborative Code Editor backend.

Provides:
- Async test client (httpx + FastAPI TestClient)
- Test database session (SQLite async for isolation)
- Authenticated user fixtures
- Room fixtures with participants
"""

import asyncio
import uuid
from datetime import datetime, timezone
from typing import AsyncGenerator, Generator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token, get_password_hash
from app.main import app
from app.models.user import User
from app.models.room import Room, RoomParticipant, generate_room_code
from app.models.version import Version
from app.models.chat_message import ChatMessage
from app.models.ai_request import AIRequest


# Use SQLite for tests (async via aiosqlite)
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

test_engine = create_async_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
    echo=False,
)

TestSessionFactory = async_sessionmaker(
    test_engine, class_=AsyncSession, expire_on_commit=False
)


@pytest.fixture(scope="session")
def event_loop():
    """Create an event loop for the test session."""
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(autouse=True)
async def setup_database():
    """Create all tables before each test, drop after."""
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency override for test database sessions."""
    async with TestSessionFactory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


app.dependency_overrides[get_db] = override_get_db


@pytest_asyncio.fixture
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    """Provide a test database session."""
    async with TestSessionFactory() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    """Async HTTP test client for FastAPI app."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest_asyncio.fixture
async def test_user(db_session: AsyncSession) -> User:
    """Create a test user in the database."""
    user = User(
        id=uuid.uuid4(),
        username="testuser",
        email="test@example.com",
        hashed_password=get_password_hash("TestPass123!"),
        is_active=True,
        created_at=datetime.now(timezone.utc),
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest_asyncio.fixture
async def test_user_2(db_session: AsyncSession) -> User:
    """Create a second test user."""
    user = User(
        id=uuid.uuid4(),
        username="testuser2",
        email="test2@example.com",
        hashed_password=get_password_hash("TestPass456!"),
        is_active=True,
        created_at=datetime.now(timezone.utc),
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest_asyncio.fixture
async def auth_token(test_user: User) -> str:
    """Generate a valid JWT token for the test user."""
    return create_access_token(data={"sub": str(test_user.id)})


@pytest_asyncio.fixture
async def auth_headers(auth_token: str) -> dict:
    """HTTP headers with valid JWT authorization."""
    return {"Authorization": f"Bearer {auth_token}"}


@pytest_asyncio.fixture
async def test_room(db_session: AsyncSession, test_user: User) -> Room:
    """Create a test room owned by test_user."""
    room = Room(
        id=uuid.uuid4(),
        name="Test Room",
        room_code=generate_room_code(),
        language="python",
        content="# Hello World\nprint('hello')",
        owner_id=test_user.id,
        is_active=True,
        max_participants=10,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )
    db_session.add(room)

    # Add owner as participant
    participant = RoomParticipant(
        room_id=room.id,
        user_id=test_user.id,
        role="owner",
        joined_at=datetime.now(timezone.utc),
    )
    db_session.add(participant)
    await db_session.commit()
    await db_session.refresh(room)
    return room


@pytest_asyncio.fixture
async def test_version(
    db_session: AsyncSession, test_room: Room, test_user: User
) -> Version:
    """Create a test version snapshot."""
    version = Version(
        id=uuid.uuid4(),
        room_id=test_room.id,
        version_number=1,
        label="Initial snapshot",
        content="# Hello World\nprint('hello')",
        language="python",
        created_by=test_user.id,
        created_at=datetime.now(timezone.utc),
    )
    db_session.add(version)
    await db_session.commit()
    await db_session.refresh(version)
    return version


@pytest_asyncio.fixture
async def test_chat_messages(
    db_session: AsyncSession, test_room: Room, test_user: User
) -> list[ChatMessage]:
    """Create sample chat messages."""
    messages = []
    for i in range(5):
        msg = ChatMessage(
            id=uuid.uuid4(),
            room_id=test_room.id,
            user_id=test_user.id,
            message=f"Test message {i + 1}",
            created_at=datetime.now(timezone.utc),
        )
        db_session.add(msg)
        messages.append(msg)
    await db_session.commit()
    return messages
