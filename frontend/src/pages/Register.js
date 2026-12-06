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
    background: 'rgba(17, 19, 29, 0.92)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(139, 92, 246, 0.28)',
    borderRadius: 16,
    padding: '32px 32px 26px',
    width: '100%',
    maxWidth: 415,
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6), 0 0 40px rgba(6, 182, 212, 0.1)',
  },
  brandRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  brandName: {
    fontSize: 16,
    fontWeight: 700,
    background: 'linear-gradient(90deg, #f1f3fa 0%, #c4b5fd 65%, #67e8f9 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    letterSpacing: '-0.02em',
  },
  heading: {
    fontSize: 21,
    fontWeight: 700,
    color: 'var(--text-primary)',
    letterSpacing: '-0.02em',
    marginBottom: 4,
  },
  subheading: {
    fontSize: 13.5,
    color: 'var(--text-secondary)',
    marginBottom: 20,
  },
  label: {
    display: 'block',
    fontSize: 12.5,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    marginBottom: 5,
  },
  input: {
    width: '100%',
    padding: '9px 13px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border-strong)',
    borderRadius: 8,
    color: 'var(--text-primary)',
    fontSize: 14,
    outline: 'none',
    marginBottom: 14,
  },
  btn: {
    width: '100%',
    padding: '11px 0',
    borderRadius: 8,
    border: 'none',
    background: 'var(--grad-primary)',
    color: '#fff',
    fontSize: 14,
    fontWeight: 600,
    marginTop: 4,
    boxShadow: '0 8px 24px rgba(124, 58, 237, 0.35)',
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
          <LogoMark size={22} />
          <span style={styles.brandName}>CollabCode</span>
        </div>
        <h1 style={styles.heading}>Create your account</h1>
        <p style={styles.subheading}>Code, run, and review together in real time.</p>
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
            onMouseEnter={(e) => { if (!loading) e.currentTarget.style.filter = 'brightness(1.1)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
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
