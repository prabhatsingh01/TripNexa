import { Link } from 'react-router-dom';
import { ArrowRight, CircleCheck, Clock, CreditCard, Inbox, Package, Sparkles } from 'lucide-react';
import { PageHeader, Panel, StatusBadge } from '../../components/admin/AdminUI';
import { ErrorState, PageLoader } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { formatDateTime, formatINR } from '../../utils/format';

const TYPE = { booking: 'Package booking', custom: 'Custom trip', contact: 'Contact form' };

export default function Dashboard() {
  const { data, loading, error, reload } = useApi('/admin/stats', { auth: true });
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageLoader />;
  const { counts, popular, recent, payments, monthly, content } = data;
  const maxPop = Math.max(1, ...popular.map((p) => p.count));
  const maxMonth = Math.max(1, ...monthly.map((m) => m.count));

  const cards = [
    { label: 'Total enquiries', value: counts.total, icon: Inbox, tone: 'bg-sky/15 text-sky-600', to: '/admin/enquiries' },
    { label: 'New enquiries', value: counts.new, icon: Sparkles, tone: 'bg-accent/15 text-accent-600', to: '/admin/enquiries?status=new' },
    { label: 'Confirmed bookings', value: counts.confirmed, icon: CircleCheck, tone: 'bg-emerald-100 text-emerald-600', to: '/admin/enquiries?status=confirmed' },
    { label: 'Pending follow-ups', value: counts.follow_up, icon: Clock, tone: 'bg-amber-100 text-amber-700', to: '/admin/enquiries?status=follow_up' },
  ];

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your business at a glance." actions={<Link to="/admin/packages/new" className="btn-primary"><Package className="h-4 w-4" /> Add package</Link>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="rounded-2xl bg-white p-4 shadow-card transition hover:shadow-lift sm:p-5">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${c.tone}`}><c.icon className="h-5 w-5" /></span>
            <p className="mt-3 text-2xl font-extrabold text-navy sm:text-3xl">{c.value}</p>
            <p className="text-xs font-medium text-slate-500 sm:text-sm">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Enquiries, last 6 months" className="lg:col-span-2">
          {monthly.length ? (
            <div className="flex h-48 items-end gap-3" role="img" aria-label="Monthly enquiries chart">
              {monthly.map((m) => (
                <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-bold text-navy">{m.count}</span>
                  <div className="w-full max-w-14 rounded-t-lg bg-gradient-to-t from-sky-600 to-sky" style={{ height: `${(m.count / maxMonth) * 140 + 4}px` }} />
                  <span className="text-xs text-slate-500">{m.month}</span>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">No enquiries yet.</p>}
        </Panel>
        <Panel title="Online payments">
          <CreditCard className="h-8 w-8 text-sky-600" />
          <p className="mt-3 text-3xl font-extrabold text-navy">{formatINR(payments.amount)}</p>
          <p className="text-sm text-slate-500">{payments.count} successful advance payment{payments.count === 1 ? '' : 's'}</p>
          <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
            {[['Packages', content.packages], ['Destinations', content.destinations], ['Subscribers', content.subscribers], ['Testimonials', content.testimonials]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-bold text-navy">{v}</p><p className="text-xs text-slate-500">{l}</p></div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Recent enquiries" className="lg:col-span-2" actions={<Link to="/admin/enquiries" className="text-sm font-semibold text-sky-600">View all <ArrowRight className="inline h-4 w-4" /></Link>}>
          {recent.length ? (
            <ul className="divide-y divide-slate-100">
              {recent.map((e) => (
                <li key={e.id}>
                  <Link to={`/admin/enquiries/${e.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50 sm:px-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy">{e.fullName}</p>
                      <p className="truncate text-xs text-slate-500">{TYPE[e.type]} · {e.packageTitle || e.destination || e.subject} · {formatDateTime(e.createdAt)}</p>
                    </div>
                    <StatusBadge status={e.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">No enquiries yet. They will appear here as soon as visitors submit a form.</p>}
        </Panel>
        <Panel title="Popular destinations">
          {popular.length ? (
            <ul className="space-y-3">
              {popular.map((p) => (
                <li key={p.destination}>
                  <div className="flex justify-between text-sm"><span className="truncate font-medium text-navy">{p.destination}</span><span className="text-slate-500">{p.count}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-accent" style={{ width: `${(p.count / maxPop) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">Based on enquiries. No data yet.</p>}
        </Panel>
      </div>
    </>
  );
}
