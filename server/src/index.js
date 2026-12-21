import env from './config/env.js';
import { pool } from './config/db.js';
import app from './app.js';

const server = app.listen(env.port, async () => {
  console.log(`Tripnexa API running on http://localhost:${env.port}`);
  try {
    await pool.query('SELECT 1');
    console.log('Connected to PostgreSQL');
  } catch (err) {
    console.error(`PostgreSQL connection failed: ${err.message}. Check DATABASE_URL in server/.env`);
  }
});

const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
