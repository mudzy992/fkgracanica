import type { Metadata } from 'next';
import Link from 'next/link';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { SafeCmsHtml } from '../../../lib/safe-cms-html';
import { PublicText } from '../../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';

export const revalidate = 60;
export const dynamicParams = true;

type GalleryItem = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  photos?: { id: string; path: string; caption?: string | null }[];
};

async function getGallery(slug: string): Promise<GalleryItem | null> {
  try {
    const res = await fetch(`${getApiUrl()}/gallery/slug/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (res.ok) return localizeCmsValue(await res.json(), await getRequestPublicLanguage()) as GalleryItem;
  } catch { /* Upstream/storage failure uses the explicit fallback. */ }
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const g = await getGallery(slug);
  if (!g) return { title: (await getRequestPublicLanguage()) === 'en' ? 'Gallery — FK Gračanica' : 'Galerija — FK Gračanica' };
  return { title: g.title, description: g.description ?? undefined };
}

export default async function GalleryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getGallery(slug);

  if (!data) {
    return (
      <main className="min-h-screen bg-background p-12 text-center text-text">
        <h1 className="font-display text-h1 font-bold"><PublicText bs="Album nije pronađen" en="Album not found" /></h1>
        <p className="mt-4 text-text-muted"><PublicText bs="Traženi album nije dostupan." en="The requested album is not available." /></p>
        <Link href="/galerija" className="mt-6 inline-block text-primary-light">
          ← <PublicText bs="Nazad na galeriju" en="Back to gallery" />
        </Link>
      </main>
    );
  }

  const photos = data.photos ?? [];
  const cover = photos[0]?.path;

  return (
    <div className="min-h-screen bg-background pb-16 text-text">
      <div className="relative overflow-hidden border-b border-border bg-surface-deep">
        {cover ? (
          <img src={mediaUrl(cover, 'medium') ?? ''} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <Link href="/galerija" className="mb-4 inline-block text-xs text-white/60">
            ← <PublicText bs="Galerija" en="Gallery" />
          </Link>
          <h1 className="font-display text-display font-bold text-white">{data.title}</h1>
          <p className="mt-2 text-sm text-white/60">{photos.length} <PublicText bs="fotografija" en="photos" /></p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {data.description ? (
          <div className="glass-premium mb-10 rounded-2xl border border-border bg-surface p-6 text-text-muted">
            <SafeCmsHtml html={data.description} />
          </div>
        ) : null}

        {photos.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((p) => {
              const url = mediaUrl(p.path, 'medium');
              return (
                <div key={p.id} className="overflow-hidden rounded-xl border border-border bg-surface">
                  {url ? (
                              <img src={url} alt={p.caption ?? ''} className="h-64 w-full object-cover" />
                  ) : null}
                  {p.caption ? <p className="p-3 text-xs text-text-muted">{p.caption}</p> : null}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="py-12 text-center text-text-muted"><PublicText bs="Nema fotografija." en="No photos yet." /></p>
        )}

      </div>
    </div>
  );
}
