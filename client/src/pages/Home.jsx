import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api, CATEGORY_LABEL } from '../api.js';
import { homeFor, useAuth } from '../auth.jsx';
import { Logo } from '../components/PortalLayout.jsx';
import { useLoad } from '../components/ui.jsx';
import useSink from '../components/useSink.js';

// Rendered previews of each design live in public/previews/<template key>.jpg
export const previewSrc = (key) => `${import.meta.env.BASE_URL}previews/${key}.jpg`;

const CATS = ['wedding', 'engagement', 'birthday', 'anniversary', 'corporate'];
const COVER = { wedding: 'wedding-royal', engagement: 'engagement-ring', birthday: 'birthday-balloons', anniversary: 'anniversary-book', corporate: 'corporate-pass' };
const ORDER = [...Object.values(COVER), 'wedding-carnival', 'wedding-garland'];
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

/* Design panels in the style of the Zinorah department panels:
   tall photo panels that swing in from the side in 3D as they scroll into view,
   tilt towards the pointer (photo and text at different depths) with a soft cream light,
   and widen on hover while the others narrow. Nothing moves with "reduce motion". */
function DesignPanels({ groups }) {
  const wrap = useRef(null);
  useEffect(() => {
    const panels = [...(wrap.current?.querySelectorAll('.dpanel') || [])];
    if (!panels.length) return undefined;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      panels.forEach((p) => p.classList.add('is-visible'));
      return undefined;
    }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    }), { threshold: 0.2 });
    panels.forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, [groups.length]);

  const fine = typeof window !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const move = (e) => {
    if (!fine || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const p = e.currentTarget;
    const r = p.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    p.classList.add('is-tilting');
    p.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
    p.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
    p.style.setProperty('--mx', x.toFixed(3));
    p.style.setProperty('--my', y.toFixed(3));
  };
  const leave = (e) => {
    const p = e.currentTarget;
    p.classList.remove('is-tilting');
    ['--rx', '--ry', '--mx', '--my'].forEach((k) => p.style.removeProperty(k));
  };

  return (
    <div className="dpanels" ref={wrap}>
      {groups.map(({ cat, designs }, i) => (
        <div
          key={cat}
          className="dpanel"
          style={{ '--in-ry': i % 2 ? '-16deg' : '16deg', '--delay': `${i * 0.08}s` }}
          onPointerMove={move}
          onPointerLeave={leave}
        >
          <img className="dpanel-img" src={previewSrc(designs[0].key)} alt="" loading={i < 4 ? 'eager' : 'lazy'} />
          <span className="dpanel-shine" aria-hidden="true" />
          <div className="dpanel-body">
            <span className="dpanel-num">{String(i + 1).padStart(2, '0')} · {designs.length} designs</span>
            <h3>{CATEGORY_LABEL[cat]}</h3>
            <ul className="dpanel-list">
              {designs.map((t) => (
                <li key={t.key}><Link to={`/preview/${t.key}`}>{t.name}<span aria-hidden="true"> →</span></Link></li>
              ))}
            </ul>
            <Link to={`/templates?event=${cat}`} className="dpanel-btn">See all {designs.length} designs</Link>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { data } = useLoad(() => api.get('/public/templates'), []);
  const all = data?.templates || [];
  const byCat = CATS.map((cat) => ({ cat, designs: all.filter((t) => t.category === cat).sort((a, b) => (a.key === COVER[cat] ? -1 : b.key === COVER[cat] ? 1 : 0)) })).filter((g) => g.designs.length);
  const templates = byCat.map((g) => g.designs[0]);
  const fan = [templates[1], templates[3], templates[0], templates[2], templates[4]].filter(Boolean);
  const portal = user ? homeFor(user.role) : '/login';
  const top = useRef(null);
  useSink(top); // the dark top sinks back while the page below rises over it

  return (
    <div className="landing">
      <header className="land-top" ref={top}>
        <nav className="land-nav">
          <Link to="/" className="logo"><Logo /> Invitely</Link>
          <div className="row">
            <Link to="/templates" className="tp-navlink" style={{ color: '#f5efe6', textDecoration: 'none', fontWeight: 500 }}>Templates</Link>
            <Link to={portal} className="btn primary">{user ? 'Open my portal' : 'Log in'}</Link>
          </div>
        </nav>
        <section className="land-hero">
          <div className="land-copy">
            <h1>Animated e-invitations, managed in one place.</h1>
            <p>Weddings, birthdays, engagements, anniversaries and corporate events. Each invitation gets its own link, guests reply in seconds, and hosts see every response live.</p>
            <div className="row">
              <Link to={portal} className="btn primary">{user ? 'Go to portal' : 'Log in to start'}</Link>
              <Link to="/templates" className="btn gold">Browse all templates</Link>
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

      <div className="land-after">
        <section className="land-section" id="designs">
          <div>
            <h2>{all.length || 20} designs for {byCat.length || 5} kinds of events</h2>
            <p className="muted">At least four designs for every event. Customers pick the one they like, and each design can be used by many customers at once.</p>
          </div>
          <DesignPanels groups={byCat} />
          <p className="dpanels-hint">Swipe to see every event type →</p>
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
    </div>
  );
}
