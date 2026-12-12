'use client';

import { mediaUrl } from '../../../lib/media';
type Sponsor = { id: string; name: string; logoPath?: string | null; url?: string | null };

function safeSponsorUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}


export function SponsorMarquee({ sponsors, reverse = false }: { sponsors: Sponsor[]; reverse?: boolean }) {
  if (!sponsors.length) return null;
  return <div className="sponsors-marquee-mask relative overflow-hidden py-2"><div className={`sponsors-marquee-track flex w-max gap-6 ${reverse ? 'sponsors-marquee-reverse' : ''}`}>{[...sponsors, ...sponsors].map((sponsor, index) => {
    const href = safeSponsorUrl(sponsor.url);
    const content = <div className="flex h-20 w-44 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-background px-6 shadow-sm transition hover:border-accent/30 hover:shadow-md">{sponsor.logoPath ? <img loading="lazy" decoding="async" src={mediaUrl(sponsor.logoPath, 'thumb')} alt={sponsor.name} className="max-h-12 max-w-full object-contain" /> : <span className="text-center text-sm font-semibold text-text-muted">{sponsor.name}</span>}</div>;
    return href ? <a key={`${sponsor.id}-${index}`} href={href} target="_blank" rel="noopener noreferrer" title={sponsor.name} className="shrink-0" aria-hidden={index >= sponsors.length ? true : undefined} tabIndex={index >= sponsors.length ? -1 : undefined}>{content}</a> : <div key={`${sponsor.id}-${index}`} aria-hidden={index >= sponsors.length ? true : undefined}>{content}</div>;
  })}</div></div>;
}

