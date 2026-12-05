import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { aiSuggest, aiExplain, aiDebug, aiGenerateTests } from '../services/api';

const styles = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: '#171b21',
    color: '#a0aec0',
    overflow: 'hidden',
  },
  tabs: {
    display: 'flex',
    borderBottom: '1px solid #282e36',
    flexShrink: 0,
  },
  tab: {
    flex: 1,
    padding: '8px 4px',
    background: 'transparent',
    border: 'none',
    color: '#64748b',
    fontSize: '0.72rem',
    fontWeight: 500,
    cursor: 'pointer',
    textAlign: 'center',
    borderBottom: '2px solid transparent',
  },
  tabActive: {
    color: '#2dd4bf',
    borderBottomColor: '#2dd4bf',
  },
  body: {
    flex: 1,
    overflow: 'auto',
    padding: 14,
  },
  actionBtn: {
    width: '100%',
    padding: '10px 0',
    borderRadius: 4,
    border: 'none',
    background: '#22c55e',
    color: '#fff',
    fontSize: '0.85rem',
    fontWeight: 500,
    cursor: 'pointer',
    marginBottom: 12,
  },
  actionBtnDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  resultCard: {
    background: '#0f1116',
    border: '1px solid #282e36',
    borderRadius: 4,
    padding: 12,
    marginBottom: 10,
  },
  label: {
    fontSize: '0.7rem',
    color: '#64748b',
    fontWeight: 500,
    marginBottom: 4,
  },
  text: {
    fontSize: '0.84rem',
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    color: '#e2e8f0',
  },
  codeBlock: {
    fontFamily: "'Cascadia Code', 'Fira Code', Consolas, monospace",
    fontSize: '0.82rem',
    background: '#0f1116',
    border: '1px solid #282e36',
    borderRadius: 4,
    padding: 12,
    overflow: 'auto',
    whiteSpace: 'pre-wrap',
    lineHeight: 1.5,
    maxHeight: 300,
    color: '#e2e8f0',
  },
  bugItem: {
    padding: '8px 10px',
    background: '#0f1116',
    border: '1px solid #282e36',
    borderRadius: 4,
    marginBottom: 6,
    fontSize: '0.82rem',
  },
  severityBadge: {
    padding: '1px 6px',
    borderRadius: 3,
    fontSize: '0.68rem',
    fontWeight: 600,
    flexShrink: 0,
  },
  hint: {
    fontSize: '0.78rem',
    color: '#64748b',
    textAlign: 'center',
    padding: 20,
  },
  copyBtn: {
    padding: '4px 10px',
    borderRadius: 4,
    border: '1px solid #343b44',
    background: 'transparent',
    color: '#64748b',
    fontSize: '0.72rem',
    cursor: 'pointer',
    marginTop: 8,
  },
};

const severityColors = {
  error: { bg: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' },
  warning: { bg: 'rgba(234, 179, 8, 0.12)', color: '#eab308' },
  info: { bg: 'rgba(45, 212, 191, 0.12)', color: '#2dd4bf' },
};

export default function AIPanel({ getCode, getLanguage, getSelectedCode, getCursorPosition, roomId }) {
  const [activeTab, setActiveTab] = useState('suggest');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSuggest = async () => {
    const code = getCode();
    const pos = getCursorPosition();
    if (!code.trim()) { toast.error('Write some code first'); return; }
    setLoading(true);
    try {
      const res = await aiSuggest({
        code, language: getLanguage(),
        cursor_line: pos?.lineNumber || 1, cursor_col: pos?.column || 1,
      }, roomId);
      setResult({ type: 'suggest', data: res.data });
    } catch (err) {
      toast.error(err.response?.data?.detail || 'AI suggestion failed');
    } finally { setLoading(false); }
  };

  const handleExplain = async () => {
    const code = getSelectedCode() || getCode();
    if (!code.trim()) { toast.error('Select or write code first'); return; }
    setLoading(true);
    try {
      const res = await aiExplain({ code, language: getLanguage() }, roomId);
      setResult({ type: 'explain', data: res.data });
    } catch (err) {
      toast.error(err.response?.data?.detail || 'AI explanation failed');
    } finally { setLoading(false); }
  };

  const handleDebug = async () => {
    const code = getCode();
    if (!code.trim()) { toast.error('Write some code first'); return; }
    setLoading(true);
    try {
      const res = await aiDebug({ code, language: getLanguage() }, roomId);
      setResult({ type: 'debug', data: res.data });
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Bug detection failed');
    } finally { setLoading(false); }
  };

  const handleTests = async () => {
    const code = getCode();
    if (!code.trim()) { toast.error('Write some code first'); return; }
    setLoading(true);
    try {
      const res = await aiGenerateTests({ code, language: getLanguage() }, roomId);
      setResult({ type: 'tests', data: res.data });
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Test generation failed');
    } finally { setLoading(false); }
  };

  const tabs = [
    { id: 'suggest', label: 'Suggest' },
    { id: 'explain', label: 'Explain' },
    { id: 'debug', label: 'Debug' },
    { id: 'tests', label: 'Tests' },
  ];

  const renderResult = () => {
    if (!result) return <div style={styles.hint}>Click an action above to get AI assistance.</div>;

    if (result.type === 'suggest') {
      return (
        <div>
          <div style={styles.label}>AI Suggestion</div>
          <pre style={styles.codeBlock}>{result.data.suggestion}</pre>
          <button style={styles.copyBtn} onClick={() => { navigator.clipboard.writeText(result.data.suggestion); toast.success('Copied!'); }}>
            Copy Suggestion
          </button>
        </div>
      );
    }

    if (result.type === 'explain') {
      return (
        <div>
          <div style={styles.resultCard}>
            <div style={styles.label}>Explanation</div>
            <div style={styles.text}>{result.data.explanation}</div>
          </div>
          {result.data.algorithm && (
            <div style={styles.resultCard}>
              <div style={styles.label}>Algorithm</div>
              <div style={styles.text}>{result.data.algorithm}</div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            {result.data.time_complexity && (
              <div style={{ ...styles.resultCard, flex: 1 }}>
                <div style={styles.label}>Time</div>
                <div style={{ ...styles.text, color: '#2dd4bf', fontWeight: 600 }}>{result.data.time_complexity}</div>
              </div>
            )}
            {result.data.space_complexity && (
              <div style={{ ...styles.resultCard, flex: 1 }}>
                <div style={styles.label}>Space</div>
                <div style={{ ...styles.text, color: '#22c55e', fontWeight: 600 }}>{result.data.space_complexity}</div>
              </div>
            )}
          </div>
        </div>
      );
    }

    if (result.type === 'debug') {
      return (
        <div>
          <div style={styles.resultCard}>
            <div style={styles.label}>Summary</div>
            <div style={styles.text}>{result.data.summary}</div>
          </div>
          {result.data.bugs?.length > 0 ? (
            result.data.bugs.map((bug, i) => {
              const sc = severityColors[bug.severity] || severityColors.info;
              return (
                <div key={i} style={{ ...styles.bugItem, borderLeft: `3px solid ${sc.color}` }}>
                  <div>
                    <span style={{ ...styles.severityBadge, background: sc.bg, color: sc.color }}>{bug.severity}</span>
                    <span style={{ marginLeft: 8, color: '#64748b', fontSize: '0.75rem' }}>Line {bug.line}</span>
                    <div style={{ marginTop: 4 }}>{bug.message}</div>
                    {bug.suggestion && <div style={{ marginTop: 4, color: '#22c55e', fontSize: '0.8rem' }}>Fix: {bug.suggestion}</div>}
                  </div>
                </div>
              );
            })
          ) : (
            <div style={styles.hint}>No bugs detected!</div>
          )}
        </div>
      );
    }

    if (result.type === 'tests') {
      return (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <div style={{ ...styles.resultCard, flex: 1, textAlign: 'center' }}>
              <div style={styles.label}>Framework</div>
              <div style={{ color: '#2dd4bf', fontWeight: 600 }}>{result.data.framework}</div>
            </div>
            <div style={{ ...styles.resultCard, flex: 1, textAlign: 'center' }}>
              <div style={styles.label}>Tests</div>
              <div style={{ color: '#22c55e', fontWeight: 600 }}>{result.data.test_count}</div>
            </div>
          </div>
          <div style={styles.label}>Generated Tests</div>
          <pre style={styles.codeBlock}>{result.data.tests}</pre>
          <button style={styles.copyBtn} onClick={() => { navigator.clipboard.writeText(result.data.tests); toast.success('Tests copied!'); }}>
            Copy Tests
          </button>
          {result.data.edge_cases?.length > 0 && (
            <div style={{ ...styles.resultCard, marginTop: 10 }}>
              <div style={styles.label}>Edge Cases Covered</div>
              {result.data.edge_cases.map((ec, i) => (
                <div key={i} style={{ padding: '3px 0', fontSize: '0.82rem' }}>- {ec}</div>
              ))}
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div style={styles.panel}>
      <div style={styles.tabs}>
        {tabs.map((t) => (
          <button key={t.id} style={{ ...styles.tab, ...(activeTab === t.id ? styles.tabActive : {}) }}
            onClick={() => setActiveTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div style={styles.body}>
        <button
          style={{ ...styles.actionBtn, ...(loading ? styles.actionBtnDisabled : {}) }}
          onClick={
            activeTab === 'suggest' ? handleSuggest :
            activeTab === 'explain' ? handleExplain :
            activeTab === 'debug' ? handleDebug : handleTests
          }
          disabled={loading}
        >
          {loading ? 'Processing...' : (
            activeTab === 'suggest' ? 'Get AI Suggestion' :
            activeTab === 'explain' ? 'Explain Code' :
            activeTab === 'debug' ? 'Detect Bugs' : 'Generate Tests'
          )}
        </button>
        {renderResult()}
      </div>
    </div>
  );
}
