import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import CreateRoomModal from '../components/CreateRoomModal';
import JoinRoomModal from '../components/JoinRoomModal';
import { useAuth } from '../contexts/AuthContext';
import { getRooms, createRoom, deleteRoom, joinRoomByCode } from '../services/api';

const LANG_COLORS = {
  python: '#3572A5',
  javascript: '#f1e05a',
  typescript: '#3178c6',
  java: '#b07219',
  cpp: '#f34b7d',
  go: '#00ADD8',
  rust: '#dea584',
  html: '#e34c26',
  css: '#563d7c',
  sql: '#e38c00',
};

const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    background: '#0d1117',
  },
  content: {
    flex: 1,
    overflow: 'auto',
    padding: '32px 40px',
    maxWidth: 1100,
    margin: '0 auto',
    width: '100%',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
    flexWrap: 'wrap',
    gap: 12,
  },
  h1: {
    fontSize: '1.5rem',
    fontWeight: 600,
    color: '#f0f6fc',
  },
  headerBtns: {
    display: 'flex',
    gap: 10,
  },
  createBtn: {
    padding: '8px 18px',
    borderRadius: 6,
    border: 'none',
    background: '#238636',
    color: '#fff',
    fontSize: '0.9rem',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  joinBtn: {
    padding: '8px 18px',
    borderRadius: 6,
    border: '1px solid #58a6ff',
    background: 'transparent',
    color: '#58a6ff',
    fontSize: '0.9rem',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: 16,
  },
  card: {
    background: '#161b22',
    border: '1px solid #30363d',
    borderRadius: 10,
    padding: 20,
    cursor: 'pointer',
    transition: 'border-color 0.15s, transform 0.1s',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: '1.05rem',
    fontWeight: 600,
    color: '#f0f6fc',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flex: 1,
  },
  langBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    fontSize: '0.8rem',
    color: '#8b949e',
    marginBottom: 10,
  },
  langDot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    flexShrink: 0,
  },
  roomCodeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  roomCode: {
    fontFamily: "'Cascadia Code', 'Fira Code', Consolas, monospace",
    fontSize: '0.82rem',
    color: '#58a6ff',
    background: '#0d1117',
    padding: '3px 8px',
    borderRadius: 4,
    border: '1px solid #21262d',
    letterSpacing: '0.08em',
  },
  copyBtn: {
    padding: '2px 8px',
    borderRadius: 4,
    border: '1px solid #30363d',
    background: 'transparent',
    color: '#8b949e',
    fontSize: '0.72rem',
    cursor: 'pointer',
  },
  cardMeta: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  date: {
    fontSize: '0.8rem',
    color: '#484f58',
  },
  participants: {
    fontSize: '0.8rem',
    color: '#8b949e',
  },
  deleteBtn: {
    padding: '4px 10px',
    borderRadius: 4,
    border: '1px solid transparent',
    background: 'transparent',
    color: '#8b949e',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  empty: {
    textAlign: 'center',
    padding: 60,
    color: '#484f58',
  },
  emptyTitle: {
    fontSize: '1.2rem',
    color: '#8b949e',
    marginBottom: 8,
  },
};

export default function Dashboard() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  const fetchRooms = async () => {
    try {
      const res = await getRooms();
      setRooms(res.data);
    } catch (err) {
      toast.error('Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleCreate = async (data) => {
    try {
      const res = await createRoom(data);
      toast.success('Room created!');
      setShowCreateModal(false);
      navigate(`/room/${res.data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create room');
    }
  };

  const handleJoin = async (roomCode) => {
    try {
      const res = await joinRoomByCode(roomCode);
      toast.success('Joined room!');
      setShowJoinModal(false);
      navigate(`/room/${res.data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invalid room code');
    }
  };

  const handleDelete = async (e, roomId) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this room?')) return;
    try {
      await deleteRoom(roomId);
      setRooms((prev) => prev.filter((r) => r.id !== roomId));
      toast.success('Room deleted');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete room');
    }
  };

  const copyRoomCode = (e, code) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    toast.success('Room code copied!');
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div style={styles.page}>
      <Navbar />
      <div style={styles.content}>
        <div style={styles.header}>
          <h1 style={styles.h1}>My Rooms</h1>
          <div style={styles.headerBtns}>
            <button style={styles.joinBtn} onClick={() => setShowJoinModal(true)}>
              Join Room
            </button>
            <button style={styles.createBtn} onClick={() => setShowCreateModal(true)}>
              + Create Room
            </button>
          </div>
        </div>

        {loading ? (
          <div style={styles.empty}>Loading...</div>
        ) : rooms.length === 0 ? (
          <div style={styles.empty}>
            <div style={styles.emptyTitle}>No rooms yet</div>
            <div>Create one or join using a room code!</div>
          </div>
        ) : (
          <div style={styles.grid}>
            {rooms.map((room) => (
              <div
                key={room.id}
                style={styles.card}
                onClick={() => navigate(`/room/${room.id}`)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#58a6ff';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#30363d';
                  e.currentTarget.style.transform = 'none';
                }}
              >
                <div style={styles.cardHeader}>
                  <div style={styles.cardTitle}>{room.name}</div>
                </div>
                <div style={styles.langBadge}>
                  <span
                    style={{
                      ...styles.langDot,
                      background: LANG_COLORS[room.language] || '#8b949e',
                    }}
                  />
                  {room.language}
                </div>
                <div style={styles.roomCodeRow}>
                  <span style={styles.roomCode}>{room.room_code}</span>
                  <button
                    style={styles.copyBtn}
                    onClick={(e) => copyRoomCode(e, room.room_code)}
                    title="Copy room code"
                  >
                    Copy
                  </button>
                </div>
                <div style={styles.cardMeta}>
                  <span style={styles.date}>{formatDate(room.created_at)}</span>
                  <span style={styles.participants}>
                    {room.participant_count || 0} participant{(room.participant_count || 0) !== 1 ? 's' : ''}
                  </span>
                  {room.owner_id === user?.id && (
                    <button
                      style={styles.deleteBtn}
                      onClick={(e) => handleDelete(e, room.id)}
                      onMouseEnter={(e) => {
                        e.target.style.color = '#f85149';
                        e.target.style.borderColor = '#f85149';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.color = '#8b949e';
                        e.target.style.borderColor = 'transparent';
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreate}
        />
      )}
      {showJoinModal && (
        <JoinRoomModal
          onClose={() => setShowJoinModal(false)}
          onJoin={handleJoin}
        />
      )}
    </div>
  );
}
