import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { formatDate, formatTime } from '../../api.js';
import { Countdown, GuestInfo, RsvpForm, Schedule, Venue, imageUrl } from '../shared/index.jsx';
import './generic.css';

/* Shared by the four reusable styles (Photo Story, Gold Foil Card, Night of Lights, Botanical Wreath).
   Each event type keeps its own fields; eventContent turns them into the same headline pieces. */

const first = (s) => (s || '?').trim()[0]?.toUpperCase() || '?';

export function eventContent(category, d) {
  const pair = [d.partner1, d.partner2].filter(Boolean).join(' & ');
  switch (category) {
    case 'wedding':
      return { kicker: d.hostLine || 'Together with their families', title: pair, subtitle: 'are getting married', monogram: `${first(d.partner1)}${first(d.partner2)}`, script: true };
    case 'engagement':
      return { kicker: 'Save the date', title: pair, subtitle: d.headline || 'are engaged', monogram: `${first(d.partner1)}${first(d.partner2)}`, script: true };
    case 'birthday':
      return { kicker: 'You’re invited', title: d.name, subtitle: d.age ? `is turning ${d.age}` : 'is celebrating', monogram: d.age ? String(d.age) : first(d.name), script: false };
    case 'anniversary':
      return { kicker: d.since ? `Together since ${d.since}` : 'Join us', title: pair, subtitle: d.years ? `${d.years} years together` : 'celebrate their anniversary', monogram: d.years ? String(d.years) : `${first(d.partner1)}${first(d.partner2)}`, script: true };
    case 'corporate':
      return { kicker: d.companyName ? `${d.companyName} invites you` : 'You are invited', title: d.eventName, subtitle: d.tagline, monogram: (d.companyName || '?').split(/\s+/).slice(0, 2).map(first).join(''), script: false };
    default:
      return { kicker: '', title: d.title || '', subtitle: '', monogram: '?', script: false };
  }
}

export function WhenLine({ d }) {
  const date = d.date ? new Date(`${d.date}T00:00:00`) : null;
  if (!date) return null;
  return (
    <p className="gx-when">
      <span>{date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
      {d.time && <span>{formatTime(d.time)}{d.endTime ? ` – ${formatTime(d.endTime)}` : ''}</span>}
      {d.venueName && <span>{d.venueName}</span>}
    </p>
  );
}

export function Gallery({ photos }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (photos.length < 2 || reduce) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % photos.length), 4500);
    return () => clearInterval(t);
  }, [photos.length, reduce]);
  if (!photos.length) return null;
  return (
    <div className="gx-gallery">
      <AnimatePresence>
        <motion.img key={photos[i]} src={imageUrl(photos[i])} alt="" initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ opacity: { duration: 1.2 }, scale: { duration: 6, ease: 'linear' } }} />
      </AnimatePresence>
      {photos.length > 1 && (
        <div className="gx-dots">
          {photos.map((p, n) => <button key={p + n} type="button" className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Photo ${n + 1}`} />)}
        </div>
      )}
    </div>
  );
}

function Speakers({ list }) {
  const people = (list || []).filter((s) => s.name);
  if (!people.length) return null;
  return (
    <ul className="gx-speakers">
      {people.map((s, i) => (
        <li key={i}><span>{s.name.split(/\s+/).slice(0, 2).map(first).join('')}</span><div><b>{s.name}</b><small>{s.role}</small></div></li>
      ))}
    </ul>
  );
}

const SCHEDULE_TITLE = { wedding: 'Celebrations', engagement: 'The evening', birthday: 'Party plan', anniversary: 'The evening', corporate: 'Agenda' };

// The common lower half: message, gallery, schedule, countdown, venue, speakers and RSVP
export function DetailSections({ invitation, onRsvp, preview, burstColors, gallery = [], galleryTitle = 'Moments' }) {
  const { event } = invitation;
  const d = event.details;
  const pics = gallery.filter(Boolean);
  const usesSamples = [d.heroPhoto, ...pics].some((u) => String(u || '').startsWith('stock:'));
  return (
    <div className="gx-body">
      {d.message && <p className="gx-msg">{d.message}</p>}
      {pics.length > 0 && (
        <section className="gx-moments">
          <h2>{galleryTitle}</h2>
          <Gallery photos={pics} />
        </section>
      )}
      <section className="gx-grid">
        <div className="gx-panel"><h2>{SCHEDULE_TITLE[event.category] || 'Programme'}</h2><Schedule items={d.schedule} /></div>
        <div className="gx-panel"><h2>Counting down</h2><Countdown details={d} /><GuestInfo details={d} /></div>
        <div className="gx-panel"><h2>Where and when</h2><Venue details={d} title={event.title} /></div>
      </section>
      {event.category === 'corporate' && (d.speakers || []).some((s) => s.name) && (
        <section className="gx-panel gx-wide"><h2>Speakers</h2><Speakers list={d.speakers} /></section>
      )}
      <section className="gx-rsvp">
        <RsvpForm invitation={invitation} onSubmit={onRsvp} preview={preview} burstColors={burstColors} labels={event.category === 'corporate' ? { title: 'Register your attendance', attending: 'I’ll attend', maybe: 'Tentative', declined: 'Can’t attend' } : { title: 'Kindly reply' }} />
      </section>
      <p className="gx-foot">{formatDate(d.date)}{usesSamples && <><br />Sample photos from Unsplash</>}</p>
    </div>
  );
}
