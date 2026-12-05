"""Tests for AI assistant endpoints: suggest, explain, debug, generate tests."""

import pytest
from unittest.mock import patch, AsyncMock
from httpx import AsyncClient


MOCK_SUGGESTION = {"suggestion": "print('hello world')", "confidence": 0.9}
MOCK_EXPLANATION = {
    "explanation": "This function sorts a list using bubble sort.",
    "algorithm": "Bubble Sort",
    "time_complexity": "O(n^2)",
    "space_complexity": "O(1)",
}
MOCK_BUGS = {
    "bugs": [
        {
            "severity": "error",
            "line": 3,
            "message": "Division by zero possible",
            "suggestion": "Add a zero check before division",
        }
    ],
    "summary": "Found 1 potential issue.",
}
MOCK_TESTS = {
    "tests": "def test_add():\n    assert add(1, 2) == 3",
    "framework": "pytest",
    "test_count": 1,
    "edge_cases": ["empty input", "negative numbers"],
}


@pytest.mark.asyncio
class TestAISuggest:
    """Test POST /api/ai/suggest endpoint."""

    @patch("app.services.ai_service.suggest_code", new_callable=AsyncMock)
    async def test_suggest_success(
        self, mock_suggest, client: AsyncClient, auth_headers: dict
    ):
        """AI suggestion returns code completion."""
        mock_suggest.return_value = MOCK_SUGGESTION
        response = await client.post("/api/ai/suggest", json={
            "code": "def hello():\n    ",
            "language": "python",
            "cursor_line": 2,
            "cursor_col": 5,
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "suggestion" in data
        assert "confidence" in data

    async def test_suggest_unauthenticated(self, client: AsyncClient):
        """AI suggest without auth fails."""
        response = await client.post("/api/ai/suggest", json={
            "code": "print('hi')",
            "language": "python",
        })
        assert response.status_code in (401, 403)


@pytest.mark.asyncio
class TestAIExplain:
    """Test POST /api/ai/explain endpoint."""

    @patch("app.services.ai_service.explain_code", new_callable=AsyncMock)
    async def test_explain_success(
        self, mock_explain, client: AsyncClient, auth_headers: dict
    ):
        """AI explanation returns analysis with complexity."""
        mock_explain.return_value = MOCK_EXPLANATION
        response = await client.post("/api/ai/explain", json={
            "code": "for i in range(n):\n    for j in range(n):\n        pass",
            "language": "python",
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "explanation" in data
        assert "time_complexity" in data
        assert "space_complexity" in data


@pytest.mark.asyncio
class TestAIDebug:
    """Test POST /api/ai/debug endpoint."""

    @patch("app.services.ai_service.detect_bugs", new_callable=AsyncMock)
    async def test_debug_success(
        self, mock_debug, client: AsyncClient, auth_headers: dict
    ):
        """AI debug returns bug list with suggestions."""
        mock_debug.return_value = MOCK_BUGS
        response = await client.post("/api/ai/debug", json={
            "code": "result = x / y",
            "language": "python",
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "bugs" in data
        assert "summary" in data
        assert len(data["bugs"]) > 0
        assert data["bugs"][0]["severity"] == "error"


@pytest.mark.asyncio
class TestAIGenerateTests:
    """Test POST /api/ai/generate-tests endpoint."""

    @patch("app.services.ai_service.generate_tests", new_callable=AsyncMock)
    async def test_generate_tests_success(
        self, mock_tests, client: AsyncClient, auth_headers: dict
    ):
        """AI test generation returns test code."""
        mock_tests.return_value = MOCK_TESTS
        response = await client.post("/api/ai/generate-tests", json={
            "code": "def add(a, b):\n    return a + b",
            "language": "python",
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "tests" in data
        assert "framework" in data
        assert data["test_count"] >= 1
        assert len(data["edge_cases"]) > 0
