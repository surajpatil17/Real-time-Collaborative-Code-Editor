import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { acceptInvitation } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const styles = {
  page: {
    minHeight: '100vh',
    background: '#0f1116',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  card: {
    background: '#171b21',
    border: '1px solid #282e36',
    borderRadius: 8,
    padding: '40px 48px',
    maxWidth: 440,
    width: '90%',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
  },
  logo: {
    fontSize: 32,
    fontWeight: 600,
    color: '#e2e8f0',
    marginBottom: 8,
  },
  subtitle: {
    color: '#64748b',
    fontSize: 14,
    marginBottom: 32,
  },
  statusIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  title: {
    color: '#e2e8f0',
    fontSize: 22,
    fontWeight: 600,
    marginBottom: 12,
  },
  message: {
    color: '#a0aec0',
    fontSize: 15,
    lineHeight: 1.6,
    marginBottom: 28,
  },
  errorMessage: {
    color: '#ef4444',
    fontSize: 15,
    lineHeight: 1.6,
    marginBottom: 28,
  },
  btn: {
    display: 'inline-block',
    padding: '12px 32px',
    background: '#2dd4bf',
    color: '#0f1116',
    textDecoration: 'none',
    borderRadius: 4,
    fontSize: 16,
    fontWeight: 500,
    border: 'none',
    cursor: 'pointer',
  },
  spinner: {
    width: 40,
    height: 40,
    border: '3px solid #282e36',
    borderTopColor: '#2dd4bf',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    margin: '0 auto 20px',
  },
};

export default function AcceptInvite() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [status, setStatus] = useState('loading'); // loading, success, already_member, error
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    acceptInvite();
  }, [user, token]);

  const acceptInvite = async () => {
    try {
      const res = await acceptInvitation(token);
      setResult(res.data);
      if (res.data.status === 'already_member') {
        setStatus('already_member');
      } else {
        setStatus('success');
      }
      toast.success(res.data.message);
    } catch (err) {
      setStatus('error');
      const detail = err.response?.data?.detail || 'Failed to accept invitation';
      setErrorMsg(detail);
      toast.error(detail);
    }
  };

  const goToRoom = () => {
    if (result?.room_id) {
      navigate(`/room/${result.room_id}`);
    } else {
      navigate('/');
    }
  };

  return (
    <div style={styles.page}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={styles.card}>
        <div style={styles.logo}>&lt;/&gt; CollabCode</div>
        <div style={styles.subtitle}>Real-Time Collaborative Code Editor</div>

        {status === 'loading' && (
          <>
            <div style={styles.spinner} />
            <div style={styles.title}>Accepting Invitation...</div>
            <div style={styles.message}>Please wait while we process your invitation.</div>
          </>
        )}

        {status === 'success' && (
          <>
            <div style={styles.statusIcon}>&#10003;</div>
            <div style={styles.title}>You're In!</div>
            <div style={styles.message}>
              You've joined <strong>"{result?.room_name}"</strong> as {result?.message?.includes('editor') ? 'an editor' : 'a viewer'}.
              Start collaborating now!
            </div>
            <button style={styles.btn} onClick={goToRoom}>
              Open Room
            </button>
          </>
        )}

        {status === 'already_member' && (
          <>
            <div style={styles.statusIcon}>&#128075;</div>
            <div style={styles.title}>Already a Member</div>
            <div style={styles.message}>
              You're already a member of <strong>"{result?.room_name}"</strong>. Jump right in!
            </div>
            <button style={styles.btn} onClick={goToRoom}>
              Open Room
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <div style={styles.statusIcon}>&#10060;</div>
            <div style={styles.title}>Invitation Error</div>
            <div style={styles.errorMessage}>{errorMsg}</div>
            <button style={styles.btn} onClick={() => navigate('/')}>
              Go to Dashboard
            </button>
          </>
        )}
      </div>
    </div>
  );
}
