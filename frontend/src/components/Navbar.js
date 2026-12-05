import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogoMark } from './Icons';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initial = user?.username ? user.username.charAt(0).toUpperCase() : 'U';

  return (
    <nav style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: 48,
      padding: '0 20px',
      background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border)',
      flexShrink: 0,
    }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
        <LogoMark size={20} />
        <span style={{
          fontWeight: 600,
          fontSize: 14,
          color: 'var(--text-primary)',
          letterSpacing: '-0.02em',
        }}>
          CollabCode
        </span>
        <span style={{
          fontSize: 11,
          color: 'var(--text-muted)',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          padding: '1px 6px',
          borderRadius: 4,
          fontFamily: 'var(--font-mono)',
        }}>
          studio
        </span>
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {user ? (
          <>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '3px 10px 3px 4px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 999,
            }}>
              <span style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: 'var(--accent-soft)',
                color: '#8bb0ff',
                fontSize: 11,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {initial}
              </span>
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 500 }}>
                {user.username}
              </span>
            </div>
            <button
              onClick={handleLogout}
              style={{
                padding: '5px 11px',
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 6,
                color: 'var(--text-secondary)',
                fontSize: 12.5,
                fontWeight: 500,
                transition: 'border-color 0.15s, color 0.15s, background 0.15s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--border-strong)';
                e.currentTarget.style.color = 'var(--text-primary)';
                e.currentTarget.style.background = 'var(--bg-elevated)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.color = 'var(--text-secondary)';
                e.currentTarget.style.background = 'transparent';
              }}
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={{ fontSize: 13, color: 'var(--text-secondary)', textDecoration: 'none' }}>
              Sign in
            </Link>
            <Link to="/register" style={{
              padding: '6px 13px',
              background: 'var(--accent)',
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
