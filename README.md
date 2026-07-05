# ФудСейв Актау — surplus food marketplace MVP

A local Too Good To Go for Aktau: cafés list surprise bags of unsold food at ~1/3
of retail value near closing time; customers reserve a bag and pick it up in a
set time window, showing a confirmation code. Payment is stubbed for the MVP —
orders are "pay on pickup" (cash / Kaspi transfer), no online processing.

Built as a mobile-first PWA: React + Vite + Tailwind CSS, Supabase (Postgres +
auth) as the backend, Leaflet + OpenStreetMap for the map view (no API key
needed). Styled after the flag of Kazakhstan: sky blue (`kz-*` theme tokens,
#00afca) with golden-sun accents (`sun-*`, #fec50c) — defined in
[src/index.css](src/index.css). Interface is Russian; all strings live in
[src/i18n.js](src/i18n.js) so a Kazakh dictionary can be added by filling `kk`.

## Two interfaces

| URL | Who | What |
| --- | --- | --- |
| `/` | Customers (phone) | Browse today's bags as a list or an Airbnb-style map with price pins ("Карта" toggle), reserve, get a pickup code + QR, order history at `/orders` |
| `/partner` | Restaurants (desktop-friendly) | Email/password login, publish today's bags, live reservation list, redeem pickup codes, history & totals |

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

**With no configuration the app runs in demo mode**: data lives in the
browser's localStorage, seeded with ~50 real Aktau venues (names, addresses
and coordinates from OpenStreetMap; the inventory itself is fictional). Most
venues get a surprise bag "today", so the list and the map are instantly
lively. Demo partner logins are attached to three of the venues:

- `coffeeboom@demo.kz` / `demo123` (Coffee BOOM)
- `bulka@demo.kz` / `demo123` (пекарня Bulka)
- `tbiliso@demo.kz` / `demo123` (ресторан Tbiliso)

## Connect the real database (Supabase, free tier)

1. Create a project at [supabase.com](https://supabase.com).
2. SQL Editor → New query → paste and run the whole of
   [supabase/setup.sql](supabase/setup.sql). This creates the tables, row-level
   security, the RPC functions, and seeds ~50 real Aktau venues (from
   OpenStreetMap) with demo bags for today.
3. Copy `.env.example` to `.env` and fill in Project Settings → API values:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
4. Create restaurant logins (see next section) and restart `npm run dev`.
   With the env vars present the app automatically switches from demo mode to
   Supabase.

The seed bags use `now() + interval ...` for the pickup window, so they are
visible immediately after running the SQL. To refresh demo listings on another
day, re-run just the "Demo bags for TODAY" block of `setup.sql`.

## Add a new restaurant (runbook)

1. Supabase Dashboard → **Authentication → Users → Add user**: create an
   email + password for the owner (e.g. `newcafe@foodsave.kz`), copy the user's
   UUID.
2. SQL Editor:
   ```sql
   insert into public.restaurants (owner_id, name, address, lat, lng)
   values ('<AUTH-USER-UUID>', 'Название', 'Адрес, Актау', 43.65, 51.16);
   ```
3. Give the owner the email/password and the `/partner` URL. They can publish
   bags right away; no app changes needed.

## Deploy (Vercel)

1. Push this folder to a Git repo, import it in Vercel.
2. Framework preset: **Vite**. Add the two `VITE_SUPABASE_*` env vars.
3. `vercel.json` (already included) rewrites all routes to `index.html` for
   client-side routing. On Netlify use a `_redirects` file with
   `/* /index.html 200` instead.

The app is installable as a PWA (manifest + service worker included); on
Android Chrome users get "Add to Home screen".

## How reservations stay consistent

Reserving goes through the `reserve_bag` Postgres function: it atomically
decrements `quantity_available` (refusing when the bag is sold out or the
window has closed) and inserts the reservation with a unique 6-char code, so
two customers can't grab the last bag simultaneously. Redemption
(`redeem_reservation`) only works for the signed-in owner's own bags.
Customers are identified by phone number — no customer accounts in the MVP.

## Known MVP simplifications

- Payment is a stub: every reservation is "pay on pickup". Kaspi Pay is the
  obvious next step.
- Photos are URLs (seed uses Unsplash); Supabase Storage upload is a follow-up.
- The QR image uses api.qrserver.com; the text code works without it.
- "No-show" status exists in the schema but has no UI button yet.
- Commission per bag is a business-side setting; nothing is charged in-app.
- Distance/"near me" sorting is skipped — with a handful of pilot restaurants
  in Aktau, one list is enough. Coordinates are stored, so it's easy to add.
