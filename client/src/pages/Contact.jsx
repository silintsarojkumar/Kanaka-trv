import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Phone, MapPin, MessageCircle, Mail, Navigation, Loader2 } from 'lucide-react';
import { Seo, PageHeader, Field } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useSettings, useToast } from '../lib/hooks.jsx';
import { waLink } from '../lib/constants.js';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  phone: z.string().trim().regex(/^(?:\+?91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email').or(z.literal('')).optional(),
  message: z.string().trim().min(5, 'Write a short message').max(1500),
  website: z.string().optional(),
});

export default function Contact() {
  const { settings: s } = useSettings();
  const toast = useToast();
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { website: '' } });
  const onSubmit = async (v) => {
    try { await api('/contact', { method: 'POST', body: v }); setSent(true); reset(); toast('Message sent. We will contact you soon.'); }
    catch (e) { Object.entries(e.details || {}).forEach(([k, m]) => setError(k, { message: m[0] })); toast(e.message, 'error'); }
  };
  return (
    <>
      <Seo title="Contact Us" description={`Contact ${s.businessName} in Mysuru, Karnataka by phone, WhatsApp or the enquiry form.`} path="/contact" />
      <PageHeader title="Contact Us" text="Call, message on WhatsApp, or send us a note. For trip bookings, use the booking enquiry form." />
      <div className="container-x section grid gap-10 lg:grid-cols-2">
        <div>
          <ul className="space-y-5">
            <li className="flex gap-3"><Phone className="mt-1 text-royal" size={20} /><div><p className="font-semibold">Phone</p><a href={`tel:${s.phone}`} className="text-slate-700">{s.phone}</a></div></li>
            <li className="flex gap-3"><MessageCircle className="mt-1 text-royal" size={20} /><div><p className="font-semibold">WhatsApp</p><a href={waLink(s.whatsapp, `Hello ${s.businessName}, I have an enquiry.`)} target="_blank" rel="noopener noreferrer" className="text-slate-700">Chat with us</a></div></li>
            {s.email && <li className="flex gap-3"><Mail className="mt-1 text-royal" size={20} /><div><p className="font-semibold">Email</p><a href={`mailto:${s.email}`} className="text-slate-700">{s.email}</a></div></li>}
            <li className="flex gap-3"><MapPin className="mt-1 text-royal" size={20} /><div><p className="font-semibold">Address</p><p className="text-slate-700">{s.address}</p>{s.workingHours && <p className="mt-1 text-sm text-slate-500">{s.workingHours}</p>}</div></li>
          </ul>
          <a href={s.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6"><Navigation size={16} /> Get directions</a>
          <iframe title="Map" src={s.mapsEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="mt-6 h-64 w-full rounded-2xl border border-slate-200" />
        </div>
        <div>
          {sent ? (
            <div className="card p-8 text-center" role="status"><h2 className="text-xl">Message sent</h2><p className="mt-2 text-slate-600">Thank you. We will get back to you shortly.</p><button className="btn-outline mt-5" onClick={() => setSent(false)}>Send another</button></div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-4 p-6 sm:p-8">
              <h2 className="text-xl">Send us a message</h2>
              <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...register('website')} />
              <Field label="Name *" error={errors.name?.message} htmlFor="c-name"><input id="c-name" className="input" {...register('name')} /></Field>
              <Field label="Mobile number *" error={errors.phone?.message} htmlFor="c-phone"><input id="c-phone" type="tel" className="input" {...register('phone')} /></Field>
              <Field label="Email (optional)" error={errors.email?.message} htmlFor="c-email"><input id="c-email" type="email" className="input" {...register('email')} /></Field>
              <Field label="Message *" error={errors.message?.message} htmlFor="c-msg"><textarea id="c-msg" rows={4} className="input" {...register('message')} /></Field>
              <button disabled={isSubmitting} className="btn-primary">{isSubmitting ? <><Loader2 className="animate-spin" size={16} /> Sending…</> : 'Send message'}</button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
