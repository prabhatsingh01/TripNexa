import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bus, CalendarDays, Camera, Check, ChevronDown, Clock, FileText, Hotel, Info, MapPin, MessageCircle, Sparkles, Star, Utensils, X,
} from 'lucide-react';
import Seo from '../components/Seo';
import Gallery from '../components/Gallery';
import BookingPanel from '../components/BookingPanel';
import { PackageCard } from '../components/Cards';
import { TestimonialCard } from '../components/Testimonials';
import { ErrorState, Img, Modal, PageLoader, Reveal } from '../components/ui';
import { useSettings } from '../context/SettingsContext';
import { useApi } from '../hooks/useApi';
import { catLabel, formatINR, waLink } from '../utils/format';
import NotFound from './NotFound';

function Section({ id, title, icon: Icon, children }) {
  return (
    <Reveal as="section" className="scroll-mt-28" >
      <h2 id={id} className="flex scroll-mt-28 items-center gap-2 text-2xl font-extrabold">
        {Icon && <Icon className="h-6 w-6 text-accent" />} {title}
      </h2>
      <div className="mt-5">{children}</div>
    </Reveal>
  );
}

function Itinerary({ days = [] }) {
  const [open, setOpen] = useState(0);
  return (
    <ol className="relative space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[19px] before:w-0.5 before:bg-sky/20">
      {days.map((d, i) => (
        <li key={i} className="relative pl-12">
          <span className="absolute top-3 left-0 grid h-10 w-10 place-items-center rounded-full bg-navy text-xs font-bold text-white ring-4 ring-cloud">D{d.day || i + 1}</span>
          <div className="card overflow-hidden">
            <button type="button" className="flex w-full items-center justify-between gap-3 p-4 text-left" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              <span className="font-bold text-navy">Day {d.day || i + 1}: {d.title}</span>
              <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition ${open === i ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                  <p className="px-4 pb-4 text-slate-600">{d.description}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Faqs({ faqs = [] }) {
  const [open, setOpen] = useState(-1);
  return (
    <div className="divide-y divide-slate-100 rounded-2xl bg-white shadow-card">
      {faqs.map((f, i) => (
        <div key={i}>
          <button type="button" className="flex w-full items-center justify-between gap-3 p-5 text-left font-semibold text-navy" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
            {f.question}
            <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition ${open === i ? 'rotate-180' : ''}`} />
          </button>
          {open === i && <p className="px-5 pb-5 text-slate-600">{f.answer}</p>}
        </div>
      ))}
    </div>
  );
}

export default function PackageDetail() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const { settings } = useSettings();
  const { data, loading, error, reload } = useApi(`/packages/${encodeURIComponent(slug)}`);
  const [bookOpen, setBookOpen] = useState(false);

  useEffect(() => {
    if (params.get('book') === '1' && data) {
      setBookOpen(true);
      params.delete('book');
      setParams(params, { replace: true });
    }
  }, [params, data, setParams]);

  const p = data?.item;
  useEffect(() => {
    if (p) window.__tnxWhatsAppText = `Hi ${settings.brand.name}, I'm interested in the "${p.title}" package (${p.durationDays}D/${p.durationNights}N, ${p.destinationName}). Please share availability and the final price.`;
    return () => { window.__tnxWhatsAppText = null; };
  }, [p, settings.brand.name]);

  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="container-x py-32"><ErrorState error={error} onRetry={reload} /></div>;
  if (loading || !data) return <div className="pt-24"><PageLoader /></div>;

  const wa = waLink(settings.contact.whatsapp, window.__tnxWhatsAppText || `Hi, I'm interested in ${p.title}`);
  const reviews = data.reviews || [];
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const nav = [
    ['overview', 'Overview'], ['itinerary', 'Itinerary'], ['stay', 'Hotels & meals'], ['inclusions', 'Inclusions'],
    ['info', 'Good to know'], ['faqs', 'FAQs'], reviews.length ? ['reviews', 'Reviews'] : null, ['book', 'Book'],
  ].filter(Boolean);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: p.title,
    description: p.overview,
    image: p.gallery?.length ? p.gallery : [p.image],
    touristType: (p.categories || []).map(catLabel),
    itinerary: { '@type': 'ItemList', itemListElement: (p.itinerary || []).map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: `Day ${d.day}: ${d.title}`, description: d.description })) },
    offers: { '@type': 'Offer', price: p.price, priceCurrency: 'INR', availability: 'https://schema.org/InStock', url: window.location.href },
    provider: { '@type': 'TravelAgency', name: settings.brand.name },
  };

  return (
    <>
      <Seo title={`${p.title} (${p.durationDays}D/${p.durationNights}N) from ${formatINR(p.price)}`} description={p.overview} image={p.image} type="product" schema={schema} />

      <section className="relative isolate flex min-h-[62svh] items-end overflow-hidden pt-24 pb-10">
        <Img src={p.image} alt={p.title} eager width={2000} sizes="100vw" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/50 to-navy/20" />
        <div className="container-x">
          <nav aria-label="Breadcrumb" className="mb-3 text-sm text-white/80">
            <Link to="/" className="hover:text-white">Home</Link> /{' '}
            <Link to={p.region === 'domestic' ? '/domestic-trips' : '/international-trips'} className="hover:text-white capitalize">{p.region} trips</Link> / <span className="text-white">{p.title}</span>
          </nav>
          <div className="flex flex-wrap gap-2">
            {(p.categories || []).map((c) => <span key={c} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{catLabel(c)}</span>)}
          </div>
          <h1 className="mt-3 max-w-4xl text-3xl font-extrabold text-white sm:text-5xl">{p.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-200">
            <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-sky" /> {p.destinationName}</span>
            <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-sky" /> {p.durationDays} Days / {p.durationNights} Nights</span>
            {avg && <span className="flex items-center gap-1.5"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {avg.toFixed(1)} ({reviews.length} review{reviews.length > 1 ? 's' : ''})</span>}
          </div>
        </div>
      </section>

      <div className="sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur lg:top-[72px]">
        <nav className="container-x flex gap-1 overflow-x-auto py-2 scrollbar-none" aria-label="Package sections">
          {nav.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-navy">{label}</a>
          ))}
        </nav>
      </div>

      <div className="container-x grid gap-10 py-10 pb-28 lg:grid-cols-3 lg:pb-16">
        <div className="min-w-0 space-y-14 lg:col-span-2">
          <Section id="overview" title="Overview">
            <p className="text-lg leading-relaxed text-slate-700">{p.overview}</p>
            {p.highlights?.length > 0 && (
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {p.highlights.map((h) => <li key={h} className="flex gap-3 rounded-2xl bg-sky/10 p-4 font-semibold text-navy"><Sparkles className="h-5 w-5 shrink-0 text-sky-600" /> {h}</li>)}
              </ul>
            )}
            {p.gallery?.length > 0 && <div className="mt-6"><Gallery images={p.gallery} alt={p.title} /></div>}
          </Section>

          {p.itinerary?.length > 0 && (
            <Section id="itinerary" title="Day-wise itinerary" icon={CalendarDays}>
              <Itinerary days={p.itinerary} />
            </Section>
          )}

          <Section id="stay" title="Hotels, meals and transport" icon={Hotel}>
            {p.hotels?.length > 0 && (
              <div className="overflow-hidden rounded-2xl bg-white shadow-card">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                    <tr><th className="px-4 py-3">City</th><th className="px-4 py-3">Hotel</th><th className="hidden px-4 py-3 sm:table-cell">Category</th><th className="px-4 py-3 text-right">Nights</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {p.hotels.map((h, i) => (
                      <tr key={i}>
                        <td className="px-4 py-3 font-semibold text-navy">{h.city}</td>
                        <td className="px-4 py-3">{h.name}<span className="block text-xs text-slate-500 sm:hidden">{h.category}</span></td>
                        <td className="hidden px-4 py-3 sm:table-cell">{h.category}</td>
                        <td className="px-4 py-3 text-right">{h.nights}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[[Utensils, 'Meals', p.meals], [Bus, 'Transport', p.transport], [Camera, 'Activities', (p.activities || []).join(', ')]].filter(([, , v]) => v).map(([Icon, l, v]) => (
                <div key={l} className="card p-4">
                  <Icon className="h-5 w-5 text-accent" />
                  <p className="mt-2 text-sm font-bold text-navy">{l}</p>
                  <p className="mt-1 text-sm text-slate-600">{v}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">Hotels are indicative and may be replaced with similar-category properties subject to availability.</p>
          </Section>

          <Section id="inclusions" title="Inclusions and exclusions">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="card p-5">
                <h3 className="font-bold text-emerald-700">What's included</h3>
                <ul className="mt-3 space-y-2 text-sm">{(p.inclusions || []).map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {x}</li>)}</ul>
              </div>
              <div className="card p-5">
                <h3 className="font-bold text-rose-700">Not included</h3>
                <ul className="mt-3 space-y-2 text-sm">{(p.exclusions || []).map((x) => <li key={x} className="flex gap-2"><X className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" /> {x}</li>)}</ul>
              </div>
            </div>
          </Section>

          <Section id="info" title="Important information" icon={Info}>
            <ul className="space-y-2.5 text-slate-700">{(p.importantInfo || []).map((x) => <li key={x} className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{x}</li>)}</ul>
            {p.visaInfo && (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <h3 className="flex items-center gap-2 font-bold text-amber-900"><FileText className="h-5 w-5" /> Visa information</h3>
                <p className="mt-2 text-sm text-amber-900/90">{p.visaInfo}</p>
              </div>
            )}
          </Section>

          {p.faqs?.length > 0 && <Section id="faqs" title="Frequently asked questions"><Faqs faqs={p.faqs} /></Section>}

          {reviews.length > 0 && (
            <Section id="reviews" title="Customer reviews" icon={Star}>
              <div className="grid gap-4 sm:grid-cols-2">{reviews.map((t) => <TestimonialCard key={t.id} t={t} />)}</div>
            </Section>
          )}

          <Section id="book" title="Booking enquiry">
            <div className="card p-5 sm:p-7"><BookingPanel pkg={p} /></div>
          </Section>
        </div>

        <aside className="hidden lg:block">
          <div className="card sticky top-36 p-6">
            <p className="text-xs font-semibold text-slate-500 uppercase">Starting from</p>
            <p className="text-3xl font-extrabold text-navy">
              {formatINR(p.price)} {p.originalPrice > p.price && <span className="text-base font-medium text-slate-400 line-through">{formatINR(p.originalPrice)}</span>}
            </p>
            <p className="text-xs text-slate-500">per person on twin sharing (indicative)</p>
            <ul className="mt-5 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2"><Clock className="h-4 w-4 text-sky-600" /> {p.durationDays} Days / {p.durationNights} Nights</li>
              <li className="flex gap-2"><MapPin className="h-4 w-4 text-sky-600" /> {p.destinationName}</li>
              {p.meals && <li className="flex gap-2"><Utensils className="h-4 w-4 text-sky-600" /> {p.meals}</li>}
            </ul>
            <button type="button" className="btn-primary mt-6 w-full text-base" onClick={() => setBookOpen(true)}>Book Now</button>
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline mt-2 w-full"><MessageCircle className="h-4 w-4" /> Enquire on WhatsApp</a>}
            <p className="mt-4 text-center text-xs text-slate-500">Free enquiry · No hidden charges</p>
          </div>
        </aside>
      </div>

      {data.related?.length > 0 && (
        <section className="bg-white py-14">
          <div className="container-x">
            <h2 className="text-2xl font-extrabold">You may also like</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.related.map((r, i) => <PackageCard key={r.id} p={r} index={i} />)}</div>
          </div>
        </section>
      )}

      {/* Sticky mobile booking bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <p className="text-lg leading-tight font-extrabold text-navy">{formatINR(p.price)}</p>
            <p className="text-[11px] text-slate-500">per person · {p.durationDays}D/{p.durationNights}N</p>
          </div>
          <button type="button" className="btn-primary px-8" onClick={() => setBookOpen(true)}>Book Now</button>
        </div>
      </div>

      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title={`Book: ${p.title}`}>
        <BookingPanel pkg={p} compact />
      </Modal>
    </>
  );
}
