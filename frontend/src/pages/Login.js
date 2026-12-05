import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  background: '#13141a',
  border: '1px solid #2a2d3a',
  borderRadius: 6,
  color: '#e4e6ef',
  fontSize: 14,
  outline: 'none',
  marginBottom: 16,
  transition: 'border-color 0.15s',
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
      toast.error(err.response?.data?.detail || 'Wrong email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#13141a',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    }}>
      <div style={{
        background: '#1c1e26',
        border: '1px solid #2a2d3a',
        borderRadius: 12,
        padding: '36px 32px',
        width: '100%',
        maxWidth: 380,
      }}>
        <div style={{ marginBottom: 28, textAlign: 'center' }}>
          <div style={{
            fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
            fontSize: 20,
            fontWeight: 600,
            color: '#e4e6ef',
            letterSpacing: '-0.02em',
          }}>
            <span style={{ color: '#6366f1' }}>{'</>'}</span>{' '}CollabCode
          </div>
          <div style={{ color: '#9497a8', fontSize: 14, marginTop: 8 }}>
            Sign in to your account
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', fontSize: 13, color: '#9497a8', marginBottom: 6, fontWeight: 500 }}>
            Email
          </label>
          <input
            type="email"
            style={inputStyle}
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            onFocus={e => e.target.style.borderColor = '#6366f1'}
            onBlur={e => e.target.style.borderColor = '#2a2d3a'}
          />

          <label style={{ display: 'block', fontSize: 13, color: '#9497a8', marginBottom: 6, fontWeight: 500 }}>
            Password
          </label>
          <input
            type="password"
            style={inputStyle}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            onFocus={e => e.target.style.borderColor = '#6366f1'}
            onBlur={e => e.target.style.borderColor = '#2a2d3a'}
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '10px',
              background: '#6366f1',
              border: 'none',
              borderRadius: 6,
              color: '#fff',
              fontSize: 14,
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.75 : 1,
              marginTop: 4,
              transition: 'opacity 0.15s',
            }}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#5c5f70' }}>
          No account?{' '}
          <Link to="/register" state={{ from: redirectTo }} style={{ color: '#6366f1' }}>
            Create one
          </Link>
        </div>
      </div>
    </div>
  );
}
