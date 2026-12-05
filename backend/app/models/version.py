import uuid
from datetime import datetime, timezone

# pyrefly: ignore[missing-import]
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
# pyrefly: ignore[missing-import]
from sqlalchemy.dialects.postgresql import UUID
# pyrefly: ignore[missing-import]
from sqlalchemy.orm import relationship

from app.core.database import Base


class Version(Base):
    __tablename__ = "versions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    room_id = Column(
        UUID(as_uuid=True),
        ForeignKey("rooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    version_number = Column(Integer, nullable=False)
    label = Column(String(255), nullable=True, default="")
    content = Column(Text, nullable=False, default="")
    language = Column(String(50), nullable=False, default="python")
    created_by = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    room = relationship("Room", backref="versions")
    creator = relationship("User", foreign_keys=[created_by])
