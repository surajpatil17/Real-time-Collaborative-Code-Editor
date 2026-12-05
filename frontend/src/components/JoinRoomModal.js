import React, { useState } from 'react';

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  modal: {
    background: '#161b22',
    border: '1px solid #30363d',
    borderRadius: 12,
    padding: 28,
    width: '100%',
    maxWidth: 420,
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
  },
  title: {
    fontSize: '1.2rem',
    fontWeight: 600,
    color: '#f0f6fc',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: '0.88rem',
    color: '#8b949e',
    marginBottom: 20,
  },
  label: {
    display: 'block',
    fontSize: '0.85rem',
    color: '#8b949e',
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '12px 14px',
    background: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: 6,
    color: '#c9d1d9',
    fontSize: '1.1rem',
    fontFamily: "'Cascadia Code', 'Fira Code', 'JetBrains Mono', Consolas, monospace",
    letterSpacing: '0.15em',
    textAlign: 'center',
    outline: 'none',
    marginBottom: 24,
    textTransform: 'uppercase',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    padding: '8px 18px',
    borderRadius: 6,
    border: '1px solid #30363d',
    background: 'transparent',
    color: '#c9d1d9',
    fontSize: '0.9rem',
  },
  joinBtn: {
    padding: '8px 18px',
    borderRadius: 6,
    border: 'none',
    background: '#58a6ff',
    color: '#0d1117',
    fontSize: '0.9rem',
    fontWeight: 600,
  },
};

export default function JoinRoomModal({ onClose, onJoin }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    try {
      await onJoin(code.trim());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.title}>Join a Room</div>
        <div style={styles.subtitle}>Enter the room code shared by the room owner.</div>
        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Room Code</label>
          <input
            style={styles.input}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))}
            placeholder="e.g. A1B2C3D4"
            maxLength={12}
            autoFocus
          />
          <div style={styles.actions}>
            <button type="button" style={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" style={styles.joinBtn} disabled={loading || !code.trim()}>
              {loading ? 'Joining...' : 'Join Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
