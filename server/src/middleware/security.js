import rateLimit from 'express-rate-limit';
import env from '../config/env.js';
import { ApiError } from '../utils/http.js';

const json = (message) => ({ message });

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: json('Too many requests. Please slow down.'),
});

export const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProd ? 15 : 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: json('Too many submissions. Please try again in a few minutes.'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProd ? 10 : 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: json('Too many login attempts. Please try again later.'),
});

/** Removes keys that could be used for prototype pollution from JSON bodies. */
export function stripDangerousKeys(req, _res, next) {
  const walk = (obj, depth = 0) => {
    if (!obj || typeof obj !== 'object' || depth > 8) return;
    for (const key of Object.keys(obj)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') delete obj[key];
      else walk(obj[key], depth + 1);
    }
  };
  walk(req.body);
  next();
}

export function notFound(req, _res, next) {
  next(new ApiError(404, `Not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request is too large';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err.code === '23505') {
    status = 409;
    message = 'A record with this value already exists (for example the same slug or email).';
  } else if (err.code === '23503') {
    status = 400;
    message = 'A referenced record does not exist.';
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    status = 400;
    message = 'Image must be 5 MB or smaller';
  }
  if (status >= 500) {
    console.error(err);
    if (env.isProd) message = 'Something went wrong. Please try again.';
  }
  res.status(status).json({ message, ...(err.details ? { errors: err.details } : {}) });
}
