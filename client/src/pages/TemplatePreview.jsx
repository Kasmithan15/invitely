import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad } from '../components/ui.jsx';
import InvitationView from '../invitations/InvitationView.jsx';

// Public demo of a design with its sample content (linked from the landing page)
export default function TemplatePreview() {
  const { key } = useParams();
  const { data, error, loading } = useLoad(() => api.get('/public/templates'), []);
  if (loading) return <div className="page-loading">Loading design…</div>;
  const t = data?.templates.find((x) => x.key === key);
  if (error || !t) return <div className="page-loading">Design not found. <Link to="/">Back</Link></div>;
  const invitation = {
    event: { title: t.name, slug: `preview-${t.key}`, template_key: t.key, category: t.category, details: t.default_details, theme: t.default_theme, rsvpOpen: true },
    guest: null,
    rsvp: null,
  };
  return (
    <>
      <div style={{ position: 'fixed', top: 12, left: 12, zIndex: 40 }}>
        <Link to="/" className="btn sm">← All designs</Link>
      </div>
      <InvitationView invitation={invitation} preview />
    </>
  );
}
