// Stand-alone showcase of the five designs with sample content (no server needed).
// Built with `npm run build:showcase` and published as a shareable preview link.
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { TEMPLATES } from '../../server/src/templates.js';
import InvitationView from './invitations/InvitationView.jsx';
import './showcase.css';

// Event-type tabs, each with its designs. The address ends with #<design key>.
const CATS = [['wedding', 'Wedding'], ['engagement', 'Engagement'], ['birthday', 'Birthday'], ['anniversary', 'Anniversary'], ['corporate', 'Corporate']];
const COVER = { wedding: 'wedding-royal', engagement: 'engagement-ring', birthday: 'birthday-balloons', anniversary: 'anniversary-book', corporate: 'corporate-pass' };
const live = TEMPLATES.filter((t) => t.active !== false);
const byCat = Object.fromEntries(CATS.map(([c]) => [c, live.filter((t) => t.category === c).sort((a, b) => (a.key === COVER[c] ? -1 : b.key === COVER[c] ? 1 : 0))]));
const OLD = { royal: 'wedding-royal', carnival: 'wedding-carnival', wedding: 'wedding-royal', engagement: 'engagement-ring', birthday: 'birthday-balloons', anniversary: 'anniversary-book', corporate: 'corporate-pass' };

const fromHash = () => {
  const h = window.location.hash.slice(1);
  const key = OLD[h] || h;
  return live.some((t) => t.key === key) ? key : 'wedding-royal';
};

function Showcase() {
  const [key, setKey] = useState(fromHash);
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    const on = () => setKey(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const t = live.find((d) => d.key === key);
  const cat = t.category;
  const invitation = {
    event: { title: t.name, slug: `demo-${t.key}`, template_key: t.key, category: t.category, details: t.default_details, theme: t.default_theme, rsvp_deadline: null, rsvpOpen: true },
    guest: null,
    rsvp: null,
  };
  return (
    <div className="sc">
      <header className="sc-bar">
        <b className="sc-name"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#f0708f" /><path d="M6 11h20v13H6z" fill="#fff" /><path d="M6 11l10 8 10-8" fill="none" stroke="#2d1b36" strokeWidth="2.2" strokeLinejoin="round" /></svg>Invitely designs</b>
        <nav className="sc-tabs" aria-label="Invitation designs">
          {CATS.map(([c, label]) => (
            <a key={c} href={`#${COVER[c]}`} className={c === cat ? 'on' : ''} aria-current={c === cat ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <button type="button" className="sc-replay" onClick={() => setReplay((r) => r + 1)}>Replay</button>
        {window.location.hostname.endsWith('github.io') && <a className="sc-admin" href="./app/#/templates">All templates</a>}
        {window.location.hostname.endsWith('github.io') && <a className="sc-admin" href="./app/">Admin panel</a>}
      </header>
      <nav className="sc-designs" aria-label="Designs for this event">
        {byCat[cat].map((d) => (
          <a key={d.key} href={`#${d.key}`} className={d.key === key ? 'on' : ''} aria-current={d.key === key ? 'page' : undefined}>{d.name}</a>
        ))}
        <span className="sc-note">{t.description} Sample details; replies are not saved.</span>
      </nav>
      <main className="sc-stage">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${t.key}-${replay}`}
            className="sc-slide"
            initial={{ opacity: 0, scale: 0.97, y: 24, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none', transform: 'none' } }}
            exit={{ opacity: 0, scale: 1.02, y: -16, filter: 'blur(6px)' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <InvitationView invitation={invitation} preview />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<Showcase />);
