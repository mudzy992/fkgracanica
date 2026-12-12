import { dynamicPublicList as publicList } from '@/lib/public-data';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { localizeCmsValue } from '../../lib/cms-localization';
import { leagueEdition, pickDefaultCalendarId, type CalendarSeason } from '../../lib/season-utils';
import { LeagueClient } from './LeagueClient';
import type { StandingRow as Standing } from '../../components/public/cms/league/shared';

export const dynamic = 'force-dynamic';
export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Liga', en: 'FK Gračanica — League' },
  { bs: 'Tabela i rezultati lige', en: 'League standings and results' },
  { alternates: { canonical: '/liga' } },
);
export default async function LigaPage() {
  const seasons = localizeCmsValue(await publicList<CalendarSeason>('/seasons', '/seasons'), 'bs') as CalendarSeason[];
  const initialId = pickDefaultCalendarId(seasons);
  const edition = leagueEdition(seasons.find((season) => season.id === initialId));
  const standings = edition ? localizeCmsValue(await publicList<Standing>(`/statistics/standings?seasonId=${encodeURIComponent(edition.id)}`, '/statistics/standings'), 'bs') as Standing[] : [];
  return <LeagueClient seasons={seasons} initialId={initialId} initialStandings={standings} />;
}
