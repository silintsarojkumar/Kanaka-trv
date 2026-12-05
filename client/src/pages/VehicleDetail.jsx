import { Link, useParams } from 'react-router-dom';
import { Users, Luggage, Snowflake, MessageCircle, Check } from 'lucide-react';
import { Seo, Spinner, ErrorBox } from '../components/ui.jsx';
import { VehicleImage, STATUS_LABEL } from '../components/VehicleCard.jsx';
import { useFetch, useSettings } from '../lib/hooks.jsx';
import { inr, waLink } from '../lib/constants.js';

export default function VehicleDetail() {
  const { id } = useParams();
  const { settings: s } = useSettings();
  const { data: v, loading, error } = useFetch(`/vehicles/${id}`);
  if (loading) return <Spinner />;
  if (error) return <div className="container-x section"><ErrorBox message="This vehicle could not be found." /><Link to="/fleet" className="btn-primary mt-4">Back to fleet</Link></div>;
  return (
    <>
      <Seo title={v.name} description={v.description || `${v.name} (${v.category}) available on request from ${s.businessName}, Mysuru.`} path={`/fleet/${v._id}`} />
      <div className="container-x section grid gap-10 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl"><VehicleImage v={v} className="h-72 sm:h-96" /></div>
        <div>
          <p className="text-sm font-semibold text-royal">{v.category}</p>
          <h1 className="mt-1 text-3xl">{v.name}</h1>
          <ul className="mt-4 flex flex-wrap gap-5 text-slate-700">
            <li className="flex items-center gap-2"><Users size={18} /> {v.passengerCapacity} passengers</li>
            <li className="flex items-center gap-2"><Luggage size={18} /> {v.luggageCapacity} bags</li>
            <li className="flex items-center gap-2"><Snowflake size={18} /> {v.ac ? 'AC' : 'Non-AC'}</li>
          </ul>
          <p className="mt-4 text-sm font-medium text-slate-600">{STATUS_LABEL[v.status]}{v.startingFare ? ` · Starting fare ${inr(v.startingFare)}` : ''}</p>
          {v.description && <p className="mt-5 text-slate-700">{v.description}</p>}
          {v.amenities?.length > 0 && (<><h2 className="mt-6 text-lg">Amenities</h2><ul className="mt-2 grid gap-2 sm:grid-cols-2">{v.amenities.map((a) => <li key={a} className="flex items-center gap-2 text-sm"><Check size={16} className="text-emerald-600" />{a}</li>)}</ul></>)}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to={`/booking?vehicle=${v._id}&vehicleCategory=${encodeURIComponent(v.category)}`} className="btn-primary px-6 py-3">Request booking</Link>
            <a href={waLink(s.whatsapp, `Hello ${s.businessName}, I am interested in the ${v.name} (${v.category}). Please share availability and fare.`)} target="_blank" rel="noopener noreferrer" className="btn-wa px-6 py-3"><MessageCircle size={16} /> WhatsApp</a>
          </div>
        </div>
      </div>
    </>
  );
}
