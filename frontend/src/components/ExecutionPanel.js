import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { executeCode } from '../services/api';

const styles = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    background: '#161b22',
    borderTop: '1px solid #30363d',
    color: '#c9d1d9',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 14px',
    borderBottom: '1px solid #21262d',
    flexShrink: 0,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: '0.78rem',
    fontWeight: 600,
    color: '#c9d1d9',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  },
  runBtn: {
    padding: '5px 14px',
    borderRadius: 5,
    border: 'none',
    background: '#238636',
    color: '#fff',
    fontSize: '0.78rem',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 5,
  },
  runBtnDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  stdinToggle: {
    padding: '3px 8px',
    borderRadius: 3,
    border: '1px solid #30363d',
    background: 'transparent',
    color: '#8b949e',
    fontSize: '0.72rem',
    cursor: 'pointer',
  },
  closeBtn: {
    padding: '3px 8px',
    borderRadius: 3,
    border: 'none',
    background: 'transparent',
    color: '#484f58',
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  stats: {
    display: 'flex',
    gap: 16,
    padding: '6px 14px',
    borderBottom: '1px solid #21262d',
    flexShrink: 0,
  },
  stat: {
    fontSize: '0.72rem',
    color: '#484f58',
  },
  statValue: {
    color: '#c9d1d9',
    fontWeight: 600,
    marginLeft: 4,
  },
  output: {
    flex: 1,
    overflow: 'auto',
    padding: 14,
    fontFamily: "'Cascadia Code', 'Fira Code', Consolas, monospace",
    fontSize: '0.82rem',
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    minHeight: 80,
  },
  stdinInput: {
    width: '100%',
    padding: '8px 14px',
    background: '#0d1117',
    border: 'none',
    borderBottom: '1px solid #21262d',
    color: '#c9d1d9',
    fontFamily: "'Cascadia Code', Consolas, monospace",
    fontSize: '0.82rem',
    outline: 'none',
    resize: 'none',
  },
  empty: {
    color: '#484f58',
    fontSize: '0.82rem',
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
