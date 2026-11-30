import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { toast } from '../components/ui.jsx';

export default function Account() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.newPassword !== form.confirm) return setError('The new passwords do not match');
    try {
      await api.post('/auth/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      toast('Password changed');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="page-head"><div><h1>Account</h1><p>{user.name} · {user.email}</p></div></div>
      <form className="card stack" style={{ maxWidth: 460 }} onSubmit={submit}>
        <h2>Change password</h2>
        <label className="field">Current password<input id="cur" type="password" required autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} /></label>
        <label className="field">New password (min 8 characters)<input id="new" type="password" required minLength={8} autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></label>
        <label className="field">Repeat new password<input id="rep" type="password" required autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" style={{ justifySelf: 'start' }}>Update password</button>
      </form>
    </>
  );
}
