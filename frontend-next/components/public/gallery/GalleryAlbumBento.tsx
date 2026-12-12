'use client';
import { useEffect, useRef, useState } from 'react';
import { ZoomIn } from 'lucide-react';
import { mediaUrl } from '@/lib/media-url';
import { moveGalleryIndex } from '@/lib/gallery-lightbox.mjs';

type Photo = { id: string; path: string; caption?: string | null };
const spans = [
  'col-span-2 row-span-2 min-h-[140px] sm:min-h-[180px]',
  'col-span-1 row-span-1 min-h-[68px] sm:min-h-[84px]',
  'col-span-1 row-span-1 min-h-[68px] sm:min-h-[84px]',
  'col-span-1 row-span-2 min-h-[140px] sm:min-h-[180px]',
  'col-span-1 row-span-1 min-h-[68px] sm:min-h-[84px]',
  'col-span-2 row-span-1 min-h-[76px] sm:min-h-[96px]',
];
const control = 'inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-bold leading-none text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-10 sm:px-5 sm:text-base lg:h-11 lg:px-6 xl:h-10 xl:px-5 xl:text-[15px]';

export function GalleryAlbumBento({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIndex(null);
      if (event.key === 'ArrowLeft') setIndex((current) => moveGalleryIndex(current, -1, photos.length));
      if (event.key === 'ArrowRight') setIndex((current) => moveGalleryIndex(current, 1, photos.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, photos.length]);
  useEffect(() => {
    if (index === null) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => { document.body.style.overflow = overflow; opener.current?.focus({ preventScroll: true }); };
    // Focus and scroll lock belong to the open/closed lifecycle, not each photo change.
  }, [index === null]);
  const current = index === null ? null : photos[index];
  return <>
    <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4 md:[grid-auto-rows:minmax(84px,auto)]">{photos.map((photo, i) => <button key={photo.id} type="button" aria-label={photo.caption ? `Otvori: ${photo.caption}` : 'Otvori fotografiju'} onClick={(event) => { opener.current = event.currentTarget; setIndex(i); }} className={`group relative cursor-zoom-in overflow-hidden rounded-xl border border-white/10 bg-background/50 card-lift transition-transform ${spans[i % spans.length]}`}>
      <img src={mediaUrl(photo.path, 'medium')} alt={photo.caption ?? ''} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /><div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent opacity-50 transition-opacity group-hover:opacity-80" /><span className="pointer-events-none absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white/90 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100"><ZoomIn size={14} /></span>{photo.caption && <span className="pointer-events-none absolute bottom-0 left-0 right-0 truncate px-2 py-1.5 text-left text-[10px] font-medium uppercase tracking-wide text-white/75 sm:text-xs">{photo.caption}</span>}
    </button>)}</div>
    {current && index !== null && <div role="dialog" aria-modal="true" aria-label="Pregled fotografije" className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
      <button type="button" tabIndex={-1} aria-label="Zatvori pregled" className="absolute inset-0 h-full w-full cursor-default" onClick={() => setIndex(null)} />
      <button ref={closeRef} type="button" className={`absolute z-20 right-4 top-4 ${control}`} onClick={() => setIndex(null)}>Zatvori</button>
      {index > 0 && <button type="button" aria-label="Prethodna fotografija" className={`absolute z-20 left-4 ${control}`} onClick={(event) => { event.stopPropagation(); setIndex(index - 1); }}>‹</button>}
      <img loading="lazy" decoding="async" src={mediaUrl(current.path, 'original')} alt={current.caption ?? ''} className="relative z-10 max-h-[90vh] max-w-full object-contain" />
      {index < photos.length - 1 && <button type="button" aria-label="Sljedeća fotografija" className={`absolute z-20 right-16 ${control}`} onClick={(event) => { event.stopPropagation(); setIndex(index + 1); }}>›</button>}
    </div>}
  </>;
}
