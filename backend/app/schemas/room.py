from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class RoomCreate(BaseModel):
    name: str = Field(default="Untitled Room", min_length=1, max_length=255)
    language: str = Field(default="python", max_length=50)


class RoomUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    language: Optional[str] = Field(None, max_length=50)


class RoomResponse(BaseModel):
    id: UUID
    name: str
    room_code: str
    language: str
    owner_id: UUID
    is_active: bool
    max_participants: int
    created_at: datetime
    updated_at: datetime
    join_status: Optional[str] = None

    model_config = {"from_attributes": True}


class RoomWithContent(RoomResponse):
    content: str


class RoomFileCreate(BaseModel):
    filename: str = Field(..., min_length=1, max_length=255)
    language: Optional[str] = Field(default=None, max_length=50)
    content: str = Field(default="")


class RoomFileBulkItem(BaseModel):
    filename: str = Field(..., min_length=1, max_length=255)
    content: str = Field(default="")
    language: Optional[str] = Field(default=None, max_length=50)


class RoomFileBulkUpload(BaseModel):
    files: list[RoomFileBulkItem] = Field(..., min_length=1, max_length=200)


class RoomFileResponse(BaseModel):
    id: UUID
    filename: str
    language: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RoomFileWithContent(RoomFileResponse):
    content: str


class ParticipantResponse(BaseModel):
    user_id: UUID
    username: str
    email: str
    role: str
    status: str = "approved"
    joined_at: datetime
    is_online: bool = False

    model_config = {"from_attributes": True}


class JoinStatusResponse(BaseModel):
    room_id: UUID
    room_name: str
    status: str


class InviteLinkResponse(BaseModel):
    room_code: str
    invite_url: str


class SaveContentRequest(BaseModel):
    content: str
    language: Optional[str] = None


class EmailInviteRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    name: str = Field(..., min_length=1, max_length=255)
    role: str = Field(default="editor", pattern="^(editor|viewer)$")
    message: Optional[str] = Field(None, max_length=500)


class EmailInviteResponse(BaseModel):
    id: UUID
    room_id: UUID
    invitee_email: str
    invitee_name: str
    role: str
    is_accepted: bool
    created_at: datetime
    expires_at: datetime
    email_sent: bool = True
    email_error: Optional[str] = None
    invite_url: Optional[str] = None

    model_config = {"from_attributes": True}


class AcceptInviteResponse(BaseModel):
    room_id: UUID
    room_name: str
    status: str
    message: str
