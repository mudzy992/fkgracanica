/** Vite lightbox stops at each end rather than wrapping. */
export function moveGalleryIndex(index, direction, length) {
  if (index === null) return null;
  const next = index + direction;
  return next >= 0 && next < length ? next : index;
}
