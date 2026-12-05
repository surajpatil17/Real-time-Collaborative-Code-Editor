import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import CreateRoomModal from '../components/CreateRoomModal';
import JoinRoomModal from '../components/JoinRoomModal';
import { CopyIcon, PlusIcon, SearchIcon, TrashIcon } from '../components/Icons';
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
  const [query, setQuery] = useState('');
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

  const filteredRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.language.toLowerCase().includes(q) ||
        r.room_code.toLowerCase().includes(q)
    );
  }, [rooms, query]);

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
    toast.success('Room code copied');
  };

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-canvas)' }}>
      <Navbar />
      <div style={{
        flex: 1,
        overflow: 'auto',
        padding: '32px 28px',
        maxWidth: 1020,
        margin: '0 auto',
        width: '100%',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          marginBottom: 22,
          flexWrap: 'wrap',
          gap: 16,
        }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Workspaces
            </h1>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 3 }}>
              Real-time rooms, shared folders, and collaborative editing.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setShowJoinModal(true)}
              style={{
                padding: '8px 14px',
                background: 'var(--bg-panel)',
                border: '1px solid var(--border-strong)',
                borderRadius: 7,
                color: 'var(--text-primary)',
                fontSize: 13,
                fontWeight: 500,
                transition: 'border-color 0.15s, background 0.15s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--accent)';
                e.currentTarget.style.background = 'var(--bg-elevated)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border-strong)';
                e.currentTarget.style.background = 'var(--bg-panel)';
              }}
            >
              Join with code
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 15px',
                background: 'var(--accent)',
                border: 'none',
                borderRadius: 7,
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--accent-hover)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'var(--accent)'; }}
            >
              <PlusIcon size={14} />
              New room
            </button>
          </div>
        </div>

        {/* Search bar */}
        {rooms.length > 0 && (
          <div style={{ position: 'relative', marginBottom: 20, maxWidth: 340 }}>
            <span style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              display: 'inline-flex',
              pointerEvents: 'none',
            }}>
              <SearchIcon size={14} />
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter rooms by name, language, or code..."
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                background: 'var(--bg-panel)',
                border: '1px solid var(--border)',
                borderRadius: 7,
                color: 'var(--text-primary)',
                fontSize: 13,
                outline: 'none',
              }}
            />
          </div>
        )}

        {/* Body */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 64, color: 'var(--text-muted)', fontSize: 14 }}>
            Loading rooms...
          </div>
        ) : rooms.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '56px 24px',
            background: 'var(--bg-panel)',
            border: '1px dashed var(--border-strong)',
            borderRadius: 10,
          }}>
            <div style={{ color: 'var(--text-primary)', fontSize: 15, fontWeight: 600, marginBottom: 6 }}>
              No rooms yet
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 18 }}>
              Create a coding room or join with an invite code to start collaborating.
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              style={{
                padding: '8px 16px',
                background: 'var(--accent)',
                border: 'none',
                borderRadius: 7,
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Create your first room
            </button>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)', fontSize: 13.5 }}>
            No rooms match "{query}".
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 14,
          }}>
            {filteredRooms.map(room => (
              <div
                key={room.id}
                onClick={() => navigate(`/room/${room.id}`)}
                style={{
                  background: 'var(--bg-panel)',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '18px 18px 14px',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s, background 0.15s, transform 0.12s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--border-strong)';
                  e.currentTarget.style.background = 'var(--bg-elevated)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.background = 'var(--bg-panel)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                  <div style={{
                    fontSize: 15,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {room.name}
                  </div>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border)',
                    fontSize: 11.5,
                    color: 'var(--text-secondary)',
                    flexShrink: 0,
                  }}>
                    <span style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: LANG_COLORS[room.language] || 'var(--text-muted)',
                    }} />
                    {room.language}
                  </span>
                </div>

                {/* Room code */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
                  <span style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    color: '#8bb0ff',
                    background: 'var(--accent-soft)',
                    padding: '3px 8px',
                    borderRadius: 5,
                    letterSpacing: '0.04em',
                  }}>
                    {room.room_code}
                  </span>
                  <button
                    onClick={e => copyRoomCode(e, room.room_code)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '3px 8px',
                      background: 'transparent',
                      border: '1px solid var(--border)',
                      borderRadius: 5,
                      color: 'var(--text-muted)',
                      fontSize: 11.5,
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = 'var(--border-strong)';
                      e.currentTarget.style.color = 'var(--text-primary)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.color = 'var(--text-muted)';
                    }}
                  >
                    <CopyIcon size={11} />
                    Copy
                  </button>
                </div>

                {/* Footer row */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 10,
                  borderTop: '1px solid var(--border)',
                }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {formatDate(room.created_at)}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {room.owner_id === user?.id && (
                      <button
                        onClick={e => handleDelete(e, room.id)}
                        title="Delete room"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          fontSize: 12,
                          padding: '3px 6px',
                          borderRadius: 5,
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.color = 'var(--red)';
                          e.currentTarget.style.background = 'var(--red-soft)';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.color = 'var(--text-muted)';
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <TrashIcon size={12} />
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
