import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Search } from 'lucide-react';
import { adminApi, PageHeader, Pagination } from '../../components/admin/AdminUI';
import { EmptyState, ErrorState, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useApi, useDebounced } from '../../hooks/useApi';
import { formatDate, formatDateTime, formatINR } from '../../utils/format';

const CLS = { paid: 'bg-emerald-100 text-emerald-700', created: 'bg-slate-100 text-slate-600', failed: 'bg-rose-100 text-rose-700', refunded: 'bg-indigo-100 text-indigo-700' };
const LABEL = { paid: 'Paid', created: 'Started', failed: 'Failed', refunded: 'Refunded' };

export default function PaymentsAdmin() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const qs = new URLSearchParams({ page: String(page), ...(status && { status }), ...(dq && { q: dq }) });
  const { data, error, reload } = useApi(`/admin/payments?${qs}`, { auth: true });
  const sum = (s) => data?.summary.find((x) => x.status === s) || { count: 0, amount: 0 };

  return (
    <>
      <PageHeader title="Payments" subtitle="Online booking advances collected through Razorpay." />
      {data && !data.configured && (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Online payments are off because Razorpay keys are not set. Add <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> (test keys start with rzp_test_) to <code>server/.env</code> and restart the server. Customers can still send enquiries.
        </div>
      )}
      {data?.testMode && <div className="mb-4 rounded-2xl bg-sky/10 p-3 text-sm font-semibold text-sky-700">Razorpay is in TEST mode. No real money is being collected.</div>}
      {data && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {['paid', 'created', 'failed', 'refunded'].map((s) => (
            <div key={s} className="rounded-2xl bg-white p-4 shadow-card">
              <p className="text-xs font-semibold text-slate-500 uppercase">{LABEL[s]}</p>
              <p className="mt-1 text-xl font-extrabold text-navy">{formatINR(sum(s).amount / 100)}</p>
              <p className="text-xs text-slate-500">{sum(s).count} payment{sum(s).count === 1 ? '' : 's'}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mb-4 grid gap-2 rounded-2xl bg-white p-3 shadow-card sm:grid-cols-[1fr_auto]">
        <label className="relative"><span className="sr-only">Search payments</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search name, email, payment ID…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </label>
        <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
          <option value="">All statuses</option>{Object.entries(LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : !data ? <Spinner /> : !data.items.length ? <EmptyState icon={CreditCard} title="No payments yet" /> : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Package</th><th className="px-4 py-3">Advance</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3"><p className="font-semibold text-navy">{p.customerName}</p><p className="text-xs text-slate-500">{p.email} · {p.phone}</p></td>
                  <td className="px-4 py-3"><p className="max-w-[14rem] truncate">{p.packageTitle}</p><p className="text-xs text-slate-500">{p.travellers} traveller(s) · {formatDate(p.travelDate)}</p></td>
                  <td className="px-4 py-3"><p className="font-bold">{formatINR(p.amount / 100)}</p><p className="text-xs text-slate-500">of {formatINR(p.packageTotal / 100)}</p></td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${CLS[p.status]}`}>{LABEL[p.status]}</span>{p.failureReason && <p className="mt-1 max-w-[12rem] text-xs text-slate-500">{p.failureReason}</p>}<p className="mt-1 font-mono text-[11px] text-slate-400">{p.razorpayPaymentId || p.razorpayOrderId}</p></td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDateTime(p.createdAt)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {p.enquiryId && <Link to={`/admin/enquiries/${p.enquiryId}`} className="text-sm font-semibold text-sky-600">Enquiry</Link>}
                    {p.status === 'paid' && (
                      <button type="button" className="ml-3 text-sm font-semibold text-slate-500 hover:text-navy" onClick={async () => {
                        if (!window.confirm('Mark as refunded? Issue the actual refund from your Razorpay dashboard first.')) return;
                        try { await adminApi.patch(`/payments/${p.id}`, { status: 'refunded' }); toast('Marked as refunded'); reload(); } catch (err) { toast(err.message, 'error'); }
                      }}>Mark refunded</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </>
  );
}
