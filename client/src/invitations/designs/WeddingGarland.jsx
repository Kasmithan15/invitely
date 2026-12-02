import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { formatDate, formatTime } from '../../api.js';
import { Color } from 'three';
import { Countdown, Envelope, GuestInfo, RsvpForm, Schedule, SinkAfter, SinkHero, Venue, useTilt } from '../shared/index.jsx';
import { PetalShower, Scene3D } from '../shared/three.jsx';
import './wedding.css';

// Floral garland drawn from code: leaves and five-petal blooms placed along an arch (no religious symbols)
function Garland({ flower, leaf, accent }) {
  const svg = useMemo(() => {
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const leaf2 = `color-mix(in srgb, ${leaf} 70%, #000)`;
    const flower2 = `color-mix(in srgb, ${flower} 75%, #5a0f2a)`;
    const cx = 200, cy = 175, rx = 175, ry = 130;
    const parts = [];
    parts.push(<path key="arc" d={`M${cx - rx} ${cy} A${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`} fill="none" stroke={leaf2} strokeWidth="1.4" opacity=".7" />);
    let k = 0;
    for (let t = 0.04; t <= 0.96; t += 0.022) {
      const th = Math.PI * (1 - t);
      const x = cx + rx * Math.cos(th), y = cy - ry * Math.sin(th);
      const tang = (Math.atan2(-ry * Math.cos(th), -rx * Math.sin(th)) * 180) / Math.PI;
      const side = rnd() > 0.5 ? 1 : -1;
      const a = tang + 180 + side * (35 + rnd() * 25);
      const sc = 0.55 + rnd() * 0.35;
      parts.push(
        <g key={`l${k++}`} transform={`translate(${x} ${y}) rotate(${a}) scale(${sc})`}>
          <path d="M0 0 C6 -7 18 -7 26 0 C18 7 6 7 0 0Z" fill={rnd() > 0.45 ? leaf : leaf2} />
          <path d="M1 0 H24" stroke="#fff" strokeWidth=".7" opacity=".45" />
        </g>,
      );
    }
    [[0.12, 11], [0.27, 9], [0.42, 13], [0.5, 17], [0.58, 13], [0.73, 9], [0.88, 11]].forEach(([t, r], i) => {
      const th = Math.PI * (1 - t);
      const x = cx + rx * Math.cos(th), y = cy - ry * Math.sin(th);
      const c1 = i % 2 ? flower2 : flower, c2 = i % 2 ? flower : flower2;
      parts.push(
        <g key={`f${i}`} transform={`translate(${x} ${y})`} className="wed-bloom" style={{ animationDelay: `${i * 0.12}s` }}>
          {[0, 1, 2, 3, 4].map((p) => (
            <ellipse key={p} cx="0" cy={-r * 0.55} rx={r * 0.42} ry={r * 0.6} transform={`rotate(${p * 72})`} fill={p % 2 ? c1 : c2} />
          ))}
          <circle r={r * 0.6} fill={c1} />
          <circle r={r * 0.35} fill={c2} />
          <circle r={r * 0.14} fill={accent} />
        </g>,
      );
    });
    for (let i = 0; i < 14; i++) {
      const t = 0.08 + rnd() * 0.84, th = Math.PI * (1 - t);
      parts.push(<circle key={`d${i}`} cx={cx + (rx + 8) * Math.cos(th)} cy={cy - (ry + 8) * Math.sin(th)} r={1.2 + rnd() * 1.4} fill={accent} />);
    }
    return parts;
  }, [flower, leaf, accent]);
  return <svg className="wed-garland" viewBox="0 0 400 170" aria-hidden="true">{svg}</svg>;
}

export default function WeddingGarland({ invitation, onRsvp, preview, intro = true }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const [opened, setOpened] = useState(!intro);
  const [tiltRef, tilt] = useTilt(5);
  const initials = `${(d.partner1 || '?')[0]}${(d.partner2 || '?')[0]}`;
  const date = d.date ? new Date(`${d.date}T00:00:00`) : null;

  const vars = {
    '--i-ink': th.primary,
    '--i-accent': th.accent,
    '--i-bg': th.background,
    '--i-surface': `color-mix(in srgb, #fff 78%, ${th.background})`,
    '--i-line': `color-mix(in srgb, ${th.primary} 16%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 68%, ${th.background})`,
    '--i-font': "'Cormorant Garamond', Georgia, serif",
    '--i-display': "'Cormorant Garamond', Georgia, serif",
    '--flower': th.flower,
  };

  return (
    <div className="inv wed" style={vars}>
      {opened && (
        <Scene3D className="wed-3d" camera={{ position: [0, 0, 8], fov: 42 }}>
          <PetalShower colors={[th.flower, `#${new Color(th.flower).offsetHSL(0, 0.05, -0.12).getHexString()}`, '#fbe9ec', th.flower]} />
        </Scene3D>
      )}
      <AnimatePresence>
        {!opened && (
          <Envelope key="env" initials={initials} paper={`color-mix(in srgb, #fff 62%, ${th.background})`} flap={`color-mix(in srgb, ${th.primary} 78%, ${th.flower})`} seal={th.accent} onOpened={() => setOpened(true)} />
        )}
      </AnimatePresence>

      {opened && (
        <div className="wed-page">
          <SinkHero className="wed-hero">
            <div className="wed-stage" ref={tiltRef}>
              <motion.article
                className="wed-card"
                initial={intro ? { y: 120, rotateX: 28, opacity: 0 } : false}
                animate={{ y: 0, rotateX: tilt.rx, rotateY: tilt.ry, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 70, damping: 16 }}
              >
                <span className="wed-sheen" style={{ background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,.45), transparent 55%)` }} />
                <Garland flower={th.flower} leaf={th.leaf} accent={th.accent} />
                {d.photo && <img className="wed-photo" src={d.photo} alt={`${d.partner1} and ${d.partner2}`} />}
                {d.hostLine && <p className="wed-lead">{d.hostLine}</p>}
                <h1 className="wed-names">
                  {d.partner1}
                  <span className="wed-amp">&amp;</span>
                  {d.partner2}
                </h1>
                {(d.partner1Full || d.partner2Full) && <p className="wed-full">{[d.partner1Full, d.partner2Full].filter(Boolean).join(' and ')}</p>}
                {d.message && <p className="wed-msg">{d.message}</p>}
                {date && (
                  <div className="wed-date">
                    <span>{date.toLocaleDateString(undefined, { weekday: 'long' })}</span>
                    <b>{date.getDate()}<small>{date.toLocaleDateString(undefined, { month: 'long' })}</small></b>
                    <span>{date.getFullYear()}{d.time ? ` · ${formatTime(d.time)}` : ''}</span>
                  </div>
                )}
                {d.venueName && <p className="wed-venue"><b>{d.venueName}</b>{d.venueAddress && <span>{d.venueAddress}</span>}</p>}
                {invitation.guest && <p className="wed-guest">Dear {invitation.guest.name}, we would love you to be there.</p>}
              </motion.article>
              <p className="wed-scroll">Scroll for details and to reply</p>
            </div>
          </SinkHero>

          <SinkAfter className="wed-after">
            <div className="wed-details">
              <section className="wed-panel">
                <h2>The day</h2>
                <Schedule items={d.schedule} />
              </section>
              <section className="wed-panel">
                <h2>Counting down</h2>
                <Countdown details={d} />
                <GuestInfo details={d} />
              </section>
              <section className="wed-panel">
                <h2>Where and when</h2>
                <Venue details={d} title={event.title} />
              </section>
            </div>

            <div className="wed-rsvp">
              <RsvpForm invitation={invitation} onSubmit={onRsvp} preview={preview} burstColors={[th.flower, th.accent, th.leaf, '#fff']} />
            </div>
            <p className="wed-foot">{formatDate(d.date)} · With love, {d.partner1} &amp; {d.partner2}</p>
          </SinkAfter>
        </div>
      )}
    </div>
  );
}
