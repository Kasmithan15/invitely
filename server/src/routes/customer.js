import express from 'express';
import { requireRole } from '../auth.js';
import { query } from '../db.js';
import { insightsRouter, publicLink } from '../insights.js';

// Customer portal API. Every query is filtered by the logged-in customer's id.
const router = express.Router();
router.use(requireRole('customer'));

router.get('/events', async (req, res) => {
  const rows = await query(
    `select e.id, e.title, e.slug, e.status, e.details->>'date' as date, e.rsvp_deadline,
            t.name as template_name, t.category, t.key as template_key,
            (select count(*) from rsvps r where r.event_id = e.id)::int as responses,
            (select count(*) from rsvps r where r.event_id = e.id and r.status = 'attending')::int as attending,
            (select coalesce(sum(party_size),0) from rsvps r where r.event_id = e.id and r.status = 'attending')::int as headcount
     from events e join templates t on t.id = e.template_id
     where e.customer_id = $1 order by e.created_at desc`,
    [req.user.id],
  );
  res.json({ events: rows.map((e) => ({ ...e, link: publicLink(req, e.slug) })) });
});

// Updates on the customer's invitations: replies, guest detail changes, edits by the admin
router.get('/activity', async (req, res) => {
  const rows = await query(
    `select a.id, a.actor_name, a.actor_role, a.action, a.message, a.created_at, e.title as event_title, e.id as event_id
     from activity a join events e on e.id = a.event_id
     where e.customer_id = $1 order by a.created_at desc limit 200`,
    [req.user.id],
  );
  res.json({ activity: rows });
});

router.use('/events', insightsRouter());

export default router;
