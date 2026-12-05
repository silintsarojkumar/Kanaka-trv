import { Link } from 'react-router-dom';
import { Seo, PageHeader, CardSkeletons, Empty, ErrorBox } from '../components/ui.jsx';
import { useFetch } from '../lib/hooks.jsx';

export default function Services() {
  const { data, loading, error } = useFetch('/services');
  return (
    <>
      <Seo title="Bus & Taxi Services in Mysuru" description="Private bus, taxi, airport transfer, outstation, group, corporate and event transportation from Mysuru, Karnataka." path="/services" />
      <PageHeader title="Our Services" text="Send an enquiry for any of the services below and our team will confirm what we can arrange for your trip." />
      <div className="container-x section">
        {loading ? <CardSkeletons /> : error ? <ErrorBox message={error} /> : data.length === 0 ? <Empty title="Services will be listed soon" /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((x) => (
              <article key={x._id} className="card overflow-hidden">
                {x.imageUrl && <img src={x.imageUrl} alt={x.title} loading="lazy" className="h-44 w-full object-cover" />}
                <div className="p-6"><h2 className="text-lg">{x.title}</h2><p className="mt-2 text-sm text-slate-600">{x.description}</p>
                  <Link to="/booking" className="mt-4 inline-block text-sm font-semibold text-royal">Enquire now</Link></div>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
