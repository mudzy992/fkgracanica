'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import { usePublicLanguage } from '../../components/public/PublicLanguageProvider';
import { Menu, X } from 'lucide-react';
import { mediaUrl } from '../../lib/media';
import {
  clampPercent,
  showcaseBadgeLabel,
  type ShowcaseBadge,
  type ShowcaseModule,
  type ShowcasePayload,
  type ShowcaseSection,
} from '../../lib/showcase';

const NAV = [
  { href: '#povrsine', label: 'Površine', en: 'Features' },
  { href: '#put', label: 'Put navijača', en: 'Fan journey' },
  { href: '#uloge', label: 'Uloge', en: 'Roles' },
  { href: '#kontakt', label: 'Kontakt', en: 'Contact' },
];
const CATALOG_IDS = [
  'identity',
  'competition',
  'membership-tickets',
  'content',
  'admin',
  'club-needs',
];
const BADGE_TONE: Record<ShowcaseBadge, string> = {
  ready: 'border-emerald-300/25 bg-emerald-300/10 text-emerald-200',
  in_progress: 'border-amber-300/25 bg-amber-300/10 text-amber-100',
  after_launch: 'border-slate-300/20 bg-white/5 text-slate-200',
  web_only: 'border-blue-300/25 bg-blue-300/10 text-blue-100',
};
const ROADMAP_ORDER: ShowcaseBadge[] = ['ready', 'in_progress', 'web_only', 'after_launch'];
const ROADMAP_TITLE: Record<ShowcaseBadge, string> = {
  ready: 'Spremno za lansiranje',
  in_progress: 'U toku',
  web_only: 'Web i administracija',
  after_launch: 'Poslije lansiranja',
};

function sectionOf(sections: ShowcaseSection[], id: string) {
  return sections.find((item) => item.id === id);
}
function relatedModules(section: ShowcaseSection | undefined, modules: ShowcaseModule[]) {
  return (section?.moduleIds ?? [])
    .map((id) => modules.find((module) => module.id === id))
    .filter((item): item is ShowcaseModule => !!item);
}
function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-300">
      {children}
    </p>
  );
}
function Badge({ module, isEnglish }: { module: ShowcaseModule; isEnglish: boolean }) {
  const percent = clampPercent(module.percent);
  const label = isEnglish
    ? {
        ready: 'Ready',
        in_progress: 'In progress',
        after_launch: 'After launch',
        web_only: 'Web admin',
      }[module.badge]
    : showcaseBadgeLabel(module.badge);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${BADGE_TONE[module.badge]}`}
    >
      {label}
      {module.badge === 'in_progress' ? ` · ${percent}%` : ''}
    </span>
  );
}
function ModulePills({ items, isEnglish }: { items: ShowcaseModule[]; isEnglish: boolean }) {
  if (!items.length) return null;
  return (
    <div className="mt-6 flex flex-wrap gap-2">
      {items.map((module) => (
        <span
          key={module.id}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-blue-50"
        >
          {module.title}
          <Badge module={module} isEnglish={isEnglish} />
        </span>
      ))}
    </div>
  );
}
function SectionHeading({ kicker, title, body }: { kicker: string; title: string; body?: string }) {
  return (
    <div className="max-w-3xl">
      <Kicker>{kicker}</Kicker>
      <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
        {title}
      </h2>
      {body && <p className="mt-4 text-base leading-7 text-blue-100/70">{body}</p>}
    </div>
  );
}

export function ShowcaseClient({ payload }: { payload: ShowcasePayload }) {
  const { language } = usePublicLanguage();
  const isEnglish = language === 'en';
  const t = (bs: string, en: string) => (isEnglish ? en : bs);
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactPending, setContactPending] = useState(false);
  const [contactError, setContactError] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [newsletterPending, setNewsletterPending] = useState(false);
  const [newsletterError, setNewsletterError] = useState('');
  const sections = payload.sections ?? [];
  const modules = payload.modules ?? [];
  const roles = payload.roles ?? [];
  const surfaces = sectionOf(sections, 'surfaces');
  const fan = sectionOf(sections, 'fan');
  const mobile = sectionOf(sections, 'mobile');
  const catalog = useMemo(
    () =>
      CATALOG_IDS.map((id) => sectionOf(sections, id)).filter(
        (section): section is ShowcaseSection => !!section,
      ),
    [sections],
  );
  const progress = clampPercent(payload.overallPercent);
  const crest = mediaUrl(payload.club?.crestUrl, 'medium');

  const submitContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setContactPending(true);
    setContactError('');
    const values = new FormData(event.currentTarget);
    const body = {
      name: String(values.get('name') ?? '').trim(),
      email: String(values.get('email') ?? '').trim(),
      subject: String(values.get('subject') ?? '').trim(),
      message: String(values.get('message') ?? '').trim(),
    };
    try {
      const response = await fetch('/api/backend/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok)
        throw new Error(
          t(
            'Poruku trenutno nije moguće poslati. Pokušajte ponovo.',
            'Your message could not be sent. Please try again.',
          ),
        );
      setContactSent(true);
    } catch (error) {
      setContactError(
        error instanceof Error
          ? error.message
          : t('Došlo je do greške. Pokušajte ponovo.', 'Something went wrong. Please try again.'),
      );
    } finally {
      setContactPending(false);
    }
  };

  const submitNewsletter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNewsletterPending(true);
    setNewsletterError('');
    try {
      const response = await fetch('/api/backend/newsletter/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      if (!response.ok)
        throw new Error(
          t(
            'Pretplata trenutno nije uspjela. Pokušajte ponovo.',
            'Subscription failed. Please try again.',
          ),
        );
      setNewsletterDone(true);
      setNewsletterEmail('');
    } catch (error) {
      setNewsletterError(
        error instanceof Error
          ? error.message
          : t('Došlo je do greške. Pokušajte ponovo.', 'Something went wrong. Please try again.'),
      );
    } finally {
      setNewsletterPending(false);
    }
  };

  return (
    <div
      id="top"
      className="min-h-dvh overflow-hidden bg-[#070b16] text-white selection:bg-blue-400/30"
    >
      <a
        href="#showcase-main"
        className="sr-only z-50 rounded-lg bg-blue-500 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t('Preskoči na sadržaj', 'Skip to content')}
      </a>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080d19]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="#top"
            className="flex min-w-0 items-center gap-3"
            aria-label={`${payload.club.name} — ${t('vrh stranice', 'top of page')}`}
          >
            {crest ? (
              <img src={crest} alt="" className="h-9 w-9 object-contain" />
            ) : (
              <span
                aria-hidden="true"
                className="grid h-9 w-9 place-items-center rounded-xl bg-blue-500/15 font-bold text-blue-200"
              >
                G
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate font-display text-sm font-bold sm:text-base">
                {payload.club.name}
              </span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-blue-200/65">
                {t('Digitalna platforma', 'Digital platform')}
              </span>
            </span>
          </a>
          <nav
            aria-label={t('Navigacija prezentacije', 'Showcase navigation')}
            className="hidden items-center gap-1 md:flex"
          >
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-2 text-xs font-medium text-blue-100/75 transition hover:bg-white/10 hover:text-white"
              >
                {isEnglish ? item.en : item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/prijava"
              className="hidden rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/85 transition hover:bg-white/10 sm:inline-flex"
            >
              {t('Prijava', 'Sign in')}
            </Link>
            <button
              type="button"
              aria-label={
                menuOpen ? t('Zatvori meni', 'Close menu') : t('Otvori meni', 'Open menu')
              }
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 md:hidden"
            >
              {menuOpen ? (
                <X aria-hidden className="h-4 w-4" />
              ) : (
                <Menu aria-hidden className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav
            aria-label={t('Mobilna navigacija prezentacije', 'Mobile showcase navigation')}
            className="grid gap-1 border-t border-white/10 bg-black/40 px-4 py-3 md:hidden"
          >
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-3 text-sm text-blue-50/80 hover:bg-white/10"
              >
                {isEnglish ? item.en : item.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main id="showcase-main" tabIndex={-1}>
        <section className="relative isolate min-h-[calc(100dvh-4rem)] overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_10%,rgba(37,99,235,.28),transparent_38%),radial-gradient(ellipse_at_90%_35%,rgba(14,165,233,.14),transparent_32%),linear-gradient(180deg,#080d19_0%,#070b16_100%)]"
          />
          <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:py-20">
            <div>
              {crest && <img src={crest} alt="" className="mb-6 h-16 w-16 object-contain" />}
              <Kicker>
                {t('Digitalna platforma · u izradi', 'Digital platform · in progress')}
              </Kicker>
              <h1 className="mt-4 font-display text-4xl font-black tracking-tight sm:text-6xl">
                {payload.club.name}
              </h1>
              {payload.club.tagline && (
                <p className="mt-4 text-xl text-blue-100/80">{payload.club.tagline}</p>
              )}
              <p className="mt-6 max-w-xl text-base leading-7 text-blue-100/65 sm:text-lg">
                {t(
                  'Web, administracija i mobilna aplikacija — jedna povezana platforma za navijače, osoblje i klub.',
                  'Web, administration, and a mobile app — one connected platform for fans, staff, and the club.',
                )}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#povrsine"
                  className="rounded-full bg-blue-500 px-5 py-3 text-sm font-semibold shadow-lg shadow-blue-900/40 transition hover:bg-blue-400"
                >
                  {t('Istraži platformu', 'Explore the platform')}
                </a>
                <a
                  href="#kontakt"
                  className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold transition hover:bg-white/10"
                >
                  {t('Pišite nam', 'Contact us')}
                </a>
              </div>
              {payload.club.launchNote && (
                <p className="mt-6 max-w-xl rounded-2xl border border-blue-300/20 bg-blue-400/10 px-4 py-3 text-sm leading-6 text-blue-50">
                  {payload.club.launchNote}
                </p>
              )}
              <div className="mt-10 flex items-center gap-4">
                <div
                  className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full"
                  style={{
                    background: `conic-gradient(#60a5fa ${progress * 3.6}deg,rgba(255,255,255,.1) 0deg)`,
                  }}
                >
                  <div className="grid h-[4.1rem] w-[4.1rem] place-items-center rounded-full bg-[#0b1222] font-display text-xl font-bold">
                    {progress}%
                  </div>
                </div>
                <p className="max-w-[11rem] text-xs uppercase leading-5 tracking-[0.18em] text-blue-100/55">
                  {t('spremnost za lansiranje', 'launch readiness')}
                </p>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-xl">
              <div
                aria-hidden="true"
                className="absolute -inset-8 rounded-[3rem] bg-blue-500/15 blur-3xl"
              />
              <div className="relative rotate-[-2deg] rounded-[1.5rem] border border-white/15 bg-[#111a2b] p-3 shadow-2xl shadow-black/60 sm:p-4">
                <div className="flex items-center gap-2 border-b border-white/10 px-2 pb-3">
                  <span className="h-2 w-2 rounded-full bg-red-400/80" />
                  <span className="h-2 w-2 rounded-full bg-amber-300/80" />
                  <span className="h-2 w-2 rounded-full bg-emerald-300/80" />
                  <span className="ml-3 h-5 flex-1 rounded-full bg-white/5" />
                </div>
                <div className="grid min-h-[18rem] gap-3 p-3 sm:min-h-[23rem] sm:grid-cols-[1fr_.7fr]">
                  <div className="rounded-2xl bg-gradient-to-br from-blue-700/70 via-slate-800 to-slate-950 p-5">
                    <p className="text-[9px] uppercase tracking-[.22em] text-blue-100/60">
                      {t('Dan utakmice', 'Match day')}
                    </p>
                    <p className="mt-2 font-display text-xl font-bold">{payload.club.name}</p>
                    <div className="mt-10 flex items-center justify-between rounded-xl border border-white/10 bg-black/20 p-4">
                      <span className="text-xs text-white/70">FKG</span>
                      <span className="font-mono text-2xl font-bold">2 : 1</span>
                      <span className="text-xs text-white/70">{t('GOST', 'AWAY')}</span>
                    </div>
                    <div className="mt-3 h-2 rounded bg-white/10" />
                    <div className="mt-2 h-2 w-2/3 rounded bg-white/10" />
                  </div>
                  <div className="grid gap-3">
                    <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4">
                      <p className="text-[9px] uppercase tracking-widest text-blue-200/60">
                        {t('Administracija', 'Administration')}
                      </p>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        {(isEnglish
                          ? ['News', 'Matches', 'Members', 'Gallery']
                          : ['Vijesti', 'Utakmice', 'Članovi', 'Galerija']
                        ).map((x) => (
                          <span
                            key={x}
                            className="rounded-lg bg-white/5 p-2 text-[10px] text-white/70"
                          >
                            {x}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800 to-slate-950 p-4">
                      <p className="text-[9px] uppercase tracking-widest text-blue-200/60">
                        {t('Mobilno', 'Mobile')}
                      </p>
                      <div className="mx-auto mt-3 h-20 w-12 rounded-xl border border-white/20 bg-blue-500/10" />
                      <p className="mt-2 text-center text-[9px] text-white/55">
                        {t('Klub u džepu', 'Your club in your pocket')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-6 -right-2 w-36 rotate-[5deg] rounded-[1.4rem] border border-white/20 bg-[#0b1220] p-2 shadow-xl sm:-right-5 sm:w-40">
                <div className="rounded-[1rem] bg-gradient-to-b from-blue-900 to-slate-950 p-3">
                  <p className="text-[8px] uppercase tracking-wider text-blue-200/60">
                    {t('Novosti', 'News')}
                  </p>
                  <div className="mt-2 h-12 rounded-lg bg-white/10" />
                  <div className="mt-2 h-2 w-4/5 rounded bg-white/10" />
                  <div className="mt-1 h-2 w-3/5 rounded bg-white/10" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {surfaces && (
          <section id="povrsine" className="scroll-mt-20 border-t border-white/5 py-20 sm:py-28">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <SectionHeading
                kicker={t('Tri površine', 'Three experiences')}
                title={surfaces.title}
                body={surfaces.body}
              />
              <div className="mt-12 grid gap-5 lg:grid-cols-3">
                {[
                  {
                    title: t('Javni web', 'Public website'),
                    caption: t(
                      'Vijesti, tim, liga i live centar',
                      'News, team, league, and live coverage',
                    ),
                    icon: '01',
                  },
                  {
                    title: t('Administracija', 'Administration'),
                    caption: t(
                      'Sadržaj, kadar, takmičenja i operativa',
                      'Content, squad, competitions, and operations',
                    ),
                    icon: '02',
                  },
                  {
                    title: t('Mobilna aplikacija', 'Mobile app'),
                    caption: t(
                      'Navijači i osoblje — na terenu i u pokretu',
                      'Fans and staff — at the stadium and on the go',
                    ),
                    icon: '03',
                  },
                ].map((card) => (
                  <article
                    key={card.icon}
                    className="group rounded-3xl border border-white/10 bg-white/[.035] p-6 transition hover:-translate-y-1 hover:border-blue-300/30 hover:bg-white/[.06]"
                  >
                    <span className="font-mono text-xs text-blue-300/70">
                      {card.icon} / PLATFORM
                    </span>
                    <h3 className="mt-8 font-display text-2xl font-bold">{card.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-blue-100/60">{card.caption}</p>
                    <div className="mt-7 flex h-24 items-end gap-2">
                      {[44, 70, 56, 86, 62, 96, 74, 100, 68, 82].map((height, index) => (
                        <span
                          key={index}
                          className="flex-1 rounded-t-md bg-gradient-to-t from-blue-600/20 to-sky-300/70"
                          style={{ height: `${height}%` }}
                        />
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {fan && (
          <section
            id="put"
            className="scroll-mt-20 border-t border-white/5 bg-white/[.02] py-20 sm:py-28"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <SectionHeading
                kicker={t('Put navijača', 'Fan journey')}
                title={fan.title}
                body={fan.body}
              />
              <ol className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    n: '01',
                    title: t('Sadržaj', 'Content'),
                    hint: t('Vijesti, galerija i live semafor', 'News, gallery, and live scores'),
                  },
                  {
                    n: '02',
                    title: t('Članstvo', 'Membership'),
                    hint: t(
                      'Prijava, članska kartica i QR',
                      'Sign-up, membership card, and QR code',
                    ),
                  },
                  {
                    n: '03',
                    title: t('Ulaznica', 'Ticket'),
                    hint: t('Online kupovina ili blagajna', 'Online purchase or ticket office'),
                  },
                  {
                    n: '04',
                    title: t('Ulaz', 'Entry'),
                    hint: t('Osoblje validira QR kod', 'Staff scans the QR code'),
                  },
                ].map((step) => (
                  <li key={step.n} className="rounded-3xl border border-white/10 bg-[#0b1220] p-5">
                    <p className="font-display text-3xl font-bold text-blue-300/45">{step.n}</p>
                    <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm text-blue-100/60">{step.hint}</p>
                  </li>
                ))}
              </ol>
              <ModulePills items={relatedModules(fan, modules)} isEnglish={isEnglish} />
            </div>
          </section>
        )}

        {catalog.map((section, index) => (
          <section key={section.id} className="border-t border-white/5 py-16 sm:py-24">
            <div
              className={`mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 ${['identity', 'competition', 'membership-tickets', 'content', 'admin'].includes(section.id) ? 'lg:grid-cols-2' : ''}`}
            >
              <div>
                <SectionHeading
                  kicker={t('Platforma', 'Platform')}
                  title={section.title}
                  body={section.body}
                />
                {section.bullets?.length ? (
                  <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                    {section.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="rounded-2xl border border-white/10 bg-white/[.035] px-4 py-3 text-sm text-blue-50/85"
                      >
                        {bullet}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <ModulePills items={relatedModules(section, modules)} isEnglish={isEnglish} />
              </div>
              {['identity', 'competition', 'membership-tickets', 'content', 'admin'].includes(
                section.id,
              ) && (
                <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-blue-500/10 to-white/[.025] p-5 sm:p-8">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <span className="text-xs font-semibold uppercase tracking-widest text-blue-200/65">
                      {section.id.replaceAll('-', ' ')}
                    </span>
                    <span className="rounded-full bg-emerald-300/10 px-2.5 py-1 text-[10px] text-emerald-200">
                      {t('Povezano', 'Connected')}
                    </span>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {(relatedModules(section, modules).slice(0, 4).length
                      ? relatedModules(section, modules).slice(0, 4)
                      : modules.slice(index, index + 4)
                    ).map((module) => (
                      <div
                        key={module.id}
                        className="rounded-2xl border border-white/10 bg-[#0b1220]/80 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-semibold">{module.title}</p>
                          <Badge module={module} isEnglish={isEnglish} />
                        </div>
                        <p className="mt-2 text-xs leading-5 text-blue-100/55">{module.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        ))}

        {mobile && (
          <section className="border-t border-white/5 bg-white/[.02] py-20 sm:py-28">
            <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_auto]">
              <div>
                <SectionHeading
                  kicker={t('Mobile', 'Mobile app')}
                  title={mobile.title}
                  body={mobile.body}
                />
                {mobile.bullets?.length ? (
                  <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                    {mobile.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="rounded-2xl border border-white/10 bg-white/[.035] px-4 py-3 text-sm"
                      >
                        {bullet}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <ModulePills items={relatedModules(mobile, modules)} isEnglish={isEnglish} />
              </div>
              <div className="mx-auto w-52 rounded-[2.6rem] border-4 border-slate-500/40 bg-black p-2 shadow-2xl">
                <div className="min-h-[25rem] rounded-[2rem] bg-gradient-to-b from-blue-900/80 to-slate-950 p-4">
                  <div className="mx-auto mb-5 h-4 w-20 rounded-full bg-black" />
                  <p className="text-xs font-bold">{payload.club.name}</p>
                  <div className="mt-4 h-24 rounded-2xl bg-white/10" />
                  <p className="mt-4 text-[10px] uppercase tracking-widest text-blue-200/60">
                    {t('Sljedeća utakmica', 'Next match')}
                  </p>
                  <div className="mt-2 rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                    <p className="text-[9px]">FKG — {t('GOST', 'AWAY')}</p>
                    <p className="mt-2 font-mono text-sm">18:00</p>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {(isEnglish
                      ? ['News', 'Results', 'Membership', 'Tickets']
                      : ['Vijesti', 'Rezultati', 'Članstvo', 'Ulaznice']
                    ).map((x) => (
                      <div key={x} className="rounded-xl bg-white/5 p-3 text-[9px]">
                        {x}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {roles.length > 0 && (
          <section id="uloge" className="scroll-mt-20 border-t border-white/5 py-16 sm:py-24">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <SectionHeading
                kicker={t('Ljudi', 'People')}
                title={t('Uloge i zadaci', 'Roles and responsibilities')}
                body={t(
                  'Prava informacija i pravi alati za svaku osobu u klubu.',
                  'The right information and tools for everyone at the club.',
                )}
              />
              <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {roles.map((role) => (
                  <article
                    key={role.id}
                    className="rounded-2xl border border-white/10 bg-white/[.035] p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold">{role.title}</h3>
                      <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-[9px] font-semibold text-emerald-100">
                        {t('Uloga', 'Role')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-blue-200/70">{role.who}</p>
                    <ul className="mt-4 space-y-2 text-sm text-blue-50/85">
                      {(role.tasks ?? []).map((task) => (
                        <li key={task} className="border-l-2 border-blue-400/40 pl-3">
                          {task}
                        </li>
                      ))}
                    </ul>
                    {role.home?.length > 0 && (
                      <>
                        <p className="mt-5 text-[10px] font-semibold uppercase tracking-widest text-emerald-200/80">
                          {t('Početni ekran', 'Dashboard')}
                        </p>
                        <ul className="mt-2 space-y-2 text-sm text-blue-50/85">
                          {role.home.map((task) => (
                            <li key={task} className="border-l-2 border-emerald-400/40 pl-3">
                              {task}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {modules.length > 0 && (
          <section className="border-t border-white/5 bg-white/[.02] py-16 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <Kicker>{t('Status', 'Status')}</Kicker>
              <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
                {t('Mapa isporuke', 'Delivery roadmap')}
              </h2>
              <p className="mt-4 max-w-3xl text-sm leading-6 text-blue-100/65">
                {t(
                  'Moduli su prikazani prema trenutno evidentiranom statusu. Procenat opisuje mapu platforme i nije potvrda produkcijskog cutovera.',
                  'Modules reflect their currently recorded status. Percentages describe the platform roadmap and do not confirm a production cutover.',
                )}
              </p>
              <div className="mt-10 grid gap-8 lg:grid-cols-2">
                {ROADMAP_ORDER.map((badge) => {
                  const items = modules.filter((module) => module.badge === badge);
                  if (!items.length) return null;
                  return (
                    <div key={badge}>
                      <h3 className="mb-3 text-sm font-semibold">
                        {isEnglish
                          ? {
                              ready: 'Ready to launch',
                              in_progress: 'In progress',
                              web_only: 'Web and administration',
                              after_launch: 'After launch',
                            }[badge]
                          : ROADMAP_TITLE[badge]}{' '}
                        <span className="ml-1 text-white/40">({items.length})</span>
                      </h3>
                      <ul className="space-y-2">
                        {items.map((module) => (
                          <li
                            key={module.id}
                            className="rounded-xl border border-white/10 bg-white/[.035] px-4 py-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-sm font-medium">{module.title}</p>
                                <p className="mt-1 text-xs text-blue-100/55">{module.summary}</p>
                              </div>
                              <span className="shrink-0 text-sm tabular-nums text-blue-200">
                                {clampPercent(module.percent)}%
                              </span>
                            </div>
                            <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-blue-400"
                                style={{ width: `${clampPercent(module.percent)}%` }}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <section
          id="kontakt"
          className="relative scroll-mt-20 border-t border-white/10 py-20 sm:py-28"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-blue-600/15 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-[.9fr_1.1fr]">
            <div>
              <Kicker>{t('Kontakt', 'Contact')}</Kicker>
              <h2 className="mt-3 font-display text-3xl font-bold sm:text-5xl">
                {t('Ostajemo u vezi', 'Stay in touch')}
              </h2>
              <p className="mt-4 text-blue-100/70">
                {t(
                  'Pišite klubu ili ostavite email da dobijete obavijest o novostima.',
                  'Message the club or leave your email to hear about the latest news.',
                )}
              </p>
              <ul className="mt-8 space-y-3">
                {payload.club.email && (
                  <li className="rounded-2xl border border-white/10 bg-white/[.035] px-4 py-3">
                    <p className="text-[10px] uppercase tracking-widest text-blue-200/60">Email</p>
                    <a
                      className="mt-1 block text-sm hover:text-blue-200"
                      href={`mailto:${payload.club.email}`}
                    >
                      {payload.club.email}
                    </a>
                  </li>
                )}
                {payload.club.phone && (
                  <li className="rounded-2xl border border-white/10 bg-white/[.035] px-4 py-3">
                    <p className="text-[10px] uppercase tracking-widest text-blue-200/60">
                      {t('Telefon', 'Phone')}
                    </p>
                    <a
                      className="mt-1 block text-sm hover:text-blue-200"
                      href={`tel:${payload.club.phone.replace(/[^+\d]/g, '')}`}
                    >
                      {payload.club.phone}
                    </a>
                  </li>
                )}
                {payload.club.address && (
                  <li className="rounded-2xl border border-white/10 bg-white/[.035] px-4 py-3">
                    <p className="text-[10px] uppercase tracking-widest text-blue-200/60">
                      {t('Adresa', 'Address')}
                    </p>
                    <p className="mt-1 text-sm">{payload.club.address}</p>
                  </li>
                )}
              </ul>
              <div className="mt-8 rounded-2xl border border-white/10 bg-white/[.035] p-4">
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-blue-200/70">
                  {t('Newsletter', 'Newsletter')}
                </p>
                {newsletterDone ? (
                  <p role="status" className="text-sm text-emerald-200">
                    {t('Hvala na pretplati.', 'Thanks for subscribing.')}
                  </p>
                ) : (
                  <form
                    onSubmit={(event) => void submitNewsletter(event)}
                    className="flex flex-col gap-2 sm:flex-row"
                  >
                    <label className="sr-only" htmlFor="showcase-newsletter-email">
                      {t('Email adresa', 'Email address')}
                    </label>
                    <input
                      id="showcase-newsletter-email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      value={newsletterEmail}
                      onChange={(event) => setNewsletterEmail(event.target.value)}
                      placeholder={t('vas@email.com', 'you@email.com')}
                      className="min-h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-black/20 px-3 text-sm text-white placeholder:text-blue-100/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300"
                    />
                    <button
                      disabled={newsletterPending}
                      className="min-h-11 rounded-xl bg-blue-500 px-5 text-sm font-semibold disabled:opacity-50"
                    >
                      {newsletterPending
                        ? t('Šaljem…', 'Sending…')
                        : t('Pretplati se', 'Subscribe')}
                    </button>
                  </form>
                )}
                {newsletterError && (
                  <p role="alert" className="mt-2 text-xs text-red-200">
                    {newsletterError}
                  </p>
                )}
              </div>
            </div>
            <div className="rounded-[1.75rem] border border-white/10 bg-white/[.055] p-5 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
              {contactSent ? (
                <div
                  role="status"
                  className="flex min-h-[22rem] flex-col items-center justify-center gap-3 text-center"
                >
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-400/15 text-2xl text-emerald-200">
                    ✓
                  </span>
                  <h3 className="font-display text-2xl font-bold">
                    {t('Poruka je poslana', 'Message sent')}
                  </h3>
                  <p className="max-w-sm text-sm text-blue-100/70">
                    {t(
                      'Hvala. Klub će odgovoriti u najkraćem roku.',
                      'Thank you. The club will reply as soon as possible.',
                    )}
                  </p>
                </div>
              ) : (
                <form onSubmit={(event) => void submitContact(event)} className="space-y-4">
                  <div>
                    <Kicker>{t('Kontakt', 'Contact')}</Kicker>
                    <h3 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                      {t('Pišite nam', 'Send us a message')}
                    </h3>
                    <p className="mt-2 text-sm text-blue-100/60">
                      {t(
                        'Pitanja o platformi, članstvu ili lansiranju.',
                        'Questions about the platform, membership, or launch.',
                      )}
                    </p>
                  </div>
                  <Field
                    isEnglish={isEnglish}
                    label={t('Ime', 'Name')}
                    name="name"
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                  />
                  <Field
                    isEnglish={isEnglish}
                    label="Email"
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                  />
                  <Field
                    isEnglish={isEnglish}
                    label={t('Naslov (opcionalno)', 'Subject (optional)')}
                    name="subject"
                    maxLength={160}
                  />
                  <label
                    className="block text-[11px] font-semibold uppercase tracking-wider text-blue-100/70"
                    htmlFor="showcase-message"
                  >
                    {t('Poruka', 'Message')}
                    <textarea
                      id="showcase-message"
                      name="message"
                      required
                      minLength={10}
                      maxLength={5000}
                      rows={5}
                      className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-sm normal-case tracking-normal text-white placeholder:text-blue-100/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300"
                      placeholder={t('Kako možemo pomoći?', 'How can we help?')}
                    />
                  </label>
                  {contactError && (
                    <p role="alert" className="text-xs text-red-200">
                      {contactError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={contactPending}
                    className="min-h-12 w-full rounded-xl bg-blue-500 px-5 text-sm font-semibold shadow-lg shadow-blue-900/40 transition hover:bg-blue-400 disabled:cursor-wait disabled:opacity-50"
                  >
                    {contactPending
                      ? t('Šaljem…', 'Sending…')
                      : t('Pošalji poruku', 'Send message')}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
        <footer className="border-t border-white/10 bg-black/20">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-xs text-blue-100/50 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>
              © {new Date().getFullYear()} {payload.club.name}.{' '}
              {t('Sva prava zadržana.', 'All rights reserved.')}
            </p>
            <Link href="/" className="hover:text-white">
              {t('Povratak na zvanični web', 'Back to the official website')}
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}

function Field({
  label,
  name,
  isEnglish,
  type = 'text',
  required = false,
  minLength,
  maxLength,
  autoComplete,
}: {
  label: string;
  name: string;
  isEnglish: boolean;
  type?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  autoComplete?: string;
}) {
  const placeholder =
    name === 'name'
      ? isEnglish
        ? 'Your name'
        : 'Vaše ime'
      : name === 'email'
        ? isEnglish
          ? 'you@email.com'
          : 'vas@email.com'
        : isEnglish
          ? 'Message subject'
          : 'Naslov poruke';
  return (
    <label
      className="block text-[11px] font-semibold uppercase tracking-wider text-blue-100/70"
      htmlFor={`showcase-${name}`}
    >
      {label}
      <input
        id={`showcase-${name}`}
        name={name}
        type={type}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        autoComplete={autoComplete}
        className="mt-2 h-12 w-full rounded-xl border border-white/15 bg-white/5 px-3 text-sm normal-case tracking-normal text-white placeholder:text-blue-100/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300"
        placeholder={placeholder}
      />
    </label>
  );
}
