import { Link } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, CATEGORY_LABEL } from '../../api.js';
import { useLoad } from '../../components/ui.jsx';

export default function Dashboard() {
  const { data, error } = useLoad(() => api.get('/admin/stats'), []);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <div className="page-loading">Loading…</div>;
  const { counts, byCategory, recent } = data;
  const chart = byCategory.map((c) => ({ name: CATEGORY_LABEL[c.category], events: c.events }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Everything across all customers.</p>
        </div>
        <Link to="/admin/events/new" className="btn primary">New invitation</Link>
      </div>

      <div className="stats">
        <div className="stat hl"><b>{counts.headcount}</b><span>guests attending</span></div>
        <div className="stat"><b>{counts.responses}</b><span>replies received</span></div>
        <div className="stat"><b>{counts.published}<small className="muted" style={{ fontSize: 16 }}> / {counts.events}</small></b><span>invitations live</span></div>
        <div className="stat"><b>{counts.customers}</b><span>customers</span></div>
        <div className="stat"><b>{counts.guests}</b><span>guests invited ({counts.guest_accounts} with accounts)</span></div>
        <div className="stat"><b>{counts.media}</b><span>images in library</span></div>
      </div>

      <div className="charts">
        <section className="card">
          <h2>Latest replies</h2>
          {recent.length === 0 ? <p className="empty">No replies yet.</p> : (
            <div className="table-wrap" style={{ border: 0 }}>
              <table>
                <thead><tr><th>Guest</th><th>Invitation</th><th>Reply</th><th className="num">People</th></tr></thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id}>
                      <td>{r.name}</td>
                      <td><Link to={`/admin/events/${r.event_id}`}>{r.event_title}</Link></td>
                      <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                      <td className="num">{r.party_size}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="card">
          <h2>Invitations by category</h2>
          <div className="chart-box">
            <ResponsiveContainer>
              <BarChart data={chart} layout="vertical" margin={{ left: 10, right: 20 }}>
                <XAxis type="number" allowDecimals={false} hide />
                <YAxis type="category" dataKey="name" width={90} tickLine={false} axisLine={false} fontSize={13} />
                <Tooltip cursor={{ fill: 'rgba(127,127,127,.08)' }} />
                <Bar dataKey="events" fill="#d1466b" radius={[0, 6, 6, 0]} label={{ position: 'right', fontSize: 12 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </>
  );
}
