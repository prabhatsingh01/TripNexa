import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSettings } from '../context/SettingsContext';
import { waLink } from '../utils/format';
import { SocialIcon } from './ui';

/** Floating WhatsApp button. Pages can set a context-specific message via window.__tnxWhatsAppText. */
export default function WhatsAppButton() {
  const { settings } = useSettings();
  const { pathname } = useLocation();
  const onPackage = pathname.startsWith('/packages/');
  const text = `Hi ${settings.brand.name}! I'd like help planning a trip.`;
  const href = waLink(settings.contact.whatsapp, text);
  if (!href) return null;

  const open = (e) => {
    const custom = window.__tnxWhatsAppText;
    if (custom) {
      e.preventDefault();
      window.open(waLink(settings.contact.whatsapp, custom), '_blank', 'noopener');
    }
  };

  return (
    <motion.a
      href={href}
      onClick={open}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.8, type: 'spring' }}
      whileHover={{ scale: 1.06 }}
      className={`group fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lift sm:right-6 ${onPackage ? 'bottom-24 lg:bottom-6' : 'bottom-5 sm:bottom-6'}`}
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-30" aria-hidden="true" />
      <SocialIcon name="whatsapp" className="relative h-7 w-7" />
      <span className="pointer-events-none absolute right-16 hidden rounded-full bg-navy px-3 py-1.5 text-xs font-semibold whitespace-nowrap opacity-0 transition group-hover:opacity-100 sm:block">
        Chat with us
      </span>
    </motion.a>
  );
}
