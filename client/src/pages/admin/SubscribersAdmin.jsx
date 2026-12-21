import { useState } from 'react';
import { Download, Mail } from 'lucide-react';
import { adminApi, DeleteButton, PageHeader, Pagination } from '../../components/admin/AdminUI';
import { EmptyState, ErrorState, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { request } from '../../services/api';
import { formatDateTime } from '../../utils/format';

export default function SubscribersAdmin() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { data, error, reload } = useApi(`/admin/subscribers?page=${page}`, { auth: true });

  const exportCsv = async () => {
    try {
      const res = await request('/admin/subscribers/export', { auth: true, raw: true });
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'tripnexa-subscribers.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <>
      <PageHeader title="Newsletter subscribers" subtitle={data ? `${data.total} subscribers` : ''} actions={<button type="button" className="btn-outline" onClick={exportCsv}><Download className="h-4 w-4" /> Export CSV</button>} />
      {error ? <ErrorState error={error} onRetry={reload} /> : !data ? <Spinner /> : !data.items.length ? <EmptyState icon={Mail} title="No subscribers yet" text="People who sign up from the homepage newsletter form appear here." /> : (
        <ul className="divide-y divide-slate-100 rounded-2xl bg-white shadow-card">
          {data.items.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0"><p className="truncate font-semibold text-navy">{s.email}</p><p className="text-xs text-slate-500">{formatDateTime(s.createdAt)}</p></div>
              <DeleteButton compact what="subscriber" onConfirm={async () => { await adminApi.del(`/subscribers/${s.id}`); toast('Removed'); reload(); }} />
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </>
  );
}
