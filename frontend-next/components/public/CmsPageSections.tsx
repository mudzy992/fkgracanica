import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Ticket, Users } from 'lucide-react';
import { mediaUrl } from '@/lib/media';
import { isCmsWidgetEnabled } from '@/lib/public-site';
import { SafeCmsHtml } from '@/lib/safe-cms-html';
import {
  NewsCompactCard,
  NewsFeaturedCard,
  NewsGridCard,
  type NewsItem,
} from '@/components/news/NewsCards';
import { GalleryPhotoGrid } from '@/components/public/GalleryPhotoGrid';
import { PublicText } from '@/components/public/PublicText';
import { localizeCmsValue } from '@/lib/cms-localization';
import type { PublicLanguage } from '@/lib/public-language';
import {
  Buttons,
  configLimit,
  configString,
  fetchList,
  fetchLocalized,
  fetchPublic,
  isSafeCmsHref,
  safeCmsHref,
  SafeLink,
  SectionShell,
  type CmsSection,
  type Gallery,
  type Match,
  type Player,
  type Season,
  type Section,
  type Sponsor,
  type Standing,
  type Trophy,
} from '@/components/public/cms/cms-section-helpers';
import { NewsletterInlineForm } from '@/components/public/cms/NewsletterInlineForm';

async function Widget({ section, language }: { section: CmsSection; language: PublicLanguage }) {
  const { widgetType, config } = section;
  const title = configString(config, 'title', configString(config, 'heading'));
  if (widgetType === 'footer-about' || !section.enabled) return null;

  if (widgetType === 'hero') {
    const background = mediaUrl(configString(config, 'backgroundImage'), 'original');
    return (
      <section className="relative isolate flex min-h-[70svh] items-center overflow-hidden bg-slate-950 text-white sm:min-h-[78svh]">
        {background ? (
          <Image
            src={background}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover"
          />
        ) : null}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-primary/40" />
        <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          {configString(config, 'foundedYear') ? (
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-primary-light">
              <PublicText
                bs={`Osnovan ${configString(config, 'foundedYear')}. godine`}
                en={`Founded in ${configString(config, 'foundedYear')}`}
              />
            </p>
          ) : null}
          <h1 className="max-w-4xl font-display text-4xl font-black uppercase leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
            {configString(config, 'title', 'FK Gračanica')}
          </h1>
          {configString(config, 'subtitle') ? (
            <p className="mt-5 max-w-2xl text-base text-white/80 sm:text-xl">
              {configString(config, 'subtitle')}
            </p>
          ) : null}
          <Buttons value={config.buttons} />
        </div>
      </section>
    );
  }

  if (widgetType === 'rich-text' || widgetType === 'custom-html') {
    return (
      <SectionShell>
        <SafeCmsHtml html={configString(config, 'html')} />
      </SectionShell>
    );
  }

  if (widgetType === 'cta-band') {
    return (
      <SectionShell>
        <div className="rounded-3xl bg-gradient-to-br from-primary to-blue-950 p-7 text-white shadow-xl sm:p-10">
          {title ? <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2> : null}
          {configString(config, 'text') ? (
            <p className="mt-3 max-w-2xl text-white/80">{configString(config, 'text')}</p>
          ) : null}
          <Buttons value={config.buttons} />
        </div>
      </SectionShell>
    );
  }

  if (
    widgetType === 'membership-cta' ||
    widgetType === 'tickets-cta' ||
    widgetType === 'newsletter'
  ) {
    const isTickets = widgetType === 'tickets-cta';
    const isNewsletter = widgetType === 'newsletter';
    const defaultHref = isTickets ? '/ulaznice' : isNewsletter ? '/kontakt' : '/clanstvo';
    const href = safeCmsHref(configString(config, 'buttonUrl'), defaultHref);
    const Icon = isTickets ? Ticket : Users;
    return (
      <SectionShell>
        <div className="grid gap-5 rounded-3xl border border-border bg-surface p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
          <div className="flex gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary-light">
              <Icon aria-hidden className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl font-bold">
                {title ||
                  (isTickets ? (
                    <PublicText bs="Ulaznice" en="Tickets" />
                  ) : isNewsletter ? (
                    'Newsletter'
                  ) : (
                    <PublicText bs="Budi dio kluba" en="Join the club" />
                  ))}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-text-muted">
                {configString(config, isNewsletter ? 'description' : 'text') ||
                  (isTickets ? (
                    <PublicText
                      bs="Osiguraj svoje mjesto na tribinama."
                      en="Secure your place in the stands."
                    />
                  ) : isNewsletter ? (
                    <PublicText bs="Prijavi se za novosti iz kluba." en="Sign up for club news." />
                  ) : (
                    <PublicText
                      bs="Budi dio priče FK Gračanica."
                      en="Become part of the FK Gračanica story."
                    />
                  ))}
              </p>
              {isNewsletter ? <NewsletterInlineForm /> : null}
            </div>
          </div>
          <SafeLink
            href={href}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
          >
            {configString(config, 'buttonLabel') ||
              (isTickets ? (
                <PublicText bs="Ulaznice" en="Tickets" />
              ) : isNewsletter ? (
                <PublicText bs="Kontaktiraj klub" en="Contact the club" />
              ) : (
                <PublicText bs="Postani član" en="Become a member" />
              ))}
            <ArrowRight aria-hidden className="ml-2 h-4 w-4" />
          </SafeLink>
        </div>
      </SectionShell>
    );
  }

  if (widgetType === 'club-about-cta') {
    return (
      <SectionShell>
        <div className="grid gap-5 rounded-3xl border border-white/10 bg-surface-deep p-7 sm:grid-cols-[1fr_auto] sm:items-center sm:p-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-light">
              <PublicText bs="Dokumentar kluba" en="Club documentary" />
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold text-text sm:text-3xl">
              <PublicText
                bs="Upoznaj priču i ljude koji su gradili klub."
                en="Meet the story and people who built the club."
              />
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-text-muted">
              <PublicText
                bs="Prođi kroz historiju FK Gračanica i otkrij imena upisana u Kuću slavnih."
                en="Explore the history of FK Gračanica and discover the names in the Hall of Fame."
              />
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <SafeLink
              href="/o-klubu"
              className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950"
            >
              <PublicText bs="O klubu" en="About the club" />
            </SafeLink>
            <SafeLink
              href="/o-klubu/kuca-slavnih"
              className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 py-3 text-sm font-semibold text-text"
            >
              <PublicText bs="Kuća slavnih" en="Hall of Fame" />
            </SafeLink>
          </div>
        </div>
      </SectionShell>
    );
  }

  if (widgetType === 'news-feed') {
    const limit = configLimit(config, 3, 12);
    const data = (await fetchList<NewsItem>('news/published'))
      .filter(
        (item) =>
          !config.categoryId ||
          (item as NewsItem & { categoryId?: string }).categoryId === config.categoryId,
      )
      .slice(0, limit);
    const featuredMode = config.mode === 'featured';
    return (
      <SectionShell id="vijesti" title={title || 'Najnovije vijesti'}>
        {data.length ? (
          featuredMode ? (
            <div className="grid gap-5 lg:grid-cols-2">
              <NewsFeaturedCard item={data[0]} language={language} />
              <div className="grid gap-5">
                {data.slice(1, 3).map((item) => (
                  <NewsCompactCard key={item.id} item={item} language={language} />
                ))}
              </div>
              {data.length > 3 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:col-span-2 xl:grid-cols-3">
                  {data.slice(3).map((item) => (
                    <NewsGridCard key={item.id} item={item} language={language} />
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data.map((item) => (
                <NewsGridCard key={item.id} item={item} language={language} />
              ))}
            </div>
          )
        ) : (
          <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
            <PublicText
              bs="Trenutno nema objavljenih vijesti."
              en="There are no published news stories yet."
            />
          </p>
        )}
        <div className="mt-6 text-right">
          <SafeLink
            href={safeCmsHref(configString(config, 'viewAllUrl'), '/vijesti')}
            className="text-sm font-semibold text-primary-light hover:underline"
          >
            {configString(config, 'viewAllLabel', 'Sve vijesti')} →
          </SafeLink>
        </div>
      </SectionShell>
    );
  }

  if (widgetType === 'gallery') {
    const limit = configLimit(config, 4, 12);
    const galleries = await fetchList<Gallery>('gallery?status=PUBLISHED');
    if (config.mode === 'single' && typeof config.galleryId === 'string' && config.galleryId) {
      const selected = galleries.find((gallery) => gallery.id === config.galleryId);
      const single = selected?.slug
        ? await fetchLocalized<Gallery>(`gallery/slug/${encodeURIComponent(selected.slug)}`)
        : null;
      const photos = single?.photos?.slice(0, limit) ?? [];
      if (single && photos.length)
        return (
          <SectionShell id="galerija" title={title || single.title}>
            <GalleryPhotoGrid photos={photos} />
            <div className="mt-6 text-right">
              <Link
                href={`/galerija/${single.slug}`}
                className="text-sm font-semibold text-primary-light hover:underline"
              >
                <PublicText bs="Otvori cijeli album →" en="Open full album →" />
              </Link>
            </div>
          </SectionShell>
        );
    }
    const data = galleries.slice(0, limit);
    return (
      <SectionShell id="galerija" title={title || 'Galerija'}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {data.map((item, index) => (
            <Link
              key={item.id}
              href={`/galerija/${item.slug}`}
              className={`group relative min-h-40 overflow-hidden rounded-2xl border border-border bg-surface ${index === 0 ? 'col-span-2 row-span-2 min-h-80' : ''}`}
            >
              {item.photos?.[0]?.path && mediaUrl(item.photos[0].path, 'medium') ? (
                <Image
                  src={mediaUrl(item.photos[0].path, 'medium')!}
                  alt=""
                  fill
                  sizes={index === 0 ? '(max-width: 768px) 100vw, 50vw' : '(max-width: 768px) 50vw, 25vw'}
                  className="object-cover transition group-hover:scale-105"
                />
              ) : null}
              <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
              <span className="absolute bottom-0 p-4 text-sm font-semibold text-white">
                {item.title}
              </span>
            </Link>
          ))}
        </div>
        {!data.length ? (
          <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
            <PublicText
              bs="Galerija trenutno nema objavljenih albuma."
              en="There are no published albums in the gallery yet."
            />
          </p>
        ) : null}
        <div className="mt-6 text-right">
          <SafeLink
            href={safeCmsHref(configString(config, 'viewAllUrl'), '/galerija')}
            className="text-sm font-semibold text-primary-light hover:underline"
          >
            <PublicText bs="Pogledaj galeriju →" en="View gallery →" />
          </SafeLink>
        </div>
      </SectionShell>
    );
  }

  if (widgetType === 'sponsors') {
    const data = (await fetchList<Sponsor>('sponsors')).slice(0, configLimit(config, 6, 24));
    return (
      <SectionShell id="sponzori" title={title || 'Partneri kluba'}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {data.map((sponsor) => {
            const logoSrc = sponsor.logoPath ? mediaUrl(sponsor.logoPath, 'medium') : undefined;
            const cardInner = logoSrc ? (
              <Image
                src={logoSrc}
                alt={sponsor.name}
                width={160}
                height={64}
                className="max-h-16 w-auto max-w-full object-contain"
              />
            ) : (
              <span className="text-center text-sm font-semibold">{sponsor.name}</span>
            );
            const hasSafeUrl = typeof sponsor.url === 'string' && isSafeCmsHref(sponsor.url);
            return hasSafeUrl ? (
              <SafeLink
                key={sponsor.id}
                href={sponsor.url!}
                className="flex min-h-28 items-center justify-center rounded-2xl border border-border bg-surface p-5 transition hover:border-primary/50"
              >
                {cardInner}
              </SafeLink>
            ) : (
              <div
                key={sponsor.id}
                className="flex min-h-28 items-center justify-center rounded-2xl border border-border bg-surface p-5"
              >
                {cardInner}
              </div>
            );
          })}
        </div>
        {!data.length ? (
          <p className="text-center text-sm text-text-muted">
            <PublicText bs="Nema objavljenih partnera." en="There are no published partners yet." />
          </p>
        ) : null}
        <div className="mt-6 text-right">
          <SafeLink
            href={safeCmsHref(configString(config, 'viewAllUrl'), '/sponzori')}
            className="text-sm font-semibold text-primary-light hover:underline"
          >
            <PublicText bs="Svi partneri →" en="All partners →" />
          </SafeLink>
        </div>
      </SectionShell>
    );
  }

  if (widgetType === 'trophies') {
    const data = (await fetchList<Trophy>('trophies')).slice(0, configLimit(config, 6, 12));
    return (
      <SectionShell id="trofeji" title={title || 'Trofeji i uspjesi'}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((item) => (
            <article key={item.id} className="rounded-2xl border border-border bg-surface p-5">
              {item.imagePath && mediaUrl(item.imagePath, 'thumb') ? (
                <Image
                  src={mediaUrl(item.imagePath, 'thumb')!}
                  alt=""
                  width={80}
                  height={80}
                  className="mb-4 h-20 w-20 object-contain"
                />
              ) : null}
              <p className="text-sm font-semibold text-primary-light">{item.year}</p>
              <h3 className="mt-1 font-semibold text-text">{item.name}</h3>
              {item.competition ? (
                <p className="mt-1 text-sm text-text-muted">{item.competition}</p>
              ) : null}
            </article>
          ))}
        </div>
        {!data.length ? (
          <p className="text-center text-sm text-text-muted">
            <PublicText bs="Nema unosa trofeja." en="There are no trophies yet." />
          </p>
        ) : null}
        <div className="mt-6 text-right">
          <SafeLink
            href={safeCmsHref(configString(config, 'viewAllUrl'), '/trofeji')}
            className="text-sm font-semibold text-primary-light hover:underline"
          >
            <PublicText bs="Svi trofeji →" en="All trophies →" />
          </SafeLink>
        </div>
      </SectionShell>
    );
  }

  if (widgetType === 'featured-players') {
    const club = await fetchPublic<{ id: string }>('clubs/own');
    const players = club?.id
      ? (
          await fetchList<Player>(`players?clubId=${encodeURIComponent(club.id)}&activeOnly=true`)
        ).slice(0, configLimit(config, 4, 12))
      : [];
    return (
      <SectionShell id="tim" title={title || 'Istaknuti igrači'}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {players.map((player) => (
            <Link
              key={player.id}
              href={`/igrac/${player.id}`}
              className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-surface"
            >
              {player.photoPath && mediaUrl(player.photoPath, 'medium') ? (
                <Image
                  src={mediaUrl(player.photoPath, 'medium')!}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover object-top transition group-hover:scale-105"
                />
              ) : (
                <span className="absolute inset-0 grid place-items-center bg-primary/15 font-display text-4xl font-bold text-primary-light">
                  {player.number ?? '—'}
                </span>
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
              <span className="absolute bottom-0 p-4">
                <span className="block font-semibold text-white">
                  {`${player.firstName} ${player.lastName}`}
                </span>
                <span className="text-xs text-white/70">
                  {player.position || (player.number ? `#${player.number}` : '')}
                </span>
              </span>
            </Link>
          ))}
        </div>
        {!players.length ? (
          <p className="text-center text-sm text-text-muted">
            <PublicText
              bs="Sastav trenutno nije dostupan."
              en="The squad is not available right now."
            />
          </p>
        ) : null}
        <div className="mt-6 text-right">
          <SafeLink
            href={safeCmsHref(configString(config, 'viewAllUrl'), '/tim')}
            className="text-sm font-semibold text-primary-light hover:underline"
          >
            <PublicText bs="Prvi tim →" en="First team →" />
          </SafeLink>
        </div>
      </SectionShell>
    );
  }

  if (widgetType === 'league-table') {
    const seasons = await fetchList<Season>('seasons');
    const season = seasons[0];
    const standings = season
      ? await fetchList<Standing>(`statistics/standings?seasonId=${encodeURIComponent(season.id)}`)
      : [];
    return (
      <SectionShell id="liga" title={title || <PublicText bs="Tabela lige" en="League table" />}>
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-deep text-xs uppercase text-text-muted">
              <tr>
                <th className="p-3">#</th>
                <th className="p-3">
                  <PublicText bs="Klub" en="Club" />
                </th>
                <th className="p-3 text-center">
                  <PublicText bs="UT" en="P" />
                </th>
                <th className="p-3 text-center">
                  <PublicText bs="BOD" en="PTS" />
                </th>
              </tr>
            </thead>
            <tbody>
              {standings.slice(0, 10).map((row, index) => (
                <tr key={row.clubId} className="border-t border-border">
                  <td className="p-3">{index + 1}</td>
                  <td className="p-3 font-medium">
                    {row.clubSlug ? (
                      <Link
                        href={`/klub/${encodeURIComponent(row.clubSlug)}`}
                        className="hover:text-primary-light hover:underline"
                      >
                        {row.clubName}
                      </Link>
                    ) : (
                      row.clubName
                    )}
                  </td>
                  <td className="p-3 text-center">{row.played}</td>
                  <td className="p-3 text-center font-bold text-primary-light">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!standings.length ? (
            <p className="p-6 text-center text-sm text-text-muted">
              <PublicText
                bs="Tabela trenutno nije dostupna."
                en="The league table is unavailable right now."
              />
            </p>
          ) : null}
        </div>
        <div className="mt-6 text-right">
          <Link href="/liga" className="text-sm font-semibold text-primary-light hover:underline">
            <PublicText bs="Puna tabela i raspored →" en="Full table & schedule →" />
          </Link>
        </div>
      </SectionShell>
    );
  }

  if (widgetType === 'next-match' || widgetType === 'last-result') {
    const matches = await fetchList<Match>('matches');
    const now = Date.now();
    const next = widgetType === 'next-match';
    const background = next ? mediaUrl(configString(config, 'backgroundImage'), 'original') : undefined;
    const candidates = matches
      .filter((match) => (next ? match.status === 'SCHEDULED' : match.status === 'FINISHED'))
      .sort((a, b) =>
        next
          ? Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt)
          : Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt),
      );
    const match = candidates.find((candidate) =>
      next ? Date.parse(candidate.scheduledAt) >= now : true,
    );
    const date = match ? new Date(match.scheduledAt) : null;
    return (
      <SectionShell
        id="utakmice"
        title={
          title ||
          (next ? (
            <PublicText bs="Sljedeća utakmica" en="Next match" />
          ) : (
            <PublicText bs="Posljednji rezultat" en="Latest result" />
          ))
        }
      >
        {match ? (
          <Link
            href={`/utakmice/${match.id}`}
            className="relative block overflow-hidden rounded-3xl border border-border bg-surface p-6 text-center transition hover:border-primary/50 sm:p-9"
          >
            {background ? (
              <Image
                src={background}
                alt=""
                fill
                sizes="100vw"
                className="pointer-events-none object-cover opacity-15"
              />
            ) : null}
            <div className="relative">
              <p className="mb-5 inline-flex items-center gap-2 text-xs uppercase tracking-wider text-text-muted">
                <CalendarDays aria-hidden className="h-4 w-4" />
                {date && !Number.isNaN(date.getTime()) ? (
                  new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'bs-BA', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(date)
                ) : (
                  <PublicText bs="Termin nije dostupan" en="Time not available" />
                )}
              </p>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <span className="font-display text-lg font-bold sm:text-2xl">
                  {match.homeClub?.name || <PublicText bs="Domaćin" en="Home" />}
                </span>
                <span className="text-2xl font-black text-primary-light">
                  {next ? 'VS' : `${match.homeScore ?? 0} : ${match.awayScore ?? 0}`}
                </span>
                <span className="font-display text-lg font-bold sm:text-2xl">
                  {match.awayClub?.name || <PublicText bs="Gost" en="Away" />}
                </span>
              </div>
            </div>
          </Link>
        ) : (
          <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
            {next ? (
              <PublicText
                bs="Nema najavljene utakmice."
                en="No upcoming match has been announced."
              />
            ) : (
              <PublicText bs="Nema posljednjih rezultata." en="There are no recent results." />
            )}
          </p>
        )}
      </SectionShell>
    );
  }

  // Unsupported widget types are intentionally omitted rather than rendering
  // a debug/config card as if that were production content.
  return null;
}

export async function CmsPageSections({
  sections,
  language,
}: {
  sections: Section[];
  language: PublicLanguage;
}) {
  const flags = await fetchPublic<Record<string, string>>('settings/module-flags');
  const localizedSections = localizeCmsValue(sections, language) as Section[];
  const ordered = localizedSections
    .filter((section) => section.enabled && isCmsWidgetEnabled(flags, section.widgetType))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const rendered = await Promise.all(
    ordered.map(async (section, index) => (
      <div key={section.id}>
        {index > 0 && section.widgetType !== 'hero' && (
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6" aria-hidden="true">
            <div className="h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent" />
          </div>
        )}
        <section className={`relative scroll-mt-20${section.widgetType.includes('cta') ? ' bg-surface/50' : ''}`}>
          <Widget section={section} language={language} />
        </section>
      </div>
    )),
  );
  return <>{rendered}</>;
}
