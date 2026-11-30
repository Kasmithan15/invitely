import { api } from '../../api.js';
import ActivityFeed from '../../components/ActivityFeed.jsx';
import { useLoad } from '../../components/ui.jsx';

// Customer: everything that happened on their invitations
export default function Updates() {
  const { data, error } = useLoad(() => api.get('/me/activity'), []);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Updates</h1>
          <p>New replies, changed replies, guests updating their details, and changes the organiser made to your invitations.</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <ActivityFeed items={data?.activity} eventLink={(id) => `/portal/events/${id}`} empty="No updates yet. They appear here as soon as guests reply." />
    </>
  );
}
