import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import { mediaUrl } from '@/lib/media-url';

type Club = { name: string; crestPath?: string | null; logoPath?: string | null } | null;
export function ClubStoryColdOpen({ club, firstYear }: { club: Club; firstYear?: number }) {
  const crest = mediaUrl(club?.crestPath ?? club?.logoPath, 'medium');
  return <header className="story-grain relative -mt-16 flex min-h-dvh items-center overflow-hidden">
    <div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" />
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,102,255,0.22),transparent_55%)]" />
    <div className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
    <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center px-4 pb-20 pt-28 text-center sm:px-6">
      {crest && <div className="relative mb-8"><div className="absolute inset-0 scale-150 rounded-full bg-primary/20 blur-2xl" /><Image width={128} height={128} priority src={crest} alt="" className="relative h-24 w-24 object-contain drop-shadow-[0_0_30px_rgba(96,165,250,0.35)] sm:h-28 sm:w-28 md:h-32 md:w-32" /></div>}
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light sm:text-sm">{club?.name ?? 'FK Gračanica'}</p>
      <h1 className="font-display mt-4 max-w-3xl text-4xl font-bold tracking-tight text-text sm:text-5xl md:text-6xl">{firstYear ? `Od ${firstYear}. srce Gračanice.` : 'Naša priča.'}</h1>
      <a href="#story-film" aria-label="Nastavi priču" className="mt-16 text-text-muted transition hover:text-text"><ChevronDown size={32} className="motion-safe:animate-bounce" /></a>
    </div>
  </header>;
}
