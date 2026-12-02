import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { imageUrl, SinkAfter, SinkHero } from '../shared/index.jsx';
import { DetailSections, WhenLine, eventContent } from './content.jsx';
import './styles.css';

/* Photo Story: a real photo revealed through an expanding circle, a slow camera glide,
   then the headline fades up over it, followed by a cross-fading gallery. */
export default function PhotoStory({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const c = eventContent(event.category, d);
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(!intro);
  const t = (s) => (reduce ? 0 : s);

  const vars = {
    '--i-ink': th.primary, '--i-accent': th.accent, '--i-bg': th.background,
    '--i-surface': '#ffffff', '--i-line': `color-mix(in srgb, ${th.primary} 12%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 60%, ${th.background})`,
    '--i-font': "'Jost', system-ui, sans-serif", '--i-display': "'Cormorant Garamond', Georgia, serif",
    '--ps-shade': th.primary,
  };

  const sink = invitation.event.category === 'wedding'; // weddings sink and rise while scrolling
  return (
    <div className="inv gx ps" style={vars}>
      <SinkHero on={sink}>
        <section className="ps-hero">
          <motion.div
            className="ps-photo"
            initial={{ clipPath: 'circle(0% at 50% 55%)' }}
            animate={{ clipPath: open ? 'circle(150% at 50% 55%)' : 'circle(0% at 50% 55%)' }}
            transition={{ duration: t(1.6), ease: [0.65, 0, 0.35, 1] }}
          >
            {d.heroPhoto && (
              <motion.img src={imageUrl(d.heroPhoto)} alt="" initial={{ scale: 1.22 }} animate={{ scale: open ? 1.02 : 1.22 }} transition={{ duration: t(8), ease: [0.2, 0.6, 0.2, 1] }} />
            )}
            <div className="ps-shade" />
          </motion.div>

          {!open && (
            <div className="ps-intro">
              <span className="ps-mono">{c.monogram}</span>
              <p className="ps-kicker">{invitation.guest ? `Dear ${invitation.guest.name}` : c.kicker}</p>
              <button type="button" className="gx-cta" onClick={() => setOpen(true)}>Open the invitation</button>
            </div>
          )}

          {open && (
            <div className="ps-title">
              <motion.p className="ps-kicker" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: t(1.1), duration: 0.8 }}>
                {invitation.guest ? `Dear ${invitation.guest.name} · ${c.kicker}` : c.kicker}
              </motion.p>
              <motion.h1 className={c.script ? 'script' : ''} initial={{ opacity: 0, y: 24, letterSpacing: '0.12em' }} animate={{ opacity: 1, y: 0, letterSpacing: '0em' }} transition={{ delay: t(1.4), duration: 1.2, ease: [0.2, 0.7, 0.2, 1] }}>
                {c.title}
              </motion.h1>
              {c.subtitle && <motion.p className="ps-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: t(2.1), duration: 0.8 }}>{c.subtitle}</motion.p>}
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: t(2.5), duration: 0.8 }}><WhenLine d={d} /></motion.div>
            </div>
          )}
        </section>
      </SinkHero>
      <SinkAfter on={sink}>
        <DetailSections invitation={invitation} onRsvp={onRsvp} preview={preview} gallery={d.gallery || []} burstColors={[th.accent, '#f0708f', '#ffffff']} />
      </SinkAfter>
    </div>
  );
}
