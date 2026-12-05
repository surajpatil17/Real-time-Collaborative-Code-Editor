"""
Static code analysis utilities.

Provides basic code metrics and analysis without AI:
- Line counts (code, comments, blank)
- Complexity estimation
- Import/dependency extraction
- Code structure detection
"""

import re
from typing import Optional
from app.utils.validators import SUPPORTED_LANGUAGES, get_language_info


def count_lines(code: str) -> dict:
    """Count total, code, comment, and blank lines.

    Returns:
        {total, code, comment, blank}
    """
    if not code:
        return {"total": 0, "code": 0, "comment": 0, "blank": 0}

    lines = code.split("\n")
    total = len(lines)
    blank = sum(1 for line in lines if not line.strip())
    comment = 0
    code_lines = 0

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue
        if _is_comment_line(stripped):
            comment += 1
        else:
            code_lines += 1

    return {
        "total": total,
        "code": code_lines,
        "comment": comment,
        "blank": blank,
    }


def _is_comment_line(stripped_line: str) -> bool:
    """Check if a line is a comment in common languages."""
    comment_prefixes = ("#", "//", "--", "/*", "*/", "*", "<!--", "-->")
    return stripped_line.startswith(comment_prefixes)


def estimate_complexity(code: str, language: str = "python") -> dict:
    """Estimate code complexity using simple heuristics.

    This is NOT a real cyclomatic complexity calculator.
    It counts branching keywords to give a rough estimate.

    Returns:
        {score, level, factors}
    """
    if not code:
        return {"score": 0, "level": "empty", "factors": []}

    factors = []

    # Count branching constructs
    branch_patterns = {
        "python": [
            (r"\bif\b", "if statement"),
            (r"\belif\b", "elif branch"),
            (r"\belse\b", "else branch"),
            (r"\bfor\b", "for loop"),
            (r"\bwhile\b", "while loop"),
            (r"\btry\b", "try block"),
            (r"\bexcept\b", "except handler"),
            (r"\blambda\b", "lambda"),
            (r"\bwith\b", "context manager"),
        ],
        "javascript": [
            (r"\bif\b", "if statement"),
            (r"\belse\b", "else branch"),
            (r"\bfor\b", "for loop"),
            (r"\bwhile\b", "while loop"),
            (r"\bswitch\b", "switch statement"),
            (r"\bcase\b", "case clause"),
            (r"\btry\b", "try block"),
            (r"\bcatch\b", "catch handler"),
            (r"\b=>\b", "arrow function"),
            (r"\?\.", "optional chaining"),
            (r"\?\s", "ternary operator"),
        ],
    }

    patterns = branch_patterns.get(language, branch_patterns.get("python", []))
    score = 1  # Base complexity

    for pattern, name in patterns:
        matches = len(re.findall(pattern, code))
        if matches > 0:
            score += matches
            factors.append(f"{name}: {matches}")

    # Nesting depth estimation (indent levels)
    max_depth = _estimate_nesting_depth(code, language)
    if max_depth > 3:
        score += (max_depth - 3) * 2
        factors.append(f"deep nesting: {max_depth} levels")

    # Classify
    if score <= 5:
        level = "low"
    elif score <= 10:
        level = "moderate"
    elif score <= 20:
        level = "high"
    else:
        level = "very high"

    return {"score": score, "level": level, "factors": factors}


def _estimate_nesting_depth(code: str, language: str) -> int:
    """Estimate maximum nesting depth from indentation."""
    max_depth = 0
    for line in code.split("\n"):
        if not line.strip():
            continue
        if language == "python":
            # Count leading spaces (4 spaces = 1 level)
            spaces = len(line) - len(line.lstrip(" "))
            depth = spaces // 4
        else:
            # Count leading tabs or 2-space indents
            spaces = len(line) - len(line.lstrip())
            depth = spaces // 2
        max_depth = max(max_depth, depth)
    return max_depth


def extract_imports(code: str, language: str = "python") -> list[str]:
    """Extract import statements from code.

    Returns:
        List of imported module/package names.
    """
    imports = []

    if language == "python":
        # import X, from X import Y
        for match in re.finditer(r"^\s*import\s+([\w.]+)", code, re.MULTILINE):
            imports.append(match.group(1))
        for match in re.finditer(r"^\s*from\s+([\w.]+)\s+import", code, re.MULTILINE):
            imports.append(match.group(1))

    elif language in ("javascript", "typescript"):
        # import ... from 'X', require('X')
        for match in re.finditer(r"""from\s+['"]([@\w/.-]+)['"]""", code):
            imports.append(match.group(1))
        for match in re.finditer(r"""require\(['"]([@\w/.-]+)['"]\)""", code):
            imports.append(match.group(1))

    elif language == "java":
        for match in re.finditer(r"^\s*import\s+([\w.]+);", code, re.MULTILINE):
            imports.append(match.group(1))

    elif language == "go":
        # Single import or grouped imports
        for match in re.finditer(r'"([\w./]+)"', code):
            imports.append(match.group(1))

    elif language == "rust":
        for match in re.finditer(r"^\s*use\s+([\w:]+)", code, re.MULTILINE):
            imports.append(match.group(1))

    elif language == "cpp":
        for match in re.finditer(r"#include\s+[<\"]([\w./]+)[>\"]", code):
            imports.append(match.group(1))

    return sorted(set(imports))


def detect_functions(code: str, language: str = "python") -> list[dict]:
    """Detect function/method definitions in code.

    Returns:
        List of {name, line, params} dicts.
    """
    functions = []

    if language == "python":
        pattern = r"^\s*(?:async\s+)?def\s+(\w+)\s*\(([^)]*)\)"
        for i, line in enumerate(code.split("\n"), 1):
            m = re.match(pattern, line)
            if m:
                name = m.group(1)
                params = [p.strip().split(":")[0].strip() for p in m.group(2).split(",") if p.strip()]
                functions.append({"name": name, "line": i, "params": params})

    elif language in ("javascript", "typescript"):
        # function name(...) or const name = (...) =>
        for i, line in enumerate(code.split("\n"), 1):
            m = re.match(r"\s*(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)", line)
            if m:
                name = m.group(1)
                params = [p.strip().split(":")[0].strip().split("=")[0].strip() for p in m.group(2).split(",") if p.strip()]
                functions.append({"name": name, "line": i, "params": params})
            m2 = re.match(r"\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\(", line)
            if m2:
                functions.append({"name": m2.group(1), "line": i, "params": []})

    elif language == "java":
        pattern = r"\s*(?:public|private|protected)?\s*(?:static)?\s*\w+\s+(\w+)\s*\(([^)]*)\)"
        for i, line in enumerate(code.split("\n"), 1):
            m = re.match(pattern, line)
            if m:
                name = m.group(1)
                params = [p.strip().split()[-1] for p in m.group(2).split(",") if p.strip()]
                functions.append({"name": name, "line": i, "params": params})

    elif language == "go":
        pattern = r"^\s*func\s+(?:\([^)]+\)\s+)?(\w+)\s*\(([^)]*)\)"
        for i, line in enumerate(code.split("\n"), 1):
            m = re.match(pattern, line)
            if m:
                name = m.group(1)
                params = [p.strip().split()[-1] if p.strip() else "" for p in m.group(2).split(",") if p.strip()]
                functions.append({"name": name, "line": i, "params": params})

    return functions


def detect_classes(code: str, language: str = "python") -> list[dict]:
    """Detect class definitions in code.

    Returns:
        List of {name, line, parents} dicts.
    """
    classes = []

    if language == "python":
        for i, line in enumerate(code.split("\n"), 1):
            m = re.match(r"^\s*class\s+(\w+)(?:\(([^)]*)\))?:", line)
            if m:
                name = m.group(1)
                parents = [p.strip() for p in (m.group(2) or "").split(",") if p.strip()]
                classes.append({"name": name, "line": i, "parents": parents})

    elif language in ("javascript", "typescript"):
        for i, line in enumerate(code.split("\n"), 1):
            m = re.match(r"\s*(?:export\s+)?class\s+(\w+)(?:\s+extends\s+(\w+))?", line)
            if m:
                name = m.group(1)
                parents = [m.group(2)] if m.group(2) else []
                classes.append({"name": name, "line": i, "parents": parents})

    elif language == "java":
        for i, line in enumerate(code.split("\n"), 1):
            m = re.match(
                r"\s*(?:public\s+)?(?:abstract\s+)?class\s+(\w+)(?:\s+extends\s+(\w+))?",
                line,
            )
            if m:
                name = m.group(1)
                parents = [m.group(2)] if m.group(2) else []
                classes.append({"name": name, "line": i, "parents": parents})

    return classes


def get_code_summary(code: str, language: str = "python") -> dict:
    """Generate a comprehensive code summary.

    Returns:
        {
            line_counts: {total, code, comment, blank},
            complexity: {score, level, factors},
            imports: [str],
            functions: [{name, line, params}],
            classes: [{name, line, parents}],
            language: str,
        }
    """
    return {
        "line_counts": count_lines(code),
        "complexity": estimate_complexity(code, language),
        "imports": extract_imports(code, language),
        "functions": detect_functions(code, language),
        "classes": detect_classes(code, language),
        "language": language,
    }
