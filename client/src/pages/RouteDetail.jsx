import { Link, useParams } from 'react-router-dom';
import { Seo, Spinner, ErrorBox } from '../components/ui.jsx';
import { useFetch } from '../lib/hooks.jsx';

export default function RouteDetail() {
  const { id } = useParams();
  const { data: r, loading, error } = useFetch(`/routes/${id}`);
  if (loading) return <Spinner />;
  if (error) return <div className="container-x section"><ErrorBox message="This route could not be found." /><Link to="/routes" className="btn-primary mt-4">All routes</Link></div>;
  return (
    <>
      <Seo title={`${r.from} to ${r.to}`} description={`Request a quotation for travel from ${r.from} to ${r.to}.`} path={`/routes/${r._id}`} />
      <div className="container-x section max-w-3xl">
        <h1 className="text-3xl">{r.from} to {r.to}</h1>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          {r.distanceKm != null && <div className="card p-4"><dt className="text-sm text-slate-500">Distance</dt><dd className="font-semibold">{r.distanceKm} km</dd></div>}
          {r.duration && <div className="card p-4"><dt className="text-sm text-slate-500">Estimated duration</dt><dd className="font-semibold">{r.duration}</dd></div>}
        </dl>
        {r.description && <p className="mt-6 text-slate-700">{r.description}</p>}
        {r.vehicleCategories?.length > 0 && <p className="mt-6 text-sm"><b>Vehicle categories:</b> {r.vehicleCategories.join(', ')}</p>}
        <Link to={`/booking?pickup=${encodeURIComponent(r.from)}&destination=${encodeURIComponent(r.to)}`} className="btn-primary mt-8 px-6 py-3">Request quotation</Link>
      </div>
    </>
  );
}
