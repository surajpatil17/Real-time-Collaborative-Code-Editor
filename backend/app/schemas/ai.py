from typing import Optional
# pyrefly: ignore[missing-import]
from pydantic import BaseModel


class CodeSuggestionRequest(BaseModel):
    code: str
    language: str = "python"
    cursor_line: int = 1
    cursor_col: int = 1


class CodeSuggestionResponse(BaseModel):
    suggestion: str
    confidence: float


class CodeExplainRequest(BaseModel):
    code: str
    language: str = "python"


class CodeExplainResponse(BaseModel):
    explanation: str
    algorithm: str = ""
    time_complexity: str = ""
    space_complexity: str = ""


class BugDetectionRequest(BaseModel):
    code: str
    language: str = "python"


class Bug(BaseModel):
    severity: str
    line: int
    message: str
    suggestion: str


class BugDetectionResponse(BaseModel):
    bugs: list[Bug]
    summary: str


class TestGenerationRequest(BaseModel):
    code: str
    language: str = "python"


class TestGenerationResponse(BaseModel):
    tests: str
    framework: str
    test_count: int
    edge_cases: list[str]
