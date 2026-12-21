import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import env from './config/env.js';
import { pool } from './config/db.js';
import routes from './routes/index.js';
import { webhook } from './controllers/paymentController.js';
import { robots, sitemap } from './controllers/contentController.js';
import { apiLimiter, errorHandler, notFound, stripDangerousKeys } from './middleware/security.js';
import { UPLOAD_DIR } from './middleware/upload.js';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // lets the frontend on another origin load /uploads images
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'img-src': ["'self'", 'data:', 'https:'],
        'script-src': ["'self'", 'https://checkout.razorpay.com'],
        'frame-src': ["'self'", 'https://api.razorpay.com', 'https://www.google.com', 'https://maps.google.com'],
        'connect-src': ["'self'", 'https://lumberjack.razorpay.com', 'https://api.razorpay.com'],
      },
    },
  }),
);
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || env.clientUrls.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  }),
);
app.use(compression());
if (!env.isProd) app.use(morgan('dev'));

// The Razorpay webhook needs the exact raw body for signature verification, so it is mounted before express.json().
app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), webhook);

app.use(express.json({ limit: '1mb' }));
app.use(stripDangerousKeys);

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', fallthrough: false, index: false }));
app.get('/sitemap.xml', sitemap);
app.get('/robots.txt', robots);
app.use('/api', apiLimiter, routes);

// Optional: serve the built React app from the same server (single-host deployment).
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (env.isProd && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { maxAge: '7d', index: false }));
  app.get(/^\/(?!api\/|uploads\/).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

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

export default app;
