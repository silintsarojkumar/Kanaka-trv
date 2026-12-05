import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, MessageCircle, Phone, Quote, X, MapPin } from 'lucide-react';
import { waLink } from '../lib/constants.js';

export const Heading = ({ eyebrow, title, text }) => (
  <div className="mb-8">
    {eyebrow && <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-royal">{eyebrow}</p>}
    <h2 className="text-3xl">{title}</h2>
    {text && <p className="mt-2 max-w-2xl text-slate-600">{text}</p>}
  </div>
);

export function TrustStrip({ items = [] }) {
  if (!items.length) return null;
  return (
    <div className="container-x mt-10"><ul className="grid gap-4 sm:grid-cols-3">
      {items.map((b) => (<li key={b.title} className="flex gap-3"><BadgeCheck className="mt-0.5 shrink-0 text-royal" size={22} /><div><p className="font-semibold text-navy">{b.title}</p><p className="text-sm text-slate-600">{b.text}</p></div></li>))}
    </ul></div>
  );
}

export function GroupGuide({ rows = [] }) {
  if (!rows.length) return null;
  return (
    <section className="section"><div className="container-x">
      <Heading eyebrow="Pick by headcount" title="How many people are travelling?" text="A quick guide to the right vehicle. Tell us your bag count too, and we will confirm the best fit." />
      <div className="card overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm">
        <caption className="sr-only">Choosing a vehicle by group size</caption>
        <thead><tr className="bg-slate-50 text-slate-600"><th className="px-4 py-3">Group size</th><th className="px-4 py-3">Vehicle</th><th className="px-4 py-3">Typical use</th><th className="px-4 py-3"><span className="sr-only">Action</span></th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.size} className="border-t border-slate-100"><td className="px-4 py-3 font-semibold text-navy">{r.size}</td><td className="px-4 py-3">{r.vehicle}</td><td className="px-4 py-3 text-slate-600">{r.use}</td>
            <td className="px-4 py-3"><Link className="font-semibold text-royal" to={`/booking?passengers=${encodeURIComponent(String(r.size).match(/\d+/)?.[0] || '')}`}>Enquire</Link></td></tr>))}</tbody>
      </table></div>
    </div></section>
  );
}

export function Highlight({ s }) {
  if (!s.highlightTitle && !s.highlightText) return null;
  return (
    <section className="bg-white section"><div className="container-x grid gap-8 lg:grid-cols-2">
      <div><h2 className="text-3xl">{s.highlightTitle}</h2><p className="mt-3 text-slate-700">{s.highlightText}</p></div>
      {s.highlightPoints?.length > 0 && <ul className="space-y-3">{s.highlightPoints.map((p) => <li key={p} className="card flex gap-3 p-4 text-sm"><BadgeCheck className="mt-0.5 shrink-0 text-emerald-600" size={18} />{p}</li>)}</ul>}
    </div></section>
  );
}

export function FareInfo({ items = [] }) {
  if (!items.length) return null;
  return (
    <section className="section"><div className="container-x max-w-3xl">
      <Heading eyebrow="How fares work" title="What is in the number we quote you" />
      <ul className="space-y-3">{items.map((t) => <li key={t} className="card p-4 text-sm text-slate-700">{t}</li>)}</ul>
    </div></section>
  );
}

export function Stats({ items = [] }) {
  if (!items.length) return null;
  return (
    <section className="bg-navy py-12"><div className="container-x grid gap-6 text-center sm:grid-cols-2 lg:grid-cols-4">
      {items.map((x) => <div key={x.label}><p className="text-4xl font-extrabold text-gold">{x.value}</p><p className="mt-1 text-sm text-slate-300">{x.label}</p></div>)}
    </div></section>
  );
}

export function Testimonials({ items = [] }) {
  if (!items.length) return null;
  return (
    <section className="section"><div className="container-x">
      <Heading eyebrow="In their words" title="What our customers say" />
      <div className="grid gap-5 md:grid-cols-3">{items.map((t) => (
        <figure key={t.name + t.quote} className="card p-6"><Quote className="text-gold" size={22} /><blockquote className="mt-3 text-slate-700">{t.quote}</blockquote>
          <figcaption className="mt-4 text-sm"><b className="text-navy">{t.name}</b>{t.detail && <span className="block text-slate-500">{t.detail}</span>}</figcaption></figure>))}</div>
    </div></section>
  );
}

export function ServiceAreas({ items = [], title = 'Where we pick up from' }) {
  if (!items.length) return null;
  return (
    <section className="bg-white section"><div className="container-x">
      <Heading eyebrow="Pickup points" title={title} />
      <ul className="flex flex-wrap gap-2">{items.map((a) => <li key={a} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-mist px-3.5 py-1.5 text-sm"><MapPin size={13} className="text-royal" />{a}</li>)}</ul>
    </div></section>
  );
}

export function Faq({ items = [] }) {
  const list = items.filter((f) => f.q && f.a);
  if (!list.length) return null;
  return (
    <section className="section"><div className="container-x max-w-3xl">
      <Heading eyebrow="Before you book" title="Questions we get asked most" />
      <div className="space-y-3">{list.map((f) => (
        <details key={f.q} className="card group p-5"><summary className="cursor-pointer list-none font-semibold text-navy marker:hidden">{f.q}</summary><p className="mt-3 text-sm text-slate-700">{f.a}</p></details>))}</div>
    </div></section>
  );
}

export function Gallery({ images = [], mapsUrl }) {
  const [open, setOpen] = useState(null);
  useEffect(() => {
    if (open === null) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  if (!images.length) return null;
  return (
    <section className="bg-white section"><div className="container-x">
      <Heading eyebrow="See for yourself" title="Our vehicles, before you book" />
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{images.map((g, i) => (
        <li key={g._id}><button onClick={() => setOpen(i)} className="block aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-100" aria-label={`Enlarge photo: ${g.alt || 'vehicle photo'}`}>
          <img src={g.url} alt={g.alt || 'Kanaka Travels vehicle'} loading="lazy" decoding="async" className="h-full w-full object-cover transition hover:scale-105" /></button></li>))}</ul>
      {mapsUrl && <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block text-sm font-semibold text-royal">More photos on Google Maps</a>}
      {open !== null && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={() => setOpen(null)}>
          <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white" aria-label="Close photo"><X /></button>
          <img src={images[open].url} alt={images[open].alt || 'Kanaka Travels vehicle'} className="max-h-[88vh] max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div></section>
  );
}

export function CtaBand({ s }) {
  return (
    <section className="bg-navy py-14 text-center text-white"><div className="container-x">
      <h2 className="text-3xl text-white">{s.ctaTitle}</h2><p className="mx-auto mt-3 max-w-xl text-slate-300">{s.ctaText}</p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to="/booking" className="btn-gold px-6 py-3">Request a Booking</Link>
        <a href={waLink(s.whatsapp, `Hello ${s.businessName}, I need a quote.`)} target="_blank" rel="noopener noreferrer" className="btn-wa px-6 py-3"><MessageCircle size={16} /> Chat on WhatsApp</a>
        <a href={`tel:${s.phone}`} className="btn border border-white/30 px-6 py-3 text-white hover:bg-white/10"><Phone size={16} /> Call {s.phone}</a>
      </div>
    </div></section>
  );
}
