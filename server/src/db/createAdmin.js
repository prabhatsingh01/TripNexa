// Creates an admin, or resets the password of an existing one, from ADMIN_* variables in server/.env.
// Usage: npm run create-admin
import bcrypt from 'bcryptjs';
import { checkPasswordStrength } from '../controllers/authController.js';
import { pool } from '../config/db.js';

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;

async function run() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env');
  const weak = checkPasswordStrength(ADMIN_PASSWORD);
  if (weak) throw new Error(weak);
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const { rows } = await pool.query(
    `INSERT INTO admins (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, password_changed_at = now(), updated_at = now()
     RETURNING (xmax = 0) AS created`,
    [ADMIN_NAME || 'Admin', ADMIN_EMAIL.toLowerCase(), hash],
  );
  console.log(rows[0].created ? `Admin ${ADMIN_EMAIL} created.` : `Password reset for ${ADMIN_EMAIL}.`);
  console.log('Tip: remove ADMIN_PASSWORD from .env once you have logged in.');
}

run()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
