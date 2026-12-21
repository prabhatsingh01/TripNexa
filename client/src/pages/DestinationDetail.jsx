import { Link, useParams } from 'react-router-dom';
import { CalendarDays, Camera, Check, Info, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import Seo from '../components/Seo';
import Gallery from '../components/Gallery';
import { PackageCard } from '../components/Cards';
import { ErrorState, Img, PageLoader, Reveal } from '../components/ui';
import { useSettings } from '../context/SettingsContext';
import { useApi } from '../hooks/useApi';
import { catLabel, formatINR, mapEmbedUrl, waLink } from '../utils/format';
import NotFound from './NotFound';

export default function DestinationDetail() {
  const { slug } = useParams();
  const { settings } = useSettings();
  const { data, loading, error, reload } = useApi(`/destinations/${encodeURIComponent(slug)}`);

  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="container-x py-32"><ErrorState error={error} onRetry={reload} /></div>;
  if (loading || !data) return <div className="pt-24"><PageLoader /></div>;

  const d = data.item;
  const packages = data.packages;
  const wa = waLink(settings.contact.whatsapp, `Hi ${settings.brand.name}, I'm interested in a trip to ${d.name}. Can you help me plan it?`);

  return (
    <>
      <Seo
        title={`${d.name} Tour Packages, Best Time to Visit and Things to Do`}
        description={`${d.shortDescription} Explore ${d.name} tour packages from ${formatINR(d.startingPrice)} per person.`}
        image={d.image}
        schema={{
          '@context': 'https://schema.org',
          '@type': 'TouristDestination',
          name: d.name,
          description: d.overview || d.shortDescription,
          image: d.gallery?.length ? d.gallery : [d.image],
          address: { '@type': 'PostalAddress', addressCountry: d.country },
          touristType: (d.categories || []).map(catLabel),
        }}
      />

      <section className="relative isolate flex min-h-[70svh] items-end overflow-hidden pt-24 pb-10 sm:pb-14">
        <Img src={d.image} alt={`${d.name}, ${d.country}`} eager width={2000} sizes="100vw" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/40 to-navy/30" />
        <div className="container-x">
          <nav aria-label="Breadcrumb" className="mb-3 text-sm text-white/80">
            <Link to="/" className="hover:text-white">Home</Link> / <Link to="/destinations" className="hover:text-white">Destinations</Link> / <span className="text-white">{d.name}</span>
          </nav>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-sky"><MapPin className="h-4 w-4" /> {d.country}</p>
          <h1 className="mt-2 text-4xl font-extrabold text-white sm:text-6xl">{d.name}</h1>
          <p className="mt-3 max-w-2xl text-lg text-slate-200">{d.shortDescription}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {packages.length > 0 && <a href="#packages" className="btn-primary">View {packages.length} package{packages.length > 1 ? 's' : ''}</a>}
            <Link to={`/plan-your-trip?destination=${encodeURIComponent(d.name)}`} className="btn-ghost-light">Plan a custom trip</Link>
          </div>
        </div>
      </section>

      <div className="container-x grid gap-10 py-12 lg:grid-cols-3 lg:py-16">
        <div className="space-y-12 lg:col-span-2">
          <Reveal as="section">
            <h2 className="text-2xl font-extrabold sm:text-3xl">Overview</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-700">{d.overview}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(d.categories || []).map((c) => <span key={c} className="chip">{catLabel(c)}</span>)}
            </div>
          </Reveal>

          {d.attractions?.length > 0 && (
            <Reveal as="section">
              <h2 className="text-2xl font-extrabold sm:text-3xl">Popular attractions</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {d.attractions.map((a) => (
                  <li key={a} className="card flex items-center gap-3 p-4 font-semibold text-navy"><MapPin className="h-5 w-5 shrink-0 text-accent" /> {a}</li>
                ))}
              </ul>
            </Reveal>
          )}

          {d.thingsToDo?.length > 0 && (
            <Reveal as="section">
              <h2 className="text-2xl font-extrabold sm:text-3xl">Things to do</h2>
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {d.thingsToDo.map((t) => (
                  <li key={t} className="flex gap-3 text-slate-700"><Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" /> {t}</li>
                ))}
              </ul>
            </Reveal>
          )}

          {d.gallery?.length > 0 && (
            <Reveal as="section">
              <h2 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl"><Camera className="h-6 w-6 text-accent" /> Photo gallery</h2>
              <div className="mt-5"><Gallery images={d.gallery} alt={d.name} /></div>
            </Reveal>
          )}

          {d.mapQuery && (
            <Reveal as="section">
              <h2 className="text-2xl font-extrabold sm:text-3xl">On the map</h2>
              <iframe title={`Map of ${d.name}`} src={mapEmbedUrl(d.mapQuery)} className="mt-5 h-72 w-full rounded-2xl border-0 sm:h-96" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </Reveal>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <p className="text-xs font-semibold text-slate-500 uppercase">Packages from</p>
            <p className="text-3xl font-extrabold text-navy">{formatINR(d.startingPrice)}</p>
            <p className="text-xs text-slate-500">per person, indicative</p>
            <div className="mt-5 flex gap-3 rounded-2xl bg-sky/10 p-4">
              <CalendarDays className="h-5 w-5 shrink-0 text-sky-600" />
              <div>
                <p className="text-sm font-bold text-navy">Best time to visit</p>
                <p className="text-sm text-slate-600">{d.bestTime}</p>
              </div>
            </div>
            <div className="mt-5 grid gap-2">
              <Link to={`/plan-your-trip?destination=${encodeURIComponent(d.name)}`} className="btn-primary w-full">Send an enquiry</Link>
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline w-full"><MessageCircle className="h-4 w-4" /> Ask on WhatsApp</a>}
            </div>
          </div>
          {d.travelInfo?.length > 0 && (
            <div className="card p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold"><Info className="h-5 w-5 text-sky-600" /> Travel information</h2>
              <dl className="mt-4 space-y-4 text-sm">
                {d.travelInfo.map((t) => (
                  <div key={t.label}>
                    <dt className="font-semibold text-navy">{t.label}</dt>
                    <dd className="mt-0.5 text-slate-600">{t.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </aside>
      </div>

      <section id="packages" className="scroll-mt-24 bg-white py-14 sm:py-20">
        <div className="container-x">
          <h2 className="text-2xl font-extrabold sm:text-3xl">{d.name} tour packages</h2>
          {packages.length ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((p, i) => <PackageCard key={p.id} p={p} index={i} />)}
            </div>
          ) : (
            <div className="card mt-6 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-slate-600"><Check className="mr-2 inline h-5 w-5 text-emerald-500" />We create {d.name} trips on request. Share your dates and budget and we will send an itinerary.</p>
              <Link to={`/plan-your-trip?destination=${encodeURIComponent(d.name)}`} className="btn-primary shrink-0">Plan my trip</Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
