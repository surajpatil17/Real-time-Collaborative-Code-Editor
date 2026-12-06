import React, { useState } from 'react';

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
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--bg-panel)',
          border: '1px solid var(--border-strong)',
          borderRadius: 12,
          padding: '24px 24px 20px',
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 20px 50px rgba(0,0,0,0.55)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
            Join a room
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Enter the room code shared by the owner.
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 500 }}>
            Room code
          </label>
          <input
            style={{
              width: '100%',
              padding: '11px 14px',
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border)',
              borderRadius: 7,
              color: 'var(--text-primary)',
              fontSize: 16,
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.12em',
              textAlign: 'center',
              outline: 'none',
              marginBottom: 22,
            }}
            value={code}
            onChange={e => setCode(e.target.value.replace(/\s/g, ''))}
            placeholder="hngANhob"
            maxLength={12}
            autoFocus
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 14px',
                background: 'transparent',
                border: '1px solid var(--border-strong)',
                borderRadius: 7,
                color: 'var(--text-secondary)',
                fontSize: 13,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !code.trim()}
              style={{
                padding: '8px 16px',
                background: 'var(--grad-ocean)',
                border: 'none',
                borderRadius: 7,
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                opacity: (loading || !code.trim()) ? 0.6 : 1,
              }}
            >
              {loading ? 'Requesting...' : 'Join room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
