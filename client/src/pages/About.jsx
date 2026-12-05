import { Link } from 'react-router-dom';
import { Seo, PageHeader } from '../components/ui.jsx';
import { useSettings } from '../lib/hooks.jsx';

export default function About() {
  const { settings: s } = useSettings();
  const blocks = [['Who we are', s.aboutIntro], ['How we work', s.aboutPhilosophy], ['Our commitment to customers', s.aboutCommitment], ['Safety and comfort', s.aboutSafety]];
  return (
    <>
      <Seo title="About Us" description={`About ${s.businessName}, a private bus and taxi transportation business in Mysuru, Karnataka.`} path="/about" />
      <PageHeader title="About Us" text={s.tagline} />
      <div className="container-x section">
        <div className="grid gap-6 md:grid-cols-2">
          {blocks.map(([t, d]) => d && (<section key={t} className="card p-7"><h2 className="text-xl">{t}</h2><p className="mt-3 text-slate-600">{d}</p></section>))}
        </div>
        <div className="mt-10 text-center"><Link to="/booking" className="btn-primary px-6 py-3">Request a Booking</Link></div>
      </div>
    </>
  );
}
