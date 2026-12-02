import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { imageUrl, SinkAfter, SinkHero } from '../shared/index.jsx';
import { DetailSections, WhenLine, eventContent } from './content.jsx';
import './styles.css';

/* Gold Foil Card: a folded ivory card with a foil monogram. Tapping opens the cover in 3D
   (like a real greeting card) and the gold lettering shimmers. */
export default function FoldCard({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const c = eventContent(event.category, d);
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(!intro);
  const photo = d.photo || d.logo || d.heroPhoto;

  const vars = {
    '--i-ink': th.primary, '--i-accent': th.accent, '--i-bg': th.background,
    '--i-surface': th.paper, '--i-line': `color-mix(in srgb, ${th.primary} 12%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 62%, ${th.paper})`,
    '--i-font': "'Jost', system-ui, sans-serif", '--i-display': "'Cormorant Garamond', Georgia, serif",
    '--fc-paper': th.paper, '--fc-rose': th.rose,
  };

  const sink = invitation.event.category === 'wedding'; // weddings sink and rise while scrolling
  return (
    <div className="inv gx fc" style={vars}>
      <SinkHero on={sink}>
        <section className="fc-stage">
          <div className={`fc-card${open ? ' open' : ''}`}>
            {/* inside right page */}
            <div className="fc-page">
              {photo && <img className="fc-photo" src={imageUrl(photo)} alt="" />}
              <p className="fc-kicker">{invitation.guest ? `Dear ${invitation.guest.name}` : c.kicker}</p>
              <h1 className={`fc-foil${c.script ? ' script' : ''}`}>{c.title}</h1>
              {c.subtitle && <p className="fc-sub">{c.subtitle}</p>}
              <span className="fc-rule" aria-hidden="true" />
              <WhenLine d={d} />
              {d.venueAddress && <p className="fc-addr">{d.venueAddress}</p>}
            </div>
            {/* cover, hinged on the left */}
            <motion.div
              className="fc-cover"
              initial={false}
              animate={{ rotateY: open ? -168 : 0 }}
              transition={{ duration: reduce ? 0 : 1.5, ease: [0.55, 0, 0.25, 1] }}
            >
              <div className="fc-face front">
                <span className="fc-border" aria-hidden="true" />
                <span className="fc-mono fc-foil">{c.monogram}</span>
                <p className="fc-cover-text">{c.kicker}</p>
              </div>
              <div className="fc-face back">
                <span className="fc-border" aria-hidden="true" />
                <p className="fc-inside-note">{d.message || c.subtitle}</p>
              </div>
            </motion.div>
          </div>
          {!open && <button type="button" className="gx-cta fc-open" onClick={() => setOpen(true)}>Open the card</button>}
        </section>
      </SinkHero>
      <SinkAfter on={sink}>
        <DetailSections invitation={invitation} onRsvp={onRsvp} preview={preview} gallery={d.gallery || d.photos || []} burstColors={[th.accent, th.rose, th.primary]} />
      </SinkAfter>
    </div>
  );
}
