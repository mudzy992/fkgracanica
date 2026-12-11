import Link from 'next/link';
import type React from 'react';
import { ArrowRight } from 'lucide-react';
import { localizeCmsValue } from '@/lib/cms-localization';
import { dynamicPublicOptionalData as publicOptionalData, dynamicPublicList as publicList } from '@/lib/public-data';
import { getRequestPublicLanguage } from '@/lib/public-language-server';

export type Section = {
  id: string;
  widgetType: string;
  sortOrder: number;
  config: Record<string, unknown>;
  enabled: boolean;
};
export type Gallery = {
  id: string;
  slug: string;
  title: string;
  photos?: Array<{ id: string; path: string }>;
};
export type Sponsor = {
  id: string;
  name: string;
  logoPath?: string | null;
  url?: string | null;
  tier?: string;
};
export type Trophy = {
  id: string;
  name: string;
  year: number;
  competition?: string | null;
  imagePath?: string | null;
  description?: string | null;
  featured?: boolean;
};
export type Player = {
  id: string;
  firstName: string;
  lastName: string;
  number?: number | null;
  position?: string | null;
  photoPath?: string | null;
};
export type Season = { id: string; name: string };
export type Standing = {
  clubId: string;
  clubName: string;
  clubSlug?: string | null;
  played: number;
  points: number;
};
export type Match = {
  id: string;
  status: string;
  scheduledAt: string;
  homeScore?: number;
  awayScore?: number;
  homeClub?: { name: string };
  awayClub?: { name: string };
};
export type CmsSection = Section;

export function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (!value || typeof value !== 'object') return [];
  const record = value as { data?: unknown; items?: unknown };
  if (Array.isArray(record.data)) return record.data as T[];
  if (
    record.data &&
    typeof record.data === 'object' &&
    Array.isArray((record.data as { items?: unknown }).items)
  ) {
    return (record.data as { items: T[] }).items;
  }
  return Array.isArray(record.items) ? (record.items as T[]) : [];
}

function endpointLabel(path: string): string {
  // Paths can contain CMS-supplied IDs or queries: log only a known route family.
  const family = path.split(/[/?]/, 1)[0];
  return ['news', 'gallery', 'sponsors', 'trophies', 'clubs', 'players', 'seasons', 'statistics', 'matches', 'settings'].includes(family) ? `/${family}` : '/cms-widget';
}

export async function fetchPublic<T>(path: string): Promise<T | null> {
  return publicOptionalData(`/${path}`, endpointLabel(path), (v): v is T | null => v === null || typeof v === 'object');
}

export async function fetchLocalized<T>(path: string): Promise<T | null> {
  const [value, language] = await Promise.all([fetchPublic<unknown>(path), getRequestPublicLanguage()]);
  return value === null ? null : (localizeCmsValue(value, language) as T);
}

export async function fetchList<T>(path: string): Promise<T[]> {
  const [value, language] = await Promise.all([publicList<T>(`/${path}`, endpointLabel(path)), getRequestPublicLanguage()]);
  return localizeCmsValue(value, language) as T[];
}

export function configString(config: Record<string, unknown>, key: string, fallback = ''): string {
  return typeof config[key] === 'string' ? (config[key] as string) : fallback;
}

export function configLimit(
  config: Record<string, unknown>,
  fallback: number,
  max: number,
): number {
  const value = Number(config.limit);
  return Number.isInteger(value) && value > 0 ? Math.min(value, max) : fallback;
}

export function isSafeCmsHref(href: string): boolean {
  const destination = href.trim();
  if (!destination) return false;
  if (/^https?:\/\//i.test(destination)) return true;
  if (destination.startsWith('//') || destination.startsWith('/\\')) return false;
  return /^(?:\/|#|mailto:|tel:)/i.test(destination);
}

export function safeCmsHref(href: string | undefined | null, fallback: string): string {
  if (typeof href === 'string' && isSafeCmsHref(href)) return href.trim();
  return fallback;
}

export function SafeLink({
  href,
  children,
  className = '',
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const destination = href.trim();
  if (!isSafeCmsHref(destination)) return null;
  if (/^https?:\/\//i.test(destination))
    return (
      <a href={destination} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  return (
    <Link href={destination} className={className}>
      {children}
    </Link>
  );
}

export function SectionShell({
  id,
  title,
  children,
}: {
  id?: string;
  title?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 md:py-16">
      {title ? (
        <h2 className="mb-7 font-display text-2xl font-bold tracking-tight text-text sm:text-3xl">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

export function Buttons({ value }: { value: unknown }) {
  if (!Array.isArray(value)) return null;
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      {value.map((raw, index) => {
        if (!raw || typeof raw !== 'object') return null;
        const button = raw as { label?: unknown; url?: unknown; variant?: unknown };
        if (typeof button.label !== 'string' || typeof button.url !== 'string') return null;
        return (
          <SafeLink
            key={`${button.url}:${index}`}
            href={button.url}
            className={`inline-flex min-h-11 items-center rounded-xl px-5 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${button.variant === 'outline' ? 'border border-white/30 text-white hover:bg-white/10' : 'bg-primary text-white hover:bg-primary-light'}`}
          >
            {button.label}
            <ArrowRight aria-hidden className="ml-2 h-4 w-4" />
          </SafeLink>
        );
      })}
    </div>
  );
}
