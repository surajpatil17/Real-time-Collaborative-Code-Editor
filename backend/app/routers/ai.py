from fastapi import APIRouter, Depends
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.ai import (
    CodeSuggestionRequest, CodeSuggestionResponse,
    CodeExplainRequest, CodeExplainResponse,
    BugDetectionRequest, BugDetectionResponse,
    TestGenerationRequest, TestGenerationResponse,
)
from app.services.ai_service import suggest_code, explain_code, detect_bugs, generate_tests

router = APIRouter(prefix="/api/ai", tags=["AI"])


@router.post("/suggest", response_model=CodeSuggestionResponse)
async def ai_suggest(
    request: CodeSuggestionRequest,
    current_user: User = Depends(get_current_user),
):
    """Get AI code suggestion at cursor position."""
    result = await suggest_code(
        request.code, request.language,
        request.cursor_line, request.cursor_col,
    )
    return result


@router.post("/explain", response_model=CodeExplainResponse)
async def ai_explain(
    request: CodeExplainRequest,
    current_user: User = Depends(get_current_user),
):
    """Get AI explanation of selected code."""
    result = await explain_code(request.code, request.language)
    return result


@router.post("/debug", response_model=BugDetectionResponse)
async def ai_debug(
    request: BugDetectionRequest,
    current_user: User = Depends(get_current_user),
):
    """Detect bugs and suggest fixes."""
    result = await detect_bugs(request.code, request.language)
    return result


@router.post("/generate-tests", response_model=TestGenerationResponse)
async def ai_generate_tests(
    request: TestGenerationRequest,
    current_user: User = Depends(get_current_user),
):
    """Generate unit tests for the given code."""
    result = await generate_tests(request.code, request.language)
    return result
