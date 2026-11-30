import { toSafeVideoEmbedUrl } from './video-embed.mjs';

export type SafeHtmlNode =
  | { text: string }
  | {
      tag: string;
      href?: string;
      src?: string;
      alt?: string;
      title?: string;
      width?: number;
      height?: number;
      sandbox?: string;
      children: SafeHtmlNode[];
    };

export const SAFE_IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-presentation';

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'blockquote',
  'hr',
  'a',
  'span',
  'div',
  'img',
  'iframe',
]);

const VOID_TAGS = new Set(['br', 'hr', 'img']);
const DROP_CONTENT_TAGS = new Set(['script', 'style', 'object', 'embed', 'svg', 'math', 'noscript', 'template']);
const TOKEN_RE = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>'"=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>|([^<]+)/g;
const ATTR_RE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function parseAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  ATTR_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = ATTR_RE.exec(rawAttrs))) {
    const name = match[1].toLowerCase();
    const rawValue = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[name] = decodeEntities(rawValue).trim();
  }
  return attrs;
}

function parseDimension(raw?: string): number | undefined {
  if (!raw) return undefined;
  if (!/^\d{1,4}$/.test(raw)) return undefined;
  const parsed = Number.parseInt(raw, 10);
  return parsed >= 1 && parsed <= 4096 ? parsed : undefined;
}

export function sanitizeHref(raw: string): string | undefined {
  const value = raw.trim();
  if (!value || hasControlChar(value)) return undefined;
  if (value.startsWith('#')) return value;
  if (value.startsWith('/')) {
    if (value.startsWith('//') || value.includes('\\')) return undefined;
    return value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Allows only safe HTTPS image URLs or single-slash relative paths (blocking
 * HTTP, protocol-relative //, javascript:, data:, and control characters).
 */
export function sanitizeImageUrl(raw: string): string | undefined {
  const value = raw.trim();
  if (!value || hasControlChar(value)) return undefined;
  if (value.startsWith('/')) {
    if (value.startsWith('//') || value.includes('\\')) return undefined;
    return value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    return undefined;
  }
  return undefined;
}

export function parseSafeCmsHtml(html: string): SafeHtmlNode[] {
  const root: { tag: string; children: SafeHtmlNode[] } = { tag: 'root', children: [] };
  const stack: Array<{ tag: string; children: SafeHtmlNode[] }> = [root];
  let droppedTag: string | null = null;
  let droppedDepth = 0;

  TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(html))) {
    const [full, rawTag, rawAttrs = '', rawText] = match;
    if (rawText !== undefined) {
      if (!droppedTag) {
        const text = decodeEntities(rawText);
        if (text) stack[stack.length - 1].children.push({ text });
      }
      continue;
    }
    if (!rawTag) continue;

    const tag = rawTag.toLowerCase();
    const isClosing = full.startsWith('</');
    const isSelfClosing = full.endsWith('/>') || VOID_TAGS.has(tag);

    if (droppedTag) {
      if (tag === droppedTag) {
        if (isClosing) {
          droppedDepth -= 1;
          if (droppedDepth <= 0) droppedTag = null;
        } else if (!isSelfClosing) {
          droppedDepth += 1;
        }
      }
      continue;
    }

    if (DROP_CONTENT_TAGS.has(tag)) {
      if (!isClosing && !isSelfClosing) {
        droppedTag = tag;
        droppedDepth = 1;
      }
      continue;
    }

    if (!ALLOWED_TAGS.has(tag)) continue;

    if (isClosing) {
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const attrs = parseAttributes(rawAttrs);

    if (tag === 'img') {
      const safeSrc = attrs.src ? sanitizeImageUrl(attrs.src) : undefined;
      if (!safeSrc) continue;
      const imgNode: SafeHtmlNode = {
        tag: 'img',
        src: safeSrc,
        alt: attrs.alt ?? '',
        ...(attrs.title ? { title: attrs.title } : {}),
        ...(parseDimension(attrs.width) ? { width: parseDimension(attrs.width) } : {}),
        ...(parseDimension(attrs.height) ? { height: parseDimension(attrs.height) } : {}),
        children: [],
      };
      stack[stack.length - 1].children.push(imgNode);
      continue;
    }

    if (tag === 'iframe') {
      const safeSrc = attrs.src && !attrs.srcdoc ? toSafeVideoEmbedUrl(attrs.src) : null;
      if (safeSrc) {
        stack[stack.length - 1].children.push({
          tag: 'iframe',
          src: safeSrc,
          ...(attrs.title ? { title: attrs.title } : {}),
          sandbox: SAFE_IFRAME_SANDBOX,
          children: [],
        });
      }
      if (!isSelfClosing) {
        droppedTag = 'iframe';
        droppedDepth = 1;
      }
      continue;
    }

    const href = tag === 'a' && attrs.href ? sanitizeHref(attrs.href) : undefined;
    const node: SafeHtmlNode = { tag, ...(href ? { href } : {}), children: [] };
    stack[stack.length - 1].children.push(node);
    if (!isSelfClosing) stack.push(node);
  }

  return root.children;
}
