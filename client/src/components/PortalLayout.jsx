import { Suspense } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#b8935a" />
      <path d="M6 11h20v13H6z" fill="#fff" />
      <path d="M6 11l10 8 10-8" fill="none" stroke="#2b231f" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

export default function PortalLayout({ nav }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="shell">
      <aside className="sidebar">
        <NavLink to="/" className="logo"><Logo /> Invitely</NavLink>
        <nav>
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>
          ))}
        </nav>
        <div className="who">
          <span className="small">Signed in as</span>
          <b>{user.name}</b>
          <button className="btn sm" onClick={async () => { await logout(); navigate('/login'); }}>Log out</button>
        </div>
      </aside>
      <main className="main">
        <Suspense fallback={<div className="page-loading">Loading…</div>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
