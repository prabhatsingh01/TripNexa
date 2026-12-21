import { useState } from 'react';
import { CircleCheck, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import Seo from '../components/Seo';
import { PageHero } from '../components/Cards';
import { Field, Spinner } from '../components/ui';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { isEmail, isPhone, useForm } from '../hooks/useForm';
import { mapEmbedUrl, waLink } from '../utils/format';

function validate(v) {
  return {
    fullName: v.fullName.trim().length < 2 && 'Please enter your name',
    email: !isEmail(v.email) && 'Enter a valid email address',
    phone: !isPhone(v.phone) && 'Enter a valid 10-digit mobile number',
    subject: !v.subject.trim() && 'Enter a subject',
    message: v.message.trim().length < 10 && 'Message should be at least 10 characters',
  };
}

export default function Contact() {
  const { settings } = useSettings();
  const c = settings.contact;
  const [done, setDone] = useState(null);
  const form = useForm({ fullName: '', email: '', phone: '', subject: '', message: '' }, validate);
  const { bind, errors } = form;
  const wa = waLink(c.whatsapp, `Hi ${settings.brand.name}, I have a question about a trip.`);

  const submit = (e) => {
    e.preventDefault();
    form.run(async (v) => setDone(await api.post('/enquiries/contact', v)));
  };

  const items = [
    c.phone && [Phone, 'Call us', c.phone, `tel:${c.phone.replace(/\s/g, '')}`],
    c.email && [Mail, 'Email', c.email, `mailto:${c.email}`],
    wa && [MessageCircle, 'WhatsApp', 'Chat with a travel expert', wa],
    c.address && [MapPin, 'Office', c.address],
    c.hours && [Clock, 'Hours', c.hours],
  ].filter(Boolean);

  return (
    <>
      <Seo
        title="Contact Us"
        description={`Get in touch with ${settings.brand.name} for tour packages, custom holidays and group trips. Call, email or chat on WhatsApp.`}
        schema={{ '@context': 'https://schema.org', '@type': 'ContactPage', mainEntity: { '@type': 'TravelAgency', name: settings.brand.name, telephone: c.phone, email: c.email, address: c.address } }}
      />
      <PageHero eyebrow="Contact us" title="We'd love to hear from you" subtitle="Questions about a package, a custom trip or a booking? Our team usually replies within a few hours." image="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1800&q=70" />

      <section className="container-x grid gap-8 py-12 lg:grid-cols-5 lg:py-16">
        <div className="space-y-3 lg:col-span-2">
          {items.map(([Icon, label, value, href]) => {
            const inner = (
              <>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky/10 text-sky-600"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0"><span className="block text-xs font-semibold text-slate-500 uppercase">{label}</span><span className="block font-semibold break-words text-navy">{value}</span></span>
              </>
            );
            return href ? (
              <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="card flex items-center gap-4 p-4 transition hover:shadow-lift">{inner}</a>
            ) : (
              <div key={label} className="card flex items-center gap-4 p-4">{inner}</div>
            );
          })}
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white hover:bg-[#1fb857]"><MessageCircle className="h-4 w-4" /> Message us on WhatsApp</a>}
        </div>

        <div className="card p-5 sm:p-8 lg:col-span-3">
          {done ? (
            <div className="py-8 text-center" role="status">
              <CircleCheck className="mx-auto h-14 w-14 text-emerald-500" />
              <h2 className="mt-3 text-2xl font-extrabold">Message sent</h2>
              <p className="mt-2 text-slate-600">{done.message}</p>
              <div className="mx-auto mt-6 grid max-w-xs gap-2">
                {done.whatsappUrl && <a href={done.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white"><MessageCircle className="h-4 w-4" /> Continue on WhatsApp</a>}
                <button type="button" className="btn-outline" onClick={() => { setDone(null); form.setStatus('idle'); form.setValues({ fullName: '', email: '', phone: '', subject: '', message: '' }); }}>Send another message</button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              <h2 className="text-xl font-extrabold">Send us a message</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" required error={errors.fullName}>{(id) => <input id={id} autoComplete="name" {...bind('fullName')} />}</Field>
                <Field label="Email" required error={errors.email}>{(id) => <input id={id} type="email" inputMode="email" autoComplete="email" {...bind('email')} />}</Field>
                <Field label="Mobile number" required error={errors.phone}>{(id) => <input id={id} type="tel" inputMode="tel" autoComplete="tel" {...bind('phone')} />}</Field>
                <Field label="Subject" required error={errors.subject}>{(id) => <input id={id} {...bind('subject')} />}</Field>
              </div>
              <Field label="Message" required error={errors.message}>{(id) => <textarea id={id} rows={5} {...bind('message')} />}</Field>
              {form.status === 'error' && form.message && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">{form.message}</p>}
              <button type="submit" className="btn-primary w-full sm:w-auto sm:px-10" disabled={form.status === 'submitting'}>
                {form.status === 'submitting' ? <Spinner /> : <Send className="h-4 w-4" />} Send message
              </button>
            </form>
          )}
        </div>
      </section>

      {c.mapQuery && (
        <section className="container-x pb-16">
          <iframe title={`${settings.brand.name} office location`} src={mapEmbedUrl(c.mapQuery)} className="h-80 w-full rounded-3xl border-0 shadow-card sm:h-[420px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </section>
      )}
    </>
  );
}
