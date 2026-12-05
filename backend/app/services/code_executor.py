import asyncio
import logging
import os
import shutil
import sys
import tempfile
import time
import uuid

from app.core.config import settings

logger = logging.getLogger(__name__)

_EXE_EXT = ".exe" if os.name == "nt" else ""

# Language configurations
LANGUAGE_CONFIG = {
    "python": {
        "image": "python:3.11-slim",
        "filename": "main.py",
        "compile_cmd": None,
        "run_cmd": "python -u main.py",
        "local_compile": None,
        "local_run": [sys.executable, "-u", "main.py"],
    },
    "javascript": {
        "image": "node:18-slim",
        "filename": "main.js",
        "compile_cmd": None,
        "run_cmd": "node main.js",
        "local_compile": None,
        "local_run": ["node", "main.js"],
    },
    "typescript": {
        "image": "node:18-slim",
        "filename": "main.ts",
        "compile_cmd": "npx -y ts-node main.ts",
        "run_cmd": None,  # Compile command runs it
        "local_compile": None,
        "local_run": ["npx.cmd" if os.name == "nt" else "npx", "-y", "ts-node", "main.ts"],
    },
    "java": {
        "image": "openjdk:17-slim",
        "filename": "Main.java",
        "compile_cmd": "javac Main.java",
        "run_cmd": "java Main",
        "local_compile": ["javac", "Main.java"],
        "local_run": ["java", "Main"],
    },
    "cpp": {
        "image": "gcc:latest",
        "filename": "main.cpp",
        "compile_cmd": "g++ -o main main.cpp -std=c++17",
        "run_cmd": "./main",
        "local_compile": ["g++", "-o", f"main{_EXE_EXT}", "main.cpp", "-std=c++17"],
        "local_run": [f"main{_EXE_EXT}"],
    },
    "go": {
        "image": "golang:1.21-alpine",
        "filename": "main.go",
        "compile_cmd": None,
        "run_cmd": "go run main.go",
        "local_compile": None,
        "local_run": ["go", "run", "main.go"],
    },
    "rust": {
        "image": "rust:slim",
        "filename": "main.rs",
        "compile_cmd": "rustc main.rs -o main",
        "run_cmd": "./main",
        "local_compile": ["rustc", "main.rs", "-o", f"main{_EXE_EXT}"],
        "local_run": [f"main{_EXE_EXT}"],
    },
}


def _error_result(stderr: str, exit_code: int = 1, timed_out: bool = False, execution_time_ms: float = 0) -> dict:
    return {
        "stdout": "",
        "stderr": stderr,
        "exit_code": exit_code,
        "execution_time_ms": execution_time_ms,
        "memory_used_mb": 0,
        "timed_out": timed_out,
    }


async def _run_local_step(
    cmd: list[str], cwd: str, stdin_bytes: bytes, timeout: int
) -> tuple[str, str, int, bool]:
    """Run a single local subprocess with timeout enforcement."""
    executable = cmd[0]
    if not os.path.isabs(executable) and not os.path.exists(os.path.join(cwd, executable)):
        resolved = shutil.which(executable)
        if not resolved:
            raise FileNotFoundError(executable)
        cmd = [resolved, *cmd[1:]]
    elif not os.path.isabs(executable):
        cmd = [os.path.join(cwd, executable), *cmd[1:]]

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        cwd=cwd,
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    try:
        stdout_b, stderr_b = await asyncio.wait_for(
            proc.communicate(input=stdin_bytes), timeout=timeout
        )
        return (
            stdout_b.decode("utf-8", errors="replace"),
            stderr_b.decode("utf-8", errors="replace"),
            proc.returncode if proc.returncode is not None else 1,
            False,
        )
    except asyncio.TimeoutError:
        try:
            proc.kill()
            await proc.wait()
        except Exception:
            pass
        return (
            "",
            f"Execution timed out after {timeout} seconds",
            124,
            True,
        )


async def _execute_locally(code: str, config: dict, stdin_input: str = "") -> dict:
    """Execute code in a local temp directory when Docker is unavailable."""
    exec_id = str(uuid.uuid4())[:8]
    tmpdir = tempfile.mkdtemp(prefix=f"exec_{exec_id}_")
    code_path = os.path.join(tmpdir, config["filename"])

    try:
        with open(code_path, "w", encoding="utf-8") as f:
            f.write(code)

        start_time = time.perf_counter()

        if config["local_compile"]:
            stdout, stderr, exit_code, timed_out = await _run_local_step(
                config["local_compile"], tmpdir, b"", settings.EXECUTION_TIMEOUT
            )
            if timed_out or exit_code != 0:
                elapsed = round((time.perf_counter() - start_time) * 1000, 2)
                return {
                    "stdout": stdout[:10000],
                    "stderr": stderr[:5000],
                    "exit_code": exit_code,
                    "execution_time_ms": elapsed,
                    "memory_used_mb": 0,
                    "timed_out": timed_out,
                }

        stdout, stderr, exit_code, timed_out = await _run_local_step(
            config["local_run"],
            tmpdir,
            stdin_input.encode("utf-8") if stdin_input else b"",
            settings.EXECUTION_TIMEOUT,
        )
        elapsed = round((time.perf_counter() - start_time) * 1000, 2)
        return {
            "stdout": stdout[:10000],
            "stderr": stderr[:5000],
            "exit_code": exit_code,
            "execution_time_ms": elapsed,
            "memory_used_mb": 0,
            "timed_out": timed_out,
        }
    except FileNotFoundError as missing:
        return _error_result(
            f"Docker is not running and '{missing}' is not installed locally."
        )
    except Exception as e:
        logger.error(f"Local execution error: {e}")
        return _error_result(f"Execution error: {str(e)}")
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


async def execute_code(code: str, language: str, stdin_input: str = "") -> dict:
    """Execute code in a Docker container with security restrictions, or locally if Docker is unavailable.

    Returns: {stdout, stderr, exit_code, execution_time_ms, memory_used_mb, timed_out}
    """
    config = LANGUAGE_CONFIG.get(language)
    if not config:
        return _error_result(f"Unsupported language: {language}")

    try:
        import docker
        client = docker.from_env()
        client.ping()
    except Exception as e:
        logger.warning(f"Docker unavailable ({e}); falling back to local execution")
        return await _execute_locally(code, config, stdin_input)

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
