import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import UserAvatar, { getColorForUser } from '../components/UserAvatar';
import VersionHistory from '../components/VersionHistory';
import { useAuth } from '../contexts/AuthContext';
import useRoomWebSocket from '../hooks/useWebSocket';
import useYjs from '../hooks/useYjs';
import {
  getRoom,
  updateRoom,
  saveRoomContent,
  getRoomParticipants,
  removeParticipant,
} from '../services/api';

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
    width: 280,
    background: '#161b22',
    borderRight: '1px solid #30363d',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'auto',
    flexShrink: 0,
    transition: 'width 0.15s ease',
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
  codeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  roomCode: {
    fontFamily: "'Cascadia Code', 'Fira Code', Consolas, monospace",
    fontSize: '0.9rem',
    color: '#58a6ff',
    background: '#0d1117',
    padding: '5px 10px',
    borderRadius: 4,
    border: '1px solid #21262d',
    letterSpacing: '0.1em',
  },
  copyBtn: {
    padding: '5px 10px',
    borderRadius: 4,
    border: '1px solid #30363d',
    background: 'transparent',
    color: '#8b949e',
    fontSize: '0.78rem',
    cursor: 'pointer',
    flexShrink: 0,
  },
  inviteBtn: {
    width: '100%',
    padding: '7px 0',
    borderRadius: 6,
    border: '1px solid #58a6ff',
    background: 'transparent',
    color: '#58a6ff',
    fontSize: '0.82rem',
    fontWeight: 600,
    marginTop: 10,
    cursor: 'pointer',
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
  participant: {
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
  roleBadge: {
    fontSize: '0.65rem',
    color: '#484f58',
    background: '#21262d',
    padding: '1px 6px',
    borderRadius: 3,
    textTransform: 'uppercase',
    fontWeight: 600,
  },
  removeBtn: {
    marginLeft: 'auto',
    padding: '2px 6px',
    borderRadius: 3,
    border: 'none',
    background: 'transparent',
    color: '#484f58',
    fontSize: '0.9rem',
    cursor: 'pointer',
    lineHeight: 1,
  },
  saveSection: {
    marginTop: 'auto',
    padding: '12px 18px',
    borderTop: '1px solid #21262d',
  },
  saveStatusRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: '0.8rem',
    color: '#484f58',
    marginBottom: 8,
  },
  saveBtn: {
    width: '100%',
    padding: '7px 0',
    borderRadius: 6,
    border: 'none',
    background: '#238636',
    color: '#fff',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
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
  topBarCenter: {
    fontSize: '0.9rem',
    color: '#c9d1d9',
    fontWeight: 500,
  },
  topBarRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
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
  topSaveBtn: {
    padding: '4px 12px',
    borderRadius: 4,
    border: 'none',
    background: '#238636',
    color: '#fff',
    fontSize: '0.78rem',
    fontWeight: 600,
    cursor: 'pointer',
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

export default function RoomPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [room, setRoom] = useState(null);
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('python');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [saveStatus, setSaveStatus] = useState('saved');
  const [participants, setParticipants] = useState([]);

  // Track user info for Yjs awareness (color comes from metadata WS)
  const [userInfo, setUserInfo] = useState(null);

  const editorRef = useRef(null);

  // ===================================================================
  // CONNECTION 1: Metadata WebSocket (language changes, presence, save)
  // This is the original WebSocket — still used for non-document data.
  // ===================================================================
  const {
    isConnected: metaConnected,
    activeUsers: metaActiveUsers,
    currentUser,
    sendLanguageChange,
    sendSave,
    onLanguageChangeRef,
    onSaveAckRef,
  } = useRoomWebSocket(roomId, token);

  // Set user info when currentUser arrives from metadata WS
  useEffect(() => {
    if (currentUser) {
      setUserInfo({
        id: currentUser.user_id || user?.id,
        username: currentUser.username || user?.username,
        color: currentUser.color || '#58a6ff',
      });
    } else if (user) {
      setUserInfo({
        id: user.id,
        username: user.username,
        color: '#58a6ff',
      });
    }
  }, [currentUser, user]);

  // ===================================================================
  // CONNECTION 2: Yjs CRDT (document sync + live cursors)
  // This replaces ALL manual code synchronization.
  // - Y.Doc handles conflict-free merging via CRDT
  // - MonacoBinding keeps the editor in sync with Y.Doc
  // - Awareness protocol shows remote cursors automatically
  // ===================================================================
  const {
    yjsConnected,
    yjsUsers,
    synced,
    getContent,
  } = useYjs(roomId, token, editorRef, userInfo);

  // Merge active users: prefer Yjs awareness (has real-time cursor info)
  // Fall back to metadata WS users if Yjs hasn't connected yet
  const activeUsers =
    yjsUsers.length > 0
      ? yjsUsers.map((u) => ({
          user_id: u.id || String(u.clientId),
          username: u.name,
          color: u.color || getColorForUser(u.name),
        }))
      : metaActiveUsers;

  // ----- Fetch room details -----
  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const res = await getRoom(roomId);
        setRoom(res.data);
        setName(res.data.name);
        setLanguage(res.data.language);
      } catch {
        toast.error('Room not found');
        navigate('/');
      }
    };
    fetchRoom();
  }, [roomId, navigate]);

  // ----- Fetch participants -----
  useEffect(() => {
    const fetchParticipants = async () => {
      try {
        const res = await getRoomParticipants(roomId);
        setParticipants(res.data);
      } catch {
        // ignore
      }
    };
    if (roomId) fetchParticipants();
  }, [roomId]);

  // ----- Handle language change from other users (via metadata WS) -----
  onLanguageChangeRef.current = useCallback((data) => {
    if (data.language) {
      setLanguage(data.language);
      toast(`Language changed to ${data.language}`, { duration: 2000 });
    }
  }, []);

  // ----- Handle save acknowledgement -----
  onSaveAckRef.current = useCallback((data) => {
    if (data.status === 'saved') {
      setSaveStatus('saved');
    }
  }, []);

  // ----- Auto-save every 30s -----
  useEffect(() => {
    const interval = setInterval(() => {
      if (yjsConnected) {
        handleSave();
      }
    }, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line
  }, [yjsConnected, roomId]);

  // ----- Save on page unload -----
  useEffect(() => {
    const handleUnload = () => handleSave();
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
    // eslint-disable-next-line
  }, [roomId]);

  // ----- Ctrl+S shortcut -----
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line
  }, [roomId]);

  // ----- Save: get content from Y.Doc and persist to PostgreSQL -----
  const handleSave = async () => {
    const content = getContent();
    if (!content && content !== '') return;
    setSaveStatus('saving');
    try {
      await saveRoomContent(roomId, { content, language });
      setSaveStatus('saved');
    } catch {
      // Fallback to metadata WS save
      sendSave(content);
      setSaveStatus('saved');
    }
  };

  // ----- Monaco editor mount — Yjs binds to this via useYjs hook -----
  const handleEditorDidMount = (editor) => {
    editorRef.current = editor;
  };

  // ----- On change: Yjs handles sync automatically, just track save status -----
  const handleEditorChange = () => {
    setSaveStatus('unsaved');
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    sendLanguageChange(newLang);
    setSaveStatus('unsaved');
  };

  const handleNameBlur = async () => {
    if (name !== room?.name && name.trim()) {
      try {
        await updateRoom(roomId, { name: name.trim() });
        setRoom((prev) => (prev ? { ...prev, name: name.trim() } : prev));
      } catch {
        // ignore
      }
    }
  };

  const copyRoomCode = () => {
    if (room?.room_code) {
      navigator.clipboard.writeText(room.room_code);
      toast.success('Room code copied!');
    }
  };

  const copyInviteLink = () => {
    if (room?.room_code) {
      const url = `${window.location.origin}/join/${room.room_code}`;
      navigator.clipboard.writeText(url);
      toast.success('Invite link copied!');
    }
  };

  const handleRemoveParticipant = async (e, userId) => {
    e.stopPropagation();
    if (!window.confirm('Remove this participant?')) return;
    try {
      await removeParticipant(roomId, userId);
      setParticipants((prev) => prev.filter((p) => p.user_id !== userId));
      toast.success('Participant removed');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to remove');
    }
  };

  const isUserOnline = (userId) => {
    return activeUsers.some((u) => u.user_id === userId || u.id === userId);
  };

  // ----- Loading state -----
  if (!room) {
    return (
      <div style={styles.page}>
        <Navbar />
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#8b949e',
          }}
        >
          Loading room...
        </div>
      </div>
    );
  }

  const saveIndicator = {
    saved: { color: '#3fb950', text: 'Saved' },
    saving: { color: '#d29922', text: 'Saving...' },
    unsaved: { color: '#8b949e', text: 'Unsaved changes' },
  }[saveStatus];

  const isOwner = room.owner_id === user?.id;
  const isOwnerOrEditor =
    isOwner ||
    participants.some(
      (p) =>
        p.user_id === user?.id && (p.role === 'owner' || p.role === 'editor')
    );

  // Green if both Yjs (CRDT) and metadata WS are connected
  const fullyConnected = yjsConnected && metaConnected;

  return (
    <div style={styles.page}>
      <Navbar />
      <div style={styles.body}>
        {/* ========== Sidebar ========== */}
        <div
          style={
            sidebarOpen
              ? styles.sidebar
              : { ...styles.sidebar, ...styles.sidebarCollapsed }
          }
        >
          {/* Room Info */}
          <div style={styles.sideSection}>
            <div style={styles.sideLabel}>Room Name</div>
            <input
              style={styles.titleInput}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={handleNameBlur}
              disabled={!isOwner}
            />
            <div style={styles.codeRow}>
              <span style={styles.roomCode}>{room.room_code}</span>
              <button
                style={styles.copyBtn}
                onClick={copyRoomCode}
                title="Copy room code"
              >
                Copy
              </button>
            </div>
            <button style={styles.inviteBtn} onClick={copyInviteLink}>
              Copy Invite Link
            </button>
          </div>

          {/* Language */}
          <div style={styles.sideSection}>
            <div style={styles.sideLabel}>Language</div>
            <select
              style={styles.select}
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang.charAt(0).toUpperCase() + lang.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Participants */}
          <div style={styles.sideSection}>
            <div style={styles.sideLabel}>
              Participants ({activeUsers.length} online)
            </div>
            {/* Online users */}
            {activeUsers.map((u) => (
              <div key={u.user_id || u.clientId} style={styles.participant}>
                <UserAvatar
                  username={u.username || 'U'}
                  size={24}
                  color={u.color}
                />
                <span style={{ ...styles.statusDot, background: '#3fb950' }} />
                <span
                  style={{
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {u.username || 'User'}
                </span>
                {u.user_id === room.owner_id && (
                  <span style={styles.roleBadge}>owner</span>
                )}
              </div>
            ))}
            {/* Offline participants */}
            {participants
              .filter((p) => !isUserOnline(p.user_id))
              .map((p) => (
                <div key={p.user_id} style={styles.participant}>
                  <UserAvatar username={p.username || 'U'} size={24} />
                  <span
                    style={{ ...styles.statusDot, background: '#484f58' }}
                  />
                  <span
                    style={{
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      color: '#484f58',
                    }}
                  >
                    {p.username || 'User'}
                  </span>
                  {p.user_id === room.owner_id && (
                    <span style={styles.roleBadge}>owner</span>
                  )}
                  {isOwner && p.user_id !== user?.id && (
                    <button
                      style={styles.removeBtn}
                      onClick={(e) => handleRemoveParticipant(e, p.user_id)}
                      title="Remove"
                    >
                      x
                    </button>
                  )}
                </div>
              ))}
          </div>

          {/* Version History */}
          <VersionHistory roomId={roomId} isOwnerOrEditor={isOwnerOrEditor} />

          {/* Save Status */}
          <div style={styles.saveSection}>
            <div style={styles.saveStatusRow}>
              <span
                style={{ ...styles.statusDot, background: saveIndicator.color }}
              />
              {saveIndicator.text}
            </div>
            <button style={styles.saveBtn} onClick={handleSave}>
              Save Now
            </button>
          </div>
        </div>

        {/* ========== Editor Area ========== */}
        <div style={styles.editorArea}>
          {/* Top Bar */}
          <div style={styles.editorTopBar}>
            <div style={styles.topBarLeft}>
              <button
                style={styles.toggleBtn}
                onClick={() => setSidebarOpen((v) => !v)}
              >
                {sidebarOpen ? '←' : '→'}
              </button>
              <span
                style={{
                  ...styles.connectionDot,
                  background: fullyConnected ? '#3fb950' : '#f85149',
                }}
              />
              <span style={styles.connectionText}>
                {fullyConnected
                  ? 'Connected'
                  : yjsConnected
                  ? 'Syncing...'
                  : 'Disconnected'}
              </span>
              {synced && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    color: '#3fb950',
                    marginLeft: 4,
                  }}
                >
                  CRDT synced
                </span>
              )}
            </div>
            <div style={styles.topBarCenter}>{room.name}</div>
            <div style={styles.topBarRight}>
              <div style={styles.usersBar}>
                {activeUsers.map((u) => (
                  <UserAvatar
                    key={u.user_id || u.clientId}
                    username={u.username || 'U'}
                    size={28}
                    color={u.color}
                  />
                ))}
              </div>
              <button
                style={styles.topSaveBtn}
                onClick={handleSave}
                title="Save (Ctrl+S)"
              >
                Save
              </button>
            </div>
          </div>

          {/* Monaco Editor — Yjs binds to this automatically via useYjs hook */}
          <div style={styles.editorWrap}>
            <Editor
              height="100%"
              language={language === 'cpp' ? 'cpp' : language}
              theme="vs-dark"
              defaultValue=""
              onMount={handleEditorDidMount}
              onChange={handleEditorChange}
              options={{
                fontSize: 14,
                fontFamily:
                  "'Cascadia Code', 'Fira Code', 'JetBrains Mono', Consolas, monospace",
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
                autoIndent: 'full',
                formatOnPaste: true,
                formatOnType: true,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
