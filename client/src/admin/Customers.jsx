import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api, downloadFile } from '../lib/api.js';
import { useToast } from '../lib/hooks.jsx';
import { fmtDate } from '../lib/constants.js';
import { Spinner, Empty, Field } from '../components/ui.jsx';
import { Badge, Pager, Modal, TableWrap, Th, Td } from './shared.jsx';
import { useAuth } from './AdminApp.jsx';

function CustomerModal({ c, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ name: c.name, email: c.email || '', notes: c.notes || '' });
  const [history, setHistory] = useState(null);
  useEffect(() => { api(`/admin/customers/${c._id}/enquiries`).then(setHistory).catch(() => setHistory([])); }, [c._id]);
  const save = async () => { try { await api(`/admin/customers/${c._id}`, { method: 'PATCH', body: f }); toast('Saved'); onSaved(); onClose(); } catch (e) { toast(e.message, 'error'); } };
  return (
    <Modal title={c.name} onClose={onClose}>
      <p className="mb-4 text-sm text-slate-600">Mobile: {c.phone}</p>
      <div className="space-y-3">
        <Field label="Name" htmlFor="cn"><input id="cn" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Email" htmlFor="ce"><input id="ce" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Notes" htmlFor="cno"><textarea id="cno" rows={3} className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      </div>
      <h3 className="mt-6 text-lg">Enquiry history</h3>
      {!history ? <Spinner /> : history.length === 0 ? <p className="text-sm text-slate-500">No enquiries.</p> : <ul className="mt-2 divide-y divide-slate-100 text-sm">{history.map((e) => <li key={e._id} className="flex items-center justify-between py-2"><span>{e.reference} · {e.pickup} to {e.destination} · {fmtDate(e.travelDate)}</span><Badge status={e.status} /></li>)}</ul>}
      <div className="mt-6 flex justify-end"><button className="btn-primary" onClick={save}>Save changes</button></div>
    </Modal>
  );
}

export default function Customers() {
  const { user } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState(''); const [page, setPage] = useState(1); const [res, setRes] = useState(null); const [open, setOpen] = useState(null);
  const load = useCallback(() => { api(`/admin/customers?page=${page}&q=${encodeURIComponent(q)}`).then(setRes).catch((e) => toast(e.message, 'error')); }, [page, q, toast]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl">Customers</h1>
        {user.role === 'SUPER_ADMIN' && <button className="btn-outline" onClick={() => downloadFile('/admin/customers/export.csv', 'customers.csv').catch((e) => toast(e.message, 'error'))}><Download size={16} /> Export CSV</button>}</div>
      <input className="input max-w-sm" aria-label="Search customers" placeholder="Search name, phone, email" value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />
      {!res ? <Spinner /> : res.items.length === 0 ? <Empty title="No customers yet" text="Customers are added automatically when they send an enquiry." /> : (
        <div className="card"><TableWrap><thead><tr><Th>Name</Th><Th>Phone</Th><Th>Email</Th><Th>Joined</Th></tr></thead>
          <tbody>{res.items.map((c) => <tr key={c._id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(c)}><Td className="font-semibold">{c.name}</Td><Td>{c.phone}</Td><Td>{c.email}</Td><Td>{fmtDate(c.createdAt)}</Td></tr>)}</tbody></TableWrap>
          <Pager page={res.page} pages={res.pages} total={res.total} onChange={setPage} /></div>
      )}
      {open && <CustomerModal c={open} onClose={() => setOpen(null)} onSaved={load} />}
    </div>
  );
}
