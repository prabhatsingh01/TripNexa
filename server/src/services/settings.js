import { query } from '../config/db.js';

/** Default site settings. Every value here is editable from Admin > Website settings. */
export const DEFAULT_SETTINGS = {
  brand: {
    name: 'Tripnexa',
    tagline: 'Your Next Journey Starts Here.',
    logoUrl: '',
    about: 'Tripnexa is a modern travel company offering affordable domestic and international tour packages, customised holidays, group trips and adventure experiences.',
  },
  hero: {
    heading: 'Your Next Journey Starts Here.',
    subheading: 'Discover amazing destinations, explore affordable holiday packages and turn your travel dreams into unforgettable experiences.',
    primaryCtaLabel: 'Explore Destinations',
    secondaryCtaLabel: 'Plan Your Trip',
  },
  home: {
    destinationsTitle: 'Popular destinations',
    destinationsSubtitle: 'Handpicked places our travellers love, from Himalayan valleys to tropical islands.',
    packagesTitle: 'Featured tour packages',
    packagesSubtitle: 'Thoughtfully planned trips with transparent, indicative pricing.',
    whyTitle: 'Why travel with Tripnexa?',
    experiencesTitle: 'Travel your way',
    testimonialsTitle: 'What travellers say',
    newsletterTitle: 'Get travel deals in your inbox',
    newsletterSubtitle: 'Fresh trip ideas, seasonal offers and travel tips. No spam, unsubscribe anytime.',
    stats: [
      { value: '40+', label: 'Curated packages' },
      { value: '12', label: 'Destinations' },
      { value: '24/7', label: 'Trip support' },
    ],
  },
  about: {
    intro: 'Tripnexa was started by travellers who believed great trips should not cost a fortune. We plan affordable, well-organised holidays across India and around the world for students, couples, families and groups.',
    mission: 'To make memorable travel experiences accessible to everyone by combining affordable pricing, personalised planning and reliable travel services.',
    vision: 'To become a trusted travel brand connecting people with extraordinary destinations and experiences across India and the world.',
    story: 'Every itinerary we sell is one we would happily take ourselves. We work directly with verified hotels, drivers and local guides, publish clear inclusions and exclusions, and stay reachable on WhatsApp from the day you enquire to the day you are back home.',
  },
  contact: {
    email: 'hello@tripnexa.example',
    phone: '+91 90000 00000',
    whatsapp: '919000000000',
    address: 'Add your office address in Admin > Website settings',
    hours: 'Mon to Sat, 10:00 AM to 7:00 PM IST',
    mapQuery: 'Connaught Place, New Delhi',
  },
  social: {
    instagram: 'https://instagram.com/',
    facebook: 'https://facebook.com/',
    youtube: 'https://youtube.com/',
    x: 'https://x.com/',
    linkedin: '',
  },
  payments: {
    enabled: true,
    note: 'Pay a small booking advance online to hold your dates. The balance is payable after your travel consultant confirms availability.',
  },
  seo: {
    defaultTitle: 'Tripnexa | Affordable Tour Packages in India and Abroad',
    defaultDescription: 'Book affordable domestic and international tour packages, customised holidays, honeymoon and group trips with Tripnexa. Transparent pricing and friendly support.',
    ogImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80',
  },
  policies: {
    privacy: 'We collect only the details you share with us (name, email, phone and trip preferences) to respond to your enquiries and arrange your travel. We never sell your data. Payment details are processed by our payment partner and are never stored on our servers. You can ask us to delete your data at any time by emailing us.',
    terms: 'All prices shown on this website are indicative and per person unless stated otherwise. Final prices depend on travel dates, availability and group size and are confirmed in writing by our travel consultants before booking. Bookings are subject to the terms of the hotels, airlines and service providers involved.',
    cancellation: 'Booking advances are refundable if we are unable to confirm your trip. After confirmation, cancellation charges depend on how close to departure you cancel and on supplier policies, and will be shared in writing with your booking confirmation. Approved refunds are processed to the original payment method within 7 to 10 working days.',
  },
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Deep merge that keeps defaults for keys the stored value does not have. */
export function mergeDeep(base, extra) {
  if (!isObj(base) || !isObj(extra)) return extra === undefined ? base : extra;
  const out = { ...base };
  for (const [k, v] of Object.entries(extra)) out[k] = isObj(v) && isObj(base[k]) ? mergeDeep(base[k], v) : v;
  return out;
}

// Short cache: on serverless hosts (Vercel) several instances run at once, so each re-reads settings every 30 s.
let cache = null;
let cachedAt = 0;
const CACHE_MS = 30_000;

export async function getSettings() {
  if (cache && Date.now() - cachedAt < CACHE_MS) return cache;
  const { rows } = await query("SELECT value FROM settings WHERE key = 'site'");
  cache = mergeDeep(DEFAULT_SETTINGS, rows[0]?.value || {});
  cachedAt = Date.now();
  return cache;
}

export async function saveSettings(value) {
  await query(
    `INSERT INTO settings (key, value) VALUES ('site', $1)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [JSON.stringify(value)],
  );
  cache = null;
  return getSettings();
}
