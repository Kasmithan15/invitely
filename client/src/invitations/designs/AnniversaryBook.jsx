import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { formatDate, formatTime } from '../../api.js';
import { Countdown, GuestInfo, RsvpForm, Schedule, Venue } from '../shared/index.jsx';
import { GoldHearts, Scene3D } from '../shared/three.jsx';
import './anniversary.css';

function CountUp({ to, run }) {
  const [n, setN] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!run) return undefined;
    if (reduce) { setN(to); return undefined; }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1600);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, run, reduce]);
  return n;
}

export default function AnniversaryBook({ invitation, onRsvp, preview }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const [page, setPage] = useState(0);
  const swipe = useRef(null);
  const years = Number(d.years) || 0;
  const photos = (d.photos || []).filter(Boolean);
  const initials = `${(d.partner1 || '?')[0]}${(d.partner2 || '?')[0]}`;

  const pages = [
    <div className="ann-cover" key="cover">
      <span className="ann-foil" />
      <p className="ann-small">Our story</p>
      <h1>{d.partner1}<i>&amp;</i>{d.partner2}</h1>
      {years > 0 && <p className="ann-small">{years} years</p>}
      <p className="ann-open">Tap to open</p>
    </div>,
    <div className="ann-page ann-years" key="years">
      <b><CountUp to={years} run={page >= 1} /></b>
      <p className="ann-label">years together</p>
      {d.since && <p className="ann-since">since {d.since}</p>}
      {d.message && <p className="ann-msg">{d.message}</p>}
    </div>,
    ...(photos.length
      ? photos.slice(0, 6).map((src, i) => (
        <div className="ann-page ann-photo" key={`p${i}`}>
          <img src={src} alt={`Memory ${i + 1}`} style={{ rotate: `${i % 2 ? 2 : -2}deg` }} />
          <p className="ann-caption">Memory {i + 1} of {Math.min(photos.length, 6)}</p>
        </div>
      ))
      : [
        <div className="ann-page ann-mono" key="mono">
          <span>{initials}</span>
          <p>Every year, a new page.</p>
        </div>,
      ]),
    <div className="ann-page ann-invite" key="invite">
      <p className="ann-label">You are invited</p>
      {invitation.guest && <p className="ann-dear">Dear {invitation.guest.name},</p>}
      <p>Please join us to celebrate</p>
      <h2>{years ? `${years} years` : 'our anniversary'}</h2>
      <p className="ann-when">{formatDate(d.date)}{d.time && <><br />{formatTime(d.time)}</>}</p>
      {d.venueName && <p className="ann-where">{d.venueName}</p>}
    </div>,
  ];
  const last = pages.length - 1;
  const go = (n) => setPage(Math.max(0, Math.min(last, n)));

  const vars = {
    '--i-ink': th.paper,
    '--i-accent': th.accent,
    '--i-on-accent': th.background,
    '--i-bg': th.background,
    '--i-surface': `color-mix(in srgb, ${th.paper} 7%, ${th.background})`,
    '--i-line': `color-mix(in srgb, ${th.paper} 18%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.paper} 65%, ${th.background})`,
    '--i-font': "'Lora', Georgia, serif",
    '--i-display': "'Lora', Georgia, serif",
    '--paper': th.paper,
    '--wine': th.primary,
  };

  return (
    <div className="inv ann" style={vars}>
      <section className="ann-stage">
        <Scene3D>
          <GoldHearts color={th.accent} />
        </Scene3D>
        <div
          className="ann-book"
          data-open={page > 0 ? '' : undefined}
          onPointerDown={(e) => { swipe.current = e.clientX; }}
          onPointerUp={(e) => {
            if (swipe.current == null) return;
            const dx = e.clientX - swipe.current;
            swipe.current = null;
            if (Math.abs(dx) > 40) go(page + (dx < 0 ? 1 : -1));
            else go(page + 1);
          }}
        >
          {pages.map((content, i) => {
            const turned = i < page;
            return (
              <motion.div
                key={i}
                className={`ann-leaf${turned ? ' turned' : ''}`}
                style={{ zIndex: turned ? i : pages.length - i }}
                animate={{ rotateY: turned ? -180 : 0 }}
                transition={{ duration: 0.9, ease: [0.45, 0.05, 0.25, 1] }}
              >
                <div className="ann-face front">{content}</div>
                <div className="ann-face back"><span>{initials}</span><small>{i + 1}</small></div>
              </motion.div>
            );
          })}
        </div>
        <div className="ann-controls">
          <button type="button" className="inv-btn ghost" onClick={() => go(page - 1)} disabled={page === 0}>Back</button>
          <span>{page + 1} / {pages.length}</span>
          <button type="button" className="inv-btn" onClick={() => go(page === last ? 0 : page + 1)}>{page === last ? 'Close book' : page === 0 ? 'Open the book' : 'Turn page'}</button>
        </div>
      </section>

      <section className="ann-grid">
        <div className="ann-panel"><h2>The evening</h2><Schedule items={d.schedule} /></div>
        <div className="ann-panel"><h2>Counting down</h2><Countdown details={d} /><GuestInfo details={d} /></div>
        <div className="ann-panel"><h2>Where</h2><Venue details={d} title={event.title} /></div>
      </section>
      <section className="ann-rsvp">
        <RsvpForm invitation={invitation} onSubmit={onRsvp} preview={preview} burstColors={[th.accent, th.paper, '#e8a0a8']} labels={{ title: 'Will you celebrate with us?' }} />
      </section>
    </div>
  );
}
