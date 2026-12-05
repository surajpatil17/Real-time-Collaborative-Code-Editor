import secrets
import uuid
from datetime import datetime, timezone

# pyrefly: ignore[missing-import]
from sqlalchemy import Boolean, Column, DateTime, Enum, ForeignKey, Integer, String, Text
# pyrefly: ignore[missing-import]
from sqlalchemy.dialects.postgresql import UUID
# pyrefly: ignore[missing-import]
from sqlalchemy.orm import relationship

from app.core.database import Base


def generate_room_code() -> str:
    """Generate a short unique room code for joining."""
    return secrets.token_urlsafe(6)  # ~8 characters


class Room(Base):
    __tablename__ = "rooms"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False, default="Untitled Room")
    room_code = Column(String(20), unique=True, nullable=False, index=True, default=generate_room_code)
    language = Column(String(50), nullable=False, default="python")
    content = Column(Text, nullable=False, default="")
    owner_id = Column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    is_active = Column(Boolean, default=True, nullable=False)
    max_participants = Column(Integer, default=10, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    owner = relationship("User", back_populates="owned_rooms")
    participants = relationship(
        "RoomParticipant", back_populates="room", cascade="all, delete-orphan"
    )
    files = relationship(
        "RoomFile", back_populates="room", cascade="all, delete-orphan"
    )


class RoomParticipant(Base):
    __tablename__ = "room_participants"

    room_id = Column(
        UUID(as_uuid=True),
        ForeignKey("rooms.id", ondelete="CASCADE"),
        primary_key=True,
    )
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    role = Column(
        Enum("owner", "editor", "viewer", name="participant_role"),
        nullable=False,
        default="editor",
    )
    status = Column(
        String(20),
        nullable=False,
        default="approved",
    )  # "pending", "approved", "rejected"
    joined_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    room = relationship("Room", back_populates="participants")
    user = relationship("User", back_populates="room_participations")


class RoomFile(Base):
    __tablename__ = "room_files"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    room_id = Column(
        UUID(as_uuid=True),
        ForeignKey("rooms.id", ondelete="CASCADE"),
        nullable=False,
    )
    filename = Column(String(255), nullable=False)
    content = Column(Text, nullable=False, default="")
    language = Column(String(50), nullable=False, default="python")
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    room = relationship("Room", back_populates="files")
