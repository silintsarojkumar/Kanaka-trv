import { Link } from 'react-router-dom';
import { useFetch } from '../lib/hooks.jsx';
import { fmtDate } from '../lib/constants.js';
import { Spinner, ErrorBox, Empty } from '../components/ui.jsx';
import { Badge } from './shared.jsx';

export default function Dashboard() {
  const { data, loading, error } = useFetch('/admin/dashboard');
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  const cards = [['Total enquiries', data.total], ['New enquiries', data.fresh], ['Confirmed bookings', data.confirmed], ['Vehicles', data.vehicles], ['Customers', data.customers]];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{cards.map(([l, n]) => <div key={l} className="card p-5"><p className="text-sm text-slate-500">{l}</p><p className="mt-1 text-3xl font-extrabold text-navy">{n}</p></div>)}</div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5"><div className="mb-3 flex justify-between"><h2 className="text-lg">Recent enquiries</h2><Link to="/admin/enquiries" className="text-sm text-royal">View all</Link></div>
          {data.recent.length === 0 ? <Empty title="No enquiries yet" /> : <ul className="divide-y divide-slate-100">{data.recent.map((e) => (
            <li key={e._id} className="flex items-center justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{e.customerName}</p><p className="text-slate-500">{e.pickup} to {e.destination} · {fmtDate(e.travelDate)}</p></div><Badge status={e.status} /></li>))}</ul>}
        </section>
        <section className="card p-5"><h2 className="mb-3 text-lg">Upcoming confirmed bookings</h2>
          {data.upcoming.length === 0 ? <Empty title="No upcoming confirmed bookings" /> : <ul className="divide-y divide-slate-100">{data.upcoming.map((e) => (
            <li key={e._id} className="py-3 text-sm"><p className="font-semibold">{e.customerName} · {fmtDate(e.travelDate)}</p><p className="text-slate-500">{e.pickup} to {e.destination}</p><p className="text-slate-500">Vehicle: {e.assignedVehicle?.name || 'Not assigned'} · Driver: {e.assignedDriver?.name || 'Not assigned'}</p></li>))}</ul>}
        </section>
      </div>
    </div>
  );
}
