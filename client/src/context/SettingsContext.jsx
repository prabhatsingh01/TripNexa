import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const SettingsContext = createContext(null);

// Minimal fallback used until the API responds (keeps the layout stable).
const FALLBACK = {
  brand: { name: 'Tripnexa', tagline: 'Your Next Journey Starts Here.', logoUrl: '', about: '' },
  hero: { heading: 'Your Next Journey Starts Here.', subheading: '', primaryCtaLabel: 'Explore Destinations', secondaryCtaLabel: 'Plan Your Trip' },
  home: { stats: [] },
  about: {},
  contact: { email: '', phone: '', whatsapp: '', address: '', hours: '', mapQuery: '' },
  social: {},
  payments: { enabled: true, note: '' },
  seo: {},
  policies: {},
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(FALLBACK);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(() => {
    api
      .get('/settings')
      .then((d) => setSettings(d.settings))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(reload, [reload]);

  return <SettingsContext.Provider value={{ settings, loaded, reload, setSettings }}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
