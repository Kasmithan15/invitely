import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDate, formatTime } from '../../api.js';
import './shared.css';

/* Building blocks every design uses. Colours come from CSS variables set by each design:
   --i-ink, --i-muted, --i-accent, --i-surface, --i-line, --i-font, --i-display */

// Sample photos ship with the app as "stock:<name>"; everything else is a normal URL
export function imageUrl(u) {
  return typeof u === 'string' && u.startsWith('stock:') ? `${import.meta.env.BASE_URL}stock/${u.slice(6)}.jpg` : u;
}

export function eventDate(details) {
  if (!details?.date) return null;
  const d = new Date(`${details.date}T${details.time || '00:00'}:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function useCountdown(target) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!target) return null;
  const s = Math.max(0, Math.floor((target.getTime() - now) / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), mins: Math.floor((s % 3600) / 60), secs: s % 60, done: s === 0 };
}

export function Countdown({ details, className = '' }) {
  const c = useCountdown(eventDate(details));
  if (!c) return null;
  if (c.done) return <p className={`inv-count-done ${className}`}>The celebration has begun</p>;
  return (
    <div className={`inv-count ${className}`} aria-label="Time until the event">
      {[['days', c.days], ['hours', c.hours], ['mins', c.mins], ['secs', c.secs]].map(([k, v]) => (
        <div key={k}>
          <b>{String(v).padStart(k === 'days' ? 1 : 2, '0')}</b>
          <span>{k}</span>
        </div>
      ))}
    </div>
  );
}

export function Schedule({ items = [], className = '' }) {
  const list = items.filter((i) => i.title);
  if (!list.length) return null;
  return (
    <ol className={`inv-schedule ${className}`}>
      {list.map((i, n) => (
        <motion.li key={n} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: n * 0.08 }}>
          <time>{formatTime(i.time)}</time>
          <div>
            <b>{i.title}</b>
            {i.place && <span>{i.place}</span>}
          </div>
        </motion.li>
      ))}
    </ol>
  );
}

function icsDate(date, time) {
  return `${date.replace(/-/g, '')}T${(time || '00:00').replace(':', '')}00`;
}

export function downloadIcs(title, details) {
  if (!details?.date) return;
  const start = icsDate(details.date, details.time);
  let end;
  if (details.endTime) end = icsDate(details.date, details.endTime);
  else {
    const d = eventDate(details);
    d.setHours(d.getHours() + 3);
    const pad = (n) => String(n).padStart(2, '0');
    end = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  }
  const esc = (s = '') => String(s).replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitely//EN', 'BEGIN:VEVENT',
    `UID:${Date.now()}@invitely`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${start}`, `DTEND:${end}`, `SUMMARY:${esc(title)}`,
    `LOCATION:${esc([details.venueName, details.venueAddress].filter(Boolean).join(', '))}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'invitation.ics' });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Venue({ details, title, className = '' }) {
  const safeMap = /^https?:\/\//i.test(details.mapUrl || '') ? details.mapUrl : '';
  const mapHref = safeMap || (details.venueAddress || details.venueName
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([details.venueName, details.venueAddress].filter(Boolean).join(', '))}`
    : '');
  return (
    <div className={`inv-venue ${className}`}>
      <p className="inv-when">
        <b>{formatDate(details.date)}</b>
        {details.time && <span>{formatTime(details.time)}{details.endTime ? ` – ${formatTime(details.endTime)}` : ''}</span>}
      </p>
      {details.venueName && <p className="inv-place"><b>{details.venueName}</b>{details.venueAddress && <span>{details.venueAddress}</span>}</p>}
      <div className="inv-actions">
        {mapHref && <a className="inv-btn ghost" href={mapHref} target="_blank" rel="noreferrer">Directions</a>}
        {details.date && <button type="button" className="inv-btn ghost" onClick={() => downloadIcs(title, details)}>Add to calendar</button>}
      </div>
    </div>
  );
}

export function GuestInfo({ details, className = '' }) {
  const rows = [
    ['Dress code', details.dressCode],
    ['Good to know', details.notes],
    ['Questions', [details.contactName, details.contactPhone].filter(Boolean).join(' · ')],
  ].filter(([, v]) => v);
  if (!rows.length) return null;
  return (
    <dl className={`inv-info ${className}`}>
      {rows.map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  );
}

export function Burst({ colors = ['#ff4f8b', '#ffd84d', '#3dc6ff', '#7c5cff'], count = 36, origin = { x: '50%', y: '40%' } }) {
  const reduce = useReducedMotion();
  const bits = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      a: (i / count) * Math.PI * 2 + Math.random() * 0.4,
      d: 90 + Math.random() * 160,
      r: Math.random() * 540,
      c: colors[i % colors.length],
      s: 6 + Math.random() * 6,
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  if (reduce) return null;
  return (
    <div className="inv-burst" style={{ left: origin.x, top: origin.y }} aria-hidden="true">
      {bits.map((b, i) => (
        <motion.i
          key={i}
          style={{ background: b.c, width: b.s, height: b.s * 0.45 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: Math.cos(b.a) * b.d, y: Math.sin(b.a) * b.d + 120, opacity: 0, rotate: b.r }}
          transition={{ duration: 1.6, ease: [0.15, 0.7, 0.4, 1] }}
        />
      ))}
    </div>
  );
}

// Tilts an element in 3D toward the pointer
export function useTilt(max = 10) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const [t, setT] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return undefined;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      setT({ rx: (0.5 - py) * max * 2, ry: (px - 0.5) * max * 2, gx: px * 100, gy: py * 100 });
    };
    const leave = () => setT({ rx: 0, ry: 0, gx: 50, gy: 50 });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [max, reduce]);
  return [ref, t];
}

export function Envelope({ initials, paper, flap, seal, sealInk = '#fff', label = 'Tap to open', onOpened }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const go = () => {
    if (open) return;
    setOpen(true);
    setTimeout(onOpened, reduce ? 50 : 1500);
  };
  return (
    <motion.div className="env-stage" exit={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.5 }}>
      <motion.button
        type="button"
        className="env"
        onClick={go}
        aria-label="Open the invitation"
        initial={{ y: 30, opacity: 0, rotateX: 18 }}
        animate={{ y: open ? 60 : 0, opacity: 1, rotateX: open ? 0 : 8 }}
        transition={{ type: 'spring', stiffness: 80, damping: 14 }}
        style={{ '--env-paper': paper, '--env-flap': flap }}
      >
        <span className="env-back" />
        <motion.span className="env-letter" animate={{ y: open ? '-70%' : '0%' }} transition={{ delay: 0.55, duration: 0.8, ease: 'easeOut' }} />
        <span className="env-pocket" />
        <motion.span
          className="env-flap"
          animate={{ rotateX: open ? 180 : 0, zIndex: open ? 1 : 4 }}
          transition={{ rotateX: { duration: 0.6, ease: 'easeInOut' }, zIndex: { delay: 0.3 } }}
        />
        <motion.span className="env-seal" style={{ background: `radial-gradient(circle at 36% 30%, color-mix(in srgb, ${seal} 55%, #fff), ${seal} 48%, color-mix(in srgb, ${seal} 65%, #000))`, color: sealInk }} animate={{ scale: open ? 0 : 1, opacity: open ? 0 : 1 }} transition={{ duration: 0.25 }}>
          {initials}
        </motion.span>
      </motion.button>
      <motion.p className="env-hint" animate={{ opacity: open ? 0 : [0.5, 1, 0.5] }} transition={{ repeat: open ? 0 : Infinity, duration: 2 }}>
        {label}
      </motion.p>
    </motion.div>
  );
}

const STATUS = [
  ['attending', 'Joyfully attending'],
  ['maybe', 'Not sure yet'],
  ['declined', 'Can’t make it'],
];

export function RsvpForm({ invitation, onSubmit, preview, labels = {}, burstColors }) {
  const { guest, rsvp: previous, event } = invitation;
  const [form, setForm] = useState({
    name: guest?.name || '',
    email: guest?.email || '',
    phone: guest?.phone || '',
    status: previous?.status || 'attending',
    partySize: previous?.party_size || 1,
    dietary: previous?.dietary || '',
    message: previous?.message || '',
    website: '',
  });
  const [state, setState] = useState(previous ? 'done' : 'idle');
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (event && event.rsvpOpen === false) {
    return <div className="inv-rsvp inv-rsvp-closed"><h3>{labels.title || 'RSVP'}</h3><p>Replies for this invitation are now closed.</p></div>;
  }

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (preview) {
      setState('done');
      return;
    }
    setState('sending');
    try {
      await onSubmit({ ...form, partySize: Number(form.partySize) || 1 });
      setState('done');
    } catch (err) {
      setError(err.message);
      setState('idle');
    }
  };

  return (
    <div className="inv-rsvp">
      <AnimatePresence mode="wait">
        {state === 'done' ? (
          <motion.div key="done" className="inv-thanks" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            {form.status !== 'declined' && <Burst colors={burstColors} />}
            <svg viewBox="0 0 52 52" className="inv-check" aria-hidden="true">
              <motion.circle cx="26" cy="26" r="24" fill="none" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} />
              <motion.path d="M15 27l7 7 15-16" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.5, duration: 0.4 }} />
            </svg>
            <h3>{form.status === 'declined' ? 'Thank you for letting us know' : form.status === 'maybe' ? 'Thanks, we hope you can make it' : 'Wonderful, see you there!'}</h3>
            <p>{preview ? 'Preview only: nothing was saved.' : 'Your reply has been saved. You can change it at any time.'}</p>
            <button type="button" className="inv-btn ghost" onClick={() => setState('idle')}>Change my reply</button>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h3>{labels.title || 'Will you join us?'}</h3>
            {event?.rsvp_deadline && <p className="inv-deadline">Please reply by {formatDate(event.rsvp_deadline, { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
            <div className="inv-choice" role="radiogroup" aria-label="Your reply">
              {STATUS.map(([v, l]) => (
                <label key={v} className={form.status === v ? 'on' : ''}>
                  <input type="radio" name="status" value={v} checked={form.status === v} onChange={set('status')} />
                  {labels[v] || l}
                </label>
              ))}
            </div>
            <label>Your name<input id="rsvp-name" required value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <div className="inv-two">
              <label>Email<input id="rsvp-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
              <label>Phone<input id="rsvp-phone" value={form.phone} onChange={set('phone')} autoComplete="tel" /></label>
            </div>
            {form.status !== 'declined' && (
              <div className="inv-two">
                <label>Number of guests (including you)
                  <select id="rsvp-party" value={form.partySize} onChange={set('partySize')}>
                    {Array.from({ length: 10 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
                  </select>
                </label>
                <label>{labels.dietary || 'Dietary needs'}<input id="rsvp-dietary" value={form.dietary} onChange={set('dietary')} placeholder="e.g. vegetarian, halal, nut allergy" /></label>
              </div>
            )}
            <label>Message (optional)<textarea id="rsvp-message" rows={3} value={form.message} onChange={set('message')} /></label>
            <input className="inv-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')} />
            {error && <p className="inv-error" role="alert">{error}</p>}
            <button className="inv-btn" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send reply'}</button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

// Drifting decorations (petals, sparkles) kept inside the design's box
export function Drift({ count = 12, className, seed = 3 }) {
  const reduce = useReducedMotion();
  const items = useMemo(() => {
    let s = seed;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: count }, () => ({ left: r() * 100, dur: 11 + r() * 10, delay: -r() * 20, size: 0.7 + r() * 0.7 }));
  }, [count, seed]);
  if (reduce) return null;
  return (
    <div className="inv-drift" aria-hidden="true">
      {items.map((p, i) => (
        <i key={i} className={className} style={{ left: `${p.left}%`, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, transform: `scale(${p.size})` }} />
      ))}
    </div>
  );
}

/* "Sink and rise": as the guest scrolls, the first section sinks back (smaller, dimmer)
   while the next section slides up over it. Sets --sink (0 → 1) on the element. */
export function useSink(ref, on = true) {
  useEffect(() => {
    const el = ref.current;
    if (!on || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    // Scroll events don't bubble, so listen in the capture phase: this catches the page,
    // the editor's phone preview and the design preview pane, whichever one scrolls.
    let raf = 0;
    let source = null;
    // until the first scroll, guess the scroller from the nearest scrollable ancestor
    for (let p = el.parentElement; p && !source; p = p.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) source = p;
    }
    const update = () => {
      raf = 0;
      const onPage = !source || source === document;
      const top = onPage ? window.scrollY : source.scrollTop;
      const view = onPage ? window.innerHeight : source.clientHeight;
      const h = el.offsetHeight;
      // a hero taller than the screen sticks by its bottom edge, so all of it is seen before it sinks
      const over = Math.max(0, h - view);
      el.style.top = `${-over}px`;
      const p = Math.min(1, Math.max(0, (top - over) / Math.max(1, h - over)));
      el.style.setProperty('--sink', p.toFixed(3));
    };
    const onScroll = (e) => {
      const t = e.target;
      if (t !== document && !(t instanceof Element && t.contains(el))) return;
      source = t;
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => { if (!raf) raf = requestAnimationFrame(update); };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onResize);
    update();
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    };
  }, [ref, on]);
}

/* Wrappers that give any design the sink-and-rise scroll: the hero goes in SinkHero,
   everything after it in SinkAfter. With on={false} they render their children unchanged. */
export function SinkHero({ on = true, className = '', children }) {
  const ref = useRef(null);
  useSink(ref, on);
  if (!on) return children;
  return <div ref={ref} className={`sink-hero ${className}`.trim()}>{children}</div>;
}

export function SinkAfter({ on = true, className = '', children }) {
  if (!on) return children;
  return <div className={`sink-after ${className}`.trim()}>{children}</div>;
}
