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
    padding: '34px 32px 28px',
    width: '100%',
    maxWidth: 405,
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6), 0 0 40px rgba(99, 102, 241, 0.12)',
  },
  brandRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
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
    fontSize: 22,
    fontWeight: 700,
    color: 'var(--text-primary)',
    letterSpacing: '-0.02em',
    marginBottom: 5,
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
    padding: '10px 13px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border-strong)',
    borderRadius: 8,
    color: 'var(--text-primary)',
    fontSize: 14,
    outline: 'none',
    marginBottom: 16,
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
    marginTop: 22,
    paddingTop: 16,
    borderTop: '1px solid var(--border)',
    fontSize: 13,
    color: 'var(--text-secondary)',
  },
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const redirectTo = location.state?.from || searchParams.get('redirect') || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.detail || 'Login failed. Please try again.';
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
        <h1 style={styles.heading}>Welcome back</h1>
        <p style={styles.subheading}>Sign in to jump straight into your coding rooms.</p>
        <form onSubmit={handleSubmit}>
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
            placeholder="Enter your password"
            required
          />
          <button
            type="submit"
            style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
            disabled={loading}
            onMouseEnter={(e) => { if (!loading) e.currentTarget.style.filter = 'brightness(1.1)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <div style={styles.footer}>
          New to CollabCode? <Link to="/register" state={{ from: redirectTo }}>Create an account</Link>
        </div>
      </div>
    </div>
  );
}
