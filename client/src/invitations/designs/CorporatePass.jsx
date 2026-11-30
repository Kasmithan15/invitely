import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { formatDate, formatTime } from '../../api.js';
import { Countdown, GuestInfo, RsvpForm, Venue, downloadIcs, useTilt } from '../shared/index.jsx';
import { FloatingShapes, Scene3D } from '../shared/three.jsx';
import './corporate.css';

// Decorative QR-style pattern, stable for each invitation link
function Pattern({ seedText, ink }) {
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const out = [];
    for (let y = 0; y < 13; y++) {
      for (let x = 0; x < 13; x++) {
        const corner = (x < 4 && y < 4) || (x > 8 && y < 4) || (x < 4 && y > 8);
        if (corner) continue;
        h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
        if (h % 100 < 48) out.push([x, y]);
      }
    }
    return out;
  }, [seedText]);
  const finder = (x, y) => (
    <g key={`${x}${y}`}>
      <rect x={x} y={y} width="3.4" height="3.4" fill="none" stroke={ink} strokeWidth=".7" />
      <rect x={x + 1} y={y + 1} width="1.4" height="1.4" fill={ink} />
    </g>
  );
  return (
    <svg viewBox="-0.5 -0.5 14 14" className="cp-qr" aria-hidden="true">
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width=".9" height=".9" rx=".15" fill={ink} />)}
      {finder(0, 0)}{finder(9.6, 0)}{finder(0, 9.6)}
    </svg>
  );
}

const initialsOf = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export default function CorporatePass({ invitation, onRsvp, preview }) {
  const { event } = invitation;
  const d = event.details;
  const th = event.theme;
  const [tiltRef, tilt] = useTilt(14);
  const speakers = (d.speakers || []).filter((s) => s.name);
  const agenda = (d.schedule || []).filter((s) => s.title);
  const palette = [th.accent, th.highlight, th.primary, '#ff7a59'];

  const vars = {
    '--i-ink': th.primary,
    '--i-accent': th.accent,
    '--i-bg': th.background,
    '--i-surface': '#ffffff',
    '--i-line': `color-mix(in srgb, ${th.primary} 12%, transparent)`,
    '--i-muted': `color-mix(in srgb, ${th.primary} 60%, #fff)`,
    '--i-font': "'Inter', system-ui, sans-serif",
    '--i-display': "'Space Grotesk', 'Inter', sans-serif",
    '--hl': th.highlight,
  };

  const scrollToRsvp = (e) => {
    e.preventDefault();
    e.currentTarget.closest('.inv').querySelector('#cp-rsvp')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="inv cp" style={vars}>
      <header className="cp-hero">
        <Scene3D camera={{ position: [0, 0, 9], fov: 40 }}>
          <FloatingShapes accent={th.accent} highlight={th.highlight} />
        </Scene3D>
        <motion.div className="cp-copy" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }}>
          <p className="cp-company">
            {d.logo ? <img src={d.logo} alt="" /> : <span>{initialsOf(d.companyName)}</span>}
            {d.companyName} invites you
          </p>
          <h1>{d.eventName}</h1>
          {d.tagline && <p className="cp-tagline">{d.tagline}</p>}
          <dl className="cp-facts">
            <div><dt>Date</dt><dd>{formatDate(d.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
            {d.time && <div><dt>Time</dt><dd>{formatTime(d.time)}{d.endTime && ` – ${formatTime(d.endTime)}`}</dd></div>}
            {d.venueName && <div><dt>Venue</dt><dd>{d.venueName}</dd></div>}
          </dl>
          <div className="cp-cta">
            <a href="#cp-rsvp" className="inv-btn" onClick={scrollToRsvp}>Reserve my seat</a>
            <button type="button" className="inv-btn ghost" onClick={() => downloadIcs(d.eventName || event.title, d)}>Add to calendar</button>
          </div>
        </motion.div>

        <div className="cp-badge-zone" ref={tiltRef}>
          <div className="cp-lanyard" aria-hidden="true" />
          <motion.div
            className="cp-badge"
            initial={{ y: -200, rotateZ: -12 }}
            animate={{ y: 0, rotateZ: 0, rotateX: tilt.rx, rotateY: tilt.ry }}
            transition={{ type: 'spring', stiffness: 60, damping: 9 }}
          >
            <span className="cp-holo" style={{ backgroundPosition: `${tilt.gx}% ${tilt.gy}%` }} />
            <span className="cp-clip" />
            <div className="cp-badge-top">
              {d.logo ? <img src={d.logo} alt="" /> : <span className="cp-mark">{initialsOf(d.companyName)}</span>}
              <small>{d.companyName}</small>
            </div>
            <p className="cp-badge-event">{d.eventName}</p>
            <div className="cp-badge-name">
              <small>{invitation.guest ? 'Guest' : 'Pass'}</small>
              <b>{invitation.guest?.name || 'Invited guest'}</b>
            </div>
            <div className="cp-badge-foot">
              <span>{formatDate(d.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              <Pattern seedText={event.slug || 'preview'} ink={th.primary} />
            </div>
          </motion.div>
          <p className="cp-hint">Move your pointer over the pass</p>
        </div>
      </header>

      <section className="cp-band">
        <div className="cp-agenda">
          <h2>Agenda</h2>
          <ol>
            {agenda.map((a, i) => (
              <motion.li key={i} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                <time>{formatTime(a.time)}</time>
                <div><b>{a.title}</b>{a.place && <span>{a.place}</span>}</div>
              </motion.li>
            ))}
          </ol>
        </div>
        <div className="cp-side">
          {speakers.length > 0 && (
            <div className="cp-card">
              <h2>Speakers</h2>
              <ul className="cp-speakers">
                {speakers.map((s, i) => (
                  <li key={i}>
                    <span style={{ background: palette[i % palette.length] }}>{initialsOf(s.name)}</span>
                    <div><b>{s.name}</b><small>{s.role}</small></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="cp-card">
            <h2>Starts in</h2>
            <Countdown details={d} />
          </div>
        </div>
      </section>

      <section className="cp-band cp-band-2">
        <div className="cp-card"><h2>Getting there</h2><Venue details={d} title={d.eventName || event.title} /></div>
        <div className="cp-card"><h2>Before you come</h2><GuestInfo details={d} /></div>
      </section>

      <section className="cp-rsvp" id="cp-rsvp">
        <RsvpForm invitation={invitation} onSubmit={onRsvp} preview={preview} burstColors={palette} labels={{ title: 'Register your attendance', attending: 'I’ll attend', maybe: 'Tentative', declined: 'Can’t attend', dietary: 'Dietary or access needs' }} />
      </section>
    </div>
  );
}
