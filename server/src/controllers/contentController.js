import fs from 'node:fs';
import path from 'node:path';
import env from '../config/env.js';
import { query } from '../config/db.js';
import { bannerFields, testimonialFields } from '../models/fields.js';
import { del as blobDel, list as blobList, put as blobPut } from '@vercel/blob';
import { newFileName, UPLOAD_DIR, useBlob, verifyImageBytes } from '../middleware/upload.js';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '../services/settings.js';
import { ApiError, asyncHandler, mapRows, parsePagination } from '../utils/http.js';
import { cleanText, EMAIL_RE, isSafeUrl, parseId } from '../utils/validate.js';
import { crud } from './crudFactory.js';

export const testimonialAdmin = crud({ table: 'testimonials', fields: testimonialFields, orderBy: 'sort_order ASC, created_at DESC' });
export const bannerAdmin = crud({ table: 'banners', fields: bannerFields, orderBy: 'placement ASC, sort_order ASC, created_at DESC' });

// ---------- Settings ----------
const URL_KEYS = new Set(['logoUrl', 'ogImage', 'instagram', 'facebook', 'youtube', 'x', 'linkedin']);

/** Sanitises submitted settings against the shape of DEFAULT_SETTINGS. Unknown keys are dropped. */
function sanitizeSettings(input, shape, pathName = '') {
  const out = {};
  for (const [key, def] of Object.entries(shape)) {
    const val = input?.[key];
    const here = pathName ? `${pathName}.${key}` : key;
    if (val === undefined) continue;
    if (Array.isArray(def)) {
      if (!Array.isArray(val)) continue;
      out[key] = val.slice(0, 6).map((item) => ({ value: cleanText(item?.value, 20), label: cleanText(item?.label, 40) }));
    } else if (def && typeof def === 'object') {
      out[key] = sanitizeSettings(val, def, here);
    } else if (typeof def === 'boolean') {
      out[key] = Boolean(val);
    } else {
      const v = cleanText(val, 4000);
      if (URL_KEYS.has(key) && v && !isSafeUrl(v)) throw new ApiError(400, `${here} must be a valid URL`, { [here]: 'Invalid URL' });
      if (here === 'contact.email' && v && !EMAIL_RE.test(v)) throw new ApiError(400, 'Contact email is invalid', { [here]: 'Invalid email' });
      if (here === 'contact.whatsapp') {
        out[key] = v.replace(/\D/g, '').slice(0, 15);
        continue;
      }
      out[key] = v;
    }
  }
  return out;
}

export const getPublicSettings = asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ settings: await getSettings() });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const current = await getSettings();
  const clean = sanitizeSettings(req.body?.settings || req.body, DEFAULT_SETTINGS);
  const merged = {};
  for (const k of Object.keys(DEFAULT_SETTINGS)) merged[k] = { ...current[k], ...(clean[k] || {}) };
  res.json({ settings: await saveSettings(merged) });
});

// ---------- Homepage bundle ----------
export const homeData = asyncHandler(async (_req, res) => {
  const [destinations, packages, testimonials, banners] = await Promise.all([
    query('SELECT * FROM destinations WHERE is_published = true ORDER BY is_featured DESC, sort_order ASC, name ASC LIMIT 12'),
    query(`SELECT p.*, d.slug AS destination_slug FROM packages p LEFT JOIN destinations d ON d.id = p.destination_id
           WHERE p.is_published = true ORDER BY p.is_featured DESC, p.created_at DESC LIMIT 24`),
    query('SELECT * FROM testimonials WHERE is_published = true ORDER BY sort_order ASC, created_at DESC LIMIT 9'),
    query('SELECT * FROM banners WHERE is_active = true ORDER BY sort_order ASC, created_at DESC'),
  ]);
  res.json({
    destinations: mapRows(destinations.rows),
    packages: mapRows(packages.rows),
    testimonials: mapRows(testimonials.rows),
    banners: mapRows(banners.rows),
  });
});

export const publicTestimonials = asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT * FROM testimonials WHERE is_published = true ORDER BY sort_order ASC, created_at DESC');
  res.json({ items: mapRows(rows) });
});

// ---------- Newsletter ----------
export const subscribe = asyncHandler(async (req, res) => {
  const email = cleanText(req.body?.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new ApiError(400, 'Enter a valid email address', { email: 'Enter a valid email address' });
  await query('INSERT INTO subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING', [email]);
  res.status(201).json({ message: 'You are subscribed! Look out for travel deals in your inbox.' });
});

export const listSubscribers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, { limit: 50, max: 500 });
  const [items, total] = await Promise.all([
    query(`SELECT * FROM subscribers ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`),
    query('SELECT count(*)::int AS n FROM subscribers'),
  ]);
  res.json({ items: mapRows(items.rows), total: total.rows[0].n, page, pages: Math.max(1, Math.ceil(total.rows[0].n / limit)) });
});

export const exportSubscribers = asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT email, created_at FROM subscribers ORDER BY created_at DESC');
  const csv = ['email,subscribed_at', ...rows.map((r) => `"${r.email.replace(/"/g, '""')}",${new Date(r.created_at).toISOString()}`)].join('\n');
  res.set('Content-Type', 'text/csv').set('Content-Disposition', 'attachment; filename="tripnexa-subscribers.csv"').send(csv);
});

export const deleteSubscriber = asyncHandler(async (req, res) => {
  await query('DELETE FROM subscribers WHERE id = $1', [parseId(req.params.id)]);
  res.json({ ok: true });
});

// ---------- Uploads ----------
// Local/VPS: files are saved in server/uploads. Vercel: files are saved in Vercel Blob (BLOB_READ_WRITE_TOKEN).
export const uploadFiles = asyncHandler(async (req, res) => {
  const files = req.files || (req.file ? [req.file] : []);
  if (!files.length) throw new ApiError(400, 'Choose an image to upload');
  files.forEach((f) => verifyImageBytes(f.buffer));
  const urls = [];
  for (const f of files) {
    const name = newFileName(f.mimetype);
    if (useBlob) {
      const blob = await blobPut(`uploads/${name}`, f.buffer, { access: 'public', contentType: f.mimetype, addRandomSuffix: false });
      urls.push(blob.url);
    } else {
      fs.writeFileSync(path.join(UPLOAD_DIR, name), f.buffer);
      urls.push(`/uploads/${name}`);
    }
  }
  res.status(201).json({ urls });
});

export const listUploads = asyncHandler(async (_req, res) => {
  if (useBlob) {
    const items = [];
    let cursor;
    do {
      const page = await blobList({ prefix: 'uploads/', cursor, limit: 1000 });
      page.blobs.forEach((b) => items.push({ url: b.url, size: b.size, name: b.pathname.replace(/^uploads\//, '') }));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return res.json({ items: items.sort((x, y) => y.name.localeCompare(x.name)) });
  }
  const files = fs.existsSync(UPLOAD_DIR)
    ? fs
        .readdirSync(UPLOAD_DIR)
        .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
        .map((f) => ({ url: `/uploads/${f}`, size: fs.statSync(path.join(UPLOAD_DIR, f)).size, name: f }))
        .sort((x, y) => y.name.localeCompare(x.name))
    : [];
  res.json({ items: files });
});

export const deleteUpload = asyncHandler(async (req, res) => {
  const name = path.basename(String(req.params.name || ''));
  if (!/^[\w.-]+$/.test(name)) throw new ApiError(400, 'Invalid file');
  if (useBlob) {
    const { blobs } = await blobList({ prefix: `uploads/${name}`, limit: 1 });
    if (!blobs.length) throw new ApiError(404, 'File not found');
    await blobDel(blobs[0].url);
    return res.json({ ok: true });
  }
  const file = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(file)) throw new ApiError(404, 'File not found');
  fs.unlinkSync(file);
  res.json({ ok: true });
});

// ---------- SEO ----------
export const sitemap = asyncHandler(async (_req, res) => {
  const [dest, pkgs] = await Promise.all([
    query('SELECT slug, updated_at FROM destinations WHERE is_published = true'),
    query('SELECT slug, updated_at FROM packages WHERE is_published = true'),
  ]);
  const base = env.siteUrl;
  const staticPages = ['', '/destinations', '/domestic-trips', '/international-trips', '/plan-your-trip', '/about', '/contact', '/privacy-policy', '/terms', '/cancellation-policy'];
  const urls = [
    ...staticPages.map((p) => `<url><loc>${base}${p}</loc><changefreq>weekly</changefreq><priority>${p ? '0.7' : '1.0'}</priority></url>`),
    ...dest.rows.map((r) => `<url><loc>${base}/destinations/${r.slug}</loc><lastmod>${new Date(r.updated_at).toISOString().slice(0, 10)}</lastmod><priority>0.8</priority></url>`),
    ...pkgs.rows.map((r) => `<url><loc>${base}/packages/${r.slug}</loc><lastmod>${new Date(r.updated_at).toISOString().slice(0, 10)}</lastmod><priority>0.8</priority></url>`),
  ];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`);
});

export const robots = (_req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${env.siteUrl}/sitemap.xml\n`);
};
