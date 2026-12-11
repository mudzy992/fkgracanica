import { dynamicPublicOptionalData as publicOptionalData } from './public-data';

export type NewsDetail = {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  coverPath?: string | null;
  videoUrl?: string | null;
  seoTitle?: string | null;
  seoDesc?: string | null;
  publishedAt?: string | null;
  createdAt?: string;
  category?: { id: string; name: string; slug: string } | null;
  galleryId?: string | null;
  relatedMatches?: { match?: { id: string; homeClub?: { name: string } | null; awayClub?: { name: string } | null; homeScore?: number | null; awayScore?: number | null } | null }[];
  gallery?: { photos?: { id: string; path: string; caption?: string | null }[] } | null;
  relatedPlayers?: { player?: { id: string; firstName: string; lastName: string; number?: number | null; position?: string | null; photoPath?: string | null } | null }[];
};

export async function getNewsBySlug(slug: string): Promise<NewsDetail | null> {
  for (const [path, endpoint] of [
    [`/news/slug/${encodeURIComponent(slug)}`, '/news/slug/:slug'],
    [`/news/${encodeURIComponent(slug)}`, '/news/:slug'],
  ]) {
    const result = await publicOptionalData(path, endpoint, (v): v is NewsDetail => !!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && 'title' in v && typeof v.title === 'string' && 'slug' in v && typeof v.slug === 'string' && 'content' in v && typeof v.content === 'string');
    if (result) return result;
  }
  return null;
}
