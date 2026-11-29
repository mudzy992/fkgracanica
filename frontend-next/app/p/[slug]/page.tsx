import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CmsPageSections } from '@/components/public/CmsPageSections';
import { getApiUrl } from '@/lib/media';
import { PublicText } from '@/components/public/PublicText';

export const revalidate = 60;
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
  try {
    const response = await fetch(`${getApiUrl()}/cms/pages/${encodeURIComponent(slug)}`, { next: { revalidate: 60 } });
    if (response.ok) return await response.json() as CmsPage;
  } catch {
    // Temporary backend failures use the not-found shell rather than exposing a debug page.
  }
  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) return { title: 'Stranica nije pronađena — FK Gračanica', robots: { index: false, follow: true } };
  const title = page.seoTitle || page.title;
  return {
    title,
    description: page.seoDesc || undefined,
    alternates: { canonical: `/p/${encodeURIComponent(page.slug)}` },
    openGraph: { type: 'website', title, description: page.seoDesc || undefined },
  };
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();

  const sections = (page.sections ?? []).filter((section) => section.enabled).sort((a, b) => a.sortOrder - b.sortOrder);
  return <main className="min-h-screen bg-background pb-16 text-text">
    {sections.length ? <CmsPageSections sections={sections} /> : <div className="mx-auto max-w-5xl px-4 py-20 text-center"><h1 className="font-display text-2xl font-bold">{page.title}</h1><p className="mt-3 text-text-muted"><PublicText bs="Ova stranica trenutno nema objavljen sadržaj." en="This page does not have any published content yet." /></p></div>}
  </main>;
}
