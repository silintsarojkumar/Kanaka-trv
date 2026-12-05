// Server-side SEO: injects per-page <title>, description, canonical, Open Graph / Twitter tags,
// JSON-LD structured data and a <noscript> fallback into the React app's index.html,
// so crawlers and link previews see real content without running JavaScript.
import fs from 'fs';
import path from 'path';
import { getSettings, Vehicle, Route, Page } from './models/index.js';

const attr = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const clip = (s, n) => (String(s).length > n ? `${String(s).slice(0, n - 1).trim()}…` : String(s));

let cache = { at: 0, s: null };
export const clearSeoCache = () => { cache = { at: 0, s: null }; };
async function settings() {
  if (!cache.s || Date.now() - cache.at > 30000) cache = { at: Date.now(), s: (await getSettings()).toObject() };
  return cache.s;
}

export function siteBase(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = /^[a-z0-9.-]+(:\d+)?$/i.test(req.get('host') || '') ? req.get('host') : 'localhost';
  return `${req.protocol}://${host}`;
}

const STATIC = {
  '/about': ['About Us', (s) => `About ${s.businessName}, a private bus and taxi transportation business in Mysuru, Karnataka.`],
  '/services': ['Bus & Taxi Services in Mysuru', () => 'Private bus, taxi, airport transfer, outstation, group, corporate and event transportation from Mysuru, Karnataka.'],
  '/fleet': ['Our Fleet', () => 'Browse sedans, SUVs, Force Urbania, tempo travellers, mini buses and buses for hire from Mysuru, Karnataka.'],
  '/routes': ['Routes', () => 'Outstation and local travel routes from Mysuru, Karnataka. Request a quotation for your route.'],
  '/booking': ['Request a Booking', (s) => `Send a bus or taxi booking enquiry to ${s.businessName}, Mysuru. Our team will contact you with a quotation.`],
  '/contact': ['Contact Us', (s) => `Contact ${s.businessName} in Mysuru, Karnataka by phone, WhatsApp or the enquiry form.`],
  '/privacy': ['Privacy Policy', () => 'How we collect and use your enquiry details.'],
  '/terms': ['Terms & Conditions', () => 'Terms for booking enquiries and travel.'],
};
const NAV = [['/', 'Home'], ['/about', 'About'], ['/services', 'Services'], ['/fleet', 'Fleet'], ['/routes', 'Routes'], ['/booking', 'Request a booking'], ['/contact', 'Contact']];

const business = (s, base, image) => ({
  '@context': 'https://schema.org', '@type': 'TravelAgency', '@id': `${base}/#business`, name: s.businessName, url: base,
  description: s.siteDescription, telephone: s.phone, ...(s.email ? { email: s.email } : {}), ...(image ? { image } : {}),
  hasMap: s.mapsUrl, areaServed: { '@type': 'AdministrativeArea', name: 'Mysuru, Karnataka, India' },
  address: { '@type': 'PostalAddress', streetAddress: '345/A, 11th Cross Road, Vivekanandana Nagar, Block G, Ramakrishnanagar', addressLocality: 'Mysuru', addressRegion: 'Karnataka', postalCode: '570034', addressCountry: 'IN' },
  geo: { '@type': 'GeoCoordinates', latitude: 12.2766922, longitude: 76.62014 },
  ...(s.sameAs?.length ? { sameAs: s.sameAs } : {}),
});
const crumbs = (base, items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: base + p })) });

export function seoMiddleware(distDir) {
  const tpl = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  return async (req, res, next) => {
    try {
      const s = await settings();
      const base = siteBase(req);
      const p = req.path.replace(/\/+$/, '') || '/';
      let title = s.siteTitle, desc = s.siteDescription, image = s.ogImageUrl || s.heroImageUrl || '';
      let status = 200, noindex = false, h1 = s.heroHeadline, body = s.heroSubtext;
      const extra = [];
      let m;

      if (p === '/') {
        if (s.faqs?.length) extra.push(ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: s.faqs.filter((f) => f.q && f.a).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }));
      } else if (STATIC[p]) {
        const [t, d] = STATIC[p]; title = `${t} | ${s.businessName}`; desc = d(s); h1 = t; body = desc;
        extra.push(ld(crumbs(base, [['Home', '/'], [t, p]])));
      } else if ((m = p.match(/^\/fleet\/([a-f0-9]{24})$/i))) {
        const v = await Vehicle.findOne({ _id: m[1], isVisible: true });
        if (v) {
          title = `${v.name} | ${s.businessName}`; desc = clip(v.description || `${v.name} (${v.category}), ${v.passengerCapacity} passengers, available on request from ${s.businessName}, Mysuru.`, 160);
          image = v.imageUrl || image; h1 = v.name; body = desc;
          extra.push(ld(crumbs(base, [['Home', '/'], ['Fleet', '/fleet'], [v.name, p]])));
          extra.push(ld({ '@context': 'https://schema.org', '@type': 'Product', name: v.name, category: v.category, description: desc, ...(v.imageUrl ? { image: v.imageUrl } : {}),
            brand: { '@type': 'Brand', name: s.businessName }, ...(v.startingFare ? { offers: { '@type': 'Offer', priceCurrency: 'INR', price: v.startingFare, availability: v.status === 'AVAILABLE' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: base + p } } : {}) }));
        } else { status = 404; noindex = true; }
      } else if ((m = p.match(/^\/routes\/([a-f0-9]{24})$/i))) {
        const r = await Route.findOne({ _id: m[1], isVisible: true });
        if (r) {
          title = `${r.from} to ${r.to} | ${s.businessName}`; desc = clip(r.description || `Request a quotation for bus or taxi travel from ${r.from} to ${r.to} with ${s.businessName}, Mysuru.`, 160);
          h1 = `${r.from} to ${r.to}`; body = desc;
          extra.push(ld(crumbs(base, [['Home', '/'], ['Routes', '/routes'], [h1, p]])));
        } else { status = 404; noindex = true; }
      } else if (p.startsWith('/admin')) {
        title = `Admin | ${s.businessName}`; noindex = true;
      } else if ((m = p.match(/^\/([a-z0-9-]{1,80})$/)) && (await Page.findOne({ slug: m[1], isVisible: true }))) {
        const pg = await Page.findOne({ slug: m[1], isVisible: true });
        title = pg.metaTitle || `${pg.title} | ${s.businessName}`; desc = pg.metaDescription || clip(pg.content.replace(/[#*-]/g, '').replace(/\s+/g, ' ').trim(), 160) || s.siteDescription;
        h1 = pg.title; body = desc;
        extra.push(ld(crumbs(base, [['Home', '/'], [pg.title, p]])));
      } else { status = 404; noindex = true; title = `Page not found | ${s.businessName}`; h1 = 'Page not found'; body = ''; }

      const url = base + (p === '/' ? '/' : p);
      const head = [
        noindex ? '<meta name="robots" content="noindex,nofollow" />' : `<link rel="canonical" href="${attr(url)}" />`,
        s.googleVerification ? `<meta name="google-site-verification" content="${attr(s.googleVerification)}" />` : '',
        s.bingVerification ? `<meta name="msvalidate.01" content="${attr(s.bingVerification)}" />` : '',
        `<meta property="og:site_name" content="${attr(s.businessName)}" />`, `<meta property="og:type" content="website" />`, `<meta property="og:locale" content="en_IN" />`,
        `<meta property="og:title" content="${attr(title)}" />`, `<meta property="og:description" content="${attr(desc)}" />`, `<meta property="og:url" content="${attr(url)}" />`,
        image ? `<meta property="og:image" content="${attr(image)}" />` : '', `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
        `<meta name="twitter:title" content="${attr(title)}" />`, `<meta name="twitter:description" content="${attr(desc)}" />`, image ? `<meta name="twitter:image" content="${attr(image)}" />` : '',
        noindex ? '' : ld(business(s, base, image)), ...extra,
      ].filter(Boolean).join('\n    ');

      const noscript = `<noscript><div style="max-width:720px;margin:24px auto;font-family:sans-serif;padding:0 16px"><h1>${attr(h1)}</h1><p>${attr(body)}</p><p>${attr(s.businessName)}, ${attr(s.address)}. Phone: <a href="tel:${attr(s.phone)}">${attr(s.phone)}</a></p><nav>${NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join(' | ')}</nav><p>Please enable JavaScript to use the booking form.</p></div></noscript>`;

      const html = tpl
        .replace('<html lang="en">', () => '<html lang="en-IN" data-ssr-seo="1">')
        .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${attr(title)}</title>`)
        .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${attr(desc)}" />`)
        .replace('</head>', () => `    ${head}\n  </head>`)
        .replace('<div id="root"></div>', () => `<div id="root"></div>\n    ${noscript}`);
      res.status(status).type('html').set('Cache-Control', 'no-cache').send(html);
    } catch (e) { next(e); }
  };
}
