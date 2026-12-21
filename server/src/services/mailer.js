import nodemailer from 'nodemailer';
import env from '../config/env.js';

let transporter = null;
if (env.smtp.host && env.smtp.user && env.smtp.pass) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });
} else {
  console.warn('SMTP is not configured: emails will be logged to the console instead of sent.');
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function layout(title, rows, footer = '') {
  const body = rows
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `<tr><td style="padding:6px 12px;color:#64748b;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:6px 12px;color:#1e293b">${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
    .join('');
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
  <div style="background:#102A43;color:#fff;padding:18px 20px;font-size:20px;font-weight:bold">Trip<span style="color:#FF8A3D">nexa</span></div>
  <div style="padding:20px"><h2 style="margin:0 0 12px;color:#102A43;font-size:18px">${esc(title)}</h2>
  <table style="border-collapse:collapse;width:100%;font-size:14px">${body}</table>${footer}</div></div>`;
}

/** Sends an email. Never throws: a mail failure must not fail the customer's submission. */
export async function sendMail({ to, subject, html, text, replyTo }) {
  if (!to) return { skipped: true };
  if (!transporter) {
    console.log(`[mail:dev] To: ${to} | Subject: ${subject}${text ? `\n${text}` : ''}`);
    return { logged: true };
  }
  try {
    await transporter.sendMail({ from: env.smtp.from, to, subject, html, text, replyTo });
    return { sent: true };
  } catch (err) {
    console.error('Email failed:', err.message);
    return { error: err.message };
  }
}

export { esc };
