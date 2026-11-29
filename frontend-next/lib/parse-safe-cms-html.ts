export type SafeHtmlNode = { tag?: string; text?: string; href?: string; children: SafeHtmlNode[] };

const ALLOWED_TAGS = new Set([
  'p', 'br', 'hr', 'div', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 's', 'del', 'mark', 'small', 'sub', 'sup',
  'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'a', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
]);
const VOID_TAGS = new Set(['br', 'hr']);
const DROP_CONTENT_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'form', 'svg', 'math', 'template']);
const SAFE_HREF = /^(?:https?:\/\/|mailto:|tel:|\/|#)/i;

function decodeEntities(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, body: string) => {
    if (body[0] === '#') {
      const hex = body[1]?.toLowerCase() === 'x';
      const code = Number.parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    }
    return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' })[body.toLowerCase()] ?? entity;
  });
}

function safeHref(tag: string, source: string): string | undefined {
  if (tag !== 'a') return undefined;
  const match = source.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const href = decodeEntities(match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim();
  if (!href || href.startsWith('//') || href.startsWith('/\\') || !SAFE_HREF.test(href)) return undefined;
  return href;
}

/**
 * Small allow-list parser for server-rendered CMS rich text. It discards styles,
 * event handlers, arbitrary attributes and executable/embed content.
 */
export function parseSafeCmsHtml(html: string): SafeHtmlNode[] {
  const root: SafeHtmlNode = { children: [] };
  const stack: SafeHtmlNode[] = [root];
  let dropping: { tag: string; depth: number } | null = null;
  const tokens = html.match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>|[^<]+|</g) ?? [];

  for (const token of tokens) {
    if (token.startsWith('<!--') || token.startsWith('<!')) continue;
    const match = token.match(/^<(\/)?\s*([a-zA-Z][\w:-]*)\b([^>]*)>$/);
    if (!match) {
      if (!dropping) stack.at(-1)?.children.push({ text: decodeEntities(token), children: [] });
      continue;
    }

    const closing = Boolean(match[1]);
    const tag = match[2].toLowerCase();
    const source = match[3] ?? '';
    if (dropping) {
      if (tag === dropping.tag) {
        if (closing) dropping.depth -= 1;
        else if (!source.endsWith('/')) dropping.depth += 1;
        if (dropping.depth === 0) dropping = null;
      }
      continue;
    }
    if (DROP_CONTENT_TAGS.has(tag)) {
      if (!closing && !source.endsWith('/')) dropping = { tag, depth: 1 };
      continue;
    }
    if (!ALLOWED_TAGS.has(tag)) continue;

    if (closing) {
      for (let index = stack.length - 1; index > 0; index -= 1) {
        if (stack[index].tag === tag) {
          stack.length = index;
          break;
        }
      }
      continue;
    }

    const node: SafeHtmlNode = { tag, href: safeHref(tag, source), children: [] };
    stack.at(-1)?.children.push(node);
    if (!VOID_TAGS.has(tag) && !source.endsWith('/')) stack.push(node);
  }

  return root.children;
}
