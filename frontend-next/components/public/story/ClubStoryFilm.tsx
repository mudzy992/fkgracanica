'use client';
import { useEffect, useRef, useState } from 'react';
import { mediaUrl } from '@/lib/media-url';
import { SafeCmsHtml } from '@/lib/safe-cms-html';

export type StoryEvent = { id: string; year: number; title: string; description?: string | null; imagePath?: string | null };

function ExpandableRichContent({ html }: { html: string }) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(html.length > 300);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || expanded) return;
    const observer = new ResizeObserver(() => setOverflows(node.scrollHeight > node.clientHeight + 1 || html.length > 300));
    observer.observe(node);
    return () => observer.disconnect();
  }, [html, expanded]);
  return <div><div ref={ref} className={`${expanded ? '' : 'line-clamp-5'} mt-4 text-base text-text-muted sm:text-lg`}><SafeCmsHtml html={html} className="rich-content [&_p]:text-inherit" /></div>{(expanded || overflows) && <button type="button" onClick={() => setExpanded(value => !value)} className="mt-2 text-sm font-semibold text-primary-light transition hover:text-text">{expanded ? 'Prikaži manje' : 'Pročitaj više'}</button>}</div>;
}

export function ClubStoryFilm({ events }: { events: StoryEvent[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState(events[0]?.id ?? '');
  useEffect(() => {
    const nodes = root.current?.querySelectorAll<HTMLElement>('[data-chapter-id]');
    if (!nodes) return;
    const observer = new IntersectionObserver(entries => {
      const best = entries.filter(entry => entry.isIntersecting && entry.intersectionRatio >= .45).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      const id = best?.target.getAttribute('data-chapter-id');
      if (id) setActiveId(id);
    }, { threshold: [.25, .45, .6] });
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [events]);
  const select = (id: string) => {
    setActiveId(id);
    document.getElementById(`story-chapter-${id}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const activeYear = events.find(event => event.id === activeId)?.year;
  const buttons = (mobile: boolean) => events.map(event => <li key={event.id} className={mobile ? 'shrink-0' : undefined}><button type="button" onClick={() => select(event.id)} aria-current={event.id === activeId ? 'true' : undefined} className={`rounded-full px-3 ${mobile ? 'py-1.5' : 'py-1'} text-[11px] font-semibold tracking-wider transition ${event.id === activeId ? 'bg-primary text-white' : mobile ? 'glass-premium text-text-muted' : 'text-text-muted hover:text-text'}`}>{event.year}</button></li>);
  return <div id="story-film" ref={root} className="snap-y snap-mandatory">
    <nav aria-label="Era" className="pointer-events-none fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 lg:flex"><p className="font-display text-2xl font-bold text-text">{activeYear}</p><ul className="pointer-events-auto flex flex-col items-end gap-1.5">{buttons(false)}</ul></nav>
    <nav aria-label="Era" className="pointer-events-none fixed inset-x-0 bottom-3 z-30 px-4 lg:hidden"><ul className="pointer-events-auto mx-auto flex max-w-6xl gap-2 overflow-x-auto pb-1">{buttons(true)}</ul></nav>
    {events.map(event => { const image = mediaUrl(event.imagePath, 'original'); return <section key={event.id} id={`story-chapter-${event.id}`} data-chapter-id={event.id} aria-label={`${event.year} ${event.title}`} className="relative min-h-dvh snap-start snap-always overflow-hidden"><div className="sticky top-0 min-h-dvh overflow-hidden">
      <div className="story-grain absolute inset-0 overflow-hidden">{image ? <div className="absolute -inset-[12%]"><img loading="lazy" decoding="async" src={image} alt="" className="h-full w-full object-cover grayscale" aria-hidden /></div> : <div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" />}<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,102,255,0.16),transparent_55%)]" /><div className="absolute inset-0" style={{background: 'linear-gradient(to right, rgba(5,10,20,0.88), rgba(30,58,138,0.55)), linear-gradient(to top, rgba(5,10,20,0.94), transparent 45%)'}} /></div>
      <p aria-hidden className="font-display pointer-events-none absolute left-1 top-24 z-[1] select-none text-[clamp(4.5rem,16vw,10rem)] font-bold leading-none text-white/25 drop-shadow-[0_2px_18px_rgba(0,0,0,0.55)] sm:top-20">{event.year}</p>
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col justify-end px-4 pb-28 pt-24 sm:px-6 lg:pb-24 lg:pr-28"><div className="max-w-xl rounded-[1.75rem] border border-white/10 bg-slate-950/35 p-6 backdrop-blur-sm sm:p-8"><p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light">{event.year}</p><h2 className="font-display mt-3 text-3xl font-bold tracking-tight text-text sm:text-4xl md:text-5xl">{event.title}</h2>{event.description && <ExpandableRichContent html={event.description} />}</div></div>
    </div></section>; })}
  </div>;
}
