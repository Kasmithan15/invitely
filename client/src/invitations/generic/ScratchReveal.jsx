import { motion, useReducedMotion } from 'framer-motion';
import { Burst, SinkAfter, SinkHero } from '../shared/index.jsx';
import { DetailSections, eventContent } from './content.jsx';
import useWipe from './useWipe.js';
import './interactive.css';

/* Scratch Reveal: names on an ivory card; the date hides under a gold-foil circle
   that guests scratch away with a finger or the mouse. Confetti when it is revealed. */
function paintFoil(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#a77b2f');
  g.addColorStop(0.3, '#e9cd88');
  g.addColorStop(0.5, '#fff1c8');
  g.addColorStop(0.7, '#d4a857');
  g.addColorStop(1, '#8f6624');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // fine brushed-metal lines and sparkle
  ctx.globalAlpha = 0.12;
  for (let y = 0; y < h; y += 3) { ctx.fillStyle = y % 6 ? '#fff' : '#5a3d10'; ctx.fillRect(0, y, w, 1); }
  ctx.globalAlpha = 0.9;
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) { ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(r() * w, r() * h, r() * 1.6, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(70, 40, 10, .75)';
  ctx.font = `600 ${Math.max(12, w * 0.075)}px Jost, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('SCRATCH HERE', w / 2, h / 2 + 5);
}

export default function ScratchReveal({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const c = eventContent(event.category, d);
  const reduce = useReducedMotion();
  const { canvas, done, reveal, handlers } = useWipe({ paint: paintFoil, brush: 30, threshold: 0.42, round: true, startDone: !intro });
  const date = d.date ? new Date(`${d.date}T00:00:00`) : null;

  const vars = {
    '--i-ink': th.primary, '--i-accent': th.accent, '--i-bg': th.background,
    '--i-surface': '#ffffff', '--i-line': `color-mix(in srgb, ${th.primary} 12%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 60%, ${th.background})`,
    '--i-font': "'Jost', system-ui, sans-serif", '--i-display': "'Cormorant Garamond', Georgia, serif",
    '--sr-rose': th.rose,
  };

  const sink = invitation.event.category === 'wedding'; // weddings sink and rise while scrolling
  return (
    <div className="inv gx sr" style={vars}>
      <SinkHero on={sink}>
        <section className="sr-hero">
          <p className="sr-kicker">{invitation.guest ? `Dear ${invitation.guest.name} · ${c.kicker}` : c.kicker}</p>
          <h1 className={c.script ? 'script' : ''}>{c.title}</h1>
          {c.subtitle && <p className="sr-sub">{c.subtitle}</p>}
          <div className="sr-coin-wrap">
            <div className="sr-coin">
              {date && (
                <div className="sr-date">
                  <span>{date.toLocaleDateString(undefined, { month: 'long' })}</span>
                  <b>{date.getDate()}</b>
                  <span>{date.getFullYear()}</span>
                </div>
              )}
              <motion.canvas
                ref={canvas}
                className="sr-foil"
                {...handlers}
                animate={{ opacity: done ? 0 : 1, scale: done ? 1.15 : 1 }}
                transition={{ duration: reduce ? 0 : 0.7 }}
                style={{ pointerEvents: done ? 'none' : 'auto' }}
                aria-label="Gold foil. Scratch it to reveal the date."
              />
            </div>
            {done && !reduce && <Burst colors={[th.accent, th.rose, '#fff1c8', th.primary]} count={46} origin={{ x: '50%', y: '50%' }} />}
          </div>
          {done ? (
            <motion.p className="sr-when" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              {d.time && `${d.time.replace(/^0/, '')} · `}{d.venueName}{d.venueAddress && `, ${d.venueAddress}`}
            </motion.p>
          ) : (
            <button type="button" className="sr-skip" onClick={reveal}>Scratch the gold to reveal the date, or tap here</button>
          )}
        </section>
      </SinkHero>
      <SinkAfter on={sink}>
        <DetailSections invitation={invitation} onRsvp={onRsvp} preview={preview} gallery={d.gallery || d.photos || []} burstColors={[th.accent, th.rose, th.primary]} />
      </SinkAfter>
    </div>
  );
}
