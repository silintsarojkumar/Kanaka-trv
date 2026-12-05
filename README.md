# Kanaka Travels: Bus & Taxi Website

React (Vite) + Tailwind frontend, Node/Express API, MongoDB Atlas (free M0). Built by Lichi Digital.

## Honest status
Code is written and statically checked (server `node --check` + import graph; client esbuild bundle + import check).
It was **not run** where it was written (no network, no MongoDB), so run the smoke test below first.
`npm run smoke` runs about 50 checks (flows, security, SEO) against your running server.

## Updating from an earlier copy
The server gained a dependency (`compression`) and new database fields. After replacing the files run `npm run install:all` again.
Existing data is kept; new settings fields get their defaults automatically.

## What is included
Public: Home (quick-quote widget), About, Services, Fleet (search + category/capacity/AC filters, detail page), Routes (+detail),
Booking enquiry form, Contact form, Privacy, Terms, 404, floating WhatsApp, Google Maps, JSON-LD, dynamic sitemap.xml/robots.txt.
Admin (`/admin`): dashboard, enquiries (search, status/date filters, pagination, edit, notes, vehicle + driver assignment,
quotation, double-booking warnings, delete), vehicles CRUD + image upload, drivers CRUD + "Bookings" view (super admin),
services, routes, customers (+history, CSV export), contact messages, website settings (all site content),
admin users (add staff, roles, disable, reset password), change own password.

## Run locally
Prerequisites: Node 18+ and a free MongoDB Atlas cluster (Database Access user, Network Access allow your IP).

```bash
# 1. install
cd kanaka-travels
npm run install:all

# 2. configure the server
cp server/.env.example server/.env      # Windows: copy server\.env.example server\.env
#    edit server/.env: MONGODB_URI, JWT_SECRET (32+ chars), ADMIN_EMAIL, ADMIN_PASSWORD (10+ chars)
#    and for local testing also set: DISABLE_RATE_LIMIT=true

# 3. create the first admin + editable service categories
npm run seed                             # optional: npm run seed:demo  (3 labelled demo vehicles)

# 4. start (two terminals)
npm run dev:server                       # API  http://localhost:5000
npm run dev:client                       # Site http://localhost:5173   Admin: /admin/login

# 5. verify everything (server must be running with DISABLE_RATE_LIMIT=true)
npm run smoke
```
Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
Remove ADMIN_PASSWORD from `.env` after seeding.

### Production build test (single server serves the site)
```bash
npm run build
npm start                                # open http://localhost:5000 (site + API + admin on one port)
```

## Deploy (free): recommended = ONE Render web service
The server serves the built React app, so there is one URL, first-party cookies, and no proxy setup.
1. Push the project to GitHub.
2. Render: New > Web Service > connect the repo. Root directory: repo root. Runtime: Node.
   - Build command: `npm run build`
   - Start command: `npm start`
3. Environment variables: `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_ORIGIN=https://<your-render-url>`,
   optional `SITE_URL`, Cloudinary and SMTP values. In Atlas Network Access allow `0.0.0.0/0` (Render IPs change).
4. First deploy: open the Render Shell and run `npm run seed` once (needs ADMIN_EMAIL / ADMIN_PASSWORD set; remove the password afterwards).
5. Open the URL, then `/admin/login`. Add a custom domain in Render when the client has one, and set `SITE_URL` to it.

Render free services sleep after ~15 minutes idle (first visit can take 30-60 s). Tell the client, or use a paid plan later.

### Alternative: Netlify (site) + Render (API)
Netlify supports proxying `/api` to Render. Edit `client/public/_redirects` (replace `YOUR-API-NAME`), deploy `client` with build `npm run build`, publish `dist`.
Set `TRUST_PROXY_HOPS=2` on Render (otherwise all visitors share one rate-limit bucket).
Replace `YOUR-DOMAIN` in `client/public/robots.txt` and `sitemap.xml` (the single-service option generates these automatically).
Cloudflare Pages cannot proxy `/api` to an external server this way, so use the single-service option there. Another valid setup is two
subdomains of one domain (e.g. `www.` and `api.`) with `VITE_API_URL=https://api.yourdomain.com/api` and `CLIENT_ORIGIN=https://www.yourdomain.com`.
Vercel Hobby is non-commercial only; avoid it for a paying client.

## Features inspired by kanakatravels.com (content is yours to fill in)
The reference site is a different business (Bengaluru), so none of its text, numbers, reviews, photos or contact details were copied.
Only the *features* were added, and every claim-type section stays **hidden until you fill it in** with true information (Admin > Website settings):
trust badges, group-size guide, highlight section (e.g. airport transfers), fare notes ("what is in the quote"), numbers strip,
customer testimonials, pickup areas, FAQ accordion, bottom call-to-action; plus vehicle-type browsing (incl. Force Urbania),
routes table with one-tap "Get fare" WhatsApp links, a photo gallery with lightbox, SEO landing pages, and a mobile Call / WhatsApp bar.

### Photos
Google Maps photos cannot be pulled automatically (Google's terms, and the photos belong to their owners). Instead:
Admin > **Gallery** lets the owner upload or paste links to their own real photos (download them from the Google Business Profile
or the phone gallery). Add a clear description for each, it becomes the image alt text. The site also links to the Google Maps listing.

## SEO: what is built, and what the owner must do
No one can guarantee a Google ranking. This gives the site a technically strong base; ranking then depends on the steps below.

**Built in**
- Server-rendered `<title>`, description, canonical, Open Graph / Twitter tags for every page (so Google, Bing and WhatsApp/Facebook previews work without JavaScript). Needs the single-service deployment.
- JSON-LD: `TravelAgency` (name, address, phone, geo, social profiles), `FAQPage`, `BreadcrumbList`, vehicle `Product` (with price only if a fare is set).
- Live `sitemap.xml` (pages, vehicles, routes, landing pages with last-modified dates) and `robots.txt`; admin blocked.
- Real 404 status for unknown URLs, 301 for trailing slashes, `<noscript>` content fallback, `lang="en-IN"`, one H1 per page, image alt text, lazy-loaded images, gzip, long-lived asset caching, mobile-first layout.
- **Admin > SEO pages:** create keyword pages such as `/taxi-service-mysuru`, `/tempo-traveller-rental-mysuru`, `/airport-taxi-mysuru` with your own text, Google title and description. They appear in the sitemap and footer.
- Fields for Google Search Console / Bing verification codes in Website settings.

**To do after launch (this is what actually moves rankings)**
1. Claim and complete the **Google Business Profile** (same name, address and phone as the website). Add photos, hours and services. Ask happy customers for Google reviews. This matters most for "taxi near me" style searches.
2. Add the site in **Google Search Console** (paste the verification code in Website settings), submit `https://yourdomain/sitemap.xml`. Do the same in **Bing Webmaster Tools**.
3. Write 5 to 10 useful SEO pages (one per service and popular route) with real, specific, honest content, not copied text.
4. Fill the FAQ, routes (verified distances only), gallery and about content. Fresh, specific content ranks better than defaults.
5. Keep the business name, address and phone identical everywhere online (directories like Justdial, Sulekha, social profiles) and list those profile links under "Your profile links" in Website settings.
6. Check speed with PageSpeed Insights after deploying; use a custom domain with HTTPS.

## Security audit summary
Found and fixed in this version: stored-XSS via `javascript:` links in admin-editable URLs (now https-only; map embed limited to google.com/maps and CSP `frame-src`);
query-operator (NoSQL) injection (simple query parser, string coercion, enum/date validation, rejection of `$` and `.` keys); staff deleting records
(deletes are now super-admin only, enforced on the server); account-existence leak through a distinct lock message; JWT algorithm now pinned to HS256;
`__Host-` cookie prefix in production; sessions end on password change; explicit CSP (also stops `upgrade-insecure-requests` breaking local tests);
upload rate limit; placeholder `JWT_SECRET` refused; admin/auth responses `no-store`; Permissions-Policy; `X-Powered-By` removed; sanitized Host header in sitemap/SEO tags;
admin password recovery via `node src/seed.js --reset-password`.

Already in place: bcrypt cost 12, httpOnly SameSite=Lax cookie, lockout, CSRF custom-header guard, CORS allow-list, Zod validation, whitelisted writes,
upload type/size/signature checks, role-based access (users, drivers, settings, CSV export, deletes = super admin), CSV formula neutralisation, HTML-escaped emails.

**Remaining risks (be aware)**
- No two-factor login. Use a long unique admin password.
- Logging out clears the cookie but a copied token stays valid until it expires (8 h) or the password changes.
- An attacker can trigger the 15-minute lockout of an account by failing logins (limited by the per-IP login rate limit).
- Rate limits are in memory per instance. `TRUST_PROXY_HOPS` must match your hosting (see Deploy).
- Atlas must allow `0.0.0.0/0` on Render's free tier: use a strong database password and a dedicated DB user with access to this database only.
- Run `npm audit` in `server` and `client` before each release and update packages.
- Uploaded photos are public Cloudinary links by design.

## Optional free services
- Images: Cloudinary free tier (`CLOUDINARY_*`). Without it, paste image URLs in the admin.
- Email: Gmail SMTP App Password (`SMTP_*`, `ADMIN_NOTIFY_EMAIL`). Without it enquiries are still saved and listed in the admin.
- WhatsApp: plain wa.me links (no API, no automated messages).

## After launch (in /admin)
Review seeded services; add real vehicles (untick "Demo"); add verified routes only; set hero image URL, business email and
working hours in Website settings; create staff accounts under Admin users; have the Privacy/Terms templates reviewed.

## Security summary
bcrypt (cost 12); JWT in httpOnly SameSite=Lax cookie (Secure in production); sessions end after password change; account lockout
(5 failures = 15 min); helmet with explicit CSP; CORS allow-list; CSRF custom-header guard on all state-changing admin routes;
rate limits (login, forms, API); Zod validation on public input and admin users; whitelisted writes; upload type/size/signature checks;
driver licence data, user management, settings and CSV export restricted to super admin; at least one active super admin enforced.

## Known limitations
- Rate limits are in memory (per instance). Fine for one free instance.
- Double-booking warnings compare the travel date only (not multi-day trips) and never block saving.
- SPA SEO: titles/meta/JSON-LD set in the browser; Open Graph previews won't render for crawlers that skip JavaScript.
- No TypeScript, ESLint config or unit tests; `npm run smoke` is the automated check.
- Hero shows plain navy until a hero image URL is set; vehicle cards show "Photo coming soon" until real photos are added.
- Privacy Policy and Terms are templates, not legal advice. WhatsApp is link-based only.
# Kanaka-trv
