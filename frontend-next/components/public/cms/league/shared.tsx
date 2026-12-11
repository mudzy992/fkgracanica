import Link from 'next/link';
import { mediaUrl } from '@/lib/media';

export type FormResult = 'W' | 'D' | 'L';
export type FormMatchEntry = { result: FormResult; matchId: string; scheduledAt: string; isHome: boolean; goalsFor: number; goalsAgainst: number; opponentName: string; opponentSlug: string };
export type StandingRow = { clubId: string; clubName: string; clubSlug?: string; crestPath?: string | null; played: number; won: number; drawn: number; lost: number; goalsFor: number; goalsAgainst: number; goalDifference: number; points: number; form?: string; formMatches?: FormMatchEntry[] };
export function cn(...items: (string | boolean | undefined | null)[]) { return items.filter(Boolean).join(' '); }
export function standingRowClub(row: StandingRow) { return { name: row.clubName, crestPath: row.crestPath }; }
export function formatGoalDifference(gd: number) { return gd > 0 ? `+${gd}` : String(gd); }
export function ClubLink({ slug, name }: { slug: string; name: string }) { return <Link href={`/klub/${encodeURIComponent(slug)}`} className="font-medium text-primary-light hover:text-white hover:underline">{name}</Link>; }
export function ClubCrest({ club }: { club: { name: string; crestPath?: string | null }; size?: string }) {
  const crest = mediaUrl(club.crestPath, 'thumb');
  return crest ? <img loading="lazy" decoding="async" src={crest} alt={club.name} className="object-contain h-10 w-10" /> : <div className="flex items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary h-10 w-10" aria-hidden>{club.name.slice(0, 2).toUpperCase()}</div>;
}
