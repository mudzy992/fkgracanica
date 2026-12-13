import { dynamicPublicList as publicList, dynamicPublicData as publicData } from '@/lib/public-data';
import { ClubStoryColdOpen } from '@/components/public/story/ClubStoryColdOpen';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { PublicText } from '../../components/public/PublicText';
import { localizeCmsValue } from '@/lib/cms-localization';

export const dynamic = 'force-dynamic';

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — O klubu', en: 'FK Gračanica — About the Club' },
  { bs: 'Historija i priča FK Gračanica', en: 'The history and story of FK Gračanica' },
  { alternates: { canonical: '/o-klubu' } },
);

type TimelineEvent = { id: string; year: number; title: string; description?: string | null; imagePath?: string | null; sortOrder?: number | null };
type Club = { id: string; name: string; crestPath?: string | null; logoPath?: string | null };

async function getTimeline(): Promise<TimelineEvent[]> {
  return publicList<TimelineEvent>('/club-timeline', '/club-timeline');
}

export default async function OKlubuPage() {
  const [chaptersData, club] = await Promise.all([getTimeline(), publicData('/clubs/own', '/clubs/own', (value): value is Club | null => value === null || (!!value && typeof value === 'object' && 'id' in value && typeof value.id === 'string' && 'name' in value && typeof value.name === 'string'))]);
  const chapters = (localizeCmsValue(chaptersData, 'bs') as TimelineEvent[]).slice().sort((a, b) => a.year - b.year || (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  if (!chapters.length) {
    return (
      <div className="min-h-screen bg-background text-text">
        <ClubStoryColdOpen club={club} />
        <div id="story-film" />
        <div className="mx-auto max-w-6xl px-4 py-12 text-center text-text-muted">
          <PublicText bs="Historija kluba trenutno nije dostupna." en="The club history is not available right now." />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-16 text-text">
      <ClubStoryColdOpen club={club} firstYear={chapters[0].year} />
      <div id="story-film" className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
        {chapters
          .map((c) => (
            <div key={c.id} className="glass-premium rounded-2xl border border-border bg-surface p-6">
              <p className="text-sm font-bold text-primary-light">{c.year}</p>
              <h3 className="font-display text-h2 font-bold">{c.title}</h3>
              {c.description ? <p className="mt-3 text-text-muted">{c.description}</p> : null}
            </div>
          ))}
      </div>
    </div>
  );
}
