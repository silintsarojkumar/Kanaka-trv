// End-to-end smoke test against a RUNNING server.
// Usage: start the API with DISABLE_RATE_LIMIT=true, then:  npm run smoke
// Needs ADMIN_EMAIL and ADMIN_PASSWORD in .env (the seeded super admin).
import 'dotenv/config';

const BASE = process.env.SMOKE_BASE || `http://localhost:${process.env.PORT || 5000}`;
let cookie = '';
let passed = 0, failed = 0;

async function call(method, path, body, { auth = false, csrf = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && cookie) headers.Cookie = cookie;
  if (csrf && method !== 'GET') headers['X-Requested-With'] = 'kanaka-admin';
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const set = res.headers.get('set-cookie');
  if (set) cookie = set.split(';')[0];
  let data = null; try { data = await res.json(); } catch { /* not json */ }
  return { status: res.status, data };
}
async function raw(path, opts = {}) {
  const res = await fetch(BASE + path, { redirect: 'manual', ...opts });
  return { status: res.status, headers: res.headers, text: await res.text() };
}
function check(name, ok, extra = '') {
  ok ? passed++ : failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${extra}`}`);
}

const future = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA');
const good = { name: 'Smoke Tester', phone: '9876543210', pickup: 'Mysuru', destination: 'Bengaluru', travelDate: future(5), passengers: 4, vehicleCategory: 'Sedan', tripType: 'One way', website: '' };

console.log(`Smoke testing ${BASE}\n`);
let r = await call('GET', '/api/health');
check('API is up', r.status === 200);
r = await call('GET', '/api/settings');
check('Public settings load (database connected)', r.status === 200 && r.data?.phone === '9449534330' || (r.status === 200 && !!r.data?.phone), JSON.stringify(r.data));

r = await call('GET', '/api/admin/enquiries');
check('Admin API rejects anonymous access (401)', r.status === 401);

r = await call('POST', '/api/enquiries', { ...good, phone: '12345' });
check('Rejects invalid phone number', r.status === 400);
r = await call('POST', '/api/enquiries', { ...good, travelDate: '2020-01-01' });
check('Rejects past travel date', r.status === 400);
r = await call('POST', '/api/enquiries', { ...good, returnDate: future(1) });
check('Rejects return date before travel date', r.status === 400);

r = await call('POST', '/api/enquiries', good);
const ref = r.data?.reference;
check('Valid enquiry saved with reference', r.status === 201 && /^KT-\d{6}-[0-9A-F]{6}$/.test(ref || ''), JSON.stringify(r.data));
r = await call('POST', '/api/enquiries', good);
check('Duplicate submission returns the same reference', r.data?.reference === ref && r.data?.duplicate === true);

r = await call('POST', '/api/auth/login', { email: process.env.ADMIN_EMAIL, password: 'definitely-wrong-password' });
check('Wrong password rejected (401)', r.status === 401);
r = await call('POST', '/api/auth/login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
check('Admin login works and sets cookie', r.status === 200 && !!cookie, JSON.stringify(r.data));
r = await call('GET', '/api/auth/me', null, { auth: true });
check('Session recognised (/auth/me)', r.status === 200 && r.data?.user?.role === 'SUPER_ADMIN');
r = await call('POST', '/api/admin/vehicles', { name: 'x', category: 'Sedan', passengerCapacity: 4 }, { auth: true, csrf: false });
check('State-changing admin call without CSRF header is blocked (403)', r.status === 403);

r = await call('POST', '/api/admin/vehicles', { name: 'Smoke Sedan', category: 'Sedan', passengerCapacity: 4, luggageCapacity: 2, ac: true, amenities: ['Charging'], startingFare: '', status: 'AVAILABLE', isVisible: true, isPlaceholder: true }, { auth: true });
const vid = r.data?._id;
check('Vehicle created', r.status === 201 && !!vid, JSON.stringify(r.data));
r = await call('PATCH', `/api/admin/vehicles/${vid}`, { passengerCapacity: 5 }, { auth: true });
check('Vehicle edited', r.status === 200 && r.data?.passengerCapacity === 5);
r = await call('GET', '/api/vehicles');
check('Vehicle visible on public fleet', Array.isArray(r.data) && r.data.some((v) => v._id === vid));
r = await call('POST', '/api/admin/vehicles', { name: 'Bad', category: 'Spaceship', passengerCapacity: 4 }, { auth: true });
check('Invalid vehicle category rejected', r.status === 400);

r = await call('POST', '/api/admin/drivers', { name: 'Smoke Driver', phone: '9000000000', licenseNumber: 'TEST', available: true }, { auth: true });
const did = r.data?._id;
check('Driver created', r.status === 201 && !!did);

r = await call('GET', '/api/admin/enquiries?q=' + ref, null, { auth: true });
const eid = r.data?.items?.[0]?._id;
check('Enquiry searchable in admin', r.status === 200 && !!eid);
r = await call('PATCH', `/api/admin/enquiries/${eid}`, { status: 'CONFIRMED', assignedVehicle: vid, assignedDriver: did, quotationAmount: 4500 }, { auth: true });
check('Enquiry confirmed with vehicle + driver + quotation', r.status === 200 && r.data?.status === 'CONFIRMED' && String(r.data?.assignedDriver) === did);
r = await call('POST', `/api/admin/enquiries/${eid}/notes`, { text: 'Smoke note' }, { auth: true });
check('Internal note added', r.status === 201);
r = await call('GET', `/api/admin/enquiries/${eid}`, null, { auth: true });
check('Status change logged in notes', r.data?.notes?.some((n) => /CONFIRMED/.test(n.text)));
r = await call('GET', '/api/admin/dashboard', null, { auth: true });
check('Dashboard counts real data', r.status === 200 && r.data.total >= 1 && r.data.confirmed >= 1 && r.data.upcoming.some((e) => e.reference === ref));
r = await call('GET', `/api/admin/drivers/${did}/bookings`, null, { auth: true });
check('Driver shows assigned booking', r.status === 200 && r.data.some((e) => e.reference === ref));

r = await call('POST', '/api/contact', { name: 'Smoke', phone: '9876543210', message: 'Hello from smoke test', website: '' });
check('Contact form saved', r.status === 201);

r = await call('PUT', '/api/admin/settings', { tagline: 'Smoke tagline' }, { auth: true });
check('Website settings editable', r.status === 200 && r.data?.tagline === 'Smoke tagline');
r = await call('GET', '/api/settings');
check('Settings change appears on public API', r.data?.tagline === 'Smoke tagline');


// ---------- security ----------
console.log('\n-- security --');
r = await raw('/api/health');
check('Security headers present (CSP, nosniff, no X-Powered-By)', !!r.headers.get('content-security-policy') && r.headers.get('x-content-type-options') === 'nosniff' && !r.headers.get('x-powered-by'));
r = await call('POST', '/api/enquiries', { ...good, phone: { $gt: '' } });
check('NoSQL operator in request body is rejected', r.status === 400);
r = await call('POST', '/api/auth/login', { email: { $gt: '' }, password: { $gt: '' } });
check('NoSQL operator in login is rejected', r.status === 400);
r = await call('PUT', '/api/admin/settings', { mapsUrl: 'javascript:alert(1)' }, { auth: true });
check('javascript: link rejected in settings', r.status === 400);
r = await call('PUT', '/api/admin/settings', { mapsEmbedUrl: 'https://evil.example/x' }, { auth: true });
check('Map embed restricted to google.com/maps', r.status === 400);
r = await call('POST', '/api/admin/vehicles', { name: 'XSS', category: 'Sedan', passengerCapacity: 4, imageUrl: 'javascript:alert(1)' }, { auth: true });
check('javascript: image URL rejected on vehicles', r.status === 400);
r = await raw('/about/');
check('Trailing-slash URLs 301-redirect to canonical', r.status === 301);

const adminCookie = cookie;
const staffEmail = `smoke-staff-${Date.now()}@example.com`, staffPw = 'SmokeStaff#12345';
r = await call('POST', '/api/admin/users', { name: 'Smoke Staff', email: staffEmail, password: staffPw, role: 'STAFF' }, { auth: true });
const staffId = r.data?._id;
check('Super admin can create a staff user', r.status === 201 && !!staffId, JSON.stringify(r.data));
cookie = '';
r = await call('POST', '/api/auth/login', { email: staffEmail, password: staffPw });
check('Staff user can sign in', r.status === 200 && r.data?.user?.role === 'STAFF');
r = await call('GET', '/api/admin/users', null, { auth: true });
check('Staff cannot list admin users (403)', r.status === 403);
r = await call('GET', '/api/admin/drivers', null, { auth: true });
check('Staff cannot see driver records (403)', r.status === 403);
r = await call('PUT', '/api/admin/settings', { tagline: 'hack' }, { auth: true });
check('Staff cannot change website settings (403)', r.status === 403);
r = await call('DELETE', `/api/admin/enquiries/${eid}`, null, { auth: true });
check('Staff cannot delete enquiries (403)', r.status === 403);
r = await call('GET', '/api/admin/customers/export.csv', null, { auth: true });
check('Staff cannot export customer CSV (403)', r.status === 403);
cookie = adminCookie;
r = await call('DELETE', `/api/admin/users/${staffId}`, null, { auth: true });
check('Staff user removed', r.status === 200);

// ---------- gallery, SEO pages, sitemap ----------
console.log('\n-- gallery / SEO --');
r = await call('POST', '/api/admin/gallery', { url: 'https://example.com/photo.jpg', alt: 'Smoke photo', order: 0, isVisible: true }, { auth: true });
const gid = r.data?._id;
check('Gallery photo added', r.status === 201 && !!gid, JSON.stringify(r.data));
r = await call('GET', '/api/gallery');
check('Gallery photo visible publicly', Array.isArray(r.data) && r.data.some((g) => g._id === gid));
await call('DELETE', `/api/admin/gallery/${gid}`, null, { auth: true });

r = await call('POST', '/api/admin/pages', { slug: 'admin', title: 'Bad', content: 'x' }, { auth: true });
check('Reserved page address rejected', r.status === 400);
r = await call('POST', '/api/admin/pages', { slug: 'smoke-test-page', title: 'Smoke Test Taxi Page', metaDescription: 'Smoke test', content: 'Hello\n\n## Heading\n\n- a\n- b', isVisible: true }, { auth: true });
const pid = r.data?._id;
check('SEO landing page created', r.status === 201 && !!pid, JSON.stringify(r.data));
r = await call('GET', '/api/pages/smoke-test-page');
check('Landing page served publicly', r.status === 200 && r.data?.title === 'Smoke Test Taxi Page');

r = await raw('/sitemap.xml');
check('sitemap.xml lists pages', r.status === 200 && r.text.includes('<urlset') && r.text.includes('/smoke-test-page'));
r = await raw('/robots.txt');
check('robots.txt blocks /admin and points to sitemap', r.text.includes('Disallow: /admin') && r.text.includes('Sitemap:'));

r = await raw('/');
if (r.text.includes('id="root"')) {
  check('Home HTML has server-rendered title, canonical, Open Graph and JSON-LD', /<title>[^<]+<\/title>/.test(r.text) && r.text.includes('rel="canonical"') && r.text.includes('og:title') && r.text.includes('application/ld+json') && r.text.includes('FAQPage'));
  r = await raw('/smoke-test-page');
  check('Landing page HTML has its own title and returns 200', r.status === 200 && r.text.includes('Smoke Test Taxi Page'));
  r = await raw('/no-such-page-xyz');
  check('Unknown URL returns a real 404 status', r.status === 404);
} else console.log('SKIP  server-rendered SEO checks (client build not found; run: npm run build)');
await call('DELETE', `/api/admin/pages/${pid}`, null, { auth: true });

// cleanup
await call('DELETE', `/api/admin/enquiries/${eid}`, null, { auth: true });
await call('DELETE', `/api/admin/vehicles/${vid}`, null, { auth: true });
r = await call('DELETE', `/api/admin/drivers/${did}`, null, { auth: true });
check('Cleanup (delete enquiry, vehicle, driver)', r.status === 200);
r = await call('GET', '/api/admin/customers?q=Smoke', null, { auth: true });
for (const c of r.data?.items || []) if (c.name === 'Smoke Tester') console.log('note: a "Smoke Tester" customer record remains; delete it in MongoDB if you want.');

r = await call('GET', '/api/auth/me');
check('Unauthenticated /auth/me rejected', r.status === 401);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
