export const formatINR = (n, opts = {}) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0, ...opts }).format(Number(n) || 0);

export const formatDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  if (!d) return '';
  const date = typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00`) : new Date(d);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-IN', opts);
};

export const formatDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

export const duration = (p) => `${p.durationDays}D / ${p.durationNights}N`;

export const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export const CATEGORY_LABELS = {
  adventure: 'Adventure',
  family: 'Family',
  honeymoon: 'Honeymoon',
  group: 'Group Travel',
  weekend: 'Weekend Getaway',
  'hill-station': 'Hill Station',
  beach: 'Beach',
  religious: 'Religious',
  culture: 'Culture & Heritage',
  luxury: 'Luxury',
  island: 'Island',
  city: 'City',
  nature: 'Nature',
};
export const catLabel = (c) => CATEGORY_LABELS[c] || c;

export const STATUS = {
  new: { label: 'New', cls: 'bg-sky-100 text-sky-700' },
  contacted: { label: 'Contacted', cls: 'bg-indigo-100 text-indigo-700' },
  follow_up: { label: 'Follow-up Required', cls: 'bg-amber-100 text-amber-800' },
  confirmed: { label: 'Confirmed', cls: 'bg-emerald-100 text-emerald-700' },
  cancelled: { label: 'Cancelled', cls: 'bg-rose-100 text-rose-700' },
};

/** Builds a wa.me link with a pre-filled message. */
export const waLink = (number, text) => {
  const digits = String(number || '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text || '')}` : null;
};

export const mapEmbedUrl = (q) => {
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!q) return '';
  return key
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}`
    : `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=12&output=embed`;
};

/** Requests a resized Unsplash image; leaves other URLs untouched. */
export const sized = (url, w) => {
  if (!url || !url.includes('images.unsplash.com')) return url;
  try {
    const u = new URL(url);
    u.searchParams.set('w', String(w));
    u.searchParams.set('auto', 'format');
    u.searchParams.set('fit', 'crop');
    u.searchParams.set('q', w > 1200 ? '70' : '75');
    return u.toString();
  } catch {
    return url;
  }
};
export const srcSet = (url, widths = [400, 640, 960, 1280]) =>
  url && url.includes('images.unsplash.com') ? widths.map((w) => `${sized(url, w)} ${w}w`).join(', ') : undefined;
