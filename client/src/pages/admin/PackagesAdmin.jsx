import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Eye, Package, Pencil, Plus, Search, Star } from 'lucide-react';
import { adminApi, DeleteButton, PageHeader, Toggle } from '../../components/admin/AdminUI';
import { EmptyState, ErrorState, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useApi, useDebounced } from '../../hooks/useApi';
import { assetUrl } from '../../services/api';
import { formatINR, sized } from '../../utils/format';

export default function PackagesAdmin() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('');
  const dq = useDebounced(q);
  const qs = new URLSearchParams({ ...(dq && { q: dq }), ...(region && { region }) });
  const { data, error, reload } = useApi(`/admin/packages?${qs}`, { auth: true });

  const toggle = async (p, field) => {
    try {
      await adminApi.patch(`/packages/${p.id}/toggle`, { field });
      toast(field === 'isPublished' ? (p.isPublished ? 'Package unpublished' : 'Package published') : 'Featured updated');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <>
      <PageHeader title="Packages" subtitle="Add, edit, publish and price your tour packages." actions={<Link to="/admin/packages/new" className="btn-primary"><Plus className="h-4 w-4" /> New package</Link>} />
      <div className="mb-4 grid gap-2 rounded-2xl bg-white p-3 shadow-card sm:grid-cols-[1fr_auto]">
        <label className="relative">
          <span className="sr-only">Search packages</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search packages" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="input" value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region">
          <option value="">All regions</option><option value="domestic">Domestic</option><option value="international">International</option>
        </select>
      </div>

      {error ? <ErrorState error={error} onRetry={reload} /> : !data ? <Spinner /> : !data.items.length ? (
        <EmptyState icon={Package} title="No packages yet" action={<Link to="/admin/packages/new" className="btn-primary">Create your first package</Link>} />
      ) : (
        <div className="grid gap-3">
          {data.items.map((p) => (
            <div key={p.id} className="flex flex-col gap-4 rounded-2xl bg-white p-3 shadow-card sm:flex-row sm:items-center">
              <img src={sized(assetUrl(p.image), 240)} alt="" className="h-36 w-full rounded-xl object-cover sm:h-20 sm:w-32" loading="lazy" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/admin/packages/${p.id}`} className="font-bold text-navy hover:text-sky-600">{p.title}</Link>
                  {!p.isPublished && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600">Draft</span>}
                  {p.isFeatured && <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-label="Featured" />}
                </div>
                <p className="text-sm text-slate-500">{p.destinationName} · {p.durationDays}D/{p.durationNights}N · <span className="capitalize">{p.region}</span></p>
                <p className="text-sm font-bold text-navy">{formatINR(p.price)} <span className="font-normal text-slate-500">per person</span></p>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                <Toggle checked={p.isPublished} onChange={() => toggle(p, 'isPublished')} label="Published" />
                <Toggle checked={p.isFeatured} onChange={() => toggle(p, 'isFeatured')} label="Featured" />
                <div className="flex gap-1">
                  <a href={`/packages/${p.slug}`} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="View on website"><Eye className="h-4 w-4" /></a>
                  <button type="button" className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Duplicate"
                    onClick={async () => { await adminApi.post(`/packages/${p.id}/duplicate`); toast('Package duplicated as a draft'); reload(); }}><Copy className="h-4 w-4" /></button>
                  <Link to={`/admin/packages/${p.id}`} className="grid h-9 w-9 place-items-center rounded-lg text-sky-600 hover:bg-sky/10" aria-label="Edit"><Pencil className="h-4 w-4" /></Link>
                  <DeleteButton compact what={`"${p.title}"`} onConfirm={async () => { await adminApi.del(`/packages/${p.id}`); toast('Package deleted'); reload(); }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
