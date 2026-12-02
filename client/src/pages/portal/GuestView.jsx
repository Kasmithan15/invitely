import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import SharePanel from '../../components/SharePanel.jsx';
import { useLoad } from '../../components/ui.jsx';
import InvitationView from '../../invitations/InvitationView.jsx';

// Customer: the saved invitation exactly as guests will see it (works for drafts too)
export default function GuestView() {
  const { id } = useParams();
  const { data, error } = useLoad(() => api.get(`/me/events/${id}`), [id]);
  const [replay, setReplay] = useState(0);
  const [share, setShare] = useState(false);
  if (error) return <p className="error" style={{ padding: 24 }}>{error}</p>;
  if (!data) return <div className="page-loading">Opening your invitation…</div>;
  const e = data.event;
  const invitation = {
    event: { title: e.title, slug: e.slug, template_key: e.template_key, category: e.category, details: e.details, theme: e.theme, rsvp_deadline: e.rsvp_deadline, status: e.status, rsvpOpen: e.status !== 'closed' },
    guest: null,
    rsvp: null,
  };
  return (
    <div className="gv">
      <div className="gv-bar">
        <Link className="btn sm" to={`/portal/events/${id}/edit`}>← Back to edit</Link>
        <span className="gv-label">Guest view · <span className={`badge ${e.status}`}>{e.status === 'published' ? 'live' : e.status}</span></span>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn sm" onClick={() => setReplay((r) => r + 1)}>Replay</button>
          <button className="btn sm primary" onClick={() => setShare(true)}>Share</button>
        </div>
      </div>
      <div className="gv-stage">
        <InvitationView key={replay} invitation={invitation} preview />
      </div>
      {share && <SharePanel event={e} previewTo={`/portal/events/${id}/view`} onClose={() => setShare(false)} />}
    </div>
  );
}
