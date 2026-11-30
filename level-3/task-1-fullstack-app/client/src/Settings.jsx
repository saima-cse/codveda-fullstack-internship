import { useState } from 'react';
import { api } from './api';

export default function Settings({ user, onUser, notify, theme, setTheme }) {
  const [name, setName] = useState(user.name);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [savingName, setSavingName] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  async function saveProfile(e) {
    e.preventDefault();
    setSavingName(true);
    try {
      onUser(await api('/auth/profile', { method: 'PUT', body: { name } }));
      notify('Profile updated');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingName(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setSavingPw(true);
    try {
      await api('/auth/password', { method: 'PUT', body: pw });
      setPw({ currentPassword: '', newPassword: '' });
      notify('Password updated');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div>
      <div className="ph">
        <div>
          <h2>Settings</h2>
          <p>Manage your profile, security and appearance.</p>
        </div>
      </div>

      <div className="set-grid">
        <form className="panel" onSubmit={saveProfile}>
          <div className="panel-head"><div><h3>Profile</h3><p>Your account details</p></div></div>
          <div className="form-stack">
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
            <label>Email<input value={user.email} disabled /></label>
            <label>Role<input value={user.role} disabled /></label>
            <button className="btn" disabled={savingName}>{savingName ? 'Saving...' : 'Save changes'}</button>
          </div>
        </form>

        <form className="panel" onSubmit={savePassword}>
          <div className="panel-head"><div><h3>Security</h3><p>Change your password</p></div></div>
          <div className="form-stack">
            <label>
              Current password
              <input type="password" autoComplete="current-password" value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
            </label>
            <label>
              New password
              <input type="password" autoComplete="new-password" placeholder="At least 6 characters" value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
            </label>
            <button className="btn" disabled={savingPw}>{savingPw ? 'Updating...' : 'Update password'}</button>
          </div>
        </form>

        <div className="panel">
          <div className="panel-head"><div><h3>Appearance</h3><p>Choose how the app looks</p></div></div>
          <div className="form-stack">
            <div className="seg">
              <button type="button" className={theme === 'light' ? 'on' : ''} onClick={() => setTheme('light')}>Light</button>
              <button type="button" className={theme === 'dark' ? 'on' : ''} onClick={() => setTheme('dark')}>Dark</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}