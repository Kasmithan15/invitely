import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { FloatingLanterns, Scene3D } from '../shared/three.jsx';
import { DetailSections, WhenLine, eventContent } from './content.jsx';
import './styles.css';
import { SinkAfter, SinkHero } from '../shared/index.jsx';

/* Night of Lights: a deep plum night sky with glowing 3D paper lanterns drifting upwards.
   Tapping lights the lanterns and the headline glows in. */
export default function NightLights({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const c = eventContent(event.category, d);
  const reduce = useReducedMotion();
  const [lit, setLit] = useState(!intro);
  const t = (s) => (reduce ? 0 : s);

  const vars = {
    '--i-ink': th.ink, '--i-accent': th.accent, '--i-bg': th.background,
    '--i-surface': `color-mix(in srgb, #fff 6%, ${th.background})`, '--i-line': 'rgba(255, 255, 255, .12)',
    '--i-muted': `color-mix(in srgb, ${th.ink} 62%, ${th.background})`, '--i-on-accent': th.background,
    '--i-font': "'Jost', system-ui, sans-serif", '--i-display': "'Cormorant Garamond', Georgia, serif",
    '--nl-glow': th.glow,
  };

  const sink = invitation.event.category === 'wedding'; // weddings sink and rise while scrolling
  return (
    <div className="inv gx nl" style={vars}>
      <SinkHero on={sink}>
        <section className="nl-hero">
          <div className="nl-stars" aria-hidden="true" />
          <Scene3D className="nl-3d" camera={{ position: [0, 0, 9], fov: 45 }}>
            <FloatingLanterns lit={lit} glow={th.glow} />
          </Scene3D>
          <div className="nl-title">
            {!lit ? (
              <div className="nl-intro">
                <p className="nl-kicker">{invitation.guest ? `Dear ${invitation.guest.name}` : c.kicker}</p>
                <button type="button" className="gx-cta" onClick={() => setLit(true)}>Light the lanterns</button>
              </div>
            ) : (
              <>
                <motion.p className="nl-kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: t(0.8), duration: 1 }}>
                  {invitation.guest ? `Dear ${invitation.guest.name} · ${c.kicker}` : c.kicker}
                </motion.p>
                <motion.h1 className={c.script ? 'script' : ''} initial={{ opacity: 0, filter: 'blur(12px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ delay: t(1.2), duration: 1.6 }}>
                  {c.title}
                </motion.h1>
                {c.subtitle && <motion.p className="nl-sub" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: t(2.2), duration: 0.9 }}>{c.subtitle}</motion.p>}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: t(2.8), duration: 0.9 }}><WhenLine d={d} /></motion.div>
              </>
            )}
          </div>
        </section>
      </SinkHero>
      <SinkAfter on={sink}>
        <DetailSections invitation={invitation} onRsvp={onRsvp} preview={preview} gallery={d.gallery || d.photos || []} burstColors={[th.accent, th.glow, '#ffffff']} />
      </SinkAfter>
    </div>
  );
}
