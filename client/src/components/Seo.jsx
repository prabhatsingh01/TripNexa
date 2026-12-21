import { useLocation } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';

/**
 * Per-page SEO. React 19 hoists <title>, <meta> and <link> rendered anywhere into <head>.
 * `schema` is an optional Schema.org object rendered as JSON-LD.
 */
export default function Seo({ title, description, image, type = 'website', schema, noindex = false }) {
  const { settings } = useSettings();
  const { pathname } = useLocation();
  const brand = settings.brand?.name || 'Tripnexa';
  const fullTitle = title ? `${title} | ${brand}` : settings.seo?.defaultTitle || `${brand} | ${settings.brand?.tagline || ''}`;
  const desc = (description || settings.seo?.defaultDescription || '').slice(0, 160);
  const img = image || settings.seo?.ogImage;
  const url = typeof window !== 'undefined' ? `${window.location.origin}${pathname}` : pathname;

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      {img && <meta property="og:image" content={img} />}
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      {img && <meta name="twitter:image" content={img} />}
      {schema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      )}
    </>
  );
}
