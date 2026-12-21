import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, BadgeCheck, Baby, Compass, Globe, Headphones, Heart, IndianRupee, Mountain, PartyPopper, Receipt, Sparkles, Sun, Users,
} from 'lucide-react';
import Seo from '../components/Seo';
import SearchBar from '../components/SearchBar';
import Testimonials from '../components/Testimonials';
import Newsletter from '../components/Newsletter';
import { DestinationCard, PackageCard } from '../components/Cards';
import { CardSkeletons, EmptyState, Img, Reveal, SectionHeading } from '../components/ui';
import { useSettings } from '../context/SettingsContext';
import { useApi } from '../hooks/useApi';

const HERO_FALLBACK = 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=2000&q=70';

const WHY = [
  { icon: IndianRupee, title: 'Affordable Travel Packages', text: 'Budget-friendly trips built around real value, not hidden add-ons.' },
  { icon: Sparkles, title: 'Customised Travel Plans', text: 'Change hotels, days or activities. Your trip, your way.' },
  { icon: BadgeCheck, title: 'Verified Hotels and Experiences', text: 'We only work with hotels, drivers and guides we have vetted.' },
  { icon: Headphones, title: 'Dedicated Travel Assistance', text: 'A real consultant on WhatsApp from enquiry to your return.' },
  { icon: Receipt, title: 'Transparent Pricing', text: 'Clear inclusions and exclusions on every package.' },
  { icon: Users, title: 'Memorable Group Trips', text: 'Fun, well-organised departures for friends, students and teams.' },
];

const EXPERIENCES = [
  { title: 'Adventure Trips', icon: Mountain, to: '/packages?category=adventure', image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=70' },
  { title: 'Honeymoon Packages', icon: Heart, to: '/packages?category=honeymoon', image: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=800&q=70' },
  { title: 'Family Holidays', icon: Baby, to: '/packages?category=family', image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=800&q=70' },
  { title: 'Group Trips', icon: PartyPopper, to: '/packages?category=group', image: 'https://images.unsplash.com/photo-1539635278303-d4002c07eae3?auto=format&fit=crop&w=800&q=70' },
  { title: 'Weekend Getaways', icon: Sun, to: '/packages?category=weekend', image: 'https://images.unsplash.com/photo-1614082242765-7c98ca0f3df3?auto=format&fit=crop&w=800&q=70' },
  { title: 'International Holidays', icon: Globe, to: '/international-trips', image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=70' },
];

const FILTERS = {
  type: [
    { value: '', label: 'All' },
    { value: 'domestic', label: 'Domestic' },
    { value: 'international', label: 'International' },
  ],
  category: [
    { value: '', label: 'Any style' },
    { value: 'adventure', label: 'Adventure' },
    { value: 'family', label: 'Family' },
    { value: 'honeymoon', label: 'Honeymoon' },
    { value: 'group', label: 'Group Travel' },
  ],
  budget: [
    { value: '', label: 'Any budget' },
    { value: '0-15000', label: 'Under ₹15k' },
    { value: '15000-50000', label: '₹15k to ₹50k' },
    { value: '50000-', label: '₹50k+' },
  ],
  duration: [
    { value: '', label: 'Any length' },
    { value: '1-4', label: 'Up to 4 days' },
    { value: '5-6', label: '5 to 6 days' },
    { value: '7-', label: '7+ days' },
  ],
};

function Chips({ options, value, onChange, label }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-none" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition ${value === o.value ? 'border-navy bg-navy text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function Home() {
  const { settings } = useSettings();
  const { data, loading } = useApi('/home');
  const [f, setF] = useState({ type: '', category: '', budget: '', duration: '' });

  const heroBanner = data?.banners?.find((b) => b.placement === 'hero');
  const promo = data?.banners?.find((b) => b.placement === 'promo');
  const heroImage = heroBanner?.image || HERO_FALLBACK;

  const filtered = useMemo(() => {
    const list = data?.packages || [];
    return list
      .filter((p) => !f.type || p.region === f.type)
      .filter((p) => !f.category || p.categories?.includes(f.category))
      .filter((p) => {
        if (!f.budget) return true;
        const [min, max] = f.budget.split('-').map((n) => (n ? Number(n) : null));
        return (min === null || p.price >= min) && (max === null || p.price <= max);
      })
      .filter((p) => {
        if (!f.duration) return true;
        const [min, max] = f.duration.split('-').map((n) => (n ? Number(n) : null));
        return (min === null || p.durationDays >= min) && (max === null || p.durationDays <= max);
      })
      .slice(0, 6);
  }, [data, f]);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    name: settings.brand.name,
    slogan: settings.brand.tagline,
    description: settings.seo?.defaultDescription,
    url: typeof window !== 'undefined' ? window.location.origin : undefined,
    telephone: settings.contact.phone,
    email: settings.contact.email,
    address: settings.contact.address,
    priceRange: '₹₹',
    sameAs: Object.values(settings.social || {}).filter(Boolean),
  };

  return (
    <>
      <Seo schema={schema} />

      {/* Hero */}
      <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden pt-24 pb-12">
        <motion.div className="absolute inset-0 -z-10" initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 8, ease: 'easeOut' }}>
          <Img src={heroImage} alt="" eager width={2000} sizes="100vw" className="h-full w-full object-cover" />
        </motion.div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/70 via-navy/45 to-navy/80" />
        <div className="container-x text-center">
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur sm:text-sm">
            <Compass className="h-4 w-4 text-sky" /> Affordable trips across India and the world
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.6 }} className="mx-auto max-w-4xl text-4xl leading-[1.08] font-extrabold text-white sm:text-6xl lg:text-7xl">
            {settings.hero.heading}
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }} className="mx-auto mt-5 max-w-2xl text-base text-slate-100 sm:text-xl">
            {settings.hero.subheading}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/destinations" className="btn-primary px-7 text-base">{settings.hero.primaryCtaLabel} <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/plan-your-trip" className="btn-ghost-light px-7 text-base">{settings.hero.secondaryCtaLabel}</Link>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.6 }}>
            <SearchBar destinations={data?.destinations} />
          </motion.div>
          {settings.home.stats?.length > 0 && (
            <dl className="mx-auto mt-10 grid max-w-xl grid-cols-3 gap-4 text-white">
              {settings.home.stats.map((s) => (
                <div key={s.label}>
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="text-2xl font-extrabold sm:text-3xl">{s.value}</dd>
                  <dd className="text-xs text-slate-300 sm:text-sm">{s.label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* Popular destinations */}
      <section className="container-x py-16 sm:py-24" aria-labelledby="pop-dest">
        <SectionHeading
          eyebrow="Explore"
          title={<span id="pop-dest">{settings.home.destinationsTitle || 'Popular destinations'}</span>}
          subtitle={settings.home.destinationsSubtitle}
          align="left"
          action={<Link to="/destinations" className="btn-outline shrink-0">View all destinations <ArrowRight className="h-4 w-4" /></Link>}
        />
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {loading && !data ? <CardSkeletons count={4} className="aspect-[3/4] w-[78%] shrink-0 sm:w-auto" /> : data?.destinations.map((d, i) => <DestinationCard key={d.id} d={d} index={i} className="w-[78%] shrink-0 snap-start sm:w-auto" />)}
        </div>
      </section>

      {/* Featured packages */}
      <section className="bg-white py-16 sm:py-24" aria-labelledby="feat-pkg">
        <div className="container-x">
          <SectionHeading eyebrow="Tour packages" title={<span id="feat-pkg">{settings.home.packagesTitle || 'Featured tour packages'}</span>} subtitle={settings.home.packagesSubtitle} />
          <div className="mb-8 space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-center">
              <Chips label="Trip type" options={FILTERS.type} value={f.type} onChange={(v) => setF((s) => ({ ...s, type: v }))} />
              <span className="hidden h-6 w-px bg-slate-200 lg:block" />
              <Chips label="Travel style" options={FILTERS.category} value={f.category} onChange={(v) => setF((s) => ({ ...s, category: v }))} />
            </div>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-center">
              <Chips label="Budget" options={FILTERS.budget} value={f.budget} onChange={(v) => setF((s) => ({ ...s, budget: v }))} />
              <span className="hidden h-6 w-px bg-slate-200 lg:block" />
              <Chips label="Duration" options={FILTERS.duration} value={f.duration} onChange={(v) => setF((s) => ({ ...s, duration: v }))} />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {loading && !data ? (
              <CardSkeletons count={3} className="h-[30rem]" />
            ) : filtered.length ? (
              filtered.map((p, i) => <PackageCard key={p.id} p={p} index={i} />)
            ) : (
              <div className="sm:col-span-2 lg:col-span-3">
                <EmptyState icon={Compass} title="No packages match these filters" text="Try a different budget or duration, or ask us to plan a custom trip." action={<Link className="btn-primary" to="/plan-your-trip">Plan a custom trip</Link>} />
              </div>
            )}
          </div>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/domestic-trips" className="btn-dark">Domestic packages</Link>
            <Link to="/international-trips" className="btn-outline">International packages</Link>
          </div>
        </div>
      </section>

      {/* Why choose */}
      <section className="container-x py-16 sm:py-24" aria-labelledby="why">
        <SectionHeading eyebrow="Why Tripnexa" title={<span id="why">{settings.home.whyTitle || 'Why choose Tripnexa?'}</span>} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((w, i) => (
            <Reveal key={w.title} delay={i * 0.05} className="card group p-6 transition hover:-translate-y-1 hover:shadow-lift">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-sky/15 to-accent/15 text-navy transition group-hover:from-sky group-hover:to-sky-600 group-hover:text-white">
                <w.icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-lg font-bold">{w.title}</h3>
              <p className="mt-1.5 text-slate-600">{w.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Promo banner */}
      {promo && (
        <section className="container-x pb-4">
          <Reveal className="relative isolate overflow-hidden rounded-[2rem] px-6 py-12 sm:px-12 sm:py-16">
            <Img src={promo.image} alt="" width={1600} sizes="100vw" className="absolute inset-0 -z-10 h-full w-full object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy/90 via-navy/70 to-transparent" />
            <p className="eyebrow">Limited offer</p>
            <h2 className="mt-2 max-w-xl text-3xl font-extrabold text-white sm:text-4xl">{promo.title}</h2>
            {promo.subtitle && <p className="mt-3 max-w-lg text-slate-200">{promo.subtitle}</p>}
            {promo.ctaLabel && promo.ctaLink && (
              <Link to={promo.ctaLink} className="btn-primary mt-6">{promo.ctaLabel} <ArrowRight className="h-4 w-4" /></Link>
            )}
          </Reveal>
        </section>
      )}

      {/* Experiences */}
      <section className="container-x py-16 sm:py-24" aria-labelledby="exp">
        <SectionHeading eyebrow="Experiences" title={<span id="exp">{settings.home.experiencesTitle || 'Travel your way'}</span>} subtitle="Pick the kind of trip you are dreaming of and we will show you the best matches." />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {EXPERIENCES.map((e, i) => (
            <Reveal key={e.title} delay={i * 0.04}>
              <Link to={e.to} className="group relative block aspect-[4/3] overflow-hidden rounded-2xl sm:rounded-3xl">
                <Img src={e.image} alt="" width={640} sizes="(max-width: 1024px) 50vw, 33vw" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 sm:p-5">
                  <div>
                    <e.icon className="mb-1 h-5 w-5 text-sky sm:h-6 sm:w-6" />
                    <h3 className="text-sm font-bold text-white sm:text-xl">{e.title}</h3>
                  </div>
                  <span className="hidden h-10 w-10 place-items-center rounded-full bg-white text-navy transition group-hover:bg-accent group-hover:text-white sm:grid">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white py-16 sm:py-24" aria-labelledby="reviews">
        <div className="container-x">
          <SectionHeading eyebrow="Reviews" title={<span id="reviews">{settings.home.testimonialsTitle || 'What travellers say'}</span>} />
          <Testimonials items={data?.testimonials || []} />
        </div>
      </section>

      <Newsletter />
    </>
  );
}
