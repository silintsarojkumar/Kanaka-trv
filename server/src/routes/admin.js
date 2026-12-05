import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { requireAdmin, requireSuper, csrfGuard } from '../middleware/auth.js';
import {
  AdminUser, GalleryImage, Page, ENQUIRY_STATUS, BookingEnquiry, Booking, BookingNote, Customer, Vehicle, Driver, Service, Route, ContactMessage,
  WebsiteSettings, getSettings,
} from '../models/index.js';
import { pick, escapeRegex, normalizePhone } from '../utils/index.js';
import { clearSeoCache } from '../seo.js';

const r = Router();
r.use(requireAdmin, csrfGuard);
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const idOk = (id) => mongoose.isValidObjectId(id);
// Query params arrive as strings or arrays; always coerce to a plain string (blocks operator injection like ?status[$ne]=x)
const str = (v) => (Array.isArray(v) ? String(v[0] ?? '') : typeof v === 'object' && v !== null ? '' : String(v ?? ''));
const blankToNull = (o, keys) => { for (const k of keys) if (o[k] === '' || o[k] === undefined) o[k] = null; return o; };

// ---------- Generic CRUD for simple collections ----------
function crud(path, Model, fields, { search = [], nullable = [], sort = { createdAt: -1 }, create = true, update = true, guard = [], onDelete } = {}) {
  r.get(`/${path}`, ...guard, wrap(async (req, res) => {
    const q = {};
    if (str(req.query.q) && search.length) q.$or = search.map((f) => ({ [f]: new RegExp(escapeRegex(str(req.query.q)), 'i') }));
    res.json(await Model.find(q).sort(sort).limit(500));
  }));
  if (create) r.post(`/${path}`, ...guard, wrap(async (req, res) => {
    res.status(201).json(await Model.create(blankToNull(pick(req.body, fields), nullable.filter((k) => k in req.body))));
  }));
  if (update) r.patch(`/${path}/:id`, ...guard, wrap(async (req, res) => {
    if (!idOk(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const doc = await Model.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    doc.set(blankToNull(pick(req.body, fields), nullable.filter((k) => k in req.body)));
    await doc.save();
    res.json(doc);
  }));
  r.delete(`/${path}/:id`, ...guard, requireSuper, wrap(async (req, res) => {
    if (!idOk(req.params.id)) return res.status(404).json({ error: 'Not found' });
    await Model.findByIdAndDelete(req.params.id);
    if (onDelete) await onDelete(req.params.id);
    res.json({ ok: true });
  }));
}

crud('vehicles', Vehicle, ['name', 'category', 'imageUrl', 'passengerCapacity', 'luggageCapacity', 'ac', 'amenities', 'description', 'startingFare', 'status', 'isPlaceholder', 'isVisible'], {
  search: ['name', 'category'], nullable: ['startingFare'],
  onDelete: (id) => Promise.all([
    BookingEnquiry.updateMany({ assignedVehicle: id }, { assignedVehicle: null }),
    BookingEnquiry.updateMany({ preferredVehicle: id }, { preferredVehicle: null }),
    Booking.updateMany({ vehicle: id }, { vehicle: null }),
  ]),
});
crud('services', Service, ['title', 'description', 'imageUrl', 'isVisible', 'order'], { search: ['title'], sort: { order: 1, createdAt: 1 } });
crud('gallery', GalleryImage, ['url', 'alt', 'order', 'isVisible'], { search: ['alt'], sort: { order: 1, createdAt: -1 } });
crud('pages', Page, ['slug', 'title', 'metaTitle', 'metaDescription', 'content', 'vehicleCategory', 'isVisible'], { search: ['slug', 'title'] });
crud('routes', Route, ['from', 'to', 'distanceKm', 'duration', 'description', 'vehicleCategories', 'isVisible'], { search: ['from', 'to'], nullable: ['distanceKm'] });
crud('drivers', Driver, ['name', 'phone', 'licenseNumber', 'licenseExpiry', 'available', 'notes'], { search: ['name', 'phone'], nullable: ['licenseExpiry'], guard: [requireSuper],
  onDelete: (id) => Promise.all([BookingEnquiry.updateMany({ assignedDriver: id }, { assignedDriver: null }), Booking.updateMany({ driver: id }, { driver: null })]),
});

// Bookings assigned to one driver (super admin only, same as driver records)
r.get('/drivers/:id/bookings', requireSuper, wrap(async (req, res) => {
  if (!idOk(req.params.id)) return res.json([]);
  res.json(await BookingEnquiry.find({ assignedDriver: req.params.id }).sort({ travelDate: -1 }).limit(100)
    .select('reference customerName phone pickup destination travelDate pickupTime status').populate('assignedVehicle', 'name'));
}));
crud('messages', ContactMessage, [], { search: ['name', 'phone', 'message'], create: false, update: false });

// Minimal driver info (no licence data) for assignment dropdowns
r.get('/driver-options', wrap(async (req, res) => res.json(await Driver.find().select('name available').sort({ name: 1 }))));

// ---------- Dashboard ----------
r.get('/dashboard', wrap(async (req, res) => {
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const [total, fresh, confirmed, vehicles, customers, recent, upcoming] = await Promise.all([
    BookingEnquiry.countDocuments(), BookingEnquiry.countDocuments({ status: 'NEW' }), BookingEnquiry.countDocuments({ status: 'CONFIRMED' }),
    Vehicle.countDocuments(), Customer.countDocuments(),
    BookingEnquiry.find().sort({ createdAt: -1 }).limit(6).select('reference customerName pickup destination travelDate status createdAt'),
    BookingEnquiry.find({ status: 'CONFIRMED', travelDate: { $gte: today } }).sort({ travelDate: 1 }).limit(6)
      .select('reference customerName pickup destination travelDate assignedVehicle assignedDriver').populate('assignedVehicle', 'name').populate('assignedDriver', 'name'),
  ]);
  res.json({ total, fresh, confirmed, vehicles, customers, recent, upcoming });
}));

// ---------- Enquiries ----------
const EDITABLE = ['status', 'quotationAmount', 'assignedVehicle', 'assignedDriver', 'customerName', 'phone', 'email', 'pickup', 'destination', 'travelDate', 'returnDate', 'pickupTime', 'passengers', 'vehicleCategory', 'tripType', 'luggage', 'additionalRequirements', 'notes'];

r.get('/enquiries', wrap(async (req, res) => {
  const [q, status, from, to] = ['q', 'status', 'from', 'to'].map((k) => str(req.query[k]));
  const okD = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 15;
  const f = {};
  if (ENQUIRY_STATUS.includes(status)) f.status = status;
  if (q) { const rx = new RegExp(escapeRegex(q), 'i'); f.$or = [{ reference: rx }, { customerName: rx }, { phone: rx }, { pickup: rx }, { destination: rx }]; }
  if (okD(from) || okD(to)) {
    f.travelDate = {};
    if (okD(from)) f.travelDate.$gte = new Date(`${from}T00:00:00.000Z`);
    if (okD(to)) f.travelDate.$lte = new Date(`${to}T00:00:00.000Z`);
  }
  const [items, total] = await Promise.all([
    BookingEnquiry.find(f).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .select('reference customerName phone pickup destination travelDate status createdAt'),
    BookingEnquiry.countDocuments(f),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

r.get('/enquiries/:id', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const enquiry = await BookingEnquiry.findById(req.params.id);
  if (!enquiry) return res.status(404).json({ error: 'Not found' });
  const notes = await BookingNote.find({ enquiry: enquiry._id }).sort({ createdAt: -1 });
  res.json({ enquiry, notes });
}));

r.patch('/enquiries/:id', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const e = await BookingEnquiry.findById(req.params.id);
  if (!e) return res.status(404).json({ error: 'Not found' });
  const before = e.status;
  const data = blankToNull(pick(req.body, EDITABLE), ['assignedVehicle', 'assignedDriver', 'quotationAmount', 'returnDate'].filter((k) => k in req.body));
  if (data.phone) data.phone = normalizePhone(data.phone);
  e.set(data);
  await e.save();

  if (e.status === 'CONFIRMED') {
    await Booking.findOneAndUpdate({ enquiry: e._id }, {
      $set: { customer: e.customer, vehicle: e.assignedVehicle, driver: e.assignedDriver, travelDate: e.travelDate, amount: e.quotationAmount, status: 'CONFIRMED' },
      $setOnInsert: { confirmedAt: new Date(), confirmedBy: req.user.name },
    }, { upsert: true });
  } else if (['COMPLETED', 'CANCELLED'].includes(e.status)) {
    await Booking.updateOne({ enquiry: e._id }, { $set: { status: e.status } });
  } else {
    await Booking.deleteOne({ enquiry: e._id });
  }
  if (before !== e.status) await BookingNote.create({ enquiry: e._id, author: req.user.name, text: `Status changed: ${before} to ${e.status}` });

  // Soft warnings (never block): double-booking on the same date, unavailable driver/vehicle
  const warnings = [];
  if (['QUOTATION_SENT', 'CONFIRMED'].includes(e.status)) {
    for (const [field, label] of [['assignedDriver', 'Driver'], ['assignedVehicle', 'Vehicle']]) {
      if (!e[field]) continue;
      const clash = await BookingEnquiry.findOne({ _id: { $ne: e._id }, [field]: e[field], status: 'CONFIRMED', travelDate: e.travelDate }).select('reference');
      if (clash) warnings.push(`${label} is already assigned to confirmed enquiry ${clash.reference} on the same date.`);
    }
    if (e.assignedDriver) { const d = await Driver.findById(e.assignedDriver).select('available name'); if (d && !d.available) warnings.push(`Driver ${d.name} is marked unavailable.`); }
    if (e.assignedVehicle) { const v = await Vehicle.findById(e.assignedVehicle).select('status name'); if (v && v.status !== 'AVAILABLE') warnings.push(`Vehicle ${v.name} is marked ${v.status.toLowerCase()}.`); }
  }
  res.json({ ...e.toObject(), warnings });
}));

r.post('/enquiries/:id/notes', wrap(async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!idOk(req.params.id) || !text) return res.status(400).json({ error: 'Write a note first.' });
  res.status(201).json(await BookingNote.create({ enquiry: req.params.id, author: req.user.name, text: text.slice(0, 2000) }));
}));

r.delete('/enquiries/:id', requireSuper, wrap(async (req, res) => {
  if (!idOk(req.params.id)) return res.status(404).json({ error: 'Not found' });
  await Promise.all([BookingEnquiry.findByIdAndDelete(req.params.id), BookingNote.deleteMany({ enquiry: req.params.id }), Booking.deleteOne({ enquiry: req.params.id })]);
  res.json({ ok: true });
}));

// ---------- Customers ----------
const csvCell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };

r.get('/customers/export.csv', requireSuper, wrap(async (req, res) => {
  const [customers, counts] = await Promise.all([Customer.find().sort({ createdAt: -1 }), BookingEnquiry.aggregate([{ $group: { _id: '$customer', n: { $sum: 1 } } }])]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  const rows = [['Name', 'Phone', 'Email', 'Enquiries', 'Created'], ...customers.map((c) => [c.name, c.phone, c.email, map.get(String(c._id)) || 0, c.createdAt.toISOString().slice(0, 10)])];
  res.type('text/csv').attachment('customers.csv').send(rows.map((x) => x.map(csvCell).join(',')).join('\n'));
}));

r.get('/customers', wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 15;
  const f = {};
  if (str(req.query.q)) { const rx = new RegExp(escapeRegex(str(req.query.q)), 'i'); f.$or = [{ name: rx }, { phone: rx }, { email: rx }]; }
  const [items, total] = await Promise.all([Customer.find(f).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), Customer.countDocuments(f)]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));
r.get('/customers/:id/enquiries', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return res.json([]);
  res.json(await BookingEnquiry.find({ customer: req.params.id }).sort({ createdAt: -1 }).select('reference pickup destination travelDate status'));
}));
r.patch('/customers/:id', wrap(async (req, res) => {
  if (!idOk(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const c = await Customer.findById(req.params.id);
  if (!c) return res.status(404).json({ error: 'Not found' });
  c.set(pick(req.body, ['name', 'email', 'notes']));
  await c.save();
  res.json(c);
}));

// ---------- Admin users (super admin only) ----------
const userBase = { name: z.string().trim().min(2).max(80), role: z.enum(['SUPER_ADMIN', 'STAFF']) };
const newUser = z.object({ ...userBase, email: z.string().trim().email(), password: z.string().min(10, 'Password must be at least 10 characters').max(200) });
const editUser = z.object({ name: userBase.name.optional(), role: userBase.role.optional(), active: z.boolean().optional(), password: z.string().min(10, 'Password must be at least 10 characters').max(200).optional() });
const activeSupers = () => AdminUser.countDocuments({ role: 'SUPER_ADMIN', active: true });

r.get('/users', requireSuper, wrap(async (req, res) => res.json(await AdminUser.find().sort({ createdAt: 1 }).select('name email role active lastLoginAt createdAt'))));
r.post('/users', requireSuper, wrap(async (req, res) => {
  const p = newUser.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0].message });
  const u = await AdminUser.create({ name: p.data.name, email: p.data.email, role: p.data.role, passwordHash: await bcrypt.hash(p.data.password, 12) });
  res.status(201).json({ _id: u._id, name: u.name, email: u.email, role: u.role, active: u.active });
}));
r.patch('/users/:id', requireSuper, wrap(async (req, res) => {
  if (!idOk(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const p = editUser.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0].message });
  const u = await AdminUser.findById(req.params.id);
  if (!u) return res.status(404).json({ error: 'Not found' });
  const self = String(u._id) === String(req.user._id);
  if (self && (p.data.active === false || (p.data.role && p.data.role !== 'SUPER_ADMIN'))) return res.status(400).json({ error: 'You cannot deactivate or demote your own account.' });
  if (p.data.name) u.name = p.data.name;
  if (p.data.role) u.role = p.data.role;
  if (typeof p.data.active === 'boolean') u.active = p.data.active;
  if (p.data.password) { u.passwordHash = await bcrypt.hash(p.data.password, 12); u.passwordChangedAt = new Date(); u.failedAttempts = 0; u.lockUntil = null; }
  await u.save();
  if ((await activeSupers()) < 1) return res.status(400).json({ error: 'At least one active super admin is required.' });
  res.json({ _id: u._id, name: u.name, email: u.email, role: u.role, active: u.active });
}));
r.delete('/users/:id', requireSuper, wrap(async (req, res) => {
  if (!idOk(req.params.id)) return res.status(404).json({ error: 'Not found' });
  if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ error: 'You cannot delete your own account.' });
  await AdminUser.findByIdAndDelete(req.params.id);
  if ((await activeSupers()) < 1) return res.status(400).json({ error: 'At least one active super admin is required.' });
  res.json({ ok: true });
}));

// ---------- Website settings ----------
const SETTING_KEYS = Object.keys(WebsiteSettings.schema.paths).filter((k) => !['_id', '__v', 'key', 'createdAt', 'updatedAt'].includes(k));
r.put('/settings', requireSuper, wrap(async (req, res) => {
  const s = await getSettings();
  s.set(pick(req.body, SETTING_KEYS));
  await s.save();
  clearSeoCache();
  res.json(s);
}));

// ---------- Image upload (Cloudinary) ----------
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (req, f, cb) => (/^image\/(jpeg|png|webp)$/.test(f.mimetype) ? cb(null, true) : cb(Object.assign(new Error('Only JPG, PNG or WebP images are allowed.'), { status: 400 }))),
});
const looksLikeImage = (b) => (b[0] === 0xff && b[1] === 0xd8) || b.subarray(0, 4).toString('hex') === '89504e47' || (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP');

const uploadLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, skip: () => process.env.DISABLE_RATE_LIMIT === 'true' && process.env.NODE_ENV !== 'production' });
r.post('/upload', uploadLimiter, upload.single('image'), wrap(async (req, res) => {
  const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key, CLOUDINARY_API_SECRET: api_secret } = process.env;
  if (!cloud_name || !api_key || !api_secret) return res.status(503).json({ error: 'Image upload is not set up. Paste an image URL instead.' });
  if (!req.file || !looksLikeImage(req.file.buffer)) return res.status(400).json({ error: 'That file is not a valid image.' });
  cloudinary.config({ cloud_name, api_key, api_secret });
  const out = await new Promise((ok, fail) => cloudinary.uploader.upload_stream({ folder: 'kanaka-travels', resource_type: 'image' }, (err, result) => (err ? fail(err) : ok(result))).end(req.file.buffer));
  res.json({ url: out.secure_url });
}));

export default r;
