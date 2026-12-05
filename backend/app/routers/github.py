from fastapi import APIRouter, Depends, HTTPException, Query
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.github import (
    CommitRequest, CommitResponse, CreateBranchRequest,
)
from app.services.github_service import (
    get_oauth_url, exchange_code_for_token, get_github_user,
    list_repos, get_repo_contents, get_file_content,
    commit_and_push, list_branches, create_branch,
)

router = APIRouter(prefix="/api/github", tags=["GitHub"])


@router.get("/oauth/url")
async def github_oauth_url(current_user: User = Depends(get_current_user)):
    """Get GitHub OAuth authorization URL."""
    url = get_oauth_url(state=str(current_user.id))
    return {"url": url}


@router.post("/oauth/callback")
async def github_oauth_callback(
    code: str,
    state: str = "",
    current_user: User = Depends(get_current_user),
):
    """Exchange OAuth code for access token."""
    access_token = await exchange_code_for_token(code)
    if not access_token:
        raise HTTPException(status_code=400, detail="Failed to authenticate with GitHub")

    github_user = await get_github_user(access_token)
    return {
        "access_token": access_token,
        "github_user": {
            "login": github_user.get("login", ""),
            "name": github_user.get("name", ""),
            "avatar_url": github_user.get("avatar_url", ""),
            "html_url": github_user.get("html_url", ""),
        },
    }


@router.get("/repos")
async def github_list_repos(
    github_token: str = Query(...),
    page: int = 1,
    current_user: User = Depends(get_current_user),
):
    """List user's GitHub repositories."""
    repos = await list_repos(github_token, page=page)
    return repos


@router.get("/repos/{owner}/{repo}/contents")
async def github_repo_contents(
    owner: str,
    repo: str,
    path: str = "",
    ref: str = "",
    github_token: str = Query(...),
    current_user: User = Depends(get_current_user),
):
    """Get repository file listing."""
    contents = await get_repo_contents(github_token, owner, repo, path, ref)
    return contents


@router.get("/repos/{owner}/{repo}/file")
async def github_file_content(
    owner: str,
    repo: str,
    path: str = Query(...),
    ref: str = "",
    github_token: str = Query(...),
    current_user: User = Depends(get_current_user),
):
    """Get a file's content from a repository."""
    content = await get_file_content(github_token, owner, repo, path, ref)
    return content


@router.post("/commit", response_model=CommitResponse)
async def github_commit(
    request: CommitRequest,
    github_token: str = Query(...),
    current_user: User = Depends(get_current_user),
):
    """Commit and push code to a GitHub repository."""
    result = await commit_and_push(
        github_token, request.owner, request.repo,
        request.path, request.content, request.message,
        request.branch, request.sha,
    )
    return result


@router.get("/repos/{owner}/{repo}/branches")
async def github_branches(
    owner: str,
    repo: str,
    github_token: str = Query(...),
    current_user: User = Depends(get_current_user),
):
    """List repository branches."""
    branches = await list_branches(github_token, owner, repo)
    return branches


@router.post("/repos/branch")
async def github_create_branch(
    request: CreateBranchRequest,
    github_token: str = Query(...),
    current_user: User = Depends(get_current_user),
):
    """Create a new branch."""
    result = await create_branch(
        github_token, request.owner, request.repo,
        request.branch_name, request.from_branch,
    )
    return result
