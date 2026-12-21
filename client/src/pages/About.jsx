import { Link } from 'react-router-dom';
import { Eye, HeartHandshake, Leaf, Rocket, ShieldCheck, Smile, Target } from 'lucide-react';
import Seo from '../components/Seo';
import { PageHero } from '../components/Cards';
import { Img, Reveal } from '../components/ui';
import { useSettings } from '../context/SettingsContext';

const VALUES = [
  [ShieldCheck, 'Trust and transparency', 'Clear prices, clear inclusions, no surprises at checkout.'],
  [HeartHandshake, 'Friendly support', 'Real people who answer quickly, before and during your trip.'],
  [Rocket, 'Modern and simple', 'Easy online planning with the personal touch of a travel expert.'],
  [Leaf, 'Responsible travel', 'We partner with local guides and respect the places we visit.'],
];

export default function About() {
  const { settings } = useSettings();
  const a = settings.about;
  return (
    <>
      <Seo title="About Us: Affordable Travel Made Simple" description={a.intro} />
      <PageHero eyebrow="About us" title={`Hi, we're ${settings.brand.name}.`} subtitle={settings.brand.tagline} image="https://images.unsplash.com/photo-1539635278303-d4002c07eae3?auto=format&fit=crop&w=1800&q=70" />

      <section className="container-x grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
        <Reveal>
          <p className="eyebrow">Our story</p>
          <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Affordable travel, without compromising on quality</h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-700">{a.intro}</p>
          <p className="mt-4 leading-relaxed text-slate-600">{a.story}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/destinations" className="btn-primary">Explore destinations</Link>
            <Link to="/contact" className="btn-outline">Talk to us</Link>
          </div>
        </Reveal>
        <Reveal delay={0.1} className="grid grid-cols-2 gap-3">
          <Img src="https://images.unsplash.com/photo-1503220317375-aaad61436b1b?auto=format&fit=crop&w=800&q=70" alt="Traveller with a backpack looking at a lake" width={640} className="aspect-[3/4] w-full rounded-3xl object-cover" />
          <Img src="https://images.unsplash.com/photo-1530789253388-582c481c54b0?auto=format&fit=crop&w=800&q=70" alt="Traveller watching hot air balloons" width={640} className="mt-10 aspect-[3/4] w-full rounded-3xl object-cover" />
        </Reveal>
      </section>

      <section className="bg-white py-16 sm:py-20">
        <div className="container-x grid gap-5 md:grid-cols-2">
          <Reveal className="rounded-3xl bg-navy p-8 text-white sm:p-10">
            <Target className="h-10 w-10 text-accent" />
            <h2 className="mt-4 text-2xl font-extrabold text-white">Our mission</h2>
            <p className="mt-3 text-lg leading-relaxed text-slate-200">{a.mission}</p>
          </Reveal>
          <Reveal delay={0.1} className="rounded-3xl bg-gradient-to-br from-sky to-sky-600 p-8 text-white sm:p-10">
            <Eye className="h-10 w-10 text-navy" />
            <h2 className="mt-4 text-2xl font-extrabold text-white">Our vision</h2>
            <p className="mt-3 text-lg leading-relaxed text-white/95">{a.vision}</p>
          </Reveal>
        </div>
      </section>

      <section className="container-x py-16 sm:py-24">
        <h2 className="text-center text-3xl font-extrabold sm:text-4xl">What we stand for</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(([Icon, t, s], i) => (
            <Reveal key={t} delay={i * 0.05} className="card p-6">
              <Icon className="h-8 w-8 text-accent" />
              <h3 className="mt-3 text-lg font-bold">{t}</h3>
              <p className="mt-1 text-slate-600">{s}</p>
            </Reveal>
          ))}
        </div>
        <div className="mt-14 rounded-3xl bg-white p-8 text-center shadow-card sm:p-12">
          <Smile className="mx-auto h-10 w-10 text-sky-600" />
          <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">Ready for your next journey?</h2>
          <p className="mx-auto mt-2 max-w-xl text-slate-600">Tell us your dream destination and budget. We will handle the rest.</p>
          <Link to="/plan-your-trip" className="btn-primary mt-6">Plan my trip</Link>
        </div>
      </section>
    </>
  );
}
