from typing import Optional
from pydantic import BaseModel


class GitHubOAuthCallback(BaseModel):
    code: str
    state: str = ""


class GitHubTokenResponse(BaseModel):
    access_token: str
    github_user: dict


class RepoInfo(BaseModel):
    id: int
    name: str
    full_name: str
    description: str
    language: str
    private: bool
    html_url: str
    clone_url: str
    default_branch: str
    updated_at: str


class FileContent(BaseModel):
    content: str
    sha: str
    path: str
    name: str


class CommitRequest(BaseModel):
    owner: str
    repo: str
    path: str
    content: str
    message: str
    branch: str = "main"
    sha: str = ""


class CommitResponse(BaseModel):
    success: bool
    sha: str = ""
    html_url: str = ""
    message: str = ""


class CreateBranchRequest(BaseModel):
    owner: str
    repo: str
    branch_name: str
    from_branch: str = "main"
