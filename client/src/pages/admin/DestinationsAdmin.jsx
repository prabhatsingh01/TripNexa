import { Link } from 'react-router-dom';
import { Eye, Map, Pencil, Plus, Star } from 'lucide-react';
import { adminApi, DeleteButton, PageHeader } from '../../components/admin/AdminUI';
import { EmptyState, ErrorState, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { assetUrl } from '../../services/api';
import { formatINR, sized } from '../../utils/format';

export default function DestinationsAdmin() {
  const toast = useToast();
  const { data, error, reload } = useApi('/admin/destinations', { auth: true });
  return (
    <>
      <PageHeader title="Destinations" subtitle="Manage destination pages, images and descriptions." actions={<Link to="/admin/destinations/new" className="btn-primary"><Plus className="h-4 w-4" /> New destination</Link>} />
      {error ? <ErrorState error={error} onRetry={reload} /> : !data ? <Spinner /> : !data.items.length ? (
        <EmptyState icon={Map} title="No destinations yet" action={<Link to="/admin/destinations/new" className="btn-primary">Add destination</Link>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map((d) => (
            <div key={d.id} className="overflow-hidden rounded-2xl bg-white shadow-card">
              <div className="relative">
                <img src={sized(assetUrl(d.image), 480)} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />
                <div className="absolute top-2 left-2 flex gap-1">
                  {!d.isPublished && <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600">Hidden</span>}
                  {d.isFeatured && <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-amber-600"><Star className="inline h-3 w-3 fill-amber-400" /> Featured</span>}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 p-4">
                <div className="min-w-0">
                  <p className="truncate font-bold text-navy">{d.name}</p>
                  <p className="text-xs text-slate-500">{d.country} · from {formatINR(d.startingPrice)}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <a href={`/destinations/${d.slug}`} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="View"><Eye className="h-4 w-4" /></a>
                  <Link to={`/admin/destinations/${d.id}`} className="grid h-9 w-9 place-items-center rounded-lg text-sky-600 hover:bg-sky/10" aria-label="Edit"><Pencil className="h-4 w-4" /></Link>
                  <DeleteButton compact what={`"${d.name}"`} onConfirm={async () => { await adminApi.del(`/destinations/${d.id}`); toast('Destination deleted. Its packages were kept.'); reload(); }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
