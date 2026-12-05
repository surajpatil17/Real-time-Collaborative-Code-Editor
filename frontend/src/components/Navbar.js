import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const styles = {
  nav: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    padding: '0 20px',
    background: '#171b21',
    borderBottom: '1px solid #282e36',
    flexShrink: 0,
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    color: '#e2e8f0',
    fontSize: '1.05rem',
    fontWeight: 600,
    textDecoration: 'none',
    letterSpacing: '-0.01em',
  },
  brandIcon: {
    width: 26,
    height: 26,
    background: '#2dd4bf',
    borderRadius: 5,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 12,
    fontWeight: 700,
    color: '#0f1116',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
  },
  username: {
    color: '#a0aec0',
    fontSize: '0.88rem',
    fontWeight: 400,
  },
  btn: {
    padding: '5px 13px',
    borderRadius: 4,
    border: '1px solid #343b44',
    background: 'transparent',
    color: '#a0aec0',
    fontSize: '0.84rem',
    fontWeight: 400,
    cursor: 'pointer',
    transition: 'border-color 0.15s, color 0.15s',
  },
  link: {
    color: '#2dd4bf',
    fontSize: '0.88rem',
    textDecoration: 'none',
  },
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>
        <span style={styles.brandIcon}>&lt;/&gt;</span>
        CollabCode
      </Link>
      <div style={styles.right}>
        {user ? (
          <>
            <span style={styles.username}>{user.username}</span>
            <button
              style={styles.btn}
              onClick={handleLogout}
              onMouseEnter={(e) => {
                e.target.style.borderColor = '#2dd4bf';
                e.target.style.color = '#2dd4bf';
              }}
              onMouseLeave={(e) => {
                e.target.style.borderColor = '#343b44';
                e.target.style.color = '#a0aec0';
              }}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={styles.link}>Login</Link>
            <Link to="/register" style={styles.link}>Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}
