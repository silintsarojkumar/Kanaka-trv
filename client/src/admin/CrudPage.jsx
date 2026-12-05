import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, Upload } from 'lucide-react';
import { api, uploadImage } from '../lib/api.js';
import { useToast } from '../lib/hooks.jsx';
import { Spinner, Empty, Field } from '../components/ui.jsx';
import { Modal, Confirm, Pager, TableWrap, Th, Td } from './shared.jsx';

const PER = 10;

function ImageField({ value, onChange }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy(true);
    try { onChange(await uploadImage(file)); toast('Image uploaded'); } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); e.target.value = ''; }
  };
  return (
    <div>
      <div className="flex gap-2"><input className="input" placeholder="Image URL" value={value || ''} onChange={(e) => onChange(e.target.value)} />
        <label className="btn-outline cursor-pointer">{busy ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}<span className="sr-only sm:not-sr-only">Upload</span><input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} /></label></div>
      {value && <img src={value} alt="Preview" className="mt-2 h-24 rounded-lg object-cover" />}
    </div>
  );
}

function FieldInput({ f, form, setForm }) {
  const v = form[f.name];
  const set = (val) => setForm({ ...form, [f.name]: val });
  const id = `fld-${f.name}`;
  if (f.type === 'checkbox') return <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4" checked={!!v} onChange={(e) => set(e.target.checked)} />{f.label}</label>;
  return (
    <div className={f.full ? 'sm:col-span-2' : ''}>
      <Field label={f.label + (f.required ? ' *' : '')} htmlFor={id}>
        {f.type === 'select' ? <select id={id} className="input" value={v ?? ''} onChange={(e) => set(e.target.value)}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
          : f.type === 'textarea' ? <textarea id={id} rows={f.rows || 3} className="input" value={v ?? ''} onChange={(e) => set(e.target.value)} />
          : f.type === 'image' ? <ImageField value={v} onChange={set} />
          : f.type === 'tags' ? <input id={id} className="input" value={Array.isArray(v) ? v.join(', ') : v ?? ''} onChange={(e) => set(e.target.value)} />
          : <input id={id} type={f.type || 'text'} className="input" value={v ?? ''} onChange={(e) => set(e.target.value)} required={f.required} />}
      </Field>
      {f.help && <p className="mt-1 text-xs text-slate-500">{f.help}</p>}
    </div>
  );
}

export default function CrudPage({ title, endpoint, columns, fields = [], defaults = {}, label, readOnly, rowActions, canDelete = true }) {
  const toast = useToast();
  const [items, setItems] = useState(null); const [q, setQ] = useState(''); const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); const [saving, setSaving] = useState(false); const [del, setDel] = useState(null);
  const load = () => api(endpoint).then(setItems).catch((e) => toast(e.message, 'error'));
  useEffect(() => { setItems(null); load(); }, [endpoint]); // eslint-disable-line

  const filtered = useMemo(() => (items || []).filter((i) => !q || JSON.stringify(i).toLowerCase().includes(q.toLowerCase())), [items, q]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const rows = filtered.slice((page - 1) * PER, page * PER);

  const openEdit = (i) => setForm(i ? { ...i, licenseExpiry: i.licenseExpiry?.slice(0, 10) ?? '', startingFare: i.startingFare ?? '', distanceKm: i.distanceKm ?? '' } : { ...defaults });
  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    const body = {};
    for (const f of fields) {
      let v = form[f.name];
      if (f.type === 'tags') v = (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => s.trim()).filter(Boolean);
      if (f.type === 'number') v = v === '' || v == null ? '' : Number(v);
      body[f.name] = v;
    }
    try {
      form._id ? await api(`${endpoint}/${form._id}`, { method: 'PATCH', body }) : await api(endpoint, { method: 'POST', body });
      toast(`${label[0].toUpperCase() + label.slice(1)} saved`); setForm(null); load();
    } catch (err) { toast(err.message, 'error'); } finally { setSaving(false); }
  };
  const remove = async () => { setSaving(true); try { await api(`${endpoint}/${del._id}`, { method: 'DELETE' }); toast(`${label[0].toUpperCase() + label.slice(1)} deleted`); setDel(null); load(); } catch (e) { toast(e.message, 'error'); } finally { setSaving(false); } };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl">{title}</h1>{!readOnly && <button className="btn-primary" onClick={() => openEdit(null)}><Plus size={16} /> Add {label}</button>}</div>
      <input className="input max-w-sm" aria-label={`Search ${title}`} placeholder={`Search ${title.toLowerCase()}`} value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />
      {!items ? <Spinner /> : filtered.length === 0 ? <Empty title={`No ${title.toLowerCase()} yet`} text={readOnly ? 'Messages sent from the contact form will appear here.' : `Add your first ${label} to get started.`} /> : (
        <div className="card"><TableWrap>
          <thead><tr>{columns.map(([, l]) => <Th key={l}>{l}</Th>)}<Th>Actions</Th></tr></thead>
          <tbody>{rows.map((i) => (
            <tr key={i._id}>{columns.map(([k, l, fmt]) => <Td key={l} className={k === 'message' ? 'max-w-xs whitespace-pre-wrap' : ''}>{fmt ? fmt(i[k]) : String(i[k] ?? '')}</Td>)}
              <Td><div className="flex flex-wrap gap-2">{rowActions && rowActions(i)}{!readOnly && <button className="btn-outline px-2.5 py-1.5" onClick={() => openEdit(i)} aria-label={`Edit ${label}`}><Pencil size={14} /></button>}{canDelete && <button className="btn-outline px-2.5 py-1.5 text-red-600" onClick={() => setDel(i)} aria-label={`Delete ${label}`}><Trash2 size={14} /></button>}</div></Td></tr>))}</tbody>
        </TableWrap><Pager page={page} pages={pages} total={filtered.length} onChange={setPage} /></div>
      )}
      {form && (
        <Modal title={`${form._id ? 'Edit' : 'Add'} ${label}`} onClose={() => setForm(null)}>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => <FieldInput key={f.name} f={f} form={form} setForm={setForm} />)}
            <div className="flex justify-end gap-3 sm:col-span-2"><button type="button" className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" disabled={saving}>{saving ? <Loader2 className="animate-spin" size={16} /> : 'Save'}</button></div>
          </form>
        </Modal>
      )}
      {del && <Confirm text={`Delete this ${label}? This cannot be undone.`} onYes={remove} onNo={() => setDel(null)} busy={saving} />}
    </div>
  );
}
