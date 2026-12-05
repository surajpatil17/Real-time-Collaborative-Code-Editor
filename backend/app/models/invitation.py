"""Email invitation model for room invitations."""

import secrets
import uuid
from datetime import datetime, timezone, timedelta

from sqlalchemy import Column, DateTime, ForeignKey, String, Boolean, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


def generate_invite_token() -> str:
    """Generate a unique invitation token."""
    return secrets.token_urlsafe(32)


class Invitation(Base):
    __tablename__ = "invitations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    room_id = Column(
        UUID(as_uuid=True),
        ForeignKey("rooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    inviter_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    invitee_email = Column(String(255), nullable=False, index=True)
    invitee_name = Column(String(255), nullable=False)
    token = Column(String(100), unique=True, nullable=False, index=True, default=generate_invite_token)
    role = Column(String(20), nullable=False, default="editor")  # editor or viewer
    message = Column(Text, nullable=True)  # optional personal message
    is_accepted = Column(Boolean, default=False, nullable=False)
    is_expired = Column(Boolean, default=False, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    expires_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc) + timedelta(days=7),
        nullable=False,
    )

    # Relationships
    room = relationship("Room", backref="invitations")
    inviter = relationship("User", backref="sent_invitations")

    @property
    def is_valid(self) -> bool:
        """Check if invitation is still valid."""
        if self.is_accepted or self.is_expired:
            return False
        if datetime.now(timezone.utc) > self.expires_at:
            return False
        return True
