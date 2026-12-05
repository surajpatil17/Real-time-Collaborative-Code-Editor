import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class AIRequest(Base):
    """Logs every AI request and its response.

    Tracks usage of the AI features (suggest, explain, debug, test)
    for auditing, analytics, and allowing users to revisit past results.
    """

    __tablename__ = "ai_requests"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    room_id = Column(
        UUID(as_uuid=True),
        ForeignKey("rooms.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    request_type = Column(
        String(30), nullable=False, index=True
    )  # 'suggest', 'explain', 'debug', 'generate-tests'
    language = Column(String(50), nullable=False, default="python")
    prompt = Column(Text, nullable=False)  # the code sent to the AI
    response = Column(Text, nullable=False)  # JSON string of the AI response
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    user = relationship("User", backref="ai_requests")
    room = relationship("Room", backref="ai_requests")
