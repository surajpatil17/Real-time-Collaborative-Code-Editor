import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const styles = {
  page: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: '#0f1116',
    padding: 20,
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  card: {
    background: '#171b21',
    border: '1px solid #282e36',
    borderRadius: 8,
    padding: 32,
    width: '100%',
    maxWidth: 380,
    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
  },
  logo: {
    textAlign: 'center',
    marginBottom: 24,
  },
  logoText: {
    fontSize: '1.3rem',
    fontWeight: 600,
    color: '#e2e8f0',
    letterSpacing: '-0.01em',
  },
  title: {
    fontSize: '0.95rem',
    color: '#a0aec0',
    textAlign: 'center',
    marginBottom: 24,
    fontWeight: 400,
  },
  label: {
    display: 'block',
    fontSize: '0.82rem',
    color: '#64748b',
    marginBottom: 6,
    fontWeight: 500,
  },
  input: {
    width: '100%',
    padding: '9px 11px',
    background: '#0f1116',
    border: '1px solid #282e36',
    borderRadius: 4,
    color: '#e2e8f0',
    fontSize: '0.92rem',
    outline: 'none',
    marginBottom: 16,
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  btn: {
    width: '100%',
    padding: '9px 0',
    borderRadius: 4,
    border: 'none',
    background: '#22c55e',
    color: '#fff',
    fontSize: '0.92rem',
    fontWeight: 500,
    marginTop: 4,
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  footer: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: '0.86rem',
    color: '#64748b',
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
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <span style={styles.logoText}>CollabCode</span>
        </div>
        <div style={styles.title}>Create your account</div>
        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Username</label>
          <input
            type="text"
            style={styles.input}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Pick a username"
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
          <button type="submit" style={styles.btn} disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <div style={styles.footer}>
          Already have an account? <Link to="/login" state={{ from: redirectTo }} style={{ color: '#2dd4bf' }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
