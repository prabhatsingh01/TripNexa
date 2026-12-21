import { query } from '../config/db.js';
import { destinationFields, packageFields } from '../models/fields.js';
import { ApiError, asyncHandler, mapRow, mapRows } from '../utils/http.js';
import { cleanText, parseId } from '../utils/validate.js';
import { crud } from './crudFactory.js';

const SORTS = {
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  duration_asc: 'p.duration_days ASC',
  duration_desc: 'p.duration_days DESC',
  newest: 'p.created_at DESC',
  popular: 'p.is_featured DESC, p.created_at DESC',
};
const DEST_SORTS = {
  price_asc: 'starting_price ASC',
  price_desc: 'starting_price DESC',
  name: 'name ASC',
  popular: 'is_featured DESC, sort_order ASC, name ASC',
};

const num = (v) => (v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/** Builds a WHERE clause from whitelisted filters, using numbered parameters only. */
function packageFilters(q, { admin = false } = {}) {
  const where = [];
  const params = [];
  const add = (sql, ...values) => {
    let out = sql;
    for (const v of values) {
      params.push(v);
      out = out.replace('?', `$${params.length}`);
    }
    where.push(out);
  };
  if (!admin) where.push('p.is_published = true');
  if (q.region === 'domestic' || q.region === 'international') add('p.region = ?', q.region);
  if (q.category) add('? = ANY(p.categories)', cleanText(q.category, 40));
  if (q.destination) {
    const d = cleanText(q.destination, 80);
    add('(d.slug = ? OR p.destination_name ILIKE ?)', d, `%${d}%`);
  }
  if (q.q) {
    const t = `%${cleanText(q.q, 80)}%`;
    add('(p.title ILIKE ? OR p.destination_name ILIKE ? OR d.name ILIKE ? OR d.country ILIKE ?)', t, t, t, t);
  }
  const minPrice = num(q.minPrice);
  const maxPrice = num(q.maxPrice);
  const minDays = num(q.minDays);
  const maxDays = num(q.maxDays);
  if (minPrice !== null) add('p.price >= ?', minPrice);
  if (maxPrice !== null) add('p.price <= ?', maxPrice);
  if (minDays !== null) add('p.duration_days >= ?', minDays);
  if (maxDays !== null) add('p.duration_days <= ?', maxDays);
  if (q.featured === 'true') where.push('p.is_featured = true');
  return { where: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

const PACKAGE_SELECT = `SELECT p.*, d.slug AS destination_slug, d.name AS destination_label, d.country AS destination_country
  FROM packages p LEFT JOIN destinations d ON d.id = p.destination_id`;

export const listPackages = asyncHandler(async (req, res) => {
  const { where, params } = packageFilters(req.query);
  const order = SORTS[req.query.sort] || SORTS.popular;
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 60));
  const { rows } = await query(`${PACKAGE_SELECT} ${where} ORDER BY ${order} LIMIT ${limit}`, params);
  res.json({ items: mapRows(rows) });
});

export const getPackage = asyncHandler(async (req, res) => {
  const slug = cleanText(req.params.slug, 100);
  const { rows } = await query(`${PACKAGE_SELECT} WHERE p.slug = $1 AND p.is_published = true`, [slug]);
  if (!rows[0]) throw new ApiError(404, 'Package not found');
  const pkg = mapRow(rows[0]);
  const [reviews, related] = await Promise.all([
    query(
      `SELECT * FROM testimonials WHERE is_published = true AND (package_id = $1 OR destination ILIKE $2)
       ORDER BY (package_id = $1) DESC NULLS LAST, sort_order ASC LIMIT 6`,
      [pkg.id, `%${pkg.destinationLabel || pkg.destinationName}%`],
    ),
    query(
      `${PACKAGE_SELECT} WHERE p.is_published = true AND p.id <> $1 AND (p.destination_id = $2 OR p.region = $3)
       ORDER BY (p.destination_id = $2) DESC NULLS LAST, p.is_featured DESC LIMIT 3`,
      [pkg.id, pkg.destinationId, pkg.region],
    ),
  ]);
  res.json({ item: pkg, reviews: mapRows(reviews.rows), related: mapRows(related.rows) });
});

export const listDestinations = asyncHandler(async (req, res) => {
  const q = req.query;
  const where = ['is_published = true'];
  const params = [];
  const add = (sql, ...values) => {
    let out = sql;
    for (const v of values) {
      params.push(v);
      out = out.replace('?', `$${params.length}`);
    }
    where.push(out);
  };
  if (q.region === 'domestic' || q.region === 'international') add('region = ?', q.region);
  if (q.country) add('country ILIKE ?', cleanText(q.country, 80));
  if (q.category) add('? = ANY(categories)', cleanText(q.category, 40));
  if (q.q) {
    const t = `%${cleanText(q.q, 80)}%`;
    add('(name ILIKE ? OR country ILIKE ? OR short_description ILIKE ?)', t, t, t);
  }
  const minPrice = num(q.minPrice);
  const maxPrice = num(q.maxPrice);
  if (minPrice !== null) add('starting_price >= ?', minPrice);
  if (maxPrice !== null) add('starting_price <= ?', maxPrice);
  if (q.featured === 'true') where.push('is_featured = true');
  const order = DEST_SORTS[q.sort] || DEST_SORTS.popular;
  const { rows } = await query(
    `SELECT *, (SELECT count(*) FROM packages p WHERE p.destination_id = destinations.id AND p.is_published) AS package_count
     FROM destinations WHERE ${where.join(' AND ')} ORDER BY ${order}`,
    params,
  );
  const countries = await query('SELECT DISTINCT country FROM destinations WHERE is_published = true ORDER BY country');
  res.json({ items: mapRows(rows), countries: countries.rows.map((r) => r.country) });
});

export const getDestination = asyncHandler(async (req, res) => {
  const slug = cleanText(req.params.slug, 100);
  const { rows } = await query('SELECT * FROM destinations WHERE slug = $1 AND is_published = true', [slug]);
  if (!rows[0]) throw new ApiError(404, 'Destination not found');
  const packages = await query(`${PACKAGE_SELECT} WHERE p.destination_id = $1 AND p.is_published = true ORDER BY p.price ASC`, [rows[0].id]);
  res.json({ item: mapRow(rows[0]), packages: mapRows(packages.rows) });
});

// ---------- Admin ----------

/** Fills destination_name from the linked destination when the admin leaves it blank. */
async function preparePackage(columns, existing) {
  if (columns.destination_id && !columns.destination_name) {
    const { rows } = await query('SELECT name, country FROM destinations WHERE id = $1', [columns.destination_id]);
    if (!rows[0]) throw new ApiError(400, 'Selected destination does not exist', { destinationId: 'Choose a destination' });
    columns.destination_name = `${rows[0].name}, ${rows[0].country}`;
  }
  const hasDestination = columns.destination_id || columns.destination_name || existing?.destination_id || existing?.destination_name;
  if (!hasDestination) throw new ApiError(400, 'Choose a destination', { destinationId: 'Choose a destination' });
  return columns;
}

export const destinationAdmin = crud({ table: 'destinations', fields: destinationFields, orderBy: 'sort_order ASC, name ASC', slugFrom: 'name' });
export const packageAdmin = crud({ table: 'packages', fields: packageFields, slugFrom: 'title', prepare: preparePackage });

export const adminListPackages = asyncHandler(async (req, res) => {
  const { where, params } = packageFilters(req.query, { admin: true });
  const { rows } = await query(`${PACKAGE_SELECT} ${where} ORDER BY p.created_at DESC`, params);
  res.json({ items: mapRows(rows) });
});

export const togglePackage = asyncHandler(async (req, res) => {
  const field = req.body?.field === 'isFeatured' ? 'is_featured' : 'is_published';
  const { rows } = await query(`UPDATE packages SET ${field} = NOT ${field}, updated_at = now() WHERE id = $1 RETURNING *`, [
    parseId(req.params.id),
  ]);
  if (!rows[0]) throw new ApiError(404, 'Not found');
  res.json({ item: mapRow(rows[0]) });
});

export const duplicatePackage = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `INSERT INTO packages (slug, title, destination_id, destination_name, region, categories, duration_days, duration_nights, price,
       original_price, image, gallery, overview, highlights, itinerary, hotels, meals, transport, activities, inclusions, exclusions,
       important_info, visa_info, faqs, is_featured, is_published)
     SELECT slug || '-copy-' || floor(random() * 100000)::int, title || ' (copy)', destination_id, destination_name, region, categories,
       duration_days, duration_nights, price, original_price, image, gallery, overview, highlights, itinerary, hotels, meals, transport,
       activities, inclusions, exclusions, important_info, visa_info, faqs, false, false
     FROM packages WHERE id = $1 RETURNING *`,
    [parseId(req.params.id)],
  );
  if (!rows[0]) throw new ApiError(404, 'Not found');
  res.status(201).json({ item: mapRow(rows[0]) });
});
