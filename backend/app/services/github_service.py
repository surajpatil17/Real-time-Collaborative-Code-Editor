import logging
from typing import Optional
import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)

GITHUB_AUTH_URL = "https://github.com/login/oauth/authorize"
GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token"
GITHUB_API_URL = "https://api.github.com"


def get_oauth_url(state: str = "") -> str:
    """Generate GitHub OAuth authorization URL."""
    params = {
        "client_id": settings.GITHUB_CLIENT_ID,
        "redirect_uri": settings.GITHUB_REDIRECT_URI,
        "scope": "repo user",
        "state": state,
    }
    query = "&".join(f"{k}={v}" for k, v in params.items() if v)
    return f"{GITHUB_AUTH_URL}?{query}"


async def exchange_code_for_token(code: str) -> Optional[str]:
    """Exchange OAuth code for access token."""
    if not settings.GITHUB_CLIENT_ID or not settings.GITHUB_CLIENT_SECRET:
        return None

    async with httpx.AsyncClient() as client:
        response = await client.post(
            GITHUB_TOKEN_URL,
            json={
                "client_id": settings.GITHUB_CLIENT_ID,
                "client_secret": settings.GITHUB_CLIENT_SECRET,
                "code": code,
                "redirect_uri": settings.GITHUB_REDIRECT_URI,
            },
            headers={"Accept": "application/json"},
        )
        data = response.json()
        return data.get("access_token")


async def get_github_user(access_token: str) -> dict:
    """Get GitHub user profile."""
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{GITHUB_API_URL}/user",
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/vnd.github+json"},
        )
        return response.json()


async def list_repos(access_token: str, page: int = 1, per_page: int = 20) -> list:
    """List user's GitHub repositories."""
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{GITHUB_API_URL}/user/repos",
            params={"page": page, "per_page": per_page, "sort": "updated", "direction": "desc"},
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/vnd.github+json"},
        )
        repos = response.json()
        return [
            {
                "id": r["id"],
                "name": r["name"],
                "full_name": r["full_name"],
                "description": r.get("description", ""),
                "language": r.get("language", ""),
                "private": r["private"],
                "html_url": r["html_url"],
                "clone_url": r["clone_url"],
                "default_branch": r.get("default_branch", "main"),
                "updated_at": r["updated_at"],
            }
            for r in repos if isinstance(r, dict)
        ]


async def get_repo_contents(access_token: str, owner: str, repo: str, path: str = "", ref: str = "") -> list:
    """Get repository file/directory listing."""
    url = f"{GITHUB_API_URL}/repos/{owner}/{repo}/contents/{path}"
    params = {}
    if ref:
        params["ref"] = ref

    async with httpx.AsyncClient() as client:
        response = await client.get(
            url,
            params=params,
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/vnd.github+json"},
        )
        data = response.json()
        if isinstance(data, list):
            return [{"name": f["name"], "path": f["path"], "type": f["type"], "size": f.get("size", 0)} for f in data]
        return []


async def get_file_content(access_token: str, owner: str, repo: str, path: str, ref: str = "") -> dict:
    """Get a file's content from a repository."""
    url = f"{GITHUB_API_URL}/repos/{owner}/{repo}/contents/{path}"
    params = {}
    if ref:
        params["ref"] = ref

    async with httpx.AsyncClient() as client:
        response = await client.get(
            url,
            params=params,
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/vnd.github+json"},
        )
        data = response.json()
        if "content" in data:
            import base64
            content = base64.b64decode(data["content"]).decode("utf-8", errors="replace")
            return {"content": content, "sha": data["sha"], "path": data["path"], "name": data["name"]}
        return {"content": "", "sha": "", "path": path, "name": path.split("/")[-1]}


async def commit_and_push(
    access_token: str, owner: str, repo: str, path: str,
    content: str, message: str, branch: str = "main", sha: str = ""
) -> dict:
    """Create or update a file in a repository (commit + push)."""
    url = f"{GITHUB_API_URL}/repos/{owner}/{repo}/contents/{path}"

    import base64
    encoded_content = base64.b64encode(content.encode("utf-8")).decode("utf-8")

    payload = {
        "message": message,
        "content": encoded_content,
        "branch": branch,
    }
    if sha:
        payload["sha"] = sha  # Required for updates

    async with httpx.AsyncClient() as client:
        response = await client.put(
            url,
            json=payload,
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/vnd.github+json"},
        )
        data = response.json()
        return {
            "success": response.status_code in (200, 201),
            "sha": data.get("content", {}).get("sha", ""),
            "html_url": data.get("content", {}).get("html_url", ""),
            "message": data.get("message", ""),
        }


async def list_branches(access_token: str, owner: str, repo: str) -> list:
    """List repository branches."""
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{GITHUB_API_URL}/repos/{owner}/{repo}/branches",
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/vnd.github+json"},
        )
        branches = response.json()
        return [{"name": b["name"], "protected": b.get("protected", False)} for b in branches if isinstance(b, dict)]


async def create_branch(access_token: str, owner: str, repo: str, branch_name: str, from_branch: str = "main") -> dict:
    """Create a new branch."""
    async with httpx.AsyncClient() as client:
        # Get the SHA of the source branch
        ref_response = await client.get(
            f"{GITHUB_API_URL}/repos/{owner}/{repo}/git/ref/heads/{from_branch}",
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/vnd.github+json"},
        )
        ref_data = ref_response.json()
        sha = ref_data.get("object", {}).get("sha", "")

        if not sha:
            return {"success": False, "message": f"Branch '{from_branch}' not found"}

        # Create new branch
        create_response = await client.post(
            f"{GITHUB_API_URL}/repos/{owner}/{repo}/git/refs",
            json={"ref": f"refs/heads/{branch_name}", "sha": sha},
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/vnd.github+json"},
        )

        return {
            "success": create_response.status_code == 201,
            "message": create_response.json().get("message", "Branch created"),
        }
