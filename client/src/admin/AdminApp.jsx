import { createContext, useContext, useEffect, useState } from 'react';
import { Routes, Route, Navigate, Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { LayoutDashboard, Inbox, Car, User, Briefcase, Route as RouteIcon, Users, Mail, Settings as Cog, LogOut, Menu, X, KeyRound, ShieldCheck, Loader2, Images, FileText } from 'lucide-react';
import { api } from '../lib/api.js';
import { Spinner, Field } from '../components/ui.jsx';
import { Modal } from './shared.jsx';
import { useToast } from '../lib/hooks.jsx';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import Enquiries from './Enquiries.jsx';
import Customers from './Customers.jsx';
import SettingsPage from './SettingsPage.jsx';
import UsersPage from './Users.jsx';
import DriverBookings from './DriverBookings.jsx';
import CrudPage from './CrudPage.jsx';
import { CATEGORIES } from '../lib/constants.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

const vehicleCfg = {
  title: 'Vehicles', endpoint: '/admin/vehicles', searchKeys: ['name', 'category'], label: 'vehicle',
  defaults: { name: '', category: 'Sedan', imageUrl: '', passengerCapacity: 4, luggageCapacity: 2, ac: true, amenities: [], description: '', startingFare: '', status: 'AVAILABLE', isPlaceholder: false, isVisible: true },
  columns: [['name', 'Name'], ['category', 'Category'], ['passengerCapacity', 'Seats'], ['status', 'Status'], ['isPlaceholder', 'Demo?', (v) => (v ? 'Yes' : '')]],
  fields: [
    { name: 'name', label: 'Vehicle name', required: true }, { name: 'category', label: 'Category', type: 'select', options: CATEGORIES },
    { name: 'imageUrl', label: 'Image', type: 'image' }, { name: 'passengerCapacity', label: 'Passenger capacity', type: 'number' },
    { name: 'luggageCapacity', label: 'Luggage capacity (bags)', type: 'number' }, { name: 'startingFare', label: 'Starting fare (₹, optional)', type: 'number' },
    { name: 'status', label: 'Availability status', type: 'select', options: ['AVAILABLE', 'UNAVAILABLE', 'MAINTENANCE'] },
    { name: 'amenities', label: 'Amenities (comma separated)', type: 'tags', full: true }, { name: 'description', label: 'Description', type: 'textarea', full: true },
    { name: 'ac', label: 'Air conditioned', type: 'checkbox' }, { name: 'isPlaceholder', label: 'Demo / placeholder record', type: 'checkbox' }, { name: 'isVisible', label: 'Show on website', type: 'checkbox' },
  ],
};
const driverCfg = {
  title: 'Drivers', endpoint: '/admin/drivers', searchKeys: ['name', 'phone'], label: 'driver',
  defaults: { name: '', phone: '', licenseNumber: '', licenseExpiry: '', available: true, notes: '' },
  columns: [['name', 'Name'], ['phone', 'Phone'], ['available', 'Available', (v) => (v ? 'Yes' : 'No')]],
  fields: [{ name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Contact number', required: true }, { name: 'licenseNumber', label: 'Licence number' },
    { name: 'licenseExpiry', label: 'Licence expiry', type: 'date' }, { name: 'notes', label: 'Notes', type: 'textarea', full: true }, { name: 'available', label: 'Available for assignment', type: 'checkbox' }],
};
const serviceCfg = {
  title: 'Services', endpoint: '/admin/services', searchKeys: ['title'], label: 'service',
  defaults: { title: '', description: '', imageUrl: '', isVisible: true, order: 0 },
  columns: [['title', 'Title'], ['order', 'Order'], ['isVisible', 'Visible', (v) => (v ? 'Yes' : 'Hidden')]],
  fields: [{ name: 'title', label: 'Title', required: true }, { name: 'order', label: 'Display order', type: 'number' }, { name: 'imageUrl', label: 'Image', type: 'image', full: true },
    { name: 'description', label: 'Description', type: 'textarea', full: true }, { name: 'isVisible', label: 'Show on website', type: 'checkbox' }],
};
const routeCfg = {
  title: 'Routes', endpoint: '/admin/routes', searchKeys: ['from', 'to'], label: 'route',
  defaults: { from: '', to: '', distanceKm: '', duration: '', description: '', vehicleCategories: [], isVisible: true },
  columns: [['from', 'From'], ['to', 'To'], ['distanceKm', 'Km'], ['duration', 'Duration']],
  fields: [{ name: 'from', label: 'Starting location', required: true }, { name: 'to', label: 'Destination', required: true },
    { name: 'distanceKm', label: 'Distance in km (only if verified)', type: 'number' }, { name: 'duration', label: 'Duration (only if verified)' },
    { name: 'vehicleCategories', label: 'Vehicle categories (comma separated)', type: 'tags', full: true }, { name: 'description', label: 'Description', type: 'textarea', full: true },
    { name: 'isVisible', label: 'Show on website', type: 'checkbox' }],
};
const messageCfg = {
  title: 'Messages', endpoint: '/admin/messages', searchKeys: ['name', 'phone', 'message'], label: 'message', readOnly: true,
  columns: [['name', 'Name'], ['phone', 'Phone'], ['message', 'Message'], ['createdAt', 'Received', (v) => new Date(v).toLocaleString('en-IN')]],
};

const galleryCfg = {
  title: 'Gallery', endpoint: '/admin/gallery', searchKeys: ['alt'], label: 'photo',
  defaults: { url: '', alt: '', order: 0, isVisible: true },
  columns: [['url', 'Photo', (v) => (v ? <img src={v} alt="" className="h-12 w-16 rounded object-cover" /> : '')], ['alt', 'Description'], ['order', 'Order'], ['isVisible', 'Visible', (v) => (v ? 'Yes' : 'Hidden')]],
  fields: [{ name: 'url', label: 'Photo', type: 'image', full: true, help: 'Use your own real photos of your vehicles (JPG, PNG or WebP, up to 3 MB). Download them from your Google Business Profile if you have them there.' },
    { name: 'alt', label: 'Description (used as alt text, good for SEO)', full: true, help: 'Example: "12-seater tempo traveller parked in Mysuru". Describe what is really in the photo.' },
    { name: 'order', label: 'Display order', type: 'number' }, { name: 'isVisible', label: 'Show on website', type: 'checkbox' }],
};
const pagesCfg = {
  title: 'SEO pages', endpoint: '/admin/pages', searchKeys: ['slug', 'title'], label: 'page',
  defaults: { slug: '', title: '', metaTitle: '', metaDescription: '', content: '', vehicleCategory: '', isVisible: true },
  columns: [['title', 'Heading'], ['slug', 'Address', (v) => `/${v}`], ['isVisible', 'Live', (v) => (v ? 'Yes' : 'Hidden')]],
  fields: [
    { name: 'slug', label: 'Web address (lowercase-with-hyphens)', required: true, help: 'Example: taxi-service-mysuru becomes yoursite.com/taxi-service-mysuru' },
    { name: 'title', label: 'Page heading (H1)', required: true, full: true },
    { name: 'metaTitle', label: 'Google title (about 50-60 characters)', full: true }, { name: 'metaDescription', label: 'Google description (about 150 characters)', type: 'textarea', full: true },
    { name: 'vehicleCategory', label: 'Show vehicles of this category (optional)', type: 'select', options: ['', ...CATEGORIES] },
    { name: 'content', label: 'Page content', type: 'textarea', rows: 12, full: true, help: 'Separate paragraphs with a blank line. Start a line with "## " for a sub-heading. Start lines with "- " for a bullet list. Write only things that are true about your business.' },
    { name: 'isVisible', label: 'Publish this page', type: 'checkbox' }],
};

const NAV = [
  ['/admin', 'Dashboard', LayoutDashboard, true], ['/admin/enquiries', 'Enquiries', Inbox], ['/admin/vehicles', 'Vehicles', Car], ['/admin/drivers', 'Drivers', User, false, true],
  ['/admin/services', 'Services', Briefcase], ['/admin/routes', 'Routes', RouteIcon], ['/admin/gallery', 'Gallery', Images], ['/admin/pages', 'SEO pages', FileText], ['/admin/customers', 'Customers', Users], ['/admin/messages', 'Messages', Mail], ['/admin/users', 'Admin users', ShieldCheck, false, true], ['/admin/settings', 'Website settings', Cog, false, true],
];

function AccountButton() {
  const toast = useToast();
  const [open, setOpen] = useState(false); const [f, setF] = useState({ currentPassword: '', newPassword: '' }); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api('/auth/change-password', { method: 'POST', body: f }); toast('Password changed'); setOpen(false); setF({ currentPassword: '', newPassword: '' }); }
    catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-outline px-3 py-1.5" aria-label="Change password"><KeyRound size={14} /><span className="hidden sm:inline">Password</span></button>
      {open && (
        <Modal title="Change password" onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Current password" htmlFor="cp"><input id="cp" type="password" required autoComplete="current-password" className="input" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></Field>
            <Field label="New password (10+ characters)" htmlFor="np"><input id="np" type="password" required minLength={10} autoComplete="new-password" className="input" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></Field>
            <div className="flex justify-end gap-3"><button type="button" className="btn-outline" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? <Loader2 className="animate-spin" size={16} /> : 'Change password'}</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}

function Shell() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const items = NAV.filter(([, , , , superOnly]) => !superOnly || user.role === 'SUPER_ADMIN');
  return (
    <div className="min-h-screen bg-mist lg:flex">
      <Helmet><meta name="robots" content="noindex,nofollow" /><title>Admin | Kanaka Travels</title></Helmet>
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-navy p-4 text-slate-300 transition lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center justify-between px-2"><span className="text-lg font-extrabold text-white">Kanaka Admin</span><button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button></div>
        <nav className="space-y-1" aria-label="Admin">
          {items.map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-white/10 text-gold' : 'hover:bg-white/5'}`}><Icon size={18} />{label}</NavLink>
          ))}
        </nav>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0 flex-1">
        <div className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <a href="/" target="_blank" rel="noopener noreferrer" className="hidden text-sm text-royal lg:block">View website</a>
          <div className="flex items-center gap-3 text-sm"><span className="hidden sm:inline">{user.name} ({user.role === 'SUPER_ADMIN' ? 'Super admin' : 'Staff'})</span><AccountButton /><button onClick={logout} className="btn-outline px-3 py-1.5"><LogOut size={14} /> Sign out</button></div>
        </div>
        <main className="p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}

function Guard() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner full />;
  return user ? <Shell /> : <Navigate to="/admin/login" replace />;
}
function SuperOnly({ children }) {
  const { user } = useAuth();
  return user.role === 'SUPER_ADMIN' ? children : <Navigate to="/admin" replace />;
}

export default function AdminApp() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();
  const isSuper = user?.role === 'SUPER_ADMIN';
  useEffect(() => { api('/auth/me').then((d) => setUser(d.user)).catch(() => setUser(null)).finally(() => setLoading(false)); }, []);
  const login = async (email, password) => { const d = await api('/auth/login', { method: 'POST', body: { email, password } }); setUser(d.user); };
  const logout = async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); setUser(null); nav('/admin/login'); };
  return (
    <AuthCtx.Provider value={{ user, loading, login, logout }}>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<Guard />}>
          <Route index element={<Dashboard />} />
          <Route path="enquiries" element={<Enquiries />} />
          <Route path="vehicles" element={<CrudPage {...vehicleCfg} canDelete={isSuper} />} />
          <Route path="drivers" element={<SuperOnly><CrudPage {...driverCfg} rowActions={(d) => <DriverBookings driver={d} />} /></SuperOnly>} />
          <Route path="services" element={<CrudPage {...serviceCfg} canDelete={isSuper} />} />
          <Route path="routes" element={<CrudPage {...routeCfg} canDelete={isSuper} />} />
          <Route path="gallery" element={<CrudPage {...galleryCfg} canDelete={isSuper} />} />
          <Route path="pages" element={<CrudPage {...pagesCfg} canDelete={isSuper} />} />
          <Route path="customers" element={<Customers />} />
          <Route path="messages" element={<CrudPage {...messageCfg} canDelete={isSuper} />} />
          <Route path="users" element={<SuperOnly><UsersPage /></SuperOnly>} />
          <Route path="settings" element={<SuperOnly><SettingsPage /></SuperOnly>} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AuthCtx.Provider>
  );
}
