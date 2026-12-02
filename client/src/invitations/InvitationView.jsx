import { Component, Suspense } from 'react';
import { designFor } from './registry.js';

class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) return <div className="page-loading">This design could not be displayed.</div>;
    return this.props.children;
  }
}

// Renders any design from data. Used by the guest page, the admin live preview and the design gallery.
export default function InvitationView({ invitation, onRsvp, preview = false, intro = true }) {
  const Design = designFor(invitation.event.template_key);
  if (!Design) return <div className="page-loading">Unknown design “{invitation.event.template_key}”.</div>;
  return (
    <Boundary>
      <Suspense fallback={<div className="page-loading">Opening invitation…</div>}>
        <Design invitation={invitation} onRsvp={onRsvp} preview={preview} intro={intro} />
      </Suspense>
    </Boundary>
  );
}
