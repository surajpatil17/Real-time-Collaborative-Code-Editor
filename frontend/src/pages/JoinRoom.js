import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getJoinStatus, joinRoomByCode } from '../services/api';
import { LogoMark } from '../components/Icons';

const styles = {
  page: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    padding: 20,
  },
  card: {
    textAlign: 'center',
    padding: '36px 32px',
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    maxWidth: 420,
    width: '100%',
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
  spinner: {
    width: 36,
    height: 36,
    border: '2.5px solid var(--border-strong)',
    borderTopColor: 'var(--accent)',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    margin: '0 auto 18px',
  },
  title: {
    fontSize: 18,
    fontWeight: 600,
    color: 'var(--text-primary)',
    marginBottom: 8,
  },
  text: {
    fontSize: 13.5,
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
  },
  btn: {
    marginTop: 22,
    padding: '8px 18px',
    borderRadius: 7,
    border: '1px solid var(--border-strong)',
    background: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
  },
};

export default function JoinRoom() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('joining');
  const [roomId, setRoomId] = useState(null);
  const [roomName, setRoomName] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const join = async () => {
      try {
        const res = await joinRoomByCode(roomCode);
        if (cancelled) return;
        const data = res.data;
        setRoomId(data.id);
        setRoomName(data.name || '');

        if (data.join_status === 'approved' || !data.join_status) {
          toast.success('Joined room!');
          navigate(`/room/${data.id}`, { replace: true });
        } else {
          setStatus('pending');
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err.response?.data?.detail || 'Invalid or expired room code';
        setError(msg);
        setStatus('error');
        toast.error(msg);
        setTimeout(() => navigate('/', { replace: true }), 2500);
      }
    };
    if (roomCode) join();
    return () => {
      cancelled = true;
    };
  }, [roomCode, navigate]);

  useEffect(() => {
    if (status !== 'pending' || !roomId) return;

    const interval = setInterval(async () => {
      try {
        const res = await getJoinStatus(roomId);
        const approvalStatus = res.data.status;
        if (approvalStatus === 'approved') {
          clearInterval(interval);
          toast.success('Approved by room owner!');
          navigate(`/room/${roomId}`, { replace: true });
        } else if (approvalStatus === 'rejected') {
          clearInterval(interval);
          setStatus('rejected');
          toast.error('Join request was declined');
        }
      } catch {
        // Retry on transient error
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [status, roomId, navigate]);

  return (
    <div className="studio-backdrop" style={styles.page}>
      <div style={styles.card}>
        <div style={styles.brand}>
          <LogoMark size={18} />
          <span>CollabCode</span>
        </div>

        {status === 'error' && (
          <>
            <div style={{ ...styles.title, color: 'var(--red)' }}>Unable to join</div>
            <div style={styles.text}>{error}</div>
            <div style={{ ...styles.text, marginTop: 8, fontSize: 12.5, color: 'var(--text-muted)' }}>
              Redirecting to dashboard...
            </div>
          </>
        )}
        {status === 'rejected' && (
          <>
            <div style={styles.title}>Request declined</div>
            <div style={styles.text}>
              The owner of {roomName ? <strong>{roomName}</strong> : 'this room'} declined your request to join.
            </div>
            <button style={styles.btn} onClick={() => navigate('/', { replace: true })}>
              Back to Dashboard
            </button>
          </>
        )}
        {status === 'pending' && (
          <>
            <div style={styles.spinner} />
            <div style={styles.title}>Waiting for owner approval</div>
            <div style={styles.text}>
              Your request to join {roomName ? <strong>{roomName}</strong> : 'this room'} was sent.
              You will enter automatically once accepted.
            </div>
            <button style={styles.btn} onClick={() => navigate('/', { replace: true })}>
              Cancel
            </button>
          </>
        )}
        {status === 'joining' && (
          <>
            <div style={styles.spinner} />
            <div style={styles.text}>Requesting access to room...</div>
          </>
        )}
      </div>
    </div>
  );
}
