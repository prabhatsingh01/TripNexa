import pg from 'pg';
import env from './env.js';

// Return NUMERIC columns as JS numbers (prices are well within safe range)
pg.types.setTypeParser(1700, (v) => (v === null ? null : Number(v)));
// DATE -> 'YYYY-MM-DD' string (avoids timezone shifts)
pg.types.setTypeParser(1082, (v) => v);
// BIGINT counts -> number
pg.types.setTypeParser(20, (v) => (v === null ? null : Number(v)));

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  ssl: env.databaseSsl ? { rejectUnauthorized: process.env.DATABASE_SSL_INSECURE !== 'true' } : false,
  max: 10,
  idleTimeoutMillis: 60000,
  keepAlive: true,
});

pool.on('error', (err) => console.error('Unexpected PostgreSQL error', err.message));

/** Parameterised query helper. Never interpolate user input into SQL text. */
export const query = (text, params = []) => pool.query(text, params);

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
