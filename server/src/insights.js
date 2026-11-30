import express from 'express';
import { z } from 'zod';
import { config } from './config.js';
import { one, query } from './db.js';
import { HttpError, assertUuid, csvCell, parse, randomToken } from './util.js';

// Event read-outs shared by the admin and customer portals.
// The only difference is scope: an admin sees any event, a customer only their own.

export const EVENT_SELECT = `
  select e.id, e.customer_id, e.template_id, e.title, e.slug, e.details, e.theme, e.rsvp_deadline,
         e.status, e.created_at, e.updated_at,
         t.key as template_key, t.name as template_name, t.category,
         u.name as customer_name, u.email as customer_email
  from events e
  join templates t on t.id = e.template_id
  join users u on u.id = e.customer_id`;

export async function findEventFor(user, id) {
  assertUuid(id);
  const scoped = user.role === 'admin';
  const event = scoped
    ? await one(`${EVENT_SELECT} where e.id = $1`, [id])
    : await one(`${EVENT_SELECT} where e.id = $1 and e.customer_id = $2`, [id, user.id]);
  // 404 rather than 403 so a customer cannot even learn that another customer's event exists
  if (!event) throw new HttpError(404, 'Event not found');
  return event;
}

export async function eventStats(eventId) {
  const totals = await one(
    `select
       count(*) filter (where status = 'attending')::int as attending,
       count(*) filter (where status = 'maybe')::int     as maybe,
       count(*) filter (where status = 'declined')::int  as declined,
       count(*)::int                                     as responses,
       coalesce(sum(party_size) filter (where status = 'attending'), 0)::int as headcount,
       coalesce(sum(party_size) filter (where status = 'maybe'), 0)::int     as maybe_headcount
     from rsvps where event_id = $1`,
    [eventId],
  );
  const guests = await one(
    `select count(*)::int as invited,
            count(*) filter (where r.id is null)::int as pending
     from guests g left join rsvps r on r.guest_id = g.id
     where g.event_id = $1`,
    [eventId],
  );
  const byDay = await query(
    `select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD') as day,
            count(*) filter (where status = 'attending')::int as attending,
            count(*) filter (where status = 'maybe')::int as maybe,
            count(*) filter (where status = 'declined')::int as declined
     from rsvps where event_id = $1 group by 1 order by 1`,
    [eventId],
  );
  return { ...totals, invited: guests.invited, pending: guests.pending, byDay };
}

export function publicLink(req, slug, token) {
  const base = `${req.protocol}://${req.get('host')}`;
  const origin = config.isProd ? base : process.env.APP_URL || base;
  return `${origin}/i/${slug}${token ? `?g=${token}` : ''}`;
}

const guestInput = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200).optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
});

// Routes mounted under /events/:id for both portals.
export function insightsRouter() {
  const r = express.Router({ mergeParams: true });

  r.get('/:id', async (req, res) => {
    const event = await findEventFor(req.user, req.params.id);
    res.json({ event: { ...event, link: publicLink(req, event.slug) }, stats: await eventStats(event.id) });
  });

  r.get('/:id/rsvps', async (req, res) => {
    const event = await findEventFor(req.user, req.params.id);
    const rows = await query(
      `select r.*, g.name as guest_name from rsvps r left join guests g on g.id = r.guest_id
       where r.event_id = $1 order by r.updated_at desc`,
      [event.id],
    );
    res.json({ rsvps: rows });
  });

  r.get('/:id/rsvps.csv', async (req, res) => {
    const event = await findEventFor(req.user, req.params.id);
    const rows = await query('select * from rsvps where event_id = $1 order by created_at', [event.id]);
    const head = ['Name', 'Email', 'Phone', 'Response', 'People', 'Dietary needs', 'Message', 'Replied at'];
    const lines = rows.map((x) =>
      [x.name, x.email, x.phone, x.status, x.party_size, x.dietary, x.message, new Date(x.updated_at).toISOString()]
        .map(csvCell)
        .join(','),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-responses.csv"`);
    res.send([head.map(csvCell).join(','), ...lines].join('\r\n'));
  });

  r.get('/:id/guests', async (req, res) => {
    const event = await findEventFor(req.user, req.params.id);
    const rows = await query(
      `select g.*, r.status as rsvp_status, r.party_size
       from guests g left join rsvps r on r.guest_id = g.id
       where g.event_id = $1 order by g.created_at desc`,
      [event.id],
    );
    res.json({ guests: rows.map((g) => ({ ...g, link: publicLink(req, event.slug, g.invite_token) })) });
  });

  r.post('/:id/guests', async (req, res) => {
    const event = await findEventFor(req.user, req.params.id);
    const input = parse(guestInput, req.body);
    const guest = await one(
      `insert into guests (event_id, name, email, phone, invite_token) values ($1, $2, $3, $4, $5) returning *`,
      [event.id, input.name, input.email || null, input.phone || null, randomToken(9)],
    );
    res.status(201).json({ guest: { ...guest, link: publicLink(req, event.slug, guest.invite_token) } });
  });

  r.delete('/:id/guests/:guestId', async (req, res) => {
    const event = await findEventFor(req.user, req.params.id);
    assertUuid(req.params.guestId);
    await query('delete from guests where id = $1 and event_id = $2', [req.params.guestId, event.id]);
    res.status(204).end();
  });

  return r;
}
