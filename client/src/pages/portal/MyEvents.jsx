import { Link } from 'react-router-dom';
import { api, CATEGORY_LABEL, formatDate } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { useLoad } from '../../components/ui.jsx';
import { SWATCH } from '../../invitations/registry.js';

export default function MyEvents() {
  const { user } = useAuth();
  const { data, error } = useLoad(() => api.get('/me/events'), []);
  const events = data?.events || [];
  return (
    <>
      <div className="page-head">
        <div><h1>Hello, {user.name.split(' ')[0]}</h1><p>Your invitations and how many guests are coming.</p></div>
      </div>
      {error && <p className="error">{error}</p>}
      {data && events.length === 0 && <div className="card empty">You don’t have any invitations yet. Your organiser will add them here.</div>}
      <div className="cards">
        {events.map((e) => (
          <Link key={e.id} to={`/portal/events/${e.id}`} className="ecard">
            <div style={{ height: 6, borderRadius: 4, background: SWATCH[e.category] }} />
            <div className="spread">
              <span className="badge">{CATEGORY_LABEL[e.category]}</span>
              <span className={`badge ${e.status}`}>{e.status}</span>
            </div>
            <div>
              <h2>{e.title}</h2>
              <p className="muted small" style={{ margin: '4px 0 0' }}>{formatDate(e.date)}</p>
            </div>
            <div className="nums">
              <div><b>{e.headcount}</b><span>people coming</span></div>
              <div><b>{e.responses}</b><span>replies</span></div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
