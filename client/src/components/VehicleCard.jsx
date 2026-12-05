import { Link } from 'react-router-dom';
import { Users, Luggage, Snowflake, MessageCircle, Car } from 'lucide-react';
import { useSettings } from '../lib/hooks.jsx';
import { inr, waLink } from '../lib/constants.js';

export function VehicleImage({ v, className = 'h-48' }) {
  return (
    <div className={`relative w-full overflow-hidden bg-slate-100 ${className}`}>
      {v.imageUrl
        ? <img src={v.imageUrl} alt={`${v.name} - ${v.category}`} loading="lazy" className="h-full w-full object-cover" />
        : <div className="grid h-full w-full place-items-center text-slate-400"><Car size={48} /></div>}
      {(v.isPlaceholder || !v.imageUrl) && <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700">{v.isPlaceholder ? 'Demo listing' : 'Photo coming soon'}</span>}
    </div>
  );
}

export const STATUS_LABEL = { AVAILABLE: 'Available on request', UNAVAILABLE: 'Currently unavailable', MAINTENANCE: 'Under maintenance' };

export default function VehicleCard({ v }) {
  const { settings } = useSettings();
  const wa = waLink(settings.whatsapp, `Hello ${settings.businessName}, I am interested in the ${v.name} (${v.category}). Please share availability and fare.`);
  return (
    <article className="card flex flex-col overflow-hidden">
      <VehicleImage v={v} />
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold text-royal">{v.category}</p>
        <h3 className="mt-1 text-lg"><Link to={`/fleet/${v._id}`} className="hover:text-royal">{v.name}</Link></h3>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          <li className="flex items-center gap-1.5"><Users size={15} /> {v.passengerCapacity} seats</li>
          <li className="flex items-center gap-1.5"><Luggage size={15} /> {v.luggageCapacity} bags</li>
          <li className="flex items-center gap-1.5"><Snowflake size={15} /> {v.ac ? 'AC' : 'Non-AC'}</li>
        </ul>
        <p className="mt-3 text-sm text-slate-600">{STATUS_LABEL[v.status]}{v.startingFare ? ` · From ${inr(v.startingFare)}` : ''}</p>
        <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
          <Link to={`/booking?vehicle=${v._id}&vehicleCategory=${encodeURIComponent(v.category)}`} className="btn-primary">Request booking</Link>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa"><MessageCircle size={16} /> WhatsApp</a>
        </div>
      </div>
    </article>
  );
}
