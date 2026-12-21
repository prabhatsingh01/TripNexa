import { ApiError, toSnake } from './http.js';

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const TAGS = /<[^>]*>/g;

/** Trims, removes control characters and strips HTML tags. All text is rendered as plain text. */
export function cleanText(value, max = 5000) {
  if (value === undefined || value === null) return '';
  return String(value).replace(CONTROL_CHARS, '').replace(TAGS, '').trim().slice(0, max);
}

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
export const PHONE_RE = /^\+?[0-9\s-]{7,18}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Accepts http(s) URLs and site-relative /uploads paths. */
export function isSafeUrl(v) {
  if (!v) return true;
  if (/^\/uploads\/[\w.-]+$/.test(v)) return true;
  if (/^\/[\w\-/#?=&.]*$/.test(v)) return true; // internal links such as /packages/goa
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function coerce(key, spec, raw, errors) {
  const label = spec.label || key;
  const empty = raw === undefined || raw === null || raw === '';
  if (empty) {
    if (spec.required) errors[key] = `${label} is required`;
    if (spec.type === 'boolean') return spec.default ?? false;
    if (spec.type === 'stringList' || spec.type === 'objectList') return [];
    if (spec.type === 'number' || spec.type === 'int' || spec.type === 'date') return null;
    return '';
  }
  switch (spec.type) {
    case 'string':
    case 'text': {
      const v = cleanText(raw, spec.max || (spec.type === 'text' ? 10000 : 300));
      if (spec.required && !v) errors[key] = `${label} is required`;
      if (spec.min && v.length < spec.min) errors[key] = `${label} must be at least ${spec.min} characters`;
      if (spec.enum && !spec.enum.includes(v)) errors[key] = `${label} is not a valid option`;
      return v;
    }
    case 'email': {
      const v = cleanText(raw, 254).toLowerCase();
      if (!EMAIL_RE.test(v)) errors[key] = 'Enter a valid email address';
      return v;
    }
    case 'phone': {
      const v = cleanText(raw, 20);
      if (!PHONE_RE.test(v)) errors[key] = 'Enter a valid mobile number';
      return v;
    }
    case 'url': {
      const v = cleanText(raw, 1000);
      if (!isSafeUrl(v)) errors[key] = `${label} must be a valid URL`;
      return v;
    }
    case 'number':
    case 'int': {
      const n = Number(raw);
      if (!Number.isFinite(n) || (spec.type === 'int' && !Number.isInteger(n))) {
        errors[key] = `${label} must be a number`;
        return null;
      }
      if (spec.min !== undefined && n < spec.min) errors[key] = `${label} must be at least ${spec.min}`;
      if (spec.max !== undefined && n > spec.max) errors[key] = `${label} must be at most ${spec.max}`;
      return n;
    }
    case 'boolean':
      return raw === true || raw === 'true' || raw === 1 || raw === '1';
    case 'date': {
      const v = cleanText(raw, 10);
      if (!DATE_RE.test(v) || Number.isNaN(Date.parse(v))) errors[key] = `${label} must be a valid date`;
      return v;
    }
    case 'stringList': {
      const arr = Array.isArray(raw) ? raw : String(raw).split('\n');
      const out = arr.map((s) => cleanText(s, spec.itemMax || 500)).filter(Boolean).slice(0, spec.maxItems || 50);
      if (spec.itemType === 'url' && out.some((u) => !isSafeUrl(u))) errors[key] = `${label} contains an invalid URL`;
      if (spec.enum && out.some((s) => !spec.enum.includes(s))) errors[key] = `${label} contains an invalid option`;
      return out;
    }
    case 'objectList': {
      if (!Array.isArray(raw)) {
        errors[key] = `${label} must be a list`;
        return [];
      }
      return raw.slice(0, spec.maxItems || 60).map((item) => {
        const obj = {};
        for (const [f, t] of Object.entries(spec.shape)) {
          const val = item?.[f];
          if (t === 'number') obj[f] = Number.isFinite(Number(val)) ? Number(val) : null;
          else obj[f] = cleanText(val, t === 'text' ? 3000 : 300);
        }
        return obj;
      });
    }
    default:
      return raw;
  }
}

/**
 * Validates a request body against a field spec.
 * Returns { values } keyed by camelCase name, and { columns } keyed by snake_case DB column.
 * With partial=true, only keys present in the body are validated (for PATCH-like updates).
 */
export function validate(body, fields, { partial = false } = {}) {
  const errors = {};
  const values = {};
  const src = body && typeof body === 'object' ? body : {};
  for (const [key, spec] of Object.entries(fields)) {
    if (partial && !(key in src)) continue;
    values[key] = coerce(key, spec, src[key], errors);
  }
  if (Object.keys(errors).length) throw new ApiError(400, 'Please check the highlighted fields', errors);
  const columns = {};
  for (const [k, v] of Object.entries(values)) {
    const spec = fields[k];
    const isJson = spec.type === 'objectList' || (spec.type === 'stringList' && spec.json);
    columns[spec.column || toSnake(k)] = isJson ? JSON.stringify(v) : v;
  }
  return { values, columns };
}

/** Builds a parameterised INSERT from a column map. Column names come from code, never from input. */
export function buildInsert(table, columns) {
  const keys = Object.keys(columns);
  const params = keys.map((_, i) => `$${i + 1}`);
  return {
    text: `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${params.join(', ')}) RETURNING *`,
    values: keys.map((k) => columns[k]),
  };
}

export function buildUpdate(table, columns, id) {
  const keys = Object.keys(columns);
  if (!keys.length) throw new ApiError(400, 'Nothing to update');
  const sets = keys.map((k, i) => `${k} = $${i + 1}`);
  return {
    text: `UPDATE ${table} SET ${sets.join(', ')}, updated_at = now() WHERE id = $${keys.length + 1} RETURNING *`,
    values: [...keys.map((k) => columns[k]), id],
  };
}

export function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'Invalid id');
  return id;
}
