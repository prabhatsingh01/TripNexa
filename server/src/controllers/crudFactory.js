import { query } from '../config/db.js';
import { ApiError, asyncHandler, mapRow, mapRows, slugify } from '../utils/http.js';
import { buildInsert, buildUpdate, parseId, validate } from '../utils/validate.js';

/**
 * Admin CRUD handlers for a table.
 * `table` and `orderBy` are fixed strings from code. `prepare` can adjust validated columns (e.g. slugs).
 */
export function crud({ table, fields, orderBy = 'created_at DESC', slugFrom, prepare }) {
  const withSlug = (columns, existingSlug) => {
    if (!slugFrom) return columns;
    if ('slug' in columns || !existingSlug) {
      const s = slugify(columns.slug || columns[slugFrom] || existingSlug || '');
      if (!s) throw new ApiError(400, 'Could not build a URL slug. Add a title or slug.', { slug: 'Slug is required' });
      columns.slug = s;
    }
    return columns;
  };

  return {
    list: asyncHandler(async (_req, res) => {
      const { rows } = await query(`SELECT * FROM ${table} ORDER BY ${orderBy}`);
      res.json({ items: mapRows(rows) });
    }),

    get: asyncHandler(async (req, res) => {
      const { rows } = await query(`SELECT * FROM ${table} WHERE id = $1`, [parseId(req.params.id)]);
      if (!rows[0]) throw new ApiError(404, 'Not found');
      res.json({ item: mapRow(rows[0]) });
    }),

    create: asyncHandler(async (req, res) => {
      let { columns } = validate(req.body, fields);
      columns = withSlug(columns);
      if (prepare) columns = await prepare(columns);
      const { text, values } = buildInsert(table, columns);
      const { rows } = await query(text, values);
      res.status(201).json({ item: mapRow(rows[0]) });
    }),

    update: asyncHandler(async (req, res) => {
      const id = parseId(req.params.id);
      const existing = await query(`SELECT * FROM ${table} WHERE id = $1`, [id]);
      if (!existing.rows[0]) throw new ApiError(404, 'Not found');
      let { columns } = validate(req.body, fields, { partial: true });
      columns = withSlug(columns, existing.rows[0].slug);
      if (prepare) columns = await prepare(columns, existing.rows[0]);
      const { text, values } = buildUpdate(table, columns, id);
      const { rows } = await query(text, values);
      res.json({ item: mapRow(rows[0]) });
    }),

    remove: asyncHandler(async (req, res) => {
      const { rowCount } = await query(`DELETE FROM ${table} WHERE id = $1`, [parseId(req.params.id)]);
      if (!rowCount) throw new ApiError(404, 'Not found');
      res.json({ ok: true });
    }),
  };
}
