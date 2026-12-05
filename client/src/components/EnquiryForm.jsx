import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, CheckCircle2, MessageCircle } from 'lucide-react';
import { api } from '../lib/api.js';
import { useFetch, useSettings, useToast } from '../lib/hooks.jsx';
import { CATEGORIES, TRIP_TYPES, waLink } from '../lib/constants.js';
import { Field } from './ui.jsx';

const today = () => new Date().toLocaleDateString('en-CA');
const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().trim().regex(/^(?:\+?91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email').or(z.literal('')).optional(),
  pickup: z.string().trim().min(2, 'Enter pickup location'),
  destination: z.string().trim().min(2, 'Enter destination'),
  travelDate: z.string().min(1, 'Choose a travel date').refine((d) => d >= today(), 'Travel date cannot be in the past'),
  returnDate: z.string().optional(),
  pickupTime: z.string().optional(),
  passengers: z.coerce.number({ invalid_type_error: 'Enter number of passengers' }).int().min(1, 'At least 1 passenger').max(100),
  vehicleCategory: z.string().min(1, 'Choose a vehicle category'),
  preferredVehicle: z.string().optional(),
  tripType: z.string().min(1, 'Choose a trip type'),
  luggage: z.string().max(300).optional(),
  additionalRequirements: z.string().max(500).optional(),
  notes: z.string().max(500).optional(),
  website: z.string().optional(),
}).superRefine((d, ctx) => {
  if (d.returnDate && d.returnDate < d.travelDate) ctx.addIssue({ code: 'custom', path: ['returnDate'], message: 'Return date must be on or after travel date' });
});

export default function EnquiryForm() {
  const [params] = useSearchParams();
  const { settings } = useSettings();
  const toast = useToast();
  const { data: vehicles } = useFetch('/vehicles');
  const [done, setDone] = useState(null);
  const { register, handleSubmit, watch, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      pickup: params.get('pickup') || '', destination: params.get('destination') || '', travelDate: params.get('travelDate') || '',
      passengers: params.get('passengers') || '', vehicleCategory: params.get('vehicleCategory') || '', preferredVehicle: params.get('vehicle') || '',
      tripType: params.get('tripType') || '', website: '',
    },
  });
  const category = watch('vehicleCategory');
  const options = useMemo(() => (vehicles || []).filter((v) => !category || category === 'Any' || v.category === category), [vehicles, category]);
  const e = (k) => errors[k]?.message;

  const onSubmit = async (values) => {
    try {
      const res = await api('/enquiries', { method: 'POST', body: values });
      setDone({ reference: res.reference, values });
      reset();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      Object.entries(err.details || {}).forEach(([k, msgs]) => setError(k, { message: msgs[0] }));
      toast(err.message, 'error');
    }
  };

  if (done) {
    const v = done.values;
    const msg = `Hello ${settings.businessName}, I just submitted enquiry ${done.reference}.\nTrip: ${v.pickup} to ${v.destination}\nDate: ${v.travelDate}\nPassengers: ${v.passengers}\nVehicle: ${v.vehicleCategory}\nName: ${v.name}`;
    return (
      <div className="card p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto text-emerald-600" size={44} />
        <h2 className="mt-4 text-2xl">Enquiry received</h2>
        <p className="mt-2 text-slate-600">Your reference number is</p>
        <p className="mt-1 text-2xl font-extrabold tracking-wide text-royal">{done.reference}</p>
        <p className="mx-auto mt-4 max-w-md text-sm text-slate-600">This is an enquiry, not a confirmed booking. Our team will contact you on your mobile number to confirm availability and the fare.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <a href={waLink(settings.whatsapp, msg)} target="_blank" rel="noopener noreferrer" className="btn-wa"><MessageCircle size={16} /> Send details on WhatsApp</a>
          <button className="btn-outline" onClick={() => setDone(null)}>Submit another enquiry</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-5 p-5 sm:p-8">
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...register('website')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name *" error={e('name')} htmlFor="name"><input id="name" className="input" autoComplete="name" {...register('name')} /></Field>
        <Field label="Mobile number *" error={e('phone')} htmlFor="phone"><input id="phone" type="tel" inputMode="tel" className="input" autoComplete="tel" placeholder="10-digit number" {...register('phone')} /></Field>
        <Field label="Email (optional)" error={e('email')} htmlFor="email"><input id="email" type="email" className="input" autoComplete="email" {...register('email')} /></Field>
        <Field label="Trip type *" error={e('tripType')} htmlFor="tripType">
          <select id="tripType" className="input" {...register('tripType')}><option value="">Select trip type</option>{TRIP_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        </Field>
        <Field label="Pickup location *" error={e('pickup')} htmlFor="pickup"><input id="pickup" className="input" {...register('pickup')} /></Field>
        <Field label="Destination *" error={e('destination')} htmlFor="destination"><input id="destination" className="input" {...register('destination')} /></Field>
        <Field label="Travel date *" error={e('travelDate')} htmlFor="travelDate"><input id="travelDate" type="date" min={today()} className="input" {...register('travelDate')} /></Field>
        <Field label="Return date (optional)" error={e('returnDate')} htmlFor="returnDate"><input id="returnDate" type="date" min={today()} className="input" {...register('returnDate')} /></Field>
        <Field label="Pickup time (optional)" error={e('pickupTime')} htmlFor="pickupTime"><input id="pickupTime" type="time" className="input" {...register('pickupTime')} /></Field>
        <Field label="Number of passengers *" error={e('passengers')} htmlFor="passengers"><input id="passengers" type="number" min="1" className="input" {...register('passengers')} /></Field>
        <Field label="Vehicle category *" error={e('vehicleCategory')} htmlFor="vehicleCategory">
          <select id="vehicleCategory" className="input" {...register('vehicleCategory')}><option value="">Select category</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}<option value="Any">Not sure, advise me</option></select>
        </Field>
        <Field label="Preferred vehicle (optional)" error={e('preferredVehicle')} htmlFor="preferredVehicle">
          <select id="preferredVehicle" className="input" {...register('preferredVehicle')}><option value="">No preference</option>{options.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}</select>
        </Field>
      </div>
      <Field label="Luggage requirements (optional)" error={e('luggage')} htmlFor="luggage"><input id="luggage" className="input" placeholder="e.g. 4 suitcases" {...register('luggage')} /></Field>
      <Field label="Additional requirements (optional)" error={e('additionalRequirements')} htmlFor="additionalRequirements"><textarea id="additionalRequirements" rows={2} className="input" {...register('additionalRequirements')} /></Field>
      <Field label="Booking notes (optional)" error={e('notes')} htmlFor="notes"><textarea id="notes" rows={2} className="input" {...register('notes')} /></Field>
      <p className="text-xs text-slate-500">Submitting this form sends an enquiry. Bookings are confirmed manually by our team after we agree the vehicle, date and fare with you.</p>
      <button type="submit" disabled={isSubmitting} className="btn-primary w-full sm:w-auto">
        {isSubmitting ? <><Loader2 className="animate-spin" size={16} /> Sending…</> : 'Send enquiry'}
      </button>
    </form>
  );
}
