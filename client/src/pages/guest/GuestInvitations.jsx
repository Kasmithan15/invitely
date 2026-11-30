import { useState } from 'react';
import { api, CATEGORY_LABEL, formatDate, formatTime } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { toast, useLoad } from '../../components/ui.jsx';
import { SWATCH } from '../../invitations/registry.js';

const OPTIONS = [['attending', 'Attending'], ['maybe', 'Maybe'], ['declined', 'Can’t come']];

function ReplyEditor({ inv, onSaved }) {
  const [form, setForm] = useState({ status: inv.rsvp_status || 'attending', partySize: inv.party_size || 1, dietary: inv.dietary || '', message: inv.message || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.put(`/guest/invitations/${inv.guest_id}/rsvp`, { ...form, partySize: Number(form.partySize) || 1 });
      toast('Reply saved. Your host can see it now.');
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  if (!inv.rsvpOpen) return <p className="muted small" style={{ margin: 0 }}>Replies for this invitation are closed.</p>;
  return (
    <form className="stack" style={{ gap: 10 }} onSubmit={save}>
      <div className="row" role="radiogroup" aria-label="Your reply">
        {OPTIONS.map(([v, l]) => (
          <button key={v} type="button" className={`btn sm ${form.status === v ? 'primary' : ''}`} aria-pressed={form.status === v} onClick={() => setForm({ ...form, status: v })}>{l}</button>
        ))}
      </div>
      {form.status !== 'declined' && (
        <div className="grid2">
          <label className="field">People (including you)
            <select value={form.partySize} onChange={(e) => setForm({ ...form, partySize: e.target.value })}>
              {Array.from({ length: 10 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
            </select>
          </label>
          <label className="field">Dietary needs<input value={form.dietary} onChange={(e) => setForm({ ...form, dietary: e.target.value })} /></label>
        </div>
      )}
      <label className="field">Message to the host<textarea rows={2} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
      {error && <p className="error">{error}</p>}
      <button className="btn primary" style={{ justifySelf: 'start' }} disabled={busy}>{busy ? 'Saving…' : inv.rsvp_status ? 'Update my reply' : 'Send my reply'}</button>
    </form>
  );
}

// Guest portal: every invitation linked to this guest's account
export default function GuestInvitations() {
  const { user } = useAuth();
  const { data, error, reload } = useLoad(() => api.get('/guest/invitations'), []);
  const [open, setOpen] = useState(null);
  const list = data?.invitations || [];
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hello, {user.name.split(' ')[0]}</h1>
          <p>Your invitations. Change your reply at any time; your hosts see it straight away.</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {data && !list.length && <div className="card empty">No invitations on your account yet. Open a personal invitation link while logged in to add it.</div>}
      <div className="stack">
        {list.map((inv) => (
          <article key={inv.guest_id} className="card stack" style={{ gap: 12 }}>
            <div style={{ height: 6, borderRadius: 4, background: SWATCH[inv.category] }} />
            <div className="spread">
              <div>
                <span className="badge">{CATEGORY_LABEL[inv.category]}</span>
                <h2 style={{ marginTop: 8 }}>{inv.title}</h2>
                <p className="muted small" style={{ margin: '4px 0 0' }}>
                  Hosted by {inv.host_name} · {formatDate(inv.details?.date)}{inv.details?.time && ` at ${formatTime(inv.details.time)}`}{inv.details?.venueName && ` · ${inv.details.venueName}`}
                </p>
              </div>
              <div className="row">
                {inv.rsvp_status ? <span className={`badge ${inv.rsvp_status}`}>{inv.rsvp_status}{inv.rsvp_status !== 'declined' ? ` · ${inv.party_size}` : ''}</span> : <span className="badge draft">not replied</span>}
                <a className="btn sm" href={inv.link} target="_blank" rel="noreferrer">Open invitation</a>
                <button className="btn sm" onClick={() => setOpen(open === inv.guest_id ? null : inv.guest_id)} aria-expanded={open === inv.guest_id}>
                  {open === inv.guest_id ? 'Close' : inv.rsvp_status ? 'Change reply' : 'Reply'}
                </button>
              </div>
            </div>
            {open === inv.guest_id && <ReplyEditor inv={inv} onSaved={() => { setOpen(null); reload(); }} />}
          </article>
        ))}
      </div>
    </>
  );
}
