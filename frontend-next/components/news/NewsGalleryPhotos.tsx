'use client';

import { useEffect, useState } from 'react';
import { GalleryPhotoGrid } from '../public/GalleryPhotoGrid';
import { NewsSectionTitle } from './NewsSectionTitle';

type Photo = { id: string; path: string; caption?: string | null };
export function NewsGalleryPhotos({ embedded, galleryId }: { embedded: Photo[]; galleryId?: string | null }) {
  const [fetched, setFetched] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(Boolean(galleryId && !embedded.length));
  useEffect(() => {
    if (embedded.length || !galleryId) return;
    const controller = new AbortController();
    fetch(`/api/backend/gallery/${encodeURIComponent(galleryId)}`, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error('Gallery request failed'); return response.json(); })
      .then((data: { photos?: Photo[] }) => setFetched(data.photos ?? []))
      .catch(() => { if (!controller.signal.aborted) console.error('News gallery unavailable'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [embedded.length, galleryId]);
  const photos = embedded.length ? embedded : fetched;
  if (!photos.length && !loading) return null;
  return <section className="mt-12"><NewsSectionTitle>Galerija</NewsSectionTitle>{loading && !photos.length ? <p className="text-center text-sm text-text-muted">Učitavanje fotografija…</p> : <GalleryPhotoGrid photos={photos} newsBento />}</section>;
}
