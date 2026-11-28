export type NewsFormState = {
  title: string; slug: string; excerpt: string; content: string; coverPath: string; videoUrl: string;
  categoryId: string; tagsCsv: string; seoTitle: string; seoDesc: string; galleryId: string;
  scheduledAt: string; relatedMatchIds: string[]; relatedPlayerIds: string[];
};

export type NewsRecord = Partial<NewsFormState> & {
  id: string; status: string; title: string; slug: string; content: string;
  tags?: { name: string }[] | null;
  category?: { id: string } | null;
  relatedMatches?: { matchId?: string; match?: { id: string } | null }[] | null;
  relatedPlayers?: { player: { id: string } }[] | null;
};

export const EMPTY_NEWS_FORM: NewsFormState = {
  title: '', slug: '', excerpt: '', content: '', coverPath: '', videoUrl: '', categoryId: '',
  tagsCsv: '', seoTitle: '', seoDesc: '', galleryId: '', scheduledAt: '', relatedMatchIds: [], relatedPlayerIds: [],
};

export function newsSlug(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120);
}

export function newsRecordToForm(item: NewsRecord): NewsFormState {
  return {
    title: item.title ?? '', slug: item.slug ?? '', excerpt: item.excerpt ?? '', content: item.content ?? '',
    coverPath: item.coverPath ?? '', videoUrl: item.videoUrl ?? '', categoryId: item.categoryId ?? item.category?.id ?? '',
    tagsCsv: item.tags?.map((tag) => tag.name).join(', ') ?? '', seoTitle: item.seoTitle ?? '', seoDesc: item.seoDesc ?? '',
    galleryId: item.galleryId ?? '', scheduledAt: item.scheduledAt ? item.scheduledAt.slice(0, 16) : '',
    relatedMatchIds: item.relatedMatches?.map((relation) => relation.match?.id ?? relation.matchId ?? '').filter(Boolean) ?? [],
    relatedPlayerIds: item.relatedPlayers?.map((relation) => relation.player.id) ?? [],
  };
}

export function newsBodyFromForm(form: NewsFormState, previousVideoUrl?: string | null) {
  const tags = [...new Set(form.tagsCsv.split(',').map((tag) => tag.trim()).filter(Boolean))];
  const excerpt = form.excerpt.trim() || form.content.replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim().slice(0, 280) || undefined;
  const videoUrl = form.videoUrl === previousVideoUrl ? form.videoUrl : form.videoUrl.trim() || null;
  return {
    title: form.title.trim(), slug: form.slug.trim() || newsSlug(form.title), excerpt, content: form.content,
    coverPath: form.coverPath.trim() || undefined, videoUrl, categoryId: form.categoryId || undefined,
    tags, seoTitle: form.seoTitle.trim() || undefined, seoDesc: form.seoDesc.trim() || undefined,
    galleryId: form.galleryId || undefined, scheduledAt: form.scheduledAt || null,
    relatedMatchIds: form.relatedMatchIds, relatedPlayerIds: form.relatedPlayerIds,
  };
}

function isYouTubeHost(host: string): boolean {
  if (host === 'youtube.com') return true;
  if (!host.endsWith('.youtube.com')) return false;
  const subdomain = host.slice(0, -'.youtube.com'.length);
  return subdomain.split('.').every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));
}

export function isInvalidChangedNewsVideo(value: string, previous?: string | null): boolean {
  if (value === (previous ?? '') || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return true;
    const host = url.hostname.toLowerCase();
    const videoId = host === 'youtu.be' || host === 'www.youtu.be'
      ? /^\/([^/]+)\/?$/.exec(url.pathname)?.[1]
      : isYouTubeHost(host)
        ? (/^\/watch\/?$/.test(url.pathname) ? url.searchParams.get('v') ?? undefined : /^\/(?:embed|live|shorts)\/([^/]+)\/?$/.exec(url.pathname)?.[1])
        : undefined;
    return !videoId || !/^[\w-]{11}$/.test(videoId);
  } catch { return true; }
}
