import { dynamicPublicList as publicList } from '@/lib/public-data';
import { SponsorsCinematicHero } from '@/components/public/sponsors/SponsorsCinematicHero';
import Image from 'next/image';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { mediaUrl } from '../../lib/media';
import { groupSponsorsByTier, SPONSOR_TIER_META } from '../../lib/sponsor-tiers';
import { PublicText } from '../../components/public/PublicText';
import { localizeCmsValue } from '@/lib/cms-localization';

export const dynamic = 'force-dynamic';

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Sponzori', en: 'FK Gračanica — Sponsors' },
  { bs: 'Sponzori i partneri FK Gračanica', en: 'FK Gračanica sponsors and partners' },
  { alternates: { canonical: '/sponzori' } },
);

type Sponsor = {
  id: string;
  name: string;
  logoPath?: string | null;
  url?: string | null;
  tier: string;
};

async function getSponsors(): Promise<Sponsor[]> {
  return publicList<Sponsor>('/sponsors', '/sponsors');
}

export default async function SponzoriPage() {
  const sponsorsData = await getSponsors();
  const sponsors = localizeCmsValue(sponsorsData, 'bs') as Sponsor[];
  const groups = groupSponsorsByTier(sponsors);
  const hero = <SponsorsCinematicHero total={sponsors.length} premium={sponsors.filter(s => ['GENERAL', 'GOLD', 'SILVER'].includes(s.tier)).length} partner={sponsors.filter(s => ['BRONZE', 'PARTNER'].includes(s.tier)).length} />;

  if (!groups.length) {
    return (
      <div className="min-h-screen bg-background text-text">
        {hero}
        <div className="mx-auto max-w-6xl px-4 py-12 text-center text-text-muted">
          <PublicText bs="Informacije o sponzorima trenutno nisu dostupne." en="Sponsor information is not available right now." />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-16 text-text">
      {hero}

      <div className="space-y-10 pt-10 sm:space-y-14">
        {groups.map(({ tier, sponsors: tierSponsors }) => {
          const meta = SPONSOR_TIER_META[tier as keyof typeof SPONSOR_TIER_META];
          return (
            <section key={tier} className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="font-display text-h2 font-bold uppercase"><PublicText bs={meta.label} en={{ GENERAL: 'Main sponsor', GOLD: 'Gold sponsors', SILVER: 'Silver sponsors', BRONZE: 'Bronze sponsors', PARTNER: 'Partners' }[tier] ?? 'Partners'} /></h2>
              <p className="mb-6 text-sm text-text-muted"><PublicText bs={meta.subtitle} en={{ GENERAL: 'Strategic club partner', GOLD: 'Premium partners', SILVER: 'Trusted support', BRONZE: 'A community growing with us', PARTNER: 'Thank you for your trust' }[tier] ?? 'Thank you for your support'} /></p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tierSponsors.map((s) => {
                  const logo = s.logoPath ? mediaUrl(s.logoPath, 'medium') : undefined;
                  const content = (
                    <div className="glass-premium flex h-full flex-col items-center gap-4 rounded-2xl border border-border bg-surface p-6 text-center">
                      {logo ? (
                        <Image src={logo} alt={s.name} width={160} height={64} className="h-16 w-auto object-contain" />
                      ) : (
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20 text-primary-light">
                          {s.name[0]}
                        </div>
                      )}
                      <p className="font-semibold text-text">{s.name}</p>
                      <p className="text-xs uppercase tracking-wider text-text-muted">{s.tier}</p>
                    </div>
                  );
                  return s.url && /^https?:\/\//i.test(s.url) ? (
                    <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" className="block">
                      {content}
                    </a>
                  ) : (
                    <div key={s.id}>{content}</div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

    </div>
  );
}
