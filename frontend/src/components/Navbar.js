import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: 54,
      padding: '0 24px',
      background: '#1c1e26',
      borderBottom: '1px solid #2a2d3a',
      flexShrink: 0,
    }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
        <span style={{
          fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
          fontWeight: 600,
          fontSize: 15,
          color: '#6366f1',
          letterSpacing: '-0.03em',
        }}>{'</>'}</span>
        <span style={{
          fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
          fontWeight: 600,
          fontSize: 14,
          color: '#e4e6ef',
          letterSpacing: '-0.02em',
        }}>CollabCode</span>
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {user ? (
          <>
            <span style={{ fontSize: 13, color: '#9497a8' }}>{user.username}</span>
            <button
              onClick={handleLogout}
              style={{
                padding: '5px 13px',
                background: 'transparent',
                border: '1px solid #2a2d3a',
                borderRadius: 6,
                color: '#9497a8',
                fontSize: 13,
                cursor: 'pointer',
                transition: 'border-color 0.15s, color 0.15s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = '#6366f1';
                e.currentTarget.style.color = '#6366f1';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = '#2a2d3a';
                e.currentTarget.style.color = '#9497a8';
              }}
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={{ fontSize: 13, color: '#9497a8', textDecoration: 'none' }}>
              Sign in
            </Link>
            <Link to="/register" style={{
              padding: '5px 13px',
              background: '#6366f1',
              borderRadius: 6,
              color: '#fff',
              fontSize: 13,
              fontWeight: 500,
              textDecoration: 'none',
            }}>
              Get started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
