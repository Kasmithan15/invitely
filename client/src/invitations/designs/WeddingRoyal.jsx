import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Color } from 'three';
import { formatDate, formatTime } from '../../api.js';
import { Countdown, GuestInfo, RsvpForm, Schedule, Venue, imageUrl } from '../shared/index.jsx';
import { PetalShower, Scene3D } from '../shared/three.jsx';
import './royal.css';

/* Royal Wedding: a photographic invitation.
   Palace doors swing open in 3D onto a real photo of the couple, the camera glides in,
   3D rose petals fall and the names appear in gold. Then a cross-fading photo gallery. */

function Doors({ initials, guestName, onOpen }) {
  const [opening, setOpening] = useState(false);
  const reduce = useReducedMotion();
  const open = () => {
    if (opening) return;
    setOpening(true);
    setTimeout(onOpen, reduce ? 0 : 1700);
  };
  const swing = { duration: reduce ? 0 : 1.6, ease: [0.55, 0, 0.25, 1] };
  return (
    <motion.div className="ry-doors" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <motion.div className="ry-door left" animate={{ rotateY: opening ? -112 : 0 }} transition={swing}><span className="ry-handle" /></motion.div>
      <motion.div className="ry-door right" animate={{ rotateY: opening ? 112 : 0 }} transition={swing}><span className="ry-handle" /></motion.div>
      <motion.button type="button" className="ry-seal" onClick={open} animate={{ scale: opening ? 0.6 : 1, opacity: opening ? 0 : 1 }} transition={{ duration: 0.4 }} aria-label="Open the invitation">
        <span className="ry-mono">{initials}</span>
      </motion.button>
      <motion.p className="ry-tap" animate={{ opacity: opening ? 0 : 1 }}>
        {guestName ? `Dear ${guestName}, tap to open` : 'Tap to open the doors'}
      </motion.p>
    </motion.div>
  );
}

function Gallery({ photos }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (photos.length < 2 || reduce) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % photos.length), 4500);
    return () => clearInterval(t);
  }, [photos.length, reduce]);
  if (!photos.length) return null;
  return (
    <div className="ry-gallery">
      <AnimatePresence>
        <motion.img
          key={photos[i]}
          src={imageUrl(photos[i])}
          alt=""
          initial={{ opacity: 0, scale: 1.12 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 1.2 }, scale: { duration: 6, ease: 'linear' } }}
        />
      </AnimatePresence>
      {photos.length > 1 && (
        <div className="ry-dots">
          {photos.map((p, n) => <button key={p + n} type="button" className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Photo ${n + 1}`} />)}
        </div>
      )}
    </div>
  );
}

export default function WeddingRoyal({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const reduce = useReducedMotion();
  const [opened, setOpened] = useState(!intro);
  const initials = `${(d.partner1 || '?')[0]}${(d.partner2 || '?')[0]}`;
  const date = d.date ? new Date(`${d.date}T00:00:00`) : null;
  const gallery = (d.gallery || []).filter(Boolean);
  const usesSamples = [d.heroPhoto, ...gallery].some((u) => String(u).startsWith('stock:'));
  const names = `${d.partner1} & ${d.partner2}`;

  const vars = {
    '--i-ink': th.primary,
    '--i-accent': th.accent,
    '--i-on-accent': th.primary,
    '--i-bg': th.background,
    '--i-surface': '#ffffff',
    '--i-line': `color-mix(in srgb, ${th.primary} 14%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 62%, ${th.background})`,
    '--i-font': "'Jost', system-ui, sans-serif",
    '--i-display': "'Cormorant Garamond', Georgia, serif",
    '--ry-wine': th.primary,
    '--ry-gold': th.accent,
  };

  return (
    <div className="inv ry" style={vars}>
      <section className="ry-hero">
        {d.heroPhoto && (
          <motion.img
            className="ry-hero-img"
            src={imageUrl(d.heroPhoto)}
            alt={`${names}`}
            initial={{ scale: 1.25, y: '4%' }}
            animate={opened ? { scale: 1.02, y: '0%' } : { scale: 1.25, y: '4%' }}
            transition={{ duration: reduce ? 0 : 7, ease: [0.2, 0.6, 0.2, 1] }}
          />
        )}
        <div className="ry-shade" />
        {opened && (
          <Scene3D className="ry-3d" camera={{ position: [0, 0, 8], fov: 42 }}>
            <PetalShower colors={[th.petal, `#${new Color(th.petal).offsetHSL(0, 0, -0.12).getHexString()}`, '#fff4ea', th.petal]} count={60} />
          </Scene3D>
        )}
        {opened && (
          <div className="ry-title">
            <motion.p className="ry-host" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 1.4, duration: 0.8 }}>
              {invitation.guest ? `Dear ${invitation.guest.name}, ${(d.hostLine || '').toLowerCase()}` : d.hostLine}
            </motion.p>
            <h1 className="ry-names" aria-label={names}>
              {names.split('').map((ch, n) => (
                <motion.span key={n} aria-hidden="true" initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: reduce ? 0 : 1.8 + n * 0.05, duration: 0.6 }}>
                  {ch === ' ' ? ' ' : ch}
                </motion.span>
              ))}
            </h1>
            <motion.div className="ry-date" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 2.6 + names.length * 0.05, duration: 0.8 }}>
              <span>{date?.toLocaleDateString(undefined, { weekday: 'long' })}</span>
              <b>{date?.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</b>
              <span>{d.time && formatTime(d.time)}{d.venueName && ` · ${d.venueName}`}</span>
            </motion.div>
          </div>
        )}
        <AnimatePresence>{!opened && <Doors key="doors" initials={initials} guestName={invitation.guest?.name} onOpen={() => setOpened(true)} />}</AnimatePresence>
      </section>

      <section className="ry-invite">
        <div className="ry-ornament" aria-hidden="true">✦</div>
        {d.message && <p className="ry-msg">{d.message}</p>}
        {(d.partner1Full || d.partner2Full) && <p className="ry-full">{[d.partner1Full, d.partner2Full].filter(Boolean).join('  &  ')}</p>}
      </section>

      {gallery.length > 0 && (
        <section className="ry-moments">
          <h2>Our moments</h2>
          <Gallery photos={gallery} />
        </section>
      )}

      <section className="ry-grid">
        <div className="ry-panel"><h2>Celebrations</h2><Schedule items={d.schedule} /></div>
        <div className="ry-panel"><h2>Counting down</h2><Countdown details={d} /><GuestInfo details={d} /></div>
        <div className="ry-panel"><h2>Venue</h2><Venue details={d} title={event.title} /></div>
      </section>

      <section className="ry-rsvp">
        <RsvpForm invitation={invitation} onSubmit={onRsvp} preview={preview} burstColors={[th.accent, th.petal, '#fff4ea']} labels={{ title: 'Kindly reply' }} />
      </section>
      <p className="ry-foot">
        {formatDate(d.date)} · {names}
        {usesSamples && <><br />Sample photos from Unsplash</>}
      </p>
    </div>
  );
}
