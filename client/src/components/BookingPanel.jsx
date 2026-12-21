import { useEffect, useState } from 'react';
import { CircleCheck, CreditCard, Lock, MessageCircle, Send, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { isEmail, isPhone, useForm } from '../hooks/useForm';
import { useSettings } from '../context/SettingsContext';
import { formatINR, todayISO } from '../utils/format';
import { Field, Spinner } from './ui';

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const prefill = () => {
  try {
    return JSON.parse(sessionStorage.getItem('tnx_search') || '{}');
  } catch {
    return {};
  }
};

function validate(v) {
  return {
    fullName: v.fullName.trim().length < 2 && 'Please enter your full name',
    email: !isEmail(v.email) && 'Enter a valid email address',
    phone: !isPhone(v.phone) && 'Enter a valid 10-digit mobile number',
    travelDate: (!v.travelDate && 'Choose your travel date') || (v.travelDate < todayISO() && 'Choose a future date'),
    adults: !(Number(v.adults) >= 1) && 'At least 1 adult',
  };
}

function Success({ result, onReset }) {
  return (
    <div className="py-4 text-center" role="status">
      <CircleCheck className="mx-auto h-14 w-14 text-emerald-500" />
      <h3 className="mt-3 text-xl font-extrabold">{result.title}</h3>
      <p className="mt-2 text-slate-600">{result.text}</p>
      {result.reference && <p className="mt-2 text-sm text-slate-500">Reference: <strong className="text-navy">#{result.reference}</strong></p>}
      <div className="mt-5 grid gap-2">
        {result.whatsappUrl && (
          <a href={result.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white hover:bg-[#1fb857]">
            <MessageCircle className="h-4 w-4" /> Continue on WhatsApp
          </a>
        )}
        <button type="button" className="btn-outline w-full" onClick={onReset}>Send another enquiry</button>
      </div>
    </div>
  );
}

/** Booking enquiry form with optional online booking advance via Razorpay (test or live, set on the server). */
export default function BookingPanel({ pkg, compact = false }) {
  const { settings } = useSettings();
  const [mode, setMode] = useState('enquiry');
  const [payCfg, setPayCfg] = useState(null);
  const [result, setResult] = useState(null);
  const saved = prefill();
  const form = useForm(
    { fullName: '', email: '', phone: '', travelDate: saved.date || '', adults: String(Math.min(Number(saved.travellers) || 2, 20)), children: '0', departureCity: '', message: '' },
    validate,
  );
  const { values, bind, errors } = form;

  useEffect(() => {
    api.get('/payments/config').then(setPayCfg).catch(() => setPayCfg({ enabled: false }));
  }, []);

  const adults = Math.max(1, Number(values.adults) || 1);
  const total = pkg.price * adults;
  const advance = payCfg ? Math.ceil((total * payCfg.advancePercent) / 100) : 0;

  const sendEnquiry = () =>
    form.run(async (v) => {
      const d = await api.post('/enquiries/booking', { ...v, packageId: pkg.id, adults: Number(v.adults), children: Number(v.children) || 0 });
      setResult({ title: 'Enquiry sent!', text: d.message, reference: d.enquiry.id, whatsappUrl: d.whatsappUrl });
    });

  const pay = () =>
    form.run(async (v) => {
      const ok = await loadRazorpay();
      if (!ok) throw new Error('Could not load the payment window. Check your connection or send an enquiry instead.');
      const order = await api.post('/payments/order', { packageId: pkg.id, fullName: v.fullName, email: v.email, phone: v.phone, travelDate: v.travelDate, adults: Number(v.adults), children: Number(v.children) || 0 });
      await new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: order.keyId,
          order_id: order.orderId,
          amount: order.amount,
          currency: order.currency,
          name: order.name,
          description: order.description,
          prefill: order.prefill,
          notes: { enquiry_id: String(order.enquiryId) },
          theme: { color: '#102A43' },
          handler: async (resp) => {
            try {
              const d = await api.post('/payments/verify', resp);
              setResult({ title: 'Payment successful!', text: `We received your booking advance of ${formatINR(d.amount / 100)} for ${d.packageTitle}. Your travel consultant will confirm availability shortly.`, reference: d.reference });
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: {
            ondismiss: () => {
              api.post('/payments/failed', { razorpay_order_id: order.orderId, reason: 'Checkout closed by customer' }).catch(() => {});
              reject(new Error('Payment was cancelled. You can try again or send an enquiry instead.'));
            },
          },
        });
        rzp.on('payment.failed', (resp) => {
          api.post('/payments/failed', { razorpay_order_id: order.orderId, reason: resp.error?.description }).catch(() => {});
        });
        rzp.open();
      });
    });

  if (result) return <Success result={result} onReset={() => { setResult(null); form.setStatus('idle'); }} />;

  const busy = form.status === 'submitting';
  const canPay = payCfg?.enabled;

  return (
    <div>
      {canPay && (
        <div className="mb-5 grid grid-cols-2 rounded-full bg-slate-100 p-1 text-sm font-semibold" role="tablist" aria-label="Booking options">
          {[['enquiry', 'Send enquiry'], ['pay', 'Pay advance']].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`min-h-10 rounded-full transition ${mode === k ? 'bg-white text-navy shadow' : 'text-slate-500'}`}>
              {l}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); return mode === 'pay' ? pay() : sendEnquiry(); }} noValidate className="space-y-3.5">
        <Field label="Full name" required error={errors.fullName}>{(id) => <input id={id} autoComplete="name" {...bind('fullName')} />}</Field>
        <div className={`grid gap-3.5 ${compact ? '' : 'sm:grid-cols-2'}`}>
          <Field label="Mobile number" required error={errors.phone}>{(id) => <input id={id} type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" {...bind('phone')} />}</Field>
          <Field label="Email" required error={errors.email}>{(id) => <input id={id} type="email" inputMode="email" autoComplete="email" {...bind('email')} />}</Field>
        </div>
        <div className="grid grid-cols-2 gap-3.5">
          <Field label="Travel date" required error={errors.travelDate} className="col-span-2 sm:col-span-1">{(id) => <input id={id} type="date" min={todayISO()} {...bind('travelDate')} />}</Field>
          <Field label="Departure city" className="col-span-2 sm:col-span-1">{(id) => <input id={id} autoComplete="address-level2" {...bind('departureCity')} />}</Field>
          <Field label="Adults" required error={errors.adults}>{(id) => <input id={id} type="number" min="1" max="20" inputMode="numeric" {...bind('adults')} />}</Field>
          <Field label="Children" error={errors.children}>{(id) => <input id={id} type="number" min="0" max="20" inputMode="numeric" {...bind('children')} />}</Field>
        </div>
        {mode === 'enquiry' && (
          <Field label="Message (optional)">{(id) => <textarea id={id} rows={3} placeholder="Hotel preferences, special requests…" {...bind('message')} />}</Field>
        )}

        {mode === 'pay' && canPay && (
          <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between"><span className="text-slate-600">Indicative total ({adults} adult{adults > 1 ? 's' : ''})</span><span className="font-semibold">{formatINR(total)}</span></div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base"><span className="font-bold text-navy">Pay now ({payCfg.advancePercent}% advance)</span><span className="font-extrabold text-navy">{formatINR(advance)}</span></div>
            <p className="text-xs text-slate-500">{payCfg.note} Children are priced on request. The final amount is confirmed by your consultant.</p>
            {payCfg.testMode && <p className="rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800">Test mode: no real money will be charged.</p>}
          </div>
        )}

        {form.status === 'error' && form.message && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700" role="alert">{form.message}</p>}

        <button type="submit" className="btn-primary w-full text-base" disabled={busy}>
          {busy ? <Spinner /> : mode === 'pay' ? <CreditCard className="h-5 w-5" /> : <Send className="h-4 w-4" />}
          {mode === 'pay' ? `Pay ${formatINR(advance)} securely` : 'Send booking enquiry'}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
          {mode === 'pay' ? <><Lock className="h-3.5 w-3.5" /> Secured by Razorpay. Card details never touch our servers.</> : <><ShieldCheck className="h-3.5 w-3.5" /> No payment needed. {settings.brand.name} will call you back.</>}
        </p>
      </form>
    </div>
  );
}
