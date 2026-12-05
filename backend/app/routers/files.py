import os
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.room import Room, RoomFile
from app.models.user import User
from app.routers.rooms import _check_owner_or_editor, _check_participant, _get_room_or_404
from app.schemas.room import (
    RoomFileBulkUpload,
    RoomFileCreate,
    RoomFileResponse,
    RoomFileWithContent,
    SaveContentRequest,
)
from app.services.collaboration import manager
from app.services.yjs_server import yjs_server

router = APIRouter(prefix="/api/rooms/{room_id}/files", tags=["Room Files"])

EXT_TO_LANGUAGE = {
    ".py": "python",
    ".js": "javascript",
    ".jsx": "javascript",
    ".mjs": "javascript",
    ".cjs": "javascript",
    ".ts": "typescript",
    ".tsx": "typescript",
    ".java": "java",
    ".cpp": "cpp",
    ".cc": "cpp",
    ".cxx": "cpp",
    ".hpp": "cpp",
    ".h": "cpp",
    ".c": "cpp",
    ".go": "go",
    ".rs": "rust",
    ".html": "html",
    ".htm": "html",
    ".css": "css",
    ".sql": "sql",
    ".json": "json",
    ".md": "markdown",
    ".txt": "plaintext",
}


def detect_language(filename: str) -> str:
    _, ext = os.path.splitext(filename.lower())
    return EXT_TO_LANGUAGE.get(ext, "plaintext")


def _normalize_filename(raw_name: str) -> str:
    cleaned = raw_name.replace("\\", "/").strip().lstrip("/")
    parts = [p for p in cleaned.split("/") if p and p != "."]
    if not parts or any(p == ".." for p in parts):
        raise HTTPException(status_code=400, detail=f"Invalid file path: {raw_name}")
    normalized = "/".join(parts)
    if len(normalized) > 255:
        raise HTTPException(status_code=400, detail=f"File path too long: {normalized[:40]}...")
    return normalized


@router.get("", response_model=list[RoomFileResponse])
@router.get("/", response_model=list[RoomFileResponse], include_in_schema=False)
async def list_files(
    room_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all files in a room."""
    await _get_room_or_404(room_id, db)
    await _check_participant(room_id, current_user.id, db)

    result = await db.execute(
        select(RoomFile)
        .where(RoomFile.room_id == room_id)
        .order_by(RoomFile.filename.asc())
    )
    return result.scalars().all()


@router.post("", response_model=RoomFileWithContent, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=RoomFileWithContent, status_code=status.HTTP_201_CREATED, include_in_schema=False)
async def create_file(
    room_id: UUID,
    data: RoomFileCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new file inside a room."""
    await _get_room_or_404(room_id, db)
    await _check_owner_or_editor(room_id, current_user.id, db)

    filename = _normalize_filename(data.filename)
    existing_res = await db.execute(
        select(RoomFile).where(
            RoomFile.room_id == room_id,
            RoomFile.filename == filename,
        )
    )
    if existing_res.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=f"File '{filename}' already exists")

    language = data.language or detect_language(filename)
    room_file = RoomFile(
        room_id=room_id,
        filename=filename,
        content=data.content,
        language=language,
    )
    db.add(room_file)
    await db.flush()
    await db.refresh(room_file)

    await manager.broadcast_to_room(
        str(room_id),
        {"type": "files_updated", "action": "create", "filename": filename},
    )
    return room_file


@router.post("/upload-folder", response_model=list[RoomFileResponse], status_code=status.HTTP_201_CREATED)
async def upload_folder_files(
    room_id: UUID,
    payload: RoomFileBulkUpload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload multiple files or a whole folder (upserts by relative filename)."""
    await _get_room_or_404(room_id, db)
    await _check_owner_or_editor(room_id, current_user.id, db)

    existing_res = await db.execute(
        select(RoomFile).where(RoomFile.room_id == room_id)
    )
    existing_by_name = {f.filename: f for f in existing_res.scalars().all()}

    now = datetime.now(timezone.utc)
    saved_files: list[RoomFile] = []

    for item in payload.files:
        filename = _normalize_filename(item.filename)
        language = item.language or detect_language(filename)

        if filename in existing_by_name:
            room_file = existing_by_name[filename]
            room_file.content = item.content
            room_file.language = language
            room_file.updated_at = now
            doc_key = f"{room_id}__{room_file.id}"
            yjs_doc = yjs_server.get_document(doc_key)
            if yjs_doc:
                yjs_doc.replace_content(item.content)
        else:
            room_file = RoomFile(
                room_id=room_id,
                filename=filename,
                content=item.content,
                language=language,
            )
            db.add(room_file)
            existing_by_name[filename] = room_file

        saved_files.append(room_file)

    await db.flush()
    for rf in saved_files:
        await db.refresh(rf)

    await manager.broadcast_to_room(
        str(room_id),
        {"type": "files_updated", "action": "upload", "count": len(saved_files)},
    )
    return saved_files


@router.get("/{file_id}", response_model=RoomFileWithContent)
async def get_file(
    room_id: UUID,
    file_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific file's metadata and content."""
    await _get_room_or_404(room_id, db)
    await _check_participant(room_id, current_user.id, db)

    result = await db.execute(
        select(RoomFile).where(RoomFile.id == file_id, RoomFile.room_id == room_id)
    )
    room_file = result.scalar_one_or_none()
    if not room_file:
        raise HTTPException(status_code=404, detail="File not found")
    return room_file


@router.put("/{file_id}", response_model=RoomFileWithContent)
async def save_file(
    room_id: UUID,
    file_id: UUID,
    data: SaveContentRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Save edits to a specific file in the room."""
    await _get_room_or_404(room_id, db)
    await _check_owner_or_editor(room_id, current_user.id, db)

    result = await db.execute(
        select(RoomFile).where(RoomFile.id == file_id, RoomFile.room_id == room_id)
    )
    room_file = result.scalar_one_or_none()
    if not room_file:
        raise HTTPException(status_code=404, detail="File not found")

    room_file.content = data.content
    if data.language:
        room_file.language = data.language
    room_file.updated_at = datetime.now(timezone.utc)
    await db.flush()
    await db.refresh(room_file)
    return room_file


@router.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_file(
    room_id: UUID,
    file_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a file from the room."""
    await _get_room_or_404(room_id, db)
    await _check_owner_or_editor(room_id, current_user.id, db)

    result = await db.execute(
        select(RoomFile).where(RoomFile.id == file_id, RoomFile.room_id == room_id)
    )
    room_file = result.scalar_one_or_none()
    if not room_file:
        raise HTTPException(status_code=404, detail="File not found")

    await db.delete(room_file)
    await db.flush()

    await manager.broadcast_to_room(
        str(room_id),
        {"type": "files_updated", "action": "delete", "file_id": str(file_id)},
    )
