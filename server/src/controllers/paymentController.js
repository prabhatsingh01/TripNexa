import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import env from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import { layout, sendMail } from '../services/mailer.js';
import { getSettings } from '../services/settings.js';
import { ApiError, asyncHandler, mapRows, parsePagination } from '../utils/http.js';
import { cleanText, validate } from '../utils/validate.js';

const configured = Boolean(env.razorpay.keyId && env.razorpay.keySecret);
const razorpay = configured ? new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret }) : null;
if (!configured) console.warn('Razorpay keys not set: online payments are disabled (enquiries still work).');

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** Public: tells the frontend whether payments are on. Only the publishable key id is shared, never the secret. */
export const paymentConfig = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  const enabled = configured && settings.payments.enabled !== false;
  res.json({
    enabled,
    keyId: enabled ? env.razorpay.keyId : null,
    testMode: enabled ? env.razorpay.keyId.startsWith('rzp_test_') : false,
    advancePercent: env.razorpay.advancePercent,
    note: settings.payments.note,
  });
});

const orderFields = {
  packageId: { type: 'int', required: true, min: 1, label: 'Package' },
  fullName: { type: 'string', required: true, min: 2, max: 100, label: 'Full name' },
  email: { type: 'email', required: true, label: 'Email' },
  phone: { type: 'phone', required: true, label: 'Mobile number' },
  travelDate: { type: 'date', required: true, label: 'Travel date' },
  adults: { type: 'int', required: true, min: 1, max: 20, label: 'Adults' },
  children: { type: 'int', min: 0, max: 20 },
};

/**
 * Creates a booking enquiry plus a Razorpay order for the booking advance.
 * The amount is always calculated here from the database price, never taken from the browser.
 */
export const createOrder = asyncHandler(async (req, res) => {
  if (!razorpay) throw new ApiError(503, 'Online payment is not available right now. Please send a booking enquiry instead.');
  const settings = await getSettings();
  if (settings.payments.enabled === false) throw new ApiError(503, 'Online payment is switched off. Please send a booking enquiry.');
  const { values } = validate(req.body, orderFields);
  if (values.travelDate < new Date().toISOString().slice(0, 10)) throw new ApiError(400, 'Travel date cannot be in the past', { travelDate: 'Choose a future date' });

  const { rows } = await query('SELECT id, title, price, destination_name FROM packages WHERE id = $1 AND is_published = true', [values.packageId]);
  const pkg = rows[0];
  if (!pkg) throw new ApiError(400, 'This package is no longer available');

  const children = values.children || 0;
  // Children are priced on request; the advance is based on adult fares.
  const totalPaise = Math.round(pkg.price * 100) * values.adults;
  const advancePaise = Math.max(100, Math.ceil((totalPaise * env.razorpay.advancePercent) / 100));

  const enquiry = await query(
    `INSERT INTO enquiries (type, full_name, email, phone, package_id, package_title, destination, travel_date, adults, children, message)
     VALUES ('booking', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
    [values.fullName, values.email, values.phone, pkg.id, pkg.title, pkg.destination_name, values.travelDate, values.adults, children,
      'Started online booking advance payment.'],
  );
  const enquiryId = enquiry.rows[0].id;

  const order = await razorpay.orders.create({
    amount: advancePaise,
    currency: 'INR',
    receipt: `tnx_${enquiryId}_${Date.now()}`.slice(0, 40),
    notes: { enquiry_id: String(enquiryId), package: pkg.title.slice(0, 200) },
  });

  await query(
    `INSERT INTO payments (enquiry_id, package_id, package_title, customer_name, email, phone, travellers, travel_date, package_total, amount, razorpay_order_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [enquiryId, pkg.id, pkg.title, values.fullName, values.email, values.phone, values.adults + children, values.travelDate, totalPaise, advancePaise, order.id],
  );

  res.status(201).json({
    keyId: env.razorpay.keyId,
    orderId: order.id,
    amount: advancePaise,
    currency: 'INR',
    packageTotal: totalPaise,
    enquiryId,
    name: settings.brand.name,
    description: `Booking advance: ${pkg.title}`,
    prefill: { name: values.fullName, email: values.email, contact: values.phone },
  });
});

async function markPaid(orderId, paymentId, signature) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE payments SET status = 'paid', razorpay_payment_id = $2, razorpay_signature = COALESCE($3, razorpay_signature), updated_at = now()
       WHERE razorpay_order_id = $1 AND status <> 'paid' RETURNING *`,
      [orderId, paymentId, signature],
    );
    const payment = rows[0];
    if (payment?.enquiry_id) {
      const note = JSON.stringify([{ text: `Online advance of INR ${(payment.amount / 100).toFixed(2)} received (payment ${paymentId}).`, by: 'System', at: new Date().toISOString() }]);
      await client.query(`UPDATE enquiries SET notes = notes || $1::jsonb, updated_at = now() WHERE id = $2`, [note, payment.enquiry_id]);
    }
    return payment;
  });
}

async function sendPaymentEmails(payment) {
  const settings = await getSettings();
  const rows = [
    ['Booking reference', `#${payment.enquiry_id}`],
    ['Package', payment.package_title],
    ['Travel date', payment.travel_date],
    ['Travellers', payment.travellers],
    ['Advance paid', `INR ${(payment.amount / 100).toLocaleString('en-IN')}`],
    ['Payment ID', payment.razorpay_payment_id],
  ];
  await Promise.all([
    sendMail({
      to: payment.email,
      subject: `Payment received for ${payment.package_title} | ${settings.brand.name}`,
      html: layout(`Thanks ${payment.customer_name}, your booking advance is received`, rows,
        '<p style="color:#475569">Your travel consultant will confirm availability and share the final itinerary and balance payment details.</p>'),
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    }),
    sendMail({
      to: env.adminNotifyEmail || settings.contact.email,
      subject: `Advance payment received: #${payment.enquiry_id} ${payment.customer_name}`,
      html: layout('Booking advance received', [['Customer', payment.customer_name], ['Email', payment.email], ['Mobile', payment.phone], ...rows]),
    }),
  ]);
}

/** Verifies the checkout signature: HMAC-SHA256(order_id|payment_id, key_secret). */
export const verifyPayment = asyncHandler(async (req, res) => {
  if (!razorpay) throw new ApiError(503, 'Payments are not configured');
  const orderId = cleanText(req.body?.razorpay_order_id, 64);
  const paymentId = cleanText(req.body?.razorpay_payment_id, 64);
  const signature = cleanText(req.body?.razorpay_signature, 128);
  if (!orderId || !paymentId || !signature) throw new ApiError(400, 'Missing payment details');
  const expected = crypto.createHmac('sha256', env.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  if (!safeEqual(expected, signature)) {
    await query(`UPDATE payments SET status = 'failed', failure_reason = 'Signature mismatch', updated_at = now() WHERE razorpay_order_id = $1 AND status = 'created'`, [orderId]);
    throw new ApiError(400, 'Payment could not be verified. If money was deducted, please contact us with your payment ID.');
  }
  const payment = await markPaid(orderId, paymentId, signature);
  if (payment) sendPaymentEmails(payment).catch((e) => console.error(e.message));
  const { rows } = await query('SELECT enquiry_id, amount, package_title FROM payments WHERE razorpay_order_id = $1', [orderId]);
  if (!rows[0]) throw new ApiError(404, 'Order not found');
  res.json({ message: 'Payment successful', reference: rows[0].enquiry_id, amount: rows[0].amount, packageTitle: rows[0].package_title });
});

export const markFailed = asyncHandler(async (req, res) => {
  const orderId = cleanText(req.body?.razorpay_order_id, 64);
  const reason = cleanText(req.body?.reason, 300) || 'Payment failed or cancelled';
  if (orderId) {
    await query(`UPDATE payments SET status = 'failed', failure_reason = $2, updated_at = now() WHERE razorpay_order_id = $1 AND status = 'created'`, [orderId, reason]);
  }
  res.json({ ok: true });
});

/** Razorpay webhook (configure in the Razorpay dashboard). Needs the raw request body to check the signature. */
export const webhook = asyncHandler(async (req, res) => {
  if (!env.razorpay.webhookSecret) return res.status(503).json({ message: 'Webhook secret not configured' });
  const signature = req.headers['x-razorpay-signature'];
  const expected = crypto.createHmac('sha256', env.razorpay.webhookSecret).update(req.body).digest('hex');
  if (!signature || !safeEqual(expected, signature)) return res.status(400).json({ message: 'Invalid signature' });
  const event = JSON.parse(req.body.toString('utf8'));
  const entity = event?.payload?.payment?.entity;
  if (entity?.order_id) {
    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      const payment = await markPaid(entity.order_id, entity.id, null);
      if (payment) sendPaymentEmails(payment).catch((e) => console.error(e.message));
    } else if (event.event === 'payment.failed') {
      await query(`UPDATE payments SET status = 'failed', failure_reason = $2, updated_at = now() WHERE razorpay_order_id = $1 AND status = 'created'`, [
        entity.order_id,
        String(entity.error_description || 'Payment failed').slice(0, 300),
      ]);
    }
  }
  res.json({ ok: true });
});

// ---------- Admin ----------
export const listPayments = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const params = [];
  const where = [];
  if (['created', 'paid', 'failed', 'refunded'].includes(req.query.status)) {
    params.push(req.query.status);
    where.push(`status = $${params.length}`);
  }
  if (req.query.q) {
    params.push(`%${cleanText(req.query.q, 80)}%`);
    const p = `$${params.length}`;
    where.push(`(customer_name ILIKE ${p} OR email ILIKE ${p} OR phone ILIKE ${p} OR razorpay_payment_id ILIKE ${p} OR package_title ILIKE ${p})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [items, total, summary] = await Promise.all([
    query(`SELECT * FROM payments ${clause} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`, params),
    query(`SELECT count(*)::int AS n FROM payments ${clause}`, params),
    query(`SELECT status, count(*)::int AS count, COALESCE(sum(amount), 0)::bigint AS amount FROM payments GROUP BY status`),
  ]);
  res.json({
    items: mapRows(items.rows),
    total: total.rows[0].n,
    page,
    pages: Math.max(1, Math.ceil(total.rows[0].n / limit)),
    summary: summary.rows,
    configured,
    testMode: configured ? env.razorpay.keyId.startsWith('rzp_test_') : false,
  });
});

export const updatePaymentStatus = asyncHandler(async (req, res) => {
  const status = req.body?.status;
  if (status !== 'refunded') throw new ApiError(400, 'Only marking a payment as refunded is supported here. Issue the refund itself from the Razorpay dashboard.');
  const { rows } = await query(`UPDATE payments SET status = 'refunded', updated_at = now() WHERE id = $1 AND status = 'paid' RETURNING *`, [Number(req.params.id)]);
  if (!rows[0]) throw new ApiError(400, 'Only paid payments can be marked as refunded');
  res.json({ item: mapRows(rows)[0] });
});
