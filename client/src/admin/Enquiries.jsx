import { useCallback, useEffect, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { useToast } from '../lib/hooks.jsx';
import { STATUSES, CATEGORIES, TRIP_TYPES, fmtDate, dateInput } from '../lib/constants.js';
import { Spinner, Empty, Field } from '../components/ui.jsx';
import { Badge, Pager, Modal, Confirm, TableWrap, Th, Td } from './shared.jsx';
import { useAuth } from './AdminApp.jsx';

function Detail({ id, onClose, onChanged }) {
  const toast = useToast();
  const { user } = useAuth();
  const [d, setD] = useState(null); const [f, setF] = useState({}); const [vehicles, setVehicles] = useState([]); const [drivers, setDrivers] = useState([]);
  const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [del, setDel] = useState(false);
  const load = useCallback(() => api(`/admin/enquiries/${id}`).then((x) => {
    setD(x); const e = x.enquiry;
    setF({ ...e, travelDate: dateInput(e.travelDate), returnDate: dateInput(e.returnDate), assignedVehicle: e.assignedVehicle || '', assignedDriver: e.assignedDriver || '', quotationAmount: e.quotationAmount ?? '' });
  }).catch((e) => toast(e.message, 'error')), [id, toast]);
  useEffect(() => { load(); api('/admin/vehicles').then(setVehicles).catch(() => {}); api('/admin/driver-options').then(setDrivers).catch(() => {}); }, [load]);
  if (!d) return <Modal title="Enquiry" onClose={onClose}><Spinner /></Modal>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    setBusy(true);
    try { const res = await api(`/admin/enquiries/${id}`, { method: 'PATCH', body: { ...f, passengers: Number(f.passengers) } }); toast('Saved'); (res.warnings || []).forEach((w) => toast(`Check: ${w}`, 'error')); await load(); onChanged(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const addNote = async () => { if (!note.trim()) return; try { await api(`/admin/enquiries/${id}/notes`, { method: 'POST', body: { text: note } }); setNote(''); load(); } catch (e) { toast(e.message, 'error'); } };
  const remove = async () => { setBusy(true); try { await api(`/admin/enquiries/${id}`, { method: 'DELETE' }); toast('Enquiry deleted'); onChanged(); onClose(); } catch (e) { toast(e.message, 'error'); setBusy(false); } };
  const T = (k, label, type = 'text') => <Field label={label} htmlFor={`f-${k}`}><input id={`f-${k}`} type={type} className="input" value={f[k] ?? ''} onChange={set(k)} /></Field>;
  return (
    <Modal title={`Enquiry ${f.reference}`} onClose={onClose} wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status" htmlFor="f-status"><select id="f-status" className="input" value={f.status} onChange={set('status')}>{Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {T('quotationAmount', 'Quotation amount (₹)', 'number')}
        <Field label="Assigned vehicle" htmlFor="f-av"><select id="f-av" className="input" value={f.assignedVehicle} onChange={set('assignedVehicle')}><option value="">Not assigned</option>{vehicles.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}</select></Field>
        <Field label="Assigned driver" htmlFor="f-ad"><select id="f-ad" className="input" value={f.assignedDriver} onChange={set('assignedDriver')}><option value="">Not assigned</option>{drivers.map((v) => <option key={v._id} value={v._id}>{v.name}{v.available ? '' : ' (unavailable)'}</option>)}</select></Field>
        {T('customerName', 'Customer name')}{T('phone', 'Mobile number', 'tel')}{T('email', 'Email', 'email')}
        <Field label="Trip type" htmlFor="f-tt"><select id="f-tt" className="input" value={f.tripType} onChange={set('tripType')}>{TRIP_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        {T('pickup', 'Pickup')}{T('destination', 'Destination')}{T('travelDate', 'Travel date', 'date')}{T('returnDate', 'Return date', 'date')}{T('pickupTime', 'Pickup time', 'time')}{T('passengers', 'Passengers', 'number')}
        <Field label="Vehicle category" htmlFor="f-vc"><select id="f-vc" className="input" value={f.vehicleCategory} onChange={set('vehicleCategory')}>{[...CATEGORIES, 'Any'].map((t) => <option key={t}>{t}</option>)}</select></Field>
        {T('luggage', 'Luggage')}
        <div className="sm:col-span-2">{T('additionalRequirements', 'Additional requirements')}</div>
        <div className="sm:col-span-2">{T('notes', 'Customer notes')}</div>
      </div>
      <div className="mt-5 flex flex-wrap justify-between gap-3">
        {user.role === 'SUPER_ADMIN' ? <button className="btn-danger" onClick={() => setDel(true)}><Trash2 size={16} /> Delete</button> : <span />}
        <button className="btn-primary" onClick={save} disabled={busy}>{busy ? <Loader2 className="animate-spin" size={16} /> : 'Save changes'}</button>
      </div>
      <h3 className="mt-8 text-lg">Internal notes</h3>
      <div className="mt-3 flex gap-2"><input className="input" placeholder="Add an internal note" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addNote()} /><button className="btn-outline" onClick={addNote}>Add</button></div>
      <ul className="mt-3 space-y-2">{d.notes.map((n) => <li key={n._id} className="rounded-xl bg-mist p-3 text-sm"><p>{n.text}</p><p className="mt-1 text-xs text-slate-500">{n.author} · {new Date(n.createdAt).toLocaleString('en-IN')}</p></li>)}{d.notes.length === 0 && <li className="text-sm text-slate-500">No notes yet.</li>}</ul>
      {del && <Confirm text="Delete this enquiry and its notes? This cannot be undone." onYes={remove} onNo={() => setDel(false)} busy={busy} />}
    </Modal>
  );
}

export default function Enquiries() {
  const toast = useToast();
  const [filters, setFilters] = useState({ q: '', status: '', from: '', to: '' });
  const [page, setPage] = useState(1); const [res, setRes] = useState(null); const [open, setOpen] = useState(null);
  const load = useCallback(() => {
    const p = new URLSearchParams({ page, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) });
    api(`/admin/enquiries?${p}`).then(setRes).catch((e) => toast(e.message, 'error'));
  }, [page, filters, toast]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const set = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">Booking enquiries</h1>
      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input className="input" aria-label="Search" placeholder="Search name, phone, reference" value={filters.q} onChange={set('q')} />
        <select className="input" aria-label="Status" value={filters.status} onChange={set('status')}><option value="">All statuses</option>{Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input className="input" type="date" aria-label="Travel date from" value={filters.from} onChange={set('from')} />
        <input className="input" type="date" aria-label="Travel date to" value={filters.to} onChange={set('to')} />
      </div>
      {!res ? <Spinner /> : res.items.length === 0 ? <Empty title="No enquiries found" text="New enquiries from the website will appear here." /> : (
        <div className="card">
          <TableWrap><thead><tr><Th>Reference</Th><Th>Customer</Th><Th>Trip</Th><Th>Travel date</Th><Th>Status</Th></tr></thead>
            <tbody>{res.items.map((e) => (
              <tr key={e._id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(e._id)}>
                <Td className="font-semibold text-royal">{e.reference}</Td><Td>{e.customerName}<br /><span className="text-slate-500">{e.phone}</span></Td><Td>{e.pickup} to {e.destination}</Td><Td>{fmtDate(e.travelDate)}</Td><Td><Badge status={e.status} /></Td>
              </tr>))}</tbody></TableWrap>
          <Pager page={res.page} pages={res.pages} total={res.total} onChange={setPage} />
        </div>
      )}
      {open && <Detail id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}
