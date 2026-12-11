'use client';

import { useState } from 'react';
import { liveYouTubeVideoId } from '../../../lib/live-match';
import { usePublicLanguage } from '../../../components/public/PublicLanguageProvider';

export function LivePrematchAudio({ url }: { url?: string | null }) {
  const { language } = usePublicLanguage();
  const [open, setOpen] = useState(false);
  const videoId = liveYouTubeVideoId(url);
  if (!url) return null;
  if (!videoId) return <p role="status" className="relative mx-auto w-full max-w-3xl p-3 text-center text-sm text-white">{language === 'en' ? 'Prematch audio unavailable. Please check the YouTube link.' : 'Muzika prije utakmice nije dostupna. Provjerite YouTube link.'}</p>;
  const playerUrl = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&controls=1&playsinline=1&rel=0`;
  return (
    <div className="mx-auto mt-6 w-full max-w-md">
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="mx-auto flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10">
        <span aria-hidden="true">{open ? 'Ⅱ' : '▶'}</span>{open ? (language === 'en' ? 'Stop music' : 'Zaustavi muziku') : (language === 'en' ? 'Play pre-match music' : 'Pusti predutakmičnu muziku')}
      </button>
      {open && <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black"><iframe title={language === 'en' ? 'Pre-match music' : 'Predutakmična muzika'} src={playerUrl} className="aspect-video w-full" allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" /></div>}
    </div>
  );
}
