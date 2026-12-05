import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { sendEmailInvite, getRoomInvitations } from '../services/api';

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    background: '#171b21',
    borderRadius: 8,
    border: '1px solid #282e36',
    width: '90%',
    maxWidth: 520,
    maxHeight: '85vh',
    overflow: 'auto',
    boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
  },
  header: {
    padding: '20px 24px',
    borderBottom: '1px solid #282e36',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: '#e2e8f0',
    fontSize: 16,
    fontWeight: 600,
    margin: 0,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#64748b',
    fontSize: 22,
    cursor: 'pointer',
    padding: '4px 8px',
    borderRadius: 4,
  },
  body: {
    padding: '20px 24px',
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    display: 'block',
    color: '#a0aec0',
    fontSize: 14,
    fontWeight: 500,
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    background: '#0f1116',
    border: '1px solid #282e36',
    borderRadius: 4,
    color: '#e2e8f0',
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    padding: '10px 12px',
    background: '#0f1116',
    border: '1px solid #282e36',
    borderRadius: 4,
    color: '#e2e8f0',
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
  },
  textarea: {
    width: '100%',
    padding: '10px 12px',
    background: '#0f1116',
    border: '1px solid #282e36',
    borderRadius: 4,
    color: '#e2e8f0',
    fontSize: 14,
    outline: 'none',
    minHeight: 80,
    resize: 'vertical',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  },
  sendBtn: {
    width: '100%',
    padding: '12px',
    background: '#2dd4bf',
    color: '#0f1116',
    border: 'none',
    borderRadius: 4,
    fontSize: 15,
    fontWeight: 500,
    cursor: 'pointer',
    marginTop: 8,
  },
  sendBtnDisabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
  divider: {
    borderTop: '1px solid #282e36',
    margin: '20px 0',
  },
  historyTitle: {
    color: '#a0aec0',
    fontSize: 14,
    fontWeight: 500,
    marginBottom: 12,
  },
  inviteItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    background: '#0f1116',
    borderRadius: 6,
    marginBottom: 8,
  },
  inviteInfo: {
    flex: 1,
  },
  inviteName: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: 500,
  },
  inviteEmail: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    padding: '3px 10px',
    borderRadius: 12,
    fontSize: 11,
    fontWeight: 500,
  },
  badgeAccepted: {
    background: 'rgba(34, 197, 94, 0.12)',
    color: '#22c55e',
  },
  badgePending: {
    background: 'rgba(234, 179, 8, 0.12)',
    color: '#eab308',
  },
  badgeExpired: {
    background: 'rgba(239, 68, 68, 0.12)',
    color: '#ef4444',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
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
