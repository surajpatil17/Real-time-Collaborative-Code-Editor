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
    } catch {
      toast.error('Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRooms(); }, []);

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
      setShowJoinModal(false);
      if (res.data.join_status === 'pending') {
        toast('Request sent — waiting for owner approval');
        navigate(`/join/${roomCode}`);
      } else {
        toast.success('Joined!');
        navigate(`/room/${res.data.id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invalid room code');
    }
  };

  const handleDelete = async (e, roomId) => {
    e.stopPropagation();
    if (!window.confirm('Delete this room?')) return;
    try {
      await deleteRoom(roomId);
      setRooms(prev => prev.filter(r => r.id !== roomId));
      toast.success('Room deleted');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete room');
    }
  };

  const copyRoomCode = (e, code) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    toast.success('Copied!');
  };

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#13141a' }}>
      <Navbar />
      <div style={{
        flex: 1,
        overflow: 'auto',
        padding: '28px 32px',
        maxWidth: 960,
        margin: '0 auto',
        width: '100%',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 24,
          flexWrap: 'wrap',
          gap: 12,
        }}>
          <h1 style={{ fontSize: 18, fontWeight: 600, color: '#e4e6ef' }}>My rooms</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setShowJoinModal(true)}
              style={{
                padding: '7px 15px',
                background: 'transparent',
                border: '1px solid #6366f1',
                borderRadius: 6,
                color: '#6366f1',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.08)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
            >
              Join room
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              style={{
                padding: '7px 15px',
                background: '#6366f1',
                border: 'none',
                borderRadius: 6,
                color: '#fff',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#4f52d6'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#6366f1'; }}
            >
              + New room
            </button>
          </div>
        </div>

        {/* Body */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60, color: '#5c5f70', fontSize: 14 }}>
            Loading...
          </div>
        ) : rooms.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <div style={{ color: '#9497a8', fontSize: 15, marginBottom: 6 }}>No rooms yet</div>
            <div style={{ color: '#5c5f70', fontSize: 13 }}>
              Create one or join using a room code to start coding together.
            </div>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 12,
          }}>
            {rooms.map(room => (
              <div
                key={room.id}
                onClick={() => navigate(`/room/${room.id}`)}
                style={{
                  background: '#1c1e26',
                  border: '1px solid #2a2d3a',
                  borderRadius: 8,
                  padding: '16px 18px',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#6366f1'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#2a2d3a'; }}
              >
                {/* Room name */}
                <div style={{
                  fontSize: 15,
                  fontWeight: 500,
                  color: '#e4e6ef',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  marginBottom: 8,
                }}>
                  {room.name}
                </div>

                {/* Language */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                  <span style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: LANG_COLORS[room.language] || '#9497a8',
                    flexShrink: 0,
                  }} />
                  <span style={{ fontSize: 13, color: '#9497a8' }}>{room.language}</span>
                </div>

                {/* Room code */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <span style={{
                    fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
                    fontSize: 12,
                    color: '#6366f1',
                    background: 'rgba(99,102,241,0.08)',
                    padding: '3px 7px',
                    borderRadius: 4,
                    border: '1px solid rgba(99,102,241,0.2)',
                    letterSpacing: '0.04em',
                  }}>
                    {room.room_code}
                  </span>
                  <button
                    onClick={e => copyRoomCode(e, room.room_code)}
                    style={{
                      padding: '2px 8px',
                      background: 'transparent',
                      border: '1px solid #2a2d3a',
                      borderRadius: 4,
                      color: '#5c5f70',
                      fontSize: 11,
                      cursor: 'pointer',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.color = '#6366f1'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#2a2d3a'; e.currentTarget.style.color = '#5c5f70'; }}
                  >
                    Copy
                  </button>
                </div>

                {/* Footer row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, color: '#5c5f70' }}>{formatDate(room.created_at)}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 12, color: '#5c5f70' }}>
                      {room.participant_count || 0} member{(room.participant_count || 0) !== 1 ? 's' : ''}
                    </span>
                    {room.owner_id === user?.id && (
                      <button
                        onClick={e => handleDelete(e, room.id)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#5c5f70',
                          fontSize: 12,
                          cursor: 'pointer',
                          padding: '2px 6px',
                          borderRadius: 4,
                        }}
                        onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; }}
                        onMouseLeave={e => { e.currentTarget.style.color = '#5c5f70'; e.currentTarget.style.background = 'transparent'; }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateRoomModal onClose={() => setShowCreateModal(false)} onCreate={handleCreate} />
      )}
      {showJoinModal && (
        <JoinRoomModal onClose={() => setShowJoinModal(false)} onJoin={handleJoin} />
      )}
    </div>
  );
}
