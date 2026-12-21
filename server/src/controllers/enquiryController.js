import env from '../config/env.js';
import { query } from '../config/db.js';
import { bookingEnquiryFields, contactFields, customTripFields, ENQUIRY_STATUSES } from '../models/fields.js';
import { layout, sendMail } from '../services/mailer.js';
import { getSettings } from '../services/settings.js';
import { ApiError, asyncHandler, mapRow, mapRows, parsePagination } from '../utils/http.js';
import { buildInsert, cleanText, parseId, validate } from '../utils/validate.js';

const TYPE_LABEL = { booking: 'Package booking enquiry', custom: 'Custom trip request', contact: 'Contact form message' };

export function whatsappLink(number, text) {
  const digits = String(number || '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : null;
}

async function notify(enquiry) {
  const settings = await getSettings();
  const to = env.adminNotifyEmail || settings.contact.email;
  const rows = [
    ['Reference', `#${enquiry.id}`],
    ['Type', TYPE_LABEL[enquiry.type]],
    ['Name', enquiry.full_name],
    ['Email', enquiry.email],
    ['Mobile', enquiry.phone],
    ['Package', enquiry.package_title],
    ['Destination', enquiry.destination],
    ['Departure city', enquiry.departure_city],
    ['Travel date', enquiry.travel_date],
    ['Return date', enquiry.return_date],
    ['Travellers', enquiry.type !== 'contact' ? `${enquiry.adults} adult(s), ${enquiry.children} child(ren)` : ''],
    ['Budget per person', enquiry.budget],
    ['Travel type', enquiry.travel_type],
    ['Subject', enquiry.subject],
    ['Message', enquiry.message],
  ];
  const adminLink = `${env.siteUrl}/admin/enquiries/${enquiry.id}`;
  await Promise.all([
    sendMail({
      to,
      replyTo: enquiry.email,
      subject: `New ${TYPE_LABEL[enquiry.type].toLowerCase()} #${enquiry.id} from ${enquiry.full_name}`,
      text: rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n'),
      html: layout(`New ${TYPE_LABEL[enquiry.type].toLowerCase()}`, rows, `<p style="margin-top:16px"><a href="${adminLink}" style="color:#0284c7">Open in admin dashboard</a></p>`),
    }),
    sendMail({
      to: enquiry.email,
      subject: `We received your enquiry (#${enquiry.id}) | ${settings.brand.name}`,
      text: `Hi ${enquiry.full_name}, thanks for contacting ${settings.brand.name}. A travel consultant will get back to you shortly. Reference: #${enquiry.id}.`,
      html: layout(`Thanks, ${enquiry.full_name}! We have your enquiry.`, rows.filter(([k]) => k !== 'Email'),
        `<p style="color:#475569">A travel consultant will reach out within one working day. Prefer chatting? Message us on WhatsApp at ${settings.contact.phone}.</p>`),
    }),
  ]);
}

async function saveEnquiry(type, columns, res) {
  const { text, values } = buildInsert('enquiries', { type, ...columns });
  const { rows } = await query(text, values);
  const enquiry = rows[0];
  notify(enquiry).catch((err) => console.error('Notification failed', err.message));
  const settings = await getSettings();
  const waText =
    type === 'booking'
      ? `Hi ${settings.brand.name}, I just sent booking enquiry #${enquiry.id} for "${enquiry.package_title}" on ${enquiry.travel_date || ''} for ${enquiry.adults} adult(s). My name is ${enquiry.full_name}.`
      : type === 'custom'
        ? `Hi ${settings.brand.name}, I just submitted custom trip request #${enquiry.id} for ${enquiry.destination}. My name is ${enquiry.full_name}.`
        : `Hi ${settings.brand.name}, I just sent you a message (#${enquiry.id}) about "${enquiry.subject}". My name is ${enquiry.full_name}.`;
  res.status(201).json({
    message: 'Thank you! Your enquiry has been received. Our travel expert will contact you shortly.',
    enquiry: { id: enquiry.id, type: enquiry.type },
    whatsappUrl: whatsappLink(settings.contact.whatsapp, waText),
  });
}

function checkDates(values) {
  const today = new Date().toISOString().slice(0, 10);
  if (values.travelDate && values.travelDate < today) throw new ApiError(400, 'Travel date cannot be in the past', { travelDate: 'Choose a future date' });
  if (values.returnDate && values.returnDate < values.travelDate) {
    throw new ApiError(400, 'Return date must be after the travel date', { returnDate: 'Must be after the travel date' });
  }
}

export const createBookingEnquiry = asyncHandler(async (req, res) => {
  const { values, columns } = validate(req.body, bookingEnquiryFields);
  checkDates(values);
  const { rows } = await query('SELECT id, title, destination_name FROM packages WHERE id = $1 AND is_published = true', [values.packageId]);
  if (!rows[0]) throw new ApiError(400, 'This package is no longer available', { packageId: 'Package not found' });
  columns.package_title = rows[0].title;
  columns.destination = rows[0].destination_name;
  columns.children = columns.children ?? 0;
  await saveEnquiry('booking', columns, res);
});

export const createCustomTrip = asyncHandler(async (req, res) => {
  const { values, columns } = validate(req.body, customTripFields);
  checkDates(values);
  columns.children = columns.children ?? 0;
  await saveEnquiry('custom', columns, res);
});

export const createContact = asyncHandler(async (req, res) => {
  const { columns } = validate(req.body, contactFields);
  await saveEnquiry('contact', columns, res);
});

// ---------- Admin ----------

export const listEnquiries = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, { limit: 20, max: 100 });
  const where = [];
  const params = [];
  if (ENQUIRY_STATUSES.includes(req.query.status)) {
    params.push(req.query.status);
    where.push(`status = $${params.length}`);
  }
  if (['booking', 'custom', 'contact'].includes(req.query.type)) {
    params.push(req.query.type);
    where.push(`type = $${params.length}`);
  }
  if (req.query.q) {
    params.push(`%${cleanText(req.query.q, 80)}%`);
    const p = `$${params.length}`;
    where.push(`(full_name ILIKE ${p} OR email ILIKE ${p} OR phone ILIKE ${p} OR package_title ILIKE ${p} OR destination ILIKE ${p})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [items, total] = await Promise.all([
    query(`SELECT * FROM enquiries ${clause} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`, params),
    query(`SELECT count(*)::int AS n FROM enquiries ${clause}`, params),
  ]);
  res.json({ items: mapRows(items.rows), total: total.rows[0].n, page, pages: Math.max(1, Math.ceil(total.rows[0].n / limit)) });
});

export const getEnquiry = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const { rows } = await query('SELECT * FROM enquiries WHERE id = $1', [id]);
  if (!rows[0]) throw new ApiError(404, 'Enquiry not found');
  const payments = await query('SELECT * FROM payments WHERE enquiry_id = $1 ORDER BY created_at DESC', [id]);
  res.json({ item: mapRow(rows[0]), payments: mapRows(payments.rows) });
});

export const updateEnquiry = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const status = req.body?.status;
  const note = cleanText(req.body?.note, 2000);
  if (status !== undefined && !ENQUIRY_STATUSES.includes(status)) throw new ApiError(400, 'Invalid status');
  if (status === undefined && !note) throw new ApiError(400, 'Nothing to update');
  const entry = note ? JSON.stringify([{ text: note, by: req.admin.name, at: new Date().toISOString() }]) : '[]';
  const { rows } = await query(
    `UPDATE enquiries SET status = COALESCE($1, status), notes = notes || $2::jsonb, updated_at = now() WHERE id = $3 RETURNING *`,
    [status ?? null, entry, id],
  );
  if (!rows[0]) throw new ApiError(404, 'Enquiry not found');
  res.json({ item: mapRow(rows[0]) });
});

export const deleteEnquiry = asyncHandler(async (req, res) => {
  const { rowCount } = await query('DELETE FROM enquiries WHERE id = $1', [parseId(req.params.id)]);
  if (!rowCount) throw new ApiError(404, 'Enquiry not found');
  res.json({ ok: true });
});

export const dashboardStats = asyncHandler(async (_req, res) => {
  const [counts, popular, recent, payments, monthly, content] = await Promise.all([
    query(`SELECT count(*)::int AS total,
             count(*) FILTER (WHERE status = 'new')::int AS new,
             count(*) FILTER (WHERE status = 'confirmed')::int AS confirmed,
             count(*) FILTER (WHERE status = 'follow_up')::int AS follow_up,
             count(*) FILTER (WHERE status = 'contacted')::int AS contacted,
             count(*) FILTER (WHERE status = 'cancelled')::int AS cancelled
           FROM enquiries`),
    query(`SELECT COALESCE(NULLIF(destination, ''), 'Not specified') AS destination, count(*)::int AS count
           FROM enquiries WHERE type <> 'contact' GROUP BY 1 ORDER BY 2 DESC LIMIT 6`),
    query('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 8'),
    query(`SELECT count(*) FILTER (WHERE status = 'paid')::int AS paid_count, COALESCE(sum(amount) FILTER (WHERE status = 'paid'), 0)::bigint AS paid_amount FROM payments`),
    query(`SELECT to_char(date_trunc('month', created_at), 'Mon') AS month, count(*)::int AS count
           FROM enquiries WHERE created_at > date_trunc('month', now()) - interval '5 months'
           GROUP BY date_trunc('month', created_at) ORDER BY date_trunc('month', created_at)`),
    query(`SELECT (SELECT count(*) FROM packages)::int AS packages, (SELECT count(*) FROM destinations)::int AS destinations,
             (SELECT count(*) FROM subscribers)::int AS subscribers, (SELECT count(*) FROM testimonials)::int AS testimonials`),
  ]);
  res.json({
    counts: counts.rows[0],
    popular: popular.rows,
    recent: mapRows(recent.rows),
    payments: { count: payments.rows[0].paid_count, amount: Number(payments.rows[0].paid_amount) / 100 },
    monthly: monthly.rows,
    content: content.rows[0],
  });
});
