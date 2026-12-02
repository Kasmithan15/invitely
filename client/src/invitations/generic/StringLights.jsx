import { motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { DetailSections, WhenLine, eventContent } from './content.jsx';
import './interactive.css';
import { SinkAfter, SinkHero } from '../shared/index.jsx';

/* String Lights: a dark courtyard with three draped strings of bulbs.
   Guests pull the cord (drag it down, or tap) and the bulbs switch on one after another. */
function strings() {
  const out = [];
  const rows = [[60, 70], [150, 120], [240, 80]];
  rows.forEach(([y, sag], row) => {
    const pts = [];
    const n = 15;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push({ x: t * 1000, y: y + Math.sin(t * Math.PI) * sag, i: row * 20 + i });
    }
    out.push({ d: `M${pts.map((p) => `${p.x} ${p.y}`).join(' L')}`, pts });
  });
  return out;
}

export default function StringLights({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const c = eventContent(event.category, d);
  const reduce = useReducedMotion();
  const [lit, setLit] = useState(!intro);
  const lines = useMemo(strings, []);
  const t = (s) => (reduce ? 0 : s);

  const vars = {
    '--i-ink': th.ink, '--i-accent': th.accent, '--i-bg': th.background, '--i-on-accent': th.background,
    '--i-surface': `color-mix(in srgb, #fff 6%, ${th.background})`, '--i-line': 'rgba(255, 255, 255, .12)',
    '--i-muted': `color-mix(in srgb, ${th.ink} 62%, ${th.background})`,
    '--i-font': "'Jost', system-ui, sans-serif", '--i-display': "'Cormorant Garamond', Georgia, serif",
    '--sl-bulb': th.bulb,
  };

  const sink = invitation.event.category === 'wedding'; // weddings sink and rise while scrolling
  return (
    <div className="inv gx sl" style={vars}>
      <SinkHero on={sink}>
        <section className={`sl-hero${lit ? ' lit' : ''}`}>
          <div className="sl-wash" />
          <svg className="sl-lights" viewBox="0 0 1000 380" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
            <defs>
              <radialGradient id="sl-glow"><stop offset="0" stopColor={th.bulb} stopOpacity=".9" /><stop offset="1" stopColor={th.bulb} stopOpacity="0" /></radialGradient>
            </defs>
            {lines.map((l, n) => (
              <g key={n}>
                <path d={l.d} fill="none" stroke="#3b2a33" strokeWidth="2" />
                {l.pts.slice(1, -1).map((p) => (
                  <g key={p.i} transform={`translate(${p.x} ${p.y + 4})`}>
                    <motion.circle r="26" fill="url(#sl-glow)" initial={{ opacity: 0 }} animate={{ opacity: lit ? [0, 1, 0.75, 1] : 0 }} transition={{ delay: t(0.08 * (p.i % 20) + n * 0.25), duration: t(0.6) }} />
                    <rect x="-3" y="-6" width="6" height="6" rx="1" fill="#5a4a3a" />
                    <motion.ellipse cy="5" rx="5.5" ry="7.5" initial={{ fill: '#4a3a40' }} animate={{ fill: lit ? th.bulb : '#4a3a40' }} transition={{ delay: t(0.08 * (p.i % 20) + n * 0.25), duration: t(0.3) }} />
                  </g>
                ))}
              </g>
            ))}
          </svg>

          {/* the pull cord */}
          <motion.button
            type="button"
            className="sl-cord"
            drag={lit ? false : 'y'}
            dragConstraints={{ top: 0, bottom: 70 }}
            dragElastic={0.2}
            dragSnapToOrigin
            onDrag={(_, info) => { if (info.offset.y > 22) setLit(true); }}
            onDragEnd={(_, info) => { if (info.offset.y > 12) setLit(true); }}
            onTap={() => setLit(true)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLit(true); } }}
            animate={lit ? { y: [0, 40, 0], rotate: 0 } : { rotate: [-3, 3, -3] }}
            transition={lit ? { duration: t(0.6) } : { duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            aria-label="Pull the cord to switch on the lights"
          >
            <span className="sl-cord-line" />
            <span className="sl-tassel" />
          </motion.button>

          <div className="sl-title">
            {!lit ? (
              <div className="sl-intro">
                <p className="sl-kicker">{invitation.guest ? `Dear ${invitation.guest.name}` : c.kicker}</p>
                <p className="sl-hint">Pull the cord to switch on the lights</p>
              </div>
            ) : (
              <>
                <motion.p className="sl-kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: t(1.4), duration: 0.8 }}>
                  {invitation.guest ? `Dear ${invitation.guest.name} · ${c.kicker}` : c.kicker}
                </motion.p>
                <motion.h1 className={c.script ? 'script' : ''} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: t(1.7), duration: 1 }}>{c.title}</motion.h1>
                {c.subtitle && <motion.p className="sl-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: t(2.2), duration: 0.8 }}>{c.subtitle}</motion.p>}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: t(2.6), duration: 0.8 }}><WhenLine d={d} /></motion.div>
              </>
            )}
          </div>
        </section>
      </SinkHero>
      <SinkAfter on={sink}>
        <DetailSections invitation={invitation} onRsvp={onRsvp} preview={preview} gallery={d.gallery || d.photos || []} burstColors={[th.bulb, th.accent, '#ffffff']} />
      </SinkAfter>
    </div>
  );
}
