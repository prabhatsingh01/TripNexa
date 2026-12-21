import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { adminApi, CheckboxGroup, GalleryInput, ImageInput, LinesInput, PageHeader, Panel, RowsEditor, Toggle } from '../../components/admin/AdminUI';
import { ErrorState, Field, PageLoader, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { catLabel } from '../../utils/format';

const CATEGORIES = ['hill-station', 'beach', 'religious', 'adventure', 'culture', 'island', 'city', 'nature', 'honeymoon', 'family'];
const EMPTY = {
  name: '', slug: '', country: 'India', region: 'domestic', categories: [], shortDescription: '', overview: '', bestTime: '', attractions: [],
  thingsToDo: [], travelInfo: [], image: '', gallery: [], startingPrice: '', mapQuery: '', isFeatured: false, isPublished: true, sortOrder: 0,
};

export default function DestinationForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToast();
  const existing = useApi(isNew ? null : `/admin/destinations/${id}`, { auth: true, skip: isNew });
  const [v, setV] = useState(isNew ? EMPTY : null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing.data) setV({ ...EMPTY, ...existing.data.item });
  }, [existing.data]);

  if (existing.error) return <ErrorState error={existing.error} />;
  if (!v) return <PageLoader />;
  const set = (k) => (val) => setV((s) => ({ ...s, [k]: val?.target ? val.target.value : val }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = { ...v, startingPrice: v.startingPrice === '' ? 0 : Number(v.startingPrice), sortOrder: Number(v.sortOrder) || 0 };
    ['id', 'createdAt', 'updatedAt', 'packageCount'].forEach((k) => delete body[k]);
    try {
      const d = isNew ? await adminApi.post('/destinations', body) : await adminApi.put(`/destinations/${id}`, body);
      toast(isNew ? 'Destination created' : 'Destination saved');
      if (isNew) navigate(`/admin/destinations/${d.item.id}`, { replace: true });
      else setV((s) => ({ ...s, slug: d.item.slug }));
    } catch (err) {
      setErrors(err.errors || {});
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveBtn = <button type="submit" form="dest-form" className="btn-primary" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save destination</button>;

  return (
    <>
      <Link to="/admin/destinations" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-sky-600"><ArrowLeft className="h-4 w-4" /> All destinations</Link>
      <PageHeader title={isNew ? 'New destination' : v.name} subtitle={!isNew ? `/destinations/${v.slug}` : ''} actions={saveBtn} />
      <form id="dest-form" onSubmit={save} noValidate className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" required error={errors.name}>{(fid) => <input id={fid} className="input" value={v.name} onChange={set('name')} />}</Field>
              <Field label="Country" required error={errors.country}>{(fid) => <input id={fid} className="input" value={v.country} onChange={set('country')} />}</Field>
              <Field label="Region" required>{(fid) => <select id={fid} className="input" value={v.region} onChange={set('region')}><option value="domestic">Domestic (India)</option><option value="international">International</option></select>}</Field>
              <Field label="URL slug" hint="Leave blank to generate from the name." error={errors.slug}>{(fid) => <input id={fid} className="input" value={v.slug} onChange={set('slug')} />}</Field>
              <div className="sm:col-span-2"><CheckboxGroup label="Travel categories" options={CATEGORIES} value={v.categories} onChange={set('categories')} format={catLabel} /></div>
              <Field label="Short description (cards)" className="sm:col-span-2">{(fid) => <input id={fid} className="input" maxLength={300} value={v.shortDescription} onChange={set('shortDescription')} />}</Field>
              <Field label="Overview" className="sm:col-span-2">{(fid) => <textarea id={fid} rows={5} className="input" value={v.overview} onChange={set('overview')} />}</Field>
              <Field label="Best time to visit" className="sm:col-span-2">{(fid) => <input id={fid} className="input" value={v.bestTime} onChange={set('bestTime')} />}</Field>
              <LinesInput label="Popular attractions" value={v.attractions} onChange={set('attractions')} rows={5} />
              <LinesInput label="Things to do" value={v.thingsToDo} onChange={set('thingsToDo')} rows={5} />
            </div>
          </Panel>
          <Panel title="Travel information">
            <RowsEditor value={v.travelInfo} onChange={set('travelInfo')} addLabel="Add item" newRow={() => ({ label: '', value: '' })}
              fields={[{ key: 'label', label: 'Label (e.g. Nearest airport)', span: 'sm:col-span-2' }, { key: 'value', label: 'Details', span: 'sm:col-span-4' }]} />
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Visibility and pricing">
            <div className="grid gap-4">
              <Toggle checked={v.isPublished} onChange={set('isPublished')} label="Published" />
              <Toggle checked={v.isFeatured} onChange={set('isFeatured')} label="Featured on homepage" />
              <Field label="Starting price (INR)" error={errors.startingPrice}>{(fid) => <input id={fid} type="number" min="0" className="input" value={v.startingPrice} onChange={set('startingPrice')} />}</Field>
              <Field label="Sort order" hint="Lower numbers appear first.">{(fid) => <input id={fid} type="number" className="input" value={v.sortOrder} onChange={set('sortOrder')} />}</Field>
              <Field label="Google Maps search" hint="e.g. Manali, Himachal Pradesh">{(fid) => <input id={fid} className="input" value={v.mapQuery} onChange={set('mapQuery')} />}</Field>
            </div>
          </Panel>
          <Panel title="Images">
            <div className="space-y-4">
              <ImageInput label="Cover image" required value={v.image} onChange={set('image')} error={errors.image} />
              <GalleryInput value={v.gallery} onChange={set('gallery')} />
            </div>
          </Panel>
        </div>
      </form>
    </>
  );
}
