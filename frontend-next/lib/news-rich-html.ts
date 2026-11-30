import { toSafeVideoEmbedUrl } from './video-embed.mjs';

export const NEWS_ALLOWED_TAGS = new Set([
  'p',
  'br',
  'h2',
  'h3',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'img',
  'div',
  'iframe',
]);

const DROP_SUBTREE_TAGS = new Set([
  'script',
  'style',
  'noscript',
  'svg',
  'math',
  'form',
  'object',
  'embed',
  'template',
  'head',
  'title',
  'textarea',
]);

const VOID_TAGS = new Set(['br', 'img']);

const SAFE_IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-presentation';

function escapeAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeText(value: string): string {
  return value.replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function parseAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regex = /([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(rawAttrs)) !== null) {
    const key = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[key] = val;
  }
  return attrs;
}

function sanitizeHref(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('//')) return null;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeImageSrc(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('//') || trimmed.includes('..')) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Sanitizes news HTML strictly to the mobile/Vite/Next compatible subset:
 * - Preserves semantic formatting (p, br, h2, h3, strong/b, em/i, u, s, ul, ol, li, blockquote, a, img)
 * - Normalizes video iframes strictly through toSafeVideoEmbedUrl() (HTTPS YouTube/Vimeo + strict sandbox)
 * - Strips scripts, styles, forms, tables, inline styles, event handlers, and unsafe URLs.
 */
export function sanitizeNewsHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  const tokenRegex = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>|([^<]+)/g;
  const out: string[] = [];
  const openStack: string[] = [];
  let skipDepth = 0;
  let skipTag = '';
  let insideVideoWrapper = false;
  let insideIframe = false;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(rawHtml)) !== null) {
    const [, closingSlash, rawTagName, rawAttrs = '', textNode] = match;

    if (textNode !== undefined) {
      if (skipDepth === 0 && !insideIframe) {
        out.push(escapeText(textNode));
      }
      continue;
    }

    if (!rawTagName) continue;
    const tag = rawTagName.toLowerCase();
    const isClosing = closingSlash === '/';
    const selfClosing = /\/\s*$/.test(rawAttrs);

    if (skipDepth > 0) {
      if (!isClosing && tag === skipTag && !selfClosing) skipDepth += 1;
      else if (isClosing && tag === skipTag) {
        skipDepth -= 1;
        if (skipDepth === 0) skipTag = '';
      }
      continue;
    }

    if (tag === 'iframe') {
      if (isClosing) {
        insideIframe = false;
        continue;
      }
      const attrs = parseAttributes(rawAttrs);
      const safeEmbed = toSafeVideoEmbedUrl(attrs.src);
      if (!selfClosing) insideIframe = true;
      if (!safeEmbed) continue;

      const iframeHtml = `<iframe src="${escapeAttr(safeEmbed)}" sandbox="${SAFE_IFRAME_SANDBOX}" referrerpolicy="strict-origin-when-cross-origin" loading="lazy" allowfullscreen=""></iframe>`;
      if (insideVideoWrapper) {
        out.push(iframeHtml);
      } else {
        out.push(`<div data-youtube-video="">${iframeHtml}</div>`);
      }
      continue;
    }

    if (DROP_SUBTREE_TAGS.has(tag)) {
      if (!isClosing && !selfClosing) {
        skipDepth = 1;
        skipTag = tag;
      }
      continue;
    }

    if (!NEWS_ALLOWED_TAGS.has(tag)) {
      // Unwrap disallowed structural tags (table, span, section, etc.) while keeping safe text.
      continue;
    }

    if (tag === 'div') {
      if (isClosing) {
        const idx = openStack.lastIndexOf('div');
        if (idx !== -1) {
          openStack.splice(idx, 1);
          out.push('</div>');
          insideVideoWrapper = openStack.includes('div');
        }
        continue;
      }
      const attrs = parseAttributes(rawAttrs);
      if ('data-youtube-video' in attrs) {
        out.push('<div data-youtube-video="">');
        if (!selfClosing) {
          openStack.push('div');
          insideVideoWrapper = true;
        }
      }
      continue;
    }

    if (VOID_TAGS.has(tag)) {
      if (isClosing) continue;
      if (tag === 'br') {
        out.push('<br>');
      } else if (tag === 'img') {
        const attrs = parseAttributes(rawAttrs);
        const safeSrc = sanitizeImageSrc(attrs.src);
        if (!safeSrc) continue;
        const alt = (attrs.alt ?? '').trim();
        out.push(
          alt
            ? `<img src="${escapeAttr(safeSrc)}" alt="${escapeAttr(alt)}">`
            : `<img src="${escapeAttr(safeSrc)}" alt="">`,
        );
      }
      continue;
    }

    if (isClosing) {
      const idx = openStack.lastIndexOf(tag);
      if (idx !== -1) {
        for (let i = openStack.length - 1; i >= idx; i -= 1) {
          out.push(`</${openStack[i]}>`);
        }
        openStack.splice(idx);
        insideVideoWrapper = openStack.includes('div');
      }
      continue;
    }

    if (tag === 'a') {
      const attrs = parseAttributes(rawAttrs);
      const safeHref = sanitizeHref(attrs.href);
      if (!safeHref) continue;
      out.push(`<a href="${escapeAttr(safeHref)}" rel="noopener noreferrer">`);
      if (!selfClosing) openStack.push('a');
      continue;
    }

    // Standard safe formatting / block tag with zero attributes
    out.push(`<${tag}>`);
    if (!selfClosing) openStack.push(tag);
  }

  for (let i = openStack.length - 1; i >= 0; i -= 1) {
    out.push(`</${openStack[i]}>`);
  }

  // Drop empty data-youtube-video wrappers if an untrusted iframe inside them was stripped
  return out.join('').replace(/<div data-youtube-video=""><\/div>/g, '').trim();
}

export function normalizeNewsHtmlForComparison(html: string): string {
  return html
    .replace(/\r\n/g, '\n')
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim();
}
