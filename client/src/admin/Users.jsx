import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { useToast } from '../lib/hooks.jsx';
import { Spinner, Empty, Field } from '../components/ui.jsx';
import { Modal, Confirm, TableWrap, Th, Td } from './shared.jsx';
import { useAuth } from './AdminApp.jsx';

export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState(null); const [form, setForm] = useState(null); const [del, setDel] = useState(null); const [busy, setBusy] = useState(false);
  const load = () => api('/admin/users').then(setUsers).catch((e) => toast(e.message, 'error'));
  useEffect(() => { load(); }, []); // eslint-disable-line

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      if (form._id) {
        const body = { name: form.name, role: form.role, active: form.active };
        if (form.password) body.password = form.password;
        await api(`/admin/users/${form._id}`, { method: 'PATCH', body });
      } else await api('/admin/users', { method: 'POST', body: { name: form.name, email: form.email, role: form.role, password: form.password } });
      toast('User saved'); setForm(null); load();
    } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async () => { setBusy(true); try { await api(`/admin/users/${del._id}`, { method: 'DELETE' }); toast('User deleted'); setDel(null); load(); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); } };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl">Admin users</h1>
        <button className="btn-primary" onClick={() => setForm({ name: '', email: '', role: 'STAFF', password: '', active: true })}><Plus size={16} /> Add user</button></div>
      <p className="text-sm text-slate-600">Super admins can manage everything. Staff can manage enquiries, vehicles, services, routes and customers, but not drivers, users or website settings.</p>
      {!users ? <Spinner /> : users.length === 0 ? <Empty title="No users" /> : (
        <div className="card"><TableWrap><thead><tr><Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>Status</Th><Th>Last sign-in</Th><Th>Actions</Th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u._id}><Td className="font-semibold">{u.name}{u._id === me.id && ' (you)'}</Td><Td>{u.email}</Td><Td>{u.role === 'SUPER_ADMIN' ? 'Super admin' : 'Staff'}</Td><Td>{u.active ? 'Active' : 'Disabled'}</Td><Td>{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-IN') : 'Never'}</Td>
              <Td><div className="flex gap-2"><button className="btn-outline px-2.5 py-1.5" aria-label="Edit user" onClick={() => setForm({ ...u, password: '' })}><Pencil size={14} /></button>
                {u._id !== me.id && <button className="btn-outline px-2.5 py-1.5 text-red-600" aria-label="Delete user" onClick={() => setDel(u)}><Trash2 size={14} /></button>}</div></Td></tr>))}</tbody></TableWrap></div>
      )}
      {form && (
        <Modal title={form._id ? 'Edit user' : 'Add user'} onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label="Name *" htmlFor="u-name"><input id="u-name" required className="input" value={form.name} onChange={set('name')} /></Field>
            {!form._id && <Field label="Email *" htmlFor="u-email"><input id="u-email" type="email" required className="input" value={form.email} onChange={set('email')} /></Field>}
            <Field label="Role" htmlFor="u-role"><select id="u-role" className="input" value={form.role} onChange={set('role')}><option value="STAFF">Staff</option><option value="SUPER_ADMIN">Super admin</option></select></Field>
            <Field label={form._id ? 'New password (leave blank to keep)' : 'Password * (10+ characters)'} htmlFor="u-pw"><input id="u-pw" type="password" autoComplete="new-password" required={!form._id} minLength={form._id ? undefined : 10} className="input" value={form.password} onChange={set('password')} /></Field>
            {form._id && <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4" checked={form.active} onChange={set('active')} /> Account active</label>}
            <div className="flex justify-end gap-3"><button type="button" className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? <Loader2 className="animate-spin" size={16} /> : 'Save'}</button></div>
          </form>
        </Modal>
      )}
      {del && <Confirm text={`Delete ${del.name}? They will no longer be able to sign in.`} onYes={remove} onNo={() => setDel(null)} busy={busy} />}
    </div>
  );
}
