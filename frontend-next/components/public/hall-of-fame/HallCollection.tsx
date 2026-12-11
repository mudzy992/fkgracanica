'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Landmark } from 'lucide-react';
import { groupHallByYear, type HallEntry } from '@/lib/hall-of-fame';
import { PublicText } from '@/components/public/PublicText';
import { HofLegendCard } from './HofLegendCard';
import { HofLegendDialog } from './HofLegendDialog';
export function HallCollection({ entries }: { entries: HallEntry[] }) {
  const [active, setActive] = useState<HallEntry | null>(null);
  const sections = groupHallByYear(entries);
  return <div className="hall-collection mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12"><div className="rounded-[2rem] border border-white/10 bg-white/5 p-5 backdrop-blur-sm sm:p-6"><div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"><div className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.26em] text-amber-100"><Landmark className="h-3.5 w-3.5"/>Ekskluzivno poglavlje</div><Link href="/o-klubu" className="inline-flex items-center gap-2 self-start rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white/85 transition hover:border-amber-300/30 hover:text-white"><ArrowLeft className="h-4 w-4"/>Nazad na O klubu</Link></div></div>
    {sections.length === 0 && <p className="py-16 text-center text-text-muted"><PublicText bs="Nema unosa u Kući slavnih." en="No Hall of Fame entries."/></p>}
    {sections.map(section => <section key={section.year} className="mt-10 first:mt-8"><h2 className="font-display text-3xl font-bold tracking-tight text-amber-100 sm:text-4xl">{section.year}</h2><div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{section.entries.map(entry => <div key={entry.id}><HofLegendCard entry={entry} onOpen={setActive}/></div>)}</div></section>)}
    <div className="mt-10 rounded-[2rem] border border-amber-300/15 bg-[linear-gradient(180deg,rgba(245,158,11,0.12),rgba(15,23,42,0.25))] p-6 sm:p-8"><p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-100">Završna nota</p><p className="font-display mt-3 max-w-3xl text-2xl font-bold tracking-tight text-white sm:text-3xl">Kuća slavnih nije samo lista imena, već prostor u kojem klub čuva svoju mjeru veličine.</p><p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-base">Svaka karta ovdje predstavlja lice iza jednog razdoblja, jedne pobjede, jedne tribine i jednog osjećaja pripadnosti koji traje mnogo duže od jedne sezone.</p></div><HofLegendDialog entry={active} open={!!active} onClose={() => setActive(null)}/>
  </div>;
}
