import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { getVersions, createVersion, getVersion, restoreVersion } from '../services/api';

const styles = {
  container: {
    borderTop: '1px solid var(--border)',
    maxHeight: 280,
    overflow: 'auto',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 14px',
    cursor: 'pointer',
  },
  headerLabel: {
    fontSize: 11,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    fontWeight: 600,
  },
  createBtn: {
    padding: '3px 8px',
    borderRadius: 5,
    border: '1px solid var(--border-strong)',
    background: 'var(--bg-canvas)',
    color: '#8bb0ff',
    fontSize: 11,
    cursor: 'pointer',
    fontWeight: 600,
  },
  list: {
    padding: '0 14px 12px',
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '7px 10px',
    marginBottom: 4,
    background: 'var(--bg-canvas)',
    borderRadius: 6,
    border: '1px solid var(--border)',
    fontSize: 12,
  },
  itemInfo: {
    flex: 1,
    overflow: 'hidden',
  },
  itemLabel: {
    color: 'var(--text-primary)',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  itemDate: {
    fontSize: 10.5,
    color: 'var(--text-muted)',
    marginTop: 2,
  },
  itemActions: {
    display: 'flex',
    gap: 4,
    flexShrink: 0,
    marginLeft: 8,
  },
  actionBtn: {
    padding: '2px 7px',
    borderRadius: 4,
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--text-secondary)',
    fontSize: 11,
    cursor: 'pointer',
  },
  restoreBtn: {
    padding: '2px 7px',
    borderRadius: 4,
    border: '1px solid var(--amber)',
    background: 'transparent',
    color: 'var(--amber)',
    fontSize: 11,
    cursor: 'pointer',
  },
  empty: {
    padding: '6px 0 10px',
    fontSize: 12,
    color: 'var(--text-muted)',
  },
  previewOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.72)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  previewCard: {
    background: 'var(--bg-panel)',
    border: '1px solid var(--border-strong)',
    borderRadius: 12,
    width: '70vw',
    maxWidth: 800,
    maxHeight: '80vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  previewHeader: {
    padding: '12px 18px',
    borderBottom: '1px solid var(--border)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: 600,
    color: 'var(--text-primary)',
  },
  previewClose: {
    padding: '4px 10px',
    borderRadius: 6,
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    fontSize: 12,
  },
  previewBody: {
    flex: 1,
    overflow: 'auto',
    padding: 18,
    background: 'var(--bg-canvas)',
  },
  previewCode: {
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    color: 'var(--text-primary)',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    lineHeight: 1.6,
  },
};

export default function VersionHistory({ roomId, isOwnerOrEditor }) {
  const [versions, setVersions] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const [previewVersion, setPreviewVersion] = useState(null);
  const [previewContent, setPreviewContent] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchVersions = async () => {
    if (!roomId) return;
    try {
      const res = await getVersions(roomId);
      setVersions(res.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (expanded) fetchVersions();
    // eslint-disable-next-line
  }, [roomId, expanded]);

  const handleCreate = async (e) => {
    e.stopPropagation();
    try {
      await createVersion(roomId, { label: '' });
      toast.success('Version snapshot created');
      fetchVersions();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create version');
    }
  };

  const handlePreview = async (version) => {
    setLoading(true);
    try {
      const res = await getVersion(roomId, version.id);
      setPreviewContent(res.data.content);
      setPreviewVersion(version);
    } catch {
      toast.error('Failed to load version');
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (versionId) => {
    if (!window.confirm('Restore this version? This will replace the current code for all users.')) return;
    try {
      await restoreVersion(roomId, versionId);
      toast.success('Version restored — reload the page to see changes');
      fetchVersions();
      setPreviewVersion(null);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to restore');
    }
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={styles.container}>
      <div style={styles.header} onClick={() => setExpanded((v) => !v)}>
        <span style={styles.headerLabel}>
          {expanded ? '▾' : '▸'} Version History ({versions.length})
        </span>
        {isOwnerOrEditor && (
          <button style={styles.createBtn} onClick={handleCreate}>
            + Snapshot
          </button>
        )}
      </div>

      {expanded && (
        <div style={styles.list}>
          {versions.length === 0 && (
            <div style={styles.empty}>No versions yet. Create a snapshot to start tracking.</div>
          )}
          {versions.map((v) => (
            <div key={v.id} style={styles.item}>
              <div style={styles.itemInfo}>
                <div style={styles.itemLabel}>
                  v{v.version_number} — {v.label || 'Untitled'}
                </div>
                <div style={styles.itemDate}>{formatDate(v.created_at)}</div>
              </div>
              <div style={styles.itemActions}>
                <button style={styles.actionBtn} onClick={() => handlePreview(v)}>
                  View
                </button>
                {isOwnerOrEditor && (
                  <button style={styles.restoreBtn} onClick={() => handleRestore(v.id)}>
                    Restore
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview modal */}
      {previewVersion && (
        <div style={styles.previewOverlay} onClick={() => setPreviewVersion(null)}>
          <div style={styles.previewCard} onClick={(e) => e.stopPropagation()}>
            <div style={styles.previewHeader}>
              <span style={styles.previewTitle}>
                v{previewVersion.version_number} — {previewVersion.label || 'Untitled'}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                {isOwnerOrEditor && (
                  <button
                    style={{ ...styles.restoreBtn, padding: '4px 12px', fontSize: '0.82rem' }}
                    onClick={() => handleRestore(previewVersion.id)}
                  >
                    Restore This Version
                  </button>
                )}
                <button style={styles.previewClose} onClick={() => setPreviewVersion(null)}>
                  Close
                </button>
              </div>
            </div>
            <div style={styles.previewBody}>
              {loading ? (
                <div style={{ color: '#484f58' }}>Loading...</div>
              ) : (
                <pre style={styles.previewCode}>{previewContent}</pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
