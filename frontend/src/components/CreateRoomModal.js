import React, { useState } from 'react';

const LANGUAGES = [
  'python', 'javascript', 'typescript', 'java', 'cpp',
  'go', 'rust', 'html', 'css', 'sql',
];

const inputStyle = {
  width: '100%',
  padding: '9px 12px',
  background: 'var(--bg-canvas)',
  border: '1px solid var(--border)',
  borderRadius: 7,
  color: 'var(--text-primary)',
  fontSize: 14,
  outline: 'none',
  marginBottom: 16,
  transition: 'border-color 0.15s',
};

export default function CreateRoomModal({ onClose, onCreate }) {
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('python');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await onCreate({ name: name.trim(), language });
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
          maxWidth: 420,
          boxShadow: '0 20px 50px rgba(0,0,0,0.55)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
          Create room
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 18 }}>
          Set up a new collaborative workspace.
        </div>

        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 500 }}>
            Room name
          </label>
          <input
            style={inputStyle}
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Backend sprint, Algo practice"
            autoFocus
          />

          <label style={{ display: 'block', fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 500 }}>
            Default language
          </label>
          <select
            style={{ ...inputStyle, marginBottom: 22, cursor: 'pointer' }}
            value={language}
            onChange={e => setLanguage(e.target.value)}
          >
            {LANGUAGES.map(lang => (
              <option key={lang} value={lang} style={{ background: 'var(--bg-panel)' }}>
                {lang.charAt(0).toUpperCase() + lang.slice(1)}
              </option>
            ))}
          </select>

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
              disabled={loading || !name.trim()}
              style={{
                padding: '8px 16px',
                background: 'var(--grad-primary)',
                border: 'none',
                borderRadius: 7,
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                opacity: (loading || !name.trim()) ? 0.6 : 1,
              }}
            >
              {loading ? 'Creating...' : 'Create room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
