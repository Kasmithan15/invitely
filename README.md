# Invitely: E-Invitation Management System

An admin creates animated e-invitations for customers from five reusable designs (wedding, birthday, engagement, anniversary, corporate). Each invitation gets a unique link where guests RSVP. Customers log in to see their own guests' replies and statistics.

Stack: React + Vite, Framer Motion and three.js (frontend); Node + Express (API); PostgreSQL (database); Supabase Storage (images). See [PLAN.md](PLAN.md) for the design of the system.

## Run it locally

Requires Node 20 or newer. No database install is needed: locally the API uses PGlite, an embedded Postgres stored in `server/.data`.

```bash
npm install            # root helper (concurrently)
npm run install:all    # server + client packages
npm run dev            # API on :4000, website on http://localhost:5173
```

On first start it creates:

| Account | Email | Password |
|---|---|---|
| Admin | admin@example.com | Admin@12345 |
| Demo customer | demo@example.com | Demo@12345 |

It also creates five published sample invitations (one per design) with sample replies. To start from an empty database, stop the server and delete `server/.data`.

Run the API tests:

```bash
npm test
```

## Who can log in

| Role | What they can do |
|---|---|
| **Admin** | Everything: customers, invitations, designs, media, every guest on the platform (with login status and reply), and the full activity log (logins, replies, detail changes, edits) filterable by role |
| **Customer** | Their own invitations, replies, statistics, guest list and CSV; a **Photos** tab to add their own pictures (couple, groom, bride, background, album) to the invitation; an **Updates** feed of new or changed replies and guest detail changes; their profile |
| **Guest** | No login. Opens their invitation link and replies. On a personal link (`?g=…`) their name is filled in, and any change to their name, email or phone updates the host's guest list and appears in the customer's Updates and the admin's Activity |

## What to try

1. Log in as **admin** → **Invitations** → **New invitation**. Pick a customer and a design, then edit names, dates, venue, schedule, photos and colours. The preview on the right updates live. Set the status to **Published** and save to get the unique link.
2. Open the link in a private window and send an RSVP.
3. Log in as the **demo customer** to see the reply, the charts, the guest list and the CSV export. Add a named guest to get a personal link.

## Project layout

```
server/
  src/app.js          Express app: security headers, routes, serves the built React app
  src/schema.sql      Database tables (created automatically on start)
  src/templates.js    The 5 designs: editable fields, sample content, default colours
  src/routes/         auth, admin, customer (/api/me), public (guest pages + RSVP)
  src/insights.js     Replies, statistics, CSV and guest list (shared by both portals)
  test/api.test.js    20 API tests
client/
  src/pages/          Landing, login, admin pages, customer portal, guest invitation
  src/invitations/    Design components + shared parts (RSVP form, countdown, envelope...)
```

**Adding a new design:** add an entry to `server/src/templates.js` and a component in `client/src/invitations/designs/`, then register it in `client/src/invitations/registry.js`.

## Deploy for free (Supabase + Render)

### 1. Supabase (database and image storage)
1. Create a free project at supabase.com.
2. **Project Settings → Database → Connection string**. Copy the **Session pooler** URI and put in your database password. This is `DATABASE_URL`.
3. **Storage → New bucket**: name it `invitation-media` and make it **Public**.
4. **Project Settings → API**: copy the **Project URL** (`SUPABASE_URL`) and the **service_role** key (`SUPABASE_SERVICE_ROLE_KEY`). Keep the service_role key secret.

### 2. GitHub
Push this folder to a new GitHub repository.

### 3. Render (hosting)
1. At render.com, choose **New → Blueprint** and select the repository. Render reads `render.yaml`.
2. Fill in `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (use a strong one), `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. `JWT_SECRET` is generated automatically.
3. Deploy. Tables, designs and the admin account are created on first start.

Render's free service sleeps after 15 minutes without visits, so the first visit after that takes about 30 to 60 seconds. Set `SEED_DEMO=false` if you don't want the demo customer in production.

## Security summary

- Passwords are hashed with bcrypt. The session is a signed JWT in an `httpOnly`, `SameSite=Lax` cookie, and changes from other websites are rejected.
- Every customer query is filtered by the logged-in customer's id. Another customer's event returns 404 (covered by tests).
- Login and RSVP are rate limited. The RSVP form has a hidden spam trap.
- Input is validated with zod. Event details are cleaned against the design's field list, and links must be `http(s)`.
- Uploads are checked by their file contents (JPEG, PNG, GIF and WebP only; no SVG) and limited to 5 MB.
- CSV export neutralises spreadsheet formulas.
- Helmet sets security headers, including a Content-Security-Policy.
