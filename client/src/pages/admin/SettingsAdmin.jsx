import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { adminApi, ImageInput, PageHeader, Panel, RowsEditor, Toggle } from '../../components/admin/AdminUI';
import { ErrorState, PageLoader, Spinner } from '../../components/ui';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';

const TABS = [
  ['brand', 'Brand & homepage'],
  ['about', 'About page'],
  ['contact', 'Contact & WhatsApp'],
  ['social', 'Social media'],
  ['payments', 'Payments'],
  ['seo', 'SEO'],
  ['policies', 'Policies'],
];

function Input({ label, value, onChange, textarea, rows = 3, hint, type = 'text' }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {textarea ? <textarea className="input" rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} /> : <input type={type} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export default function SettingsAdmin() {
  const toast = useToast();
  const { setSettings } = useSettings();
  const { data, error, reload } = useApi('/admin/settings', { auth: true });
  const [s, setS] = useState(null);
  const [tab, setTab] = useState('brand');
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data) setS(data.settings); }, [data]);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!s) return <PageLoader />;

  const f = (section, key) => ({ value: s[section]?.[key], onChange: (val) => setS((p) => ({ ...p, [section]: { ...p[section], [key]: val } })) });

  const save = async () => {
    setSaving(true);
    try {
      const d = await adminApi.put('/settings', { settings: s });
      setS(d.settings);
      setSettings(d.settings);
      toast('Website settings saved. Changes are live.');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Website settings" subtitle="Everything visitors see: texts, contact details, WhatsApp number, social links, SEO and policies."
        actions={<button type="button" className="btn-primary" onClick={save} disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save changes</button>} />

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-card scrollbar-none" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-10 shrink-0 rounded-xl px-4 text-sm font-semibold ${tab === k ? 'bg-navy text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{l}</button>
        ))}
      </div>

      {tab === 'brand' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Brand">
            <div className="space-y-4">
              <Input label="Brand name" {...f('brand', 'name')} />
              <Input label="Tagline" {...f('brand', 'tagline')} />
              <Input label="Short company description (footer)" textarea {...f('brand', 'about')} />
              <ImageInput label="Logo (optional, replaces the default logo)" {...f('brand', 'logoUrl')} />
            </div>
          </Panel>
          <Panel title="Homepage hero">
            <div className="space-y-4">
              <Input label="Main heading" {...f('hero', 'heading')} />
              <Input label="Supporting text" textarea {...f('hero', 'subheading')} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Primary button" {...f('hero', 'primaryCtaLabel')} />
                <Input label="Secondary button" {...f('hero', 'secondaryCtaLabel')} />
              </div>
              <p className="text-xs text-slate-500">Change the hero background image under Banners.</p>
            </div>
          </Panel>
          <Panel title="Homepage sections" className="lg:col-span-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Destinations title" {...f('home', 'destinationsTitle')} />
              <Input label="Destinations subtitle" {...f('home', 'destinationsSubtitle')} />
              <Input label="Packages title" {...f('home', 'packagesTitle')} />
              <Input label="Packages subtitle" {...f('home', 'packagesSubtitle')} />
              <Input label="Why choose us title" {...f('home', 'whyTitle')} />
              <Input label="Experiences title" {...f('home', 'experiencesTitle')} />
              <Input label="Testimonials title" {...f('home', 'testimonialsTitle')} />
              <Input label="Newsletter title" {...f('home', 'newsletterTitle')} />
              <div className="sm:col-span-2"><Input label="Newsletter subtitle" {...f('home', 'newsletterSubtitle')} /></div>
              <div className="sm:col-span-2">
                <RowsEditor label="Hero stats (up to 6)" value={s.home.stats || []} onChange={(val) => setS((p) => ({ ...p, home: { ...p.home, stats: val.slice(0, 6) } }))} addLabel="Add stat"
                  newRow={() => ({ value: '', label: '' })} fields={[{ key: 'value', label: 'Value (e.g. 40+)', span: 'sm:col-span-2' }, { key: 'label', label: 'Label', span: 'sm:col-span-4' }]} />
              </div>
            </div>
          </Panel>
        </div>
      )}

      {tab === 'about' && (
        <Panel title="About Us page">
          <div className="space-y-4">
            <Input label="Introduction" textarea {...f('about', 'intro')} />
            <Input label="Our story" textarea rows={4} {...f('about', 'story')} />
            <Input label="Mission" textarea {...f('about', 'mission')} />
            <Input label="Vision" textarea {...f('about', 'vision')} />
          </div>
        </Panel>
      )}

      {tab === 'contact' && (
        <Panel title="Contact details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Company email" type="email" hint="Also receives enquiry notifications unless ADMIN_NOTIFY_EMAIL is set on the server." {...f('contact', 'email')} />
            <Input label="Business phone" {...f('contact', 'phone')} />
            <Input label="WhatsApp number" hint="Country code + number, digits only. e.g. 919876543210" {...f('contact', 'whatsapp')} />
            <Input label="Business hours" {...f('contact', 'hours')} />
            <div className="sm:col-span-2"><Input label="Office address" textarea rows={2} {...f('contact', 'address')} /></div>
            <div className="sm:col-span-2"><Input label="Google Maps location" hint="Address or place name shown on the Contact page map." {...f('contact', 'mapQuery')} /></div>
          </div>
        </Panel>
      )}

      {tab === 'social' && (
        <Panel title="Social media links">
          <div className="grid gap-4 sm:grid-cols-2">
            {['instagram', 'facebook', 'youtube', 'x', 'linkedin'].map((k) => <Input key={k} label={k === 'x' ? 'X (Twitter)' : k[0].toUpperCase() + k.slice(1)} hint="Leave blank to hide" {...f('social', k)} />)}
          </div>
        </Panel>
      )}

      {tab === 'payments' && (
        <Panel title="Online payments (Razorpay)">
          <div className="space-y-4">
            <Toggle checked={s.payments.enabled !== false} onChange={(val) => setS((p) => ({ ...p, payments: { ...p.payments, enabled: val } }))} label="Allow customers to pay a booking advance online" />
            <Input label="Note shown above the payment button" textarea {...f('payments', 'note')} />
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Razorpay keys and the advance percentage are set on the server in <code>server/.env</code> (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, BOOKING_ADVANCE_PERCENT) and are never stored in the browser. Use test keys (rzp_test_…) until you are ready to go live.
            </p>
          </div>
        </Panel>
      )}

      {tab === 'seo' && (
        <Panel title="Default SEO">
          <div className="space-y-4">
            <Input label="Default page title" hint="Used on the homepage. Around 60 characters." {...f('seo', 'defaultTitle')} />
            <Input label="Default meta description" textarea hint="Around 155 characters." {...f('seo', 'defaultDescription')} />
            <ImageInput label="Default social sharing image" {...f('seo', 'ogImage')} />
          </div>
        </Panel>
      )}

      {tab === 'policies' && (
        <Panel title="Legal pages">
          <div className="space-y-4">
            <Input label="Privacy Policy" textarea rows={8} hint="Separate paragraphs with a blank line." {...f('policies', 'privacy')} />
            <Input label="Terms and Conditions" textarea rows={8} {...f('policies', 'terms')} />
            <Input label="Cancellation and Refund Policy" textarea rows={8} {...f('policies', 'cancellation')} />
          </div>
        </Panel>
      )}
    </>
  );
}
