export const CATEGORIES = ['Sedan', 'SUV', 'Innova-type', 'Force Urbania', 'Tempo Traveller', 'Mini Bus', 'Bus'];
export const TRIP_TYPES = ['One way', 'Round trip', 'Local city', 'Airport transfer', 'Outstation', 'Event / Wedding', 'Corporate'];
export const STATUSES = {
  NEW: 'New', CONTACTED: 'Contacted', QUOTATION_SENT: 'Quotation Sent', CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled',
};
export const STATUS_STYLE = {
  NEW: 'bg-blue-100 text-blue-800', CONTACTED: 'bg-amber-100 text-amber-800', QUOTATION_SENT: 'bg-violet-100 text-violet-800',
  CONFIRMED: 'bg-emerald-100 text-emerald-800', COMPLETED: 'bg-slate-200 text-slate-700', CANCELLED: 'bg-red-100 text-red-700',
};

export const waLink = (number, text = '') => {
  let d = String(number || '').replace(/\D/g, '');
  if (d.length === 10) d = `91${d}`;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
export const inr = (n) => (n || n === 0 ? `₹${Number(n).toLocaleString('en-IN')}` : '');
export const dateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
