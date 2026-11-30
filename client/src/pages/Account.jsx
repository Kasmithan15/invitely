import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { toast } from '../components/ui.jsx';

const ROLE_LABEL = { admin: 'Administrator', customer: 'Customer', guest: 'Guest' };

// Profile page for every role: update name and phone, change password
export default function Account() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone || '' });
  const [profileError, setProfileError] = useState('');
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    try {
      const res = await api.patch('/auth/profile', profile);
      setUser(res.user);
      toast(user.role === 'guest' ? 'Details saved. Your hosts can see them now.' : 'Profile saved');
    } catch (err) {
      setProfileError(err.message);
    }
  };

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
      <div className="page-head">
        <div>
          <h1>{user.role === 'guest' ? 'My details' : 'Profile'}</h1>
          <p>{ROLE_LABEL[user.role]} · logged in as {user.email}</p>
        </div>
      </div>
      <div className="grid2" style={{ alignItems: 'start', maxWidth: 940 }}>
        <form className="card stack" onSubmit={saveProfile}>
          <h2>Your details</h2>
          {user.role === 'guest' && <p className="small muted" style={{ margin: 0 }}>Changes are shared with the hosts of every invitation on your account.</p>}
          <label className="field">Full name<input id="p-name" required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} autoComplete="name" /></label>
          <label className="field">Phone<input id="p-phone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} autoComplete="tel" /></label>
          <label className="field">Email (used to log in)<input value={user.email} disabled /></label>
          {profileError && <p className="error">{profileError}</p>}
          <button className="btn primary" style={{ justifySelf: 'start' }}>Save details</button>
        </form>
        <form className="card stack" onSubmit={submit}>
          <h2>Change password</h2>
          <label className="field">Current password<input id="cur" type="password" required autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} /></label>
          <label className="field">New password (min 8 characters)<input id="new" type="password" required minLength={8} autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></label>
          <label className="field">Repeat new password<input id="rep" type="password" required autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></label>
          {error && <p className="error">{error}</p>}
          <button className="btn" style={{ justifySelf: 'start' }}>Update password</button>
        </form>
      </div>
    </>
  );
}
