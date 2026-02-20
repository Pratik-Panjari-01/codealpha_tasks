  import React, { useState } from 'react';
  import { useNavigate } from 'react-router-dom';
  import { useAuth } from '../context/AuthContext';
  import toast from 'react-hot-toast';

  export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [form, setForm] = useState({ name: '', email: '', password: '' });
    const [loading, setLoading] = useState(false);
    const { login, register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
      e.preventDefault();
      setLoading(true);
      try {
        if (isLogin) {
          await login(form.email, form.password);
        } else {
          await register(form.name, form.email, form.password);
        }
        navigate('/dashboard');
      } catch (err) {
        toast.error(err.response?.data?.error || 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    return (
      <div style={styles.page}>
        {/* Background effects */}
        <div style={styles.orb1} />
        <div style={styles.orb2} />

        <div style={styles.container} className="animate-fade-in">
          {/* Logo */}
          <div style={styles.logo}>
            <div style={styles.logoIcon}>
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <circle cx="14" cy="14" r="14" fill="#7c6af7" opacity="0.2"/>
                <path d="M8 9h8a3 3 0 010 6H8V9z" fill="#7c6af7"/>
                <path d="M18 11l6-3v12l-6-3V11z" fill="#9d8ff9"/>
              </svg>
            </div>
            <span style={styles.logoText}>NexMeet</span>
          </div>

          <div style={styles.card} className="card">
            <h2 style={styles.title}>{isLogin ? 'Welcome back' : 'Create account'}</h2>
            <p style={styles.subtitle}>{isLogin ? 'Sign in to your workspace' : 'Start meeting in seconds'}</p>

            <form onSubmit={handleSubmit} style={styles.form}>
              {!isLogin && (
                <div style={styles.field}>
                  <label style={styles.label}>Full Name</label>
                  <input
                    type="text"
                    placeholder="Alex Johnson"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required={!isLogin}
                  />
                </div>
              )}
              <div style={styles.field}>
                <label style={styles.label}>Email</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  required
                  minLength={6}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary w-full"
                style={{ padding: '14px', fontSize: '15px', marginTop: '8px' }}
                disabled={loading}
              >
                {loading ? <span className="spinner" style={{ width: 18, height: 18 }} /> : (isLogin ? 'Sign In' : 'Create Account')}
              </button>
            </form>

            <div style={styles.divider}>
              <span style={{ color: 'var(--text-3)', fontSize: 13 }}>or continue as guest</span>
            </div>

            <button
              className="btn btn-ghost w-full"
              style={{ padding: '12px' }}
              onClick={() => {
                const guestUser = { _id: 'guest_' + Date.now(), name: 'Guest User', email: '', avatar: '' };
                localStorage.setItem('user', JSON.stringify(guestUser));
                navigate('/dashboard');
              }}
            >
              Join as Guest
            </button>

            <p style={styles.toggle}>
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button onClick={() => setIsLogin(!isLogin)} style={styles.toggleBtn}>
                {isLogin ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const styles = {
    page: {
      minHeight: '100vh',
      background: 'var(--bg-0)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      position: 'relative',
      overflow: 'hidden'
    },
    orb1: {
      position: 'absolute', top: -200, left: -200,
      width: 600, height: 600,
      background: 'radial-gradient(circle, rgba(124,106,247,0.12) 0%, transparent 70%)',
      borderRadius: '50%', pointerEvents: 'none'
    },
    orb2: {
      position: 'absolute', bottom: -200, right: -100,
      width: 500, height: 500,
      background: 'radial-gradient(circle, rgba(48,212,138,0.06) 0%, transparent 70%)',
      borderRadius: '50%', pointerEvents: 'none'
    },
    container: { width: '100%', maxWidth: 440, position: 'relative', zIndex: 1 },
    logo: {
      display: 'flex', alignItems: 'center', gap: 10,
      justifyContent: 'center', marginBottom: 32
    },
    logoIcon: {
      width: 48, height: 48,
      background: 'var(--bg-2)',
      border: '1px solid var(--border)',
      borderRadius: 14,
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    },
    logoText: {
      fontFamily: 'var(--font-display)',
      fontSize: 26, fontWeight: 700,
      color: 'var(--text-0)',
      letterSpacing: '-0.5px'
    },
    card: { padding: '40px 36px' },
    title: { fontSize: 26, fontWeight: 700, marginBottom: 6 },
    subtitle: { color: 'var(--text-2)', fontSize: 14, marginBottom: 32 },
    form: { display: 'flex', flexDirection: 'column', gap: 16 },
    field: { display: 'flex', flexDirection: 'column', gap: 8 },
    label: { fontSize: 13, fontWeight: 500, color: 'var(--text-2)' },
    divider: {
      display: 'flex', alignItems: 'center', gap: 12,
      margin: '24px 0',
      '&::before,&::after': { content: '""', flex: 1, height: 1, background: 'var(--border)' }
    },
    toggle: { textAlign: 'center', marginTop: 24, fontSize: 14, color: 'var(--text-2)' },
    toggleBtn: { background: 'none', border: 'none', color: 'var(--accent-light)', fontWeight: 600, fontSize: 14, cursor: 'pointer' }
  };