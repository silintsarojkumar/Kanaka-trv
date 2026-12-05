import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Seo, PageHeader, CardSkeletons, Empty, ErrorBox } from '../components/ui.jsx';
import { useFetch, useSettings } from '../lib/hooks.jsx';
import { waLink } from '../lib/constants.js';

export default function RoutesPage() {
  const { data, loading, error } = useFetch('/routes');
  const { settings: s } = useSettings();
  return (
    <>
      <Seo title="Routes" description="Popular outstation and local travel routes from Mysuru, Karnataka. Request a quotation for your route." path="/routes" />
      <PageHeader title="Routes" text="Request a quotation for any route. Do not see yours? Tell us where you want to go." />
      <div className="container-x section">
        {loading ? <CardSkeletons /> : error ? <ErrorBox message={error} /> : data.length === 0
          ? <Empty title="Routes will be listed soon" text="You can still request a quotation for any route."><a className="btn-wa" href={waLink(s.whatsapp, 'Hello, I would like a quotation for a trip.')}>Ask on WhatsApp</a></Empty>
          : <>
            <div className="card overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Routes with distance, duration and suggested vehicle</caption>
              <thead><tr className="bg-slate-50 text-slate-600"><th className="px-4 py-3">Route</th><th className="px-4 py-3">Distance</th><th className="px-4 py-3">Drive time</th><th className="px-4 py-3">Usually booked as</th><th className="px-4 py-3"><span className="sr-only">Fare</span></th></tr></thead>
              <tbody>{data.map((r) => (
                <tr key={r._id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-semibold"><Link to={`/routes/${r._id}`} className="inline-flex items-center gap-2 text-navy hover:text-royal">{r.from} <ArrowRight size={14} className="text-royal" /> {r.to}</Link></td>
                  <td className="px-4 py-3">{r.distanceKm != null ? `${r.distanceKm} km` : 'On request'}</td><td className="px-4 py-3">{r.duration || 'On request'}</td>
                  <td className="px-4 py-3 text-slate-600">{r.vehicleCategories?.join(', ') || 'Any'}</td>
                  <td className="px-4 py-3"><a className="font-semibold text-emerald-700" target="_blank" rel="noopener noreferrer" href={waLink(s.whatsapp, `Hello ${s.businessName}, please share the fare for ${r.from} to ${r.to}. Date: `)}>Get fare</a></td>
                </tr>))}</tbody></table></div>
            <p className="mt-4 text-sm text-slate-600">Distances and times are shown only where verified and depend on pickup point, traffic and stops. Do not see your route? <Link className="font-semibold text-royal" to="/booking">Tell us where you are going.</Link></p>
          </>}
      </div>
    </>
  );
}
