import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const styles = {
  nav: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    padding: '0 20px',
    background: '#161b22',
    borderBottom: '1px solid #30363d',
    flexShrink: 0,
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    color: '#f0f6fc',
    fontSize: '1.15rem',
    fontWeight: 700,
    textDecoration: 'none',
  },
  brandIcon: {
    width: 28,
    height: 28,
    background: 'linear-gradient(135deg, #58a6ff, #3fb950)',
    borderRadius: 6,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 14,
    fontWeight: 800,
    color: '#0d1117',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
  },
  username: {
    color: '#c9d1d9',
    fontSize: '0.9rem',
  },
  btn: {
    padding: '6px 14px',
    borderRadius: 6,
    border: '1px solid #30363d',
    background: 'transparent',
    color: '#c9d1d9',
    fontSize: '0.85rem',
    transition: 'all 0.15s',
  },
  link: {
    color: '#58a6ff',
    fontSize: '0.9rem',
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
                e.target.style.borderColor = '#58a6ff';
                e.target.style.color = '#58a6ff';
              }}
              onMouseLeave={(e) => {
                e.target.style.borderColor = '#30363d';
                e.target.style.color = '#c9d1d9';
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
