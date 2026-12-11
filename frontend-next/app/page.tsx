import type { Metadata } from 'next';
import { CmsPageSections } from '@/components/public/CmsPageSections';
import { getPublicEnv } from '@/lib/env';
import { dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';
import { PublicText } from '@/components/public/PublicText';
import { getRequestPublicLanguage } from '@/lib/public-language-server';
import { localizeCmsValue } from '@/lib/cms-localization';
import { buildSportsOrganizationLd, serializeJsonLd } from '@/lib/seo-json-ld';

export const revalidate = 60;
export const dynamic = 'force-dynamic';

type CmsPage = {
  id: string;
  slug: string;
  title: string;
  seoTitle?: string | null;
  seoDesc?: string | null;
  sections?: Array<{ id: string; widgetType: string; sortOrder: number; config: Record<string, unknown>; enabled: boolean }>;
};

async function getHomePage(): Promise<CmsPage | null> {
  return publicOptionalData('/cms/pages/home', '/cms/pages/home', (v): v is CmsPage => !!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && 'slug' in v && typeof v.slug === 'string' && 'title' in v && typeof v.title === 'string');
}

export async function generateMetadata(): Promise<Metadata> {
  const language = await getRequestPublicLanguage();
  const page = localizeCmsValue(await getHomePage(), language) as CmsPage | null;
  const title = page?.seoTitle || page?.title || 'FK Gračanica — Zvanična stranica kluba';
  const description = page?.seoDesc || 'Novosti, prvi tim, takmičenja i dešavanja FK Gračanica.';
  return {
    title,
    description,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'bs_BA',
      siteName: 'FK Gračanica',
      url: '/',
      title: page?.seoTitle || page?.title || 'FK Gračanica',
      description: page?.seoDesc || 'Zvanična stranica FK Gračanica.',
    },
    twitter: {
      card: 'summary_large_image',
      title: page?.seoTitle || page?.title || 'FK Gračanica',
      description: page?.seoDesc || 'Zvanična stranica FK Gračanica.',
    },
  };
}

export default async function HomePage() {
  const language = await getRequestPublicLanguage();
  const page = localizeCmsValue(await getHomePage(), language) as CmsPage | null;
  const sections = (page?.sections ?? []).filter((section) => section.enabled).sort((a, b) => a.sortOrder - b.sortOrder);
  const orgJsonLd = serializeJsonLd(
    buildSportsOrganizationLd({
      name: 'FK Gračanica',
      siteUrl: getPublicEnv().siteUrl,
      crestUrl: '/icons/icon-512.png',
    }),
  );

  if (!page) {
    return (
      <div className="mx-auto min-h-[60vh] max-w-5xl px-4 py-20 text-center text-text sm:px-6">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: orgJsonLd }} />
        <h1 className="font-display text-3xl font-bold">FK Gračanica</h1>
        <p className="mt-4 text-text-muted"><PublicText bs="Početni sadržaj trenutno nije dostupan. Pokušajte ponovo kasnije." en="The home page is temporarily unavailable. Please try again later." /></p>
      </div>
    );
  }

  if (!sections.length) {
    return (
      <div className="mx-auto min-h-[60vh] max-w-5xl px-4 py-20 text-center text-text sm:px-6">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: orgJsonLd }} />
        <h1 className="font-display text-3xl font-bold">{page.title || 'FK Gračanica'}</h1>
        <p className="mt-4 text-text-muted"><PublicText bs="Početni sadržaj se priprema." en="Home page content is being prepared." /></p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: orgJsonLd }} />
      <CmsPageSections sections={sections} language={language} />
    </div>
  );
}
