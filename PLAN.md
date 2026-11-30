# E-Invitation Management System: Project Plan

A hosted web app where an **admin** creates invitations for **customers** from reusable designs. Each event gets its own **unique link** that **guests** open to RSVP, and each **customer** logs in to see only their own guests' responses and attendance statistics.

Categories: Wedding, Birthday, Engagement, Anniversary, Corporate Event.

---

## 1. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite, React Router | Fast dev server, simple static build |
| Animation | Framer Motion, CSS 3D transforms | Page transitions, envelope opening, card flips |
| 3D | three.js via @react-three/fiber + drei | Real 3D scenes (rings, balloons, petals) |
| Charts | Recharts | RSVP statistics in the customer portal |
| Backend | Node.js + Express | REST API |
| Validation | zod | Same rules checked for every request body |
| Database | PostgreSQL (Supabase free tier in production, embedded PGlite in development and tests) | One central database for everything, no local install needed |
| Media | Supabase Storage (images uploaded through the API with multer) | One central media library |
| Auth | bcrypt password hashes + JWT in an httpOnly cookie, role-based middleware | Secure login for admin and customers |
| Security | helmet (incl. CSP), same-origin check on changes, express-rate-limit on login and RSVP | Basic hardening |
| Tests | Vitest + Supertest (20 API tests) | Automated checks of auth, data isolation, RSVP rules |
| Hosting | Render: one free Web Service runs the API and serves the built React app (same origin, so cookies work everywhere). Code on GitHub. | Free, deploys on every git push |

Repository layout:

```
Invitations/
  server/      Express API, SQL migrations, seed script, tests
  client/      React app: admin portal, customer portal, guest invitation pages
  PLAN.md
  README.md    setup, environment variables, deployment steps
```

---

## 2. Users and what they can do

| Role | Logs in? | Can do |
|---|---|---|
| Admin | Yes | Manage customers, designs (templates), events and media; preview any invitation; see all RSVPs |
| Customer | Yes | See their own events, copy invitation links, view guest responses, statistics, export CSV, add guests |
| Guest | No | Open an invitation link, view the animated invitation, submit or change an RSVP |

A customer can only ever read rows where `customer_id` is their own id. This rule is enforced in the API, not only hidden in the UI.

---

## 3. Database tables

```
users        id, name, email (unique), phone, password_hash, role (admin|customer), created_at
templates    id, category, name, component_key, field_schema (jsonb), default_theme (jsonb),
             thumbnail_url, is_active
events       id, customer_id → users, template_id → templates, category, title,
             slug (unique, e.g. aria-samuel-7kq2), details (jsonb), theme (jsonb),
             rsvp_deadline, status (draft|published|closed), created_at, updated_at
media        id, event_id → events (nullable), url, storage_key, mime_type, size, uploaded_by, created_at
guests       id, event_id → events, name, email, phone, invite_token (unique), created_at
rsvps        id, event_id → events, guest_id → guests (nullable), name, email, phone,
             status (attending|declined|maybe), party_size, dietary, message,
             created_at, updated_at
```

**Reusing a design for many customers:** a template is one React component plus a `field_schema` that lists what can be edited (names, date, time, venue, map link, schedule, photos, colours). Many events point to the same template at once, and each event stores its own values in `details` and `theme`. The admin fills a form that is generated from `field_schema`, so changing names, dates, venues or images never touches the source code.

**Unique links:**
- Event link: `/i/aria-samuel-7kq2` (slug plus a random suffix from nanoid).
- Optional personal guest link: `/i/aria-samuel-7kq2?g=<invite_token>`. The guest's name is pre-filled, and their RSVP is tied to them so pending replies can be counted.

---

## 4. API outline

```
POST   /api/auth/login | /api/auth/logout      GET /api/auth/me

Admin only
GET/POST/PATCH/DELETE  /api/admin/customers
GET/POST/PATCH         /api/admin/templates
GET/POST/PATCH/DELETE  /api/admin/events
POST/GET/DELETE        /api/admin/media        (image upload to storage)

Customer only (scoped to their own events)
GET    /api/me/events
GET    /api/me/events/:id/rsvps
GET    /api/me/events/:id/stats               (totals, headcount, replies per day)
GET    /api/me/events/:id/rsvps.csv
POST   /api/me/events/:id/guests              (add guests, creates personal links)

Public
GET    /api/public/invitations/:slug          (published events only)
POST   /api/public/invitations/:slug/rsvp     (rate limited, validated)
```

---

## 5. Invitation designs (at least one per category, all responsive)

| Category | Design | Animation / 3D |
|---|---|---|
| Wedding | Floral Garland: flowers and leaves, no religious symbols, suits any faith | 3D envelope opens on tap, card rises out, drifting petals |
| Birthday | Balloon Party | three.js balloons float and bob, tap the cake to blow out candles, confetti |
| Engagement | The Ring | Rotating 3D ring in three.js with light reflections, names revealed as the camera moves |
| Anniversary | Memory Book | 3D page-turn photo book (couple's photos), "years together" counter |
| Corporate | Event Pass | 3D tilting badge/ticket following the cursor or phone tilt, agenda, speakers, add-to-calendar file |

Every design shares: a live countdown, venue and map link, schedule, an RSVP form with a thank-you animation, dark mode, and a reduced-motion fallback.

---

## 6. Pages

- **Admin portal:** dashboard (counts of customers, events, RSVPs), customers list and form, templates gallery with live preview, event editor (form on the left, live invitation preview on the right), media library.
- **Customer portal:** my events, event dashboard (attending / declined / maybe / pending, total headcount, replies-over-time chart), guest response table with search, CSV export, copy and share link.
- **Guest page:** the invitation itself, with RSVP.

---

## 7. Build stages (review after each)

1. **Setup:** repo structure, Express server, Postgres connection, migrations, seed admin, login/logout with roles.
2. **Admin backend + portal:** customers, templates, events, media upload.
3. **Template engine + 5 designs:** form generated from `field_schema`, live preview, unique links.
4. **Guest page + RSVP:** public invitation route, RSVP form, personal guest links.
5. **Customer portal:** responses, statistics charts, CSV export.
6. **Testing and hardening:** API tests (auth, data isolation between customers, RSVP validation), UI checks on phone and desktop.
7. **Deployment:** Supabase database and storage, Render API and static site, environment variables, README.

---

## 8. Accounts needed for deployment

- GitHub (you have this)
- Supabase (free): database and image storage
- Render (free): hosting

Note: Render's free Web Service sleeps after 15 minutes without traffic, so the first request after that takes around 30–60 seconds.
