import { motion, useReducedMotion } from 'framer-motion';
import { imageUrl, SinkAfter, SinkHero } from '../shared/index.jsx';
import { DetailSections, WhenLine, eventContent } from './content.jsx';
import useWipe from './useWipe.js';
import './interactive.css';

/* Misty Mirror: the photo sits behind frosted glass with a few water droplets.
   Guests wipe the mist away; once enough is clear the glass melts and the names appear. */
function paintMist(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(250, 244, 246, .93)');
  g.addColorStop(1, 'rgba(236, 226, 232, .95)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  let s = 3;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // condensation speckle
  for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.3})`; ctx.fillRect(r() * w, r() * h, 1.4, 1.4); }
  // water droplets with a highlight and a short trail
  for (let i = 0; i < 26; i++) {
    const x = r() * w;
    const y = r() * h * 0.9;
    const rad = 2 + r() * 5;
    ctx.fillStyle = 'rgba(200, 190, 200, .35)';
    ctx.fillRect(x - rad * 0.25, y, rad * 0.5, rad * (2 + r() * 6));
    ctx.fillStyle = 'rgba(170, 160, 175, .45)';
    ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(x - rad * 0.35, y - rad * 0.35, rad * 0.3, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(80, 50, 70, .6)';
  ctx.font = `italic 400 ${Math.max(20, w * 0.045)}px "Cormorant Garamond", serif`;
  ctx.textAlign = 'center';
  ctx.fillText('Wipe the mirror', w / 2, h / 2);
  ctx.font = `500 ${Math.max(11, w * 0.018)}px Jost, sans-serif`;
  ctx.fillText('drag your finger or mouse across the glass', w / 2, h / 2 + Math.max(26, w * 0.045));
}

export default function MistMirror({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const c = eventContent(event.category, d);
  const reduce = useReducedMotion();
  const { canvas, done, reveal, handlers } = useWipe({ paint: paintMist, brush: 46, threshold: 0.4, startDone: !intro });

  const vars = {
    '--i-ink': th.primary, '--i-accent': th.accent, '--i-bg': th.background,
    '--i-surface': '#ffffff', '--i-line': `color-mix(in srgb, ${th.primary} 12%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 60%, ${th.background})`,
    '--i-font': "'Jost', system-ui, sans-serif", '--i-display': "'Cormorant Garamond', Georgia, serif",
  };

  const sink = invitation.event.category === 'wedding'; // weddings sink and rise while scrolling
  return (
    <div className="inv gx mm" style={vars}>
      <SinkHero on={sink}>
        <section className="mm-hero">
          {d.heroPhoto && <motion.img className="mm-photo" src={imageUrl(d.heroPhoto)} alt="" animate={{ scale: done ? 1.02 : 1.1 }} transition={{ duration: reduce ? 0 : 6, ease: 'easeOut' }} />}
          <div className="mm-shade" />
          <span className="mm-frame" aria-hidden="true" />
          {done && (
            <div className="mm-title">
              <motion.p className="mm-kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.6, duration: 0.8 }}>
                {invitation.guest ? `Dear ${invitation.guest.name} · ${c.kicker}` : c.kicker}
              </motion.p>
              <motion.h1 className={c.script ? 'script' : ''} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.9, duration: 1 }}>{c.title}</motion.h1>
              {c.subtitle && <motion.p className="mm-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 1.4, duration: 0.8 }}>{c.subtitle}</motion.p>}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 1.8, duration: 0.8 }}><WhenLine d={d} /></motion.div>
            </div>
          )}
          <motion.canvas
            ref={canvas}
            className="mm-mist"
            {...handlers}
            animate={{ opacity: done ? 0 : 1 }}
            transition={{ duration: reduce ? 0 : 1.2 }}
            style={{ pointerEvents: done ? 'none' : 'auto' }}
            aria-label="Misty glass. Wipe it to see the invitation."
          />
          {!done && <button type="button" className="mm-skip" onClick={reveal}>Clear the mirror</button>}
        </section>
      </SinkHero>
      <SinkAfter on={sink}>
        <DetailSections invitation={invitation} onRsvp={onRsvp} preview={preview} gallery={d.gallery || d.photos || []} burstColors={[th.accent, '#f0708f', '#ffffff']} />
      </SinkAfter>
    </div>
  );
}
