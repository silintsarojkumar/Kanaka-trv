import { Link } from 'react-router-dom';
import { Seo } from '../components/ui.jsx';

export default function NotFound() {
  return (
    <div className="container-x section text-center">
      <Seo title="Page not found" noindex />
      <p className="text-6xl font-extrabold text-gold">404</p>
      <h1 className="mt-3 text-2xl">We could not find that page</h1>
      <p className="mt-2 text-slate-600">The link may be old or mistyped.</p>
      <div className="mt-6 flex justify-center gap-3"><Link to="/" className="btn-primary">Go home</Link><Link to="/booking" className="btn-outline">Request a booking</Link></div>
    </div>
  );
}
