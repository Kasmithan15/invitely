import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, CATEGORY_LABEL, downloadCsv, formatDate } from '../api.js';
import DesignPicker from '../components/DesignPicker.jsx';
import SharePanel from '../components/SharePanel.jsx';
import PhotoManager from '../components/PhotoManager.jsx';
import { CopyLink, copyText, toast, useLoad } from '../components/ui.jsx';

const COLORS = { attending: '#1f8a5b', maybe: '#d69e2e', declined: '#c0392b', pending: '#a99fb0' };

// Replies and statistics for one event. Used by both portals:
// scope "admin" calls /api/admin/events/..., scope "me" calls /api/me/events/... (customer's own events only)
export default function EventInsights({ scope }) {
  const { id } = useParams();
  const base = `/${scope}/events/${id}`;
  const summary = useLoad(() => api.get(base), [base]);
  const rsvps = useLoad(() => api.get(`${base}/rsvps`), [base]);
  const guests = useLoad(() => api.get(`${base}/guests`), [base]);
  const location = useLocation();
  const [tab, setTab] = useState(location.state?.tab || 'replies');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [guest, setGuest] = useState({ name: '', email: '', phone: '' });
  const [guestError, setGuestError] = useState('');
  const [share, setShare] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);

  const timeline = useMemo(() => {
    let total = 0;
    return (summary.data?.stats.byDay || []).map((d) => {
      total += d.attending + d.maybe + d.declined;
      return { day: formatDate(d.day, { day: 'numeric', month: 'short' }), replies: total };
    });
  }, [summary.data]);

  if (summary.error) return <p className="error">{summary.error}</p>;
  if (!summary.data) return <div className="page-loading">Loading…</div>;
  const { event, stats } = summary.data;
  const setStatus = async (status) => {
    setStatusBusy(true);
    try {
      await api.patch(`${base}/status`, { status });
      toast(status === 'published' ? 'Your invitation is live. Share the link with your guests.' : status === 'closed' ? 'Replies are closed' : 'Your invitation is offline');
      summary.reload();
      if (status === 'published') setShare(true);
    } catch (err) {
      toast(err.message);
    } finally {
      setStatusBusy(false);
    }
  };

  const pie = [
    { name: 'Attending', key: 'attending', value: stats.attending },
    { name: 'Maybe', key: 'maybe', value: stats.maybe },
    { name: 'Declined', key: 'declined', value: stats.declined },
    { name: 'No reply yet', key: 'pending', value: stats.pending },
  ].filter((p) => p.value > 0);

  const list = (rsvps.data?.rsvps || []).filter(
    (r) => (!filter || r.status === filter) && `${r.name} ${r.email || ''} ${r.message || ''}`.toLowerCase().includes(q.toLowerCase()),
  );

  const addGuest = async (e) => {
    e.preventDefault();
    setGuestError('');
    try {
      const res = await api.post(`${base}/guests`, guest);
      setGuest({ name: '', email: '', phone: '' });
      copyText(res.guest.link);
      toast('Guest added and personal link copied');
      guests.reload();
      summary.reload();
    } catch (err) {
      setGuestError(err.message);
    }
  };

  const removeGuest = async (g) => {
    if (!window.confirm(`Remove ${g.name} from the guest list?`)) return;
    await api.del(`${base}/guests/${g.id}`);
    guests.reload();
    summary.reload();
  };

  return (
    <>
      <div className="page-head">
        <div>
          <p className="small" style={{ margin: 0 }}><Link to={scope === 'admin' ? '/admin/events' : '/portal'}>← Back</Link></p>
          <h1>{event.title}</h1>
          <p>
            {CATEGORY_LABEL[event.category]} · {formatDate(event.details?.date)} · <span className={`badge ${event.status}`}>{event.status}</span>
            {event.rsvp_deadline && <> · replies close {formatDate(event.rsvp_deadline, { day: 'numeric', month: 'short' })}</>}
          </p>
        </div>
        <div className="row">
          {scope === 'admin' && <Link className="btn" to={`/admin/events/${event.id}/edit`}>Edit</Link>}
          {scope === 'me' && <Link className="btn" to={`/portal/events/${event.id}/view`}>Preview as guest</Link>}
          {scope === 'me' && <Link className="btn primary" to={`/portal/events/${event.id}/edit`}>Edit invitation</Link>}
          <button className="btn" onClick={() => setShare(true)}>Share</button>
          <button className="btn" onClick={() => downloadCsv(`${base}/rsvps.csv`).catch((e) => toast(e.message))}>Download CSV</button>
        </div>
      </div>

      {scope === 'me' && (
        <div className={`status-bar ${event.status}`}>
          <span>
            {event.status === 'draft' && <><b>Not live yet.</b> Guests can’t open the link until you publish.</>}
            {event.status === 'published' && <><b>Live.</b> Guests can open the invitation and reply.</>}
            {event.status === 'closed' && <><b>Replies closed.</b> Guests can still view the invitation.</>}
          </span>
          <span className="row" style={{ gap: 8 }}>
            {event.status !== 'published' && <button className="btn sm primary" disabled={statusBusy} onClick={() => setStatus('published')}>{event.status === 'closed' ? 'Reopen replies' : 'Publish invitation'}</button>}
            {event.status === 'published' && <button className="btn sm" disabled={statusBusy} onClick={() => setStatus('closed')}>Close replies</button>}
            {event.status !== 'draft' && <button className="btn sm ghost" disabled={statusBusy} onClick={() => { if (window.confirm('Take the invitation offline? The link will stop working until you publish again.')) setStatus('draft'); }}>Take offline</button>}
          </span>
        </div>
      )}
      {event.status === 'draft' ? (scope === 'admin' && <p className="card muted">This invitation is a draft. The link starts working once it is published.</p>) : <CopyLink link={event.link} />}
      {share && <SharePanel event={event} previewTo={scope === 'me' ? `/portal/events/${event.id}/view` : `/i/${event.slug}`} onClose={() => setShare(false)} />}

      <div className="stats">
        <div className="stat hl"><b>{stats.headcount}</b><span>people coming</span></div>
        <div className="stat"><b>{stats.attending}</b><span>replies: attending</span></div>
        <div className="stat"><b>{stats.maybe}</b><span>maybe ({stats.maybe_headcount} people)</span></div>
        <div className="stat"><b>{stats.declined}</b><span>can’t come</span></div>
        <div className="stat"><b>{stats.pending}<small className="muted" style={{ fontSize: 16 }}> / {stats.invited}</small></b><span>named guests yet to reply</span></div>
      </div>

      <div className="charts">
        <section className="card">
          <h2>Replies over time</h2>
          <div className="chart-box">
            {timeline.length === 0 ? <p className="empty">No replies yet. Share the link to get started.</p> : (
              <ResponsiveContainer>
                <AreaChart data={timeline} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d1466b" stopOpacity=".35" /><stop offset="1" stopColor="#d1466b" stopOpacity="0" /></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeOpacity={0.15} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                  <Tooltip />
                  <Area type="monotone" dataKey="replies" name="Total replies" stroke="#d1466b" strokeWidth={2.5} fill="url(#g1)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
        <section className="card">
          <h2>Who’s coming</h2>
          <div className="chart-box">
            {pie.length === 0 ? <p className="empty">Nothing to show yet.</p> : (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2}>
                    {pie.map((p) => <Cell key={p.key} fill={COLORS[p.key]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="row small">
            {pie.map((p) => <span key={p.key}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: COLORS[p.key], marginRight: 6 }} />{p.name} {p.value}</span>)}
          </div>
        </section>
      </div>

      <div className="tabs">
        <button className={tab === 'replies' ? 'on' : ''} onClick={() => setTab('replies')}>Replies ({stats.responses})</button>
        <button className={tab === 'guests' ? 'on' : ''} onClick={() => setTab('guests')}>Guest list ({stats.invited})</button>
        {scope === 'me' && <button className={tab === 'design' ? 'on' : ''} onClick={() => setTab('design')}>Design</button>}
        {scope === 'me' && <button className={tab === 'photos' ? 'on' : ''} onClick={() => setTab('photos')}>Photos</button>}
      </div>

      {tab === 'replies' && (
        <>
          <div className="row">
            <input placeholder="Search name, email or message" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 300 }} />
            <select value={filter} onChange={(e) => setFilter(e.target.value)} style={{ maxWidth: 180 }} aria-label="Filter by reply">
              <option value="">All replies</option>
              <option value="attending">Attending</option>
              <option value="maybe">Maybe</option>
              <option value="declined">Declined</option>
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Reply</th><th className="num">People</th><th>Contact</th><th>Dietary</th><th>Message</th><th>Replied</th></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <td><b>{r.name}</b>{r.guest_id && <div className="small muted">personal link</div>}</td>
                    <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                    <td className="num">{r.party_size}</td>
                    <td className="small">{r.email}{r.email && r.phone && <br />}{r.phone}</td>
                    <td className="small">{r.dietary}</td>
                    <td className="small" style={{ maxWidth: 260 }}>{r.message}</td>
                    <td className="small" style={{ whiteSpace: 'nowrap' }}>{new Date(r.updated_at).toLocaleDateString()}</td>
                  </tr>
                ))}
                {rsvps.data && list.length === 0 && <tr><td colSpan={7} className="empty">No replies match.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'guests' && (
        <>
          <form className="card row" onSubmit={addGuest} style={{ alignItems: 'end' }}>
            <label className="field" style={{ flex: '1 1 180px' }}>Guest name<input id="g-name" required value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} /></label>
            <label className="field" style={{ flex: '1 1 180px' }}>Email<input id="g-email" type="email" value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} /></label>
            <label className="field" style={{ flex: '1 1 140px' }}>Phone<input id="g-phone" value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} /></label>
            <button className="btn primary">Add guest</button>
            {guestError && <p className="error" style={{ flexBasis: '100%' }}>{guestError}</p>}
          </form>
          <p className="small muted" style={{ margin: 0 }}>Each guest gets a personal link with their name on the invitation, so you can see who hasn’t replied.</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Guest</th><th>Contact</th><th>Reply</th><th /></tr></thead>
              <tbody>
                {(guests.data?.guests || []).map((g) => (
                  <tr key={g.id}>
                    <td><b>{g.name}</b></td>
                    <td className="small">{g.email}{g.email && g.phone && <br />}{g.phone}</td>
                    <td>{g.rsvp_status ? <span className={`badge ${g.rsvp_status}`}>{g.rsvp_status} · {g.party_size}</span> : <span className="badge">no reply</span>}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button className="btn sm" onClick={() => copyText(g.link)}>Copy link</button>{' '}
                      <button className="btn sm danger" onClick={() => removeGuest(g)}>Remove</button>
                    </td>
                  </tr>
                ))}
                {guests.data && guests.data.guests.length === 0 && <tr><td colSpan={4} className="empty">No named guests yet. You can also just share the main link.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
      {tab === 'design' && scope === 'me' && <DesignPicker base={base} onChanged={summary.reload} />}
      {tab === 'photos' && scope === 'me' && <PhotoManager base={base} link={event.status === 'draft' ? null : event.link} />}
    </>
  );
}
