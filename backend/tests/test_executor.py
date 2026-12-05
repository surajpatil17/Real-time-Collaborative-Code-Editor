"""Tests for code execution endpoint."""

import pytest
from unittest.mock import patch, AsyncMock
from httpx import AsyncClient


MOCK_EXECUTION_SUCCESS = {
    "stdout": "Hello, World!\n",
    "stderr": "",
    "exit_code": 0,
    "execution_time_ms": 45.2,
    "memory_used_mb": 12.3,
    "timed_out": False,
}

MOCK_EXECUTION_ERROR = {
    "stdout": "",
    "stderr": "NameError: name 'undefined_var' is not defined",
    "exit_code": 1,
    "execution_time_ms": 30.1,
    "memory_used_mb": 10.0,
    "timed_out": False,
}

MOCK_EXECUTION_TIMEOUT = {
    "stdout": "",
    "stderr": "Execution timed out after 10 seconds",
    "exit_code": 124,
    "execution_time_ms": 10000.0,
    "memory_used_mb": 50.0,
    "timed_out": True,
}


@pytest.mark.asyncio
class TestExecuteCode:
    """Test POST /api/execute/run endpoint."""

    @patch("app.services.code_executor.execute_code", new_callable=AsyncMock)
    async def test_execute_python_success(
        self, mock_exec, client: AsyncClient, auth_headers: dict
    ):
        """Executing valid Python code returns output."""
        mock_exec.return_value = MOCK_EXECUTION_SUCCESS
        response = await client.post("/api/execute/run", json={
            "code": "print('Hello, World!')",
            "language": "python",
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["stdout"] == "Hello, World!\n"
        assert data["exit_code"] == 0
        assert data["timed_out"] is False

    @patch("app.services.code_executor.execute_code", new_callable=AsyncMock)
    async def test_execute_with_error(
        self, mock_exec, client: AsyncClient, auth_headers: dict
    ):
        """Executing code with errors returns stderr."""
        mock_exec.return_value = MOCK_EXECUTION_ERROR
        response = await client.post("/api/execute/run", json={
            "code": "print(undefined_var)",
            "language": "python",
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["exit_code"] == 1
        assert "NameError" in data["stderr"]

    @patch("app.services.code_executor.execute_code", new_callable=AsyncMock)
    async def test_execute_timeout(
        self, mock_exec, client: AsyncClient, auth_headers: dict
    ):
        """Code that runs too long is terminated."""
        mock_exec.return_value = MOCK_EXECUTION_TIMEOUT
        response = await client.post("/api/execute/run", json={
            "code": "while True: pass",
            "language": "python",
        }, headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["timed_out"] is True
        assert data["exit_code"] == 124

    @patch("app.services.code_executor.execute_code", new_callable=AsyncMock)
    async def test_execute_with_stdin(
        self, mock_exec, client: AsyncClient, auth_headers: dict
    ):
        """Code execution with stdin input."""
        mock_exec.return_value = {
            "stdout": "HELLO\n",
            "stderr": "",
            "exit_code": 0,
            "execution_time_ms": 35.0,
            "memory_used_mb": 11.0,
            "timed_out": False,
        }
        response = await client.post("/api/execute/run", json={
            "code": "print(input().upper())",
            "language": "python",
            "stdin_input": "hello",
        }, headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["stdout"] == "HELLO\n"

    @patch("app.services.code_executor.execute_code", new_callable=AsyncMock)
    async def test_execute_javascript(
        self, mock_exec, client: AsyncClient, auth_headers: dict
    ):
        """Executing JavaScript code."""
        mock_exec.return_value = {
            "stdout": "42\n",
            "stderr": "",
            "exit_code": 0,
            "execution_time_ms": 50.0,
            "memory_used_mb": 15.0,
            "timed_out": False,
        }
        response = await client.post("/api/execute/run", json={
            "code": "console.log(6 * 7)",
            "language": "javascript",
        }, headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["exit_code"] == 0

    async def test_execute_unauthenticated(self, client: AsyncClient):
        """Executing code without auth fails."""
        response = await client.post("/api/execute/run", json={
            "code": "print('hack')",
            "language": "python",
        })
        assert response.status_code in (401, 403)
