import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CircleCheck, Headphones, MessageCircle, Send, Sparkles, Wallet } from 'lucide-react';
import Seo from '../components/Seo';
import { PageHero } from '../components/Cards';
import { Field, Spinner } from '../components/ui';
import { api } from '../services/api';
import { isEmail, isPhone, useForm } from '../hooks/useForm';
import { todayISO } from '../utils/format';

export const TRAVEL_TYPES = ['Adventure', 'Honeymoon', 'Family', 'Group', 'Weekend Getaway', 'Solo', 'Business + Leisure', 'Other'];
const BUDGETS = ['Under ₹10,000', '₹10,000 to ₹25,000', '₹25,000 to ₹50,000', '₹50,000 to ₹1,00,000', 'Above ₹1,00,000', 'Not sure yet'];

function validate(v) {
  return {
    fullName: v.fullName.trim().length < 2 && 'Please enter your full name',
    phone: !isPhone(v.phone) && 'Enter a valid 10-digit mobile number',
    email: !isEmail(v.email) && 'Enter a valid email address',
    destination: !v.destination.trim() && 'Where would you like to go?',
    departureCity: !v.departureCity.trim() && 'Enter your departure city',
    travelDate: (!v.travelDate && 'Choose a travel date') || (v.travelDate < todayISO() && 'Choose a future date'),
    returnDate: (!v.returnDate && 'Choose a return date') || (v.returnDate < v.travelDate && 'Return must be after travel date'),
    adults: !(Number(v.adults) >= 1) && 'At least 1 adult',
    children: Number(v.children) < 0 && 'Cannot be negative',
    budget: !v.budget && 'Choose a budget',
    travelType: !v.travelType && 'Choose a travel type',
  };
}

export default function TripPlanner() {
  const [params] = useSearchParams();
  const [result, setResult] = useState(null);
  const form = useForm(
    { fullName: '', phone: '', email: '', destination: params.get('destination') || '', departureCity: '', travelDate: '', returnDate: '', adults: '2', children: '0', budget: '', travelType: '', message: '' },
    validate,
  );
  const { bind, errors, values } = form;

  const submit = (e) => {
    e.preventDefault();
    form.run(async (v) => {
      const d = await api.post('/enquiries/custom', { ...v, adults: Number(v.adults), children: Number(v.children) || 0 });
      setResult(d);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  return (
    <>
      <Seo title="Custom Trip Planner: Customised Holiday Packages" description="Tell us where you want to go, your dates and budget. Tripnexa travel experts will design a customised holiday package just for you." />
      <PageHero eyebrow="Custom trip planner" title="Plan a trip made just for you" subtitle="Share a few details and a Tripnexa travel expert will send a personalised itinerary and quote, usually within one working day." image="https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1800&q=70" />

      <section className="container-x grid gap-8 py-12 lg:grid-cols-3 lg:py-16">
        <aside className="order-2 space-y-4 lg:order-1">
          {[
            [Sparkles, 'Fully personalised', 'Pick your hotels, pace and experiences. Nothing is fixed.'],
            [Wallet, 'Built around your budget', 'We find the best value for what you want to spend.'],
            [Headphones, 'One dedicated expert', 'The same consultant helps you from first call to return.'],
          ].map(([Icon, t, s]) => (
            <div key={t} className="card flex gap-4 p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky/10 text-sky-600"><Icon className="h-5 w-5" /></span>
              <div><h2 className="font-bold">{t}</h2><p className="mt-0.5 text-sm text-slate-600">{s}</p></div>
            </div>
          ))}
        </aside>

        <div className="order-1 lg:order-2 lg:col-span-2">
          <div className="card p-5 sm:p-8">
            {result ? (
              <div className="py-6 text-center" role="status">
                <CircleCheck className="mx-auto h-16 w-16 text-emerald-500" />
                <h2 className="mt-4 text-2xl font-extrabold">Request received!</h2>
                <p className="mx-auto mt-2 max-w-md text-slate-600">{result.message}</p>
                <p className="mt-2 text-sm text-slate-500">Your reference number is <strong className="text-navy">#{result.enquiry.id}</strong>.</p>
                <div className="mx-auto mt-6 grid max-w-sm gap-2">
                  {result.whatsappUrl && (
                    <a href={result.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white hover:bg-[#1fb857]">
                      <MessageCircle className="h-4 w-4" /> Continue on WhatsApp
                    </a>
                  )}
                  <button type="button" className="btn-outline" onClick={() => { setResult(null); form.setStatus('idle'); form.setValues((v) => ({ ...v, destination: '', message: '' })); }}>Plan another trip</button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="space-y-6">
                <fieldset className="space-y-4">
                  <legend className="mb-1 text-lg font-bold text-navy">Your details</legend>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Full name" required error={errors.fullName}>{(id) => <input id={id} autoComplete="name" {...bind('fullName')} />}</Field>
                    <Field label="Mobile number" required error={errors.phone}>{(id) => <input id={id} type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" {...bind('phone')} />}</Field>
                    <Field label="Email address" required error={errors.email}>{(id) => <input id={id} type="email" inputMode="email" autoComplete="email" {...bind('email')} />}</Field>
                  </div>
                </fieldset>
                <fieldset className="space-y-4">
                  <legend className="mb-1 text-lg font-bold text-navy">Your trip</legend>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Destination" required error={errors.destination}>{(id) => <input id={id} placeholder="e.g. Bali, Kashmir or Europe" {...bind('destination')} />}</Field>
                    <Field label="Departure city" required error={errors.departureCity}>{(id) => <input id={id} autoComplete="address-level2" placeholder="e.g. Mumbai" {...bind('departureCity')} />}</Field>
                    <Field label="Travel date" required error={errors.travelDate}>{(id) => <input id={id} type="date" min={todayISO()} {...bind('travelDate')} />}</Field>
                    <Field label="Return date" required error={errors.returnDate}>{(id) => <input id={id} type="date" min={values.travelDate || todayISO()} {...bind('returnDate')} />}</Field>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <Field label="Adults" required error={errors.adults}>{(id) => <input id={id} type="number" min="1" max="50" inputMode="numeric" {...bind('adults')} />}</Field>
                    <Field label="Children" error={errors.children}>{(id) => <input id={id} type="number" min="0" max="50" inputMode="numeric" {...bind('children')} />}</Field>
                    <Field label="Budget per person" required error={errors.budget} className="col-span-2">
                      {(id) => (
                        <select id={id} {...bind('budget')}>
                          <option value="">Select budget</option>
                          {BUDGETS.map((b) => <option key={b}>{b}</option>)}
                        </select>
                      )}
                    </Field>
                  </div>
                  <div>
                    <p className="label">Travel type <span className="text-accent">*</span></p>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Travel type">
                      {TRAVEL_TYPES.map((t) => (
                        <button key={t} type="button" name="travelType" role="radio" aria-checked={values.travelType === t} onClick={() => form.set('travelType')(t)}
                          className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${values.travelType === t ? 'border-navy bg-navy text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                    {errors.travelType && <p className="mt-1 text-xs font-medium text-red-600">{errors.travelType}</p>}
                  </div>
                  <Field label="Special requirements">{(id) => <textarea id={id} rows={4} placeholder="Hotel category, dietary needs, celebrations, accessibility…" {...bind('message')} />}</Field>
                </fieldset>

                {form.status === 'error' && form.message && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">{form.message}</p>}
                <button type="submit" className="btn-primary w-full text-base sm:w-auto sm:px-10" disabled={form.status === 'submitting'}>
                  {form.status === 'submitting' ? <Spinner /> : <Send className="h-4 w-4" />} Get my custom itinerary
                </button>
                <p className="text-xs text-slate-500">By submitting you agree to be contacted about your trip. We never share your details.</p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
