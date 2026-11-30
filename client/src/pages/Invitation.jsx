import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import GuestAccountBar from '../components/GuestAccountBar.jsx';
import InvitationView from '../invitations/InvitationView.jsx';

// The page guests open from their unique link: /i/:slug (optionally ?g=<personal token>)
export default function Invitation() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const token = params.get('g') || '';
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    const q = token ? `?g=${encodeURIComponent(token)}` : '';
    api.get(`/public/invitations/${encodeURIComponent(slug)}${q}`).then(
      (data) => {
        setState({ data });
        document.title = data.event.title;
      },
      (e) => setState({ error: e.message }),
    );
  }, [slug, token]);

  if (state.loading) return <div className="page-loading">Opening your invitation…</div>;
  if (state.error) {
    return (
      <div className="page-loading" style={{ textAlign: 'center', padding: 24 }}>
        <div>
          <h1>Invitation not found</h1>
          <p className="muted">{state.error}</p>
          <Link to="/" className="btn">Go to home page</Link>
        </div>
      </div>
    );
  }

  const onRsvp = (form) =>
    api.post(`/public/invitations/${encodeURIComponent(slug)}/rsvp`, { ...form, ...(token ? { guestToken: token } : {}) });

  return (
    <>
      <InvitationView invitation={state.data} onRsvp={onRsvp} />
      {token && state.data.guest && <GuestAccountBar slug={slug} token={token} guest={state.data.guest} />}
    </>
  );
}
