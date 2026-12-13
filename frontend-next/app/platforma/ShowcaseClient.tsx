'use client';

import Link from 'next/link';
import { CatalogSection } from '@/components/public/showcase/sections/CatalogSection';
import { MobileSection } from '@/components/public/showcase/sections/MobileSection';
import { RolesSection } from '@/components/public/showcase/sections/RolesSection';
import { RoadmapSection } from '@/components/public/showcase/sections/RoadmapSection';
import { SurfacesSection } from '@/components/public/showcase/sections/SurfacesSection';
import { JourneySection } from '@/components/public/showcase/sections/JourneySection';
import { HeroSection } from '@/components/public/showcase/HeroSection';
import '@/components/public/showcase/showcase-motion.css';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { usePublicLanguage } from '../../components/public/PublicLanguageProvider';
import { mediaUrl } from '../../lib/media';
import {
  clampPercent,
  type ShowcasePayload,
  type ShowcaseSection,
} from '../../lib/showcase';

const NAV = [
  { href: '#povrsine', label: 'Površine', en: 'Features' },
  { href: '#put', label: 'Put', en: 'Journey' },
  { href: '#uloge', label: 'Uloge', en: 'Roles' },
  { href: '#kontakt', label: 'Pišite nam', en: 'Contact us' },
];
const CATALOG_IDS = [
  'identity',
  'competition',
  'membership-tickets',
  'content',
  'admin',
  'club-needs',
];
function sectionOf(sections: ShowcaseSection[], id: string) {
  return sections.find((item) => item.id === id);
}
function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-300">
      {children}
    </p>
  );
}
export function ShowcaseClient({ payload }: { payload: ShowcasePayload }) {
  const { language } = usePublicLanguage();
  const isEnglish = language === 'en';
  const t = (bs: string, en: string) => (isEnglish ? en : bs);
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
  const crestThumb = mediaUrl(payload.club?.crestUrl, 'thumb');
  useEffect(() => {
    const root = document.documentElement;
    const hadSmooth = root.classList.contains('scroll-smooth');
    root.classList.add('scroll-smooth');
    const existing = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    const previousHref = existing?.getAttribute('href');
    const previousType = existing?.getAttribute('type');
    let added: HTMLLinkElement | null = null;
    if (crestThumb) {
      const link = existing ?? document.createElement('link');
      if (!existing) { link.rel = 'icon'; document.head.appendChild(link); added = link; }
      link.href = crestThumb; link.type = 'image/png';
    }
    return () => {
      if (!hadSmooth) root.classList.remove('scroll-smooth');
      if (added) added.remove();
      else if (existing && crestThumb) {
        if (previousHref === null) existing.removeAttribute('href'); else if (previousHref !== undefined) existing.setAttribute('href', previousHref);
        if (previousType === null) existing.removeAttribute('type'); else if (previousType !== undefined) existing.setAttribute('type', previousType);
      }
    };
  }, [crestThumb]);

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
      <header className="sticky top-0 z-40 border-b border-white/10 bg-surface-chrome/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#top" className="flex min-w-0 items-center gap-3">{crestThumb && <img src={crestThumb} alt={payload.club.name} className="h-10 w-10 object-contain" />}<div className="min-w-0"><p className="font-display truncate text-sm font-bold text-white sm:text-base">{payload.club.name}</p><p className="text-[11px] uppercase tracking-wider text-blue-200/80">{t('U izradi', 'In progress')}</p></div></a>
          <nav aria-label={t('Navigacija prezentacije', 'Showcase navigation')} className="hidden items-center gap-1 md:flex">{NAV.map(item => <a key={item.href} href={item.href} className="rounded-full px-3 py-1.5 text-xs font-medium text-blue-100/80 hover:bg-white/10 hover:text-white">{isEnglish ? item.en : item.label}</a>)}</nav>
          <Link href="/prijava" className="shrink-0 rounded-full border border-white/20 px-4 py-1.5 text-sm font-medium text-white hover:bg-white/10">{t('Prijava', 'Sign in')}</Link>
        </div>
      </header>

      <main id="showcase-main" tabIndex={-1}>
        <HeroSection club={payload.club} percent={progress} />

        {surfaces && <SurfacesSection section={surfaces} index={1} />}
        {fan && <JourneySection section={fan} modules={modules} index={surfaces ? 2 : 1} />}

        {catalog.map((section, index) => <CatalogSection key={section.id} section={section} modules={modules} index={1 + Number(Boolean(surfaces)) + Number(Boolean(fan)) + index} />)}
        {mobile && <MobileSection section={mobile} modules={modules} index={1 + Number(Boolean(surfaces)) + Number(Boolean(fan)) + catalog.length} />}
        <RolesSection roles={roles} index={1 + Number(Boolean(surfaces)) + Number(Boolean(fan)) + catalog.length + Number(Boolean(mobile))} />
        <RoadmapSection modules={modules} index={2 + Number(Boolean(surfaces)) + Number(Boolean(fan)) + catalog.length + Number(Boolean(mobile))} />

        <section
          id="kontakt"
          className="relative scroll-mt-20 overflow-hidden py-20 sm:py-28"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/50 to-transparent" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-[.9fr_1.1fr]">
            <div>
              <Kicker>{t('Kontakt', 'Contact')}</Kicker>
              <h2 className="mt-3 font-display text-3xl font-bold sm:text-5xl">
                {t('Ostajemo u vezi', 'Stay in touch')}
              </h2>
              <p className="mt-4 text-blue-100/80">
                {t(
                  'Pišite klubu ili ostavite email za obavijest o lansiranju.',
                  'Message the club or leave your email to hear about the latest news.',
                )}
              </p>
              <ul className="mt-8 space-y-3">
                {payload.club.email && (
                  <li className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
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
                  <li className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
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
                  <li className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-widest text-blue-200/60">
                      {t('Adresa', 'Address')}
                    </p>
                    <p className="mt-1 text-sm">{payload.club.address}</p>
                  </li>
                )}
              </ul>
              <div className="mt-10">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-blue-200/70">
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
            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.06] p-5 shadow-[0_40px_80px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8">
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
