'use client';
import { useMemo, useState } from 'react';
import { museumCategoryLabel } from '@/lib/museum-categories';
import { filterMuseumItems } from '@/lib/museum-filter';
import { mediaUrl } from '@/lib/media-url';
import { SafeCmsHtml } from '@/lib/safe-cms-html';
import { PublicText } from '@/components/public/PublicText';

export type MuseumItem = { id: string; title: string; description?: string | null; year?: number | null; imagePath?: string | null; category?: string | null };
const common = 'inline-flex items-center justify-center gap-2 rounded-lg sm:text-[16px] lg:text-[16px] xl:text-[15px] leading-none tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 h-8 px-3 text-[14px] font-semibold xl:h-7 xl:px-2.5 xl:text-[13px]';
function FilterButton({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className={`${common} ${active ? 'bg-primary text-white hover:bg-primary-light hover:text-background' : 'border border-[var(--border-subtle)] bg-background hover:bg-surface text-text'}`}>{children}</button>;
}
export function MuseumCollection({ items }: { items: MuseumItem[] }) {
  const [year, setYear] = useState<number>();
  const [category, setCategory] = useState<string>();
  const years = useMemo(() => [...new Set(items.flatMap(i => i.year != null ? [i.year] : []))].sort((a, b) => b - a), [items]);
  const categories = useMemo(() => [...new Set(items.flatMap(i => i.category ? [i.category] : []))].sort(), [items]);
  const filtered = filterMuseumItems(items, year, category);
  return <div className="museum-collection mx-auto w-full max-w-6xl px-4 sm:px-6 py-10 sm:py-12"><div className="space-y-4"><div className="flex flex-wrap gap-2"><FilterButton active={year == null} onClick={() => setYear(undefined)}>Sve godine</FilterButton>{years.map(y => <FilterButton key={y} active={year === y} onClick={() => setYear(y)}>{y}</FilterButton>)}</div>{categories.length > 0 && <div className="flex flex-wrap gap-2"><FilterButton active={!category} onClick={() => setCategory(undefined)}>Sve kategorije</FilterButton>{categories.map(c => <FilterButton key={c} active={category === c} onClick={() => setCategory(c)}>{museumCategoryLabel(c)}</FilterButton>)}</div>}</div>
    <div className="mt-10"><div className="mb-5 flex items-center gap-3"><div className="h-px flex-1 bg-gradient-to-r from-primary-light/30 to-transparent"/><h2 className="font-display shrink-0 text-sm font-bold uppercase tracking-[0.2em] text-primary-light"><PublicText bs="Zbirka" en="Collection"/></h2><div className="h-px flex-1 bg-gradient-to-l from-primary-light/30 to-transparent"/></div>{filtered.length === 0 && <p className="py-16 text-center text-text-muted"><PublicText bs="Nema predmeta u muzeju." en="No exhibits in the museum."/></p>}
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(item => <div key={item.id}><article className="border-gradient-club glass-premium card-lift h-full overflow-hidden rounded-2xl">{item.imagePath ? <img loading="lazy" decoding="async" src={mediaUrl(item.imagePath, 'medium')} alt="" className="h-44 w-full object-cover sm:h-48"/> : <div className="flex h-44 items-center justify-center bg-primary/10 sm:h-48"><span className="font-display text-3xl font-bold text-primary-light/40">{item.year ?? '·'}</span></div>}<div className="p-5">{item.year != null && <p className="text-sm font-bold tabular-nums text-primary-light">{item.year}</p>}<h2 className="font-display mt-1 text-lg font-semibold text-text">{item.title}</h2>{item.category && <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-text-muted">{museumCategoryLabel(item.category)}</p>}{item.description && <SafeCmsHtml html={item.description} className="rich-content mt-3 text-sm text-text-muted"/>}</div></article></div>)}</div>
    </div>
  </div>;
}
