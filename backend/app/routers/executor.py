from fastapi import APIRouter, Depends
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.executor import ExecuteCodeRequest, ExecuteCodeResponse
from app.services.code_executor import execute_code

router = APIRouter(prefix="/api/execute", tags=["Code Execution"])


@router.post("/run", response_model=ExecuteCodeResponse)
async def run_code(
    request: ExecuteCodeRequest,
    current_user: User = Depends(get_current_user),
):
    """Execute code in an isolated Docker container.

    Security measures:
    - Network access disabled
    - Memory limited to 128MB
    - CPU limited to 50%
    - Execution timeout: 10 seconds
    - Read-only filesystem (except /tmp)
    - Runs as 'nobody' user
    - No privilege escalation
    """
    result = await execute_code(request.code, request.language, request.stdin_input)
    return result
