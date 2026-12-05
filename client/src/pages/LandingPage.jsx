import { Link, useParams } from 'react-router-dom';
import { Seo, Spinner } from '../components/ui.jsx';
import VehicleCard from '../components/VehicleCard.jsx';
import { CtaBand } from '../components/Sections.jsx';
import { useFetch, useSettings } from '../lib/hooks.jsx';
import NotFound from './NotFound.jsx';

function Body({ text }) {
  return text.split(/\n{2,}/).map((b, i) => {
    if (b.startsWith('## ')) return <h2 key={i} className="mt-10 text-2xl">{b.slice(3)}</h2>;
    const lines = b.split('\n');
    if (lines.every((l) => l.startsWith('- '))) return <ul key={i} className="mt-4 list-disc space-y-1 pl-6">{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
    return <p key={i} className="mt-4 text-slate-700">{b}</p>;
  });
}

export default function LandingPage() {
  const { slug } = useParams();
  const { settings: s } = useSettings();
  const { data: pg, loading, error } = useFetch(`/pages/${encodeURIComponent(slug)}`);
  const vehicles = useFetch('/vehicles');
  if (loading) return <Spinner />;
  if (error || !pg) return <NotFound />;
  const matches = (vehicles.data || []).filter((v) => pg.vehicleCategory && v.category === pg.vehicleCategory);
  return (
    <>
      <Seo rawTitle={pg.metaTitle || `${pg.title} | ${s.businessName}`} description={pg.metaDescription} path={`/${pg.slug}`} />
      <header className="bg-navy py-12 text-white sm:py-16"><div className="container-x"><h1 className="max-w-3xl text-3xl text-white sm:text-4xl">{pg.title}</h1>
        <Link to={`/booking${pg.vehicleCategory ? `?vehicleCategory=${encodeURIComponent(pg.vehicleCategory)}` : ''}`} className="btn-gold mt-6 px-6 py-3">Request a Booking</Link></div></header>
      <article className="container-x section max-w-3xl"><Body text={pg.content} /></article>
      {matches.length > 0 && <section className="container-x pb-14"><h2 className="mb-6 text-2xl">Available {pg.vehicleCategory} vehicles</h2><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{matches.map((v) => <VehicleCard key={v._id} v={v} />)}</div></section>}
      <CtaBand s={s} />
    </>
  );
}
