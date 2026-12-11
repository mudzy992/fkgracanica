'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { mediaUrl } from '@/lib/media';

type Photo = { id: string; path: string; caption?: string | null };

export function GalleryPhotoGrid({ photos, viteWidget = false }: { photos: Photo[]; viteWidget?: boolean }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const close = () => setActiveIndex(null);
  const move = (offset: number) => setActiveIndex((current) => current === null ? null : (current + offset + photos.length) % photos.length);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveIndex(null);
      if (event.key === 'ArrowLeft') setActiveIndex((current) => current === null ? null : (current - 1 + photos.length) % photos.length);
      if (event.key === 'ArrowRight') setActiveIndex((current) => current === null ? null : (current + 1) % photos.length);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, photos.length]);

  return <>
    <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {photos.map((photo, index) => <figure key={photo.id} className={viteWidget ? 'overflow-hidden rounded-lg' : 'overflow-hidden rounded-xl border border-border bg-surface'}>
        <button type="button" onClick={() => setActiveIndex(index)} aria-label={`Otvori fotografiju ${index + 1}${photo.caption ? `: ${photo.caption}` : ''}`} className={viteWidget ? 'w-full cursor-zoom-in' : 'block w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary'}>
          <img src={mediaUrl(photo.path, 'medium')} alt={photo.caption ?? ''} loading="lazy" decoding="async" className={viteWidget ? 'w-full object-cover transition hover:opacity-90' : 'max-h-[32rem] w-full object-cover transition hover:opacity-90'} />
        </button>
        {photo.caption ? <figcaption className={viteWidget ? 'p-2 text-sm text-text-muted' : 'p-3 text-sm text-text-muted'}>{photo.caption}</figcaption> : null}
      </figure>)}
    </div>
    {activeIndex !== null && photos[activeIndex] ? <div className="fixed inset-0 z-[100] grid place-items-center bg-black/95 p-4">
      <button type="button" aria-hidden="true" tabIndex={-1} onClick={close} className="absolute inset-0 h-full w-full cursor-default" />
      <div role="dialog" aria-modal="true" aria-label="Pregled fotografije" className="pointer-events-none relative z-10 grid h-full w-full place-items-center">
      <button type="button" aria-label="Zatvori pregled" onClick={close} className="pointer-events-auto absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><X aria-hidden className="h-6 w-6" /></button>
      {photos.length > 1 ? <button type="button" aria-label="Prethodna fotografija" onClick={(event) => { event.stopPropagation(); move(-1); }} className="pointer-events-auto absolute left-3 grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-6"><ChevronLeft aria-hidden className="h-7 w-7" /></button> : null}
      <figure className="pointer-events-auto max-h-full max-w-full">
        <img src={mediaUrl(photos[activeIndex].path, 'original')} alt={photos[activeIndex].caption ?? ''} className="max-h-[82vh] max-w-[90vw] object-contain" />
        {photos[activeIndex].caption ? <figcaption className="mt-3 text-center text-sm text-white/80">{photos[activeIndex].caption}</figcaption> : null}
        <p className="mt-1 text-center text-xs text-white/80">{activeIndex + 1} / {photos.length}</p>
      </figure>
      {photos.length > 1 ? <button type="button" aria-label="Sljedeća fotografija" onClick={(event) => { event.stopPropagation(); move(1); }} className="pointer-events-auto absolute right-3 grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-6"><ChevronRight aria-hidden className="h-7 w-7" /></button> : null}
      </div>
    </div> : null}
  </>;
}
