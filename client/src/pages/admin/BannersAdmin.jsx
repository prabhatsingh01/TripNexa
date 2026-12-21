import { useState } from 'react';
import { Megaphone, Pencil, Plus } from 'lucide-react';
import { adminApi, DeleteButton, ImageInput, PageHeader, Toggle } from '../../components/admin/AdminUI';
import { EmptyState, ErrorState, Field, Modal, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { assetUrl } from '../../services/api';
import { sized } from '../../utils/format';

const EMPTY = { title: '', subtitle: '', image: '', ctaLabel: '', ctaLink: '', placement: 'promo', isActive: true, sortOrder: 0 };

function BannerForm({ initial, onSaved, onClose }) {
  const toast = useToast();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (val) => setV((s) => ({ ...s, [k]: val?.target ? val.target.value : val }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { title: v.title, subtitle: v.subtitle, image: v.image, ctaLabel: v.ctaLabel, ctaLink: v.ctaLink, placement: v.placement, isActive: v.isActive, sortOrder: Number(v.sortOrder) || 0 };
    try {
      if (v.id) await adminApi.put(`/banners/${v.id}`, body);
      else await adminApi.post('/banners', body);
      toast('Banner saved');
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Placement" className="sm:col-span-2" hint="Hero = homepage background image. Promo = offer banner between homepage sections.">{(id) => (
        <select id={id} className="input" value={v.placement} onChange={set('placement')}><option value="hero">Homepage hero background</option><option value="promo">Homepage promo banner</option></select>
      )}</Field>
      <Field label="Title" required error={errors.title} className="sm:col-span-2">{(id) => <input id={id} className="input" value={v.title} onChange={set('title')} />}</Field>
      <Field label="Subtitle" className="sm:col-span-2">{(id) => <input id={id} className="input" value={v.subtitle} onChange={set('subtitle')} />}</Field>
      <Field label="Button label">{(id) => <input id={id} className="input" value={v.ctaLabel} onChange={set('ctaLabel')} />}</Field>
      <Field label="Button link" hint="e.g. /international-trips" error={errors.ctaLink}>{(id) => <input id={id} className="input" value={v.ctaLink} onChange={set('ctaLink')} />}</Field>
      <div className="sm:col-span-2"><ImageInput label="Image" required value={v.image} onChange={set('image')} error={errors.image} /></div>
      <Field label="Sort order">{(id) => <input id={id} type="number" className="input" value={v.sortOrder} onChange={set('sortOrder')} />}</Field>
      <div className="flex items-end"><Toggle checked={v.isActive} onChange={set('isActive')} label="Active" /></div>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Save</button>
      </div>
    </form>
  );
}

export default function BannersAdmin() {
  const toast = useToast();
  const { data, error, reload } = useApi('/admin/banners', { auth: true });
  const [editing, setEditing] = useState(null);
  return (
    <>
      <PageHeader title="Banners" subtitle="Control the homepage hero image and promotional banners. The first active banner of each type is shown." actions={<button type="button" className="btn-primary" onClick={() => setEditing(EMPTY)}><Plus className="h-4 w-4" /> Add banner</button>} />
      {error ? <ErrorState error={error} onRetry={reload} /> : !data ? <Spinner /> : !data.items.length ? <EmptyState icon={Megaphone} title="No banners yet" /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((b) => (
            <div key={b.id} className="overflow-hidden rounded-2xl bg-white shadow-card">
              <div className="relative">
                <img src={sized(assetUrl(b.image), 640)} alt="" className="aspect-[21/9] w-full object-cover" />
                <span className="absolute top-2 left-2 rounded-full bg-navy/80 px-2.5 py-1 text-[11px] font-bold text-white uppercase">{b.placement}</span>
                {!b.isActive && <span className="absolute top-2 right-2 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600">Inactive</span>}
              </div>
              <div className="flex items-center justify-between gap-2 p-4">
                <div className="min-w-0"><p className="truncate font-bold text-navy">{b.title}</p><p className="truncate text-xs text-slate-500">{b.subtitle}</p></div>
                <div className="flex gap-1">
                  <button type="button" className="grid h-9 w-9 place-items-center rounded-lg text-sky-600 hover:bg-sky/10" onClick={() => setEditing({ ...EMPTY, ...b })} aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                  <DeleteButton compact what="banner" onConfirm={async () => { await adminApi.del(`/banners/${b.id}`); toast('Banner deleted'); reload(); }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit banner' : 'New banner'} size="max-w-2xl">
        {editing && <BannerForm initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
    </>
  );
}
