import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { IS_DEMO } from '../api.js';
import { homeFor, useAuth } from '../auth.jsx';
import { Logo } from '../components/PortalLayout.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await login(email, password);
      const home = homeFor(u.role);
      const from = location.state?.from;
      navigate(from && from.startsWith(home) ? from : home, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const fill = (e, p) => { setEmail(e); setPassword(p); };

  return (
    <div className="auth-page">
      <section className="auth-art">
        <Link to="/" className="logo" style={{ padding: 0 }}><Logo /> Invitely</Link>
        <div>
          <h1>Invitations people remember.</h1>
          <p>Design once, reuse for every customer, share a unique link and watch the replies arrive.</p>
        </div>
        <svg className="env" viewBox="0 0 300 200" aria-hidden="true">
          <rect x="10" y="40" width="280" height="150" rx="10" fill="#f0708f" />
          <rect x="34" y="10" width="232" height="140" rx="6" fill="#fff" transform="rotate(-4 150 80)" />
          <text x="150" y="80" textAnchor="middle" fontFamily="Great Vibes" fontSize="34" fill="#2d1b36" transform="rotate(-4 150 80)">You’re invited</text>
          <path d="M10 70 L150 140 L290 70 V190 H10Z" fill="#e65a7d" />
        </svg>
      </section>
      <section className="auth-form">
        <form onSubmit={submit}>
          <div>
            <h2>Log in</h2>
            <p className="muted">Admins, customers and guests all log in here with their email.</p>
          </div>
          <label className="field">Email<input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="field">Password<input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
          {(import.meta.env.DEV || IS_DEMO) && (
            <div className="demo-creds">
              {IS_DEMO ? 'Demo accounts (tap to fill in):' : 'Demo accounts (local development only):'}<br />
              Admin: <button type="button" onClick={() => fill('admin@example.com', 'Admin@12345')}>admin@example.com / Admin@12345</button><br />
              Customer: <button type="button" onClick={() => fill('demo@example.com', 'Demo@12345')}>demo@example.com / Demo@12345</button><br />
              Guest: <button type="button" onClick={() => fill('priya@example.com', 'Guest@12345')}>priya@example.com / Guest@12345</button>
            </div>
          )}
          <p className="small muted" style={{ margin: 0 }}>New guest? Open the personal invitation link you were sent and choose “Create my guest account”.</p>
        </form>
      </section>
    </div>
  );
}
