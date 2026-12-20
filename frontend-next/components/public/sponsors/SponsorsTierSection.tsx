import Image from 'next/image';
import { NewsSectionTitle } from '@/components/news/NewsSectionTitle';
import { mediaUrl } from '@/lib/media-url';
import { SPONSOR_TIER_META, type Sponsor, type SponsorTierKey } from '@/lib/sponsor-tiers';

const grid = { GENERAL: 'grid max-w-3xl gap-4 sm:gap-6 mx-auto w-full', GOLD: 'grid gap-4 sm:grid-cols-2 sm:gap-6', SILVER: 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3', BRONZE: 'grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4', PARTNER: 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6' };
const styles = {
 GENERAL: ['border-gradient-club glass-premium card-lift rounded-2xl p-6 sm:p-10','h-20 max-h-24 w-full object-contain sm:h-24 sm:max-h-28 md:h-32','text-lg font-semibold tracking-tight text-text sm:text-xl md:text-2xl'],
 GOLD: ['border-gradient-club glass-premium card-lift rounded-xl p-5 sm:p-8','h-16 w-full object-contain sm:h-20','text-sm font-semibold text-text sm:text-base'],
 SILVER: ['glass-premium card-lift rounded-xl p-4 sm:p-6','h-12 w-full object-contain sm:h-14','text-sm font-semibold text-text'],
 BRONZE: ['glass-premium card-lift rounded-lg p-4 sm:p-5','h-10 w-full object-contain sm:h-12','text-sm font-medium text-text'],
 PARTNER: ['glass-premium card-lift rounded-lg p-3 sm:p-4','h-9 w-full object-contain sm:h-10','text-xs font-medium text-text-muted'],
} as const;
function Wrap({ sponsor, children, className }: { sponsor: Sponsor; children: React.ReactNode; className?: string }) {
  return sponsor.url && /^https?:\/\//i.test(sponsor.url) ? <a href={sponsor.url} target="_blank" rel="noopener noreferrer" className={className} title={sponsor.name}>{children}</a> : <div className={className}>{children}</div>;
}
export function SponsorsTierSection({ tier, sponsors }: { tier: SponsorTierKey; sponsors: Sponsor[] }) {
  const meta = SPONSOR_TIER_META[tier];
  if (tier === 'GENERAL' && sponsors.length === 1) {
    const sponsor = sponsors[0], logo = mediaUrl(sponsor.logoPath, 'medium');
    return <div className="mx-auto max-w-6xl px-4 sm:px-6"><Wrap sponsor={sponsor} className="block card-lift"><div className="border-gradient-club glass-premium relative overflow-hidden rounded-3xl p-8 text-center md:p-12"><div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary-light/5" /><div className="relative z-10"><span className="mb-6 inline-block rounded-full bg-white/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-primary-light">{meta.label}</span>{logo ? <><Image width={320} height={128} loading="lazy" decoding="async" src={logo} alt={sponsor.name} className="mx-auto max-h-24 object-contain" /><h3 className="font-display mt-4 text-2xl font-bold uppercase text-text">{sponsor.name}</h3></> : <p className="font-display text-3xl font-bold uppercase text-text">{sponsor.name}</p>}</div></div></Wrap></div>;
  }
  return <section className="mx-auto max-w-6xl px-4 sm:px-6"><NewsSectionTitle>{meta.label}</NewsSectionTitle><p className="-mt-2 mb-6 text-center text-sm text-text-muted">{meta.subtitle}</p><div className={grid[tier]}>{sponsors.map(sponsor => { const [wrap, logoStyle, name] = styles[tier]; const logo = mediaUrl(sponsor.logoPath, tier === 'GENERAL' ? 'medium' : 'thumb'); return <Wrap key={sponsor.id} sponsor={sponsor} className="block h-full w-full"><div className={`flex h-full w-full flex-col items-center justify-center gap-2 text-center sm:gap-3 ${wrap}`}>{logo && <Image width={320} height={128} loading="lazy" decoding="async" src={logo} alt={sponsor.name} className={logoStyle} />}<span className={`${name} ${tier === 'PARTNER' && logo ? 'line-clamp-2' : ''}`}>{sponsor.name}</span></div></Wrap>; })}</div></section>;
}
