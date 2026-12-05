import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import UserAvatar, { getColorForUser } from '../components/UserAvatar';
import { useAuth } from '../contexts/AuthContext';
import useWebSocket from '../hooks/useWebSocket';
import { getDocument, updateDocument, addCollaborator, getCollaborators } from '../services/api';

const LANGUAGES = [
  'python', 'javascript', 'typescript', 'java', 'cpp',
  'go', 'rust', 'html', 'css', 'sql',
];

const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    background: '#0d1117',
    overflow: 'hidden',
  },
  body: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
  },
  sidebar: {
    width: 260,
    background: '#161b22',
    borderRight: '1px solid #30363d',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'auto',
    flexShrink: 0,
  },
  sidebarCollapsed: {
    width: 0,
    overflow: 'hidden',
    border: 'none',
  },
  sideSection: {
    padding: '16px 18px',
    borderBottom: '1px solid #21262d',
  },
  sideLabel: {
    fontSize: '0.7rem',
    color: '#484f58',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: 8,
    fontWeight: 600,
  },
  titleInput: {
    width: '100%',
    padding: '8px 10px',
    background: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: 6,
    color: '#c9d1d9',
    fontSize: '0.9rem',
    outline: 'none',
  },
  select: {
    width: '100%',
    padding: '8px 10px',
    background: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: 6,
    color: '#c9d1d9',
    fontSize: '0.9rem',
    outline: 'none',
  },
  shareRow: {
    display: 'flex',
    gap: 6,
  },
  shareInput: {
    flex: 1,
    padding: '7px 10px',
    background: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: 6,
    color: '#c9d1d9',
    fontSize: '0.82rem',
    outline: 'none',
  },
  shareBtn: {
    padding: '7px 12px',
    borderRadius: 6,
    border: 'none',
    background: '#238636',
    color: '#fff',
    fontSize: '0.82rem',
    fontWeight: 600,
    flexShrink: 0,
  },
  collaborator: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '5px 0',
    fontSize: '0.85rem',
    color: '#c9d1d9',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    flexShrink: 0,
  },
  saveStatus: {
    fontSize: '0.8rem',
    padding: '12px 18px',
    color: '#484f58',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  editorArea: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  editorTopBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 16px',
    background: '#161b22',
    borderBottom: '1px solid #21262d',
    minHeight: 44,
    flexShrink: 0,
  },
  topBarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  toggleBtn: {
    padding: '4px 8px',
    borderRadius: 4,
    border: '1px solid #30363d',
    background: 'transparent',
    color: '#8b949e',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    flexShrink: 0,
  },
  connectionText: {
    fontSize: '0.8rem',
    color: '#8b949e',
  },
  usersBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  editorWrap: {
    flex: 1,
    overflow: 'hidden',
  },
};

export default function EditorPage() {
  const { id: documentId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [doc, setDoc] = useState(null);
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('python');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [saveStatus, setSaveStatus] = useState('saved'); // saved | saving | unsaved
  const [collabEmail, setCollabEmail] = useState('');
  const [collaborators, setCollaborators] = useState([]);

  const editorRef = useRef(null);
  const isRemoteChange = useRef(false);
  const saveTimerRef = useRef(null);
  const decorationsRef = useRef([]);
  const cursorDecorationsRef = useRef({});

  const {
    isConnected,
    activeUsers,
    sendCodeChange,
    sendCursorMove,
    onCodeChangeRef,
    onCursorMoveRef,
    onFullSyncRef,
  } = useWebSocket(documentId, token);

  // Fetch document
  useEffect(() => {
    const fetchDoc = async () => {
      try {
        const res = await getDocument(documentId);
        setDoc(res.data);
        setTitle(res.data.title);
        setLanguage(res.data.language);
      } catch {
        toast.error('Document not found');
        navigate('/');
      }
    };
    fetchDoc();
  }, [documentId, navigate]);

  // Fetch collaborators
  useEffect(() => {
    const fetchCollabs = async () => {
      try {
        const res = await getCollaborators(documentId);
        setCollaborators(res.data);
      } catch {
        // ignore
      }
    };
    if (documentId) fetchCollabs();
  }, [documentId]);

  // Handle full sync from WebSocket
  onFullSyncRef.current = useCallback((data) => {
    if (editorRef.current && data.content !== undefined) {
      isRemoteChange.current = true;
      editorRef.current.setValue(data.content);
      isRemoteChange.current = false;
    }
  }, []);

  // Handle incoming code changes
  onCodeChangeRef.current = useCallback((data) => {
    if (!editorRef.current || data.user_id === user?.id) return;
    isRemoteChange.current = true;
    const model = editorRef.current.getModel();
    if (data.changes && model) {
      // Apply each change operation
      const edits = data.changes.map((change) => ({
        range: {
          startLineNumber: change.range.startLineNumber,
          startColumn: change.range.startColumn,
          endLineNumber: change.range.endLineNumber,
          endColumn: change.range.endColumn,
        },
        text: change.text,
      }));
      model.pushEditOperations([], edits, () => null);
    } else if (data.full_content !== undefined) {
      editorRef.current.setValue(data.full_content);
    }
    isRemoteChange.current = false;
  }, [user]);

  // Handle cursor updates from other users
  onCursorMoveRef.current = useCallback((data) => {
    if (!editorRef.current || data.user_id === user?.id) return;
    const editor = editorRef.current;
    const color = getColorForUser(data.username || data.user_id);

    // Remove old decorations for this user
    const oldDecos = cursorDecorationsRef.current[data.user_id] || [];

    const newDecos = editor.deltaDecorations(oldDecos, [
      {
        range: {
          startLineNumber: data.lineNumber,
          startColumn: data.column,
          endLineNumber: data.lineNumber,
          endColumn: data.column + 1,
        },
        options: {
          className: `remote-cursor-${data.user_id}`,
          beforeContentClassName: `remote-cursor-line`,
          hoverMessage: { value: data.username || 'User' },
          stickiness: 1,
        },
      },
    ]);

    cursorDecorationsRef.current[data.user_id] = newDecos;

    // Inject dynamic cursor color style
    const styleId = `cursor-style-${data.user_id}`;
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      .remote-cursor-${data.user_id} {
        background: ${color}40;
        border-left: 2px solid ${color};
      }
    `;
  }, [user]);

  // Auto-save every 30s
  useEffect(() => {
    const interval = setInterval(() => {
      if (editorRef.current && saveStatus === 'unsaved') {
        saveToDB();
      }
    }, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line
  }, [saveStatus, documentId]);

  // Save on page unload
  useEffect(() => {
    const handleUnload = () => {
      saveToDB();
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
    // eslint-disable-next-line
  }, [documentId]);

  const saveToDB = async () => {
    if (!editorRef.current) return;
    setSaveStatus('saving');
    try {
      await updateDocument(documentId, {
        content: editorRef.current.getValue(),
        title,
        language,
      });
      setSaveStatus('saved');
    } catch {
      setSaveStatus('unsaved');
    }
  };

  const handleEditorDidMount = (editor) => {
    editorRef.current = editor;

    // Send cursor position on selection change
    editor.onDidChangeCursorPosition((e) => {
      sendCursorMove({
        lineNumber: e.position.lineNumber,
        column: e.position.column,
      });
    });
  };

  const handleEditorChange = (value) => {
    if (isRemoteChange.current) return;
    setSaveStatus('unsaved');

    // Send full content for sync — a production system would use OT or CRDT
    const fullContent = editorRef.current?.getValue() || '';
    sendCodeChange(null, {
      lineNumber: editorRef.current?.getPosition()?.lineNumber || 1,
      column: editorRef.current?.getPosition()?.column || 1,
    }, fullContent);

    // Debounced save
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveToDB(), 5000);
  };

  const handleAddCollaborator = async () => {
    if (!collabEmail.trim()) return;
    try {
      await addCollaborator(documentId, collabEmail.trim());
      toast.success(`Added ${collabEmail}`);
      setCollabEmail('');
      const res = await getCollaborators(documentId);
      setCollaborators(res.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add collaborator');
    }
  };

  const handleTitleBlur = async () => {
    if (title !== doc?.title) {
      await saveToDB();
    }
  };

  if (!doc) {
    return (
      <div style={styles.page}>
        <Navbar />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b949e' }}>
          Loading document...
        </div>
      </div>
    );
  }

  const saveIndicator = {
    saved: { color: '#3fb950', text: 'Saved' },
    saving: { color: '#d29922', text: 'Saving...' },
    unsaved: { color: '#8b949e', text: 'Unsaved changes' },
  }[saveStatus];

  return (
    <div style={styles.page}>
      <Navbar />
      <div style={styles.body}>
        {/* Sidebar */}
        <div style={sidebarOpen ? styles.sidebar : { ...styles.sidebar, ...styles.sidebarCollapsed }}>
          {/* Title */}
          <div style={styles.sideSection}>
            <div style={styles.sideLabel}>Title</div>
            <input
              style={styles.titleInput}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleBlur}
            />
          </div>

          {/* Language */}
          <div style={styles.sideSection}>
            <div style={styles.sideLabel}>Language</div>
            <select
              style={styles.select}
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setSaveStatus('unsaved');
              }}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang.charAt(0).toUpperCase() + lang.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Share */}
          <div style={styles.sideSection}>
            <div style={styles.sideLabel}>Share</div>
            <div style={styles.shareRow}>
              <input
                style={styles.shareInput}
                value={collabEmail}
                onChange={(e) => setCollabEmail(e.target.value)}
                placeholder="Email address"
                onKeyDown={(e) => e.key === 'Enter' && handleAddCollaborator()}
              />
              <button style={styles.shareBtn} onClick={handleAddCollaborator}>
                Add
              </button>
            </div>
            {collaborators.length > 0 && (
              <div style={{ marginTop: 10 }}>
                {collaborators.map((c) => (
                  <div key={c.user_id || c.email} style={styles.collaborator}>
                    <UserAvatar username={c.username || c.email} size={22} />
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.username || c.email}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: '#484f58' }}>{c.permission}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Users */}
          <div style={styles.sideSection}>
            <div style={styles.sideLabel}>Online ({activeUsers.length})</div>
            {activeUsers.map((u) => (
              <div key={u.user_id} style={styles.collaborator}>
                <span style={{ ...styles.statusDot, background: '#3fb950' }} />
                <span>{u.username || 'User'}</span>
              </div>
            ))}
            {activeUsers.length === 0 && (
              <div style={{ fontSize: '0.82rem', color: '#484f58' }}>No other users online</div>
            )}
          </div>

          {/* Save Status */}
          <div style={{ marginTop: 'auto' }}>
            <div style={styles.saveStatus}>
              <span style={{ ...styles.statusDot, background: saveIndicator.color }} />
              {saveIndicator.text}
            </div>
          </div>
        </div>

        {/* Editor Area */}
        <div style={styles.editorArea}>
          {/* Top Bar */}
          <div style={styles.editorTopBar}>
            <div style={styles.topBarLeft}>
              <button
                style={styles.toggleBtn}
                onClick={() => setSidebarOpen((v) => !v)}
                title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              >
                {sidebarOpen ? '←' : '→'}
              </button>
              <span
                style={{
                  ...styles.connectionDot,
                  background: isConnected ? '#3fb950' : '#f85149',
                }}
              />
              <span style={styles.connectionText}>
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            <div style={styles.usersBar}>
              {activeUsers.map((u) => (
                <UserAvatar key={u.user_id} username={u.username || 'U'} size={28} />
              ))}
            </div>
          </div>

          {/* Monaco Editor */}
          <div style={styles.editorWrap}>
            <Editor
              height="100%"
              language={language === 'cpp' ? 'cpp' : language}
              theme="vs-dark"
              value={doc.content || ''}
              onMount={handleEditorDidMount}
              onChange={handleEditorChange}
              options={{
                fontSize: 14,
                fontFamily: "'Cascadia Code', 'Fira Code', 'JetBrains Mono', Consolas, monospace",
                minimap: { enabled: true },
                wordWrap: 'on',
                automaticLayout: true,
                scrollBeyondLastLine: false,
                padding: { top: 12 },
                cursorBlinking: 'smooth',
                smoothScrolling: true,
                bracketPairColorization: { enabled: true },
                renderLineHighlight: 'line',
                lineNumbers: 'on',
                tabSize: 4,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
