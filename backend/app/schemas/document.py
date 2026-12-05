from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class DocumentCreate(BaseModel):
    title: str = Field(default="Untitled", max_length=255)
    language: str = Field(default="python", max_length=50)


class DocumentUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    content: Optional[str] = None
    language: Optional[str] = Field(None, max_length=50)


class DocumentResponse(BaseModel):
    id: UUID
    title: str
    language: str
    owner_id: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DocumentWithContent(DocumentResponse):
    content: str


class CollaboratorAdd(BaseModel):
    email: str
    permission: str = Field(default="write", pattern="^(read|write)$")


class CollaboratorResponse(BaseModel):
    user_id: UUID
    username: str
    email: str
    permission: str

    model_config = {"from_attributes": True}
