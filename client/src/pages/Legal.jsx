import { Seo, PageHeader } from '../components/ui.jsx';
import { useSettings } from '../lib/hooks.jsx';

function Shell({ title, path, children }) {
  return (<><Seo title={title} path={path} /><PageHeader title={title} /><div className="container-x section max-w-3xl space-y-5 text-slate-700">{children}</div></>);
}

export function Privacy() {
  const { settings: s } = useSettings();
  return (
    <Shell title="Privacy Policy" path="/privacy">
      <p>This is a starting template. Please have it reviewed before launch.</p>
      <h2 className="text-xl">What we collect</h2>
      <p>When you send an enquiry or message, we collect your name, mobile number, optional email, and trip details so that we can respond to you and plan your travel.</p>
      <h2 className="text-xl">How we use it</h2>
      <p>We use your details only to contact you about your enquiry, provide quotations and manage bookings. We do not sell your information.</p>
      <h2 className="text-xl">Storage and access</h2>
      <p>Your details are stored securely and are visible only to authorised staff of {s.businessName}.</p>
      <h2 className="text-xl">Contact</h2>
      <p>To ask for your data to be corrected or removed, call {s.phone}.</p>
    </Shell>
  );
}

export function Terms() {
  const { settings: s } = useSettings();
  return (
    <Shell title="Terms & Conditions" path="/terms">
      <p>This is a starting template. Please have it reviewed before launch.</p>
      <h2 className="text-xl">Enquiries are not bookings</h2>
      <p>Submitting a form on this website sends an enquiry. A booking is confirmed only when {s.businessName} confirms the vehicle, date and fare with you directly.</p>
      <h2 className="text-xl">Availability and fares</h2>
      <p>Vehicle availability and fares are not guaranteed until confirmed by our team. Any starting fares shown are indicative.</p>
      <h2 className="text-xl">Cancellations and changes</h2>
      <p>Please contact us as early as possible if your plans change. Terms for cancellation are agreed at the time of confirmation.</p>
    </Shell>
  );
}
