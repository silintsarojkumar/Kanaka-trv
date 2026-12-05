import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { z } from 'zod';
import { BookingEnquiry, Customer, Vehicle, Route, Service, GalleryImage, Page, ContactMessage, getSettings, CATEGORIES, TRIP_TYPES } from '../models/index.js';
import { esc, normalizePhone, sendMail } from '../utils/index.js';

const r = Router();
const formLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, skip: () => process.env.DISABLE_RATE_LIMIT === 'true' && process.env.NODE_ENV !== 'production', message: { error: 'Too many submissions from this device. Please try again later or call us.' } });
const idOk = (id) => mongoose.isValidObjectId(id);

r.get('/settings', async (req, res, next) => { try { res.json(await getSettings()); } catch (e) { next(e); } });
r.get('/services', async (req, res, next) => { try { res.json(await Service.find({ isVisible: true }).sort({ order: 1, createdAt: 1 })); } catch (e) { next(e); } });
r.get('/pages', async (req, res, next) => { try { res.json(await Page.find({ isVisible: true }).sort({ title: 1 }).select('slug title')); } catch (e) { next(e); } });
r.get('/pages/:slug', async (req, res, next) => {
  try {
    const pg = await Page.findOne({ slug: String(req.params.slug).toLowerCase(), isVisible: true });
    pg ? res.json(pg) : res.status(404).json({ error: 'Page not found' });
  } catch (e) { next(e); }
});
r.get('/gallery', async (req, res, next) => { try { res.json(await GalleryImage.find({ isVisible: true }).sort({ order: 1, createdAt: -1 }).limit(60)); } catch (e) { next(e); } });
r.get('/vehicles', async (req, res, next) => { try { res.json(await Vehicle.find({ isVisible: true }).sort({ category: 1, name: 1 })); } catch (e) { next(e); } });
r.get('/vehicles/:id', async (req, res, next) => {
  try {
    if (!idOk(req.params.id)) return res.status(404).json({ error: 'Vehicle not found' });
    const v = await Vehicle.findOne({ _id: req.params.id, isVisible: true });
    v ? res.json(v) : res.status(404).json({ error: 'Vehicle not found' });
  } catch (e) { next(e); }
});
r.get('/routes', async (req, res, next) => { try { res.json(await Route.find({ isVisible: true }).sort({ from: 1, to: 1 })); } catch (e) { next(e); } });
r.get('/routes/:id', async (req, res, next) => {
  try {
    if (!idOk(req.params.id)) return res.status(404).json({ error: 'Route not found' });
    const x = await Route.findOne({ _id: req.params.id, isVisible: true });
    x ? res.json(x) : res.status(404).json({ error: 'Route not found' });
  } catch (e) { next(e); }
});

const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const optStr = (max) => z.string().trim().max(max).optional().or(z.literal(''));
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date');

const enquirySchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80),
  phone: z.string().trim().regex(/^(?:\+?91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  pickup: z.string().trim().min(2, 'Enter pickup location').max(150),
  destination: z.string().trim().min(2, 'Enter destination').max(150),
  travelDate: dateStr,
  returnDate: dateStr.optional().or(z.literal('')),
  pickupTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal('')),
  passengers: z.coerce.number().int().min(1, 'At least 1 passenger').max(100),
  vehicleCategory: z.enum([...CATEGORIES, 'Any']),
  preferredVehicle: optStr(40),
  tripType: z.enum(TRIP_TYPES),
  luggage: optStr(300),
  additionalRequirements: optStr(500),
  notes: optStr(500),
  website: optStr(200), // honeypot
}).superRefine((d, ctx) => {
  if (d.travelDate < todayIST()) ctx.addIssue({ code: 'custom', path: ['travelDate'], message: 'Travel date cannot be in the past' });
  if (d.returnDate && d.returnDate < d.travelDate) ctx.addIssue({ code: 'custom', path: ['returnDate'], message: 'Return date must be on or after travel date' });
});

const makeRef = () => `KT-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

r.post('/enquiries', formLimiter, async (req, res, next) => {
  try {
    const p = enquirySchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: 'Please check the highlighted fields.', details: p.error.flatten().fieldErrors });
    const d = p.data;
    if (d.website) return res.json({ reference: 'KT-RECEIVED' });
    const phone = normalizePhone(d.phone);
    const travelDate = new Date(`${d.travelDate}T00:00:00.000Z`);

    const dup = await BookingEnquiry.findOne({ phone, pickup: d.pickup, destination: d.destination, travelDate, createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) } });
    if (dup) return res.json({ reference: dup.reference, duplicate: true });

    const customer = await Customer.findOneAndUpdate(
      { phone },
      { $setOnInsert: { name: d.name }, ...(d.email ? { $set: { email: d.email } } : {}) },
      { upsert: true, new: true, setDefaultsOnInsert: true });

    let enquiry;
    for (let i = 0; i < 5 && !enquiry; i++) {
      try {
        enquiry = await BookingEnquiry.create({
          reference: makeRef(), customer: customer._id, customerName: d.name, phone, email: d.email || '',
          pickup: d.pickup, destination: d.destination, travelDate,
          returnDate: d.returnDate ? new Date(`${d.returnDate}T00:00:00.000Z`) : null,
          pickupTime: d.pickupTime || '', passengers: d.passengers, vehicleCategory: d.vehicleCategory,
          preferredVehicle: idOk(d.preferredVehicle) ? d.preferredVehicle : null,
          tripType: d.tripType, luggage: d.luggage || '', additionalRequirements: d.additionalRequirements || '', notes: d.notes || '',
        });
      } catch (e) { if (e.code !== 11000) throw e; }
    }
    if (!enquiry) throw new Error('Could not generate reference');
    res.status(201).json({ reference: enquiry.reference });

    // Notifications run after the response; failures never affect the customer.
    const s = await getSettings().catch(() => null);
    const name = s?.businessName || 'Kanaka Travels';
    const summary = `<p><b>Reference:</b> ${esc(enquiry.reference)}<br><b>Trip:</b> ${esc(d.pickup)} to ${esc(d.destination)}<br><b>Date:</b> ${esc(d.travelDate)}<br><b>Passengers:</b> ${d.passengers}</p>`;
    sendMail({ to: process.env.ADMIN_NOTIFY_EMAIL, subject: `New enquiry ${enquiry.reference}`, html: `${summary}<p><b>${esc(d.name)}</b><br>${esc(phone)}<br>${esc(d.email || '')}</p>` });
    if (d.email) sendMail({ to: d.email, subject: `We received your enquiry (${enquiry.reference})`, html: `<p>Hello ${esc(d.name)},</p><p>Thank you for contacting ${esc(name)}. We have received your enquiry. This is not a confirmed booking: our team will contact you to confirm availability and the fare.</p>${summary}<p>${esc(name)}${s?.phone ? ` | ${esc(s.phone)}` : ''}</p>` });
  } catch (e) { next(e); }
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^(?:\+?91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email().optional().or(z.literal('')),
  message: z.string().trim().min(5, 'Write a short message').max(1500),
  website: optStr(200),
});
r.post('/contact', formLimiter, async (req, res, next) => {
  try {
    const p = contactSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: 'Please check the highlighted fields.', details: p.error.flatten().fieldErrors });
    if (p.data.website) return res.json({ ok: true });
    const m = await ContactMessage.create({ name: p.data.name, phone: normalizePhone(p.data.phone), email: p.data.email || '', message: p.data.message });
    res.status(201).json({ ok: true });
    sendMail({ to: process.env.ADMIN_NOTIFY_EMAIL, subject: 'New contact message', html: `<p><b>${esc(m.name)}</b> (${esc(m.phone)} ${esc(m.email)})</p><p>${esc(m.message)}</p>` });
  } catch (e) { next(e); }
});

export default r;
