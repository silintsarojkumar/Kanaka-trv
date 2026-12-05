import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { AdminUser } from '../models/index.js';
import { COOKIE, requireAdmin, csrfGuard } from '../middleware/auth.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: true, legacyHeaders: false, skip: () => process.env.DISABLE_RATE_LIMIT === 'true' && process.env.NODE_ENV !== 'production', message: { error: 'Too many attempts. Try again in a few minutes.' } });
const cookieOpts = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 8 * 60 * 60 * 1000 };
const DUMMY = bcrypt.hashSync('not-a-real-password', 12);
const schema = z.object({ email: z.string().email(), password: z.string().min(1).max(200) });
const safe = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

r.post('/login', limiter, csrfGuard, async (req, res, next) => {
  try {
    const p = schema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: 'Enter your email and password.' });
    const user = await AdminUser.findOne({ email: p.data.email.toLowerCase() }).select('+passwordHash');
    const fail = () => res.status(401).json({ error: 'Incorrect email or password, or the account is temporarily locked.' });
    if (!user || !user.active) { await bcrypt.compare(p.data.password, DUMMY); return fail(); }
    if (user.lockUntil && user.lockUntil > new Date()) return fail(); // same response as a wrong password: do not reveal that the account exists or is locked
    const ok = await bcrypt.compare(p.data.password, user.passwordHash);
    if (!ok) {
      user.failedAttempts += 1;
      if (user.failedAttempts >= 5) { user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); user.failedAttempts = 0; }
      await user.save();
      return fail();
    }
    user.failedAttempts = 0; user.lockUntil = null; user.lastLoginAt = new Date();
    await user.save();
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '8h', algorithm: 'HS256' });
    res.cookie(COOKIE, token, cookieOpts).json({ user: safe(user) });
  } catch (e) { next(e); }
});

r.post('/logout', csrfGuard, (req, res) => res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined }).json({ ok: true }));
const pwSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(10, 'New password must be at least 10 characters').max(200) });
r.post('/change-password', requireAdmin, csrfGuard, limiter, async (req, res, next) => {
  try {
    const p = pwSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: p.error.issues[0].message });
    const user = await AdminUser.findById(req.user._id).select('+passwordHash');
    if (!(await bcrypt.compare(p.data.currentPassword, user.passwordHash))) return res.status(400).json({ error: 'Current password is incorrect.' });
    user.passwordHash = await bcrypt.hash(p.data.newPassword, 12);
    user.passwordChangedAt = new Date();
    await user.save();
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '8h', algorithm: 'HS256' });
    res.cookie(COOKIE, token, cookieOpts).json({ ok: true });
  } catch (e) { next(e); }
});
r.get('/me', requireAdmin, (req, res) => res.json({ user: safe(req.user) }));

export default r;
