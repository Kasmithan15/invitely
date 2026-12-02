import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, CATEGORY_LABEL } from '../api.js';
import { homeFor, useAuth } from '../auth.jsx';
import { Logo } from '../components/PortalLayout.jsx';
import { useLoad } from '../components/ui.jsx';
import InvitationView from '../invitations/InvitationView.jsx';
import { previewSrc } from './Home.jsx';
import './templates.css';

/* Template gallery: every design shown on a 3D phone, filterable by event and style,
   with a live, working preview in a phone-sized window. */

const EVENTS = ['wedding', 'engagement', 'birthday', 'anniversary', 'corporate'];
const STYLE_OF = {
  royal: ['luxe', 'photo'], ring: ['luxe', 'interactive'], book: ['luxe', 'interactive'], pass: ['luxe', 'interactive'], card: ['luxe', 'minimal'],
  photo: ['photo'], mist: ['photo', 'interactive'], garland: ['minimal'], botanical: ['minimal'], scratch: ['minimal', 'interactive'],
  carnival: ['festive'], balloons: ['festive', 'interactive'], lights: ['festive'], string: ['festive', 'interactive'],
};
const STYLES = [['luxe', 'Luxe'], ['photo', 'Real photos'], ['festive', 'Festive'], ['minimal', 'Minimal'], ['interactive', 'Interactive']];
const FEATURED = ['wedding-royal', 'engagement-ring', 'birthday-balloons', 'anniversary-book', 'corporate-pass'];
const NEW = ['scratch', 'mist', 'string', 'photo', 'lights', 'botanical', 'card'];
const styleKey = (key) => key.split('-').slice(1).join('-');

function badges(t) {
  const s = styleKey(t.key);
  const out = [];
  if (FEATURED.includes(t.key)) out.push(['featured', 'Featured']);
  if (['scratch', 'mist', 'string'].includes(s)) out.push(['new', 'New']);
  else if (NEW.includes(s) && !FEATURED.includes(t.key)) out.push(['fresh', 'Fresh']);
  if ((STYLE_OF[s] || []).includes('luxe')) out.push(['luxe', 'Luxe']);
  if ((STYLE_OF[s] || []).includes('interactive')) out.push(['play', 'Interactive']);
  return out.slice(0, 2);
}

function Phone({ src, alt, tilt = true, children, className = '' }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const move = (e) => {
    if (!tilt || reduce || !matchMedia('(hover: hover)').matches) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty('--ry', `${(x * 16).toFixed(1)}deg`);
    ref.current.style.setProperty('--rx', `${(-y * 12).toFixed(1)}deg`);
    ref.current.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(0)}%`);
    ref.current.classList.add('tilting');
  };
  const leave = () => {
    ref.current.style.removeProperty('--ry');
    ref.current.style.removeProperty('--rx');
    ref.current.classList.remove('tilting');
  };
  return (
    <div className={`tp-phone ${className}`} ref={ref} onPointerMove={move} onPointerLeave={leave}>
      <div className="tp-phone-body">
        <span className="tp-notch" aria-hidden="true" />
        <div className="tp-screen">{children || <img src={src} alt={alt} loading="lazy" />}</div>
        <span className="tp-glare" aria-hidden="true" />
      </div>
    </div>
  );
}

function PreviewModal({ list, index, onClose, onMove, useHref }) {
  const t = list[index];
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onMove(1);
      if (e.key === 'ArrowLeft') onMove(-1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose, onMove]);
  if (!t) return null;
  const invitation = {
    event: { title: t.name, slug: `preview-${t.key}`, template_key: t.key, category: t.category, details: t.default_details, theme: t.default_theme, rsvpOpen: true },
    guest: null,
    rsvp: null,
  };
  return (
    <motion.div className="tp-modal-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div className="tp-modal" role="dialog" aria-modal="true" aria-label={`${t.name} live preview`} initial={{ opacity: 0, y: 40, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.97 }} transition={{ type: 'spring', stiffness: 160, damping: 22 }}>
        <button type="button" className="tp-arrow left" onClick={() => onMove(-1)} aria-label="Previous design">‹</button>
        <Phone tilt={false} className="live">
          <div className="tp-live" key={`${t.key}-${replay}`}>
            <InvitationView invitation={invitation} preview />
          </div>
        </Phone>
        <div className="tp-modal-info">
          <span className="tp-modal-cat">{CATEGORY_LABEL[t.category]}</span>
          <h2>{t.name}</h2>
          <p>{t.description}</p>
          <div className="tp-badges">{badges(t).map(([k, l]) => <span key={k} className={`tp-badge ${k}`}>{l}</span>)}</div>
          <p className="tp-modal-note">This is the real invitation with sample details. Try it: tap, scratch, wipe or pull, and send a test reply.</p>
          <div className="tp-modal-actions">
            <Link className="tp-btn gold" to={useHref}>Use this design</Link>
            <button type="button" className="tp-btn ghost" onClick={() => setReplay((r) => r + 1)}>Replay opening</button>
            <Link className="tp-btn ghost" to={`/preview/${t.key}`} target="_blank">Full screen</Link>
          </div>
          <p className="tp-modal-count">{index + 1} of {list.length} · use ← → to browse</p>
        </div>
        <button type="button" className="tp-arrow right" onClick={() => onMove(1)} aria-label="Next design">›</button>
        <button type="button" className="tp-close" onClick={onClose} aria-label="Close preview">✕</button>
      </motion.div>
    </motion.div>
  );
}

const STEPS = [
  ['Choose a design', 'Browse every event and style. Open any design live on a phone before you decide.'],
  ['Add your details', 'Names, date, venue, schedule, colours and your own photos. No code, ready in minutes.'],
  ['Share and track', 'Send one link or a personal link per guest. Replies, headcount and updates arrive live.'],
];
const FEATURES = [
  ['RSVP and headcount', 'Guests reply in seconds with party size and dietary needs. You see who is coming at a glance.', 'M4 12l5 5L20 6'],
  ['Live updates', 'Every new reply and every change a guest makes appears in your updates feed straight away.', 'M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M6 18l2.5-2.5m7-7L18 6'],
  ['Your own photos', 'Upload a main photo and a gallery. Every design keeps your names and pictures when you switch.', 'M4 6h16v12H4zM4 15l5-5 4 4 3-3 4 4'],
  ['Share anywhere', 'Copy the link, send it on WhatsApp or email, or give each guest a personal link.', 'M15 8a3 3 0 1 0-2.8-4M9 12l6-3.5M9 12l6 3.5M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm12 6a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
];
const FAQ = [
  ['Can I change the design after choosing?', 'Yes. In your portal open the invitation and use the Design tab. Your names, dates, schedule and photos carry over, and the guest link stays the same.'],
  ['Do guests need an account?', 'No. Guests open the link and reply. A personal link fills in their name and lets them update their reply later.'],
  ['Can I add my own photos?', 'Yes. Every design has picture slots in the Photos tab: a main photo, a gallery, and for some designs a couple or groom and bride picture.'],
  ['How do I see who is coming?', 'Your portal shows the headcount, replies over time, a guest list with personal links, an updates feed and a CSV download.'],
  ['Does it work on phones?', 'Every design is made for phones first, then laptops, and the interactive openings work with a finger or a mouse.'],
];

export default function Templates() {
  const { user } = useAuth();
  const { data } = useLoad(() => api.get('/public/templates'), []);
  const [params, setParams] = useSearchParams();
  const [event, setEvent] = useState(params.get('event') || 'all');
  const [style, setStyle] = useState(params.get('style') || 'all');
  const [open, setOpen] = useState(null);
  const reduce = useReducedMotion();
  const useHref = user ? homeFor(user.role) : '/login';

  const all = useMemo(() => {
    const list = data?.templates || [];
    return list.slice().sort((a, b) => EVENTS.indexOf(a.category) - EVENTS.indexOf(b.category) || (FEATURED.includes(b.key) - FEATURED.includes(a.key)));
  }, [data]);
  const shown = all.filter((t) => (event === 'all' || t.category === event) && (style === 'all' || (STYLE_OF[styleKey(t.key)] || []).includes(style)));
  const choose = (k, v) => {
    if (k === 'event') setEvent(v); else setStyle(v);
    const next = new URLSearchParams(params);
    if (v === 'all') next.delete(k); else next.set(k, v);
    setParams(next, { replace: true });
  };
  const heroPhones = ['wedding-royal', 'birthday-lights', 'anniversary-botanical'];

  return (
    <div className="tp">
      <header className="tp-top">
        <nav className="land-nav">
          <Link to="/" className="logo"><Logo /> Invitely</Link>
          <div className="row">
            <Link to="/templates" className="tp-navlink" aria-current="page">Templates</Link>
            <Link to={user ? homeFor(user.role) : '/login'} className="btn primary">{user ? 'My portal' : 'Log in'}</Link>
          </div>
        </nav>
        <section className="tp-hero">
          <motion.div className="tp-hero-copy" initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}>
            <p className="tp-eyebrow">Choose · Personalise · Share</p>
            <h1>Invitations your guests feel before the day begins.</h1>
            <p className="tp-lead">{all.length || 29} animated designs for weddings, engagements, birthdays, anniversaries and corporate events. Every design includes the invitation, RSVP, photo gallery and your live dashboard.</p>
            <div className="row">
              <a className="tp-btn gold" href="#gallery" onClick={(e) => { e.preventDefault(); document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' }); }}>Browse designs</a>
              <a className="tp-btn line" href="#how" onClick={(e) => { e.preventDefault(); document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' }); }}>How it works</a>
            </div>
            <dl className="tp-stats">
              <div><dt>{all.length || 29}</dt><dd>designs</dd></div>
              <div><dt>5</dt><dd>event types</dd></div>
              <div><dt>Live</dt><dd>RSVP dashboard</dd></div>
            </dl>
          </motion.div>
          <div className="tp-hero-phones" aria-hidden="true">
            {heroPhones.map((k, i) => (
              <motion.div key={k} className={`tp-float f${i}`} initial={reduce ? false : { opacity: 0, y: 80, rotate: [-8, 0, 8][i] * 1.6 }} animate={{ opacity: 1, y: 0, rotate: [-8, 0, 8][i] }} transition={{ delay: 0.2 + i * 0.15, duration: 1.1, ease: [0.2, 0.75, 0.2, 1] }}>
                <Phone src={previewSrc(k)} alt="" />
              </motion.div>
            ))}
          </div>
        </section>
      </header>

      <section className="tp-gallery" id="gallery">
        <div className="tp-filters" role="toolbar" aria-label="Filter designs">
          <div className="tp-pills">
            {[['all', 'All events'], ...EVENTS.map((e) => [e, CATEGORY_LABEL[e]])].map(([v, l]) => (
              <button key={v} type="button" className={event === v ? 'on' : ''} aria-pressed={event === v} onClick={() => choose('event', v)}>
                {l}{v !== 'all' && <small>{all.filter((t) => t.category === v).length}</small>}
              </button>
            ))}
          </div>
          <div className="tp-pills styles">
            {[['all', 'All styles'], ...STYLES].map(([v, l]) => (
              <button key={v} type="button" className={style === v ? 'on' : ''} aria-pressed={style === v} onClick={() => choose('style', v)}>{l}</button>
            ))}
          </div>
          <p className="tp-count" aria-live="polite">Showing {shown.length} design{shown.length === 1 ? '' : 's'}</p>
        </div>

        <LayoutGroup>
          <motion.div className="tp-grid" layout={!reduce}>
            <AnimatePresence mode="popLayout">
              {shown.map((t, i) => (
                <motion.article
                  key={t.key}
                  className="tp-item"
                  layout={!reduce}
                  initial={{ opacity: 0, y: 40, scale: 0.94 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, margin: '-40px' }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.25 } }}
                  transition={{ duration: 0.6, delay: (i % 4) * 0.07, ease: [0.2, 0.7, 0.2, 1] }}
                >
                  <button type="button" className="tp-item-phone" onClick={() => setOpen(t.key)} aria-label={`Live preview of ${t.name} (${CATEGORY_LABEL[t.category]})`}>
                    <Phone src={previewSrc(t.key)} alt="" />
                    <span className="tp-badges">{badges(t).map(([k, l]) => <span key={k} className={`tp-badge ${k}`}>{l}</span>)}</span>
                    <span className="tp-peek">Live preview</span>
                  </button>
                  <div className="tp-item-text">
                    <span className="tp-item-cat">{CATEGORY_LABEL[t.category]}</span>
                    <h3>{t.name}</h3>
                    <p>{t.description}</p>
                    <div className="tp-item-actions">
                      <button type="button" className="tp-link" onClick={() => setOpen(t.key)}>Live preview</button>
                      <Link className="tp-link gold" to={useHref}>Use design →</Link>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>
        {data && !shown.length && <p className="tp-empty">No designs match. <button type="button" className="tp-link gold" onClick={() => { choose('event', 'all'); choose('style', 'all'); }}>Show all designs</button></p>}
      </section>

      <section className="tp-band" id="how">
        <h2>How it works</h2>
        <ol className="tp-steps">
          {STEPS.map(([h, p], i) => (
            <motion.li key={h} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15, duration: 0.7 }}>
              <span className="tp-step-num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{h}</h3>
              <p>{p}</p>
            </motion.li>
          ))}
          <motion.span className="tp-steps-line" aria-hidden="true" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: 'easeInOut' }} />
        </ol>
      </section>

      <section className="tp-section">
        <h2>Everything included with every design</h2>
        <div className="tp-features">
          {FEATURES.map(([h, p, d], i) => (
            <motion.div key={h} className="tp-feature" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.6 }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
              <h3>{h}</h3>
              <p>{p}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="tp-section tp-faq">
        <h2>Good to know</h2>
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{q}<span aria-hidden="true">+</span></summary>
            <div><p>{a}</p></div>
          </details>
        ))}
      </section>

      <section className="tp-cta">
        <h2>Ready to invite?</h2>
        <p>Pick a design, add your story, and share your link today.</p>
        <Link className="tp-btn gold" to={useHref}>{user ? 'Go to my portal' : 'Log in to start'}</Link>
      </section>
      <footer className="footer">Invitely · E-Invitation Management System</footer>

      <AnimatePresence>
        {open && (
          <PreviewModal
            key="modal"
            list={shown.length ? shown : all}
            index={Math.max(0, (shown.length ? shown : all).findIndex((t) => t.key === open))}
            useHref={useHref}
            onClose={() => setOpen(null)}
            onMove={(dir) => {
              const list = shown.length ? shown : all;
              const i = list.findIndex((t) => t.key === open);
              setOpen(list[(i + dir + list.length) % list.length].key);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
