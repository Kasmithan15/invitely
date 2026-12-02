// Browser-only stand-in for the Express API, used by the GitHub Pages demo build (VITE_DEMO).
// It implements the same endpoints with the same rules, storing data in localStorage,
// so the admin panel, customer portal and RSVPs can be tried without a server.
// Each visitor gets their own copy of the data; nothing is shared or sent anywhere.
import { FEATURED, TEMPLATES } from '../../../server/src/templates.js';

const KEY = 'invitely-demo-db-v9';
const SESSION = 'invitely-demo-session';

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => { throw new ApiError(status, message); };
const STATUS_TEXT = { attending: 'attending', maybe: 'maybe', declined: 'can’t come' };
const people = (n) => `${n} ${n === 1 ? 'person' : 'people'}`;
function log(db, { actor = null, name, role, action, eventId = null, message }) {
  db.activity.push({ id: uid(), actor_id: actor?.id || null, actor_name: name ?? actor?.name ?? '', actor_role: role || actor?.role || 'guest', action, event_id: eventId, message, created_at: now() });
}
function activityView(db, list) {
  return [...list].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 300)
    .map((a) => ({ ...a, event_title: db.events.find((e) => e.id === a.event_id)?.title || null }));
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const token = () => Math.random().toString(36).slice(2, 12);
const now = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);
const slugify = (t) => `${String(t).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'invitation'}-${Math.random().toString(16).slice(2, 7)}`;
const linkFor = (slug, t) => `${location.origin}${location.pathname}#/i/${slug}${t ? `?g=${t}` : ''}`;

/* ---------- storage ---------- */

function seed() {
  const db = { users: [], templates: [], events: [], guests: [], rsvps: [], media: [], activity: [] };
  db.users.push({ id: uid(), name: 'Site Admin', email: 'admin@example.com', phone: '', password: 'Admin@12345', role: 'admin', created_at: now() });
  const customer = { id: uid(), name: 'Demo Customer', email: 'demo@example.com', phone: '+1 555 555 0101', password: 'Demo@12345', role: 'customer', created_at: now() };
  db.users.push(customer);
  for (const t of TEMPLATES) db.templates.push({ ...t, id: uid(), is_active: t.active !== false, created_at: now() });
  const titles = { wedding: 'Aria & Samuel Wedding', birthday: 'Maya’s 30th Birthday', engagement: 'Leah & Omar Engagement', anniversary: 'Ruth & David 25th Anniversary', corporate: 'Future of Work Summit 2027' };
  const sample = [
    ['Priya Nair', 'attending', 2, 'Vegetarian', 'So happy for you both!'],
    ['Daniel Kim', 'attending', 1, '', ''],
    ['Fatima Hassan', 'attending', 3, 'Halal', 'Can’t wait!'],
    ['Lucas Silva', 'maybe', 2, '', 'Checking flights'],
    ['Mei Chen', 'declined', 0, '', 'Sorry to miss it, sending love'],
    ['Arjun Patel', 'attending', 2, 'Vegan', ''],
    ['Sofia Rossi', null],
  ];
  for (const t of db.templates.filter((x) => FEATURED.includes(x.key))) {
    const title = { 'wedding-carnival': 'Ishaan & Meera Wedding Carnival', 'wedding-royal': 'Aarav & Diya Royal Wedding' }[t.key] || titles[t.category];
    const ev = { id: uid(), customer_id: customer.id, template_id: t.id, title, slug: slugify(title), details: structuredClone(t.default_details), theme: { ...t.default_theme }, rsvp_deadline: null, status: 'published', created_at: now(), updated_at: now() };
    db.events.push(ev);
    sample.forEach(([name, status, size, dietary, message], i) => {
      const email = `${name.split(' ')[0].toLowerCase()}@example.com`;
      const g = { id: uid(), event_id: ev.id, name, email, phone: '', invite_token: token(), created_at: now() };
      db.guests.push(g);
      if (status) {
        const at = new Date(Date.now() - (12 - i * 2) * 864e5).toISOString();
        db.activity.push({ id: uid(), actor_id: null, actor_name: name, actor_role: 'guest', action: 'rsvp', event_id: ev.id, message: `${name} replied “${STATUS_TEXT[status]}”${size ? ` (${people(size)})` : ''}`, created_at: at });
        db.rsvps.push({ id: uid(), event_id: ev.id, guest_id: g.id, name, email, phone: '', status, party_size: size, dietary: dietary || null, message: message || null, created_at: at, updated_at: at });
      }
    });
  }
  return db;
}

let cache = null;
function load() {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY)); } catch { cache = null; }
  if (!cache) { cache = seed(); save(); }
  return cache;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { fail(507, 'The browser storage is full. Delete some images or reset the demo.'); }
}
export function resetDemo() {
  cache = seed();
  save();
  try { localStorage.removeItem(SESSION); } catch { /* ignore */ }
}

const session = {
  get() { try { return localStorage.getItem(SESSION); } catch { return null; } },
  set(id) { try { id ? localStorage.setItem(SESSION, id) : localStorage.removeItem(SESSION); } catch { /* ignore */ } },
};

/* ---------- helpers mirroring the server ---------- */

const publicUser = (u) => u && { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role };
function currentUser(db) { return db.users.find((u) => u.id === session.get()) || null; }
function requireRole(db, ...roles) {
  const u = currentUser(db);
  if (!u) fail(401, 'Please log in');
  if (!roles.includes(u.role)) fail(403, 'You do not have access to this');
  return u;
}
const fieldsOf = (schema) => schema.flatMap((g) => g.fields);
const SAFE_URL = /^(https?:\/\/|\/uploads\/|data:image\/|stock:[a-z0-9-]+$)/i;
function cleanDetails(schema, details = {}, publish) {
  const out = {};
  for (const f of fieldsOf(schema)) {
    let v = details[f.key];
    if (f.type === 'url' || f.type === 'image') v = typeof v === 'string' && SAFE_URL.test(v) ? v : '';
    else if (f.type === 'images') v = Array.isArray(v) ? v.filter((x) => typeof x === 'string' && SAFE_URL.test(x)) : [];
    else if (f.type === 'list') v = Array.isArray(v) ? v : [];
    else if (f.type === 'number') v = v === '' || v == null ? '' : Number(v);
    else v = v == null ? '' : String(v);
    out[f.key] = v;
    if (publish && f.required && (v === '' || v == null)) fail(400, `"${f.label}" is required before publishing`);
  }
  return out;
}
function eventView(db, e) {
  const t = db.templates.find((x) => x.id === e.template_id);
  const c = db.users.find((x) => x.id === e.customer_id);
  const rs = db.rsvps.filter((r) => r.event_id === e.id);
  return {
    ...e, template_key: t.key, template_name: t.name, category: t.category, customer_name: c?.name, customer_email: c?.email,
    responses: rs.length, headcount: rs.filter((r) => r.status === 'attending').reduce((n, r) => n + r.party_size, 0), link: linkFor(e.slug),
  };
}
function findEvent(db, user, id) {
  const e = db.events.find((x) => x.id === id && (user.role === 'admin' || x.customer_id === user.id));
  if (!e) fail(404, 'Event not found');
  return e;
}
function stats(db, eventId) {
  const rs = db.rsvps.filter((r) => r.event_id === eventId);
  const count = (s) => rs.filter((r) => r.status === s).length;
  const heads = (s) => rs.filter((r) => r.status === s).reduce((n, r) => n + r.party_size, 0);
  const guests = db.guests.filter((g) => g.event_id === eventId);
  const days = {};
  rs.forEach((r) => {
    const d = r.created_at.slice(0, 10);
    days[d] ??= { day: d, attending: 0, maybe: 0, declined: 0 };
    days[d][r.status] += 1;
  });
  return {
    attending: count('attending'), maybe: count('maybe'), declined: count('declined'), responses: rs.length,
    headcount: heads('attending'), maybe_headcount: heads('maybe'), invited: guests.length,
    pending: guests.filter((g) => !rs.some((r) => r.guest_id === g.id)).length,
    byDay: Object.values(days).sort((a, b) => a.day.localeCompare(b.day)),
  };
}
const csvCell = (v) => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

async function resizeImage(file) {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) fail(400, 'Only JPEG, PNG, GIF or WebP images can be uploaded');
  if (file.size > 5 * 1024 * 1024) fail(400, 'Images must be 5 MB or smaller');
  const bitmap = await createImageBitmap(file);
  const keepAlpha = file.type !== 'image/jpeg';
  const scale = Math.min(1, (keepAlpha ? 900 : 1200) / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  // WebP keeps transparent backgrounds (browsers without WebP encoding fall back to PNG)
  return keepAlpha ? canvas.toDataURL('image/webp', 0.85) : canvas.toDataURL('image/jpeg', 0.82);
}

/* ---------- endpoints ---------- */

function insights(db, user, rest, method, body) {
  const [id, sub, guestId] = rest;
  const e = findEvent(db, user, id);
  if (!sub && method === 'GET') return { event: eventView(db, e), stats: stats(db, e.id) };
  if (sub === 'rsvps' && method === 'GET') {
    return { rsvps: db.rsvps.filter((r) => r.event_id === e.id).sort((a, b) => b.updated_at.localeCompare(a.updated_at)) };
  }
  if (sub === 'rsvps.csv') {
    const head = ['Name', 'Email', 'Phone', 'Response', 'People', 'Dietary needs', 'Message', 'Replied at'];
    const rows = db.rsvps.filter((r) => r.event_id === e.id).map((x) => [x.name, x.email, x.phone, x.status, x.party_size, x.dietary, x.message, x.updated_at].map(csvCell).join(','));
    return { __csv: [head.map(csvCell).join(','), ...rows].join('\r\n'), filename: `${e.slug}-responses.csv` };
  }
  if (sub === 'guests' && method === 'GET') {
    return {
      guests: db.guests.filter((g) => g.event_id === e.id).reverse().map((g) => {
        const r = db.rsvps.find((x) => x.guest_id === g.id);
        return { ...g, rsvp_status: r?.status || null, party_size: r?.party_size ?? null, link: linkFor(e.slug, g.invite_token) };
      }),
    };
  }
  if (sub === 'guests' && method === 'POST') {
    const name = String(body.name || '').trim();
    if (!name) fail(400, 'name: Required');
    if (body.email && !isEmail(body.email)) fail(400, 'email: Invalid email');
    const g = { id: uid(), event_id: e.id, name, email: body.email || null, phone: body.phone || null, invite_token: token(), created_at: now() };
    db.guests.push(g);
    save();
    return { guest: { ...g, link: linkFor(e.slug, g.invite_token) } };
  }
  if (sub === 'guests' && method === 'DELETE') {
    db.guests = db.guests.filter((g) => !(g.id === guestId && g.event_id === e.id));
    db.rsvps.forEach((r) => { if (r.guest_id === guestId) r.guest_id = null; });
    save();
    return null;
  }
  fail(404, 'Not found');
}

function admin(db, parts, method, body, query = new URLSearchParams()) {
  const user = requireRole(db, 'admin');
  const [res, id, sub] = parts;

  if (res === 'stats') {
    const rs = db.rsvps;
    return {
      counts: {
        customers: db.users.filter((u) => u.role === 'customer').length, events: db.events.length,
        published: db.events.filter((e) => e.status === 'published').length, responses: rs.length,
        headcount: rs.filter((r) => r.status === 'attending').reduce((n, r) => n + r.party_size, 0), media: db.media.length,
        guests: db.guests.length,
      },
      byCategory: [...new Set(db.templates.map((t) => t.category))].sort().map((c) => ({ category: c, events: db.events.filter((e) => db.templates.find((t) => t.id === e.template_id)?.category === c).length })),
      recent: [...rs].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 8).map((r) => ({ ...r, event_title: db.events.find((e) => e.id === r.event_id)?.title })),
    };
  }

  if (res === 'guests' && method === 'GET') {
    return {
      guests: [...db.guests].reverse().map((g) => {
        const e = db.events.find((x) => x.id === g.event_id);
        const r = db.rsvps.find((x) => x.guest_id === g.id);
        return { ...g, event_title: e?.title, event_id: g.event_id, customer_name: db.users.find((u) => u.id === e?.customer_id)?.name, rsvp_status: r?.status || null, party_size: r?.party_size ?? null };
      }),
    };
  }
  if (res === 'activity') {
    const role = query.get('role');
    return { activity: activityView(db, db.activity.filter((a) => !role || a.actor_role === role)) };
  }

  if (res === 'customers') {
    if (method === 'GET') {
      return { customers: db.users.filter((u) => u.role === 'customer').reverse().map((u) => ({ ...publicUser(u), created_at: u.created_at, event_count: db.events.filter((e) => e.customer_id === u.id).length })) };
    }
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    if (method !== 'DELETE') {
      if (!name) fail(400, 'name: Required');
      if (!isEmail(email)) fail(400, 'email: Invalid email');
      if (body.password && body.password.length < 8) fail(400, 'password: must be at least 8 characters');
      if (db.users.some((u) => u.email === email && u.id !== id)) fail(409, 'That email is already registered');
    }
    if (method === 'POST') {
      if (!body.password) fail(400, 'password: an initial password is required');
      const c = { id: uid(), name, email, phone: body.phone || '', password: body.password, role: 'customer', created_at: now() };
      db.users.push(c);
      log(db, { actor: user, action: 'customer', message: `Admin added customer ${c.name} (${c.email})` });
      save();
      return { customer: publicUser(c) };
    }
    const c = db.users.find((u) => u.id === id && u.role === 'customer');
    if (!c) fail(404, 'Customer not found');
    if (method === 'PATCH') {
      Object.assign(c, { name, email, phone: body.phone || '' }, body.password ? { password: body.password } : {});
      save();
      return { customer: publicUser(c) };
    }
    if (method === 'DELETE') {
      const evIds = db.events.filter((e) => e.customer_id === id).map((e) => e.id);
      db.users = db.users.filter((u) => u.id !== id);
      db.events = db.events.filter((e) => e.customer_id !== id);
      db.guests = db.guests.filter((g) => !evIds.includes(g.event_id));
      db.rsvps = db.rsvps.filter((r) => !evIds.includes(r.event_id));
      save();
      return null;
    }
  }

  if (res === 'templates') {
    if (method === 'GET') return { templates: db.templates.map((t) => ({ ...t, usage_count: db.events.filter((e) => e.template_id === t.id).length })) };
    const t = db.templates.find((x) => x.id === id);
    if (!t) fail(404, 'Template not found');
    ['name', 'description', 'is_active'].forEach((k) => { if (body[k] !== undefined) t[k] = body[k]; });
    save();
    return { template: t };
  }

  if (res === 'events') {
    if (!id && method === 'GET') return { events: [...db.events].reverse().map((e) => eventView(db, e)) };
    if (id && (sub === 'rsvps' || sub === 'rsvps.csv' || sub === 'guests' || (!sub && method === 'GET'))) return insights(db, user, parts.slice(1), method, body);
    const prepare = () => {
      if (!String(body.title || '').trim()) fail(400, 'title: Required');
      const customer = db.users.find((u) => u.id === body.customerId && u.role === 'customer');
      if (!customer) fail(400, 'customerId: choose an existing customer');
      const t = db.templates.find((x) => x.id === body.templateId);
      if (!t) fail(400, 'templateId: choose an existing design');
      const theme = Object.fromEntries(Object.keys(t.default_theme).map((k) => [k, /^#[0-9a-f]{6}$/i.test(body.theme?.[k] || '') ? body.theme[k] : t.default_theme[k]]));
      return {
        customer_id: customer.id, template_id: t.id, title: body.title.trim(), status: body.status || 'draft',
        details: cleanDetails(t.field_schema, body.details, body.status === 'published'), theme, rsvp_deadline: body.rsvpDeadline || null, updated_at: now(),
      };
    };
    if (!id && method === 'POST') {
      const data = prepare();
      const e = { id: uid(), slug: slugify(data.title), created_at: now(), ...data };
      db.events.push(e);
      log(db, { actor: user, action: 'invitation', eventId: e.id, message: `Admin created “${e.title}” (${e.status})` });
      save();
      return { event: eventView(db, e) };
    }
    const e = findEvent(db, user, id);
    if (method === 'PATCH') {
      Object.assign(e, prepare());
      log(db, { actor: user, action: 'invitation', eventId: e.id, message: `Admin updated “${e.title}” (${e.status})` });
      save();
      return { event: eventView(db, e) };
    }
    if (sub === 'duplicate') {
      const copy = { ...structuredClone(e), id: uid(), title: `${e.title} (copy)`, slug: slugify(e.title), status: 'draft', created_at: now(), updated_at: now() };
      db.events.push(copy);
      save();
      return { event: eventView(db, copy) };
    }
    if (method === 'DELETE') {
      db.events = db.events.filter((x) => x.id !== id);
      db.guests = db.guests.filter((g) => g.event_id !== id);
      db.rsvps = db.rsvps.filter((r) => r.event_id !== id);
      db.activity = db.activity.filter((a) => a.event_id !== id);
      save();
      return null;
    }
  }

  if (res === 'media') {
    if (method === 'GET') return { media: [...db.media].reverse().map((m) => ({ ...m, event_title: db.events.find((e) => e.id === m.event_id)?.title })) };
    if (method === 'DELETE') {
      db.media = db.media.filter((m) => m.id !== id);
      save();
      return null;
    }
  }
  fail(404, 'Not found');
}

function customer(db, parts, method, body, query = new URLSearchParams()) {
  const user = requireRole(db, 'customer');
  if (parts[0] === 'activity') {
    const mine = new Set(db.events.filter((e) => e.customer_id === user.id).map((e) => e.id));
    return { activity: activityView(db, db.activity.filter((a) => mine.has(a.event_id))).slice(0, 200) };
  }
  if (parts[0] === 'events' && parts[2] === 'designs') {
    const e = findEvent(db, user, parts[1]);
    const cat = db.templates.find((x) => x.id === e.template_id).category;
    return { current: e.template_id, designs: db.templates.filter((x) => x.category === cat && (x.is_active || x.id === e.template_id)).map(({ id, key, name, description, default_theme, default_details }) => ({ id, key, name, description, default_theme, default_details })) };
  }
  if (parts[0] === 'events' && parts[2] === 'design' && method === 'PATCH') {
    const e = findEvent(db, user, parts[1]);
    const cat = db.templates.find((x) => x.id === e.template_id).category;
    const t = db.templates.find((x) => x.id === body.templateId && x.category === cat && x.is_active);
    if (!t) fail(400, 'Choose one of the designs for this event type');
    const merged = {};
    for (const f of fieldsOf(t.field_schema)) {
      const v = e.details[f.key];
      merged[f.key] = v == null || v === '' || (Array.isArray(v) && !v.length) ? structuredClone(t.default_details[f.key]) : v;
    }
    Object.assign(e, { template_id: t.id, details: cleanDetails(t.field_schema, merged), theme: { ...t.default_theme }, updated_at: now() });
    log(db, { actor: user, action: 'invitation', eventId: e.id, message: `${user.name} changed the design to ${t.name}` });
    save();
    return { event: eventView(db, e) };
  }
  if (parts[0] === 'events' && parts[2] === 'status' && method === 'PATCH') {
    const e = findEvent(db, user, parts[1]);
    if (!['draft', 'published', 'closed'].includes(body.status)) fail(400, 'status: choose draft, published or closed');
    if (body.status === 'published') cleanDetails(db.templates.find((x) => x.id === e.template_id).field_schema, e.details, true);
    e.status = body.status;
    e.updated_at = now();
    const words = { published: 'published the invitation', closed: 'closed replies', draft: 'took the invitation offline' };
    log(db, { actor: user, action: 'invitation', eventId: e.id, message: `${user.name} ${words[body.status]}` });
    save();
    return { event: eventView(db, e) };
  }
  if (parts[0] === 'events' && parts[2] === 'form') {
    const e = findEvent(db, user, parts[1]);
    const t = db.templates.find((x) => x.id === e.template_id);
    return { event: eventView(db, e), schema: t.field_schema, defaultTheme: t.default_theme };
  }
  if (parts[0] === 'events' && parts[2] === 'details' && method === 'PATCH') {
    const e = findEvent(db, user, parts[1]);
    const t = db.templates.find((x) => x.id === e.template_id);
    if (!body.details || typeof body.details !== 'object') fail(400, 'details: send the invitation details');
    const incoming = { ...body.details };
    for (const f of fieldsOf(t.field_schema).filter((f2) => f2.type === 'image' || f2.type === 'images')) incoming[f.key] = e.details[f.key];
    e.details = cleanDetails(t.field_schema, incoming, e.status === 'published');
    e.theme = Object.fromEntries(Object.keys(t.default_theme).map((k) => [k, /^#[0-9a-f]{6}$/i.test(body.theme?.[k] || '') ? body.theme[k] : (e.theme[k] || t.default_theme[k])]));
    e.updated_at = now();
    log(db, { actor: user, action: 'invitation', eventId: e.id, message: `${user.name} updated the invitation details` });
    save();
    return { event: eventView(db, e) };
  }
  if (parts[0] === 'events' && parts[2] === 'photos') {
    const e = findEvent(db, user, parts[1]);
    const t = db.templates.find((x) => x.id === e.template_id);
    const fields = fieldsOf(t.field_schema).filter((f) => f.type === 'image' || f.type === 'images');
    const list = () => ({ photos: fields.map((f) => ({ key: f.key, label: f.label, type: f.type, value: e.details[f.key] ?? (f.type === 'images' ? [] : '') })) });
    if (!parts[3]) return list();
    const field = fields.find((f) => f.key === parts[3]);
    if (!field) fail(404, 'This design has no picture called that');
    if (method === 'DELETE') {
      e.details[field.key] = field.type === 'images' ? (e.details[field.key] || []).filter((u) => u !== query.get('url')) : '';
      log(db, { actor: user, action: 'invitation', eventId: e.id, message: `${user.name} removed a picture: ${field.label.split(' (')[0].split(',')[0]}` });
      save();
      return list();
    }
    return { __upload: { e, field, list, user } };
  }
  if (parts[0] !== 'events') fail(404, 'Not found');
  if (!parts[1]) {
    return {
      events: db.events.filter((e) => e.customer_id === user.id).reverse().map((e) => {
        const v = eventView(db, e);
        return { ...v, date: e.details.date, attending: db.rsvps.filter((r) => r.event_id === e.id && r.status === 'attending').length };
      }),
    };
  }
  return insights(db, user, parts.slice(1), method, body);
}

function publicApi(db, parts, method, body, query) {
  if (parts[0] === 'templates') return { templates: db.templates.filter((t) => t.is_active) };
  if (parts[0] !== 'invitations') fail(404, 'Not found');
  const e = db.events.find((x) => x.slug === parts[1] && x.status !== 'draft');
  if (!e) fail(404, 'This invitation does not exist or is not published yet');
  const t = db.templates.find((x) => x.id === e.template_id);
  const open = e.status !== 'closed' && !(e.rsvp_deadline && today() > e.rsvp_deadline);
  const guest = query.get('g') ? db.guests.find((g) => g.event_id === e.id && g.invite_token === query.get('g')) : null;
  if (method === 'GET') {
    const r = guest && db.rsvps.find((x) => x.guest_id === guest.id);
    return {
      event: { title: e.title, slug: e.slug, details: e.details, theme: e.theme, rsvp_deadline: e.rsvp_deadline, status: e.status, template_key: t.key, category: t.category, rsvpOpen: open },
      guest: guest ? { name: guest.name, email: guest.email, phone: guest.phone } : null,
      rsvp: r ? { status: r.status, party_size: r.party_size, dietary: r.dietary, message: r.message } : null,
    };
  }
  if (!open) fail(403, 'Replies for this invitation are closed');
  const name = String(body.name || '').trim();
  if (!name) fail(400, 'name: Please tell us your name');
  if (!['attending', 'declined', 'maybe'].includes(body.status)) fail(400, 'status: Invalid option');
  const email = String(body.email || '').trim().toLowerCase();
  if (email && !isEmail(email)) fail(400, 'email: Please enter a valid email');
  if (body.website) fail(400, 'Spam check failed');
  const g = body.guestToken ? db.guests.find((x) => x.event_id === e.id && x.invite_token === body.guestToken) : null;
  if (g) {
    const changed = [];
    if (name !== g.name) changed.push(`name to ${name}`);
    if (email && email !== (g.email || '').toLowerCase()) changed.push(`email to ${email}`);
    if (body.phone && body.phone !== g.phone) changed.push(`phone to ${body.phone}`);
    if (changed.length) {
      log(db, { name, role: 'guest', action: 'profile', eventId: e.id, message: `${g.name} updated their details: ${changed.join(', ')}` });
      Object.assign(g, { name, email: email || g.email, phone: body.phone || g.phone });
    }
  }
  let r = g ? db.rsvps.find((x) => x.guest_id === g.id) : email ? db.rsvps.find((x) => x.event_id === e.id && !x.guest_id && (x.email || '').toLowerCase() === email) : null;
  const values = { name, email: email || null, phone: body.phone || null, status: body.status, party_size: body.status === 'declined' ? 0 : Math.min(20, Math.max(1, Number(body.partySize) || 1)), dietary: body.dietary || null, message: body.message || null, updated_at: now() };
  const updated = Boolean(r);
  if (r) Object.assign(r, values);
  else { r = { id: uid(), event_id: e.id, guest_id: g?.id || null, created_at: now(), ...values }; db.rsvps.push(r); }
  log(db, { name, role: 'guest', action: 'rsvp', eventId: e.id, message: `${name} ${updated ? 'changed their reply to' : 'replied'} “${STATUS_TEXT[values.status]}”${values.party_size ? ` (${people(values.party_size)})` : ''}` });
  save();
  return { ok: true, updated, rsvp: { status: r.status, party_size: r.party_size } };
}

export async function handle(method, url, body) {
  const db = load();
  const u = new URL(url, 'http://demo');
  const parts = u.pathname.split('/').filter(Boolean);
  const area = parts.shift();
  await new Promise((r) => setTimeout(r, 120)); // feel like a network call

  if (area === 'auth') {
    if (parts[0] === 'me') return { user: publicUser(currentUser(db)) };
    if (parts[0] === 'logout') { session.set(null); return { ok: true }; }
    if (parts[0] === 'login') {
      const user = db.users.find((x) => x.email === String(body.email || '').trim().toLowerCase());
      if (!user || user.password !== body.password) fail(401, 'Email or password is incorrect');
      session.set(user.id);
      log(db, { actor: user, action: 'login', message: `${user.name} logged in (${user.role})` });
      save();
      return { user: publicUser(user) };
    }
    if (parts[0] === 'profile') {
      const user = requireRole(db, 'admin', 'customer');
      const name = String(body.name || '').trim();
      if (!name) fail(400, 'name: Please enter your name');
      user.name = name;
      user.phone = body.phone || '';
        log(db, { actor: user, action: 'profile', message: `${name} updated their profile` });
      save();
      return { user: publicUser(user) };
    }
    if (parts[0] === 'password') {
      const user = requireRole(db, 'admin', 'customer');
      if (user.password !== body.currentPassword) fail(400, 'Current password is incorrect');
      if (String(body.newPassword || '').length < 8) fail(400, 'newPassword: must be at least 8 characters');
      user.password = body.newPassword;
      save();
      return { ok: true };
    }
  }
  if (area === 'admin' && parts[0] === 'media' && method === 'POST') {
    requireRole(db, 'admin');
    const file = body.get('file');
    if (!file) fail(400, 'Choose an image to upload');
    const url2 = await resizeImage(file);
    const m = { id: uid(), event_id: body.get('eventId') || null, url: url2, storage_key: '', file_name: file.name, mime_type: url2.slice(5, url2.indexOf(';')), size: Math.round(url2.length * 0.75), uploaded_by: currentUser(db).id, created_at: now() };
    db.media.push(m);
    save();
    return { media: m };
  }
  if (area === 'admin') return admin(db, parts, method, body, u.searchParams);
  if (area === 'me') {
    const r = customer(db, parts, method, body, u.searchParams);
    if (r?.__upload) {
      const { e, field, list, user } = r.__upload;
      const file = body.get('file');
      if (!file) fail(400, 'Choose an image to upload');
      const dataUrl = await resizeImage(file);
      db.media.push({ id: uid(), event_id: e.id, url: dataUrl, storage_key: '', file_name: file.name, mime_type: dataUrl.slice(5, dataUrl.indexOf(';')), size: Math.round(dataUrl.length * 0.75), uploaded_by: user.id, created_at: now() });
      e.details[field.key] = field.type === 'images' ? [...(e.details[field.key] || []), dataUrl] : dataUrl;
      log(db, { actor: user, action: 'invitation', eventId: e.id, message: `${user.name} uploaded a picture: ${field.label.split(' (')[0].split(',')[0]}` });
      save();
      return list();
    }
    return r;
  }
  if (area === 'public') return publicApi(db, parts, method, body, u.searchParams);
  fail(404, 'Not found');
}
