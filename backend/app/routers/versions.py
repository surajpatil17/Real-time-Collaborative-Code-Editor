from uuid import UUID

# pyrefly: ignore[missing-import]
from fastapi import APIRouter, Depends, HTTPException, status
# pyrefly: ignore[missing-import]
from sqlalchemy import func, select
# pyrefly: ignore[missing-import]
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.room import Room, RoomParticipant
from app.models.user import User
from app.models.version import Version
from app.schemas.version import VersionCreate, VersionResponse, VersionWithContent
from app.services.collaboration import save_room_content_to_redis
from app.services.yjs_server import yjs_server

router = APIRouter(prefix="/api/rooms/{room_id}/versions", tags=["Versions"])


async def _check_access(room_id: UUID, user_id: UUID, db: AsyncSession):
    """Verify room exists and user is a participant."""
    result = await db.execute(
        select(Room).where(Room.id == room_id, Room.is_active == True)
    )
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.user_id == user_id,
            RoomParticipant.status == "approved",
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Not a participant")
    return room


@router.get("/", response_model=list[VersionResponse])
async def list_versions(
    room_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all versions for a room, newest first."""
    await _check_access(room_id, current_user.id, db)
    result = await db.execute(
        select(Version)
        .where(Version.room_id == room_id)
        .order_by(Version.version_number.desc())
    )
    return result.scalars().all()


@router.post("/", response_model=VersionResponse, status_code=status.HTTP_201_CREATED)
async def create_version(
    room_id: UUID,
    data: VersionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a version snapshot of the current code."""
    room = await _check_access(room_id, current_user.id, db)

    # Get current content from Yjs server or room
    yjs_doc = yjs_server.get_document(str(room_id))
    content = yjs_doc.get_content() if yjs_doc else room.content

    # Get next version number
    result = await db.execute(
        select(func.coalesce(func.max(Version.version_number), 0))
        .where(Version.room_id == room_id)
    )
    max_version = result.scalar()

    version = Version(
        room_id=room_id,
        version_number=max_version + 1,
        label=data.label or f"Version {max_version + 1}",
        content=content,
        language=room.language,
        created_by=current_user.id,
    )
    db.add(version)
    await db.flush()
    await db.refresh(version)
    return version


@router.get("/{version_id}", response_model=VersionWithContent)
async def get_version(
    room_id: UUID,
    version_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific version with its code content."""
    await _check_access(room_id, current_user.id, db)
    result = await db.execute(
        select(Version).where(Version.id == version_id, Version.room_id == room_id)
    )
    version = result.scalar_one_or_none()
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
    return version


@router.post("/{version_id}/restore", response_model=VersionResponse)
async def restore_version(
    room_id: UUID,
    version_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Restore a previous version. Creates a new version and updates the room content."""
    room = await _check_access(room_id, current_user.id, db)

    # Check editor/owner role
    result = await db.execute(
        select(RoomParticipant).where(
            RoomParticipant.room_id == room_id,
            RoomParticipant.user_id == current_user.id,
            RoomParticipant.status == "approved",
        )
    )
    participant = result.scalar_one_or_none()
    if not participant or participant.role == "viewer":
        raise HTTPException(status_code=403, detail="Viewers cannot restore versions")

    # Get the version to restore
    result = await db.execute(
        select(Version).where(Version.id == version_id, Version.room_id == room_id)
    )
    old_version = result.scalar_one_or_none()
    if not old_version:
        raise HTTPException(status_code=404, detail="Version not found")

    # Get next version number
    result = await db.execute(
        select(func.coalesce(func.max(Version.version_number), 0))
        .where(Version.room_id == room_id)
    )
    max_version = result.scalar()

    # Update room content
    room.content = old_version.content
    await save_room_content_to_redis(str(room_id), old_version.content)

    # Create restore version
    restore_ver = Version(
        room_id=room_id,
        version_number=max_version + 1,
        label=f"Restored from v{old_version.version_number}",
        content=old_version.content,
        language=old_version.language,
        created_by=current_user.id,
    )
    db.add(restore_ver)
    await db.flush()
    await db.refresh(restore_ver)

    return restore_ver
