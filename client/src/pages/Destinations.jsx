import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Compass, Search, X } from 'lucide-react';
import Seo from '../components/Seo';
import { DestinationCard, PageHero } from '../components/Cards';
import { CardSkeletons, EmptyState, ErrorState } from '../components/ui';
import { useApi, useDebounced } from '../hooks/useApi';
import { catLabel } from '../utils/format';

const CATEGORIES = ['hill-station', 'beach', 'island', 'religious', 'adventure', 'culture', 'city', 'nature', 'honeymoon', 'family'];
const BUDGETS = [
  { value: '', label: 'Any budget' },
  { value: '0-10000', label: 'Under ₹10,000' },
  { value: '10000-40000', label: '₹10,000 to ₹40,000' },
  { value: '40000-100000', label: '₹40,000 to ₹1,00,000' },
  { value: '100000-', label: 'Above ₹1,00,000' },
];

export default function Destinations() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const dq = useDebounced(q);
  const get = (k) => params.get(k) || '';
  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const budget = get('minPrice') || get('maxPrice') ? `${get('minPrice') || 0}-${get('maxPrice')}` : '';

  const path = useMemo(() => {
    const s = new URLSearchParams();
    ['region', 'country', 'category', 'minPrice', 'maxPrice', 'sort'].forEach((k) => get(k) && s.set(k, get(k)));
    if (dq.trim()) s.set('q', dq.trim());
    return `/destinations?${s}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, dq]);

  const { data, loading, error, reload } = useApi(path);
  const items = data?.items || [];
  const active = ['region', 'country', 'category', 'minPrice', 'maxPrice'].some((k) => get(k)) || q;

  return (
    <>
      <Seo title="Explore Destinations in India and Abroad" description="Discover popular travel destinations in India and around the world, with best time to visit, things to do and affordable tour packages." />
      <PageHero
        eyebrow="Explore destinations"
        title="Where do you want to go next?"
        subtitle="From Himalayan valleys and Kerala backwaters to Bali, Dubai and the Swiss Alps."
        image="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1800&q=70"
      />
      <section className="container-x -mt-8 pb-20">
        <div className="card relative z-10 grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-6">
          <label className="relative sm:col-span-2">
            <span className="sr-only">Search destinations</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input pl-10" placeholder="Search destinations" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <label><span className="sr-only">Region</span>
            <select className="input" value={get('region')} onChange={(e) => update({ region: e.target.value })}>
              <option value="">India and abroad</option>
              <option value="domestic">India</option>
              <option value="international">International</option>
            </select>
          </label>
          <label><span className="sr-only">Country</span>
            <select className="input" value={get('country')} onChange={(e) => update({ country: e.target.value })}>
              <option value="">All countries</option>
              {(data?.countries || []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label><span className="sr-only">Travel category</span>
            <select className="input" value={get('category')} onChange={(e) => update({ category: e.target.value })}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-6 lg:grid-cols-4">
            <label><span className="sr-only">Budget</span>
              <select className="input" value={BUDGETS.some((b) => b.value === budget) ? budget : ''} onChange={(e) => {
                const [min, max] = e.target.value ? e.target.value.split('-') : ['', ''];
                update({ minPrice: min && min !== '0' ? min : '', maxPrice: max || '' });
              }}>
                {BUDGETS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
              </select>
            </label>
            <label><span className="sr-only">Sort</span>
              <select className="input" value={get('sort') || 'popular'} onChange={(e) => update({ sort: e.target.value === 'popular' ? '' : e.target.value })}>
                <option value="popular">Most popular</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="name">Name A to Z</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mt-6 mb-4 flex items-center justify-between">
          <p className="text-sm text-slate-600" aria-live="polite">{loading ? 'Loading…' : `${items.length} destination${items.length === 1 ? '' : 's'}`}</p>
          {active && (
            <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-sky-600" onClick={() => { setQ(''); setParams({}, { replace: true }); }}>
              <X className="h-4 w-4" /> Clear filters
            </button>
          )}
        </div>

        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : loading && !data ? (
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4"><CardSkeletons count={8} className="aspect-[3/4]" /></div>
        ) : items.length ? (
          <div className={`grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4 ${loading ? 'opacity-60' : ''}`}>
            {items.map((d, i) => <DestinationCard key={d.id} d={d} index={i} />)}
          </div>
        ) : (
          <EmptyState icon={Compass} title="No destinations found" text="Try another search, or let us plan a trip to the place you have in mind." action={<Link to="/plan-your-trip" className="btn-primary">Plan a custom trip</Link>} />
        )}
      </section>
    </>
  );
}
