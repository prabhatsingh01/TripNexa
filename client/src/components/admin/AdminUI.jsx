import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { adminApi, assetUrl, request } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { STATUS } from '../../utils/format';
import { Modal, Spinner } from '../ui';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export const Panel = ({ title, children, className = '', actions }) => (
  <section className={`rounded-2xl bg-white p-5 shadow-card sm:p-6 ${className}`}>
    {(title || actions) && (
      <div className="mb-4 flex items-center justify-between gap-3">
        {title && <h2 className="text-lg font-bold">{title}</h2>}
        {actions}
      </div>
    )}
    {children}
  </section>
);

export function StatusBadge({ status }) {
  const s = STATUS[status] || { label: status, cls: 'bg-slate-100 text-slate-600' };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${s.cls}`}>{s.label}</span>;
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-emerald-500' : 'bg-slate-300'} disabled:opacity-50`}>
        <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'translate-x-5' : ''}`} />
      </button>
      {label}
    </label>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span className="text-slate-500">Page {page} of {pages}</span>
      <div className="flex gap-2">
        <button type="button" className="btn-outline min-h-9 px-3" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft className="h-4 w-4" /> Prev</button>
        <button type="button" className="btn-outline min-h-9 px-3" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next <ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

/** Delete button with a confirmation step. */
export function DeleteButton({ onConfirm, label = 'Delete', what = 'this item', compact = false }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={compact ? 'grid h-9 w-9 place-items-center rounded-lg text-rose-600 hover:bg-rose-50' : 'btn border border-rose-200 bg-white text-rose-600 hover:bg-rose-50'} aria-label={`${label} ${what}`}>
        <Trash2 className="h-4 w-4" /> {!compact && label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Delete ${what}?`} size="max-w-md">
        <p className="text-slate-600">This cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={() => setOpen(false)}>Cancel</button>
          <button type="button" className="btn bg-rose-600 text-white hover:bg-rose-700" disabled={busy}
            onClick={async () => { setBusy(true); try { await onConfirm(); setOpen(false); } finally { setBusy(false); } }}>
            {busy && <Spinner className="h-4 w-4" />} Delete
          </button>
        </div>
      </Modal>
    </>
  );
}

async function uploadFiles(files) {
  const fd = new FormData();
  [...files].forEach((f) => fd.append('images', f));
  const d = await request('/admin/uploads', { method: 'POST', body: fd, auth: true });
  return d.urls;
}

function MediaPicker({ open, onClose, onPick }) {
  const { data, loading } = useApi(open ? '/admin/uploads' : null, { auth: true, skip: !open });
  return (
    <Modal open={open} onClose={onClose} title="Media library" size="max-w-3xl">
      {loading ? <Spinner /> : data?.items?.length ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {data.items.map((f) => (
            <button key={f.url} type="button" onClick={() => { onPick(f.url); onClose(); }} className="overflow-hidden rounded-xl ring-sky hover:ring-2">
              <img src={assetUrl(f.url)} alt={f.name} className="aspect-square w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      ) : <p className="text-slate-500">No uploaded images yet. Use the upload button instead.</p>}
    </Modal>
  );
}

/** Image field: paste a URL, upload a file, or pick from previously uploaded images. */
export function ImageInput({ label = 'Image', value, onChange, error, required }) {
  const ref = useRef();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const pick = async (e) => {
    if (!e.target.files?.length) return;
    setBusy(true);
    try {
      const [url] = await uploadFiles([e.target.files[0]]);
      onChange(url);
      toast('Image uploaded');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };
  return (
    <div>
      <p className="label">{label} {required && <span className="text-accent">*</span>}</p>
      <div className="flex gap-3">
        <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100">
          {value && <img src={assetUrl(value)} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input className={`input ${error ? 'input-error' : ''}`} placeholder="https://… or upload" value={value || ''} onChange={(e) => onChange(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-outline min-h-9 px-3 text-xs" onClick={() => ref.current.click()} disabled={busy}>
              {busy ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" />} Upload
            </button>
            <button type="button" className="btn-outline min-h-9 px-3 text-xs" onClick={() => setPicker(true)}><ImagePlus className="h-4 w-4" /> Library</button>
          </div>
        </div>
      </div>
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={pick} />
      <MediaPicker open={picker} onClose={() => setPicker(false)} onPick={onChange} />
    </div>
  );
}

/** Manage a list of image URLs (gallery). */
export function GalleryInput({ value = [], onChange }) {
  const toast = useToast();
  const ref = useRef();
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');
  const add = async (e) => {
    if (!e.target.files?.length) return;
    setBusy(true);
    try {
      const urls = await uploadFiles(e.target.files);
      onChange([...value, ...urls]);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };
  return (
    <div>
      <p className="label">Photo gallery</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {value.map((u, i) => (
          <div key={u + i} className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100">
            <img src={assetUrl(u)} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute top-1 right-1 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-rose-600" aria-label="Remove photo"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => ref.current.click()} className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-slate-300 text-slate-500 hover:border-sky hover:text-sky-600" disabled={busy}>
          {busy ? <Spinner /> : <span className="text-center text-xs font-semibold"><Upload className="mx-auto mb-1 h-5 w-5" />Upload</span>}
        </button>
      </div>
      <div className="mt-2 flex gap-2">
        <input className="input" placeholder="Or paste an image URL" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button type="button" className="btn-outline px-3" onClick={() => { if (url.trim()) { onChange([...value, url.trim()]); setUrl(''); } }}><Plus className="h-4 w-4" /></button>
      </div>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={add} />
    </div>
  );
}

/** One item per line <-> array of strings. */
export function LinesInput({ label, value = [], onChange, rows = 4, hint }) {
  const [text, setText] = useState(value.join('\n'));
  return (
    <div>
      {label && <p className="label">{label}</p>}
      <textarea className="input" rows={rows} value={text} onChange={(e) => { setText(e.target.value); onChange(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean)); }} />
      <p className="mt-1 text-xs text-slate-500">{hint || 'One item per line.'}</p>
    </div>
  );
}

/** Repeating rows of objects (itinerary days, hotels, FAQs…). `fields`: [{ key, label, type, span }] */
export function RowsEditor({ label, value = [], onChange, fields, newRow, addLabel = 'Add row' }) {
  const update = (i, k, v) => onChange(value.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const move = (i, d) => {
    const next = [...value];
    const [item] = next.splice(i, 1);
    next.splice(i + d, 0, item);
    onChange(next);
  };
  return (
    <div>
      {label && <p className="label">{label}</p>}
      <div className="space-y-3">
        {value.map((row, i) => (
          <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <div className="grid gap-2 sm:grid-cols-6">
              {fields.map((f) => (
                <label key={f.key} className={f.span || 'sm:col-span-6'}>
                  <span className="mb-1 block text-xs font-semibold text-slate-500">{f.label}</span>
                  {f.type === 'textarea' ? (
                    <textarea className="input" rows={2} value={row[f.key] ?? ''} onChange={(e) => update(i, f.key, e.target.value)} />
                  ) : (
                    <input className="input" type={f.type || 'text'} value={row[f.key] ?? ''} onChange={(e) => update(i, f.key, f.type === 'number' ? Number(e.target.value) : e.target.value)} />
                  )}
                </label>
              ))}
            </div>
            <div className="mt-2 flex justify-end gap-1">
              <button type="button" className="btn-outline min-h-8 px-2 text-xs" disabled={i === 0} onClick={() => move(i, -1)}>Up</button>
              <button type="button" className="btn-outline min-h-8 px-2 text-xs" disabled={i === value.length - 1} onClick={() => move(i, 1)}>Down</button>
              <button type="button" className="btn min-h-8 px-2 text-xs text-rose-600 hover:bg-rose-50" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /> Remove</button>
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="btn-outline mt-3 min-h-9 px-3 text-sm" onClick={() => onChange([...value, newRow(value.length)])}><Plus className="h-4 w-4" /> {addLabel}</button>
    </div>
  );
}

export function CheckboxGroup({ label, options, value = [], onChange, format = (x) => x }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o);
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
              className={`min-h-9 rounded-full border px-3 text-sm font-semibold transition ${on ? 'border-navy bg-navy text-white' : 'border-slate-200 bg-white text-slate-600'}`}>
              {format(o)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export { adminApi };
