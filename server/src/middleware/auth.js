import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { query } from '../config/db.js';
import { ApiError, asyncHandler } from '../utils/http.js';

export const signToken = (admin) =>
  jwt.sign({ sub: admin.id, role: 'admin' }, env.jwtSecret, { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' });

/** Protects admin routes. Accepts a Bearer token. */
export const requireAdmin = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Please log in');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new ApiError(401, 'Session expired. Please log in again.');
  }
  const { rows } = await query('SELECT id, name, email, password_changed_at FROM admins WHERE id = $1', [payload.sub]);
  if (!rows[0]) throw new ApiError(401, 'Account not found');
  // Tokens issued before a password change are rejected.
  if (payload.iat * 1000 < new Date(rows[0].password_changed_at).getTime() - 1000) {
    throw new ApiError(401, 'Session expired. Please log in again.');
  }
  req.admin = rows[0];
  next();
});
