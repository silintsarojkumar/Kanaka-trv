import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Seo, PageHeader, CardSkeletons, Empty, ErrorBox } from '../components/ui.jsx';
import VehicleCard from '../components/VehicleCard.jsx';
import { useFetch } from '../lib/hooks.jsx';
import { CATEGORIES } from '../lib/constants.js';

export default function Fleet() {
  const { data, loading, error } = useFetch('/vehicles');
  const [params] = useSearchParams();
  const [q, setQ] = useState(''); const [cat, setCat] = useState(CATEGORIES.includes(params.get('category')) ? params.get('category') : ''); const [cap, setCap] = useState(''); const [ac, setAc] = useState('');
  const list = useMemo(() => (data || []).filter((v) =>
    (!q || `${v.name} ${v.category}`.toLowerCase().includes(q.toLowerCase())) && (!cat || v.category === cat) &&
    (!cap || v.passengerCapacity >= Number(cap)) && (!ac || String(v.ac) === ac)), [data, q, cat, cap, ac]);
  return (
    <>
      <Seo title={cat ? `${cat} on Rent` : 'Our Fleet'} description="Browse sedans, SUVs, tempo travellers, mini buses and buses for hire from Mysuru, Karnataka." path="/fleet" />
      <PageHeader title="Our Fleet" text="Choose a vehicle category and send an enquiry. Availability is confirmed by our team." />
      <div className="container-x section">
        <div className="card mb-8 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative"><Search size={16} className="absolute left-3 top-3.5 text-slate-400" /><input aria-label="Search vehicles" className="input pl-9" placeholder="Search vehicles" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select aria-label="Category" className="input" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select aria-label="Minimum passengers" className="input" value={cap} onChange={(e) => setCap(e.target.value)}><option value="">Any capacity</option>{[4, 7, 12, 20, 30, 40].map((n) => <option key={n} value={n}>{n}+ passengers</option>)}</select>
          <select aria-label="AC" className="input" value={ac} onChange={(e) => setAc(e.target.value)}><option value="">AC and Non-AC</option><option value="true">AC</option><option value="false">Non-AC</option></select>
        </div>
        {loading ? <CardSkeletons /> : error ? <ErrorBox message={error} /> : list.length === 0
          ? <Empty title="No vehicles match" text={data.length ? 'Try clearing a filter.' : 'Fleet details have not been added yet. Please contact us for availability.'} />
          : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((v) => <VehicleCard key={v._id} v={v} />)}</div>}
      </div>
    </>
  );
}
