import express from 'express';
import multer from 'multer';
import { logActivity } from '../activity.js';
import { requireRole } from '../auth.js';
import { one, query } from '../db.js';
import { cleanDetails, cleanTheme, fieldsOf } from '../details.js';
import { findEventFor, insightsRouter, publicLink } from '../insights.js';
import { saveImage } from '../storage.js';
import { HttpError, assertUuid } from '../util.js';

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

/* ---------- photos: customers add their own pictures (couple, groom, bride, background, album) ---------- */

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });

async function photoContext(user, eventId) {
  const event = await findEventFor(user, eventId);
  const t = await one('select field_schema from templates where id = $1', [event.template_id]);
  const fields = fieldsOf(t.field_schema).filter((f) => f.type === 'image' || f.type === 'images');
  return { event, fields };
}

const photoList = (event, fields) => fields.map((f) => ({ key: f.key, label: f.label, type: f.type, value: event.details[f.key] ?? (f.type === 'images' ? [] : '') }));

async function saveDetails(event, details) {
  await query('update events set details = $1::jsonb, updated_at = now() where id = $2', [JSON.stringify(details), event.id]);
}

router.get('/events/:id/photos', async (req, res) => {
  const { event, fields } = await photoContext(req.user, req.params.id);
  res.json({ photos: photoList(event, fields) });
});

router.post('/events/:id/photos/:key', upload.single('file'), async (req, res) => {
  const { event, fields } = await photoContext(req.user, req.params.id);
  const field = fields.find((f) => f.key === req.params.key);
  if (!field) throw new HttpError(404, 'This design has no picture called that');
  if (!req.file) throw new HttpError(400, 'Choose an image to upload');
  const saved = await saveImage(req.file.buffer);
  await query(
    `insert into media (event_id, url, storage_key, file_name, mime_type, size, uploaded_by) values ($1, $2, $3, $4, $5, $6, $7)`,
    [event.id, saved.url, saved.key, req.file.originalname.slice(0, 200), saved.mime, req.file.size, req.user.id],
  );
  const details = { ...event.details };
  if (field.type === 'images') {
    const list = Array.isArray(details[field.key]) ? details[field.key] : [];
    if (list.length >= 24) throw new HttpError(400, 'You can add up to 24 photos');
    details[field.key] = [...list, saved.url];
  } else {
    details[field.key] = saved.url;
  }
  await saveDetails(event, details);
  await logActivity({ actor: req.user, action: 'invitation', eventId: event.id, message: `${req.user.name} uploaded a picture: ${field.label.split(' (')[0].split(',')[0]}` });
  event.details = details;
  res.status(201).json({ photos: photoList(event, fields) });
});

router.delete('/events/:id/photos/:key', async (req, res) => {
  const { event, fields } = await photoContext(req.user, req.params.id);
  const field = fields.find((f) => f.key === req.params.key);
  if (!field) throw new HttpError(404, 'This design has no picture called that');
  const details = { ...event.details };
  if (field.type === 'images') {
    const url = String(req.query.url || '');
    details[field.key] = (details[field.key] || []).filter((u) => u !== url);
  } else {
    details[field.key] = '';
  }
  await saveDetails(event, details);
  await logActivity({ actor: req.user, action: 'invitation', eventId: event.id, message: `${req.user.name} removed a picture: ${field.label.split(' (')[0].split(',')[0]}` });
  event.details = details;
  res.json({ photos: photoList(event, fields) });
});

/* ---------- design: customers choose between the designs available for their event type ---------- */

router.get('/events/:id/designs', async (req, res) => {
  const event = await findEventFor(req.user, req.params.id);
  const designs = await query(
    `select id, key, name, description, default_theme, default_details from templates where category = $1 and (is_active or id = $2) order by created_at, name`,
    [event.category, event.template_id],
  );
  res.json({ current: event.template_id, designs });
});

router.patch('/events/:id/design', async (req, res) => {
  const event = await findEventFor(req.user, req.params.id);
  const templateId = assertUuid(String(req.body?.templateId || ''));
  const t = await one('select * from templates where id = $1 and category = $2 and is_active', [templateId, event.category]);
  if (!t) throw new HttpError(400, 'Choose one of the designs for this event type');
  // keep everything the customer already has; fill anything new (e.g. sample photos) from the design
  const merged = {};
  for (const f of fieldsOf(t.field_schema)) {
    const v = event.details[f.key];
    const empty = v == null || v === '' || (Array.isArray(v) && !v.length);
    merged[f.key] = empty ? t.default_details[f.key] : v;
  }
  const details = cleanDetails(t.field_schema, merged);
  await query('update events set template_id = $1, details = $2::jsonb, theme = $3::jsonb, updated_at = now() where id = $4',
    [t.id, JSON.stringify(details), JSON.stringify(t.default_theme), event.id]);
  await logActivity({ actor: req.user, action: 'invitation', eventId: event.id, message: `${req.user.name} changed the design to ${t.name}` });
  res.json({ event: await findEventFor(req.user, event.id) });
});

/* ---------- details: customers edit names, dates, venue, schedule and colours themselves ---------- */

const isImage = (f) => f.type === 'image' || f.type === 'images';

router.get('/events/:id/form', async (req, res) => {
  const event = await findEventFor(req.user, req.params.id);
  const t = await one('select field_schema, default_theme from templates where id = $1', [event.template_id]);
  res.json({ event, schema: t.field_schema, defaultTheme: t.default_theme });
});

router.patch('/events/:id/details', async (req, res) => {
  const event = await findEventFor(req.user, req.params.id);
  const body = req.body || {};
  if (typeof body.details !== 'object' || body.details === null || Array.isArray(body.details)) {
    throw new HttpError(400, 'details: send the invitation details');
  }
  const t = await one('select field_schema, default_theme from templates where id = $1', [event.template_id]);
  // photos are managed in the Photos tab, so keep the current ones whatever is sent here
  const incoming = { ...body.details };
  for (const f of fieldsOf(t.field_schema).filter(isImage)) incoming[f.key] = event.details[f.key];
  const details = cleanDetails(t.field_schema, incoming, { requireAll: event.status === 'published' });
  const theme = cleanTheme(t.default_theme, body.theme || event.theme);
  await query('update events set details = $1::jsonb, theme = $2::jsonb, updated_at = now() where id = $3',
    [JSON.stringify(details), JSON.stringify(theme), event.id]);
  await logActivity({ actor: req.user, action: 'invitation', eventId: event.id, message: `${req.user.name} updated the invitation details` });
  res.json({ event: await findEventFor(req.user, event.id) });
});

/* ---------- status: customers publish their invitation, or close replies ---------- */

router.patch('/events/:id/status', async (req, res) => {
  const event = await findEventFor(req.user, req.params.id);
  const status = String(req.body?.status || '');
  if (!['draft', 'published', 'closed'].includes(status)) throw new HttpError(400, 'status: choose draft, published or closed');
  if (status === 'published') {
    const t = await one('select field_schema from templates where id = $1', [event.template_id]);
    cleanDetails(t.field_schema, event.details, { requireAll: true }); // throws if something required is missing
  }
  await query('update events set status = $1, updated_at = now() where id = $2', [status, event.id]);
  const words = { published: 'published the invitation', closed: 'closed replies', draft: 'took the invitation offline' };
  await logActivity({ actor: req.user, action: 'invitation', eventId: event.id, message: `${req.user.name} ${words[status]}` });
  res.json({ event: await findEventFor(req.user, event.id) });
});

router.use('/events', insightsRouter());

export default router;
