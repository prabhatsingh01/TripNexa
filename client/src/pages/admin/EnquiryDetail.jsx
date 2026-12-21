import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MessageCircle, Phone, Send } from 'lucide-react';
import { adminApi, DeleteButton, PageHeader, Panel, StatusBadge } from '../../components/admin/AdminUI';
import { ErrorState, PageLoader, Spinner } from '../../components/ui';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { formatDate, formatDateTime, formatINR, STATUS, waLink } from '../../utils/format';

const TYPES = { booking: 'Package booking enquiry', custom: 'Custom trip request', contact: 'Contact form message' };

export default function EnquiryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { settings } = useSettings();
  const { data, error, reload } = useApi(`/admin/enquiries/${id}`, { auth: true });
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <PageLoader />;
  const e = data.item;

  const update = async (body) => {
    setBusy(true);
    try {
      await adminApi.patch(`/enquiries/${id}`, body);
      toast(body.status ? `Status changed to ${STATUS[body.status].label}` : 'Note added');
      setNote('');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const greeting = `Hi ${e.fullName.split(' ')[0]}, this is ${settings.brand.name} regarding your enquiry #${e.id}${e.packageTitle ? ` for ${e.packageTitle}` : e.destination ? ` for ${e.destination}` : ''}.`;
  const digits = e.phone.replace(/\D/g, '').replace(/^0+/, '');
  const wa = waLink(digits.length === 10 ? `91${digits}` : digits, greeting); // assumes India (+91) for 10-digit numbers
  const mail = `mailto:${e.email}?subject=${encodeURIComponent(`Your ${settings.brand.name} enquiry #${e.id}`)}&body=${encodeURIComponent(`${greeting}\n\n`)}`;

  const rows = [
    ['Type', TYPES[e.type]],
    ['Package', e.packageTitle],
    ['Destination', e.destination],
    ['Departure city', e.departureCity],
    ['Travel date', formatDate(e.travelDate)],
    ['Return date', formatDate(e.returnDate)],
    ['Travellers', e.type !== 'contact' ? `${e.adults} adult(s), ${e.children} child(ren)` : ''],
    ['Budget per person', e.budget],
    ['Travel type', e.travelType],
    ['Subject', e.subject],
    ['Received', formatDateTime(e.createdAt)],
  ].filter(([, v]) => v);

  return (
    <>
      <Link to="/admin/enquiries" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-sky-600"><ArrowLeft className="h-4 w-4" /> All enquiries</Link>
      <PageHeader title={`#${e.id} · ${e.fullName}`} subtitle={TYPES[e.type]} actions={<DeleteButton what="enquiry" onConfirm={async () => { await adminApi.del(`/enquiries/${id}`); toast('Enquiry deleted'); navigate('/admin/enquiries'); }} />} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel title="Trip details">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {rows.map(([k, v]) => <div key={k}><dt className="text-xs font-semibold text-slate-500 uppercase">{k}</dt><dd className="mt-0.5 font-medium text-navy">{v}</dd></div>)}
            </dl>
            {e.message && <div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-500 uppercase">Message</p><p className="mt-1 whitespace-pre-line text-slate-700">{e.message}</p></div>}
          </Panel>

          <Panel title="Internal notes">
            <ul className="space-y-3">
              {e.notes.length === 0 && <li className="text-sm text-slate-500">No notes yet. Notes are only visible to admins.</li>}
              {[...e.notes].reverse().map((n, i) => (
                <li key={i} className="rounded-xl border border-slate-100 p-3">
                  <p className="whitespace-pre-line text-sm text-slate-700">{n.text}</p>
                  <p className="mt-1 text-xs text-slate-400">{n.by} · {formatDateTime(n.at)}</p>
                </li>
              ))}
            </ul>
            <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={(ev) => { ev.preventDefault(); if (note.trim()) update({ note }); }}>
              <label className="sr-only" htmlFor="note">Add note</label>
              <textarea id="note" className="input" rows={2} placeholder="Called customer, sent quote…" value={note} onChange={(ev) => setNote(ev.target.value)} />
              <button className="btn-dark shrink-0" disabled={busy || !note.trim()}>{busy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />} Add note</button>
            </form>
          </Panel>

          {data.payments.length > 0 && (
            <Panel title="Payments">
              <ul className="divide-y divide-slate-100 text-sm">
                {data.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <span>{formatINR(p.amount / 100)} advance · {p.razorpayPaymentId || p.razorpayOrderId}</span>
                    <span className={`font-semibold capitalize ${p.status === 'paid' ? 'text-emerald-600' : 'text-slate-500'}`}>{p.status}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <div className="space-y-4">
          <Panel title="Status">
            <StatusBadge status={e.status} />
            <div className="mt-4 grid gap-2">
              {Object.entries(STATUS).map(([k, v]) => (
                <button key={k} type="button" disabled={busy || e.status === k} onClick={() => update({ status: k })}
                  className={`min-h-10 rounded-xl border px-3 text-left text-sm font-semibold transition ${e.status === k ? 'border-navy bg-navy text-white' : 'border-slate-200 hover:border-slate-400'}`}>
                  {v.label}
                </button>
              ))}
            </div>
          </Panel>
          <Panel title="Contact customer">
            <p className="font-semibold text-navy">{e.fullName}</p>
            <p className="text-sm break-all text-slate-600">{e.email}</p>
            <p className="text-sm text-slate-600">{e.phone}</p>
            <div className="mt-4 grid gap-2">
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white"><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
              <a href={mail} className="btn-outline w-full"><Mail className="h-4 w-4" /> Email</a>
              <a href={`tel:${e.phone.replace(/\s/g, '')}`} className="btn-outline w-full"><Phone className="h-4 w-4" /> Call</a>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
