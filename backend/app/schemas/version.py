from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class VersionCreate(BaseModel):
    label: Optional[str] = ""


class VersionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    room_id: UUID
    version_number: int
    label: Optional[str]
    language: str
    created_by: Optional[UUID]
    created_at: datetime


class VersionWithContent(VersionResponse):
    content: str


class VersionRestore(BaseModel):
    version_id: UUID
