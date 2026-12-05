import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Loader2 } from 'lucide-react';
import { useAuth } from './AdminApp.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/admin" replace />;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try { await login(email, password); nav('/admin'); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-navy px-4">
      <Helmet><meta name="robots" content="noindex,nofollow" /><title>Admin login | Kanaka Travels</title></Helmet>
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7">
        <div><span className="grid h-10 w-10 place-items-center rounded-lg bg-gold text-xl font-extrabold text-navy">K</span><h1 className="mt-4 text-2xl">Admin sign in</h1></div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="pw">Password</label><input id="pw" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <button disabled={busy} className="btn-primary w-full">{busy ? <Loader2 className="animate-spin" size={16} /> : 'Sign in'}</button>
      </form>
    </div>
  );
}
