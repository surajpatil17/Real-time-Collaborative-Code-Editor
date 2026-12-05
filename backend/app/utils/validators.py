"""
Input validation utilities for the Collaborative Code Editor.

Provides validators for:
- Room names and codes
- Code content (size limits, encoding)
- Language identifiers
- Password strength
- Email format
"""

import re
from typing import Optional


# Supported programming languages and their metadata
SUPPORTED_LANGUAGES = {
    "python": {
        "display_name": "Python",
        "file_extension": ".py",
        "mime_type": "text/x-python",
        "monaco_language": "python",
        "comment_single": "#",
        "comment_multi_start": '"""',
        "comment_multi_end": '"""',
    },
    "javascript": {
        "display_name": "JavaScript",
        "file_extension": ".js",
        "mime_type": "application/javascript",
        "monaco_language": "javascript",
        "comment_single": "//",
        "comment_multi_start": "/*",
        "comment_multi_end": "*/",
    },
    "typescript": {
        "display_name": "TypeScript",
        "file_extension": ".ts",
        "mime_type": "application/typescript",
        "monaco_language": "typescript",
        "comment_single": "//",
        "comment_multi_start": "/*",
        "comment_multi_end": "*/",
    },
    "java": {
        "display_name": "Java",
        "file_extension": ".java",
        "mime_type": "text/x-java",
        "monaco_language": "java",
        "comment_single": "//",
        "comment_multi_start": "/*",
        "comment_multi_end": "*/",
    },
    "cpp": {
        "display_name": "C++",
        "file_extension": ".cpp",
        "mime_type": "text/x-c++src",
        "monaco_language": "cpp",
        "comment_single": "//",
        "comment_multi_start": "/*",
        "comment_multi_end": "*/",
    },
    "go": {
        "display_name": "Go",
        "file_extension": ".go",
        "mime_type": "text/x-go",
        "monaco_language": "go",
        "comment_single": "//",
        "comment_multi_start": "/*",
        "comment_multi_end": "*/",
    },
    "rust": {
        "display_name": "Rust",
        "file_extension": ".rs",
        "mime_type": "text/x-rust",
        "monaco_language": "rust",
        "comment_single": "//",
        "comment_multi_start": "/*",
        "comment_multi_end": "*/",
    },
    "html": {
        "display_name": "HTML",
        "file_extension": ".html",
        "mime_type": "text/html",
        "monaco_language": "html",
        "comment_single": None,
        "comment_multi_start": "<!--",
        "comment_multi_end": "-->",
    },
    "css": {
        "display_name": "CSS",
        "file_extension": ".css",
        "mime_type": "text/css",
        "monaco_language": "css",
        "comment_single": None,
        "comment_multi_start": "/*",
        "comment_multi_end": "*/",
    },
    "sql": {
        "display_name": "SQL",
        "file_extension": ".sql",
        "mime_type": "application/sql",
        "monaco_language": "sql",
        "comment_single": "--",
        "comment_multi_start": "/*",
        "comment_multi_end": "*/",
    },
}

# Validation constants
MAX_ROOM_NAME_LENGTH = 255
MIN_ROOM_NAME_LENGTH = 1
MAX_CODE_SIZE_BYTES = 1_000_000  # 1 MB
MAX_CHAT_MESSAGE_LENGTH = 2000
MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 128
ROOM_CODE_PATTERN = re.compile(r"^[A-Za-z0-9_-]{6,20}$")
USERNAME_PATTERN = re.compile(r"^[A-Za-z0-9_-]{3,50}$")
EMAIL_PATTERN = re.compile(
    r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
)


def validate_room_name(name: str) -> tuple[bool, Optional[str]]:
    """Validate a room name.

    Returns:
        (is_valid, error_message) — error_message is None if valid.
    """
    if not name or not name.strip():
        return False, "Room name cannot be empty"
    name = name.strip()
    if len(name) < MIN_ROOM_NAME_LENGTH:
        return False, f"Room name must be at least {MIN_ROOM_NAME_LENGTH} character"
    if len(name) > MAX_ROOM_NAME_LENGTH:
        return False, f"Room name cannot exceed {MAX_ROOM_NAME_LENGTH} characters"
    return True, None


def validate_language(language: str) -> tuple[bool, Optional[str]]:
    """Validate that the language is supported.

    Returns:
        (is_valid, error_message)
    """
    if not language:
        return False, "Language cannot be empty"
    if language.lower() not in SUPPORTED_LANGUAGES:
        supported = ", ".join(sorted(SUPPORTED_LANGUAGES.keys()))
        return False, f"Unsupported language '{language}'. Supported: {supported}"
    return True, None


def validate_code_content(content: str) -> tuple[bool, Optional[str]]:
    """Validate code content size and encoding.

    Returns:
        (is_valid, error_message)
    """
    if content is None:
        return False, "Content cannot be None"
    byte_size = len(content.encode("utf-8"))
    if byte_size > MAX_CODE_SIZE_BYTES:
        mb = MAX_CODE_SIZE_BYTES / (1024 * 1024)
        return False, f"Code content exceeds maximum size of {mb:.0f} MB"
    return True, None


def validate_chat_message(message: str) -> tuple[bool, Optional[str]]:
    """Validate a chat message.

    Returns:
        (is_valid, error_message)
    """
    if not message or not message.strip():
        return False, "Message cannot be empty"
    if len(message) > MAX_CHAT_MESSAGE_LENGTH:
        return False, f"Message cannot exceed {MAX_CHAT_MESSAGE_LENGTH} characters"
    return True, None


def validate_username(username: str) -> tuple[bool, Optional[str]]:
    """Validate a username.

    Returns:
        (is_valid, error_message)
    """
    if not username:
        return False, "Username cannot be empty"
    if not USERNAME_PATTERN.match(username):
        return (
            False,
            "Username must be 3-50 characters, only letters, numbers, hyphens, underscores",
        )
    return True, None


def validate_email(email: str) -> tuple[bool, Optional[str]]:
    """Validate an email address format.

    Returns:
        (is_valid, error_message)
    """
    if not email:
        return False, "Email cannot be empty"
    if not EMAIL_PATTERN.match(email):
        return False, "Invalid email format"
    return True, None


def validate_password(password: str) -> tuple[bool, Optional[str]]:
    """Validate password strength.

    Requirements:
    - At least 8 characters
    - At most 128 characters

    Returns:
        (is_valid, error_message)
    """
    if not password:
        return False, "Password cannot be empty"
    if len(password) < MIN_PASSWORD_LENGTH:
        return False, f"Password must be at least {MIN_PASSWORD_LENGTH} characters"
    if len(password) > MAX_PASSWORD_LENGTH:
        return False, f"Password cannot exceed {MAX_PASSWORD_LENGTH} characters"
    return True, None


def validate_room_code(code: str) -> tuple[bool, Optional[str]]:
    """Validate a room code format.

    Returns:
        (is_valid, error_message)
    """
    if not code:
        return False, "Room code cannot be empty"
    if not ROOM_CODE_PATTERN.match(code):
        return False, "Room code must be 6-20 alphanumeric characters"
    return True, None


def get_language_info(language: str) -> Optional[dict]:
    """Get metadata for a supported language.

    Returns:
        Language info dict or None if unsupported.
    """
    return SUPPORTED_LANGUAGES.get(language.lower())


def get_file_extension(language: str) -> str:
    """Get the file extension for a language.

    Returns:
        Extension (e.g., '.py') or '.txt' as fallback.
    """
    info = get_language_info(language)
    return info["file_extension"] if info else ".txt"


def sanitize_code_for_display(code: str, max_lines: int = 100) -> str:
    """Truncate code for display in previews or logs.

    Args:
        code: Full code content.
        max_lines: Maximum lines to keep.

    Returns:
        Truncated code with a note if truncated.
    """
    lines = code.split("\n")
    if len(lines) <= max_lines:
        return code
    truncated = "\n".join(lines[:max_lines])
    remaining = len(lines) - max_lines
    return f"{truncated}\n\n# ... ({remaining} more lines)"
