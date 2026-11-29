export type GalleryPhoto = { id: string; path: string; caption?: string | null; sortOrder?: number };
export type GalleryRecord = {
  id: string; title: string; slug: string; description?: string | null; status: string;
  createdAt?: string; updatedAt?: string; photos?: GalleryPhoto[];
};
export type GalleryForm = { title: string; description: string };
export const EMPTY_GALLERY_FORM: GalleryForm = { title: '', description: '' };

export function galleryRecordToForm(item: GalleryRecord): GalleryForm {
  return { title: item.title ?? '', description: item.description ?? '' };
}

export function galleryBodyFromForm(form: GalleryForm) {
  return { title: form.title.trim(), description: form.description.trim() || null };
}

export function uniqueGalleryPaths(paths: string[], existing: string[] = []): string[] {
  const used = new Set(existing);
  return paths.filter((path) => {
    const normalized = path.trim();
    if (!normalized || used.has(normalized)) return false;
    used.add(normalized);
    return true;
  }).map((path) => path.trim());
}

export function moveGalleryPhoto(photoIds: string[], index: number, direction: -1 | 1): string[] {
  const next = index + direction;
  if (index < 0 || next < 0 || index >= photoIds.length || next >= photoIds.length) return photoIds;
  const result = [...photoIds];
  [result[index], result[next]] = [result[next], result[index]];
  return result;
}
