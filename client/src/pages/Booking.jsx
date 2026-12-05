import { Seo, PageHeader } from '../components/ui.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';

export default function Booking() {
  return (
    <>
      <Seo title="Request a Booking" description="Send a bus or taxi booking enquiry to Kanaka Travels, Mysuru. Our team will contact you with a quotation." path="/booking" />
      <PageHeader title="Request a Booking" text="Fill in your trip details. We will contact you to confirm availability and the fare." />
      <div className="container-x section max-w-3xl"><EnquiryForm /></div>
    </>
  );
}
