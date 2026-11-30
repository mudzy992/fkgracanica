export type MediaVariant = 'thumb' | 'medium' | 'original';

function resolveVariantPath(path: string, variant: MediaVariant): string {
  if (variant === 'original') return path;
  if (!path.startsWith('originals/')) return path;
  const folder = variant === 'thumb' ? 'thumbs' : 'medium';
  return path.replace(/^originals\//, `${folder}/`).replace(/\.[^.]+$/, '.webp');
}

function hasControlOrUnsafeChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 31 || code === 127 || value[i] === '"' || value[i] === '<' || value[i] === '>') {
      return true;
    }
  }
  return false;
}

export function mediaUrl(
  path?: string | null,
  variant: MediaVariant = 'original',
): string | undefined {
  if (!path) return undefined;
  const trimmed = path.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return hasControlOrUnsafeChars(trimmed) ? undefined : trimmed;
  // Block dangerous schemes (javascript:, data:, vbscript:, etc.), protocol-relative URLs,
  // backslashes, control chars, or directory traversal in relative upload paths.
  if (
    /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /(?:^|\/)\.\.(?:\/|$)/.test(trimmed) ||
    hasControlOrUnsafeChars(trimmed)
  ) {
    return undefined;
  }
  const normalized = resolveVariantPath(
    trimmed.replace(/^\.\//, '').replace(/^\/+/, '').replace(/^uploads\//, ''),
    variant,
  );
  // Media files share the API's /api/v1/uploads/files path and use the same
  // cookie-aware BFF in browsers. Relative URLs also work across preview hosts.
  return `/api/backend/uploads/files/${normalized}`;
}
