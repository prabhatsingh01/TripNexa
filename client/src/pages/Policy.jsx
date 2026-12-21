import Seo from '../components/Seo';
import { PageHero } from '../components/Cards';
import { useSettings } from '../context/SettingsContext';

const PAGES = {
  privacy: { key: 'privacy', title: 'Privacy Policy' },
  terms: { key: 'terms', title: 'Terms and Conditions' },
  cancellation: { key: 'cancellation', title: 'Cancellation and Refund Policy' },
};

export default function Policy({ type }) {
  const { settings } = useSettings();
  const page = PAGES[type];
  const text = settings.policies?.[page.key] || '';
  return (
    <>
      <Seo title={page.title} description={text.slice(0, 155)} />
      <PageHero title={page.title} />
      <article className="container-x max-w-3xl py-12 sm:py-16">
        <div className="card space-y-4 p-6 text-[15px] leading-relaxed text-slate-700 sm:p-10">
          {text.split(/\n{1,}/).filter(Boolean).map((para, i) => <p key={i}>{para}</p>)}
          <p className="pt-4 text-sm text-slate-500">For questions, contact us at {settings.contact.email}.</p>
        </div>
      </article>
    </>
  );
}
