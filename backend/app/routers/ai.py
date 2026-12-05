import json
import logging

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.ai_request import AIRequest
from app.schemas.ai import (
    CodeSuggestionRequest, CodeSuggestionResponse,
    CodeExplainRequest, CodeExplainResponse,
    BugDetectionRequest, BugDetectionResponse,
    TestGenerationRequest, TestGenerationResponse,
)
from app.services.ai_service import suggest_code, explain_code, detect_bugs, generate_tests

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/ai", tags=["AI"])


async def _log_ai_request(
    db: AsyncSession, user_id, request_type: str,
    language: str, prompt: str, response: dict, room_id=None,
):
    """Save AI request and response to PostgreSQL for auditing."""
    try:
        ai_req = AIRequest(
            user_id=user_id,
            room_id=room_id,
            request_type=request_type,
            language=language,
            prompt=prompt[:10000],  # limit stored prompt size
            response=json.dumps(response)[:20000],  # limit stored response size
        )
        db.add(ai_req)
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to log AI request: {e}")


@router.post("/suggest", response_model=CodeSuggestionResponse)
async def ai_suggest(
    request: CodeSuggestionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    room_id: str = Query(default=None),
):
    """Get AI code suggestion at cursor position."""
    result = await suggest_code(
        request.code, request.language,
        request.cursor_line, request.cursor_col,
    )
    await _log_ai_request(
        db, current_user.id, "suggest", request.language,
        request.code, result, room_id=room_id,
    )
    return result


@router.post("/explain", response_model=CodeExplainResponse)
async def ai_explain(
    request: CodeExplainRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    room_id: str = Query(default=None),
):
    """Get AI explanation of selected code."""
    result = await explain_code(request.code, request.language)
    await _log_ai_request(
        db, current_user.id, "explain", request.language,
        request.code, result, room_id=room_id,
    )
    return result


@router.post("/debug", response_model=BugDetectionResponse)
async def ai_debug(
    request: BugDetectionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    room_id: str = Query(default=None),
):
    """Detect bugs and suggest fixes."""
    result = await detect_bugs(request.code, request.language)
    await _log_ai_request(
        db, current_user.id, "debug", request.language,
        request.code, result, room_id=room_id,
    )
    return result


@router.post("/generate-tests", response_model=TestGenerationResponse)
async def ai_generate_tests(
    request: TestGenerationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    room_id: str = Query(default=None),
):
    """Generate unit tests for the given code."""
    result = await generate_tests(request.code, request.language)
    await _log_ai_request(
        db, current_user.id, "generate-tests", request.language,
        request.code, result, room_id=room_id,
    )
    return result
