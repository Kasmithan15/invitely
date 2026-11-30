// Stand-alone showcase of the five designs with sample content (no server needed).
// Built with `npm run build:showcase` and published as a shareable preview link.
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { TEMPLATES } from '../../server/src/templates.js';
import InvitationView from './invitations/InvitationView.jsx';
import './showcase.css';

const LABEL = { wedding: 'Wedding', birthday: 'Birthday', engagement: 'Engagement', anniversary: 'Anniversary', corporate: 'Corporate' };
const ORDER = ['wedding', 'birthday', 'engagement', 'anniversary', 'corporate'];
const designs = ORDER.map((c) => TEMPLATES.find((t) => t.category === c));

const fromHash = () => {
  const h = window.location.hash.slice(1);
  return ORDER.includes(h) ? h : 'wedding';
};

function Showcase() {
  const [cat, setCat] = useState(fromHash);
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    const on = () => setCat(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const t = designs.find((d) => d.category === cat);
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
          {designs.map((d) => (
            <a key={d.key} href={`#${d.category}`} className={d.category === cat ? 'on' : ''} aria-current={d.category === cat ? 'page' : undefined}>
              {LABEL[d.category]}
            </a>
          ))}
        </nav>
        <button type="button" className="sc-replay" onClick={() => setReplay((r) => r + 1)}>Replay</button>
        {window.location.hostname.endsWith('github.io') && <a className="sc-admin" href="./app/">Admin panel</a>}
      </header>
      <p className="sc-note">{t.name}: {t.description} Sample details; replies sent from this preview are not saved.</p>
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
