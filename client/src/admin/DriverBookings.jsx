import { useState } from 'react';
import { api } from '../lib/api.js';
import { fmtDate } from '../lib/constants.js';
import { Spinner } from '../components/ui.jsx';
import { Badge, Modal } from './shared.jsx';

export default function DriverBookings({ driver }) {
  const [open, setOpen] = useState(false); const [list, setList] = useState(null);
  const show = () => { setOpen(true); setList(null); api(`/admin/drivers/${driver._id}/bookings`).then(setList).catch(() => setList([])); };
  return (
    <>
      <button className="btn-outline px-2.5 py-1.5 text-xs" onClick={show}>Bookings</button>
      {open && (
        <Modal title={`Bookings for ${driver.name}`} onClose={() => setOpen(false)}>
          {!list ? <Spinner /> : list.length === 0 ? <p className="text-sm text-slate-500">No bookings assigned to this driver yet.</p> : (
            <ul className="divide-y divide-slate-100 text-sm">{list.map((e) => (
              <li key={e._id} className="flex items-start justify-between gap-3 py-3"><div><p className="font-semibold">{e.reference} · {fmtDate(e.travelDate)}{e.pickupTime ? ` · ${e.pickupTime}` : ''}</p>
                <p className="text-slate-600">{e.customerName} ({e.phone})</p><p className="text-slate-600">{e.pickup} to {e.destination}</p><p className="text-slate-500">Vehicle: {e.assignedVehicle?.name || 'Not assigned'}</p></div><Badge status={e.status} /></li>))}</ul>
          )}
        </Modal>
      )}
    </>
  );
}
