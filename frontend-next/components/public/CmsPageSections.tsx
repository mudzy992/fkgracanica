import Link from 'next/link';
import { ArrowRight, Ticket, Users } from 'lucide-react';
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
import { localizeCmsValue } from '@/lib/cms-localization';
import type { PublicLanguage } from '@/lib/public-language';
import {
  configLimit,
  configString,
  fetchList,
  fetchLocalized,
  fetchPublic,
  isSafeCmsHref,
  safeCmsHref,
  SafeLink,
  type CmsSection,
  type Gallery,
  type Player,
  type Section,
  type Sponsor,
  type Trophy,
} from '@/components/public/cms/cms-section-helpers';
import { ClubNewsletterForm } from '@/components/public/cms/ClubNewsletterForm';
import { HeroWidget } from '@/components/public/cms/HeroWidget';
import { LeagueTableClient } from '@/components/public/cms/league/LeagueTableClient';
import type { StandingRow } from '@/components/public/cms/league/shared';
import { pickDefaultCalendarId, sortedEditions, leagueEdition, type CalendarSeason } from '@/lib/season-utils';
import { ClubAboutCtaWidget } from '@/components/public/cms/ClubAboutCtaWidget';

async function Widget({ section, language }: { section: CmsSection; language: PublicLanguage }) {
  const { widgetType, config } = section;
  const title = configString(config, 'title', configString(config, 'heading'));
  if (widgetType === 'footer-about' || !section.enabled) return null;

  if (widgetType === 'hero') return <HeroWidget config={config} />;

  if (widgetType === 'rich-text') {
    const html = configString(config, 'html');
    if (!html) return null;
    return <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16"><section className="py-10 sm:py-12 md:py-16"><div className="glass-card rounded-2xl border border-[var(--border-subtle)] shadow-sm p-6 sm:p-8"><SafeCmsHtml html={html} className="rich-content" /></div></section></section>;
  }

  if (widgetType === 'custom-html') {
    const html = configString(config, 'html');
    if (!html.trim()) return null;
    return <section className="mx-auto max-w-6xl px-4 py-12"><SafeCmsHtml html={html} className="rich-content" /></section>;
  }

  if (widgetType === 'cta-band') {
    const buttons = Array.isArray(config.buttons) ? config.buttons : [];
    const ctaTitle = configString(config, 'title');
    const text = configString(config, 'text');
    return <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16"><div><div className="border-gradient-club relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-accent p-8 shadow-premium sm:p-12"><div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl"/><div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-primary-light/10"/><div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between"><div>{ctaTitle && <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white sm:text-3xl">{ctaTitle}</h2>}{text && <p className="mt-3 max-w-lg text-white/80">{text}</p>}</div>{buttons.length > 0 && <div className="flex flex-wrap gap-3">{buttons.map((raw, index) => { if (!raw || typeof raw !== 'object') return null; const button = raw as { url?: unknown; label?: unknown; variant?: unknown }; if (typeof button.url !== 'string' || typeof button.label !== 'string') return null; const outline = button.variant === 'outline'; return <SafeLink key={index} href={button.url} className={outline ? 'btn-hero-outline' : 'btn-hero-primary group inline-flex'}>{button.label}{!outline && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5"/>}</SafeLink>; })}</div>}</div></div></div></section>;
  }

  if (widgetType === 'membership-cta' || widgetType === 'tickets-cta' || widgetType === 'newsletter') {
    const membership = language === 'en' ? 'Become a member' : 'Postani član';
    const membershipText = configString(config, 'text', language === 'en' ? 'Join the FK Gračanica family and enjoy exclusive benefits.' : 'Pridruži se obitelji FK Gračanica i uživaj u ekskluzivnim pogodnostima.');
    const tickets = language === 'en' ? 'Tickets' : 'Ulaznice';
    const cards = [{ icon: Users, heading: membership, text: membershipText, href: safeCmsHref(configString(config, 'buttonUrl'), '/clanstvo'), label: configString(config, 'buttonLabel', membership) }, { icon: Ticket, heading: tickets, text: language === 'en' ? 'Secure your seat at the stadium.' : 'Osiguraj svoje mjesto na stadionu.', href: '/ulaznice', label: tickets }];
    return <section id="clanstvo" className="widget-section"><div className="widget-section-bg"/><div className="relative mx-auto max-w-6xl px-4 sm:px-6"><div className="mb-10 md:mb-14"><div className="mb-4 flex items-center gap-4"><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/><span className="text-xs font-bold uppercase tracking-[0.3em] text-primary-light">FK Gračanica</span><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/></div><h2 className="font-display text-center text-3xl font-bold uppercase tracking-wider text-gradient-club sm:text-4xl md:text-5xl">{title || 'Budi dio kluba'}</h2><p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-text-muted md:text-lg">Članstvo, ulaznice i novosti</p></div>
      <div className="grid gap-4 lg:grid-cols-3">{cards.map(({ icon: Icon, heading, text, href, label }, index) => <div key={index} className="border-gradient-club glass-premium-blue card-lift flex flex-col justify-between rounded-2xl p-6"><div><div className="mb-3 text-primary-light"><Icon className="h-5 w-5"/></div><h3 className="font-display text-lg font-bold uppercase text-white">{heading}</h3><p className="mt-2 text-sm text-text-muted">{text}</p></div><SafeLink href={href} className="btn-hero-outline group mt-6 inline-flex w-fit text-sm">{label}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5"/></SafeLink></div>)}<div className="border-gradient-club glass-premium flex flex-col justify-between rounded-2xl p-6"><div><h3 className="font-display text-lg font-bold uppercase text-white">Newsletter</h3><p className="mt-2 text-sm text-text-muted">{configString(config, 'description', language === 'en' ? 'Get the latest news in your inbox.' : 'Primaj najnovije vijesti direktno u inbox.')}</p></div><ClubNewsletterForm language={language}/></div></div>
    </div></section>;
  }

  if (widgetType === 'club-about-cta') return <ClubAboutCtaWidget />;

  if (widgetType === 'news-feed') {
    const limit = configLimit(config, 3, 12);
    const categoryId = configString(config, 'categoryId');
    const newsPath = categoryId ? `news/published?categoryId=${encodeURIComponent(categoryId)}` : 'news/published';
    const data = (await fetchList<NewsItem>(newsPath)).slice(0, limit);
    const [featured, ...rest] = data;
    return (
      <section id="vijesti" className="widget-section">
        <div className="widget-section-bg" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div><div className="mb-10 md:mb-14">
            <div className="mb-4 flex items-center gap-4"><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent" /><span className="text-xs font-bold uppercase tracking-[0.3em] text-primary-light">FK Gračanica</span><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent" /></div>
            <h2 className="font-display text-center text-3xl font-bold uppercase tracking-wider text-gradient-club sm:text-4xl md:text-5xl">{title || (language === 'en' ? 'Latest news' : 'Najnovije vijesti')}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-text-muted md:text-lg">{language === 'en' ? 'Latest from the club' : 'Najnovije iz kluba'}</p>
          </div></div>
          <div className="mb-6 flex justify-end"><SafeLink href={safeCmsHref(configString(config, 'viewAllUrl'), '/vijesti')} className="inline-flex items-center justify-center gap-2 rounded-lg text-[15px] sm:text-[16px] lg:text-[16px] xl:text-[15px] font-bold leading-none tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 hover:bg-surface h-9 px-4 sm:h-10 sm:px-5 lg:h-11 lg:px-6 xl:h-10 xl:px-5 text-primary-light hover:text-white">{configString(config, 'viewAllLabel', language === 'en' ? 'View all' : 'Pogledaj sve')}</SafeLink></div>
          {!data.length ? <p className="text-center text-text-muted">{language === 'en' ? 'No results' : 'Nema rezultata'}</p> : <>
            <div className="mb-8 grid gap-6 lg:grid-cols-2">{featured && <NewsFeaturedCard item={featured} language={language} />}{rest.slice(0, 2).map(item => <NewsCompactCard key={item.id} item={item} language={language} />)}</div>
            {rest.length > 2 && <div className="grid gap-6 md:grid-cols-3">{rest.slice(2).map(item => <NewsGridCard key={item.id} item={item} language={language} />)}</div>}
            <div className="mt-8 flex justify-center sm:hidden"><SafeLink href={safeCmsHref(configString(config, 'viewAllUrl'), '/vijesti')} className="btn-hero-outline">{language === 'en' ? 'View all' : 'Sve vijesti'}</SafeLink></div>
          </>}
        </div>
      </section>
    );
  }

  if (widgetType === 'gallery') {
    const limit = configLimit(config, 4, 12);
    const galleries = await fetchList<Gallery>('gallery?status=PUBLISHED');
    const isSingle = config.mode === 'single' && typeof config.galleryId === 'string' && !!config.galleryId;
    const selected = isSingle ? galleries.find(gallery => gallery.id === config.galleryId) : undefined;
    const single = selected?.slug ? await fetchLocalized<Gallery>(`gallery/slug/${encodeURIComponent(selected.slug)}`) : null;
    const hasPhotos = isSingle && !!single?.photos?.length;
    const items = isSingle && single ? [single] : galleries.slice(0, limit);
    const heading = title || (language === 'en' ? 'Gallery' : 'Galerija');
    const viewAll = hasPhotos && single ? `/galerija/${encodeURIComponent(single.slug)}` : safeCmsHref(configString(config, 'viewAllUrl'), '/galerija');
    const spans = ['col-span-2 row-span-2 min-h-[280px]', 'col-span-1 row-span-1 min-h-[130px]', 'col-span-1 row-span-1 min-h-[130px]', 'col-span-1 row-span-2 min-h-[280px]', 'col-span-1 row-span-1 min-h-[130px]', 'col-span-2 row-span-1 min-h-[160px]'];
    return <section id="galerija" className="widget-section"><div className="widget-section-bg" /><div className="relative mx-auto max-w-6xl px-4 sm:px-6">
      <div className="mb-10 md:mb-14"><div className="mb-4 flex items-center gap-4"><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/><span className="text-xs font-bold uppercase tracking-[0.3em] text-primary-light">FK Gračanica</span><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/></div><h2 className="font-display text-center text-3xl font-bold uppercase tracking-wider text-gradient-club sm:text-4xl md:text-5xl">{heading}</h2>{!hasPhotos && <p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-text-muted md:text-lg">{language === 'en' ? 'Moments from the pitch' : 'Trenuci sa terena'}</p>}</div>
      <div className="mb-6 flex justify-end"><SafeLink href={viewAll} className="inline-flex items-center justify-center gap-2 rounded-lg text-[15px] sm:text-[16px] lg:text-[16px] xl:text-[15px] font-bold leading-none tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 hover:bg-surface h-9 px-4 sm:h-10 sm:px-5 lg:h-11 lg:px-6 xl:h-10 xl:px-5 text-primary-light hover:text-white">{language === 'en' ? 'View all' : 'Pogledaj sve'}</SafeLink></div>
      {hasPhotos && single ? <GalleryPhotoGrid photos={single.photos!.slice(0, limit)} viteWidget /> : <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">{items.map((item, index) => <div key={item.id} className={spans[index % spans.length]}><Link href={`/galerija/${encodeURIComponent(item.slug)}`} className="group relative block h-full overflow-hidden rounded-2xl">{item.photos?.[0]?.path && mediaUrl(item.photos[0].path, 'medium') ? <img loading="lazy" decoding="async" src={mediaUrl(item.photos[0].path, 'medium')} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" /> : <div className="absolute inset-0 flex items-center justify-center bg-primary/20 text-sm text-text">{item.title}</div>}<div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-80 transition group-hover:opacity-100"/><p className="absolute bottom-0 left-0 right-0 p-4 font-display text-sm font-bold uppercase text-white">{item.title}</p></Link></div>)}</div>}
    </div></section>;
  }

  if (widgetType === 'sponsors') {
    const items = (await fetchList<Sponsor>('sponsors')).slice(0, configLimit(config, 6, 24));
    const general = items.find(item => item.tier === 'GENERAL');
    const rest = items.filter(item => item.id !== general?.id);
    const hero = general && <div className="border-gradient-club glass-premium relative overflow-hidden rounded-3xl p-8 text-center md:p-12"><div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary-light/5"/><div className="relative z-10"><span className="mb-6 inline-block rounded-full bg-white/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-primary-light">Glavni sponzor</span>{general.logoPath ? <img loading="lazy" decoding="async" src={mediaUrl(general.logoPath, 'medium')} alt={general.name} className="mx-auto max-h-24 object-contain" /> : <p className="font-display text-3xl font-bold uppercase text-white">{general.name}</p>}{general.logoPath && <h3 className="font-display mt-4 text-2xl font-bold uppercase text-white">{general.name}</h3>}</div></div>;
    return <section id="sponzori" className="widget-section"><div className="widget-section-bg"/><div className="relative mx-auto max-w-6xl px-4 sm:px-6">
      <div className="mb-10 md:mb-14"><div className="mb-4 flex items-center gap-4"><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/><span className="text-xs font-bold uppercase tracking-[0.3em] text-primary-light">FK Gračanica</span><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/></div><h2 className="font-display text-center text-3xl font-bold uppercase tracking-wider text-gradient-club sm:text-4xl md:text-5xl">{title || (language === 'en' ? 'Sponsors' : 'Sponzori')}</h2><p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-text-muted md:text-lg">{language === 'en' ? 'Partners who support us' : 'Partneri koji nas podržavaju'}</p></div>
      <div className="mb-8 flex justify-end"><SafeLink href={safeCmsHref(configString(config, 'viewAllUrl'), '/sponzori')} className="text-sm font-medium text-primary-light hover:underline">{language === 'en' ? 'View all' : 'Pogledaj sve'}</SafeLink></div>
      {items.length ? <div className="space-y-8">{general && <div className="mx-auto max-w-2xl">{general.url && isSafeCmsHref(general.url) ? <a href={general.url} target="_blank" rel="noreferrer" className="block card-lift">{hero}</a> : <div className="block card-lift">{hero}</div>}</div>}{rest.length > 0 && <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">{rest.map(sponsor => { const inner = <div className="flex shrink-0 items-center justify-center border border-[var(--border-subtle)] bg-background shadow-sm transition hover:border-accent/30 hover:shadow-md glass-premium card-lift h-full w-full rounded-xl p-4">{sponsor.logoPath ? <img loading="lazy" decoding="async" src={mediaUrl(sponsor.logoPath, 'thumb')} alt={sponsor.name} className="max-h-12 max-w-full object-contain"/> : <span className="text-center text-sm font-semibold text-text-muted">{sponsor.name}</span>}</div>; return <div key={sponsor.id}>{sponsor.url && isSafeCmsHref(sponsor.url) ? <a href={sponsor.url} target="_blank" rel="noreferrer" title={sponsor.name} className="shrink-0">{inner}</a> : inner}</div>; })}</div>}</div> : <p className="text-center text-sm text-text-muted">Nema sponzora.</p>}
    </div></section>;
  }

  if (widgetType === 'trophies') {
    const data = await fetchList<Trophy>('trophies');
    const featured = data.find(t => t.featured) ?? data.find(t => t.imagePath && t.description) ?? data[0];
    const items = data.filter(t => t.id !== featured?.id).slice(0, Math.max(0, configLimit(config, 6, 12) - 1));
    return <section id="trofeji" className="widget-section"><div className="widget-section-bg"/><div className="relative mx-auto max-w-6xl px-4 sm:px-6"><div className="mb-10 md:mb-14"><div className="mb-4 flex items-center gap-4"><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/><span className="text-xs font-bold uppercase tracking-[0.3em] text-primary-light">Ponos kluba</span><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/></div><h2 className="font-display text-center text-3xl font-bold uppercase tracking-wider text-gradient-club sm:text-4xl md:text-5xl">{title || (language === 'en' ? 'Trophies' : 'Trofeji')}</h2><p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-text-muted md:text-lg">{language === 'en' ? 'Trophies through club history' : 'Trofeji kroz historiju kluba'}</p></div>
      <div className="mb-8 flex justify-end"><SafeLink href={safeCmsHref(configString(config, 'viewAllUrl'), '/trofeji')} className="text-sm font-medium text-primary-light hover:underline">{language === 'en' ? 'View all' : 'Pogledaj sve'}</SafeLink></div>
      {featured ? <div className="space-y-8"><article className="border-gradient-club glass-premium glow-blue relative overflow-hidden rounded-3xl p-6 md:p-8"><div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary-light/5"/><div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary-light/10 blur-3xl"/><div className="relative grid items-center gap-8 md:grid-cols-[1fr_1.2fr]"><div className="flex justify-center">{featured.imagePath ? <img loading="lazy" decoding="async" src={mediaUrl(featured.imagePath, 'medium')} alt={featured.name} className="object-contain drop-shadow-2xl max-h-48"/> : <div className="flex items-center justify-center rounded-full bg-gradient-to-br from-primary-light to-primary font-bold text-white shadow-xl h-36 w-36 text-4xl">{featured.year}</div>}</div><div className="text-center md:text-left"><p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light">Najveći uspjeh</p><p className="mt-2 font-display text-5xl font-bold tracking-tight text-gradient-club md:text-6xl">{featured.year}</p><h2 className="mt-3 text-2xl font-bold text-white md:text-3xl">{featured.name}</h2>{featured.competition && <p className="mt-2 text-lg font-medium text-primary-light">{featured.competition}</p>}{featured.description && <SafeCmsHtml html={featured.description} className="rich-content mt-5 text-base text-text-muted"/>}</div></div></article>
      {items.length > 0 && <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">{items.map(trophy => <div key={trophy.id} className="glass-premium card-lift h-full overflow-hidden rounded-2xl p-5"><div className="flex gap-4">{trophy.imagePath ? <img loading="lazy" decoding="async" src={mediaUrl(trophy.imagePath, 'thumb')} alt="" className="h-16 w-16 shrink-0 object-contain"/> : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/30 font-display text-lg font-bold text-primary-light">{trophy.year}</div>}<div className="min-w-0"><p className="font-display text-xl font-bold text-primary-light">{trophy.year}</p><p className="font-semibold text-white">{trophy.name}</p>{trophy.competition && <p className="text-sm text-text-muted">{trophy.competition}</p>}</div></div></div>)}</div>}</div> : <p className="text-center text-sm text-text-muted">Nema trofeja.</p>}
    </div></section>;
  }

  if (widgetType === 'featured-players') {
    const club = await fetchPublic<{ id: string }>('clubs/own');
    const params = new URLSearchParams({ activeOnly: 'true' });
    if (club?.id) params.set('clubId', club.id);
    const players = (await fetchList<Player>(`players?${params}`)).slice(0, configLimit(config, 4, 12));
    return <section id="tim" className="widget-section"><div className="widget-section-bg" /><div className="relative mx-auto max-w-6xl px-4 sm:px-6">
      <div className="mb-10 md:mb-14"><div className="mb-4 flex items-center gap-4"><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent" /><span className="text-xs font-bold uppercase tracking-[0.3em] text-primary-light">FK Gračanica</span><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent" /></div><h2 className="font-display text-center text-3xl font-bold uppercase tracking-wider text-gradient-club sm:text-4xl md:text-5xl">{title || (language === 'en' ? 'Featured players' : 'Istaknuti igrači')}</h2><p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-text-muted md:text-lg">{language === 'en' ? 'The players behind the badge' : 'Igrači koji nose dres'}</p></div>
      <div className="mb-6 flex justify-end"><SafeLink href={safeCmsHref(configString(config, 'viewAllUrl'), '/tim')} className="inline-flex items-center justify-center gap-2 rounded-lg text-[15px] sm:text-[16px] lg:text-[16px] xl:text-[15px] font-bold leading-none tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 hover:bg-surface h-9 px-4 sm:h-10 sm:px-5 lg:h-11 lg:px-6 xl:h-10 xl:px-5 text-primary-light hover:text-white">{language === 'en' ? 'View all' : 'Pogledaj sve'}</SafeLink></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">{players.length ? players.map(player => <div key={player.id}><Link href={`/igrac/${encodeURIComponent(player.id)}`} className="group block"><div className="border-gradient-club relative aspect-[3/4] overflow-hidden rounded-2xl bg-surface">{player.photoPath && mediaUrl(player.photoPath, 'medium') ? <img loading="lazy" decoding="async" src={mediaUrl(player.photoPath, 'medium')} alt="" className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" /> : <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-primary/30 to-background font-display text-4xl font-bold text-primary-light">{player.number ?? '?'}</div>}<div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" /><div className="absolute bottom-0 left-0 right-0 p-4">{player.number != null && <span className="font-display text-3xl font-bold text-primary-light/80">{player.number}</span>}<p className="font-display text-sm font-bold uppercase leading-tight text-white">{player.firstName}<br />{player.lastName}</p><p className="mt-1 text-xs uppercase tracking-wider text-white/50">{player.position}</p></div></div></Link></div>) : <p className="col-span-full text-center text-sm text-text-muted">Nema aktivnih igrača.</p>}</div>
    </div></section>;
  }

  if (widgetType === 'league-table') {
    const [seasons, club] = await Promise.all([fetchList<CalendarSeason>('seasons'), fetchPublic<{ id: string }>('clubs/own')]);
    const calendar = seasons.find(s => s.id === pickDefaultCalendarId(seasons)) ?? seasons[0];
    const editions = sortedEditions(calendar);
    const initialEditionId = leagueEdition(calendar)?.id;
    const rows = initialEditionId ? await fetchList<StandingRow>(`statistics/standings?seasonId=${encodeURIComponent(initialEditionId)}`) : [];
    return <LeagueTableClient editions={editions} initialEditionId={initialEditionId} initialRows={rows} ownClubId={club?.id} fallbackTitle={title || (language === 'en' ? 'Standings' : 'Tabela')} subtitle={language === 'en' ? 'Current league standings' : 'Trenutno stanje u ligi'} empty={language === 'en' ? 'No results' : 'Nema rezultata'} />;
  }

  // Vite retains these deprecated widgets in the registry but renders no content.
  if (widgetType === 'next-match' || widgetType === 'last-result') return null;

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
