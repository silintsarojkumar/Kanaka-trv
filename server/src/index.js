import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import { Vehicle, Route, Page } from './models/index.js';
import { seoMiddleware, siteBase } from './seo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const prod = process.env.NODE_ENV === 'production';

// Number of reverse proxies in front of this server (Render = 1; Render behind a Netlify /api proxy = 2).
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS ?? 1));
app.set('query parser', 'simple'); // no nested objects in query strings (blocks ?status[$ne]=x style injection)
app.disable('x-powered-by');

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'img-src': ["'self'", 'data:', 'https:'],          // Cloudinary / vehicle / hero images
      'frame-src': ["'self'", 'https://www.google.com'],  // Google Maps embed only
      'script-src': ["'self'"],
      'object-src': ["'none'"],
      'base-uri': ["'self'"],
      'form-action': ["'self'"],
      'frame-ancestors': ["'self'"],
      'upgrade-insecure-requests': prod ? [] : null,      // would break http://localhost in production-build tests
    },
  },
  crossOriginResourcePolicy: { policy: 'same-site' },
}));
app.use((_req, res, next) => { res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'); next(); });

const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim());
app.use(cors({ origin: origins, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());

// Reject NoSQL-operator keys ($gt, a.b) anywhere in bodies or queries
const bad = (o, d = 0) => d > 8 || (Array.isArray(o) ? o.some((x) => bad(x, d + 1)) : o && typeof o === 'object' ? Object.keys(o).some((k) => k.startsWith('$') || k.includes('.') || bad(o[k], d + 1)) : false);
app.use((req, res, next) => (bad(req.body) || bad(req.query) ? res.status(400).json({ error: 'Invalid request.' }) : next()));

// Canonical URLs: no trailing slash
app.use((req, res, next) => {
  if (req.path.length > 1 && req.path.endsWith('/') && !req.path.startsWith('/api')) return res.redirect(301, req.path.replace(/\/+$/, '') + req.url.slice(req.path.length));
  next();
});

app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false, skip: () => process.env.DISABLE_RATE_LIMIT === 'true' && !prod }));
app.use(['/api/admin', '/api/auth'], (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// ---- Dynamic robots.txt and sitemap.xml ----
app.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${siteBase(req)}/sitemap.xml\n`));
app.get('/sitemap.xml', async (req, res, next) => {
  try {
    const base = siteBase(req);
    const day = (d) => d.toISOString().slice(0, 10);
    const [vehicles, routes, pages] = await Promise.all([Vehicle.find({ isVisible: true }).select('_id updatedAt'), Route.find({ isVisible: true }).select('_id updatedAt'), Page.find({ isVisible: true }).select('slug updatedAt')]);
    const urls = [['', 1.0], ['/about', 0.6], ['/services', 0.8], ['/fleet', 0.9], ['/routes', 0.8], ['/booking', 0.8], ['/contact', 0.7], ['/privacy', 0.2], ['/terms', 0.2]]
      .map(([p, pr]) => `<url><loc>${base}${p || '/'}</loc><priority>${pr}</priority></url>`)
      .concat(pages.map((x) => `<url><loc>${base}/${x.slug}</loc><lastmod>${day(x.updatedAt)}</lastmod><priority>0.8</priority></url>`))
      .concat(vehicles.map((v) => `<url><loc>${base}/fleet/${v._id}</loc><lastmod>${day(v.updatedAt)}</lastmod><priority>0.6</priority></url>`))
      .concat(routes.map((r) => `<url><loc>${base}/routes/${r._id}</loc><lastmod>${day(r.updatedAt)}</lastmod><priority>0.6</priority></url>`));
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  } catch (e) { next(e); }
});

// ---- Serve the built React app with server-side SEO tags (single-service deployment) ----
const dist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get(/^\/(?!api\/).*/, seoMiddleware(dist));
  console.log('Serving client build from', dist);
}
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: Object.values(err.errors || {}).map((e) => e.message).join(' ') || 'Invalid data.' });
  }
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Image must be under 3 MB.' });
  if (err.code === 11000) return res.status(409).json({ error: 'That record already exists.' });
  const status = err.status && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again.' : err.message });
});

const port = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(port, () => console.log(`Server running on port ${port}`)))
  .catch((e) => { console.error(e.message); process.exit(1); });
