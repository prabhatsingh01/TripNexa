import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useApi } from '../hooks/useApi';
import { Logo, SocialLinks } from './ui';
import { NAV_LINKS } from './Navbar';

export default function Footer() {
  const { settings } = useSettings();
  const { data } = useApi('/destinations?featured=true&sort=popular');
  const popular = (data?.items || []).slice(0, 6);
  const year = new Date().getFullYear();

  return (
    <footer className="bg-navy text-slate-300">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo light name={settings.brand.name} logoUrl={settings.brand.logoUrl} />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">{settings.brand.about}</p>
          <p className="mt-3 text-sm font-semibold text-sky">{settings.brand.tagline}</p>
          <SocialLinks social={settings.social} className="mt-5" />
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-white">Quick links</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {NAV_LINKS.map((l) => (
              <li key={l.to}><Link className="hover:text-white" to={l.to}>{l.label}</Link></li>
            ))}
            <li><Link className="hover:text-white" to="/plan-your-trip">Custom Trip Planner</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-sm font-bold text-white">Popular destinations</h3>
          <ul className="mt-4 grid grid-cols-2 gap-2.5 text-sm lg:grid-cols-1">
            {popular.map((d) => (
              <li key={d.id}><Link className="hover:text-white" to={`/destinations/${d.slug}`}>{d.name} tour packages</Link></li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-sm font-bold text-white">Get in touch</h3>
          <ul className="mt-4 space-y-3 text-sm">
            {settings.contact.address && (
              <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky" /> <span>{settings.contact.address}</span></li>
            )}
            {settings.contact.phone && (
              <li className="flex gap-2.5"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-sky" /> <a className="hover:text-white" href={`tel:${settings.contact.phone.replace(/\s/g, '')}`}>{settings.contact.phone}</a></li>
            )}
            {settings.contact.email && (
              <li className="flex gap-2.5"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky" /> <a className="break-all hover:text-white" href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a></li>
            )}
            {settings.contact.hours && (
              <li className="flex gap-2.5"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky" /> <span>{settings.contact.hours}</span></li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-5 text-xs text-slate-400 md:flex-row md:items-center md:justify-between">
          <p>© {year} {settings.brand.name}. All rights reserved. Prices shown are indicative and subject to availability.</p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legal">
            <Link className="hover:text-white" to="/privacy-policy">Privacy Policy</Link>
            <Link className="hover:text-white" to="/terms">Terms &amp; Conditions</Link>
            <Link className="hover:text-white" to="/cancellation-policy">Cancellation &amp; Refund Policy</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
