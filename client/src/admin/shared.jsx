import { STATUSES, STATUS_STYLE } from '../lib/constants.js';
import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

export const Badge = ({ status }) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[status] || 'bg-slate-100'}`}>{STATUSES[status] || status}</span>;

export function Pager({ page, pages, total, onChange }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 text-sm text-slate-600">
      <span>{total} record{total === 1 ? '' : 's'}</span>
      <div className="flex items-center gap-2">
        <button className="btn-outline px-2 py-1" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        <span>Page {page} of {pages}</span>
        <button className="btn-outline px-2 py-1" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`card my-6 w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} p-6`}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl">{title}</h2><button onClick={onClose} className="rounded-lg px-2 text-2xl leading-none text-slate-500" aria-label="Close">×</button></div>
        {children}
      </div>
    </div>
  );
}

export function Confirm({ text, onYes, onNo, busy }) {
  return (
    <Modal title="Are you sure?" onClose={onNo}>
      <p className="text-slate-700">{text}</p>
      <div className="mt-6 flex justify-end gap-3"><button className="btn-outline" onClick={onNo}>Cancel</button><button className="btn-danger" onClick={onYes} disabled={busy}>{busy ? <Loader2 className="animate-spin" size={16} /> : 'Delete'}</button></div>
    </Modal>
  );
}

export const TableWrap = ({ children }) => <div className="card overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">{children}</table></div>;
export const Th = ({ children }) => <th className="whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 py-3 font-semibold text-slate-600">{children}</th>;
export const Td = ({ children, className = '' }) => <td className={`border-b border-slate-100 px-4 py-3 ${className}`}>{children}</td>;
