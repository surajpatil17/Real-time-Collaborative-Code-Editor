import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { executeCode } from '../services/api';

const styles = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    background: 'var(--bg-panel)',
    borderTop: '1px solid var(--border)',
    color: 'var(--text-secondary)',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '7px 14px',
    borderBottom: '1px solid var(--border)',
    flexShrink: 0,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 12,
    fontWeight: 600,
    color: 'var(--text-primary)',
    letterSpacing: '0.02em',
    textTransform: 'uppercase',
  },
  runBtn: {
    padding: '5px 13px',
    borderRadius: 6,
    border: 'none',
    background: 'var(--grad-emerald)',
    color: '#fff',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    boxShadow: '0 2px 10px rgba(16, 185, 129, 0.3)',
  },
  runBtnDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  stdinToggle: {
    padding: '4px 9px',
    borderRadius: 5,
    border: '1px solid var(--border)',
    background: 'var(--bg-canvas)',
    color: 'var(--text-secondary)',
    fontSize: 11.5,
    cursor: 'pointer',
  },
  closeBtn: {
    padding: '3px 8px',
    borderRadius: 5,
    border: 'none',
    background: 'transparent',
    color: 'var(--text-muted)',
    fontSize: 15,
    cursor: 'pointer',
  },
  stats: {
    display: 'flex',
    gap: 16,
    padding: '6px 14px',
    borderBottom: '1px solid var(--border)',
    background: 'var(--bg-canvas)',
    flexShrink: 0,
  },
  stat: {
    fontSize: 11.5,
    color: 'var(--text-muted)',
    fontFamily: 'var(--font-mono)',
  },
  statValue: {
    color: 'var(--text-primary)',
    fontWeight: 500,
    marginLeft: 4,
  },
  output: {
    flex: 1,
    overflow: 'auto',
    padding: 14,
    background: 'var(--bg-canvas)',
    fontFamily: 'var(--font-mono)',
    fontSize: 12.5,
    lineHeight: 1.55,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    minHeight: 80,
  },
  stdinInput: {
    width: '100%',
    padding: '8px 14px',
    background: 'var(--bg-canvas)',
    border: 'none',
    borderBottom: '1px solid var(--border)',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 12.5,
    outline: 'none',
    resize: 'none',
  },
  empty: {
    color: 'var(--text-muted)',
    fontSize: 12.5,
    padding: 20,
    textAlign: 'center',
  },
};

export default function ExecutionPanel({ getCode, getLanguage, height, onClose }) {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [showStdin, setShowStdin] = useState(false);
  const [stdin, setStdin] = useState('');

  const handleRun = async () => {
    const code = getCode();
    if (!code.trim()) { toast.error('Write some code first'); return; }
    setRunning(true);
    setResult(null);
    try {
      const res = await executeCode({ code, language: getLanguage(), stdin_input: stdin });
      setResult(res.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Execution failed');
      setResult({ stdout: '', stderr: err.response?.data?.detail || 'Server error', exit_code: 1, execution_time_ms: 0, memory_used_mb: 0, timed_out: false });
    } finally { setRunning(false); }
  };

  return (
    <div style={{ ...styles.panel, height: height || 220 }}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.title}>Output</span>
          <button style={{ ...styles.runBtn, ...(running ? styles.runBtnDisabled : {}) }} onClick={handleRun} disabled={running}>
            {running ? 'Running...' : 'Run'}
          </button>
          <button style={styles.stdinToggle} onClick={() => setShowStdin(v => !v)}>
            {showStdin ? 'Hide' : 'Show'} Input
          </button>
        </div>
        <button style={styles.closeBtn} onClick={onClose} title="Close output panel">x</button>
      </div>

      {showStdin && (
        <textarea
          style={styles.stdinInput}
          rows={2}
          value={stdin}
          onChange={(e) => setStdin(e.target.value)}
          placeholder="Standard input (stdin)..."
        />
      )}

      {result && (
        <div style={styles.stats}>
          <span style={styles.stat}>Exit: <span style={{ ...styles.statValue, color: result.exit_code === 0 ? '#3fb950' : '#f85149' }}>{result.exit_code}</span></span>
          <span style={styles.stat}>Time: <span style={styles.statValue}>{result.execution_time_ms}ms</span></span>
          <span style={styles.stat}>Memory: <span style={styles.statValue}>{result.memory_used_mb}MB</span></span>
          {result.timed_out && <span style={{ ...styles.stat, color: '#f85149', fontWeight: 600 }}>TIMED OUT</span>}
        </div>
      )}

      <div style={styles.output}>
        {!result && <div style={styles.empty}>Click "Run" to execute your code.</div>}
        {result && (
          <>
            {result.stdout && <span style={{ color: '#c9d1d9' }}>{result.stdout}</span>}
            {result.stderr && <span style={{ color: '#f85149' }}>{result.stderr}</span>}
            {!result.stdout && !result.stderr && <span style={{ color: '#484f58' }}>(no output)</span>}
          </>
        )}
      </div>
    </div>
  );
}
