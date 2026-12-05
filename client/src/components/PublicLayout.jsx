import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Menu, X, Phone, MessageCircle, MapPin, Mail } from 'lucide-react';
import { useFetch, useSettings } from '../lib/hooks.jsx';
import { waLink } from '../lib/constants.js';

const LINKS = [['/', 'Home'], ['/about', 'About Us'], ['/services', 'Services'], ['/fleet', 'Our Fleet'], ['/routes', 'Routes'], ['/contact', 'Contact']];

export function Logo({ light }) {
  const { settings } = useSettings();
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label={`${settings.businessName} home`}>
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-gold text-lg font-extrabold text-navy">K</span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy'}`}>{settings.businessName}</span>
    </Link>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const { settings } = useSettings();
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname]);
  const wa = waLink(settings.whatsapp, `Hello ${settings.businessName}, I would like to enquire about a booking.`);
  const cls = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'text-royal' : 'text-ink hover:text-royal'}`;
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={cls}>{label}</NavLink>)}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa"><MessageCircle size={16} /> WhatsApp</a>
          <Link to="/booking" className="btn-primary">Request a Booking</Link>
        </div>
        <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-slate-200 bg-white lg:hidden">
          <nav className="container-x flex flex-col py-3" aria-label="Mobile">
            {LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `rounded-lg px-3 py-3 font-semibold ${isActive ? 'bg-mist text-royal' : ''}`}>{label}</NavLink>)}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa"><MessageCircle size={16} /> WhatsApp</a>
              <Link to="/booking" className="btn-primary">Book now</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { settings: s } = useSettings();
  const pages = useFetch('/pages').data || [];
  return (
    <footer className="bg-navy text-slate-300">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm">{s.footerText}</p>
        </div>
        <div>
          <h2 className="mb-3 text-base text-white">Explore</h2>
          <ul className="space-y-2 text-sm">
            {LINKS.map(([to, label]) => <li key={to}><Link to={to} className="hover:text-gold">{label}</Link></li>)}
            <li><Link to="/booking" className="hover:text-gold">Request a Booking</Link></li>
          </ul>
        </div>
        {pages.length > 0 && (
          <div className="md:col-span-4"><h2 className="mb-3 text-base text-white">Popular services</h2>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">{pages.map((p) => <li key={p.slug}><Link to={`/${p.slug}`} className="hover:text-gold">{p.title}</Link></li>)}</ul></div>
        )}
        <div>
          <h2 className="mb-3 text-base text-white">Contact</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-gold" /><a href={`tel:${s.phone}`} className="hover:text-gold">{s.phone}</a></li>
            {s.email && <li className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0 text-gold" /><a href={`mailto:${s.email}`} className="hover:text-gold">{s.email}</a></li>}
            <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-gold" /><span>{s.address}</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-5 text-xs sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {s.businessName}. All rights reserved. Website by <a href="https://lichirobotics.com" target="_blank" rel="noopener noreferrer" className="hover:text-gold">Lichi Digital</a>.</p>
          <p className="flex gap-4"><Link to="/privacy" className="hover:text-gold">Privacy Policy</Link><Link to="/terms" className="hover:text-gold">Terms & Conditions</Link></p>
        </div>
      </div>
    </footer>
  );
}

export default function PublicLayout() {
  const { settings: s } = useSettings();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const ld = {
    '@context': 'https://schema.org', '@type': 'TravelAgency', name: s.businessName, telephone: s.phone, url: window.location.origin,
    description: s.siteDescription, hasMap: s.mapsUrl, areaServed: 'Mysuru, Karnataka, India',
    address: { '@type': 'PostalAddress', streetAddress: '345/A, 11th Cross Road, Vivekanandana Nagar, Block G, Ramakrishnanagar', addressLocality: 'Mysuru', addressRegion: 'Karnataka', postalCode: '570034', addressCountry: 'IN' },
    geo: { '@type': 'GeoCoordinates', latitude: 12.2766922, longitude: 76.62014 },
  };
  return (
    <>
      {!document.documentElement.dataset.ssrSeo && <Helmet><script type="application/ld+json">{JSON.stringify(ld)}</script></Helmet>}
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <Navbar />
      <main id="main" className="pb-16 md:pb-0"><Outlet /></main>
      <Footer />
      <a href={waLink(s.whatsapp, `Hello ${s.businessName}, I would like to enquire about a booking.`)} target="_blank" rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 hidden h-14 w-14 md:grid place-items-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:bg-emerald-700" aria-label="Chat on WhatsApp">
        <MessageCircle size={26} />
      </a>
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t border-slate-200 bg-white md:hidden">
        <a href={`tel:${s.phone}`} className="flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-navy"><Phone size={18} /> Call now</a>
        <a href={waLink(s.whatsapp, `Hello ${s.businessName}, I need a quote.`)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 bg-emerald-600 py-3.5 text-sm font-semibold text-white"><MessageCircle size={18} /> WhatsApp</a>
      </div>
    </>
  );
}
