import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Inbox, Search } from 'lucide-react';
import { PageHeader, Pagination, StatusBadge } from '../../components/admin/AdminUI';
import { EmptyState, ErrorState, Spinner } from '../../components/ui';
import { useApi, useDebounced } from '../../hooks/useApi';
import { formatDate, formatDateTime, STATUS } from '../../utils/format';

const TYPES = { booking: 'Package booking', custom: 'Custom trip', contact: 'Contact form' };

export default function Enquiries() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const dq = useDebounced(q);
  const status = params.get('status') || '';
  const type = params.get('type') || '';
  const page = Number(params.get('page')) || 1;
  const set = (patch) => {
    const n = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    if (!('page' in patch)) n.delete('page');
    setParams(n, { replace: true });
  };
  const qs = new URLSearchParams({ page: String(page), ...(status && { status }), ...(type && { type }), ...(dq && { q: dq }) });
  const { data, loading, error, reload } = useApi(`/admin/enquiries?${qs}`, { auth: true });

  return (
    <>
      <PageHeader title="Enquiries" subtitle={data ? `${data.total} enquiries` : 'Booking enquiries, custom trips and contact messages'} />
      <div className="mb-4 grid gap-2 rounded-2xl bg-white p-3 shadow-card sm:grid-cols-[1fr_auto_auto]">
        <label className="relative">
          <span className="sr-only">Search customers</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search name, email, phone, package…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="input" value={status} onChange={(e) => set({ status: e.target.value })} aria-label="Filter by status">
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="input" value={type} onChange={(e) => set({ type: e.target.value })} aria-label="Filter by type">
          <option value="">All types</option>
          {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {error ? <ErrorState error={error} onRetry={reload} /> : !data ? <Spinner /> : data.items.length === 0 ? (
        <EmptyState icon={Inbox} title="No enquiries found" text="Try changing the filters." />
      ) : (
        <div className={`overflow-hidden rounded-2xl bg-white shadow-card ${loading ? 'opacity-60' : ''}`}>
          <table className="hidden w-full text-left text-sm md:table">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Trip</th><th className="px-4 py-3">Travel date</th><th className="px-4 py-3">Received</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-400">{e.id}</td>
                  <td className="px-4 py-3"><Link to={`/admin/enquiries/${e.id}`} className="font-semibold text-navy hover:text-sky-600">{e.fullName}</Link><p className="text-xs text-slate-500">{e.phone} · {e.email}</p></td>
                  <td className="px-4 py-3"><p className="max-w-[16rem] truncate">{e.packageTitle || e.destination || e.subject}</p><p className="text-xs text-slate-500">{TYPES[e.type]}</p></td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(e.travelDate) || '-'}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDateTime(e.createdAt)}</td>
                  <td className="px-4 py-3"><StatusBadge status={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="divide-y divide-slate-100 md:hidden">
            {data.items.map((e) => (
              <li key={e.id}>
                <Link to={`/admin/enquiries/${e.id}`} className="block p-4">
                  <div className="flex items-start justify-between gap-2"><p className="font-semibold text-navy">{e.fullName}</p><StatusBadge status={e.status} /></div>
                  <p className="mt-0.5 truncate text-sm">{e.packageTitle || e.destination || e.subject}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{TYPES[e.type]} · {formatDateTime(e.createdAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={(p) => set({ page: String(p) })} />}
    </>
  );
}
