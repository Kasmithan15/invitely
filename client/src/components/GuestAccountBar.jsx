import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { homeFor, useAuth } from '../auth.jsx';

// Shown on a guest's personal invitation link: create a guest login, or add this invitation to an existing one.
export default function GuestAccountBar({ slug, token, guest }) {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [form, setForm] = useState({ email: guest.email || '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (hidden || guest.linkedToYou) {
    return user?.role === 'guest' && !hidden ? (
      <div className="gbar"><span>This invitation is in your guest account.</span><Link className="btn sm" to="/guest">My invitations</Link><button className="btn sm ghost" onClick={() => setHidden(true)} aria-label="Hide">✕</button></div>
    ) : null;
  }
  if (user && user.role !== 'guest') return null; // admins and customers previewing a link
  if (guest.hasAccount && !user) {
    return (
      <div className="gbar"><span>You have a guest account for this invitation.</span><Link className="btn sm primary" to="/login">Log in</Link><button className="btn sm ghost" onClick={() => setHidden(true)} aria-label="Hide">✕</button></div>
    );
  }

  const claim = async () => {
    setBusy(true);
    try {
      await api.post('/guest/claim', { token });
      navigate('/guest');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/public/invitations/${encodeURIComponent(slug)}/account`, { guestToken: token, ...form });
      setUser(res.user);
      navigate(homeFor('guest'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (user?.role === 'guest') {
    return (
      <div className="gbar">
        <span>Add this invitation to your guest account?</span>
        <button className="btn sm primary" disabled={busy} onClick={claim}>Add to my account</button>
        {error && <span className="error small">{error}</span>}
      </div>
    );
  }

  return (
    <div className={`gbar${open ? ' open' : ''}`}>
      {!open ? (
        <>
          <span>Want to update your reply or details later?</span>
          <button className="btn sm primary" onClick={() => setOpen(true)}>Create my guest account</button>
          <button className="btn sm ghost" onClick={() => setHidden(true)} aria-label="Hide">✕</button>
        </>
      ) : (
        <form onSubmit={create} className="gbar-form">
          <b>Create your guest login, {guest.name.split(' ')[0]}</b>
          <input id="ga-email" type="email" required placeholder="Your email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input id="ga-password" type="password" required minLength={8} placeholder="Choose a password (8+ characters)" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {error && <span className="error small">{error}</span>}
          <div className="row">
            <button className="btn sm primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
            <button type="button" className="btn sm ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
