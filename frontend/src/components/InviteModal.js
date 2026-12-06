import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { sendEmailInvite, getRoomInvitations } from '../services/api';

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0, 0, 0, 0.72)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: 16,
  },
  modal: {
    background: 'var(--bg-panel)',
    borderRadius: 12,
    border: '1px solid var(--border-strong)',
    width: '100%',
    maxWidth: 500,
    maxHeight: '85vh',
    overflow: 'auto',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
  },
  header: {
    padding: '18px 22px',
    borderBottom: '1px solid var(--border)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: 'var(--text-primary)',
    fontSize: 16,
    fontWeight: 600,
    margin: 0,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    fontSize: 22,
    cursor: 'pointer',
    padding: '2px 8px',
    borderRadius: 5,
    lineHeight: 1,
  },
  body: {
    padding: '20px 22px',
  },
  formGroup: {
    marginBottom: 14,
  },
  label: {
    display: 'block',
    color: 'var(--text-secondary)',
    fontSize: 12.5,
    fontWeight: 500,
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '9px 12px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border)',
    borderRadius: 7,
    color: 'var(--text-primary)',
    fontSize: 13.5,
    outline: 'none',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    padding: '9px 12px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border)',
    borderRadius: 7,
    color: 'var(--text-primary)',
    fontSize: 13.5,
    outline: 'none',
    boxSizing: 'border-box',
  },
  textarea: {
    width: '100%',
    padding: '9px 12px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border)',
    borderRadius: 7,
    color: 'var(--text-primary)',
    fontSize: 13.5,
    outline: 'none',
    minHeight: 74,
    resize: 'vertical',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  },
  sendBtn: {
    width: '100%',
    padding: '10px',
    background: 'var(--grad-primary)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontSize: 13.5,
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: 6,
    boxShadow: '0 6px 18px rgba(124, 58, 237, 0.32)',
  },
  sendBtnDisabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
  divider: {
    borderTop: '1px solid var(--border)',
    margin: '18px 0',
  },
  historyTitle: {
    color: 'var(--text-secondary)',
    fontSize: 12.5,
    fontWeight: 600,
    marginBottom: 10,
  },
  inviteItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border)',
    borderRadius: 7,
    marginBottom: 8,
  },
  inviteInfo: {
    flex: 1,
    minWidth: 0,
  },
  inviteName: {
    color: 'var(--text-primary)',
    fontSize: 13.5,
    fontWeight: 500,
  },
  inviteEmail: {
    color: 'var(--text-muted)',
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    padding: '3px 9px',
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 500,
  },
  badgeAccepted: {
    background: 'var(--green-soft)',
    color: 'var(--green)',
  },
  badgePending: {
    background: 'rgba(234, 179, 8, 0.12)',
    color: 'var(--amber)',
  },
  badgeExpired: {
    background: 'var(--red-soft)',
    color: 'var(--red)',
  },
  emptyText: {
    color: 'var(--text-muted)',
    fontSize: 12.5,
    textAlign: 'center',
    padding: '12px 0',
  },
};

export default function InviteModal({ roomId, isOpen, onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [invitations, setInvitations] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [smtpError, setSmtpError] = useState(null);
  const [lastInviteUrl, setLastInviteUrl] = useState('');

  useEffect(() => {
    if (isOpen && roomId) {
      loadInvitations();
    }
  }, [isOpen, roomId]);

  const loadInvitations = async () => {
    setLoadingHistory(true);
    try {
      const res = await getRoomInvitations(roomId);
      setInvitations(res.data);
    } catch {
      // May fail if not owner — that's fine
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error('Name and email are required');
      return;
    }

    setSending(true);
    try {
      const res = await sendEmailInvite(roomId, {
        name: name.trim(),
        email: email.trim(),
        role,
        message: message.trim() || null,
      });

      if (res.data.email_sent) {
        setSmtpError(null);
        setLastInviteUrl('');
        toast.success(`Invitation sent to ${email}!`);
      } else {
        setSmtpError(res.data.email_error || 'Email failed to send. Check SMTP settings in backend/.env');
        setLastInviteUrl(res.data.invite_url || '');
        toast.error(res.data.email_error || 'Invitation created but email failed to send. Check SMTP settings.');
      }

      setName('');
      setEmail('');
      setMessage('');
      setRole('editor');
      loadInvitations();
    } catch (err) {
      const detail = err.response?.data?.detail || 'Failed to send invitation';
      toast.error(detail);
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  const getBadgeStyle = (inv) => {
    if (inv.is_accepted) return { ...styles.badge, ...styles.badgeAccepted };
    if (!inv.is_valid) return { ...styles.badge, ...styles.badgeExpired };
    return { ...styles.badge, ...styles.badgePending };
  };

  const getBadgeText = (inv) => {
    if (inv.is_accepted) return 'Accepted';
    if (!inv.is_valid) return 'Expired';
    return 'Pending';
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h3 style={styles.title}>Invite via Email</h3>
          <button style={styles.closeBtn} onClick={onClose}>&times;</button>
        </div>

        <div style={styles.body}>
          <form onSubmit={handleSend}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Name *</label>
              <input
                style={styles.input}
                type="text"
                placeholder="Enter invitee's name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Email *</label>
              <input
                style={styles.input}
                type="email"
                placeholder="Enter invitee's email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Role</label>
              <select
                style={styles.select}
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="editor">Editor (can edit code)</option>
                <option value="viewer">Viewer (read-only)</option>
              </select>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Personal Message (optional)</label>
              <textarea
                style={styles.textarea}
                placeholder="Add a personal note..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={500}
              />
            </div>

            <button
              type="submit"
              style={{
                ...styles.sendBtn,
                ...(sending ? styles.sendBtnDisabled : {}),
              }}
              disabled={sending}
            >
              {sending ? 'Sending...' : 'Send Invitation'}
            </button>

            {smtpError && (
              <div
                style={{
                  marginTop: 12,
                  padding: '10px 12px',
                  borderRadius: 6,
                  background: '#3d1c1e',
                  border: '1px solid #f85149',
                  color: '#fca5a5',
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{smtpError}</div>
                {lastInviteUrl && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#e6edf3' }}>
                      {lastInviteUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(lastInviteUrl);
                        toast.success('Invite link copied!');
                      }}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 4,
                        border: 'none',
                        background: '#2dd4bf',
                        color: '#0f1116',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Copy Link
                    </button>
                  </div>
                )}
              </div>
            )}
          </form>

          {/* Invitation History */}
          <div style={styles.divider} />
          <div style={styles.historyTitle}>
            Sent Invitations ({invitations.length})
          </div>

          {loadingHistory ? (
            <p style={styles.emptyText}>Loading...</p>
          ) : invitations.length === 0 ? (
            <p style={styles.emptyText}>No invitations sent yet</p>
          ) : (
            invitations.map((inv) => (
              <div key={inv.id} style={styles.inviteItem}>
                <div style={styles.inviteInfo}>
                  <div style={styles.inviteName}>{inv.invitee_name}</div>
                  <div style={styles.inviteEmail}>
                    {inv.invitee_email} &middot; {inv.role}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {inv.invite_url && !inv.is_accepted && inv.is_valid && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(inv.invite_url);
                        toast.success('Invite link copied!');
                      }}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 4,
                        border: '1px solid #30363d',
                        background: '#161b22',
                        color: '#c9d1d9',
                        fontSize: 11,
                        cursor: 'pointer',
                      }}
                    >
                      Copy Link
                    </button>
                  )}
                  <span style={getBadgeStyle(inv)}>{getBadgeText(inv)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
