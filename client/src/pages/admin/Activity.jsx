import { useState } from 'react';
import { api } from '../../api.js';
import ActivityFeed from '../../components/ActivityFeed.jsx';
import { useLoad } from '../../components/ui.jsx';

// Admin: everything that happens on the platform, by everyone
export default function Activity() {
  const [role, setRole] = useState('');
  const { data, error } = useLoad(() => api.get(`/admin/activity${role ? `?role=${role}` : ''}`), [role]);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Activity</h1>
          <p>Logins, replies, guest detail changes, new accounts and invitation edits across the whole platform.</p>
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} style={{ maxWidth: 200 }} aria-label="Filter by who">
          <option value="">Everyone</option>
          <option value="admin">Admins</option>
          <option value="customer">Customers</option>
          <option value="guest">Guests</option>
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      <ActivityFeed items={data?.activity} showRole eventLink={(id) => `/admin/events/${id}`} />
    </>
  );
}
