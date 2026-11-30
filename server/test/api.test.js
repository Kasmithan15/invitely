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
  it('lists the five seeded designs', async () => {
    const res = await admin.get('/api/admin/templates');
    expect(res.status).toBe(200);
    const categories = res.body.templates.map((t) => t.category).sort();
    expect(categories).toEqual(['anniversary', 'birthday', 'corporate', 'engagement', 'wedding']);
    ids.wedding = res.body.templates.find((t) => t.category === 'wedding').id;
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

describe('guest accounts, profiles and activity', () => {
  let token;
  let guestId;

  it('lets a guest create an account only from their personal link', async () => {
    const a = await login('a@test.com', 'NewPassword1!');
    const g = await a.post(`/api/me/events/${ids.event_a}/guests`).send({ name: 'Ravi Kumar' });
    token = new URL(g.body.guest.link).searchParams.get('g');
    guestId = g.body.guest.id;
    const url = `/api/public/invitations/${ids.slug_a}/account`;
    await request(app).post(url).send({ guestToken: 'wrong-token', email: 'ravi@x.com', password: 'Password1!' }).expect(404);
    await request(app).post(url).send({ guestToken: token, email: 'a@test.com', password: 'Password1!' }).expect(409);
    const res = await request(app).post(url).send({ guestToken: token, email: 'ravi@x.com', password: 'Password1!' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('guest');
    await request(app).post(url).send({ guestToken: token, email: 'other@x.com', password: 'Password1!' }).expect(409);
  });

  it('shows the guest only their own invitations and lets them reply', async () => {
    const g = await login('ravi@x.com', 'Password1!');
    const list = await g.get('/api/guest/invitations');
    expect(list.body.invitations.map((i) => i.guest_id)).toEqual([guestId]);
    await g.put(`/api/guest/invitations/${list.body.invitations[0].guest_id}/rsvp`).send({ status: 'attending', partySize: 4 }).expect(200);
    await g.put(`/api/guest/invitations/${ids.a}/rsvp`).send({ status: 'attending' }).expect(404);
    expect((await g.get('/api/admin/customers')).status).toBe(403);
    expect((await g.get('/api/me/events')).status).toBe(403);
  });

  it('flows guest profile changes to the host', async () => {
    const g = await login('ravi@x.com', 'Password1!');
    const res = await g.patch('/api/auth/profile').send({ name: 'Ravi K.', phone: '+91 98765 43210' });
    expect(res.status).toBe(200);
    const a = await login('a@test.com', 'NewPassword1!');
    const guests = await a.get(`/api/me/events/${ids.event_a}/guests`);
    expect(guests.body.guests.find((x) => x.id === guestId)).toMatchObject({ name: 'Ravi K.', phone: '+91 98765 43210', rsvp_status: 'attending' });
    const feed = await a.get('/api/me/activity');
    expect(feed.body.activity.map((x) => x.message).join('\n')).toMatch(/Ravi K\. updated their details/);
  });

  it('keeps each customer’s updates private and shows the admin everything', async () => {
    const b = await login('b@test.com', 'Password1!');
    const feed = await b.get('/api/me/activity');
    expect(feed.body.activity.some((x) => x.event_id === ids.event_a)).toBe(false);
    const all = await admin.get('/api/admin/activity');
    expect(all.body.activity.some((x) => /Ravi/.test(x.message))).toBe(true);
    const guests = await admin.get('/api/admin/guests');
    expect(guests.body.guests.find((x) => x.id === guestId).account_email).toBe('ravi@x.com');
  });
});
