import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { formatDate, formatTime } from '../../api.js';
import { Countdown, GuestInfo, RsvpForm, Schedule, Venue, imageUrl, useSink } from '../shared/index.jsx';
import './royal.css';

/* Royal Wedding: the couple's picture hangs as framed art on a spot-lit palace wall.
   Tapping turns the frame to face the guest and the camera moves into the painting
   until it fills the screen; then the names appear in gold. Then a cross-fading photo gallery. */

function WallArt({ src, alt, plaque, guestName, opened, onOpen }) {
  const reduce = useReducedMotion();
  const [ratio, setRatio] = useState(9 / 16);
  const [zooming, setZooming] = useState(false);
  const open = () => {
    if (zooming || opened) return;
    setZooming(true);
    setTimeout(onOpen, reduce ? 0 : 2300);
  };
  const live = zooming || opened;
  const t = (s) => (reduce ? 0 : s);
  return (
    <>
      {/* blurred copy fills the sides once the painting is full screen */}
      <motion.img className="ry-backdrop" src={src} alt="" aria-hidden="true" initial={false} animate={{ opacity: live ? 1 : 0 }} transition={{ duration: t(1.6), delay: t(live ? 0.9 : 0) }} />
      <motion.div className="ry-wall" initial={false} animate={{ opacity: live ? 0 : 1 }} transition={{ duration: t(1.2), delay: t(live ? 1 : 0) }} aria-hidden="true">
        <span className="ry-spot" />
      </motion.div>
      <div className={`ry-art-stage${live ? '' : ' hanging'}`}>
        <motion.button
          type="button"
          className="ry-art"
          style={{ '--ar': ratio }}
          onClick={open}
          disabled={live}
          aria-label={live ? alt : 'Open the invitation'}
          initial={false}
          animate={live
            ? { scale: 1, rotateY: 0, rotateX: 0, y: '0%' }
            : { scale: 0.5, rotateY: -16, rotateX: 4, y: '-7%' }}
          transition={{ duration: t(2.2), ease: [0.65, 0, 0.25, 1] }}
        >
          <motion.span className="ry-frame" initial={false} animate={{ padding: live ? 0 : 16, borderRadius: live ? 0 : 4 }} transition={{ duration: t(1.4), delay: t(live ? 0.8 : 0) }}>
            <img src={src} alt={alt} onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setRatio(w / h); }} />
            <motion.span className="ry-glass" aria-hidden="true" initial={false} animate={{ opacity: live ? 0 : 1 }} transition={{ duration: t(0.8) }} />
          </motion.span>
        </motion.button>
      </div>
      <motion.div className="ry-plaque" initial={false} animate={{ opacity: live ? 0 : 1, y: live ? 20 : 0 }} transition={{ duration: t(0.6) }}>
        <b>{plaque}</b>
        <span>{guestName ? `Dear ${guestName}, tap the painting` : 'Tap the painting to step inside'}</span>
      </motion.div>
    </>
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
  const heroRef = useRef(null);
  useSink(heroRef);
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
    '--ry-wall': th.wall || '#efd3cc',
  };

  return (
    <div className="inv ry" style={vars}>
      <section className="ry-hero" ref={heroRef}>
        {d.heroPhoto && (
          <WallArt
            src={imageUrl(d.heroPhoto)}
            alt={names}
            plaque={`${names}${date ? ` · ${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}`}
            guestName={invitation.guest?.name}
            opened={opened}
            onOpen={() => setOpened(true)}
          />
        )}
        {opened && <div className="ry-shade" />}
        {opened && (
          <div className="ry-title">
            <motion.p className="ry-host" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.3, duration: 0.8 }}>
              {invitation.guest ? `Dear ${invitation.guest.name}, ${(d.hostLine || '').toLowerCase()}` : d.hostLine}
            </motion.p>
            <h1 className="ry-names" aria-label={names}>
              {names.split('').map((ch, n) => (
                <motion.span key={n} aria-hidden="true" initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: reduce ? 0 : 0.6 + n * 0.05, duration: 0.6 }}>
                  {ch === ' ' ? ' ' : ch}
                </motion.span>
              ))}
            </h1>
            <motion.div className="ry-date" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 1.2 + names.length * 0.05, duration: 0.8 }}>
              <span>{date?.toLocaleDateString(undefined, { weekday: 'long' })}</span>
              <b>{date?.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</b>
              <span>{d.time && formatTime(d.time)}{d.venueName && ` · ${d.venueName}`}</span>
            </motion.div>
          </div>
        )}
      </section>

      <div className="ry-after">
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
    </div>
  );
}
