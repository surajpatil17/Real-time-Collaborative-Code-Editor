from datetime import datetime, timezone
from uuid import UUID

# pyrefly: ignore[missing-import]
from fastapi import APIRouter, Depends, HTTPException, status
# pyrefly: ignore[missing-import]
from sqlalchemy import or_, select
# pyrefly: ignore[missing-import]
from sqlalchemy.ext.asyncio import AsyncSession
# pyrefly: ignore[missing-import]
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.room import Room, RoomParticipant, generate_room_code
from app.models.user import User
from app.models.chat_message import ChatMessage
from app.models.ai_request import AIRequest
from app.models.invitation import Invitation
from app.schemas.room import (
    AcceptInviteResponse,
    EmailInviteRequest,
    EmailInviteResponse,
    InviteLinkResponse,
    JoinStatusResponse,
    ParticipantResponse,
    RoomCreate,
    RoomResponse,
    RoomUpdate,
    RoomWithContent,
    SaveContentRequest,
)
from app.services.email_service import send_invitation_email_with_status
from app.services.collaboration import get_online_users, manager, save_room_content_to_redis

router = APIRouter(prefix="/api/rooms", tags=["Rooms"])


# --- Helpers ---

async def _get_room_or_404(room_id: UUID, db: AsyncSession) -> Room:
    result = await db.execute(
        select(Room).where(Room.id == room_id, Room.is_active == True)
    )
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room


async def _check_participant(room_id: UUID, user_id: UUID, db: AsyncSession) -> RoomParticipant:
    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.user_id == user_id,
            RoomParticipant.status == "approved",
        )
    )
    participant = result.scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=403, detail="You are not a participant of this room")
    return participant


async def _check_owner_or_editor(room_id: UUID, user_id: UUID, db: AsyncSession) -> RoomParticipant:
    participant = await _check_participant(room_id, user_id, db)
    if participant.role == "viewer":
        raise HTTPException(status_code=403, detail="Viewers cannot modify this room")
    return participant


async def _check_owner(room_id: UUID, user_id: UUID, db: AsyncSession) -> RoomParticipant:
    participant = await _check_participant(room_id, user_id, db)
    if participant.role != "owner":
        raise HTTPException(status_code=403, detail="Only the room owner can perform this action")
    return participant


# --- Endpoints ---

@router.post("/", response_model=RoomResponse, status_code=status.HTTP_201_CREATED)
async def create_room(
    room_data: RoomCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new coding room."""
    room = Room(
        name=room_data.name,
        language=room_data.language,
        owner_id=current_user.id,
        room_code=generate_room_code(),
    )
    db.add(room)
    await db.flush()
    await db.refresh(room)

    # Add owner as participant
    participant = RoomParticipant(
        room_id=room.id,
        user_id=current_user.id,
        role="owner",
        status="approved",
    )
    db.add(participant)
    await db.flush()

    return room


@router.get("/", response_model=list[RoomResponse])
async def list_rooms(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all rooms the user participates in."""
    result = await db.execute(
        select(Room)
        .join(RoomParticipant, Room.id == RoomParticipant.room_id)
        .where(
            RoomParticipant.user_id == current_user.id,
            RoomParticipant.status == "approved",
            Room.is_active == True,
        )
        .order_by(Room.updated_at.desc())
    )
    return result.scalars().all()


@router.get("/accept-invite/{token}", response_model=AcceptInviteResponse)
async def accept_invitation(
    token: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Accept an email invitation using the token."""
    result = await db.execute(
        select(Invitation).where(Invitation.token == token)
    )
    invitation = result.scalar_one_or_none()
    if not invitation:
        raise HTTPException(status_code=404, detail="Invitation not found")

    if not invitation.is_valid:
        raise HTTPException(status_code=400, detail="Invitation has expired or already been used")

    # Get the room
    room = await _get_room_or_404(invitation.room_id, db)

    # Check if user is already a participant
    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == invitation.room_id,
            RoomParticipant.user_id == current_user.id,
        )
    )
    existing = result.scalar_one_or_none()
    if existing:
        if existing.status == "approved":
            invitation.is_accepted = True
            await db.flush()
            return AcceptInviteResponse(
                room_id=room.id,
                room_name=room.name,
                status="already_member",
                message="You are already a member of this room",
            )
        else:
            existing.status = "approved"
            existing.role = invitation.role
            invitation.is_accepted = True
            await db.flush()
            return AcceptInviteResponse(
                room_id=room.id,
                room_name=room.name,
                status="approved",
                message=f"You have joined '{room.name}' as {invitation.role}",
            )

    # Add as participant (auto-approved since they have an invitation)
    participant = RoomParticipant(
        room_id=invitation.room_id,
        user_id=current_user.id,
        role=invitation.role,
        status="approved",
    )
    db.add(participant)
    invitation.is_accepted = True
    await db.flush()

    return AcceptInviteResponse(
        room_id=room.id,
        room_name=room.name,
        status="approved",
        message=f"You have joined '{room.name}' as {invitation.role}",
    )


@router.get("/{room_id}", response_model=RoomWithContent)
async def get_room(
    room_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get room details with code content."""
    room = await _get_room_or_404(room_id, db)
    await _check_participant(room_id, current_user.id, db)
    return room


@router.put("/{room_id}", response_model=RoomResponse)
async def update_room(
    room_id: UUID,
    room_data: RoomUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update room name or language."""
    room = await _get_room_or_404(room_id, db)
    await _check_owner_or_editor(room_id, current_user.id, db)

    if room_data.name is not None:
        room.name = room_data.name
    if room_data.language is not None:
        room.language = room_data.language
    room.updated_at = datetime.now(timezone.utc)

    await db.flush()
    await db.refresh(room)
    return room


@router.delete("/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_room(
    room_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Soft-delete a room (owner only)."""
    room = await _get_room_or_404(room_id, db)
    await _check_owner(room_id, current_user.id, db)
    room.is_active = False
    await db.flush()


@router.post("/join/{room_code}", response_model=RoomResponse)
async def join_room(
    room_code: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Request to join a room using its room code or invite link (requires owner approval)."""
    result = await db.execute(
        select(Room).where(Room.room_code == room_code, Room.is_active == True)
    )
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found or inactive")

    # Check if already a participant or has an existing request
    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room.id,
            RoomParticipant.user_id == current_user.id,
        )
    )
    existing = result.scalar_one_or_none()
    if existing:
        if existing.status == "approved":
            resp = RoomResponse.model_validate(room)
            resp.join_status = "approved"
            return resp
        if existing.status == "rejected":
            existing.status = "pending"
            existing.joined_at = datetime.now(timezone.utc)
            await db.flush()
    else:
        # Check max approved participants
        result = await db.execute(
            select(RoomParticipant).where(
                RoomParticipant.room_id == room.id,
                RoomParticipant.status == "approved",
            )
        )
        current_count = len(result.scalars().all())
        if current_count >= room.max_participants:
            raise HTTPException(status_code=400, detail="Room is full")

        participant = RoomParticipant(
            room_id=room.id,
            user_id=current_user.id,
            role="editor",
            status="pending",
        )
        db.add(participant)
        await db.flush()

    await manager.broadcast_to_room(
        str(room.id),
        {
            "type": "join_request",
            "user_id": str(current_user.id),
            "username": current_user.username,
            "email": current_user.email,
        },
    )

    resp = RoomResponse.model_validate(room)
    resp.join_status = "pending"
    return resp


@router.get("/{room_id}/join-status", response_model=JoinStatusResponse)
async def get_join_status(
    room_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check the current user's approval status for a room."""
    room = await _get_room_or_404(room_id, db)
    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.user_id == current_user.id,
        )
    )
    participant = result.scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=404, detail="No join request found for this room")

    return JoinStatusResponse(
        room_id=room.id,
        room_name=room.name,
        status=participant.status,
    )


@router.get("/{room_id}/pending", response_model=list[ParticipantResponse])
async def list_pending_participants(
    room_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List pending join requests for a room (owner only)."""
    await _get_room_or_404(room_id, db)
    await _check_owner(room_id, current_user.id, db)

    result = await db.execute(
        select(RoomParticipant)
        .options(selectinload(RoomParticipant.user))
        .where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.status == "pending",
        )
        .order_by(RoomParticipant.joined_at.asc())
    )
    pending = result.scalars().all()
    return [
        ParticipantResponse(
            user_id=p.user_id,
            username=p.user.username,
            email=p.user.email,
            role=p.role,
            status=p.status,
            joined_at=p.joined_at,
            is_online=False,
        )
        for p in pending
    ]


@router.post("/{room_id}/participants/{user_id}/approve")
async def approve_participant(
    room_id: UUID,
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Approve a pending participant join request (owner only)."""
    room = await _get_room_or_404(room_id, db)
    await _check_owner(room_id, current_user.id, db)

    result = await db.execute(
        select(RoomParticipant)
        .options(selectinload(RoomParticipant.user))
        .where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.user_id == user_id,
        )
    )
    participant = result.scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=404, detail="Join request not found")

    if participant.status != "approved":
        approved_res = await db.execute(
            select(RoomParticipant).where(
                RoomParticipant.room_id == room_id,
                RoomParticipant.status == "approved",
            )
        )
        if len(approved_res.scalars().all()) >= room.max_participants:
            raise HTTPException(status_code=400, detail="Room is full")
        participant.status = "approved"
        await db.flush()

    await manager.broadcast_to_room(
        str(room_id),
        {
            "type": "participant_approved",
            "user_id": str(user_id),
            "username": participant.user.username if participant.user else "",
        },
    )
    return {"status": "approved", "user_id": str(user_id)}


@router.post("/{room_id}/participants/{user_id}/reject")
async def reject_participant(
    room_id: UUID,
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Reject a pending participant join request (owner only)."""
    await _get_room_or_404(room_id, db)
    await _check_owner(room_id, current_user.id, db)

    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot reject yourself")

    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.user_id == user_id,
        )
    )
    participant = result.scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=404, detail="Join request not found")

    participant.status = "rejected"
    await db.flush()

    await manager.broadcast_to_room(
        str(room_id),
        {"type": "participant_rejected", "user_id": str(user_id)},
    )
    return {"status": "rejected", "user_id": str(user_id)}


@router.get("/{room_id}/participants", response_model=list[ParticipantResponse])
async def list_participants(
    room_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List approved participants with online status."""
    await _get_room_or_404(room_id, db)
    await _check_participant(room_id, current_user.id, db)

    result = await db.execute(
        select(RoomParticipant)
        .options(selectinload(RoomParticipant.user))
        .where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.status == "approved",
        )
    )
    participants = result.scalars().all()

    # Get online users from Redis
    online_user_ids = await get_online_users(str(room_id))

    return [
        ParticipantResponse(
            user_id=p.user_id,
            username=p.user.username,
            email=p.user.email,
            role=p.role,
            status=p.status,
            joined_at=p.joined_at,
            is_online=str(p.user_id) in online_user_ids,
        )
        for p in participants
    ]


@router.post("/{room_id}/invite", response_model=InviteLinkResponse)
async def get_invite_link(
    room_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate/return an invitation link (owner only)."""
    room = await _get_room_or_404(room_id, db)
    await _check_owner(room_id, current_user.id, db)

    return InviteLinkResponse(
        room_code=room.room_code,
        invite_url=f"http://localhost:3000/join/{room.room_code}",
    )


@router.delete("/{room_id}/participants/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_participant(
    room_id: UUID,
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove a participant from the room (owner only, cannot remove self)."""
    await _get_room_or_404(room_id, db)
    await _check_owner(room_id, current_user.id, db)

    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot remove yourself from the room")

    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.user_id == user_id,
        )
    )
    participant = result.scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")

    await db.delete(participant)
    await db.flush()


@router.put("/{room_id}/save", status_code=status.HTTP_200_OK)
async def save_room_content(
    room_id: UUID,
    data: SaveContentRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Save code content to database."""
    room = await _get_room_or_404(room_id, db)
    await _check_owner_or_editor(room_id, current_user.id, db)

    room.content = data.content
    if data.language:
        room.language = data.language
    room.updated_at = datetime.now(timezone.utc)
    await db.flush()
    await save_room_content_to_redis(str(room_id), data.content)

    return {"status": "saved", "updated_at": room.updated_at.isoformat()}


# --- Email Invitations ---

@router.post("/{room_id}/invite-email", response_model=EmailInviteResponse)
async def send_email_invitation(
    room_id: UUID,
    invite_data: EmailInviteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Send an email invitation to join a room (owner/editor only)."""
    room = await _get_room_or_404(room_id, db)
    await _check_owner_or_editor(room_id, current_user.id, db)

    # Reuse/refresh existing pending invitation so failed/unreceived emails can be resent
    result = await db.execute(
        select(Invitation).where(
            Invitation.room_id == room_id,
            Invitation.invitee_email == invite_data.email,
            Invitation.is_accepted == False,
            Invitation.is_expired == False,
        )
    )
    existing = result.scalar_one_or_none()
    if existing and existing.is_valid:
        existing.invitee_name = invite_data.name
        existing.role = invite_data.role
        existing.message = invite_data.message
        invitation = existing
    else:
        invitation = Invitation(
            room_id=room_id,
            inviter_id=current_user.id,
            invitee_email=invite_data.email,
            invitee_name=invite_data.name,
            role=invite_data.role,
            message=invite_data.message,
        )
        db.add(invitation)
    await db.flush()
    await db.refresh(invitation)

    # Send email
    invite_url = f"http://localhost:3000/invite/{invitation.token}"
    email_sent, email_error = await send_invitation_email_with_status(
        to_email=invite_data.email,
        invitee_name=invite_data.name,
        inviter_name=current_user.username,
        room_name=room.name,
        role=invite_data.role,
        invite_url=invite_url,
        message=invite_data.message,
    )

    return EmailInviteResponse(
        id=invitation.id,
        room_id=invitation.room_id,
        invitee_email=invitation.invitee_email,
        invitee_name=invitation.invitee_name,
        role=invitation.role,
        is_accepted=invitation.is_accepted,
        created_at=invitation.created_at,
        expires_at=invitation.expires_at,
        email_sent=email_sent,
        email_error=email_error,
        invite_url=invite_url,
    )


@router.get("/{room_id}/invitations")
async def list_room_invitations(
    room_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all invitations for a room (owner only)."""
    await _get_room_or_404(room_id, db)
    await _check_owner(room_id, current_user.id, db)

    result = await db.execute(
        select(Invitation)
        .where(Invitation.room_id == room_id)
        .order_by(Invitation.created_at.desc())
    )
    invitations = result.scalars().all()

    return [
        {
            "id": str(inv.id),
            "invitee_email": inv.invitee_email,
            "invitee_name": inv.invitee_name,
            "role": inv.role,
            "is_accepted": inv.is_accepted,
            "is_valid": inv.is_valid,
            "invite_url": f"http://localhost:3000/invite/{inv.token}",
            "created_at": inv.created_at.isoformat(),
            "expires_at": inv.expires_at.isoformat(),
        }
        for inv in invitations
    ]


# --- Chat History ---

@router.get("/{room_id}/chat")
async def get_chat_history(
    room_id: UUID,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get chat message history for a room (most recent messages)."""
    await _get_room_or_404(room_id, db)
    await _check_participant(room_id, current_user.id, db)

    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.room_id == room_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(limit)
    )
    messages = result.scalars().all()

    # Fetch usernames for each message
    user_ids = {m.user_id for m in messages}
    users_result = await db.execute(
        select(User).where(User.id.in_(user_ids))
    )
    users_map = {u.id: u.username for u in users_result.scalars().all()}

    return [
        {
            "id": str(m.id),
            "room_id": str(m.room_id),
            "user_id": str(m.user_id),
            "username": users_map.get(m.user_id, "Unknown"),
            "message": m.message,
            "timestamp": m.created_at.isoformat(),
        }
        for m in reversed(messages)  # Return oldest first
    ]


# --- AI Request History ---

@router.get("/{room_id}/ai-history")
async def get_ai_history(
    room_id: UUID,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get AI request history for a room."""
    await _get_room_or_404(room_id, db)
    await _check_participant(room_id, current_user.id, db)

    result = await db.execute(
        select(AIRequest)
        .where(AIRequest.room_id == str(room_id))
        .order_by(AIRequest.created_at.desc())
        .limit(limit)
    )
    requests = result.scalars().all()

    user_ids = {r.user_id for r in requests}
    users_result = await db.execute(
        select(User).where(User.id.in_(user_ids))
    )
    users_map = {u.id: u.username for u in users_result.scalars().all()}

    import json
    return [
        {
            "id": str(r.id),
            "user_id": str(r.user_id),
            "username": users_map.get(r.user_id, "Unknown"),
            "request_type": r.request_type,
            "language": r.language,
            "prompt_preview": r.prompt[:200] + ("..." if len(r.prompt) > 200 else ""),
            "response": json.loads(r.response) if r.response else {},
            "created_at": r.created_at.isoformat(),
        }
        for r in reversed(requests)
    ]
