import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { one, query } from './db.js';
import { TEMPLATES } from './templates.js';
import { randomToken, slugify } from './util.js';

// Runs at start-up. Safe to run repeatedly.
export async function seed() {
  // 1. Designs: insert new ones, refresh field lists of existing ones (admin edits to name/active are kept)
  for (const t of TEMPLATES) {
    await query(
      `insert into templates (key, category, name, description, field_schema, default_details, default_theme)
       values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb)
       on conflict (key) do update set category = excluded.category, field_schema = excluded.field_schema,
         default_details = excluded.default_details, default_theme = excluded.default_theme`,
      [t.key, t.category, t.name, t.description, JSON.stringify(t.field_schema), JSON.stringify(t.default_details), JSON.stringify(t.default_theme)],
    );
  }

  // 2. First admin account
  const admin = await one(`select id from users where role = 'admin' limit 1`);
  if (!admin) {
    await query(`insert into users (name, email, password_hash, role) values ($1, $2, $3, 'admin')`, [
      config.adminName,
      config.adminEmail,
      await bcrypt.hash(config.adminPassword, 10),
    ]);
    console.log(`Created admin account ${config.adminEmail}`);
  }

  // 3. Demo customer with one published invitation per category, so the portals have something to show
  if (!config.seedDemo) return;
  if (await one(`select 1 from users where role = 'customer' limit 1`)) return;

  const customer = await one(
    `insert into users (name, email, phone, password_hash, role) values ('Demo Customer', 'demo@example.com', '+1 555 555 0101', $1, 'customer') returning id`,
    [await bcrypt.hash('Demo@12345', 10)],
  );
  const templates = await query('select * from templates');
  const sample = [
    ['Priya Nair', 'attending', 2, 'Vegetarian', 'So happy for you both!'],
    ['Daniel Kim', 'attending', 1, '', ''],
    ['Fatima Hassan', 'attending', 3, 'Halal', 'Can’t wait!'],
    ['Lucas Silva', 'maybe', 2, '', 'Checking flights'],
    ['Mei Chen', 'declined', 0, '', 'Sorry to miss it, sending love'],
    ['Arjun Patel', 'attending', 2, 'Vegan', ''],
    ['Sofia Rossi', 'attending', 1, '', 'See you there'],
  ];
  for (const t of templates) {
    const title = {
      wedding: 'Aria & Samuel Wedding',
      birthday: 'Maya’s 30th Birthday',
      engagement: 'Leah & Omar Engagement',
      anniversary: 'Ruth & David 25th Anniversary',
      corporate: 'Future of Work Summit 2027',
    }[t.category];
    const event = await one(
      `insert into events (customer_id, template_id, title, slug, details, theme, rsvp_deadline, status)
       values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, 'published') returning id`,
      [customer.id, t.id, title, slugify(title), JSON.stringify(t.default_details), JSON.stringify(t.default_theme), null],
    );
    for (const [i, [name, status, size, dietary, message]] of sample.entries()) {
      const email = `${name.split(' ')[0].toLowerCase()}@example.com`;
      const guest = await one(
        `insert into guests (event_id, name, email, invite_token) values ($1, $2, $3, $4) returning id`,
        [event.id, name, email, randomToken(9)],
      );
      if (t.category === 'wedding' && i === 0) {
        // Demo guest account: Priya can log in to see and update her invitation
        const gu = await one(
          `insert into users (name, email, phone, password_hash, role) values ($1, 'priya@example.com', '+1 555 555 0150', $2, 'guest') returning id`,
          [name, await bcrypt.hash('Guest@12345', 10)],
        );
        await query('update guests set user_id = $1, email = $2 where id = $3', [gu.id, 'priya@example.com', guest.id]);
      }
      if (i < 6) {
        await query(
          `insert into activity (actor_name, actor_role, action, event_id, message, created_at)
           values ($1, 'guest', 'rsvp', $2, $3, now() - ($4 || ' days')::interval)`,
          [name, event.id, `${name} replied “${status === 'declined' ? 'can’t come' : status}”${size ? ` (${size} ${size === 1 ? 'person' : 'people'})` : ''}`, String(12 - i * 2)],
        );
        await query(
          `insert into rsvps (event_id, guest_id, name, email, status, party_size, dietary, message, created_at, updated_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, now() - ($9 || ' days')::interval, now() - ($9 || ' days')::interval)`,
          [event.id, guest.id, name, email, status, size, dietary || null, message || null, String(12 - i * 2)],
        );
      }
    }
  }
  console.log('Created demo customer demo@example.com (5 invitations) and demo guest priya@example.com');
}
