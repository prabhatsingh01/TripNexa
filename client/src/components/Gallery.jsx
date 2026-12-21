import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { assetUrl } from '../services/api';
import { sized } from '../utils/format';
import { Img } from './ui';

/** Responsive photo grid with a keyboard-friendly lightbox. */
export default function Gallery({ images = [], alt = '' }) {
  const [index, setIndex] = useState(null);
  if (!images.length) return null;
  const go = (d) => setIndex((i) => (i + d + images.length) % images.length);

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {images.map((src, i) => (
          <button key={src + i} type="button" onClick={() => setIndex(i)} className={`group overflow-hidden rounded-2xl ${i === 0 && images.length > 2 ? 'col-span-2 row-span-2' : ''}`} aria-label={`Open photo ${i + 1} of ${alt}`}>
            <Img src={src} alt={`${alt} photo ${i + 1}`} width={i === 0 ? 960 : 480} className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${i === 0 && images.length > 2 ? 'aspect-square sm:aspect-[4/3]' : 'aspect-[4/3]'}`} />
          </button>
        ))}
      </div>
      <AnimatePresence>
        {index !== null && (
          <motion.div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Photo viewer"
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setIndex(null);
              if (e.key === 'ArrowRight') go(1);
              if (e.key === 'ArrowLeft') go(-1);
            }}
            ref={(el) => el?.focus()}
          >
            <img src={sized(assetUrl(images[index]), 1600)} alt={`${alt} photo ${index + 1}`} className="max-h-[85vh] max-w-full rounded-xl object-contain" />
            <button type="button" className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" onClick={() => setIndex(null)} aria-label="Close"><X /></button>
            {images.length > 1 && (
              <>
                <button type="button" className="absolute left-3 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeft /></button>
                <button type="button" className="absolute right-3 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" onClick={() => go(1)} aria-label="Next photo"><ChevronRight /></button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
