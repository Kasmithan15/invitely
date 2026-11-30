import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, CATEGORY_LABEL, formatDate } from '../../api.js';
import { copyText, toast, useLoad } from '../../components/ui.jsx';

export default function Events() {
  const { data, error, reload } = useLoad(() => api.get('/admin/events'), []);
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  const list = (data?.events || []).filter(
    (e) => (!cat || e.category === cat) && `${e.title} ${e.customer_name}`.toLowerCase().includes(q.toLowerCase()),
  );

  const duplicate = async (e) => {
    const { event } = await api.post(`/admin/events/${e.id}/duplicate`);
    toast('Copy created as a draft');
    navigate(`/admin/events/${event.id}/edit`);
  };
  const remove = async (e) => {
    if (!window.confirm(`Delete “${e.title}” and all ${e.responses} replies?`)) return;
    await api.del(`/admin/events/${e.id}`);
    toast('Invitation deleted');
    reload();
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Invitations</h1><p>Every customer’s events. One design can be used by many customers at once.</p></div>
        <Link to="/admin/events/new" className="btn primary">New invitation</Link>
      </div>
      <div className="row">
        <input placeholder="Search title or customer" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 300 }} />
        <select value={cat} onChange={(e) => setCat(e.target.value)} style={{ maxWidth: 200 }} aria-label="Category">
          <option value="">All categories</option>
          {Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Invitation</th><th>Customer</th><th>Design</th><th>Date</th><th>Status</th><th className="num">Replies</th><th className="num">Coming</th><th /></tr>
          </thead>
          <tbody>
            {list.map((e) => (
              <tr key={e.id}>
                <td><Link to={`/admin/events/${e.id}`}><b>{e.title}</b></Link></td>
                <td>{e.customer_name}</td>
                <td>{e.template_name}<div className="small muted">{CATEGORY_LABEL[e.category]}</div></td>
                <td style={{ whiteSpace: 'nowrap' }}>{formatDate(e.details?.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td><span className={`badge ${e.status}`}>{e.status}</span></td>
                <td className="num">{e.responses}</td>
                <td className="num">{e.headcount}</td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <Link className="btn sm" to={`/admin/events/${e.id}/edit`}>Edit</Link>{' '}
                  <button className="btn sm" onClick={() => copyText(e.link)} disabled={e.status === 'draft'} title={e.status === 'draft' ? 'Publish first' : 'Copy link'}>Link</button>{' '}
                  <button className="btn sm" onClick={() => duplicate(e)}>Duplicate</button>{' '}
                  <button className="btn sm danger" onClick={() => remove(e)}>Delete</button>
                </td>
              </tr>
            ))}
            {data && list.length === 0 && <tr><td colSpan={8} className="empty">No invitations match.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
