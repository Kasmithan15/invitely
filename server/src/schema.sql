-- Runs on every start. Every statement is idempotent.

create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null unique,
  phone         text,
  password_hash text not null,
  role          text not null check (role in ('admin', 'customer')),
  created_at    timestamptz not null default now()
);

-- A template is a reusable design. key matches a React component on the client.
create table if not exists templates (
  id              uuid primary key default gen_random_uuid(),
  key             text not null unique,
  category        text not null check (category in ('wedding', 'birthday', 'engagement', 'anniversary', 'corporate')),
  name            text not null,
  description     text not null default '',
  field_schema    jsonb not null,
  default_details jsonb not null default '{}',
  default_theme   jsonb not null default '{}',
  is_active       boolean not null default true,
  created_at      timestamptz not null default now()
);

-- One event = one customer's invitation. Many events can share one template.
create table if not exists events (
  id            uuid primary key default gen_random_uuid(),
  customer_id   uuid not null references users(id) on delete cascade,
  template_id   uuid not null references templates(id),
  title         text not null,
  slug          text not null unique,
  details       jsonb not null default '{}',
  theme         jsonb not null default '{}',
  rsvp_deadline text,
  status        text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists events_customer_idx on events(customer_id);

create table if not exists media (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid references events(id) on delete set null,
  url         text not null,
  storage_key text not null,
  file_name   text not null default '',
  mime_type   text not null,
  size        integer not null,
  uploaded_by uuid references users(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists guests (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references events(id) on delete cascade,
  name         text not null,
  email        text,
  phone        text,
  invite_token text not null unique,
  created_at   timestamptz not null default now()
);
create index if not exists guests_event_idx on guests(event_id);

create table if not exists rsvps (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references events(id) on delete cascade,
  guest_id   uuid references guests(id) on delete set null,
  name       text not null,
  email      text,
  phone      text,
  status     text not null check (status in ('attending', 'declined', 'maybe')),
  party_size integer not null default 1 check (party_size between 0 and 20),
  dietary    text,
  message    text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rsvps_event_idx on rsvps(event_id);
create unique index if not exists rsvps_guest_unique on rsvps(guest_id) where guest_id is not null;

-- Only admins and customers log in. Guests use their invitation link (no account).
-- (Removes the guest accounts an earlier version created.)
alter table guests drop column if exists user_id;
delete from users where role not in ('admin', 'customer');
alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check check (role in ('admin', 'customer'));

-- Activity log: what happened on the platform, shown to the admin (everything) and to customers (their events)
create table if not exists activity (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references users(id) on delete set null,
  actor_name text not null default '',
  actor_role text not null,
  action     text not null,
  event_id   uuid references events(id) on delete cascade,
  message    text not null,
  created_at timestamptz not null default now()
);
create index if not exists activity_event_idx on activity(event_id, created_at desc);
create index if not exists activity_time_idx on activity(created_at desc);
