import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle, MapPin, ArrowRight, ShieldCheck, Phone, Navigation } from 'lucide-react';
import { Seo, CardSkeletons, Empty } from '../components/ui.jsx';
import VehicleCard from '../components/VehicleCard.jsx';
import { useFetch, useSettings } from '../lib/hooks.jsx';
import { waLink, CATEGORIES } from '../lib/constants.js';
import { TrustStrip, GroupGuide, Highlight, FareInfo, Stats, Testimonials, ServiceAreas, Faq, Gallery, CtaBand } from '../components/Sections.jsx';

const STEPS = [
  ['Send your enquiry', 'Tell us where, when and how many are travelling.'],
  ['We contact you', 'Our team calls or messages you to understand the trip.'],
  ['Receive a quotation', 'We share the vehicle options and fare for your trip.'],
  ['Confirm your booking', 'Once you agree, we confirm the booking with you manually.'],
];

function QuickWidget() {
  const nav = useNavigate();
  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const q = new URLSearchParams(Object.fromEntries([...f].filter(([, v]) => v)));
    nav(`/booking?${q}`);
  };
  return (
    <form onSubmit={submit} className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end" aria-label="Quick booking enquiry">
      <div><label className="label" htmlFor="q-pickup">Pickup</label><input id="q-pickup" name="pickup" className="input" placeholder="e.g. Mysuru" /></div>
      <div><label className="label" htmlFor="q-dest">Destination</label><input id="q-dest" name="destination" className="input" /></div>
      <div><label className="label" htmlFor="q-date">Travel date</label><input id="q-date" name="travelDate" type="date" min={new Date().toLocaleDateString('en-CA')} className="input" /></div>
      <div><label className="label" htmlFor="q-pax">Passengers</label><input id="q-pax" name="passengers" type="number" min="1" className="input" /></div>
      <button className="btn-gold w-full">Request quote</button>
    </form>
  );
}

export default function Home() {
  const { settings: s } = useSettings();
  const services = useFetch('/services');
  const vehicles = useFetch('/vehicles');
  const routes = useFetch('/routes');
  const gallery = useFetch('/gallery');
  const wa = waLink(s.whatsapp, `Hello ${s.businessName}, I would like to enquire about a booking.`);
  return (
    <>
      <Seo path="/" />
      <section className="relative overflow-hidden bg-navy text-white" style={s.heroImageUrl ? { backgroundImage: `linear-gradient(rgba(11,31,58,.82),rgba(11,31,58,.82)), url(${s.heroImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
        <div className="container-x py-16 sm:py-24">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm"><MapPin size={14} className="text-gold" /> Mysuru, Karnataka</p>
          <h1 className="max-w-3xl text-4xl leading-tight text-white sm:text-5xl">{s.heroHeadline}</h1>
          <p className="mt-5 max-w-xl text-lg text-slate-300">{s.heroSubtext}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/booking" className="btn-gold px-6 py-3">Request a Booking</Link>
            <Link to="/fleet" className="btn border border-white/30 px-6 py-3 text-white hover:bg-white/10">Explore Our Fleet</Link>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa px-6 py-3"><MessageCircle size={16} /> WhatsApp us</a>
          </div>
        </div>
      </section>

      <div className="container-x relative z-10 -mt-8"><QuickWidget /></div>
      <TrustStrip items={s.trustBadges} />

      <section className="section">
        <div className="container-x">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div><h2 className="text-3xl">Our transportation services</h2><p className="mt-2 text-slate-600">Tell us what you need and we will advise on the right option.</p></div>
            <Link to="/services" className="hidden items-center gap-1 text-sm font-semibold text-royal sm:flex">All services <ArrowRight size={16} /></Link>
          </div>
          {services.loading ? <CardSkeletons n={4} /> : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {(services.data || []).slice(0, 4).map((x) => (
                <div key={x._id} className="card p-6"><h3 className="text-lg">{x.title}</h3><p className="mt-2 text-sm text-slate-600">{x.description}</p></div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-white section">
        <div className="container-x">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div><h2 className="text-3xl">Featured vehicles</h2><p className="mt-2 text-slate-600">Share your group size and we will recommend a suitable vehicle.</p></div>
            <Link to="/fleet" className="hidden items-center gap-1 text-sm font-semibold text-royal sm:flex">Full fleet <ArrowRight size={16} /></Link>
          </div>
          <ul className="mb-6 flex flex-wrap gap-2" aria-label="Browse by vehicle type">{CATEGORIES.map((c) => <li key={c}><Link to={`/fleet?category=${encodeURIComponent(c)}`} className="inline-block rounded-full border border-slate-200 bg-mist px-3.5 py-1.5 text-sm font-medium hover:border-royal hover:text-royal">{c}</Link></li>)}</ul>
          {vehicles.loading ? <CardSkeletons /> : (vehicles.data || []).length === 0
            ? <Empty title="Fleet details coming soon" text="Contact us to know which vehicles are available for your trip."><a href={wa} className="btn-wa">Ask on WhatsApp</a></Empty>
            : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{vehicles.data.slice(0, 3).map((v) => <VehicleCard key={v._id} v={v} />)}</div>}
        </div>
      </section>

      <GroupGuide rows={s.groupGuide} />

      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl">Why choose {s.businessName}</h2>
            <ul className="mt-6 space-y-5">
              {(s.whyChoose || []).map((w) => (
                <li key={w.title} className="flex gap-4"><ShieldCheck className="mt-1 shrink-0 text-royal" size={22} /><div><h3 className="text-base">{w.title}</h3><p className="text-sm text-slate-600">{w.text}</p></div></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-3xl">How an enquiry works</h2>
            <ol className="mt-6 space-y-4">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="card flex gap-4 p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-gold">{i + 1}</span><div><h3 className="text-base">{t}</h3><p className="text-sm text-slate-600">{d}</p></div></li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <Highlight s={s} />
      <FareInfo items={s.fareInfo} />
      <Stats items={s.stats} />
      <Gallery images={gallery.data || []} mapsUrl={s.mapsUrl} />

      {(routes.data || []).length > 0 && (
        <section className="bg-white section">
          <div className="container-x">
            <h2 className="mb-8 text-3xl">Routes we serve</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {routes.data.slice(0, 6).map((r) => (
                <Link key={r._id} to={`/routes/${r._id}`} className="card flex items-center justify-between p-5 hover:border-royal">
                  <span className="font-semibold text-navy">{r.from} to {r.to}</span><ArrowRight size={18} className="text-royal" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <Testimonials items={s.testimonials} />
      <ServiceAreas items={s.serviceAreas} />
      <Faq items={s.faqs} />

      <section className="section">
        <div className="container-x grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl">Visit or call us</h2>
            <p className="mt-4 flex gap-2 text-slate-700"><MapPin className="mt-1 shrink-0 text-royal" size={18} />{s.address}</p>
            <p className="mt-3 flex gap-2"><Phone className="shrink-0 text-royal" size={18} /><a href={`tel:${s.phone}`} className="font-semibold text-navy">{s.phone}</a></p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={s.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary"><Navigation size={16} /> Get directions</a>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa"><MessageCircle size={16} /> WhatsApp</a>
            </div>
          </div>
          <iframe title={`${s.businessName} location map`} src={s.mapsEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-72 w-full rounded-2xl border border-slate-200" />
        </div>
      </section>
      <CtaBand s={s} />
    </>
  );
}
