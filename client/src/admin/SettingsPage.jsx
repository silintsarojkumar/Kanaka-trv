import { useEffect, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { useSettings, useToast } from '../lib/hooks.jsx';
import { Spinner, Field } from '../components/ui.jsx';

const GROUPS = [
  ['Business and contact', [['businessName', 'Business name'], ['tagline', 'Tagline'], ['phone', 'Phone number'], ['whatsapp', 'WhatsApp number (digits with country code, e.g. 919449534330)'], ['email', 'Email'], ['address', 'Address', 'textarea'], ['workingHours', 'Working hours (optional)'], ['mapsUrl', 'Google Maps link (https://)'], ['mapsEmbedUrl', 'Google Maps embed link (must start with https://www.google.com/maps)']]],
  ['Search engines (SEO) and social sharing', [['siteTitle', 'Website title (about 55 characters, include your town and service)'], ['siteDescription', 'Website description (about 150 characters)', 'textarea'], ['ogImageUrl', 'Social share image URL (https://, 1200x630 works best)'], ['googleVerification', 'Google Search Console verification code (optional)'], ['bingVerification', 'Bing Webmaster verification code (optional)']]],
  ['Homepage', [['heroHeadline', 'Hero headline'], ['heroSubtext', 'Hero text', 'textarea'], ['heroImageUrl', 'Hero background image URL (https://, optional)'], ['ctaTitle', 'Bottom call-to-action heading'], ['ctaText', 'Bottom call-to-action text', 'textarea']]],
  ['About page', [['aboutIntro', 'Introduction', 'textarea'], ['aboutPhilosophy', 'Service philosophy', 'textarea'], ['aboutCommitment', 'Customer commitment', 'textarea'], ['aboutSafety', 'Safety and comfort', 'textarea']]],
  ['Optional highlight section (hidden while empty)', [['highlightTitle', 'Heading (e.g. Airport transfers)'], ['highlightText', 'Text', 'textarea']]],
  ['Footer', [['footerText', 'Footer text', 'textarea']]],
];

const LISTS = [
  ['trustBadges', 'Trust badges under the hero (hidden while empty)', [['title', 'Title'], ['text', 'Text']], 'Only add things that are true.'],
  ['whyChoose', '"Why choose us" points', [['title', 'Title'], ['text', 'Text']]],
  ['groupGuide', 'Group size guide (hidden while empty)', [['size', 'Group size'], ['vehicle', 'Vehicle'], ['use', 'Typical use']], 'Only list vehicles you really operate.'],
  ['stats', 'Numbers strip, e.g. years or trips (hidden while empty)', [['value', 'Number'], ['label', 'Label']], 'Use only figures you can prove.'],
  ['testimonials', 'Customer testimonials (hidden while empty)', [['quote', 'Review'], ['name', 'Customer name'], ['detail', 'Trip (optional)']], 'Only add genuine reviews from real customers, with their permission.'],
  ['faqs', 'Frequently asked questions (also shown to Google as FAQ results)', [['q', 'Question'], ['a', 'Answer']]],
];
const LINES = [
  ['highlightPoints', 'Highlight section bullet points (one per line)'],
  ['fareInfo', 'What is included in a quote: fare notes (one per line, hidden while empty)'],
  ['serviceAreas', 'Pickup areas / service locations (one per line, hidden while empty)'],
  ['sameAs', 'Your profile links for Google: Google Business Profile, Facebook, Instagram (https://, one per line)'],
];

function ListEditor({ title, note, fields, rows = [], onChange }) {
  const blank = Object.fromEntries(fields.map(([k]) => [k, '']));
  return (
    <section className="card space-y-3 p-5"><div><h2 className="text-lg">{title}</h2>{note && <p className="text-xs text-slate-500">{note}</p>}</div>
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2"><div className="grid flex-1 gap-2 sm:grid-cols-2">{fields.map(([k, l]) => <input key={k} className="input" aria-label={l} placeholder={l} value={r[k] ?? ''} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />)}</div>
          <button type="button" className="btn-outline px-2.5" aria-label="Remove row" onClick={() => onChange(rows.filter((_, j) => j !== i))}><X size={14} /></button></div>))}
      <button type="button" className="btn-outline" onClick={() => onChange([...rows, blank])}><Plus size={14} /> Add</button>
    </section>
  );
}

export default function SettingsPage() {
  const toast = useToast();
  const { setSettings } = useSettings();
  const [f, setF] = useState(null); const [busy, setBusy] = useState(false);
  useEffect(() => { api('/settings').then(setF).catch((e) => toast(e.message, 'error')); }, [toast]);
  if (!f) return <Spinner />;
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const body = { ...f };
    for (const [k] of LISTS) body[k] = (f[k] || []).filter((r) => Object.values(r).some((v) => String(v || '').trim()));
    for (const [k] of LINES) body[k] = (f[k] || []).map((x) => String(x).trim()).filter(Boolean);
    try { const s = await api('/admin/settings', { method: 'PUT', body }); setSettings((p) => ({ ...p, ...s })); setF(s); toast('Settings saved'); }
    catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} className="max-w-3xl space-y-6">
      <h1 className="text-2xl">Website settings</h1>
      {GROUPS.map(([title, fields]) => (
        <section key={title} className="card space-y-4 p-5"><h2 className="text-lg">{title}</h2>
          {fields.map(([k, l, t]) => <Field key={k} label={l} htmlFor={k}>{t === 'textarea' ? <textarea id={k} rows={3} className="input" value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} /> : <input id={k} className="input" value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} />}</Field>)}
        </section>
      ))}
      {LISTS.map(([k, title, fields, note]) => <ListEditor key={k} title={title} note={note} fields={fields} rows={f[k] || []} onChange={(rows) => set(k, rows)} />)}
      {LINES.map(([k, title]) => (
        <section key={k} className="card p-5"><Field label={title} htmlFor={k}><textarea id={k} rows={4} className="input" value={(f[k] || []).join('\n')} onChange={(e) => set(k, e.target.value.split('\n'))} /></Field></section>
      ))}
      <button className="btn-primary" disabled={busy}>{busy ? <Loader2 className="animate-spin" size={16} /> : 'Save settings'}</button>
    </form>
  );
}
