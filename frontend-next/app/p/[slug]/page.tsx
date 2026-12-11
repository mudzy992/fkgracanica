import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CmsPageSections } from '@/components/public/CmsPageSections';
import { dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';
import { PublicText } from '@/components/public/PublicText';
import { getRequestPublicLanguage } from '@/lib/public-language-server';
import { localizeCmsValue } from '@/lib/cms-localization';

export const revalidate = 60;
export const dynamic = 'force-dynamic';
export const dynamicParams = true;

type CmsPage = {
  id: string;
  slug: string;
  title: string;
  seoTitle?: string | null;
  seoDesc?: string | null;
  sections?: Array<{ id: string; widgetType: string; sortOrder: number; config: Record<string, unknown>; enabled: boolean }>;
};

async function getPage(slug: string): Promise<CmsPage | null> {
  return publicOptionalData(`/cms/pages/${encodeURIComponent(slug)}`, '/cms/pages/:slug', (v): v is CmsPage => !!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && 'slug' in v && typeof v.slug === 'string' && 'title' in v && typeof v.title === 'string');
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const language = await getRequestPublicLanguage();
  const page = localizeCmsValue(await getPage(slug), language) as CmsPage | null;
  if (!page) return { title: language === 'en' ? 'Page not found — FK Gračanica' : 'Stranica nije pronađena — FK Gračanica', robots: { index: false, follow: true } };
  const title = page.seoTitle || page.title;
  return {
    title,
    description: page.seoDesc || undefined,
    alternates: { canonical: `/p/${encodeURIComponent(page.slug)}` },
    openGraph: { type: 'website', locale: 'bs_BA', siteName: 'FK Gračanica', url: `/p/${encodeURIComponent(page.slug)}`, title, description: page.seoDesc || undefined },
    twitter: { card: 'summary_large_image', title, description: page.seoDesc || undefined },
  };
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const language = await getRequestPublicLanguage();
  const page = localizeCmsValue(await getPage(slug), language) as CmsPage | null;
  if (!page) notFound();

  const sections = (page.sections ?? []).filter((section) => section.enabled).sort((a, b) => a.sortOrder - b.sortOrder);
  return <div className="min-h-screen bg-background pb-16 text-text">
    {sections.length ? <CmsPageSections sections={sections} language={language} /> : <div className="mx-auto max-w-5xl px-4 py-20 text-center"><h1 className="font-display text-2xl font-bold">{page.title}</h1><p className="mt-3 text-text-muted"><PublicText bs="Ova stranica trenutno nema objavljen sadržaj." en="This page does not have any published content yet." /></p></div>}
  </div>;
}
