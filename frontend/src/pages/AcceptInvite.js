import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { acceptInvitation } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { LogoMark } from '../components/Icons';

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: '36px 32px',
    maxWidth: 420,
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
  },
  brand: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
    color: 'var(--text-primary)',
    fontWeight: 600,
    fontSize: 14,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: '50%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px',
    fontSize: 18,
    fontWeight: 600,
  },
  title: {
    color: 'var(--text-primary)',
    fontSize: 19,
    fontWeight: 600,
    marginBottom: 8,
  },
  message: {
    color: 'var(--text-secondary)',
    fontSize: 13.5,
    lineHeight: 1.6,
    marginBottom: 24,
  },
  btn: {
    display: 'inline-block',
    padding: '10px 24px',
    background: 'var(--accent)',
    color: '#fff',
    borderRadius: 7,
    fontSize: 14,
    fontWeight: 600,
    border: 'none',
    cursor: 'pointer',
  },
  spinner: {
    width: 36,
    height: 36,
    border: '2.5px solid var(--border-strong)',
    borderTopColor: 'var(--accent)',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    margin: '0 auto 18px',
  },
};

export default function AcceptInvite() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [status, setStatus] = useState('loading');
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    const run = async () => {
      try {
        const res = await acceptInvitation(token);
        setResult(res.data);
        setStatus(res.data.status === 'already_member' ? 'already_member' : 'success');
        toast.success(res.data.message);
      } catch (err) {
        setStatus('error');
        const detail = err.response?.data?.detail || 'Failed to accept invitation';
        setErrorMsg(detail);
        toast.error(detail);
      }
    };
    run();
  }, [user, token]);

  const goToRoom = () => {
    if (result?.room_id) {
      navigate(`/room/${result.room_id}`);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="studio-backdrop" style={styles.page}>
      <div style={styles.card}>
        <div style={styles.brand}>
          <LogoMark size={18} />
          <span>CollabCode</span>
        </div>

        {status === 'loading' && (
          <>
            <div style={styles.spinner} />
            <div style={styles.title}>Accepting invitation...</div>
            <div style={styles.message}>Verifying your room access.</div>
          </>
        )}

        {status === 'success' && (
          <>
            <div style={{ ...styles.badge, background: 'var(--green-soft)', color: 'var(--green)' }}>
              &#10003;
            </div>
            <div style={styles.title}>You're in</div>
            <div style={styles.message}>
              You've joined <strong>{result?.room_name}</strong> as{' '}
              {result?.message?.includes('editor') ? 'an editor' : 'a viewer'}.
            </div>
            <button style={styles.btn} onClick={goToRoom}>
              Open Room
            </button>
          </>
        )}

        {status === 'already_member' && (
          <>
            <div style={{ ...styles.badge, background: 'var(--accent-soft)', color: '#8bb0ff' }}>
              &#10003;
            </div>
            <div style={styles.title}>Already a member</div>
            <div style={styles.message}>
              You already have access to <strong>{result?.room_name}</strong>.
            </div>
            <button style={styles.btn} onClick={goToRoom}>
              Open Room
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <div style={{ ...styles.badge, background: 'var(--red-soft)', color: 'var(--red)' }}>
              !
            </div>
            <div style={styles.title}>Invitation unavailable</div>
            <div style={{ ...styles.message, color: '#fca5a5' }}>{errorMsg}</div>
            <button style={styles.btn} onClick={() => navigate('/')}>
              Go to Dashboard
            </button>
          </>
        )}
      </div>
    </div>
  );
}
