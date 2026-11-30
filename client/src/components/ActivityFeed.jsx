import { Link } from 'react-router-dom';

const ROLE_LABEL = { admin: 'Admin', customer: 'Customer', guest: 'Guest' };
const ACTION_COLOR = { rsvp: 'attending', profile: 'maybe', account: 'published', invitation: 'draft', login: '', customer: '' };

function timeAgo(iso) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d} day${d === 1 ? '' : 's'} ago` : new Date(iso).toLocaleDateString();
}

// A timeline of what happened: replies, detail changes, account creation, edits and logins
export default function ActivityFeed({ items, eventLink, showRole = false, empty = 'Nothing has happened yet.' }) {
  if (!items) return <div className="page-loading">Loading…</div>;
  if (!items.length) return <div className="card empty">{empty}</div>;
  return (
    <ol className="feed">
      {items.map((a) => (
        <li key={a.id}>
          <span className={`feed-dot ${ACTION_COLOR[a.action] || ''}`} aria-hidden="true" />
          <div>
            <p>{a.message}</p>
            <span className="small muted">
              {timeAgo(a.created_at)}
              {showRole && <> · {ROLE_LABEL[a.actor_role] || a.actor_role}</>}
              {a.event_title && (
                <> · {eventLink ? <Link to={eventLink(a.event_id)}>{a.event_title}</Link> : a.event_title}</>
              )}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
