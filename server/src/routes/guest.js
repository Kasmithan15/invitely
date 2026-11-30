import express from 'express';
import { z } from 'zod';
import { logActivity, people, STATUS_TEXT } from '../activity.js';
import { requireRole } from '../auth.js';
import { one, query } from '../db.js';
import { publicLink } from '../insights.js';
import { HttpError, assertUuid, parse, todayISO } from '../util.js';

// Guest portal API: a logged-in guest sees and updates only the invitations linked to their account.
const router = express.Router();
router.use(requireRole('guest'));

const isOpen = (e) => e.status !== 'closed' && !(e.rsvp_deadline && todayISO() > e.rsvp_deadline);

router.get('/invitations', async (req, res) => {
  const rows = await query(
    `select g.id as guest_id, g.name as guest_name, g.invite_token, e.title, e.slug, e.status, e.details, e.rsvp_deadline,
            t.category, t.key as template_key, u.name as host_name,
            r.status as rsvp_status, r.party_size, r.dietary, r.message, r.updated_at as replied_at
     from guests g
     join events e on e.id = g.event_id
     join templates t on t.id = e.template_id
     join users u on u.id = e.customer_id
     left join rsvps r on r.guest_id = g.id
     where g.user_id = $1 and e.status in ('published', 'closed')
     order by e.details->>'date'`,
    [req.user.id],
  );
  res.json({
    invitations: rows.map(({ invite_token, ...r }) => ({ ...r, rsvpOpen: isOpen(r), link: publicLink(req, r.slug, invite_token) })),
  });
});

const replyInput = z.object({
  status: z.enum(['attending', 'declined', 'maybe']),
  partySize: z.coerce.number().int().min(1).max(20).default(1),
  dietary: z.string().trim().max(300).optional().or(z.literal('')),
  message: z.string().trim().max(1000).optional().or(z.literal('')),
});

router.put('/invitations/:guestId/rsvp', async (req, res) => {
  assertUuid(req.params.guestId);
  const g = await one(
    `select g.*, e.status as event_status, e.rsvp_deadline, e.title from guests g join events e on e.id = g.event_id
     where g.id = $1 and g.user_id = $2 and e.status in ('published', 'closed')`,
    [req.params.guestId, req.user.id],
  );
  if (!g) throw new HttpError(404, 'Invitation not found');
  if (!isOpen({ status: g.event_status, rsvp_deadline: g.rsvp_deadline })) throw new HttpError(403, 'Replies for this invitation are closed');
  const input = parse(replyInput, req.body);
  const size = input.status === 'declined' ? 0 : input.partySize;
  const values = [req.user.name, req.user.email, req.user.phone || null, input.status, size, input.dietary || null, input.message || null];
  const existing = await one('select id from rsvps where guest_id = $1', [g.id]);
  if (existing) {
    await query(
      `update rsvps set name = $1, email = $2, phone = $3, status = $4, party_size = $5, dietary = $6, message = $7, updated_at = now() where id = $8`,
      [...values, existing.id],
    );
  } else {
    await query(
      `insert into rsvps (name, email, phone, status, party_size, dietary, message, event_id, guest_id) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [...values, g.event_id, g.id],
    );
  }
  await logActivity({
    actor: req.user, action: 'rsvp', eventId: g.event_id,
    message: `${req.user.name} ${existing ? 'changed their reply to' : 'replied'} “${STATUS_TEXT[input.status]}”${size ? ` (${people(size)})` : ''}`,
  });
  res.json({ ok: true });
});

// Link another personal invitation to this account (guest opened a second link while logged in)
router.post('/claim', async (req, res) => {
  const { token } = parse(z.object({ token: z.string().min(4).max(64) }), req.body);
  const g = await one('select g.*, e.title from guests g join events e on e.id = g.event_id where g.invite_token = $1', [token]);
  if (!g) throw new HttpError(404, 'Invitation not found');
  if (g.user_id && g.user_id !== req.user.id) throw new HttpError(409, 'This invitation is already linked to another account');
  await query('update guests set user_id = $1, email = coalesce(email, $2) where id = $3', [req.user.id, req.user.email, g.id]);
  await logActivity({ actor: req.user, action: 'account', eventId: g.event_id, message: `${req.user.name} added this invitation to their guest account` });
  res.json({ ok: true });
});

export default router;
