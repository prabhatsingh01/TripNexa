import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import env from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Creates the database named in DATABASE_URL if it does not exist yet (local dev convenience). */
async function ensureDatabase() {
  const url = new URL(env.databaseUrl);
  const dbName = decodeURIComponent(url.pathname.slice(1));
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) throw new Error('Database name may only contain letters, numbers and underscores.');
  const adminUrl = new URL(env.databaseUrl);
  adminUrl.pathname = '/postgres';
  const client = new pg.Client({ connectionString: adminUrl.toString(), ssl: env.databaseSsl ? { rejectUnauthorized: process.env.DATABASE_SSL_INSECURE !== 'true' } : false });
  try {
    await client.connect();
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (!rowCount) {
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Created database ${dbName}`);
    }
  } catch (err) {
    // Hosted providers often forbid connecting to "postgres"; the database already exists there.
    if (!/permission|does not exist|no pg_hba/i.test(err.message)) throw err;
  } finally {
    await client.end().catch(() => {});
  }
}

export async function migrate() {
  await ensureDatabase();
  const { pool } = await import('../config/db.js');
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Schema is up to date.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  migrate()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err.message);
      process.exit(1);
    });
}
