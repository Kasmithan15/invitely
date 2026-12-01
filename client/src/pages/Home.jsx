import { Link } from 'react-router-dom';
import { api, CATEGORY_LABEL } from '../api.js';
import { homeFor, useAuth } from '../auth.jsx';
import { Logo } from '../components/PortalLayout.jsx';
import { useLoad } from '../components/ui.jsx';

// Rendered previews of each design live in public/previews/<template key>.jpg
export const previewSrc = (key) => `${import.meta.env.BASE_URL}previews/${key}.jpg`;

const ORDER = ['wedding-royal', 'wedding-carnival', 'wedding-garland', 'engagement-ring', 'birthday-balloons', 'anniversary-book', 'corporate-pass'];
const FAN = [
  { x: '-96%', r: -12, z: 1 },
  { x: '-50%', r: -6, z: 2 },
  { x: '0%', r: 0, z: 5 },
  { x: '50%', r: 6, z: 2 },
  { x: '96%', r: 12, z: 1 },
];

const STEPS = [
  ['Admin creates it', 'Pick a design, then fill in names, dates, venue, photos and colours. No code changes.'],
  ['Share one link', 'One link for everyone, or a personal link per guest with their name already on it.'],
  ['Guests reply', 'Attending, maybe or can’t make it, with party size and dietary needs. No account needed.'],
  ['Hosts follow along', 'Customers log in to see the live headcount, charts, updates and a CSV export.'],
];

export default function Home() {
  const { user } = useAuth();
  const { data } = useLoad(() => api.get('/public/templates'), []);
  const templates = (data?.templates || []).slice().sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
  const fan = [templates[1], templates[3], templates[0], templates[2], templates[4]].filter(Boolean);
  const portal = user ? homeFor(user.role) : '/login';

  return (
    <div className="landing">
      <header className="land-top">
        <nav className="land-nav">
          <Link to="/" className="logo"><Logo /> Invitely</Link>
          <Link to={portal} className="btn primary">{user ? 'Open my portal' : 'Log in'}</Link>
        </nav>
        <section className="land-hero">
          <div className="land-copy">
            <h1>Animated e-invitations, managed in one place.</h1>
            <p>Weddings, birthdays, engagements, anniversaries and corporate events. Each invitation gets its own link, guests reply in seconds, and hosts see every response live.</p>
            <div className="row">
              <Link to={portal} className="btn primary">{user ? 'Go to portal' : 'Log in to start'}</Link>
              <button type="button" className="btn gold" onClick={() => document.getElementById('designs')?.scrollIntoView({ behavior: 'smooth' })}>See the designs</button>
            </div>
          </div>
          <div className="fan" aria-label="Invitation designs">
            {fan.map((t, i) => {
              const f = FAN[i % FAN.length];
              return (
                <Link key={t.key} to={`/preview/${t.key}`} className="fan-card" style={{ '--x': f.x, '--r': `${f.r}deg`, zIndex: f.z }}>
                  <img src={previewSrc(t.key)} alt={`${t.name} ${CATEGORY_LABEL[t.category].toLowerCase()} invitation`} />
                  <span>{CATEGORY_LABEL[t.category]}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </header>

      <section className="land-section" id="designs">
        <div>
          <h2>{templates.length || 'Six'} designs, ready to reuse</h2>
          <p className="muted">Each design can be used by many customers at once, each with their own names, photos and colours.</p>
        </div>
        <div className="design-grid">
          {templates.map((t) => (
            <article key={t.key} className="dcard">
              <Link to={`/preview/${t.key}`} className="dcard-img" aria-label={`Open the ${t.name} demo`}>
                <img src={previewSrc(t.key)} alt="" loading="lazy" />
              </Link>
              <div className="dcard-body">
                <span className="badge">{CATEGORY_LABEL[t.category]}</span>
                <h3>{t.name}</h3>
                <p className="muted">{t.description}</p>
                <Link to={`/preview/${t.key}`} className="btn sm">Open live demo</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="land-section">
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map(([title, text]) => (
            <li key={title}><b>{title}</b><span className="muted">{text}</span></li>
          ))}
        </ol>
      </section>
      <footer className="footer">Invitely · E-Invitation Management System</footer>
    </div>
  );
}
