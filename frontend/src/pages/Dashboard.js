import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import CreateRoomModal from '../components/CreateRoomModal';
import JoinRoomModal from '../components/JoinRoomModal';
import { CopyIcon, PlusIcon, SearchIcon, TrashIcon } from '../components/Icons';
import { useAuth } from '../contexts/AuthContext';
import { getRooms, createRoom, deleteRoom, joinRoomByCode } from '../services/api';

const LANG_META = {
  python: { color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.35)' },
  javascript: { color: '#facc15', bg: 'rgba(250, 204, 21, 0.14)', border: 'rgba(250, 204, 21, 0.35)' },
  typescript: { color: '#60a5fa', bg: 'rgba(96, 165, 250, 0.14)', border: 'rgba(96, 165, 250, 0.35)' },
  java: { color: '#fb923c', bg: 'rgba(251, 146, 60, 0.14)', border: 'rgba(251, 146, 60, 0.35)' },
  cpp: { color: '#f472b6', bg: 'rgba(244, 114, 182, 0.14)', border: 'rgba(244, 114, 182, 0.35)' },
  go: { color: '#22d3ee', bg: 'rgba(34, 211, 238, 0.14)', border: 'rgba(34, 211, 238, 0.35)' },
  rust: { color: '#f97316', bg: 'rgba(249, 115, 22, 0.14)', border: 'rgba(249, 115, 22, 0.35)' },
  html: { color: '#fb7185', bg: 'rgba(251, 113, 133, 0.14)', border: 'rgba(251, 113, 133, 0.35)' },
  css: { color: '#c084fc', bg: 'rgba(192, 132, 252, 0.14)', border: 'rgba(192, 132, 252, 0.35)' },
  sql: { color: '#34d399', bg: 'rgba(52, 211, 153, 0.14)', border: 'rgba(52, 211, 153, 0.35)' },
};

export default function Dashboard() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');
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

  const availableLangs = useMemo(() => {
    const set = new Set(rooms.map((r) => r.language));
    return ['all', ...Array.from(set)];
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms.filter((r) => {
      const matchesLang = langFilter === 'all' || r.language === langFilter;
      const matchesQuery =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.language.toLowerCase().includes(q) ||
        r.room_code.toLowerCase().includes(q);
      return matchesLang && matchesQuery;
    });
  }, [rooms, query, langFilter]);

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
    <div className="rich-dashboard-bg" style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <Navbar />
      <div style={{
        flex: 1,
        overflow: 'auto',
        padding: '32px 28px',
        maxWidth: 1060,
        margin: '0 auto',
        width: '100%',
      }}>
        {/* Hero Banner */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '22px 24px',
          marginBottom: 24,
          borderRadius: 14,
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.16) 0%, rgba(139, 92, 246, 0.12) 50%, rgba(6, 182, 212, 0.12) 100%)',
          border: '1px solid rgba(139, 92, 246, 0.28)',
          flexWrap: 'wrap',
          gap: 16,
        }}>
          <div>
            <h1 style={{
              fontSize: 23,
              fontWeight: 700,
              background: 'linear-gradient(90deg, #ffffff 0%, #ddd6fe 60%, #a5f3fc 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}>
              Coding Workspaces
            </h1>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 4 }}>
              Launch real-time CRDT rooms, upload project folders, and run code with your team.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={() => setShowJoinModal(true)}
              style={{
                padding: '9px 16px',
                background: 'rgba(17, 19, 29, 0.85)',
                border: '1px solid rgba(34, 211, 238, 0.45)',
                borderRadius: 8,
                color: '#67e8f9',
                fontSize: 13,
                fontWeight: 600,
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(34, 211, 238, 0.12)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(17, 19, 29, 0.85)'; }}
            >
              Join with code
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 18px',
                background: 'var(--grad-primary)',
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                boxShadow: '0 8px 22px rgba(124, 58, 237, 0.38)',
              }}
              onMouseEnter={e => { e.currentTarget.style.filter = 'brightness(1.1)'; }}
              onMouseLeave={e => { e.currentTarget.style.filter = 'none'; }}
            >
              <PlusIcon size={14} />
              New room
            </button>
          </div>
        </div>

        {/* Search + Language Filter Pills */}
        {rooms.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 20,
          }}>
            <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 360 }}>
              <span style={{
                position: 'absolute',
                left: 12,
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
                placeholder="Search rooms by name, language, or code..."
                style={{
                  width: '100%',
                  padding: '9px 12px 9px 36px',
                  background: 'var(--bg-panel)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 8,
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {availableLangs.map((lang) => {
                const active = langFilter === lang;
                const meta = LANG_META[lang];
                return (
                  <button
                    key={lang}
                    onClick={() => setLangFilter(lang)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 999,
                      border: active
                        ? `1px solid ${meta ? meta.color : '#a78bfa'}`
                        : '1px solid var(--border)',
                      background: active
                        ? (meta ? meta.bg : 'var(--accent-soft)')
                        : 'var(--bg-panel)',
                      color: active ? (meta ? meta.color : '#ddd6fe') : 'var(--text-secondary)',
                      fontSize: 12,
                      fontWeight: 600,
                      textTransform: 'capitalize',
                    }}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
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
            border: '1px dashed rgba(139, 92, 246, 0.35)',
            borderRadius: 14,
          }}>
            <div style={{ color: 'var(--text-primary)', fontSize: 16, fontWeight: 600, marginBottom: 6 }}>
              No rooms yet
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 20 }}>
              Create your first workspace or join with an invite code to collaborate live.
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              style={{
                padding: '9px 18px',
                background: 'var(--grad-primary)',
                border: 'none',
                borderRadius: 8,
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
            No rooms match your filter.
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(295px, 1fr))',
            gap: 16,
          }}>
            {filteredRooms.map(room => {
              const meta = LANG_META[room.language] || {
                color: '#a78bfa',
                bg: 'var(--accent-soft)',
                border: 'rgba(167, 139, 250, 0.35)',
              };
              return (
                <div
                  key={room.id}
                  onClick={() => navigate(`/room/${room.id}`)}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    background: 'var(--bg-panel)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '20px 18px 15px',
                    cursor: 'pointer',
                    transition: 'transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.borderColor = meta.border;
                    e.currentTarget.style.boxShadow = `0 12px 28px rgba(0, 0, 0, 0.4), 0 0 0 1px ${meta.border}`;
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.borderColor = 'var(--border)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  {/* Colored top accent bar */}
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 3,
                    background: `linear-gradient(90deg, ${meta.color}, #8b5cf6)`,
                  }} />

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
                    <div style={{
                      fontSize: 15.5,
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
                      padding: '2px 9px',
                      borderRadius: 999,
                      background: meta.bg,
                      border: `1px solid ${meta.border}`,
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: meta.color,
                      flexShrink: 0,
                    }}>
                      <span style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: meta.color,
                      }} />
                      {room.language}
                    </span>
                  </div>

                  {/* Room code */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 16 }}>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 12,
                      color: 'var(--cyan)',
                      background: 'var(--cyan-soft)',
                      border: '1px solid rgba(34, 211, 238, 0.28)',
                      padding: '3px 9px',
                      borderRadius: 6,
                      letterSpacing: '0.05em',
                    }}>
                      {room.room_code}
                    </span>
                    <button
                      onClick={e => copyRoomCode(e, room.room_code)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 9px',
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        color: 'var(--text-secondary)',
                        fontSize: 11.5,
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = 'var(--cyan)';
                        e.currentTarget.style.color = 'var(--cyan)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = 'var(--border)';
                        e.currentTarget.style.color = 'var(--text-secondary)';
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
                          padding: '3px 7px',
                          borderRadius: 6,
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.color = '#fda4af';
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
              );
            })}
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
