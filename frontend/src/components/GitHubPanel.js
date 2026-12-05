import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  getGitHubOAuthUrl, gitHubCallback, getGitHubRepos,
  getRepoContents, getRepoFile, gitHubCommit,
} from '../services/api';

const styles = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    overflow: 'hidden',
  },
  header: {
    padding: '10px 14px',
    borderBottom: '1px solid var(--border)',
    fontSize: 11.5,
    fontWeight: 600,
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    letterSpacing: '0.05em',
  },
  body: {
    flex: 1,
    overflow: 'auto',
    padding: 14,
  },
  connectBtn: {
    width: '100%',
    padding: '9px 0',
    borderRadius: 6,
    border: '1px solid var(--border-strong)',
    background: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    marginBottom: 12,
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 12px',
    background: 'var(--bg-canvas)',
    borderRadius: 6,
    border: '1px solid var(--border)',
    marginBottom: 12,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: '50%',
  },
  repoItem: {
    padding: '8px 10px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border)',
    borderRadius: 6,
    marginBottom: 4,
    cursor: 'pointer',
    fontSize: 12.5,
  },
  repoName: {
    fontWeight: 600,
    color: '#8bb0ff',
  },
  repoDesc: {
    fontSize: 11.5,
    color: 'var(--text-muted)',
    marginTop: 2,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  fileItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '6px 10px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border)',
    borderRadius: 5,
    marginBottom: 3,
    cursor: 'pointer',
    fontSize: 12.5,
  },
  backBtn: {
    padding: '4px 10px',
    borderRadius: 5,
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--text-secondary)',
    fontSize: 11.5,
    cursor: 'pointer',
    marginBottom: 8,
  },
  commitSection: {
    marginTop: 12,
    padding: '10px 12px',
    background: 'var(--bg-canvas)',
    borderRadius: 6,
    border: '1px solid var(--border)',
  },
  input: {
    width: '100%',
    padding: '7px 10px',
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: 5,
    color: 'var(--text-primary)',
    fontSize: 12.5,
    outline: 'none',
    marginBottom: 8,
    boxSizing: 'border-box',
  },
  commitBtn: {
    width: '100%',
    padding: '8px 0',
    borderRadius: 6,
    border: 'none',
    background: 'var(--accent)',
    color: '#fff',
    fontSize: 12.5,
    fontWeight: 600,
    cursor: 'pointer',
  },
  disconnectBtn: {
    padding: '4px 8px',
    borderRadius: 4,
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--red)',
    fontSize: 11,
    cursor: 'pointer',
  },
  label: {
    fontSize: 11,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    fontWeight: 600,
    marginBottom: 6,
  },
  hint: {
    fontSize: 12,
    color: 'var(--text-muted)',
    textAlign: 'center',
    padding: 16,
  },
};

export default function GitHubPanel({ getCode, getLanguage, onImportFile }) {
  const [ghToken, setGhToken] = useState(() => sessionStorage.getItem('gh_token') || '');
  const [ghUser, setGhUser] = useState(null);
  const [repos, setRepos] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [contents, setContents] = useState([]);
  const [currentPath, setCurrentPath] = useState('');
  const [commitMsg, setCommitMsg] = useState('');
  const [commitPath, setCommitPath] = useState('');
  const [fileSha, setFileSha] = useState('');
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('repos');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('gh_code');
    if (code) {
      handleOAuthCallback(code);
      window.history.replaceState({}, '', window.location.pathname);
    }
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if (ghToken && !ghUser) {
      loadRepos();
    }
    // eslint-disable-next-line
  }, [ghToken]);

  const handleConnect = async () => {
    try {
      const res = await getGitHubOAuthUrl();
      window.open(res.data.url, '_blank', 'width=600,height=700');
    } catch {
      toast.error('Failed to get GitHub OAuth URL. Check server configuration.');
    }
  };

  const handleOAuthCallback = async (code) => {
    try {
      const res = await gitHubCallback(code, '');
      const token = res.data.access_token;
      setGhToken(token);
      setGhUser(res.data.github_user);
      sessionStorage.setItem('gh_token', token);
      toast.success(`Connected as ${res.data.github_user.login}`);
      loadRepos(token);
    } catch {
      toast.error('GitHub authentication failed');
    }
  };

  const handleDisconnect = () => {
    setGhToken('');
    setGhUser(null);
    setRepos([]);
    setSelectedRepo(null);
    sessionStorage.removeItem('gh_token');
    toast.success('Disconnected from GitHub');
  };

  const loadRepos = async (token) => {
    const t = token || ghToken;
    if (!t) return;
    setLoading(true);
    try {
      const res = await getGitHubRepos(t);
      setRepos(res.data);
    } catch {
      toast.error('Failed to load repos');
    } finally { setLoading(false); }
  };

  const openRepo = async (repo) => {
    setSelectedRepo(repo);
    setCurrentPath('');
    setView('files');
    await loadContents(repo.full_name.split('/')[0], repo.name, '');
  };

  const loadContents = async (owner, repo, path) => {
    setLoading(true);
    try {
      const res = await getRepoContents(ghToken, owner, repo, path);
      setContents(res.data);
      setCurrentPath(path);
    } catch {
      toast.error('Failed to load contents');
    } finally { setLoading(false); }
  };

  const handleFileClick = async (item) => {
    if (item.type === 'dir') {
      const [owner, repo] = selectedRepo.full_name.split('/');
      await loadContents(owner, repo, item.path);
    } else {
      setLoading(true);
      try {
        const [owner, repo] = selectedRepo.full_name.split('/');
        const res = await getRepoFile(ghToken, owner, repo, item.path);
        onImportFile(res.data.content, item.name);
        setFileSha(res.data.sha);
        setCommitPath(item.path);
        toast.success(`Imported ${item.name}`);
      } catch {
        toast.error('Failed to load file');
      } finally { setLoading(false); }
    }
  };

  const handleCommit = async () => {
    if (!selectedRepo || !commitMsg.trim()) {
      toast.error('Select a repo and enter a commit message');
      return;
    }
    const [owner, repo] = selectedRepo.full_name.split('/');
    const path = commitPath || `code.${getLanguage() === 'python' ? 'py' : getLanguage() === 'javascript' ? 'js' : getLanguage()}`;
    setLoading(true);
    try {
      const res = await gitHubCommit(ghToken, {
        owner, repo, path,
        content: getCode(),
        message: commitMsg,
        branch: selectedRepo.default_branch || 'main',
        sha: fileSha,
      });
      if (res.data.success) {
        toast.success('Committed successfully!');
        setCommitMsg('');
        setFileSha(res.data.sha);
      } else {
        toast.error(res.data.message || 'Commit failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Commit failed');
    } finally { setLoading(false); }
  };

  const goBack = () => {
    if (currentPath) {
      const parts = currentPath.split('/');
      parts.pop();
      const parentPath = parts.join('/');
      const [owner, repo] = selectedRepo.full_name.split('/');
      loadContents(owner, repo, parentPath);
    } else {
      setView('repos');
      setSelectedRepo(null);
    }
  };

  if (!ghToken) {
    return (
      <div style={styles.panel}>
        <div style={styles.header}>GitHub</div>
        <div style={styles.body}>
          <div style={styles.hint}>Connect your GitHub account to import repos, commit, and push code.</div>
          <button style={styles.connectBtn} onClick={handleConnect}>
            Connect GitHub Account
          </button>
          <div style={{ ...styles.hint, fontSize: '0.72rem' }}>
            Or paste a token manually:
          </div>
          <input
            style={styles.input}
            placeholder="GitHub Personal Access Token"
            value=""
            onChange={(e) => { setGhToken(e.target.value); sessionStorage.setItem('gh_token', e.target.value); }}
          />
        </div>
      </div>
    );
  }

  return (
    <div style={styles.panel}>
      <div style={styles.header}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>GitHub</span>
          <button style={styles.disconnectBtn} onClick={handleDisconnect}>Disconnect</button>
        </div>
      </div>
      <div style={styles.body}>
        {ghUser && (
          <div style={styles.userInfo}>
            {ghUser.avatar_url && <img src={ghUser.avatar_url} alt="" style={styles.avatar} />}
            <div>
              <div style={{ fontWeight: 600 }}>{ghUser.name || ghUser.login}</div>
              <div style={{ fontSize: '0.75rem', color: '#484f58' }}>@{ghUser.login}</div>
            </div>
          </div>
        )}

        {view === 'repos' && (
          <>
            <div style={styles.label}>Your Repositories</div>
            {loading && <div style={styles.hint}>Loading...</div>}
            {repos.map((r) => (
              <div key={r.id} style={styles.repoItem} onClick={() => openRepo(r)}>
                <div style={styles.repoName}>{r.name} {r.private ? '(private)' : ''}</div>
                <div style={styles.repoDesc}>{r.description || r.language || 'No description'}</div>
              </div>
            ))}
          </>
        )}

        {view === 'files' && selectedRepo && (
          <>
            <button style={styles.backBtn} onClick={goBack}>
              {currentPath ? 'Back' : 'All Repos'}
            </button>
            <div style={{ ...styles.label, marginBottom: 4 }}>
              {selectedRepo.name}{currentPath ? `/${currentPath}` : ''}
            </div>
            {loading && <div style={styles.hint}>Loading...</div>}
            {contents.map((item) => (
              <div key={item.path} style={styles.fileItem} onClick={() => handleFileClick(item)}>
                <span>{item.type === 'dir' ? '📁' : '📄'}</span>
                <span>{item.name}</span>
              </div>
            ))}

            <div style={styles.commitSection}>
              <div style={styles.label}>Commit & Push</div>
              <input
                style={styles.input}
                placeholder="File path (e.g., main.py)"
                value={commitPath}
                onChange={(e) => setCommitPath(e.target.value)}
              />
              <input
                style={styles.input}
                placeholder="Commit message"
                value={commitMsg}
                onChange={(e) => setCommitMsg(e.target.value)}
              />
              <button style={styles.commitBtn} onClick={handleCommit} disabled={loading}>
                {loading ? 'Committing...' : 'Commit & Push'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
