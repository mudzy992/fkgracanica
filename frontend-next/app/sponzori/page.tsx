import { dynamicPublicList as publicList } from '@/lib/public-data';
import { SponsorsCinematicHero } from '@/components/public/sponsors/SponsorsCinematicHero';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { groupSponsorsByTier } from '../../lib/sponsor-tiers';
import { SponsorsTierSection } from '@/components/public/sponsors/SponsorsTierSection';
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
        {groups.map(({ tier, sponsors: tierSponsors }) => <SponsorsTierSection key={tier} tier={tier} sponsors={tierSponsors} />)}
      </div>

    </div>
  );
}
