export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Wraps async route handlers so rejected promises reach the error middleware. */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const toCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
export const toSnake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** Converts a DB row (snake_case) into an API object (camelCase). */
export function mapRow(row) {
  if (!row) return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) out[toCamel(k)] = v;
  return out;
}
export const mapRows = (rows) => rows.map(mapRow);

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function parsePagination(q, defaults = { limit: 20, max: 100 }) {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(defaults.max, Math.max(1, parseInt(q.limit, 10) || defaults.limit));
  return { page, limit, offset: (page - 1) * limit };
}
