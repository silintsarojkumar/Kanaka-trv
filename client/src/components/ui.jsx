import { Helmet } from 'react-helmet-async';
import { Loader2, Inbox } from 'lucide-react';
import { useSettings } from '../lib/hooks.jsx';

export function Spinner({ full }) {
  return (
    <div className={`flex items-center justify-center ${full ? 'min-h-screen' : 'py-16'}`} role="status" aria-label="Loading">
      <Loader2 className="animate-spin text-royal" size={28} />
    </div>
  );
}

export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-xl bg-slate-200 ${className}`} />;

export function CardSkeletons({ n = 3 }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: n }).map((_, i) => <Skeleton key={i} className="h-72" />)}
    </div>
  );
}

export function Empty({ title = 'Nothing here yet', text, children }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <Inbox className="mb-3 text-slate-400" size={32} />
      <p className="font-semibold text-navy">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-slate-600">{text}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function ErrorBox({ message }) {
  return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">{message}</div>;
}

export function Seo({ title, rawTitle, description, path = '', noindex }) {
  const { settings } = useSettings();
  const full = rawTitle || (title ? `${title} | ${settings.businessName}` : settings.siteTitle || settings.businessName);
  const desc = description || settings.siteDescription;
  const url = typeof window !== 'undefined' ? window.location.origin + path : '';
  return (
    <Helmet>
      <title>{full}</title>
      <meta name="description" content={desc} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}
      {!noindex && <link rel="canonical" href={url} />}
      <meta property="og:title" content={full} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:locale" content="en_IN" />
    </Helmet>
  );
}

export function PageHeader({ title, text }) {
  return (
    <header className="bg-navy py-12 text-white sm:py-16">
      <div className="container-x">
        <h1 className="text-3xl text-white sm:text-4xl">{title}</h1>
        {text && <p className="mt-3 max-w-2xl text-slate-300">{text}</p>}
      </div>
    </header>
  );
}

export function Field({ label, error, children, htmlFor }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  );
}
