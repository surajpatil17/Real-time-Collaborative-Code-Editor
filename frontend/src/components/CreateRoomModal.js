import React, { useState } from 'react';

const LANGUAGES = [
  'python', 'javascript', 'typescript', 'java', 'cpp',
  'go', 'rust', 'html', 'css', 'sql',
];

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  background: '#13141a',
  border: '1px solid #2a2d3a',
  borderRadius: 6,
  color: '#e4e6ef',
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
        <div style={{ fontSize: 16, fontWeight: 600, color: '#e4e6ef', marginBottom: 20 }}>
          New room
        </div>

        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', fontSize: 13, color: '#9497a8', marginBottom: 6, fontWeight: 500 }}>
            Room name
          </label>
          <input
            style={inputStyle}
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Backend sprint, Algo practice"
            autoFocus
            onFocus={e => e.target.style.borderColor = '#6366f1'}
            onBlur={e => e.target.style.borderColor = '#2a2d3a'}
          />

          <label style={{ display: 'block', fontSize: 13, color: '#9497a8', marginBottom: 6, fontWeight: 500 }}>
            Language
          </label>
          <select
            style={{ ...inputStyle, marginBottom: 24, cursor: 'pointer' }}
            value={language}
            onChange={e => setLanguage(e.target.value)}
            onFocus={e => e.target.style.borderColor = '#6366f1'}
            onBlur={e => e.target.style.borderColor = '#2a2d3a'}
          >
            {LANGUAGES.map(lang => (
              <option key={lang} value={lang} style={{ background: '#1c1e26' }}>
                {lang.charAt(0).toUpperCase() + lang.slice(1)}
              </option>
            ))}
          </select>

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
              disabled={loading || !name.trim()}
              style={{
                padding: '8px 16px',
                background: '#6366f1',
                border: 'none',
                borderRadius: 6,
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                cursor: (loading || !name.trim()) ? 'not-allowed' : 'pointer',
                opacity: (loading || !name.trim()) ? 0.65 : 1,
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
