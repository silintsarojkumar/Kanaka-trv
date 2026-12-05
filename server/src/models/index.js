import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const T = { timestamps: true };
const httpsUrl = { validator: (v) => !v || /^https:\/\/[^\s<>"'`]+$/i.test(v), message: 'Links must start with https://' };
const mapsEmbed = { validator: (v) => !v || /^https:\/\/www\.google\.com\/maps[^\s<>"'`]*$/i.test(v), message: 'Map embed must be a https://www.google.com/maps link' };
const phoneOk = { validator: (v) => !v || /^[\d\s+()-]{6,20}$/.test(v), message: 'Enter a valid phone number' };
const emailOk = { validator: (v) => !v || /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v), message: 'Enter a valid email' };
const ref = (to) => ({ type: Schema.Types.ObjectId, ref: to, default: null });

export const CATEGORIES = ['Sedan', 'SUV', 'Innova-type', 'Force Urbania', 'Tempo Traveller', 'Mini Bus', 'Bus'];
export const TRIP_TYPES = ['One way', 'Round trip', 'Local city', 'Airport transfer', 'Outstation', 'Event / Wedding', 'Corporate'];
export const ENQUIRY_STATUS = ['NEW', 'CONTACTED', 'QUOTATION_SENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

export const AdminUser = model('AdminUser', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['SUPER_ADMIN', 'STAFF'], default: 'STAFF' },
  active: { type: Boolean, default: true },
  failedAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  passwordChangedAt: { type: Date, default: null },
  lastLoginAt: Date,
}, T));

export const Customer = model('Customer', new Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, trim: true, lowercase: true, default: '' },
  notes: { type: String, default: '' },
}, T));

export const Vehicle = model('Vehicle', new Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, enum: CATEGORIES, required: true, index: true },
  imageUrl: { type: String, default: '', validate: httpsUrl },
  passengerCapacity: { type: Number, min: 1, required: true },
  luggageCapacity: { type: Number, min: 0, default: 0 },
  ac: { type: Boolean, default: true },
  amenities: { type: [String], default: [] },
  description: { type: String, default: '' },
  startingFare: { type: Number, min: 0, default: null },
  status: { type: String, enum: ['AVAILABLE', 'UNAVAILABLE', 'MAINTENANCE'], default: 'AVAILABLE' },
  isPlaceholder: { type: Boolean, default: false },
  isVisible: { type: Boolean, default: true },
}, T));

export const Driver = model('Driver', new Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  licenseNumber: { type: String, default: '' },
  licenseExpiry: { type: Date, default: null },
  available: { type: Boolean, default: true },
  notes: { type: String, default: '' },
}, T));

export const Service = model('Service', new Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  imageUrl: { type: String, default: '', validate: httpsUrl },
  isVisible: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
}, T));

export const Route = model('Route', new Schema({
  from: { type: String, required: true, trim: true },
  to: { type: String, required: true, trim: true },
  distanceKm: { type: Number, min: 0, default: null },
  duration: { type: String, default: '' },
  description: { type: String, default: '' },
  vehicleCategories: { type: [String], default: [] },
  isVisible: { type: Boolean, default: true },
}, T));

const enquirySchema = new Schema({
  reference: { type: String, required: true, unique: true },
  customer: ref('Customer'),
  customerName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, index: true },
  email: { type: String, default: '', trim: true },
  pickup: { type: String, required: true, trim: true },
  destination: { type: String, required: true, trim: true },
  travelDate: { type: Date, required: true, index: true },
  returnDate: { type: Date, default: null },
  pickupTime: { type: String, default: '' },
  passengers: { type: Number, required: true, min: 1 },
  vehicleCategory: { type: String, enum: [...CATEGORIES, 'Any'], required: true },
  preferredVehicle: ref('Vehicle'),
  tripType: { type: String, enum: TRIP_TYPES, required: true },
  luggage: { type: String, default: '' },
  additionalRequirements: { type: String, default: '' },
  notes: { type: String, default: '' },
  status: { type: String, enum: ENQUIRY_STATUS, default: 'NEW', index: true },
  quotationAmount: { type: Number, min: 0, default: null },
  assignedVehicle: ref('Vehicle'),
  assignedDriver: ref('Driver'),
}, T);
enquirySchema.index({ createdAt: -1 });
export const BookingEnquiry = model('BookingEnquiry', enquirySchema);

export const Booking = model('Booking', new Schema({
  enquiry: { type: Schema.Types.ObjectId, ref: 'BookingEnquiry', required: true, unique: true },
  customer: ref('Customer'),
  vehicle: ref('Vehicle'),
  driver: ref('Driver'),
  travelDate: { type: Date, index: true },
  amount: { type: Number, default: null },
  status: { type: String, enum: ['CONFIRMED', 'COMPLETED', 'CANCELLED'], default: 'CONFIRMED' },
  confirmedBy: String,
  confirmedAt: Date,
}, T));

export const BookingNote = model('BookingNote', new Schema({
  enquiry: { type: Schema.Types.ObjectId, ref: 'BookingEnquiry', required: true, index: true },
  author: { type: String, default: 'Admin' },
  text: { type: String, required: true, maxlength: 2000 },
}, T));

export const GalleryImage = model('GalleryImage', new Schema({
  url: { type: String, required: true, validate: httpsUrl },
  alt: { type: String, default: '', maxlength: 200 },
  order: { type: Number, default: 0 },
  isVisible: { type: Boolean, default: true },
}, T));

export const RESERVED_SLUGS = ['about', 'services', 'fleet', 'routes', 'booking', 'contact', 'privacy', 'terms', 'admin', 'api', 'assets', 'sitemap', 'robots', 'login', 'p'];
export const Page = model('Page', new Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 80, match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens only'],
    validate: { validator: (v) => !RESERVED_SLUGS.includes(v), message: 'That address is reserved. Choose another.' } },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  metaTitle: { type: String, default: '', maxlength: 70 },
  metaDescription: { type: String, default: '', maxlength: 170 },
  content: { type: String, default: '', maxlength: 12000 },
  vehicleCategory: { type: String, default: '', enum: ['', ...CATEGORIES] },
  isVisible: { type: Boolean, default: true },
}, T));

export const ContactMessage = model('ContactMessage', new Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  message: { type: String, required: true, maxlength: 2000 },
}, T));

const S = (def) => ({ type: String, default: def });
export const WebsiteSettings = model('WebsiteSettings', new Schema({
  key: { type: String, default: 'main', unique: true },
  businessName: S('Kanaka Travels'),
  tagline: S('Bus & Taxi Travel in Mysuru, Karnataka'),
  phone: { type: String, default: '9449534330', validate: phoneOk },
  whatsapp: { type: String, default: '919449534330', set: (v) => String(v || '').replace(/\D/g, '') },
  email: { type: String, default: '', validate: emailOk },
  address: S('345/A, 11th Cross Road, Vivekanandana Nagar, Block G, Ramakrishnanagar, Mysuru, Karnataka 570034, India'),
  workingHours: S(''),
  mapsUrl: { type: String, default: 'https://www.google.com/maps/place/Kanaka+travels/@12.2766922,76.62014,17z/', validate: httpsUrl },
  mapsEmbedUrl: { type: String, default: 'https://www.google.com/maps?q=12.2766922,76.62014&z=17&output=embed', validate: mapsEmbed },
  siteTitle: S('Kanaka Travels | Bus & Taxi Services in Mysuru'),
  siteDescription: S('Private bus and taxi transportation from Mysuru, Karnataka. Send a booking enquiry for outstation, airport, group and event travel.'),
  heroHeadline: S('Reliable Bus & Taxi Travel Across Your Journey'),
  heroSubtext: S('Comfortable, well-planned transportation from Mysuru. Send an enquiry and our team will contact you with a quotation.'),
  heroImageUrl: { type: String, default: '', validate: httpsUrl },
  ogImageUrl: { type: String, default: '', validate: httpsUrl },
  aboutIntro: S('Kanaka Travels is a private bus and taxi transportation business based in Mysuru, Karnataka. We help individuals, families, groups and organisations plan their road travel.'),
  aboutPhilosophy: S('Good travel starts with clear communication. We listen to what your trip needs, recommend a suitable vehicle, and confirm the details with you personally before the journey.'),
  aboutCommitment: S('Every enquiry is answered by our team. We confirm bookings manually so that dates, vehicles and fares are agreed with you in advance.'),
  aboutSafety: S('Safety and comfort come first. Tell us about your group size, luggage and any special needs so we can plan the right vehicle for you.'),
  whyChoose: {
    type: [{ title: String, text: String, _id: false }],
    default: [
      { title: 'Simple enquiry process', text: 'Share your trip details once and we take it from there.' },
      { title: 'Personal follow-up', text: 'Our team contacts you to confirm the vehicle, date and fare.' },
      { title: 'Options for your group size', text: 'From small families to larger groups, tell us how many are travelling.' },
      { title: 'Easy WhatsApp contact', text: 'Message us directly with your trip details at any time.' },
    ],
  },
  sameAs: { type: [String], default: [], validate: { validator: (a) => a.every((u) => /^https:\/\/[^\s<>"'`]+$/i.test(u)), message: 'Social/profile links must start with https://' } },
  googleVerification: { type: String, default: '', match: [/^[A-Za-z0-9_-]{0,100}$/, 'Letters, numbers, - and _ only'] },
  bingVerification: { type: String, default: '', match: [/^[A-Za-z0-9_-]{0,100}$/, 'Letters, numbers, - and _ only'] },
  trustBadges: { type: [{ title: String, text: String, _id: false }], default: [] },
  groupGuide: {
    type: [{ size: String, vehicle: String, use: String, _id: false }],
    default: [
      { size: 'Up to 4', vehicle: 'Sedan', use: 'Small families, airport runs' },
      { size: '5 to 7', vehicle: 'SUV / Innova-type', use: 'Families with luggage' },
      { size: '8 to 17', vehicle: 'Tempo Traveller', use: 'Groups and outstation trips' },
      { size: '18 to 30', vehicle: 'Mini Bus', use: 'Larger groups and events' },
      { size: '30+', vehicle: 'Bus', use: 'Weddings, school and corporate trips' },
    ],
  },
  highlightTitle: S(''),
  highlightText: S(''),
  highlightPoints: { type: [String], default: [] },
  fareInfo: { type: [String], default: [] },
  stats: { type: [{ value: String, label: String, _id: false }], default: [] },
  testimonials: { type: [{ quote: String, name: String, detail: String, _id: false }], default: [] },
  serviceAreas: { type: [String], default: [] },
  faqs: {
    type: [{ q: String, a: String, _id: false }],
    default: [
      { q: 'How do I book?', a: 'Send an enquiry through the booking form, message us on WhatsApp, or call us. Share your pickup, destination, date, time and number of passengers.' },
      { q: 'Is an enquiry a confirmed booking?', a: 'No. Our team contacts you to confirm the vehicle, date and fare. A booking is confirmed only after we agree these details with you.' },
      { q: 'Which vehicle should I choose for my group?', a: 'Tell us how many people are travelling and how much luggage you have, and we will suggest a suitable vehicle.' },
      { q: 'What decides the fare?', a: 'The vehicle type, distance, trip duration and your travel dates. Ask us what is included when you receive your quotation.' },
      { q: 'How early should I book?', a: 'The earlier the better, especially for groups, weekends, festivals and holidays.' },
    ],
  },
  ctaTitle: S('Have a trip planned? Let us sort the ride.'),
  ctaText: S('Send your pickup, destination and date. Our team will confirm the vehicle and fare with you.'),
  footerText: S('Private bus and taxi transportation in Mysuru, Karnataka.'),
}, T));

export async function getSettings() {
  return WebsiteSettings.findOneAndUpdate(
    { key: 'main' }, { $setOnInsert: { key: 'main' } },
    { upsert: true, new: true, setDefaultsOnInsert: true });
}
