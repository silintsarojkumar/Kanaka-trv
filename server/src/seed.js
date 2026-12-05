import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { AdminUser, Service, Vehicle, getSettings } from './models/index.js';

await connectDB();
await getSettings();

const email = process.env.ADMIN_EMAIL?.toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 10) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) in .env first.');
  process.exit(1);
}
if (!(await AdminUser.findOne({ email }))) {
  await AdminUser.create({ name: process.env.ADMIN_NAME || 'Owner', email, passwordHash: await bcrypt.hash(password, 12), role: 'SUPER_ADMIN' });
  console.log(`Created super admin: ${email}`);
} else if (process.argv.includes('--reset-password')) {
  const u = await AdminUser.findOne({ email });
  u.passwordHash = await bcrypt.hash(password, 12); u.passwordChangedAt = new Date(); u.failedAttempts = 0; u.lockUntil = null; u.active = true; u.role = 'SUPER_ADMIN';
  await u.save();
  console.log(`Password reset for ${email}.`);
} else console.log('Admin already exists, skipped. (Use: node src/seed.js --reset-password to reset it.)');

if ((await Service.countDocuments()) === 0) {
  const items = [
    ['Private bus transportation', 'Bus travel for groups. Contact us to discuss your requirements.'],
    ['Taxi services', 'Taxi travel for individuals and families. Contact us to discuss your trip.'],
    ['Airport transfers', 'Airport pickup and drop. Contact us with your flight and timing details.'],
    ['Local city travel', 'Travel within the city. Tell us your plan and we will advise.'],
    ['Outstation transportation', 'Travel to other cities and towns. Send an enquiry for a quotation.'],
    ['Family and group travel', 'Vehicles for families and larger groups. Tell us how many are travelling.'],
    ['Corporate transportation', 'Transport for organisations and teams. Contact us for requirements and quotes.'],
    ['Event and wedding transportation', 'Transport for events and weddings. Send an enquiry with your event details.'],
  ];
  await Service.insertMany(items.map(([title, description], i) => ({ title, description, order: i })));
  console.log('Seeded editable service categories (review them in the admin panel).');
}

if (process.argv.includes('--demo') && (await Vehicle.countDocuments()) === 0) {
  await Vehicle.insertMany([
    { name: 'Demo Sedan', category: 'Sedan', passengerCapacity: 4, luggageCapacity: 2, ac: true, description: 'Demo record. Replace with a real vehicle in the admin panel.', isPlaceholder: true },
    { name: 'Demo Tempo Traveller', category: 'Tempo Traveller', passengerCapacity: 12, luggageCapacity: 6, ac: true, description: 'Demo record. Replace with a real vehicle in the admin panel.', isPlaceholder: true },
    { name: 'Demo Bus', category: 'Bus', passengerCapacity: 40, luggageCapacity: 20, ac: false, description: 'Demo record. Replace with a real vehicle in the admin panel.', isPlaceholder: true },
  ]);
  console.log('Seeded 3 clearly labelled demo vehicles.');
}
await mongoose.disconnect();
