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

const stock = (name) => `${import.meta.env.BASE_URL}stock/${name}.jpg`;

const STORIES = [
  {
    photo: 'royal-venue', kicker: 'Designs that move',
    title: 'Invitations guests remember opening',
    text: 'A painting that swings on a wall and fills the screen, an envelope that unseals itself, lanterns that light up when tapped, a mirror guests wipe clear. Every design has its own opening, and the page sinks and rises as guests scroll.',
    points: ['Animated and 3D openings', 'Works on any phone, no app to install', 'Respects “reduce motion” settings'],
  },
  {
    photo: 'royal-bouquet', kicker: 'Edit without code',
    title: 'Change a word, see it instantly',
    text: 'Hosts type names, dates, venue, schedule and dress code on one side, and a live phone preview on the other jumps to the part they are editing. Colours, photos and even the whole design can be switched without losing anything typed.',
    points: ['Live preview that follows each field', 'Your own photos, or ours to start', 'Preview as a guest before sharing'],
  },
  {
    photo: 'site-party', kicker: 'Replies in real time',
    title: 'Know exactly who is coming',
    text: 'Guests answer attending, maybe or can’t make it, with party size and dietary needs. Hosts see the headcount, charts and every update as it arrives, and can download the full list for the caterer.',
    points: ['Personal links with the guest’s name', 'Live headcount and charts', 'CSV export in one click'],
  },
  {
    photo: 'royal-mehndi', kicker: 'For every family',
    title: 'Made to suit every faith and culture',
    text: 'No religious symbols are built in, so each family adds the words and blessings that matter to them. Every event type has its own fields: ceremonies for weddings, the age for birthdays, the agenda for corporate events.',
    points: ['Weddings, engagements, birthdays, anniversaries, corporate', 'At least four designs for each', 'Your colours, your words'],
  },
];

const ROLES = [
  ['Admin', 'Runs the platform', 'Adds customers, creates invitations from any design, manages the photo library and sees every action in the activity log.'],
  ['Host', 'Owns the invitation', 'Logs in to edit details with a live preview, publish and share, and follow every reply, chart and update.'],
  ['Guest', 'Just opens the link', 'No account or password. Opens the invitation, replies in seconds and can change the answer later from the same link.'],
];

const FAQ = [
  ['Do guests need to create an account?', 'No. Guests only open the link. Only hosts and admins log in, so replying takes a few seconds.'],
  ['Can a host change the invitation after sharing it?', 'Yes. Every saved change shows straight away on the same link, so nobody needs a new one.'],
  ['Can the same design be used by many customers?', 'Yes. Designs are reusable templates. Each customer gets their own copy with their own names, photos and colours.'],
  ['Are the links private?', 'Each invitation has a unique, hard-to-guess link, and personal guest links carry a private code. Drafts can’t be opened until they are published.'],
  ['Which devices does it work on?', 'Any modern phone, tablet or computer browser. The designs are built mobile-first.'],
];

/* Adds "is-in" to elements with .rv as they scroll into view (fade and lift in). */
function useReveal(root) {
  useEffect(() => {
    const els = [...(root.current?.querySelectorAll('.rv') || [])];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('is-in'));
      return undefined;
    }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [root]);
}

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
  const after = useRef(null);
  useReveal(after);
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

      <div className="land-after" ref={after}>
        <section className="land-section" id="designs">
          <div>
            <h2>{all.length || 20} designs for {byCat.length || 5} kinds of events</h2>
            <p className="muted">At least four designs for every event. Customers pick the one they like, and each design can be used by many customers at once.</p>
          </div>
          <DesignPanels groups={byCat} />
          <p className="dpanels-hint">Swipe to see every event type →</p>
        </section>

        <section className="land-stats" aria-label="Invitely in numbers">
          {[[all.length || 29, 'invitation designs'], [byCat.length || 5, 'kinds of events'], ['0', 'apps for guests to install'], ['1', 'link per invitation']].map(([n, l], i) => (
            <p key={l} className="rv" style={{ '--d': `${i * 0.08}s` }}><b>{n}</b><span>{l}</span></p>
          ))}
        </section>

        <section className="land-stories">
          {STORIES.map((st, i) => (
            <article key={st.title} className={`story${i % 2 ? ' flip' : ''}`}>
              <div className="story-photo rv">
                <img src={stock(st.photo)} alt="" loading="lazy" />
              </div>
              <div className="story-copy rv" style={{ '--d': '.12s' }}>
                <span className="story-kicker">{String(i + 1).padStart(2, '0')} · {st.kicker}</span>
                <h2>{st.title}</h2>
                <p>{st.text}</p>
                <ul>{st.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
              </div>
            </article>
          ))}
        </section>

        <section className="land-section land-roles">
          <div className="rv">
            <h2>One platform, three kinds of people</h2>
            <p className="muted">Everyone sees only what they need.</p>
          </div>
          <div className="roles">
            {ROLES.map(([who, sub, text], i) => (
              <div key={who} className="role rv" style={{ '--d': `${i * 0.1}s` }}>
                <span className="role-num">{String(i + 1).padStart(2, '0')}</span>
                <h3>{who}</h3>
                <b>{sub}</b>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="land-section">
          <h2 className="rv">How it works</h2>
          <ol className="timeline">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rv" style={{ '--d': `${i * 0.1}s` }}><b>{title}</b><span className="muted">{text}</span></li>
            ))}
          </ol>
        </section>

        <section className="land-section land-faq">
          <div className="rv">
            <h2>Questions hosts ask</h2>
            <p className="muted">Short answers to the things people ask before they send their first invitation.</p>
          </div>
          <div className="faq rv">
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="land-cta">
          <div className="rv">
            <h2>Ready to send your first invitation?</h2>
            <p>Pick a design, add your details and share one link. Your guests do the rest.</p>
            <div className="row">
              <Link to={portal} className="btn primary">{user ? 'Go to portal' : 'Log in to start'}</Link>
              <Link to="/templates" className="btn gold">Browse all templates</Link>
            </div>
          </div>
        </section>

        <footer className="land-foot">
          <div>
            <Link to="/" className="logo"><Logo /> Invitely</Link>
            <p className="muted">Animated e-invitations for weddings, engagements, birthdays, anniversaries and corporate events.</p>
          </div>
          <nav aria-label="Footer">
            <b>Explore</b>
            <Link to="/templates">All templates</Link>
            <a href="#designs">Designs by event</a>
            <Link to={portal}>{user ? 'My portal' : 'Log in'}</Link>
          </nav>
          <nav aria-label="Events">
            <b>Events</b>
            {CATS.map((c) => <Link key={c} to={`/templates?event=${c}`}>{CATEGORY_LABEL[c]}</Link>)}
          </nav>
          <p className="land-copy-note">Invitely · E-Invitation Management System</p>
        </footer>
      </div>
    </div>
  );
}
