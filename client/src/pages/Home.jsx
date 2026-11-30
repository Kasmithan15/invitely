import { Link } from 'react-router-dom';
import { api, CATEGORY_LABEL } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Logo } from '../components/PortalLayout.jsx';
import { useLoad } from '../components/ui.jsx';
import { SWATCH } from '../invitations/registry.js';

const POSITIONS = [
  { left: '0%', top: '60px', rotate: -10 },
  { left: '18%', top: '20px', rotate: -4 },
  { left: '36%', top: '0px', rotate: 2 },
  { left: '54%', top: '30px', rotate: 7 },
  { left: '70%', top: '80px', rotate: 12 },
];

export default function Home() {
  const { user } = useAuth();
  const { data } = useLoad(() => api.get('/public/templates'), []);
  const templates = data?.templates || [];
  const portal = user ? (user.role === 'admin' ? '/admin' : '/portal') : '/login';

  return (
    <div className="landing">
      <nav className="land-nav">
        <Link to="/" className="logo" style={{ padding: 0, color: 'inherit' }}><Logo /> Invitely</Link>
        <Link to={portal} className="btn primary">{user ? 'Open my portal' : 'Log in'}</Link>
      </nav>

      <section className="land-hero">
        <div className="stack">
          <h1>Animated e-invitations, managed in one place.</h1>
          <p>Weddings, birthdays, engagements, anniversaries and corporate events. Each invitation gets its own link, guests reply in seconds, and hosts see every response live.</p>
          <div className="row">
            <Link to={portal} className="btn primary">{user ? 'Go to portal' : 'Log in to start'}</Link>
            <button type="button" className="btn" onClick={() => document.getElementById('designs')?.scrollIntoView({ behavior: 'smooth' })}>See the designs</button>
          </div>
        </div>
        <div className="hero-stack">
          {templates.map((t, i) => (
            <Link
              key={t.key}
              to={`/preview/${t.key}`}
              style={{ ...POSITIONS[i % 5], background: SWATCH[t.category], transform: `rotate(${POSITIONS[i % 5].rotate}deg)` }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'rotate(0deg) translateY(-18px) scale(1.04)'; e.currentTarget.style.zIndex = 9; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = `rotate(${POSITIONS[i % 5].rotate}deg)`; e.currentTarget.style.zIndex = ''; }}
            >
              <small>{CATEGORY_LABEL[t.category]}</small>
              <b>{t.name}</b>
            </Link>
          ))}
        </div>
      </section>

      <section className="land-section" id="designs">
        <h2>Five designs, ready to reuse</h2>
        <div className="cards">
          {templates.map((t) => (
            <article key={t.key} className="tcard">
              <div className="swatch" style={{ background: SWATCH[t.category] }}><span>{t.name}</span></div>
              <div className="body">
                <span className="badge">{CATEGORY_LABEL[t.category]}</span>
                <p className="muted" style={{ margin: 0 }}>{t.description}</p>
                <Link to={`/preview/${t.key}`} className="btn sm">Open live demo</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="land-section">
        <h2>How it works</h2>
        <div className="features">
          <div><b>1. Admin creates the invitation</b><span className="muted">Pick a design, fill in names, dates, venue and photos. No code changes.</span></div>
          <div><b>2. Share the unique link</b><span className="muted">One link for everyone, or a personal link per guest with their name on it.</span></div>
          <div><b>3. Guests reply</b><span className="muted">Attending, maybe or can’t make it, with party size and dietary needs.</span></div>
          <div><b>4. Hosts track replies</b><span className="muted">Customers log in to see live headcount, charts and a CSV export.</span></div>
        </div>
      </section>
      <footer className="footer">Invitely · E-Invitation Management System</footer>
    </div>
  );
}
