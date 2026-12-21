import { Quote } from 'lucide-react';
import { Avatar, Reveal, Stars } from './ui';

export function TestimonialCard({ t }) {
  return (
    <figure className="card relative flex h-full flex-col p-6">
      <Quote className="absolute top-5 right-5 h-8 w-8 text-sky/20" aria-hidden="true" />
      <Stars rating={t.rating} />
      <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed text-slate-700">“{t.review}”</blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <Avatar name={t.name} src={t.image} />
        <div className="min-w-0">
          <p className="font-bold text-navy">{t.name}</p>
          <p className="text-xs text-slate-500">
            {[t.location, t.destination && `Travelled to ${t.destination}`].filter(Boolean).join(' · ')}
          </p>
        </div>
        {t.isDemo && <span className="ml-auto shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase">Demo review</span>}
      </figcaption>
    </figure>
  );
}

export default function Testimonials({ items = [] }) {
  if (!items.length) return null;
  const hasDemo = items.some((t) => t.isDemo);
  return (
    <>
      <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 scrollbar-none md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3">
        {items.map((t, i) => (
          <Reveal key={t.id} delay={i * 0.05} className="w-[85%] shrink-0 snap-center md:w-auto">
            <TestimonialCard t={t} />
          </Reveal>
        ))}
      </div>
      {hasDemo && <p className="mt-4 text-center text-xs text-slate-500">Reviews marked “Demo review” are sample content shown until genuine customer reviews are added.</p>}
    </>
  );
}
