import bcrypt from 'bcryptjs';
import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import { logActivity } from '../activity.js';
import { requireRole } from '../auth.js';
import { one, query } from '../db.js';
import { cleanDetails, cleanTheme } from '../details.js';
import { EVENT_SELECT, findEventFor, insightsRouter, publicLink } from '../insights.js';
import { deleteImage, saveImage } from '../storage.js';
import { HttpError, assertUuid, parse, slugify } from '../util.js';

const router = express.Router();
router.use(requireRole('admin'));

/* ---------- dashboard ---------- */

router.get('/stats', async (_req, res) => {
  const counts = await one(`select
      (select count(*) from users where role = 'customer')::int as customers,
      (select count(*) from events)::int as events,
      (select count(*) from events where status = 'published')::int as published,
      (select count(*) from rsvps)::int as responses,
      (select coalesce(sum(party_size), 0) from rsvps where status = 'attending')::int as headcount,
      (select count(*) from media)::int as media,
      (select count(*) from users where role = 'guest')::int as guest_accounts,
      (select count(*) from guests)::int as guests`);
  const byCategory = await query(
    `select t.category, count(e.id)::int as events from templates t
     left join events e on e.template_id = t.id group by t.category order by t.category`,
  );
  const recent = await query(
    `select r.id, r.name, r.status, r.party_size, r.updated_at, e.title as event_title, e.id as event_id
     from rsvps r join events e on e.id = r.event_id order by r.updated_at desc limit 8`,
  );
  res.json({ counts, byCategory, recent });
});

/* ---------- customers ---------- */

const customerInput = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  password: z.string().min(8, 'must be at least 8 characters').max(200).optional().or(z.literal('')),
});

router.get('/customers', async (_req, res) => {
  const rows = await query(
    `select u.id, u.name, u.email, u.phone, u.created_at, count(e.id)::int as event_count
     from users u left join events e on e.customer_id = u.id
     where u.role = 'customer' group by u.id order by u.created_at desc`,
  );
  res.json({ customers: rows });
});

router.post('/customers', async (req, res) => {
  const input = parse(customerInput, req.body);
  if (!input.password) throw new HttpError(400, 'password: an initial password is required');
  if (await one('select 1 from users where email = $1', [input.email])) throw new HttpError(409, 'That email is already registered');
  const customer = await one(
    `insert into users (name, email, phone, password_hash, role) values ($1, $2, $3, $4, 'customer')
     returning id, name, email, phone, created_at`,
    [input.name, input.email, input.phone || null, await bcrypt.hash(input.password, 10)],
  );
  await logActivity({ actor: req.user, action: 'customer', message: `Admin added customer ${customer.name} (${customer.email})` });
  res.status(201).json({ customer });
});

router.patch('/customers/:id', async (req, res) => {
  assertUuid(req.params.id);
  const input = parse(customerInput, req.body);
  const clash = await one('select 1 from users where email = $1 and id <> $2', [input.email, req.params.id]);
  if (clash) throw new HttpError(409, 'That email is already registered');
  const customer = await one(
    `update users set name = $1, email = $2, phone = $3 where id = $4 and role = 'customer'
     returning id, name, email, phone, created_at`,
    [input.name, input.email, input.phone || null, req.params.id],
  );
  if (!customer) throw new HttpError(404, 'Customer not found');
  if (input.password) {
    await query('update users set password_hash = $1 where id = $2', [await bcrypt.hash(input.password, 10), customer.id]);
  }
  res.json({ customer });
});

router.delete('/customers/:id', async (req, res) => {
  assertUuid(req.params.id);
  await query(`delete from users where id = $1 and role = 'customer'`, [req.params.id]);
  res.status(204).end();
});

/* ---------- templates (designs) ---------- */

router.get('/templates', async (_req, res) => {
  const rows = await query(
    `select t.*, count(e.id)::int as usage_count from templates t
     left join events e on e.template_id = t.id group by t.id order by t.category, t.name`,
  );
  res.json({ templates: rows });
});

const templatePatch = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(400).optional(),
  is_active: z.boolean().optional(),
});

router.patch('/templates/:id', async (req, res) => {
  assertUuid(req.params.id);
  const input = parse(templatePatch, req.body);
  const template = await one(
    `update templates set name = coalesce($1, name), description = coalesce($2, description),
       is_active = coalesce($3, is_active) where id = $4 returning *`,
    [input.name ?? null, input.description ?? null, input.is_active ?? null, req.params.id],
  );
  if (!template) throw new HttpError(404, 'Template not found');
  res.json({ template });
});

/* ---------- events ---------- */

const eventInput = z.object({
  customerId: z.string().uuid(),
  templateId: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  details: z.record(z.any()).default({}),
  theme: z.record(z.any()).default({}),
  rsvpDeadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')).nullable(),
  status: z.enum(['draft', 'published', 'closed']).default('draft'),
});

async function prepareEvent(body) {
  const input = parse(eventInput, body);
  const customer = await one(`select id from users where id = $1 and role = 'customer'`, [input.customerId]);
  if (!customer) throw new HttpError(400, 'customerId: choose an existing customer');
  const template = await one('select * from templates where id = $1', [input.templateId]);
  if (!template) throw new HttpError(400, 'templateId: choose an existing design');
  return {
    ...input,
    details: cleanDetails(template.field_schema, input.details, { requireAll: input.status === 'published' }),
    theme: cleanTheme(template.default_theme, input.theme),
    rsvpDeadline: input.rsvpDeadline || null,
  };
}

router.get('/events', async (req, res) => {
  const rows = await query(
    `${EVENT_SELECT.replace('select e.id', `select (select count(*) from rsvps r where r.event_id = e.id)::int as responses,
       (select coalesce(sum(party_size),0) from rsvps r where r.event_id = e.id and r.status = 'attending')::int as headcount,
       e.id`)}
     order by e.created_at desc`,
  );
  res.json({ events: rows.map((e) => ({ ...e, link: publicLink(req, e.slug) })) });
});

router.post('/events', async (req, res) => {
  const e = await prepareEvent(req.body);
  const created = await one(
    `insert into events (customer_id, template_id, title, slug, details, theme, rsvp_deadline, status)
     values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8) returning id`,
    [e.customerId, e.templateId, e.title, slugify(e.title), JSON.stringify(e.details), JSON.stringify(e.theme), e.rsvpDeadline, e.status],
  );
  const event = await findEventFor(req.user, created.id);
  await logActivity({ actor: req.user, action: 'invitation', eventId: event.id, message: `Admin created “${event.title}” (${event.status})` });
  res.status(201).json({ event: { ...event, link: publicLink(req, event.slug) } });
});

router.patch('/events/:id', async (req, res) => {
  await findEventFor(req.user, req.params.id);
  const e = await prepareEvent(req.body);
  await query(
    `update events set customer_id = $1, template_id = $2, title = $3, details = $4::jsonb, theme = $5::jsonb,
       rsvp_deadline = $6, status = $7, updated_at = now() where id = $8`,
    [e.customerId, e.templateId, e.title, JSON.stringify(e.details), JSON.stringify(e.theme), e.rsvpDeadline, e.status, req.params.id],
  );
  const event = await findEventFor(req.user, req.params.id);
  await logActivity({ actor: req.user, action: 'invitation', eventId: event.id, message: `Admin updated “${event.title}” (${event.status})` });
  res.json({ event: { ...event, link: publicLink(req, event.slug) } });
});

router.post('/events/:id/duplicate', async (req, res) => {
  const src = await findEventFor(req.user, req.params.id);
  const created = await one(
    `insert into events (customer_id, template_id, title, slug, details, theme, rsvp_deadline, status)
     values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, 'draft') returning id`,
    [src.customer_id, src.template_id, `${src.title} (copy)`, slugify(src.title), JSON.stringify(src.details), JSON.stringify(src.theme), src.rsvp_deadline],
  );
  res.status(201).json({ event: await findEventFor(req.user, created.id) });
});

router.delete('/events/:id', async (req, res) => {
  const event = await findEventFor(req.user, req.params.id);
  await query('delete from events where id = $1', [event.id]);
  res.status(204).end();
});

router.use('/events', insightsRouter());

/* ---------- platform-wide views ---------- */

router.get('/guests', async (_req, res) => {
  const rows = await query(
    `select g.id, g.name, g.email, g.phone, g.created_at, e.title as event_title, e.id as event_id, c.name as customer_name,
            u.email as account_email, r.status as rsvp_status, r.party_size, r.updated_at as replied_at
     from guests g
     join events e on e.id = g.event_id
     join users c on c.id = e.customer_id
     left join users u on u.id = g.user_id
     left join rsvps r on r.guest_id = g.id
     order by g.created_at desc`,
  );
  res.json({ guests: rows });
});

router.get('/activity', async (req, res) => {
  const role = ['admin', 'customer', 'guest'].includes(req.query.role) ? req.query.role : null;
  const rows = await query(
    `select a.id, a.actor_name, a.actor_role, a.action, a.message, a.created_at, e.title as event_title, e.id as event_id
     from activity a left join events e on e.id = a.event_id
     where ($1::text is null or a.actor_role = $1)
     order by a.created_at desc limit 300`,
    [role],
  );
  res.json({ activity: rows });
});

/* ---------- media ---------- */

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

router.get('/media', async (_req, res) => {
  const rows = await query(
    `select m.*, e.title as event_title from media m left join events e on e.id = m.event_id order by m.created_at desc`,
  );
  res.json({ media: rows });
});

router.post('/media', upload.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose an image to upload');
  const eventId = req.body.eventId || null;
  if (eventId) assertUuid(eventId);
  const saved = await saveImage(req.file.buffer);
  const media = await one(
    `insert into media (event_id, url, storage_key, file_name, mime_type, size, uploaded_by)
     values ($1, $2, $3, $4, $5, $6, $7) returning *`,
    [eventId, saved.url, saved.key, req.file.originalname.slice(0, 200), saved.mime, req.file.size, req.user.id],
  );
  res.status(201).json({ media });
});

router.delete('/media/:id', async (req, res) => {
  assertUuid(req.params.id);
  const media = await one('delete from media where id = $1 returning storage_key', [req.params.id]);
  if (media) await deleteImage(media.storage_key);
  res.status(204).end();
});

export default router;
