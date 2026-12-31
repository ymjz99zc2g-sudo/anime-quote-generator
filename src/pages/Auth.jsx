import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Lock, Mail, User as UserIcon, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Button } from '../components/ui.jsx';

function AuthShell({ title, sub, children }) {
  return (
    <Page>
      <div className="scroll" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingTop: 40 }}>
        <Link to="/" style={{ position: 'absolute', top: 18, left: 14, color: 'var(--muted)' }}>
          <ArrowLeft size={22} />
        </Link>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <div
            className="grad-text"
            style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, letterSpacing: '0.12em' }}
          >
            LOCKIN
          </div>
          <h2 style={{ fontSize: 22, marginTop: 18 }}>{title}</h2>
          <p className="muted small" style={{ marginTop: 6, marginBottom: 24 }}>
            {sub}
          </p>
          {children}
        </motion.div>
      </div>
    </Page>
  );
}

function Field({ label, icon: Icon, ...props }) {
  return (
    <div className="field">
      <label>{label}</label>
      <div style={{ position: 'relative' }}>
        {Icon && (
          <Icon
            size={16}
            style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--faint)' }}
          />
        )}
        <input
          className="input"
          style={Icon ? { paddingLeft: 40 } : undefined}
          autoComplete="off"
          {...props}
        />
      </div>
    </div>
  );
}

export function Login() {
  const { login, toast } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await login({ email, password });
      toast('Welcome back. Lock in.', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not log in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" sub="Log in and pick up exactly where you left off.">
      <form onSubmit={submit}>
        {error && (
          <div
            className="card"
            style={{ borderColor: 'rgba(255,107,107,0.4)', background: 'rgba(255,107,107,0.08)', display: 'flex', gap: 9, marginBottom: 14, padding: 12 }}
          >
            <AlertCircle size={16} color="var(--red)" style={{ flex: 'none', marginTop: 1 }} />
            <span className="small">{error}</span>
          </div>
        )}
        <Field label="Email" icon={Mail} type="email" placeholder="you@school.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" icon={Lock} type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
      </form>
      <div className="small muted center" style={{ marginTop: 18 }}>
        New to LOCKIN?{' '}
        <Link to="/signup" style={{ color: 'var(--lime)', fontWeight: 700 }}>
          Create an account
        </Link>
      </div>
    </AuthShell>
  );
}

export function Signup() {
  const { signup, toast } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) return setError('Tell us your name.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      await signup({ name, email, password });
      toast('Account created — welcome to LOCKIN', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" sub="Free forever. Your future self will thank you.">
      <form onSubmit={submit}>
        {error && (
          <div
            className="card"
            style={{ borderColor: 'rgba(255,107,107,0.4)', background: 'rgba(255,107,107,0.08)', display: 'flex', gap: 9, marginBottom: 14, padding: 12 }}
          >
            <AlertCircle size={16} color="var(--red)" style={{ flex: 'none', marginTop: 1 }} />
            <span className="small">{error}</span>
          </div>
        )}
        <Field label="Name" icon={UserIcon} placeholder="Ada Lovelace" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Email" icon={Mail} type="email" placeholder="you@school.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" icon={Lock} type="password" placeholder="6+ characters" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Field label="Confirm password" icon={Lock} type="password" placeholder="Repeat it" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <Button disabled={busy}>{busy ? 'Creating…' : 'Create account'}</Button>
      </form>
      <div className="small muted center" style={{ marginTop: 18 }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--lime)', fontWeight: 700 }}>
          Log in
        </Link>
      </div>
    </AuthShell>
  );
}
