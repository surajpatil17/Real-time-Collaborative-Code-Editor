from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.document import Document, DocumentCollaborator
from app.models.user import User
from app.schemas.document import (
    CollaboratorAdd,
    CollaboratorResponse,
    DocumentCreate,
    DocumentResponse,
    DocumentUpdate,
    DocumentWithContent,
)

router = APIRouter(prefix="/api/documents", tags=["Documents"])


async def _check_document_access(
    document_id: UUID, user: User, db: AsyncSession, require_write: bool = False
) -> Document:
    """Check if user has access to the document and return it."""
    result = await db.execute(
        select(Document)
        .options(selectinload(Document.collaborators))
        .where(Document.id == document_id)
    )
    document = result.scalar_one_or_none()

    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Document not found"
        )

    # Owner has full access
    if document.owner_id == user.id:
        return document

    # Check collaborator access
    collab = next(
        (c for c in document.collaborators if c.user_id == user.id), None
    )
    if not collab:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this document",
        )

    if require_write and collab.permission == "read":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have write access to this document",
        )

    return document


@router.post("/", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def create_document(
    doc_data: DocumentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = Document(
        title=doc_data.title,
        language=doc_data.language,
        owner_id=current_user.id,
    )
    db.add(document)
    await db.flush()
    await db.refresh(document)
    return document


@router.get("/", response_model=list[DocumentResponse])
async def list_documents(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Get documents owned by user or where user is a collaborator
    result = await db.execute(
        select(Document)
        .outerjoin(DocumentCollaborator)
        .where(
            or_(
                Document.owner_id == current_user.id,
                DocumentCollaborator.user_id == current_user.id,
            )
        )
        .distinct()
        .order_by(Document.updated_at.desc())
    )
    documents = result.scalars().all()
    return documents


@router.get("/{document_id}", response_model=DocumentWithContent)
async def get_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _check_document_access(document_id, current_user, db)
    return document


@router.put("/{document_id}", response_model=DocumentResponse)
async def update_document(
    document_id: UUID,
    doc_data: DocumentUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _check_document_access(
        document_id, current_user, db, require_write=True
    )

    if doc_data.title is not None:
        document.title = doc_data.title
    if doc_data.content is not None:
        document.content = doc_data.content
    if doc_data.language is not None:
        document.language = doc_data.language

    await db.flush()
    await db.refresh(document)
    return document


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).where(Document.id == document_id)
    )
    document = result.scalar_one_or_none()

    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Document not found"
        )
    if document.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the owner can delete a document",
        )

    await db.delete(document)


@router.post("/{document_id}/collaborators", response_model=CollaboratorResponse)
async def add_collaborator(
    document_id: UUID,
    collab_data: CollaboratorAdd,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify ownership
    result = await db.execute(
        select(Document).where(Document.id == document_id)
    )
    document = result.scalar_one_or_none()
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Document not found"
        )
    if document.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the owner can add collaborators",
        )

    # Find user by email
    result = await db.execute(select(User).where(User.email == collab_data.email))
    target_user = result.scalar_one_or_none()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )
    if target_user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot add yourself as a collaborator",
        )

    # Check if already a collaborator
    result = await db.execute(
        select(DocumentCollaborator).where(
            DocumentCollaborator.document_id == document_id,
            DocumentCollaborator.user_id == target_user.id,
        )
    )
    existing = result.scalar_one_or_none()
    if existing:
        existing.permission = collab_data.permission
        await db.flush()
    else:
        collab = DocumentCollaborator(
            document_id=document_id,
            user_id=target_user.id,
            permission=collab_data.permission,
        )
        db.add(collab)
        await db.flush()

    return CollaboratorResponse(
        user_id=target_user.id,
        username=target_user.username,
        email=target_user.email,
        permission=collab_data.permission,
    )


@router.get("/{document_id}/collaborators", response_model=list[CollaboratorResponse])
async def list_collaborators(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _check_document_access(document_id, current_user, db)

    result = await db.execute(
        select(DocumentCollaborator, User)
        .join(User, DocumentCollaborator.user_id == User.id)
        .where(DocumentCollaborator.document_id == document_id)
    )
    rows = result.all()

    return [
        CollaboratorResponse(
            user_id=collab.user_id,
            username=user.username,
            email=user.email,
            permission=collab.permission,
        )
        for collab, user in rows
    ]
