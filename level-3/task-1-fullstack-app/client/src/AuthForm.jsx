import { useState } from 'react';
import { api } from './api';
import NetworkBg from './NetworkBg';
import './landing.css';

export default function AuthForm({ onLogin, initialMode = 'login', onBack }) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'signup') {
        await api('/auth/signup', { method: 'POST', body: form });
      }
      const data = await api('/auth/login', {
        method: 'POST',
        body: { email: form.email, password: form.password },
      });
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function toggle(e) {
    e.preventDefault();
    setMode(mode === 'login' ? 'signup' : 'login');
    setError('');
  }

  return (
    <div className="au">
      <NetworkBg />
      <button className="au-back" onClick={onBack}>← Back to home</button>

      <div className="au-side">
        <h1>Your stock, <br />under control.</h1>
        <p>Secure, role-based inventory management with a live dashboard and a full activity history.</p>
        <div className="au-chips">
          <span className="chip c1"><i />SKU-1042 · In stock</span>
          <span className="chip c2"><i />Low stock: 3 items</span>
          <span className="chip c3"><i />JWT secured</span>
          <span className="chip c4"><i />Admin added "Laptop Pro 15"</span>
        </div>
      </div>

      <form className="au-card" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        <p className="au-sub">
          {mode === 'login' ? 'Log in to continue' : 'It only takes a minute'}
        </p>

        {mode === 'signup' && (
          <label>
            Name
            <input name="name" value={form.name} onChange={change} autoComplete="name" required />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={change} autoComplete="email" required />
        </label>
        <label>
          Password
          <div className="au-pass">
            <input
              name="password"
              type={show ? 'text' : 'password'}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={change}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
            <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
          </div>
        </label>

        {error && <p className="au-err">{error}</p>}
        <button className="au-submit" disabled={busy}>
          {busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>
        <p className="au-switch">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <a href="#" onClick={toggle}>{mode === 'login' ? 'Sign up' : 'Log in'}</a>
        </p>
      </form>
    </div>
  );
}