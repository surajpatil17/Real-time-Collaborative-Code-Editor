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
      height: 52,
      padding: '0 22px',
      background: 'linear-gradient(180deg, #141726 0%, #11131d 100%)',
      borderBottom: '1px solid var(--border)',
      boxShadow: '0 1px 0 rgba(139, 92, 246, 0.08)',
      flexShrink: 0,
    }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
        <LogoMark size={22} />
        <span style={{
          fontWeight: 700,
          fontSize: 15,
          background: 'linear-gradient(90deg, #f1f3fa 0%, #c4b5fd 60%, #67e8f9 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.02em',
        }}>
          CollabCode
        </span>
        <span style={{
          fontSize: 10.5,
          fontWeight: 600,
          color: '#c4b5fd',
          background: 'rgba(139, 92, 246, 0.16)',
          border: '1px solid rgba(139, 92, 246, 0.35)',
          padding: '2px 7px',
          borderRadius: 999,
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
              gap: 8,
              padding: '3px 11px 3px 4px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
              borderRadius: 999,
            }}>
              <span style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                background: 'var(--grad-primary)',
                color: '#fff',
                fontSize: 11,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {initial}
              </span>
              <span style={{ fontSize: 12.5, color: 'var(--text-primary)', fontWeight: 500 }}>
                {user.username}
              </span>
            </div>
            <button
              onClick={handleLogout}
              style={{
                padding: '6px 12px',
                background: 'transparent',
                border: '1px solid var(--border-strong)',
                borderRadius: 7,
                color: 'var(--text-secondary)',
                fontSize: 12.5,
                fontWeight: 500,
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--red)';
                e.currentTarget.style.color = '#fda4af';
                e.currentTarget.style.background = 'var(--red-soft)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border-strong)';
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
              padding: '6px 14px',
              background: 'var(--grad-primary)',
              borderRadius: 7,
              color: '#fff',
              fontSize: 13,
              fontWeight: 600,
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
