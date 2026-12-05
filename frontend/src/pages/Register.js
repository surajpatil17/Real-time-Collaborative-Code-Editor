import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogoMark } from '../components/Icons';
import toast from 'react-hot-toast';

const styles = {
  page: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: 20,
  },
  card: {
    background: 'var(--bg-panel)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: '32px 30px 28px',
    width: '100%',
    maxWidth: 400,
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
  },
  brandRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 9,
    marginBottom: 22,
  },
  brandName: {
    fontSize: 15,
    fontWeight: 600,
    color: 'var(--text-primary)',
    letterSpacing: '-0.02em',
  },
  heading: {
    fontSize: 20,
    fontWeight: 600,
    color: 'var(--text-primary)',
    letterSpacing: '-0.02em',
    marginBottom: 4,
  },
  subheading: {
    fontSize: 13.5,
    color: 'var(--text-secondary)',
    marginBottom: 22,
  },
  label: {
    display: 'block',
    fontSize: 12.5,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '9px 12px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border)',
    borderRadius: 7,
    color: 'var(--text-primary)',
    fontSize: 14,
    outline: 'none',
    marginBottom: 15,
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  btn: {
    width: '100%',
    padding: '10px 0',
    borderRadius: 7,
    border: 'none',
    background: 'var(--accent)',
    color: '#fff',
    fontSize: 14,
    fontWeight: 600,
    marginTop: 4,
    transition: 'background 0.15s',
  },
  footer: {
    textAlign: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTop: '1px solid var(--border)',
    fontSize: 13,
    color: 'var(--text-secondary)',
  },
};

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const redirectTo = location.state?.from || searchParams.get('redirect') || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await register(username, email, password);
      toast.success('Account created!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.detail || 'Registration failed. Please try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="studio-backdrop" style={styles.page}>
      <div style={styles.card}>
        <div style={styles.brandRow}>
          <LogoMark size={20} />
          <span style={styles.brandName}>CollabCode</span>
        </div>
        <h1 style={styles.heading}>Create your account</h1>
        <p style={styles.subheading}>Start collaborating in real time with your team.</p>
        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Username</label>
          <input
            type="text"
            style={styles.input}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Pick a handle"
            required
          />
          <label style={styles.label}>Email address</label>
          <input
            type="email"
            style={styles.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
          <label style={styles.label}>Password</label>
          <input
            type="password"
            style={styles.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
          />
          <label style={styles.label}>Confirm Password</label>
          <input
            type="password"
            style={styles.input}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            required
          />
          <button
            type="submit"
            style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
            disabled={loading}
            onMouseEnter={(e) => { if (!loading) e.currentTarget.style.background = 'var(--accent-hover)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--accent)'; }}
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <div style={styles.footer}>
          Already have an account? <Link to="/login" state={{ from: redirectTo }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
