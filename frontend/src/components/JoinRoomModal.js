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
        background: 'rgba(0,0,0,0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#1c1e26',
          border: '1px solid #2a2d3a',
          borderRadius: 12,
          padding: '28px 28px 24px',
          width: '100%',
          maxWidth: 420,
          boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: '#e4e6ef', marginBottom: 4 }}>
            Join a room
          </div>
          <div style={{ fontSize: 13, color: '#9497a8' }}>
            Enter the room code shared by the owner.
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', fontSize: 13, color: '#9497a8', marginBottom: 6, fontWeight: 500 }}>
            Room code
          </label>
          <input
            style={{
              width: '100%',
              padding: '12px 14px',
              background: '#13141a',
              border: '1px solid #2a2d3a',
              borderRadius: 6,
              color: '#e4e6ef',
              fontSize: 16,
              fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
              letterSpacing: '0.12em',
              textAlign: 'center',
              outline: 'none',
              marginBottom: 24,
              transition: 'border-color 0.15s',
            }}
            value={code}
            onChange={e => setCode(e.target.value.replace(/\s/g, ''))}
            placeholder="A1B2C3D4"
            maxLength={12}
            autoFocus
            onFocus={e => e.target.style.borderColor = '#6366f1'}
            onBlur={e => e.target.style.borderColor = '#2a2d3a'}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 16px',
                background: 'transparent',
                border: '1px solid #2a2d3a',
                borderRadius: 6,
                color: '#9497a8',
                fontSize: 13,
                cursor: 'pointer',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#6366f1'}
              onMouseLeave={e => e.currentTarget.style.borderColor = '#2a2d3a'}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !code.trim()}
              style={{
                padding: '8px 16px',
                background: '#6366f1',
                border: 'none',
                borderRadius: 6,
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                cursor: (loading || !code.trim()) ? 'not-allowed' : 'pointer',
                opacity: (loading || !code.trim()) ? 0.65 : 1,
              }}
            >
              {loading ? 'Joining...' : 'Join room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
