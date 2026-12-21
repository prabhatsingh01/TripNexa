import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Check, Clock, MapPin } from 'lucide-react';
import { catLabel, duration, formatINR } from '../utils/format';
import { Img } from './ui';

export function DestinationCard({ d, index = 0, className = "" }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: Math.min(index, 6) * 0.05 }}
      className={`group relative overflow-hidden rounded-3xl bg-navy shadow-card transition-shadow hover:shadow-lift ${className}`}
    >
      <Link to={`/destinations/${d.slug}`} className="block" aria-label={`Explore ${d.name}, ${d.country}`}>
        <div className="aspect-[4/5] overflow-hidden sm:aspect-[3/4]">
          <Img src={d.image} alt={`${d.name}, ${d.country}`} width={640} sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 25vw" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/30 to-transparent" />
        <div className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-navy backdrop-blur">
          From {formatINR(d.startingPrice)}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <p className="flex items-center gap-1 text-xs font-semibold text-sky">
            <MapPin className="h-3.5 w-3.5" /> {d.country}
          </p>
          <h3 className="mt-1 text-2xl font-extrabold text-white">{d.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-white/80">{d.shortDescription}</p>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-white">
            Explore <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </Link>
    </motion.article>
  );
}

export function PackageCard({ p, index = 0 }) {
  const discount = p.originalPrice && p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: Math.min(index, 6) * 0.05 }}
      className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-lift"
    >
      <Link to={`/packages/${p.slug}`} className="relative block aspect-[16/10] overflow-hidden" tabIndex={-1} aria-hidden="true">
        <Img src={p.image} alt="" width={640} sizes="(max-width: 640px) 95vw, (max-width: 1024px) 47vw, 31vw" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-navy">
            <Clock className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
            {duration(p)}
          </span>
          {discount > 0 && <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-white">Save {discount}%</span>}
        </div>
        <span className="absolute top-3 right-3 rounded-full bg-navy/80 px-2.5 py-1 text-[11px] font-semibold text-white capitalize backdrop-blur">{p.region}</span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1 text-xs font-semibold text-sky-600">
          <MapPin className="h-3.5 w-3.5" /> {p.destinationName}
        </p>
        <h3 className="mt-1.5 text-lg leading-snug font-bold">
          <Link to={`/packages/${p.slug}`} className="hover:text-sky-600">{p.title}</Link>
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          {p.durationDays} days, {p.durationNights} nights · {(p.categories || []).slice(0, 2).map(catLabel).join(' · ')}
        </p>
        <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
          {(p.inclusions || []).slice(0, 3).map((inc) => (
            <li key={inc} className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span className="line-clamp-1">{inc}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-[11px] font-medium text-slate-500 uppercase">Starting from</p>
            <p className="text-xl font-extrabold text-navy">
              {formatINR(p.price)}
              {p.originalPrice > p.price && <span className="ml-1.5 text-sm font-medium text-slate-400 line-through">{formatINR(p.originalPrice)}</span>}
            </p>
            <p className="text-[11px] text-slate-500">per person, indicative</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link to={`/packages/${p.slug}`} className="btn-outline px-3">View Details</Link>
          <Link to={`/packages/${p.slug}?book=1`} className="btn-primary px-3">Book Now</Link>
        </div>
      </div>
    </motion.article>
  );
}

export function PageHero({ title, subtitle, image, eyebrow, children }) {
  return (
    <section className="relative isolate overflow-hidden bg-navy pt-28 pb-14 sm:pt-32 sm:pb-20">
      {image && <Img src={image} alt="" eager width={1600} sizes="100vw" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/70 via-navy/60 to-navy" />
      <div className="container-x text-center">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="mx-auto max-w-3xl text-3xl font-extrabold text-white sm:text-5xl">{title}</h1>
        {subtitle && <p className="mx-auto mt-4 max-w-2xl text-base text-slate-200 sm:text-lg">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
