import { useRef, useState } from 'react';
import { Copy, Image, Upload } from 'lucide-react';
import { adminApi, DeleteButton, PageHeader } from '../../components/admin/AdminUI';
import { EmptyState, ErrorState, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { assetUrl, request } from '../../services/api';

export default function MediaAdmin() {
  const toast = useToast();
  const ref = useRef();
  const [busy, setBusy] = useState(false);
  const { data, error, reload } = useApi('/admin/uploads', { auth: true });

  const upload = async (e) => {
    if (!e.target.files?.length) return;
    setBusy(true);
    try {
      const fd = new FormData();
      [...e.target.files].forEach((f) => fd.append('images', f));
      await request('/admin/uploads', { method: 'POST', body: fd, auth: true });
      toast('Uploaded');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <>
      <PageHeader title="Media library" subtitle="Upload images (JPG, PNG, WebP or AVIF, up to 5 MB each) and reuse them across packages, destinations and banners."
        actions={<button type="button" className="btn-primary" onClick={() => ref.current.click()} disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" />} Upload images</button>} />
      <input ref={ref} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={upload} />
      {error ? <ErrorState error={error} onRetry={reload} /> : !data ? <Spinner /> : !data.items.length ? <EmptyState icon={Image} title="No uploads yet" /> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {data.items.map((f) => (
            <div key={f.name} className="overflow-hidden rounded-2xl bg-white shadow-card">
              <img src={assetUrl(f.url)} alt={f.name} className="aspect-square w-full object-cover" loading="lazy" />
              <div className="flex items-center justify-between p-2">
                <span className="text-xs text-slate-500">{Math.round(f.size / 1024)} KB</span>
                <div className="flex">
                  <button type="button" className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Copy URL"
                    onClick={() => { navigator.clipboard?.writeText(f.url); toast('Image path copied'); }}><Copy className="h-4 w-4" /></button>
                  <DeleteButton compact what="image" onConfirm={async () => { await adminApi.del(`/uploads/${encodeURIComponent(f.name)}`); toast('Image deleted'); reload(); }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
