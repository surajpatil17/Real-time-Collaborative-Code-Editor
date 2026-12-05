import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getJoinStatus, joinRoomByCode } from '../services/api';

const styles = {
  page: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    background: '#0d1117',
    color: '#c9d1d9',
  },
  card: {
    textAlign: 'center',
    padding: 40,
    background: '#161b22',
    border: '1px solid #30363d',
    borderRadius: 12,
    maxWidth: 420,
    width: '90%',
  },
  spinner: {
    width: 40,
    height: 40,
    border: '3px solid #30363d',
    borderTopColor: '#58a6ff',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    margin: '0 auto 16px',
  },
  title: {
    fontSize: '1.15rem',
    fontWeight: 600,
    color: '#f0f6fc',
    marginBottom: 8,
  },
  text: {
    fontSize: '0.95rem',
    color: '#8b949e',
    lineHeight: 1.5,
  },
  btn: {
    marginTop: 20,
    padding: '8px 18px',
    borderRadius: 6,
    border: '1px solid #30363d',
    background: '#21262d',
    color: '#c9d1d9',
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
};

export default function JoinRoom() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('joining'); // joining | pending | rejected | error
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
    <div style={styles.page}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={styles.card}>
        {status === 'error' && (
          <>
            <div style={{ fontSize: '2rem', marginBottom: 12, color: '#f85149' }}>!</div>
            <div style={{ ...styles.text, color: '#f85149' }}>{error}</div>
            <div style={{ ...styles.text, marginTop: 8, fontSize: '0.85rem' }}>
              Redirecting to dashboard...
            </div>
          </>
        )}
        {status === 'rejected' && (
          <>
            <div style={styles.title}>Request Declined</div>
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
            <div style={styles.title}>Waiting for Owner Approval</div>
            <div style={styles.text}>
              Your request to join {roomName ? <strong>{roomName}</strong> : 'this room'} has been sent.
              You will enter automatically once the owner accepts.
            </div>
            <button style={styles.btn} onClick={() => navigate('/', { replace: true })}>
              Cancel
            </button>
          </>
        )}
        {status === 'joining' && (
          <>
            <div style={styles.spinner} />
            <div style={styles.text}>Requesting to join room...</div>
          </>
        )}
      </div>
    </div>
  );
}
