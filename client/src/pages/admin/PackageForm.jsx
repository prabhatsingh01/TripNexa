import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import {
  adminApi, CheckboxGroup, GalleryInput, ImageInput, LinesInput, PageHeader, Panel, RowsEditor, Toggle,
} from '../../components/admin/AdminUI';
import { ErrorState, Field, PageLoader, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { catLabel } from '../../utils/format';

const CATEGORIES = ['adventure', 'family', 'honeymoon', 'group', 'weekend', 'hill-station', 'beach', 'religious', 'culture', 'luxury'];
const EMPTY = {
  title: '', slug: '', destinationId: '', destinationName: '', region: 'domestic', categories: [], durationDays: 4, durationNights: 3,
  price: '', originalPrice: '', image: '', gallery: [], overview: '', highlights: [], itinerary: [], hotels: [], meals: '', transport: '',
  activities: [], inclusions: [], exclusions: [], importantInfo: [], visaInfo: '', faqs: [], isFeatured: false, isPublished: true,
};

export default function PackageForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToast();
  const existing = useApi(isNew ? null : `/admin/packages/${id}`, { auth: true, skip: isNew });
  const dests = useApi('/admin/destinations', { auth: true });
  const [v, setV] = useState(isNew ? EMPTY : null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing.data) {
      const p = existing.data.item;
      setV({ ...EMPTY, ...p, destinationId: p.destinationId || '', originalPrice: p.originalPrice ?? '' });
    }
  }, [existing.data]);

  if (existing.error) return <ErrorState error={existing.error} />;
  if (!v) return <PageLoader />;
  const set = (k) => (val) => setV((s) => ({ ...s, [k]: val?.target ? val.target.value : val }));

  const pickDestination = (destId) => {
    const d = dests.data?.items.find((x) => String(x.id) === String(destId));
    setV((s) => ({ ...s, destinationId: destId, ...(d && { region: d.region, destinationName: `${d.name}, ${d.country}` }) }));
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = {
      ...v,
      destinationId: v.destinationId ? Number(v.destinationId) : null,
      durationDays: Number(v.durationDays),
      durationNights: Number(v.durationNights),
      price: v.price === '' ? '' : Number(v.price),
      originalPrice: v.originalPrice === '' ? null : Number(v.originalPrice),
      itinerary: v.itinerary.map((d, i) => ({ ...d, day: i + 1 })),
    };
    ['id', 'createdAt', 'updatedAt', 'destinationSlug', 'destinationLabel', 'destinationCountry'].forEach((k) => delete body[k]);
    try {
      const d = isNew ? await adminApi.post('/packages', body) : await adminApi.put(`/packages/${id}`, body);
      toast(isNew ? 'Package created' : 'Package saved');
      if (isNew) navigate(`/admin/packages/${d.item.id}`, { replace: true });
      else setV((s) => ({ ...s, slug: d.item.slug }));
    } catch (err) {
      setErrors(err.errors || {});
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveBar = (
    <button type="submit" form="pkg-form" className="btn-primary" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save package</button>
  );

  return (
    <>
      <Link to="/admin/packages" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-sky-600"><ArrowLeft className="h-4 w-4" /> All packages</Link>
      <PageHeader title={isNew ? 'New package' : v.title || 'Edit package'} subtitle={!isNew && v.slug ? `/packages/${v.slug}` : 'All fields can be changed later.'} actions={saveBar} />

      <form id="pkg-form" onSubmit={save} className="grid gap-4 pb-24 lg:grid-cols-3" noValidate>
        <div className="space-y-4 lg:col-span-2">
          <Panel title="Basics">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Package title" required error={errors.title} className="sm:col-span-2">{(fid) => <input id={fid} className="input" value={v.title} onChange={set('title')} />}</Field>
              <Field label="Destination" required error={errors.destinationId}>
                {(fid) => (
                  <select id={fid} className="input" value={v.destinationId} onChange={(e) => pickDestination(e.target.value)}>
                    <option value="">Select destination</option>
                    {dests.data?.items.map((d) => <option key={d.id} value={d.id}>{d.name}, {d.country}</option>)}
                  </select>
                )}
              </Field>
              <Field label="Destination label shown on cards" hint="Filled automatically from the destination.">{(fid) => <input id={fid} className="input" value={v.destinationName} onChange={set('destinationName')} />}</Field>
              <Field label="Region" required>{(fid) => (
                <select id={fid} className="input" value={v.region} onChange={set('region')}><option value="domestic">Domestic</option><option value="international">International</option></select>
              )}</Field>
              <Field label="URL slug" hint="Leave blank to generate from the title." error={errors.slug}>{(fid) => <input id={fid} className="input" value={v.slug} onChange={set('slug')} />}</Field>
              <Field label="Days" required error={errors.durationDays}>{(fid) => <input id={fid} type="number" min="1" className="input" value={v.durationDays} onChange={set('durationDays')} />}</Field>
              <Field label="Nights" required error={errors.durationNights}>{(fid) => <input id={fid} type="number" min="0" className="input" value={v.durationNights} onChange={set('durationNights')} />}</Field>
              <div className="sm:col-span-2"><CheckboxGroup label="Categories" options={CATEGORIES} value={v.categories} onChange={set('categories')} format={catLabel} /></div>
              <Field label="Overview" className="sm:col-span-2">{(fid) => <textarea id={fid} rows={4} className="input" value={v.overview} onChange={set('overview')} />}</Field>
              <div className="sm:col-span-2"><LinesInput label="Highlights" value={v.highlights} onChange={set('highlights')} /></div>
            </div>
          </Panel>

          <Panel title="Day-wise itinerary">
            <RowsEditor value={v.itinerary} onChange={set('itinerary')} addLabel="Add day" newRow={(n) => ({ day: n + 1, title: '', description: '' })}
              fields={[{ key: 'title', label: 'Title' }, { key: 'description', label: 'Description', type: 'textarea' }]} />
          </Panel>

          <Panel title="Hotels, meals, transport and activities">
            <RowsEditor value={v.hotels} onChange={set('hotels')} addLabel="Add hotel" newRow={() => ({ name: '', city: '', nights: 1, category: '3 Star' })}
              fields={[{ key: 'city', label: 'City', span: 'sm:col-span-2' }, { key: 'name', label: 'Hotel', span: 'sm:col-span-2' }, { key: 'category', label: 'Category', span: 'sm:col-span-1' }, { key: 'nights', label: 'Nights', type: 'number', span: 'sm:col-span-1' }]} />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Meals">{(fid) => <input id={fid} className="input" value={v.meals} onChange={set('meals')} />}</Field>
              <Field label="Transportation">{(fid) => <input id={fid} className="input" value={v.transport} onChange={set('transport')} />}</Field>
              <div className="sm:col-span-2"><LinesInput label="Activities" value={v.activities} onChange={set('activities')} rows={3} /></div>
            </div>
          </Panel>

          <Panel title="Inclusions, exclusions and information">
            <div className="grid gap-4 sm:grid-cols-2">
              <LinesInput label="Inclusions" value={v.inclusions} onChange={set('inclusions')} rows={6} />
              <LinesInput label="Exclusions" value={v.exclusions} onChange={set('exclusions')} rows={6} />
              <div className="sm:col-span-2"><LinesInput label="Important information" value={v.importantInfo} onChange={set('importantInfo')} /></div>
              <Field label="Visa information" className="sm:col-span-2" hint="Never promise visa approval. Link to official sources where possible.">{(fid) => <textarea id={fid} rows={3} className="input" value={v.visaInfo} onChange={set('visaInfo')} />}</Field>
            </div>
          </Panel>

          <Panel title="FAQs">
            <RowsEditor value={v.faqs} onChange={set('faqs')} addLabel="Add FAQ" newRow={() => ({ question: '', answer: '' })}
              fields={[{ key: 'question', label: 'Question' }, { key: 'answer', label: 'Answer', type: 'textarea' }]} />
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Pricing">
            <div className="grid gap-4">
              <Field label="Starting price per person (INR)" required error={errors.price}>{(fid) => <input id={fid} type="number" min="0" className="input" value={v.price} onChange={set('price')} />}</Field>
              <Field label="Original price (optional)" hint="Shown struck through to highlight a discount.">{(fid) => <input id={fid} type="number" min="0" className="input" value={v.originalPrice} onChange={set('originalPrice')} />}</Field>
            </div>
          </Panel>
          <Panel title="Visibility">
            <div className="grid gap-3">
              <Toggle checked={v.isPublished} onChange={set('isPublished')} label="Published on website" />
              <Toggle checked={v.isFeatured} onChange={set('isFeatured')} label="Featured on homepage" />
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

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-7xl justify-end">{saveBar}</div>
      </div>
    </>
  );
}
