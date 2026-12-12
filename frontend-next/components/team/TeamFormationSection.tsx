import { mediaUrl } from '@/lib/media';
import { NewsSectionTitle } from '../news/NewsSectionTitle';
import { PitchMarkings } from './PitchMarkings';

export type TeamPlayer = { id: string; firstName: string; lastName: string; number?: number | null; photoPath?: string | null; position?: string | null };
export type SquadSlot = { id: string; lineRole: string; positionX: number; positionY: number; isBench: boolean; player?: TeamPlayer | null };
type Squad = { formation?: { def: number; mid: number; fwd: number } | null; slots: SquadSlot[] };
const labels: Record<string, string> = { GK: 'Golman', DEF: 'Odbrana', MID: 'Vezni', FWD: 'Napadač' };
function FormationPitch({ slots, horizontal }: { slots: SquadSlot[]; horizontal: boolean }) {
  return <div className={`relative overflow-hidden rounded-2xl shadow-lg border border-primary/20 bg-gradient-to-b from-emerald-900/95 via-emerald-800/85 to-emerald-950 shadow-[0_0_48px_rgba(0,102,255,0.12)] ${horizontal ? 'aspect-[16/9] w-full' : 'aspect-[3/4] w-full mx-auto max-w-md'}`}>
    <PitchMarkings horizontal={horizontal} />
    {slots.filter((slot) => !slot.isBench).map((slot) => <div key={slot.id} className="absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: `${horizontal ? slot.positionX : slot.positionY}%`, top: `${horizontal ? slot.positionY : 100 - slot.positionX}%` }}>
      <button type="button" disabled className="flex flex-col items-center gap-0.5"><div className={`flex shrink-0 items-center justify-center ${!horizontal ? 'size-9 md:size-11' : ''}`}><div className={!horizontal ? 'origin-center' : ''}>
        {slot.player?.photoPath ? <img loading="lazy" decoding="async" src={mediaUrl(slot.player.photoPath, 'thumb')} alt="" className="h-9 w-9 rounded-full border-2 border-white object-cover md:h-11 md:w-11" /> : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white md:h-11 md:w-11 md:text-xs">{slot.player?.number ?? labels[slot.lineRole]?.slice(0, 2) ?? '?'}</div>}
      </div></div><span className={`truncate text-center font-medium leading-tight text-white max-w-[4.5rem] text-[9px] md:max-w-20 md:text-[10px] ${!horizontal ? 'mt-0.5' : ''}`}>{slot.player ? `${slot.player.firstName[0]}. ${slot.player.lastName}` : labels[slot.lineRole]}</span></button>
    </div>)}
  </div>;
}
export function TeamFormationSection({ squad }: { squad: Squad }) {
  const formation = squad.formation;
  return <section><NewsSectionTitle>Startna postava</NewsSectionTitle><div className="border-gradient-club glass-premium overflow-hidden rounded-3xl p-4 sm:p-6 md:p-8">
    {formation && <div className="mb-5 flex justify-center"><span className="rounded-full border border-primary/35 bg-primary/15 px-5 py-2 font-display text-sm font-bold uppercase tracking-[0.25em] text-primary-light glow-blue">{formation.def}-{formation.mid}-{formation.fwd}</span></div>}
    <div className="hidden lg:block"><FormationPitch slots={squad.slots} horizontal /></div><div className="lg:hidden"><FormationPitch slots={squad.slots} horizontal={false} /></div>
  </div></section>;
}
