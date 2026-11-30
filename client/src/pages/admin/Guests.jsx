import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useLoad } from '../../components/ui.jsx';

// Admin: every guest on every invitation, with their reply and whether they have an account
export default function Guests() {
  const { data, error } = useLoad(() => api.get('/admin/guests'), []);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const list = (data?.guests || []).filter((g) => {
    const text = `${g.name} ${g.email || ''} ${g.account_email || ''} ${g.event_title} ${g.customer_name}`.toLowerCase();
    const ok = filter === 'account' ? g.account_email : filter === 'pending' ? !g.rsvp_status : filter ? g.rsvp_status === filter : true;
    return ok && text.includes(q.toLowerCase());
  });
  const withAccount = (data?.guests || []).filter((g) => g.account_email).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Guests</h1>
          <p>{data ? `${data.guests.length} guests on all invitations, ${withAccount} with a guest login.` : 'All guests on all invitations.'}</p>
        </div>
      </div>
      <div className="row">
        <input placeholder="Search name, email, invitation or customer" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 340 }} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} style={{ maxWidth: 200 }} aria-label="Filter guests">
          <option value="">All guests</option>
          <option value="account">Have a guest login</option>
          <option value="attending">Attending</option>
          <option value="maybe">Maybe</option>
          <option value="declined">Declined</option>
          <option value="pending">No reply yet</option>
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Guest</th><th>Contact</th><th>Login</th><th>Invitation</th><th>Customer</th><th>Reply</th></tr></thead>
          <tbody>
            {list.map((g) => (
              <tr key={g.id}>
                <td><b>{g.name}</b></td>
                <td className="small">{g.email}{g.email && g.phone && <br />}{g.phone}</td>
                <td className="small">{g.account_email ? <span className="badge published">{g.account_email}</span> : <span className="muted">none</span>}</td>
                <td><Link to={`/admin/events/${g.event_id}`}>{g.event_title}</Link></td>
                <td className="small">{g.customer_name}</td>
                <td>{g.rsvp_status ? <span className={`badge ${g.rsvp_status}`}>{g.rsvp_status} · {g.party_size}</span> : <span className="badge">no reply</span>}</td>
              </tr>
            ))}
            {data && list.length === 0 && <tr><td colSpan={6} className="empty">No guests match.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
