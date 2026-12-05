import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { joinRoomByCode } from '../services/api';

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
  text: {
    fontSize: '1.1rem',
    color: '#8b949e',
  },
};

export default function JoinRoom() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    const join = async () => {
      try {
        const res = await joinRoomByCode(roomCode);
        toast.success('Joined room!');
        navigate(`/room/${res.data.id}`, { replace: true });
      } catch (err) {
        const msg = err.response?.data?.detail || 'Invalid or expired room code';
        setError(msg);
        toast.error(msg);
        setTimeout(() => navigate('/', { replace: true }), 2000);
      }
    };
    if (roomCode) join();
  }, [roomCode, navigate]);

  return (
    <div style={styles.page}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={styles.card}>
        {error ? (
          <>
            <div style={{ fontSize: '2rem', marginBottom: 12 }}>!</div>
            <div style={{ ...styles.text, color: '#f85149' }}>{error}</div>
            <div style={{ ...styles.text, marginTop: 8, fontSize: '0.9rem' }}>Redirecting to dashboard...</div>
          </>
        ) : (
          <>
            <div style={styles.spinner} />
            <div style={styles.text}>Joining room...</div>
          </>
        )}
      </div>
    </div>
  );
}
