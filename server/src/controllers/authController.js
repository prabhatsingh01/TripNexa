import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { query } from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import { layout, sendMail } from '../services/mailer.js';
import { ApiError, asyncHandler } from '../utils/http.js';
import { validate } from '../utils/validate.js';

const publicAdmin = (a) => ({ id: a.id, name: a.name, email: a.email });
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function checkPasswordStrength(pw) {
  if (typeof pw !== 'string' || pw.length < 8 || pw.length > 128) return 'Password must be 8 to 128 characters';
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/[0-9]/.test(pw)) return 'Password needs upper and lower case letters and a number';
  return null;
}

// A fixed hash used to keep login timing similar whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-dummy-password', 12);

export const login = asyncHandler(async (req, res) => {
  const { values } = validate(req.body, {
    email: { type: 'email', required: true, label: 'Email' },
    password: { type: 'string', required: true, max: 128, label: 'Password' },
  });
  const password = String(req.body.password);
  const { rows } = await query('SELECT * FROM admins WHERE email = $1', [values.email]);
  const admin = rows[0];
  const ok = await bcrypt.compare(password, admin?.password_hash || DUMMY_HASH);
  if (!admin || !ok) throw new ApiError(401, 'Incorrect email or password');
  await query('UPDATE admins SET last_login_at = now() WHERE id = $1', [admin.id]);
  res.json({ token: signToken(admin), admin: publicAdmin(admin) });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ admin: publicAdmin(req.admin) });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { values } = validate(req.body, { email: { type: 'email', required: true, label: 'Email' } });
  const { rows } = await query('SELECT id, name, email FROM admins WHERE email = $1', [values.email]);
  if (rows[0]) {
    const token = crypto.randomBytes(32).toString('hex');
    await query("UPDATE admins SET reset_token_hash = $1, reset_expires = now() + interval '30 minutes' WHERE id = $2", [
      sha256(token),
      rows[0].id,
    ]);
    const link = `${env.siteUrl}/admin/reset-password?token=${token}`;
    await sendMail({
      to: rows[0].email,
      subject: 'Reset your Tripnexa admin password',
      text: `Reset your password using this link (valid for 30 minutes): ${link}`,
      html: layout('Password reset requested', [['Account', rows[0].email]],
        `<p style="margin-top:16px"><a href="${link}" style="background:#FF8A3D;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Reset password</a></p><p style="color:#64748b;font-size:12px">This link expires in 30 minutes. If you did not request it, you can ignore this email.</p>`),
    });
  }
  // Same response either way so the endpoint does not reveal which emails are registered.
  res.json({ message: 'If that email belongs to an admin, a reset link has been sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const token = String(req.body?.token || '');
  const password = req.body?.password;
  if (!/^[a-f0-9]{64}$/.test(token)) throw new ApiError(400, 'Invalid or expired reset link');
  const weak = checkPasswordStrength(password);
  if (weak) throw new ApiError(400, weak, { password: weak });
  const { rows } = await query('SELECT id FROM admins WHERE reset_token_hash = $1 AND reset_expires > now()', [sha256(token)]);
  if (!rows[0]) throw new ApiError(400, 'Invalid or expired reset link');
  const hash = await bcrypt.hash(password, 12);
  await query(
    'UPDATE admins SET password_hash = $1, reset_token_hash = NULL, reset_expires = NULL, password_changed_at = now(), updated_at = now() WHERE id = $2',
    [hash, rows[0].id],
  );
  res.json({ message: 'Password updated. You can now log in.' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const { rows } = await query('SELECT password_hash FROM admins WHERE id = $1', [req.admin.id]);
  if (!(await bcrypt.compare(String(currentPassword || ''), rows[0].password_hash))) {
    throw new ApiError(400, 'Current password is incorrect', { currentPassword: 'Current password is incorrect' });
  }
  const weak = checkPasswordStrength(newPassword);
  if (weak) throw new ApiError(400, weak, { newPassword: weak });
  const hash = await bcrypt.hash(newPassword, 12);
  await query('UPDATE admins SET password_hash = $1, password_changed_at = now(), updated_at = now() WHERE id = $2', [hash, req.admin.id]);
  const { rows: fresh } = await query('SELECT * FROM admins WHERE id = $1', [req.admin.id]);
  // Issue a fresh token after the change; older tokens stop working.
  res.json({ message: 'Password changed', token: signToken(fresh[0]) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { values } = validate(req.body, {
    name: { type: 'string', required: true, max: 100, label: 'Name' },
    email: { type: 'email', required: true, label: 'Email' },
  });
  const { rows } = await query('UPDATE admins SET name = $1, email = $2, updated_at = now() WHERE id = $3 RETURNING *', [
    values.name,
    values.email,
    req.admin.id,
  ]);
  res.json({ admin: publicAdmin(rows[0]) });
});
