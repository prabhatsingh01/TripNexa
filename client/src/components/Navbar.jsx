import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Phone, X } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { Logo } from './ui';

export const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/destinations', label: 'Explore Destinations' },
  { to: '/domestic-trips', label: 'Domestic Trips' },
  { to: '/international-trips', label: 'International Trips' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
];

export default function Navbar() {
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const overHero = pathname === '/' && !scrolled && !open;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const linkCls = ({ isActive }) =>
    `rounded-full px-3 py-2 text-sm font-semibold transition ${
      overHero ? (isActive ? 'bg-white/15 text-white' : 'text-white/85 hover:text-white') : isActive ? 'bg-sky/10 text-sky-600' : 'text-slate-600 hover:text-navy'
    }`;

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${overHero ? 'bg-transparent' : 'bg-white/90 shadow-[0_1px_0_rgb(16_42_67/0.06)] backdrop-blur-lg'}`}>
      <nav className="container-x flex h-16 items-center justify-between gap-4 lg:h-[72px]" aria-label="Main">
        <Link to="/" aria-label={`${settings.brand.name} home`} className="shrink-0">
          <Logo light={overHero} name={settings.brand.name} logoUrl={settings.brand.logoUrl} />
        </Link>

        <div className="hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {settings.contact.phone && (
            <a href={`tel:${settings.contact.phone.replace(/\s/g, '')}`} className={`hidden items-center gap-1.5 text-sm font-semibold lg:flex ${overHero ? 'text-white' : 'text-navy'}`}>
              <Phone className="h-4 w-4" /> {settings.contact.phone}
            </a>
          )}
          <Link to="/plan-your-trip" className="btn-primary hidden px-4 sm:inline-flex">
            Book Your Trip
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className={`grid h-11 w-11 place-items-center rounded-full xl:hidden ${overHero ? 'text-white hover:bg-white/10' : 'text-navy hover:bg-slate-100'}`}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'calc(100dvh - 4rem)' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-y-auto border-t border-slate-100 bg-white xl:hidden"
          >
            <div className="container-x flex flex-col gap-1 py-4">
              {NAV_LINKS.map((l, i) => (
                <motion.div key={l.to} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}>
                  <NavLink
                    to={l.to}
                    end={l.end}
                    className={({ isActive }) => `block rounded-xl px-4 py-3.5 text-base font-semibold ${isActive ? 'bg-sky/10 text-sky-600' : 'text-navy hover:bg-slate-50'}`}
                  >
                    {l.label}
                  </NavLink>
                </motion.div>
              ))}
              <Link to="/plan-your-trip" className="btn-primary mt-3 w-full">
                Book Your Trip
              </Link>
              {settings.contact.phone && (
                <a href={`tel:${settings.contact.phone.replace(/\s/g, '')}`} className="btn-outline w-full">
                  <Phone className="h-4 w-4" /> Call {settings.contact.phone}
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
