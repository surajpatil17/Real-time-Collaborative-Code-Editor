import React, { useState } from 'react';

const LANGUAGES = [
  'python', 'javascript', 'typescript', 'java', 'cpp',
  'go', 'rust', 'html', 'css', 'sql',
];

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
    padding: '10px 12px',
    background: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: 6,
    color: '#c9d1d9',
    fontSize: '0.95rem',
    outline: 'none',
    marginBottom: 16,
  },
  select: {
    width: '100%',
    padding: '10px 12px',
    background: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: 6,
    color: '#c9d1d9',
    fontSize: '0.95rem',
    outline: 'none',
    marginBottom: 24,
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
  createBtn: {
    padding: '8px 18px',
    borderRadius: 6,
    border: 'none',
    background: '#238636',
    color: '#fff',
    fontSize: '0.9rem',
    fontWeight: 600,
  },
};

export default function CreateDocumentModal({ onClose, onCreate }) {
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('python');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      await onCreate({ title: title.trim(), language });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.title}>Create New Document</div>
        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Document Title</label>
          <input
            style={styles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. My Python Script"
            autoFocus
          />
          <label style={styles.label}>Language</label>
          <select
            style={styles.select}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang.charAt(0).toUpperCase() + lang.slice(1)}
              </option>
            ))}
          </select>
          <div style={styles.actions}>
            <button type="button" style={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" style={styles.createBtn} disabled={loading || !title.trim()}>
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
