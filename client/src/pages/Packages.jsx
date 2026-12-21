import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Compass, Search, SlidersHorizontal, X } from 'lucide-react';
import Seo from '../components/Seo';
import { PackageCard, PageHero } from '../components/Cards';
import { CardSkeletons, EmptyState, ErrorState } from '../components/ui';
import { useApi, useDebounced } from '../hooks/useApi';
import { catLabel } from '../utils/format';

const PRESETS = {
  domestic: {
    region: 'domestic',
    title: 'Domestic tour packages',
    seoTitle: 'Affordable Domestic Tour Packages in India',
    subtitle: 'Hill stations, beaches, spiritual journeys and weekend getaways across India, with transparent indicative pricing.',
    image: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1800&q=70',
    categories: ['hill-station', 'beach', 'religious', 'adventure', 'weekend', 'family', 'honeymoon', 'culture'],
  },
  international: {
    region: 'international',
    title: 'International tour packages from India',
    seoTitle: 'International Tour Packages from India',
    subtitle: 'Thailand, Bali, Dubai, Singapore, Vietnam, Malaysia, the Maldives and Europe with day-wise itineraries and hotel details.',
    image: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1800&q=70',
    categories: ['honeymoon', 'family', 'group', 'adventure', 'beach', 'culture', 'luxury'],
  },
  all: {
    region: '',
    title: 'All tour packages',
    seoTitle: 'Tour Packages and Holiday Deals',
    subtitle: 'Search budget-friendly domestic and international holidays by budget, duration and travel style.',
    image: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1800&q=70',
    categories: ['adventure', 'family', 'honeymoon', 'group', 'weekend', 'hill-station', 'beach', 'religious', 'culture'],
  },
};

const DURATIONS = [
  { value: '', label: 'Any duration' },
  { value: '1-4', label: 'Up to 4 days' },
  { value: '5-6', label: '5 to 6 days' },
  { value: '7-9', label: '7 to 9 days' },
  { value: '10-', label: '10+ days' },
];
const BUDGETS = [
  { value: '', label: 'Any budget' },
  { value: '0-10000', label: 'Under ₹10,000' },
  { value: '10000-25000', label: '₹10,000 to ₹25,000' },
  { value: '25000-50000', label: '₹25,000 to ₹50,000' },
  { value: '50000-100000', label: '₹50,000 to ₹1,00,000' },
  { value: '100000-', label: 'Above ₹1,00,000' },
];
const SORTS = [
  { value: 'popular', label: 'Most popular' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'duration_asc', label: 'Duration: shortest' },
  { value: 'duration_desc', label: 'Duration: longest' },
];

export default function Packages({ preset = 'all' }) {
  const cfg = PRESETS[preset];
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const [q, setQ] = useState(params.get('q') || '');
  const debouncedQ = useDebounced(q);

  const get = (k) => params.get(k) || '';
  const budget = get('minPrice') || get('maxPrice') ? `${get('minPrice') || 0}-${get('maxPrice')}` : '';
  const dur = get('minDays') || get('maxDays') ? `${get('minDays') || 1}-${get('maxDays')}` : '';

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const setRange = (minKey, maxKey) => (value) => {
    const [min, max] = value ? value.split('-') : ['', ''];
    update({ [minKey]: min && min !== '0' && min !== '1' ? min : '', [maxKey]: max || '' });
  };

  const query = useMemo(() => {
    const s = new URLSearchParams();
    if (cfg.region) s.set('region', cfg.region);
    else if (get('region')) s.set('region', get('region'));
    ['category', 'minPrice', 'maxPrice', 'minDays', 'maxDays', 'sort', 'destination'].forEach((k) => get(k) && s.set(k, get(k)));
    if (debouncedQ.trim()) s.set('q', debouncedQ.trim());
    return `/packages?${s}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, debouncedQ, cfg.region]);

  const { data, loading, error, reload } = useApi(query);
  const items = data?.items || [];
  const activeCount = ['category', 'minPrice', 'maxPrice', 'minDays', 'maxDays', 'region'].filter((k) => get(k)).length + (q ? 1 : 0);

  const sel = 'input pr-8';
  const filters = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <label className="relative sm:col-span-2 lg:col-span-1">
        <span className="sr-only">Search packages</span>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input className="input pl-10" placeholder="Search destination or package" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {!cfg.region && (
        <label><span className="sr-only">Domestic or international</span>
          <select className={sel} value={get('region')} onChange={(e) => update({ region: e.target.value })}>
            <option value="">Domestic and international</option>
            <option value="domestic">Domestic</option>
            <option value="international">International</option>
          </select>
        </label>
      )}
      <label><span className="sr-only">Travel category</span>
        <select className={sel} value={get('category')} onChange={(e) => update({ category: e.target.value })}>
          <option value="">All categories</option>
          {cfg.categories.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
        </select>
      </label>
      <label><span className="sr-only">Budget</span>
        <select className={sel} value={BUDGETS.some((b) => b.value === budget) ? budget : ''} onChange={(e) => setRange('minPrice', 'maxPrice')(e.target.value)}>
          {BUDGETS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
        </select>
      </label>
      <label><span className="sr-only">Duration</span>
        <select className={sel} value={DURATIONS.some((d) => d.value === dur) ? dur : ''} onChange={(e) => setRange('minDays', 'maxDays')(e.target.value)}>
          {DURATIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
      </label>
      <label><span className="sr-only">Sort</span>
        <select className={sel} value={get('sort') || 'popular'} onChange={(e) => update({ sort: e.target.value === 'popular' ? '' : e.target.value })}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </label>
    </div>
  );

  return (
    <>
      <Seo
        title={cfg.seoTitle}
        description={cfg.subtitle}
        image={cfg.image}
        schema={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: cfg.title,
          itemListElement: items.slice(0, 20).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${window.location.origin}/packages/${p.slug}`, name: p.title })),
        }}
      />
      <PageHero eyebrow={preset === 'all' ? 'Packages' : `${preset} trips`} title={cfg.title} subtitle={cfg.subtitle} image={cfg.image} />

      <section className="container-x -mt-8 pb-20">
        <div className="card relative z-10 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 md:hidden">
            <button type="button" className="btn-outline flex-1" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
              <SlidersHorizontal className="h-4 w-4" /> Filters {activeCount > 0 && <span className="rounded-full bg-accent px-2 text-xs text-white">{activeCount}</span>}
            </button>
          </div>
          <div className={`${showFilters ? 'mt-4 block' : 'hidden'} md:mt-0 md:block`}>{filters}</div>
        </div>

        <div className="mt-6 mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-600" aria-live="polite">
            {loading ? 'Searching packages…' : `${items.length} package${items.length === 1 ? '' : 's'} found`}
          </p>
          {activeCount > 0 && (
            <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-sky-600" onClick={() => { setQ(''); setParams({}, { replace: true }); }}>
              <X className="h-4 w-4" /> Clear filters
            </button>
          )}
        </div>

        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : loading && !data ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><CardSkeletons count={6} className="h-[30rem]" /></div>
        ) : items.length ? (
          <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
            {items.map((p, i) => <PackageCard key={p.id} p={p} index={i} />)}
          </div>
        ) : (
          <EmptyState
            icon={Compass}
            title="No packages match your search"
            text="Try removing a filter, or tell us what you have in mind and we will build a custom trip for you."
            action={<Link to="/plan-your-trip" className="btn-primary">Plan a custom trip</Link>}
          />
        )}
      </section>
    </>
  );
}
