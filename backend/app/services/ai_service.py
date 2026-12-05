import logging
import google.generativeai as genai
from app.core.config import settings

logger = logging.getLogger(__name__)

# Configure Gemini
_model = None


def _get_model():
    global _model
    if _model is None and settings.GEMINI_API_KEY:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        _model = genai.GenerativeModel(settings.GEMINI_MODEL)
    return _model


async def suggest_code(code: str, language: str, cursor_line: int, cursor_col: int) -> dict:
    """AI code suggestion at cursor position."""
    model = _get_model()
    if not model:
        return {"suggestion": "# AI not configured. Set GEMINI_API_KEY in .env", "confidence": 0}

    prompt = f"""You are an expert {language} programmer. The user is writing code and their cursor is at line {cursor_line}, column {cursor_col}.

Current code:
```{language}
{code}
```

Suggest the most likely code completion or next lines the user wants to write.
Return ONLY the suggested code (no explanations, no markdown fences).
Keep it concise — suggest 1-5 lines maximum.
If the code looks complete, suggest an improvement or the next logical function/block."""

    try:
        response = model.generate_content(prompt)
        suggestion = response.text.strip()
        # Clean markdown fences if present
        if suggestion.startswith("```"):
            lines = suggestion.split("\n")
            suggestion = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
        return {"suggestion": suggestion, "confidence": 0.85}
    except Exception as e:
        logger.error(f"AI suggestion error: {e}")
        return {"suggestion": f"# AI error: {str(e)}", "confidence": 0}


async def explain_code(code: str, language: str) -> dict:
    """AI code explanation."""
    model = _get_model()
    if not model:
        return {"explanation": "AI not configured. Set GEMINI_API_KEY in .env",
                "algorithm": "", "time_complexity": "", "space_complexity": ""}

    prompt = f"""Analyze this {language} code and provide:
1. **What it does**: A clear explanation of the code's purpose and logic.
2. **Algorithm**: The algorithm or design pattern used (if applicable).
3. **Time Complexity**: Big-O time complexity with brief reasoning.
4. **Space Complexity**: Big-O space complexity with brief reasoning.

Code:
```{language}
{code}
```

Respond in this exact JSON format (no markdown fences around the JSON):
{{"explanation": "...", "algorithm": "...", "time_complexity": "...", "space_complexity": "..."}}"""

    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        # Try to parse JSON
        import json
        if text.startswith("```"):
            lines = text.split("\n")
            text = "\n".join(lines[1:-1] if lines[-1].strip().startswith("```") else lines[1:])
        result = json.loads(text)
        return result
    except json.JSONDecodeError:
        return {"explanation": response.text.strip() if response else "Parse error",
                "algorithm": "", "time_complexity": "", "space_complexity": ""}
    except Exception as e:
        logger.error(f"AI explain error: {e}")
        return {"explanation": f"Error: {str(e)}",
                "algorithm": "", "time_complexity": "", "space_complexity": ""}


async def detect_bugs(code: str, language: str) -> dict:
    """AI bug detection and debugging."""
    model = _get_model()
    if not model:
        return {"bugs": [], "summary": "AI not configured. Set GEMINI_API_KEY in .env"}

    prompt = f"""Analyze this {language} code for bugs, potential issues, and edge cases.

Code:
```{language}
{code}
```

For each issue found, provide:
- severity: "error", "warning", or "info"
- line: approximate line number (integer)
- message: brief description of the issue
- suggestion: how to fix it

Respond in this exact JSON format (no markdown fences around the JSON):
{{"bugs": [{{"severity": "...", "line": 1, "message": "...", "suggestion": "..."}}], "summary": "Overall assessment in 1-2 sentences"}}

If no bugs found, return: {{"bugs": [], "summary": "No issues detected. Code looks clean."}}"""

    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        import json
        if text.startswith("```"):
            lines = text.split("\n")
            text = "\n".join(lines[1:-1] if lines[-1].strip().startswith("```") else lines[1:])
        return json.loads(text)
    except Exception as e:
        logger.error(f"AI bug detection error: {e}")
        return {"bugs": [], "summary": f"Error: {str(e)}"}


async def generate_tests(code: str, language: str) -> dict:
    """AI unit test generation."""
    model = _get_model()
    if not model:
        return {"tests": "# AI not configured. Set GEMINI_API_KEY in .env",
                "framework": "", "test_count": 0, "edge_cases": []}

    test_frameworks = {
        "python": "pytest", "javascript": "jest", "typescript": "jest",
        "java": "JUnit 5", "cpp": "Google Test", "go": "testing",
        "rust": "built-in #[test]",
    }
    framework = test_frameworks.get(language, "appropriate testing framework")

    prompt = f"""Generate comprehensive unit tests for this {language} code using {framework}.

Code:
```{language}
{code}
```

Include:
1. Normal/happy path tests
2. Edge case tests (empty inputs, boundary values, null/None)
3. Error handling tests
4. Brief comments explaining each test

Return ONLY the test code (complete, runnable file). No explanations outside the code.
Also identify the edge cases you're testing.

Respond in this exact JSON format (no markdown fences around the JSON):
{{"tests": "...complete test code...", "framework": "{framework}", "test_count": 5, "edge_cases": ["edge case 1", "edge case 2"]}}"""

    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        import json
        if text.startswith("```"):
            lines = text.split("\n")
            text = "\n".join(lines[1:-1] if lines[-1].strip().startswith("```") else lines[1:])
        return json.loads(text)
    except Exception as e:
        logger.error(f"AI test generation error: {e}")
        return {"tests": f"# Error: {str(e)}", "framework": framework,
                "test_count": 0, "edge_cases": []}
