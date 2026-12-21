import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, IndianRupee, MapPin, Search, Users } from 'lucide-react';
import { todayISO } from '../utils/format';

export const BUDGETS = [
  { value: '', label: 'Any budget' },
  { value: '0-10000', label: 'Under ₹10,000' },
  { value: '10000-25000', label: '₹10,000 to ₹25,000' },
  { value: '25000-50000', label: '₹25,000 to ₹50,000' },
  { value: '50000-100000', label: '₹50,000 to ₹1,00,000' },
  { value: '100000-', label: 'Above ₹1,00,000' },
];

/** Hero search. Saves date and travellers so booking forms can be pre-filled. */
export default function SearchBar({ destinations = [] }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ q: '', date: '', travellers: '2', budget: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (form.q.trim()) params.set('q', form.q.trim());
    if (form.budget) {
      const [min, max] = form.budget.split('-');
      if (min) params.set('minPrice', min);
      if (max) params.set('maxPrice', max);
    }
    sessionStorage.setItem('tnx_search', JSON.stringify({ date: form.date, travellers: form.travellers }));
    navigate(`/packages${params.toString() ? `?${params}` : ''}`);
  };

  const cell = 'flex items-center gap-3 rounded-2xl px-4 py-2.5 transition focus-within:bg-slate-50 lg:rounded-none';
  const lbl = 'block text-[11px] font-bold tracking-wide text-slate-500 uppercase';
  const ctl = 'w-full bg-transparent text-[15px] font-semibold text-navy outline-none placeholder:font-medium placeholder:text-slate-400';

  return (
    <form onSubmit={submit} className="mx-auto mt-8 grid w-full max-w-5xl gap-1 rounded-3xl bg-white p-2 text-left shadow-lift sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.05fr_1.15fr_auto] lg:divide-x lg:divide-slate-100" role="search" aria-label="Search trips">
      <label className={cell}>
        <MapPin className="h-5 w-5 shrink-0 text-accent" />
        <span className="flex-1">
          <span className={lbl}>Destination</span>
          <input list="tnx-destinations" className={ctl} placeholder="Where to?" value={form.q} onChange={set('q')} />
          <datalist id="tnx-destinations">
            {destinations.map((d) => <option key={d.id} value={d.name} />)}
          </datalist>
        </span>
      </label>
      <label className={cell}>
        <CalendarDays className="h-5 w-5 shrink-0 text-accent" />
        <span className="flex-1">
          <span className={lbl}>Travel date</span>
          <input type="date" min={todayISO()} className={ctl} value={form.date} onChange={set('date')} />
        </span>
      </label>
      <label className={cell}>
        <Users className="h-5 w-5 shrink-0 text-accent" />
        <span className="flex-1">
          <span className={lbl}>Travellers</span>
          <select className={ctl} value={form.travellers} onChange={set('travellers')}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? 'traveller' : 'travellers'}</option>)}
            <option value="13">13+ (group)</option>
          </select>
        </span>
      </label>
      <label className={cell}>
        <IndianRupee className="h-5 w-5 shrink-0 text-accent" />
        <span className="flex-1">
          <span className={lbl}>Budget per person</span>
          <select className={ctl} value={form.budget} onChange={set('budget')}>
            {BUDGETS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
        </span>
      </label>
      <div className="p-1 sm:col-span-2 lg:col-span-1">
        <button type="submit" className="btn-primary h-full min-h-13 w-full rounded-2xl px-7 text-base">
          <Search className="h-5 w-5" /> Search
        </button>
      </div>
    </form>
  );
}
