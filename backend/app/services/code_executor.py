import asyncio
import logging
import tempfile
import os
import uuid
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

# Language configurations
LANGUAGE_CONFIG = {
    "python": {
        "image": "python:3.11-slim",
        "filename": "main.py",
        "compile_cmd": None,
        "run_cmd": "python -u main.py",
    },
    "javascript": {
        "image": "node:18-slim",
        "filename": "main.js",
        "compile_cmd": None,
        "run_cmd": "node main.js",
    },
    "typescript": {
        "image": "node:18-slim",
        "filename": "main.ts",
        "compile_cmd": "npx -y ts-node main.ts",
        "run_cmd": None,  # Compile command runs it
    },
    "java": {
        "image": "openjdk:17-slim",
        "filename": "Main.java",
        "compile_cmd": "javac Main.java",
        "run_cmd": "java Main",
    },
    "cpp": {
        "image": "gcc:latest",
        "filename": "main.cpp",
        "compile_cmd": "g++ -o main main.cpp -std=c++17",
        "run_cmd": "./main",
    },
    "go": {
        "image": "golang:1.21-alpine",
        "filename": "main.go",
        "compile_cmd": None,
        "run_cmd": "go run main.go",
    },
    "rust": {
        "image": "rust:slim",
        "filename": "main.rs",
        "compile_cmd": "rustc main.rs -o main",
        "run_cmd": "./main",
    },
}


async def execute_code(code: str, language: str, stdin_input: str = "") -> dict:
    """Execute code in a Docker container with security restrictions.

    Returns: {stdout, stderr, exit_code, execution_time_ms, memory_used_mb, timed_out}
    """
    config = LANGUAGE_CONFIG.get(language)
    if not config:
        return {
            "stdout": "",
            "stderr": f"Unsupported language: {language}",
            "exit_code": 1,
            "execution_time_ms": 0,
            "memory_used_mb": 0,
            "timed_out": False,
        }

    try:
        import docker
        client = docker.from_env()
    except Exception as e:
        logger.error(f"Docker connection error: {e}")
        return {
            "stdout": "",
            "stderr": f"Docker not available: {str(e)}. Make sure Docker is running.",
            "exit_code": 1,
            "execution_time_ms": 0,
            "memory_used_mb": 0,
            "timed_out": False,
        }

    # Create temp directory with code file
    exec_id = str(uuid.uuid4())[:8]
    tmpdir = tempfile.mkdtemp(prefix=f"exec_{exec_id}_")
    code_path = os.path.join(tmpdir, config["filename"])

    try:
        # Write code to file
        with open(code_path, "w") as f:
            f.write(code)

        # Write stdin if provided
        stdin_path = os.path.join(tmpdir, "stdin.txt")
        with open(stdin_path, "w") as f:
            f.write(stdin_input)

        # Build the command
        if config["compile_cmd"] and config["run_cmd"]:
            cmd = f"cd /code && {config['compile_cmd']} && {config['run_cmd']}"
        elif config["compile_cmd"]:
            cmd = f"cd /code && {config['compile_cmd']}"
        else:
            cmd = f"cd /code && {config['run_cmd']}"

        if stdin_input:
            cmd = f"cd /code && cat stdin.txt | ({cmd.replace('cd /code && ', '')})"

        # Run in Docker container with security limits
        import time
        start_time = time.time()

        container = client.containers.run(
            image=config["image"],
            command=["sh", "-c", cmd],
            volumes={tmpdir: {"bind": "/code", "mode": "ro"}},
            working_dir="/code",
            mem_limit=settings.EXECUTION_MEMORY_LIMIT,
            cpu_quota=int(settings.EXECUTION_CPU_LIMIT * 100000),
            network_disabled=True,  # No network access
            read_only=False,
            remove=False,
            detach=True,
            user="nobody",
            security_opt=["no-new-privileges"],
        )

        # Wait with timeout
        try:
            result = container.wait(timeout=settings.EXECUTION_TIMEOUT)
            execution_time = (time.time() - start_time) * 1000

            stdout = container.logs(stdout=True, stderr=False).decode("utf-8", errors="replace")
            stderr = container.logs(stdout=False, stderr=True).decode("utf-8", errors="replace")
            exit_code = result.get("StatusCode", 1)
            timed_out = False

            # Get memory stats
            try:
                stats = container.stats(stream=False)
                memory_used = stats.get("memory_stats", {}).get("max_usage", 0) / (1024 * 1024)
            except Exception:
                memory_used = 0

        except Exception as timeout_err:
            # Timeout
            execution_time = settings.EXECUTION_TIMEOUT * 1000
            stdout = ""
            stderr = f"Execution timed out after {settings.EXECUTION_TIMEOUT} seconds"
            exit_code = 124
            timed_out = True
            memory_used = 0
            try:
                container.kill()
            except Exception:
                pass

        # Cleanup container
        try:
            container.remove(force=True)
        except Exception:
            pass

        return {
            "stdout": stdout[:10000],  # Limit output size
            "stderr": stderr[:5000],
            "exit_code": exit_code,
            "execution_time_ms": round(execution_time, 2),
            "memory_used_mb": round(memory_used, 2),
            "timed_out": timed_out,
        }

    except Exception as e:
        logger.error(f"Execution error: {e}")
        return {
            "stdout": "",
            "stderr": f"Execution error: {str(e)}",
            "exit_code": 1,
            "execution_time_ms": 0,
            "memory_used_mb": 0,
            "timed_out": False,
        }
    finally:
        # Cleanup temp files
        import shutil
        try:
            shutil.rmtree(tmpdir, ignore_errors=True)
        except Exception:
            pass
