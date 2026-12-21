import { useState } from 'react';
import { Pencil, Plus, Quote } from 'lucide-react';
import { adminApi, DeleteButton, ImageInput, PageHeader, Toggle } from '../../components/admin/AdminUI';
import { Avatar, EmptyState, ErrorState, Field, Modal, Spinner, Stars } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';

const EMPTY = { name: '', location: '', destination: '', packageId: '', rating: 5, review: '', image: '', isDemo: false, isPublished: true, sortOrder: 0 };

function TestimonialForm({ initial, packages, onSaved, onClose }) {
  const toast = useToast();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (val) => setV((s) => ({ ...s, [k]: val?.target ? val.target.value : val }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { name: v.name, location: v.location, destination: v.destination, packageId: v.packageId ? Number(v.packageId) : null, rating: Number(v.rating), review: v.review, image: v.image, isDemo: v.isDemo, isPublished: v.isPublished, sortOrder: Number(v.sortOrder) || 0 };
    try {
      if (v.id) await adminApi.put(`/testimonials/${v.id}`, body);
      else await adminApi.post('/testimonials', body);
      toast('Testimonial saved');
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
      <Field label="Customer name" required error={errors.name}>{(id) => <input id={id} className="input" value={v.name} onChange={set('name')} />}</Field>
      <Field label="City / location">{(id) => <input id={id} className="input" value={v.location} onChange={set('location')} />}</Field>
      <Field label="Destination travelled">{(id) => <input id={id} className="input" value={v.destination} onChange={set('destination')} />}</Field>
      <Field label="Link to package (optional)">{(id) => (
        <select id={id} className="input" value={v.packageId || ''} onChange={set('packageId')}>
          <option value="">None</option>
          {packages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      )}</Field>
      <Field label="Rating" required>{(id) => (
        <select id={id} className="input" value={v.rating} onChange={set('rating')}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select>
      )}</Field>
      <Field label="Sort order">{(id) => <input id={id} type="number" className="input" value={v.sortOrder} onChange={set('sortOrder')} />}</Field>
      <Field label="Review" required error={errors.review} className="sm:col-span-2">{(id) => <textarea id={id} rows={4} className="input" value={v.review} onChange={set('review')} />}</Field>
      <div className="sm:col-span-2"><ImageInput label="Profile photo (optional)" value={v.image} onChange={set('image')} /></div>
      <div className="flex flex-wrap gap-5 sm:col-span-2">
        <Toggle checked={v.isPublished} onChange={set('isPublished')} label="Published" />
        <Toggle checked={v.isDemo} onChange={set('isDemo')} label="Mark as demo review" />
      </div>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Save</button>
      </div>
    </form>
  );
}

export default function TestimonialsAdmin() {
  const toast = useToast();
  const { data, error, reload } = useApi('/admin/testimonials', { auth: true });
  const pkgs = useApi('/admin/packages', { auth: true });
  const [editing, setEditing] = useState(null);

  return (
    <>
      <PageHeader title="Testimonials" subtitle="Customer reviews shown on the homepage and package pages. Replace demo reviews with genuine ones." actions={<button type="button" className="btn-primary" onClick={() => setEditing(EMPTY)}><Plus className="h-4 w-4" /> Add testimonial</button>} />
      {error ? <ErrorState error={error} onRetry={reload} /> : !data ? <Spinner /> : !data.items.length ? <EmptyState icon={Quote} title="No testimonials yet" /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.items.map((t) => (
            <div key={t.id} className="flex flex-col rounded-2xl bg-white p-5 shadow-card">
              <div className="flex items-center gap-3">
                <Avatar name={t.name} src={t.image} className="h-11 w-11" />
                <div className="min-w-0 flex-1"><p className="truncate font-bold text-navy">{t.name}</p><p className="text-xs text-slate-500">{t.destination}</p></div>
                <div className="flex gap-1">
                  <button type="button" className="grid h-9 w-9 place-items-center rounded-lg text-sky-600 hover:bg-sky/10" onClick={() => setEditing({ ...EMPTY, ...t, packageId: t.packageId || '' })} aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                  <DeleteButton compact what="testimonial" onConfirm={async () => { await adminApi.del(`/testimonials/${t.id}`); toast('Deleted'); reload(); }} />
                </div>
              </div>
              <Stars rating={t.rating} className="mt-3 h-4 w-4" />
              <p className="mt-2 line-clamp-4 flex-1 text-sm text-slate-600">{t.review}</p>
              <div className="mt-3 flex gap-2 text-[11px] font-bold uppercase">
                {t.isDemo && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">Demo</span>}
                <span className={`rounded-full px-2 py-0.5 ${t.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{t.isPublished ? 'Published' : 'Hidden'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit testimonial' : 'New testimonial'} size="max-w-2xl">
        {editing && <TestimonialForm initial={editing} packages={pkgs.data?.items || []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
    </>
  );
}
