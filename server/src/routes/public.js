import bcrypt from 'bcryptjs';
import express from 'express';
import { logActivity, people, STATUS_TEXT } from '../activity.js';
import { setSession } from '../auth.js';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { one, query } from '../db.js';
import { HttpError, parse, todayISO } from '../util.js';

// Routes guests use without logging in.
const router = express.Router();

const rsvpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  skip: () => config.isTest,
  message: { error: 'Too many replies from this connection. Please try again later.' },
});

// Design gallery for the landing page and template previews
router.get('/templates', async (_req, res) => {
  const rows = await query(
    `select key, category, name, description, field_schema, default_details, default_theme
     from templates where is_active order by category`,
  );
  res.json({ templates: rows });
});

async function publishedEvent(slug) {
  const event = await one(
    `select e.id, e.title, e.slug, e.details, e.theme, e.rsvp_deadline, e.status,
            t.key as template_key, t.category
     from events e join templates t on t.id = e.template_id
     where e.slug = $1 and e.status in ('published', 'closed')`,
    [String(slug).slice(0, 80)],
  );
  if (!event) throw new HttpError(404, 'This invitation does not exist or is not published yet');
  return event;
}

async function guestByToken(eventId, token) {
  if (!token || typeof token !== 'string') return null;
  return one('select id, name, email, phone, user_id from guests where event_id = $1 and invite_token = $2', [eventId, token.slice(0, 64)]);
}

function rsvpOpen(event) {
  if (event.status === 'closed') return false;
  if (event.rsvp_deadline && todayISO() > event.rsvp_deadline) return false;
  return true;
}

router.get('/invitations/:slug', async (req, res) => {
  const event = await publishedEvent(req.params.slug);
  const guest = await guestByToken(event.id, req.query.g);
  const existing = guest
    ? await one('select status, party_size, dietary, message from rsvps where guest_id = $1', [guest.id])
    : null;
  const { id, ...safe } = event; // internal id is never shown to guests
  res.json({
    event: { ...safe, rsvpOpen: rsvpOpen(event) },
    guest: guest
      ? { name: guest.name, email: guest.email, phone: guest.phone, hasAccount: Boolean(guest.user_id), linkedToYou: Boolean(req.user && guest.user_id === req.user.id) }
      : null,
    rsvp: existing,
  });
});

const rsvpInput = z
  .object({
    name: z.string().trim().min(1, 'Please tell us your name').max(120),
    email: z.string().trim().toLowerCase().email('Please enter a valid email').max(200).optional().or(z.literal('')),
    phone: z.string().trim().max(40).optional().or(z.literal('')),
    status: z.enum(['attending', 'declined', 'maybe']),
    partySize: z.coerce.number().int().min(1).max(20).default(1),
    dietary: z.string().trim().max(300).optional().or(z.literal('')),
    message: z.string().trim().max(1000).optional().or(z.literal('')),
    guestToken: z.string().max(64).optional(),
    website: z.string().max(0, 'Spam check failed').optional().or(z.literal('')), // honeypot, hidden from humans
  })
  .strict();

router.post('/invitations/:slug/rsvp', rsvpLimiter, async (req, res) => {
  const event = await publishedEvent(req.params.slug);
  if (!rsvpOpen(event)) throw new HttpError(403, 'Replies for this invitation are closed');
  const input = parse(rsvpInput, req.body);
  const partySize = input.status === 'declined' ? 0 : input.partySize;
  const values = [input.name, input.email || null, input.phone || null, input.status, partySize, input.dietary || null, input.message || null];

  // A guest can change their answer: matched by personal link first, then by email.
  const guest = await guestByToken(event.id, input.guestToken);
  let existing = null;
  if (guest) {
    existing = await one('select id from rsvps where guest_id = $1', [guest.id]);
  } else if (input.email) {
    existing = await one('select id from rsvps where event_id = $1 and lower(email) = $2 and guest_id is null', [event.id, input.email]);
  }

  let rsvp;
  if (existing) {
    rsvp = await one(
      `update rsvps set name = $1, email = $2, phone = $3, status = $4, party_size = $5, dietary = $6, message = $7,
         updated_at = now() where id = $8 returning id, status, party_size`,
      [...values, existing.id],
    );
  } else {
    rsvp = await one(
      `insert into rsvps (name, email, phone, status, party_size, dietary, message, event_id, guest_id)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id, status, party_size`,
      [...values, event.id, guest?.id || null],
    );
  }
  await logActivity({
    name: input.name, role: 'guest', action: 'rsvp', eventId: event.id,
    message: `${input.name} ${existing ? 'changed their reply to' : 'replied'} “${STATUS_TEXT[input.status]}”${partySize ? ` (${people(partySize)})` : ''}`,
  });
  res.status(existing ? 200 : 201).json({ ok: true, updated: Boolean(existing), rsvp: { status: rsvp.status, party_size: rsvp.party_size } });
});

// A guest creates a login from their personal invitation link (the link proves who they are).
const accountInput = z.object({
  guestToken: z.string().min(4).max(64),
  email: z.string().trim().toLowerCase().email('Please enter a valid email').max(200),
  password: z.string().min(8, 'must be at least 8 characters').max(200),
});

router.post('/invitations/:slug/account', rsvpLimiter, async (req, res) => {
  const event = await publishedEvent(req.params.slug);
  const input = parse(accountInput, req.body);
  const guest = await guestByToken(event.id, input.guestToken);
  if (!guest) throw new HttpError(404, 'Open your personal invitation link to create an account');
  if (guest.user_id) throw new HttpError(409, 'This invitation already has a guest account. Please log in.');
  const taken = await one('select role from users where email = $1', [input.email]);
  if (taken) {
    throw new HttpError(409, taken.role === 'guest'
      ? 'You already have a guest account with this email. Log in, then open this link again to add it.'
      : 'This email is already used by another account');
  }
  const user = await one(
    `insert into users (name, email, phone, password_hash, role) values ($1, $2, $3, $4, 'guest') returning id, name, email, phone, role`,
    [guest.name, input.email, guest.phone, await bcrypt.hash(input.password, 10)],
  );
  await query('update guests set user_id = $1, email = coalesce(email, $2) where id = $3', [user.id, input.email, guest.id]);
  await logActivity({ actor: user, action: 'account', eventId: event.id, message: `${user.name} created a guest account` });
  setSession(res, user);
  res.status(201).json({ user });
});

export default router;
