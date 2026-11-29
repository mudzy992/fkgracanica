import type { Metadata } from 'next';
import { CmsPageSections } from '@/components/public/CmsPageSections';
import { getApiUrl } from '@/lib/media';
import { PublicText } from '@/components/public/PublicText';
import { getRequestPublicLanguage } from '@/lib/public-language-server';
import { localizeCmsValue } from '@/lib/cms-localization';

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
  try {
    const response = await fetch(`${getApiUrl()}/cms/pages/home`, { next: { revalidate: 60 } });
    if (!response.ok) return null;
    return await response.json() as CmsPage;
  } catch {
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const language = await getRequestPublicLanguage();
  const page = localizeCmsValue(await getHomePage(), language) as CmsPage | null;
  return {
    title: page?.seoTitle || page?.title || 'FK Gračanica — Zvanična stranica kluba',
    description: page?.seoDesc || 'Novosti, prvi tim, takmičenja i dešavanja FK Gračanica.',
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      title: page?.seoTitle || page?.title || 'FK Gračanica',
      description: page?.seoDesc || 'Zvanična stranica FK Gračanica.',
    },
  };
}

export default async function HomePage() {
  const language = await getRequestPublicLanguage();
  const page = localizeCmsValue(await getHomePage(), language) as CmsPage | null;
  const sections = (page?.sections ?? []).filter((section) => section.enabled).sort((a, b) => a.sortOrder - b.sortOrder);

  if (!page) {
    return <main className="mx-auto min-h-[60vh] max-w-5xl px-4 py-20 text-center text-text sm:px-6">
      <h1 className="font-display text-3xl font-bold">FK Gračanica</h1>
      <p className="mt-4 text-text-muted"><PublicText bs="Početni sadržaj trenutno nije dostupan. Pokušajte ponovo kasnije." en="The home page is temporarily unavailable. Please try again later." /></p>
    </main>;
  }

  if (!sections.length) {
    return <main className="mx-auto min-h-[60vh] max-w-5xl px-4 py-20 text-center text-text sm:px-6">
      <h1 className="font-display text-3xl font-bold">{page.title || 'FK Gračanica'}</h1>
      <p className="mt-4 text-text-muted"><PublicText bs="Početni sadržaj se priprema." en="Home page content is being prepared." /></p>
    </main>;
  }

  return <main className="min-h-screen bg-background text-text"><CmsPageSections sections={sections} language={language} /></main>;
}
