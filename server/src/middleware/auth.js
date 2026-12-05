import jwt from 'jsonwebtoken';
import { AdminUser } from '../models/index.js';

// __Host- prefix (production): browser only accepts it if Secure, path=/, and no Domain attribute.
export const COOKIE = process.env.NODE_ENV === 'production' ? '__Host-kt_admin' : 'kt_admin';

export async function requireAdmin(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE];
    if (!token) return res.status(401).json({ error: 'Please sign in.' });
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await AdminUser.findById(payload.id);
    if (!user || !user.active) return res.status(401).json({ error: 'Please sign in.' });
    if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime() - 1000) return res.status(401).json({ error: 'Please sign in again.' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Please sign in.' });
  }
}

export const requireSuper = (req, res, next) =>
  req.user?.role === 'SUPER_ADMIN' ? next() : res.status(403).json({ error: 'You do not have permission to do this.' });

// CSRF defence: cookies are SameSite=Lax and every state-changing request must carry a custom
// header, which browsers only allow from origins approved by our CORS policy.
export function csrfGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-requested-with') !== 'kanaka-admin') return res.status(403).json({ error: 'Blocked request.' });
  next();
}
