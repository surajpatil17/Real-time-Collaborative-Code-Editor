from typing import Optional
# pyrefly: ignore[missing-import]
from pydantic import BaseModel


class ExecuteCodeRequest(BaseModel):
    code: str
    language: str = "python"
    stdin_input: str = ""


class ExecuteCodeResponse(BaseModel):
    stdout: str
    stderr: str
    exit_code: int
    execution_time_ms: float
    memory_used_mb: float
    timed_out: bool
