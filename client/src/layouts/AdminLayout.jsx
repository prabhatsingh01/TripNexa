import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  CreditCard, ExternalLink, Image, Inbox, LayoutDashboard, LogOut, Mail, Map, Megaphone, Menu, Package, Quote, Settings, UserRound, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { Logo } from '../components/ui';
import Seo from '../components/Seo';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { group: 'Content' },
  { to: '/admin/packages', label: 'Packages', icon: Package },
  { to: '/admin/destinations', label: 'Destinations', icon: Map },
  { to: '/admin/testimonials', label: 'Testimonials', icon: Quote },
  { to: '/admin/banners', label: 'Banners', icon: Megaphone },
  { to: '/admin/media', label: 'Media library', icon: Image },
  { group: 'Website' },
  { to: '/admin/settings', label: 'Website settings', icon: Settings },
  { to: '/admin/subscribers', label: 'Subscribers', icon: Mail },
  { to: '/admin/account', label: 'My account', icon: UserRound },
];

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Link to="/admin"><Logo light name={settings.brand.name} /></Link>
        <button type="button" className="grid h-10 w-10 place-items-center rounded-full text-white lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Admin">
        {NAV.map((n) =>
          n.group ? (
            <p key={n.group} className="px-3 pt-5 pb-1.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase">{n.group}</p>
          ) : (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
              <n.icon className="h-[18px] w-[18px]" /> {n.label}
            </NavLink>
          ),
        )}
      </nav>
      <div className="border-t border-white/10 p-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-400 hover:text-white"><ExternalLink className="h-[18px] w-[18px]" /> View website</a>
        <button type="button" onClick={logout} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-400 hover:text-white"><LogOut className="h-[18px] w-[18px]" /> Log out</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-slate-100">
      <Seo title="Admin" noindex />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy lg:block">{sidebar}</aside>
      {open && <div className="fixed inset-0 z-40 bg-navy/50 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-navy transition-transform lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`} aria-hidden={!open}>{sidebar}</aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <p className="hidden text-sm text-slate-500 lg:block">Welcome back, <strong className="text-navy">{admin?.name}</strong></p>
          <Link to="/admin/account" className="flex items-center gap-2 text-sm font-semibold text-navy">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-sky/15 text-sky-600"><UserRound className="h-4 w-4" /></span>
            <span className="hidden max-w-[12rem] truncate sm:inline">{admin?.email}</span>
          </Link>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
