import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, initDb } from '../src/db.js';
import { seed } from '../src/seed.js';

let app;
let admin;
const ids = {};

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

async function login(email, password) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  return agent;
}

beforeAll(async () => {
  await initDb();
  await seed();
  app = createApp();
  admin = await login('admin@example.com', 'Admin@12345');
});

afterAll(closeDb);

describe('authentication', () => {
  it('rejects a wrong password with a generic message', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'nope' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Email or password is incorrect');
  });

  it('sets an httpOnly session cookie', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'Admin@12345' });
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/);
  });

  it('blocks portals for anonymous users', async () => {
    expect((await request(app).get('/api/admin/customers')).status).toBe(401);
    expect((await request(app).get('/api/me/events')).status).toBe(401);
  });

  it('blocks cross-site changes', async () => {
    const res = await request(app).post('/api/auth/logout').set('Origin', 'https://evil.example');
    expect(res.status).toBe(403);
  });
});

describe('admin manages customers, designs and events', () => {
  it('has at least four designs for every event type', async () => {
    const res = await admin.get('/api/admin/templates');
    expect(res.status).toBe(200);
    const perType = {};
    for (const t of res.body.templates) perType[t.category] = (perType[t.category] || 0) + 1;
    expect(Object.keys(perType).sort()).toEqual(['anniversary', 'birthday', 'corporate', 'engagement', 'wedding']);
    for (const n of Object.values(perType)) expect(n).toBeGreaterThanOrEqual(4);
    ids.wedding = res.body.templates.find((t) => t.key === 'wedding-garland').id;
  });

  it('creates two customers', async () => {
    for (const key of ['a', 'b']) {
      const res = await admin.post('/api/admin/customers').send({ name: `Customer ${key}`, email: `${key}@test.com`, password: 'Password1!' });
      expect(res.status).toBe(201);
      ids[key] = res.body.customer.id;
    }
    const dup = await admin.post('/api/admin/customers').send({ name: 'Dup', email: 'a@test.com', password: 'Password1!' });
    expect(dup.status).toBe(409);
  });

  it('reuses the same design for both customers with different details', async () => {
    for (const key of ['a', 'b']) {
      const res = await admin.post('/api/admin/events').send({
        customerId: ids[key],
        templateId: ids.wedding,
        title: `Wedding ${key}`,
        status: 'published',
        details: { partner1: `P1-${key}`, partner2: `P2-${key}`, date: '2030-06-01', unknownField: 'dropped', mapUrl: 'javascript:alert(1)' },
      });
      expect(res.status).toBe(201);
      expect(res.body.event.details.partner1).toBe(`P1-${key}`);
      expect(res.body.event.details.unknownField).toBeUndefined();
      expect(res.body.event.details.mapUrl).toBe('');
      ids[`event_${key}`] = res.body.event.id;
      ids[`slug_${key}`] = res.body.event.slug;
    }
    expect(ids.slug_a).not.toBe(ids.slug_b);
  });

  it('refuses to publish without required fields', async () => {
    const res = await admin.post('/api/admin/events').send({ customerId: ids.a, templateId: ids.wedding, title: 'Empty', status: 'published', details: {} });
    expect(res.status).toBe(400);
  });

  it('uploads images and rejects non-images', async () => {
    const ok = await admin.post('/api/admin/media').attach('file', PNG, 'dot.png');
    expect(ok.status).toBe(201);
    expect(ok.body.media.url).toMatch(/^\/uploads\/.+\.png$/);
    const bad = await admin.post('/api/admin/media').attach('file', Buffer.from('<svg onload=alert(1)>'), 'x.png');
    expect(bad.status).toBe(400);
    await admin.delete(`/api/admin/media/${ok.body.media.id}`).expect(204);
  });
});

describe('guests RSVP through the unique link', () => {
  it('shows a published invitation without internal ids', async () => {
    const res = await request(app).get(`/api/public/invitations/${ids.slug_a}`);
    expect(res.status).toBe(200);
    expect(res.body.event.template_key).toBe('wedding-garland');
    expect(res.body.event.id).toBeUndefined();
  });

  it('hides drafts', async () => {
    const draft = await admin.post('/api/admin/events').send({ customerId: ids.a, templateId: ids.wedding, title: 'Draft', details: {} });
    expect((await request(app).get(`/api/public/invitations/${draft.body.event.slug}`)).status).toBe(404);
  });

  it('validates replies', async () => {
    const res = await request(app).post(`/api/public/invitations/${ids.slug_a}/rsvp`).send({ name: '', status: 'attending' });
    expect(res.status).toBe(400);
    const bad = await request(app).post(`/api/public/invitations/${ids.slug_a}/rsvp`).send({ name: 'X', status: 'party' });
    expect(bad.status).toBe(400);
  });

  it('records a reply and updates it when the same email replies again', async () => {
    const url = `/api/public/invitations/${ids.slug_a}/rsvp`;
    const first = await request(app).post(url).send({ name: 'Guest One', email: 'one@x.com', status: 'attending', partySize: 3 });
    expect(first.status).toBe(201);
    const again = await request(app).post(url).send({ name: 'Guest One', email: 'ONE@x.com', status: 'declined' });
    expect(again.status).toBe(200);
    expect(again.body.rsvp.party_size).toBe(0);
    await request(app).post(url).send({ name: 'Guest Two', status: 'attending', partySize: 2 }).expect(201);
  });

  it('ties replies to personal guest links', async () => {
    const a = await login('a@test.com', 'Password1!');
    const g = await a.post(`/api/me/events/${ids.event_a}/guests`).send({ name: 'Named Guest' });
    expect(g.status).toBe(201);
    const token = new URL(g.body.guest.link).searchParams.get('g');
    const view = await request(app).get(`/api/public/invitations/${ids.slug_a}?g=${token}`);
    expect(view.body.guest.name).toBe('Named Guest');
    await request(app).post(`/api/public/invitations/${ids.slug_a}/rsvp`).send({ name: 'Named Guest', status: 'maybe', partySize: 2, guestToken: token }).expect(201);
    await request(app).post(`/api/public/invitations/${ids.slug_a}/rsvp`).send({ name: 'Named Guest', status: 'attending', partySize: 2, guestToken: token }).expect(200);
  });

  it('closes replies after the deadline', async () => {
    const ev = await admin.get(`/api/admin/events/${ids.event_b}`);
    const e = ev.body.event;
    await admin.patch(`/api/admin/events/${e.id}`).send({
      customerId: e.customer_id, templateId: e.template_id, title: e.title, details: e.details, theme: e.theme, status: 'published', rsvpDeadline: '2000-01-01',
    }).expect(200);
    const res = await request(app).post(`/api/public/invitations/${ids.slug_b}/rsvp`).send({ name: 'Late', status: 'attending' });
    expect(res.status).toBe(403);
  });
});

describe('customer portal isolation and statistics', () => {
  it('counts responses and headcount correctly', async () => {
    const a = await login('a@test.com', 'Password1!');
    const res = await a.get(`/api/me/events/${ids.event_a}`);
    expect(res.status).toBe(200);
    expect(res.body.stats).toMatchObject({ responses: 3, attending: 2, declined: 1, maybe: 0, headcount: 4, invited: 1, pending: 0 });
  });

  it('never shows one customer another customer’s event', async () => {
    const b = await login('b@test.com', 'Password1!');
    expect((await b.get(`/api/me/events/${ids.event_a}`)).status).toBe(404);
    expect((await b.get(`/api/me/events/${ids.event_a}/rsvps`)).status).toBe(404);
    expect((await b.get(`/api/me/events/${ids.event_a}/rsvps.csv`)).status).toBe(404);
    expect((await b.post(`/api/me/events/${ids.event_a}/guests`).send({ name: 'x' })).status).toBe(404);
    const list = await b.get('/api/me/events');
    expect(list.body.events.map((e) => e.id)).toEqual([ids.event_b]);
  });

  it('does not let customers into the admin API', async () => {
    const b = await login('b@test.com', 'Password1!');
    expect((await b.get('/api/admin/customers')).status).toBe(403);
  });

  it('exports CSV with formula injection neutralised', async () => {
    await request(app).post(`/api/public/invitations/${ids.slug_a}/rsvp`).send({ name: '=HYPERLINK("x")', status: 'attending' }).expect(201);
    const a = await login('a@test.com', 'Password1!');
    const res = await a.get(`/api/me/events/${ids.event_a}/rsvps.csv`);
    expect(res.status).toBe(200);
    expect(res.text).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it('lets a customer change their password', async () => {
    const a = await login('a@test.com', 'Password1!');
    await a.post('/api/auth/password').send({ currentPassword: 'wrong', newPassword: 'NewPassword1!' }).expect(400);
    await a.post('/api/auth/password').send({ currentPassword: 'Password1!', newPassword: 'NewPassword1!' }).expect(200);
    await login('a@test.com', 'NewPassword1!');
  });
});

describe('guest detail updates and activity', () => {
  let token;
  let guestId;

  it('lets a guest update their details from their personal link, without logging in', async () => {
    const a = await login('a@test.com', 'NewPassword1!');
    const g = await a.post(`/api/me/events/${ids.event_a}/guests`).send({ name: 'Ravi Kumar', email: 'ravi@x.com' });
    token = new URL(g.body.guest.link).searchParams.get('g');
    guestId = g.body.guest.id;
    await request(app).post(`/api/public/invitations/${ids.slug_a}/rsvp`)
      .send({ name: 'Ravi K.', email: 'ravi@x.com', phone: '+91 98765 43210', status: 'attending', partySize: 4, guestToken: token }).expect(201);
    const guests = await a.get(`/api/me/events/${ids.event_a}/guests`);
    expect(guests.body.guests.find((x) => x.id === guestId)).toMatchObject({ name: 'Ravi K.', phone: '+91 98765 43210', rsvp_status: 'attending' });
    const feed = await a.get('/api/me/activity');
    const text = feed.body.activity.map((x) => x.message).join('\n');
    expect(text).toMatch(/Ravi Kumar updated their details: name to Ravi K\., phone to \+91 98765 43210/);
    expect(text).toMatch(/Ravi K\. replied “attending” \(4 people\)/);
  });

  it('has no guest logins: only admins and customers can sign in', async () => {
    expect((await request(app).post('/api/public/invitations/x/account').send({})).status).toBe(404);
    expect((await request(app).get('/api/guest/invitations')).status).toBe(404);
  });

  it('keeps each customer’s updates private and shows the admin everything', async () => {
    const b = await login('b@test.com', 'Password1!');
    const feed = await b.get('/api/me/activity');
    expect(feed.body.activity.some((x) => x.event_id === ids.event_a)).toBe(false);
    const all = await admin.get('/api/admin/activity');
    expect(all.body.activity.some((x) => /Ravi/.test(x.message))).toBe(true);
    expect(all.body.activity.some((x) => /logged in \(customer\)/.test(x.message))).toBe(true);
    const guests = await admin.get('/api/admin/guests');
    expect(guests.body.guests.find((x) => x.id === guestId).name).toBe('Ravi K.');
  });
});

describe('customers add their own pictures', () => {
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAAABJRU5ErkJggg==', 'base64');

  it('lists the picture slots of the design and uploads into one', async () => {
    const a = await login('a@test.com', 'NewPassword1!');
    const list = await a.get(`/api/me/events/${ids.event_a}/photos`);
    expect(list.body.photos.map((p) => p.key)).toContain('photo');
    const up = await a.post(`/api/me/events/${ids.event_a}/photos/photo`).attach('file', PNG, 'us.png');
    expect(up.status).toBe(201);
    const url = up.body.photos.find((p) => p.key === 'photo').value;
    expect(url).toMatch(/^\/uploads\//);
    const pub = await request(app).get(`/api/public/invitations/${ids.slug_a}`);
    expect(pub.body.event.details.photo).toBe(url);
    await a.delete(`/api/me/events/${ids.event_a}/photos/photo`).expect(200);
  });

  it('rejects unknown slots, non-images and other customers', async () => {
    const a = await login('a@test.com', 'NewPassword1!');
    await a.post(`/api/me/events/${ids.event_a}/photos/date`).attach('file', PNG, 'x.png').expect(404);
    await a.post(`/api/me/events/${ids.event_a}/photos/photo`).attach('file', Buffer.from('not an image at all'), 'x.png').expect(400);
    const b = await login('b@test.com', 'Password1!');
    await b.post(`/api/me/events/${ids.event_a}/photos/photo`).attach('file', PNG, 'x.png').expect(404);
  });
});

describe('customers choose their design', () => {
  it('lists the designs for the event type and switches while keeping details', async () => {
    const a = await login('a@test.com', 'NewPassword1!');
    const list = await a.get(`/api/me/events/${ids.event_a}/designs`);
    expect(list.body.designs.length).toBeGreaterThanOrEqual(4);
    const card = list.body.designs.find((d) => d.key === 'wedding-card');
    const res = await a.patch(`/api/me/events/${ids.event_a}/design`).send({ templateId: card.id });
    expect(res.status).toBe(200);
    expect(res.body.event.template_key).toBe('wedding-card');
    expect(res.body.event.details.partner1).toBe('P1-a');
    const pub = await request(app).get(`/api/public/invitations/${ids.slug_a}`);
    expect(pub.body.event.template_key).toBe('wedding-card');
  });

  it('refuses designs from another event type', async () => {
    const a = await login('a@test.com', 'NewPassword1!');
    const all = await admin.get('/api/admin/templates');
    const birthday = all.body.templates.find((t) => t.category === 'birthday');
    await a.patch(`/api/me/events/${ids.event_a}/design`).send({ templateId: birthday.id }).expect(400);
  });
});

describe('customers edit their invitation details', () => {
  it('returns the form for the design and saves new names and dates', async () => {
    const a = await login('a@test.com', 'NewPassword1!');
    const form = await a.get(`/api/me/events/${ids.event_a}/form`);
    expect(form.body.schema.length).toBeGreaterThan(0);
    const details = { ...form.body.event.details, partner1: 'Nila', partner2: 'Arun', date: '2031-02-14', photo: 'https://evil.example/x.png' };
    const res = await a.patch(`/api/me/events/${ids.event_a}/details`).send({ details, theme: { primary: '#112233' } });
    expect(res.status).toBe(200);
    expect(res.body.event.details).toMatchObject({ partner1: 'Nila', partner2: 'Arun', date: '2031-02-14' });
    expect(res.body.event.details.photo).not.toBe('https://evil.example/x.png'); // photos only via the Photos tab
    expect(res.body.event.theme.primary).toBe('#112233');
    const pub = await request(app).get(`/api/public/invitations/${ids.slug_a}`);
    expect(pub.body.event.details.partner1).toBe('Nila');
  });

  it('keeps required fields on a published invitation and blocks other customers', async () => {
    const a = await login('a@test.com', 'NewPassword1!');
    const form = await a.get(`/api/me/events/${ids.event_a}/form`);
    await a.patch(`/api/me/events/${ids.event_a}/details`).send({ details: { ...form.body.event.details, partner1: '' } }).expect(400);
    const b = await login('b@test.com', 'Password1!');
    await b.patch(`/api/me/events/${ids.event_a}/details`).send({ details: { partner1: 'X' } }).expect(404);
  });
});

describe('customers publish their invitation', () => {
  it('takes it offline, publishes it again and closes replies', async () => {
    const a = await login('a@test.com', 'NewPassword1!');
    await a.patch(`/api/me/events/${ids.event_a}/status`).send({ status: 'draft' }).expect(200);
    expect((await request(app).get(`/api/public/invitations/${ids.slug_a}`)).status).toBe(404);
    await a.patch(`/api/me/events/${ids.event_a}/status`).send({ status: 'published' }).expect(200);
    expect((await request(app).get(`/api/public/invitations/${ids.slug_a}`)).status).toBe(200);
    await a.patch(`/api/me/events/${ids.event_a}/status`).send({ status: 'closed' }).expect(200);
    await request(app).post(`/api/public/invitations/${ids.slug_a}/rsvp`).send({ name: 'Late', status: 'attending' }).expect(403);
    await a.patch(`/api/me/events/${ids.event_a}/status`).send({ status: 'published' }).expect(200);
    await a.patch(`/api/me/events/${ids.event_a}/status`).send({ status: 'deleted' }).expect(400);
    const b = await login('b@test.com', 'Password1!');
    await b.patch(`/api/me/events/${ids.event_a}/status`).send({ status: 'draft' }).expect(404);
  });
});
