import { motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { DetailSections, WhenLine, eventContent } from './content.jsx';
import './styles.css';
import { SinkAfter, SinkHero } from '../shared/index.jsx';

/* Botanical Wreath: a round wreath of leaves and blooms grows around the names when the guest taps. */
function Wreath({ leaf, flower, accent, grown, reduce }) {
  const parts = useMemo(() => {
    let s = 21;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const leaves = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const rad = 170 + (r() - 0.5) * 18;
      leaves.push({ x: 200 + Math.cos(a) * rad, y: 200 + Math.sin(a) * rad, rot: (a * 180) / Math.PI + 90 + (r() > 0.5 ? 40 : -40), s: 0.7 + r() * 0.5, dark: r() > 0.5, i });
    }
    const blooms = [0.05, 0.13, 0.21, 0.42, 0.5, 0.58, 0.79, 0.87, 0.95].map((f, i) => {
      const a = f * Math.PI * 2 - Math.PI / 2;
      return { x: 200 + Math.cos(a) * 172, y: 200 + Math.sin(a) * 172, r: i % 3 === 1 ? 17 : 12, i };
    });
    return { leaves, blooms };
  }, []);
  const show = (i, n) => ({ initial: { scale: 0, opacity: 0 }, animate: grown ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }, transition: { delay: reduce ? 0 : 0.2 + (i / n) * 1.6, duration: reduce ? 0 : 0.5, type: 'spring', stiffness: 160, damping: 14 } });
  return (
    <svg className="bw-wreath" viewBox="0 0 400 400" aria-hidden="true">
      <motion.circle cx="200" cy="200" r="170" fill="none" stroke={`color-mix(in srgb, ${leaf} 60%, #000)`} strokeWidth="1.5" initial={{ pathLength: 0 }} animate={{ pathLength: grown ? 1 : 0 }} transition={{ duration: reduce ? 0 : 1.8, ease: 'easeInOut' }} />
      {parts.leaves.map((l) => (
        <motion.g key={`l${l.i}`} style={{ originX: `${l.x}px`, originY: `${l.y}px` }} {...show(l.i, 64)}>
          <path transform={`translate(${l.x} ${l.y}) rotate(${l.rot}) scale(${l.s})`} d="M0 0 C6 -8 18 -8 26 0 C18 8 6 8 0 0Z" fill={l.dark ? `color-mix(in srgb, ${leaf} 70%, #12301f)` : leaf} />
        </motion.g>
      ))}
      {parts.blooms.map((b) => (
        <motion.g key={`b${b.i}`} style={{ originX: `${b.x}px`, originY: `${b.y}px` }} {...show(b.i + 40, 64)}>
          <g transform={`translate(${b.x} ${b.y})`}>
            {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="0" cy={-b.r * 0.55} rx={b.r * 0.42} ry={b.r * 0.62} transform={`rotate(${a})`} fill={flower} />)}
            <circle r={b.r * 0.45} fill={`color-mix(in srgb, ${flower} 70%, #7a1f3a)`} />
            <circle r={b.r * 0.18} fill={accent} />
          </g>
        </motion.g>
      ))}
    </svg>
  );
}

export default function Botanical({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const c = eventContent(event.category, d);
  const reduce = useReducedMotion();
  const [grown, setGrown] = useState(!intro);
  const t = (s) => (reduce ? 0 : s);

  const vars = {
    '--i-ink': th.primary, '--i-accent': th.accent, '--i-bg': th.background,
    '--i-surface': '#ffffff', '--i-line': `color-mix(in srgb, ${th.primary} 12%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 60%, ${th.background})`,
    '--i-font': "'Jost', system-ui, sans-serif", '--i-display': "'Cormorant Garamond', Georgia, serif",
    '--bw-leaf': th.leaf, '--bw-flower': th.flower,
  };

  const sink = invitation.event.category === 'wedding'; // weddings sink and rise while scrolling
  return (
    <div className="inv gx bw" style={vars}>
      <SinkHero on={sink}>
        <section className="bw-hero">
          <div className="bw-ring">
            <Wreath leaf={th.leaf} flower={th.flower} accent={th.accent} grown={grown} reduce={reduce} />
            <div className="bw-center">
              {!grown ? (
                <button type="button" className="bw-bud" onClick={() => setGrown(true)}>
                  <span className="bw-bud-mono">{c.monogram}</span>
                  <span className="bw-bud-tap">Tap to bloom</span>
                </button>
              ) : (
                <>
                  <motion.p className="bw-kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: t(1), duration: 0.8 }}>
                    {invitation.guest ? `Dear ${invitation.guest.name}` : c.kicker}
                  </motion.p>
                  <motion.h1 className={c.script ? 'script' : ''} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: t(1.3), duration: 1 }}>{c.title}</motion.h1>
                  {c.subtitle && <motion.p className="bw-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: t(1.9), duration: 0.8 }}>{c.subtitle}</motion.p>}
                </>
              )}
            </div>
          </div>
          <motion.div className="bw-when" initial={{ opacity: 0, y: 10 }} animate={{ opacity: grown ? 1 : 0, y: grown ? 0 : 10 }} transition={{ delay: t(2.3), duration: 0.8 }}>
            <WhenLine d={d} />
          </motion.div>
        </section>
      </SinkHero>
      <SinkAfter on={sink}>
        <DetailSections invitation={invitation} onRsvp={onRsvp} preview={preview} gallery={d.gallery || d.photos || []} burstColors={[th.flower, th.leaf, th.accent]} />
      </SinkAfter>
    </div>
  );
}
