import type { ReactNode } from 'react';
import {
  parseSafeCmsHtml,
  SAFE_IFRAME_SANDBOX,
  type SafeHtmlNode,
} from './parse-safe-cms-html';

function renderNode(node: SafeHtmlNode, key: string): ReactNode {
  if ('text' in node) return node.text;
  const children = node.children.map((child, index) => renderNode(child, `${key}-${index}`));
  switch (node.tag) {
    case 'p':
      return <p key={key}>{children}</p>;
    case 'br':
      return <br key={key} />;
    case 'strong':
    case 'b':
      return <strong key={key}>{children}</strong>;
    case 'em':
    case 'i':
      return <em key={key}>{children}</em>;
    case 'u':
      return <u key={key}>{children}</u>;
    case 's':
      return <s key={key}>{children}</s>;
    case 'ul':
      return <ul key={key}>{children}</ul>;
    case 'ol':
      return <ol key={key}>{children}</ol>;
    case 'li':
      return <li key={key}>{children}</li>;
    case 'h1':
      return <h1 key={key}>{children}</h1>;
    case 'h2':
      return <h2 key={key}>{children}</h2>;
    case 'h3':
      return <h3 key={key}>{children}</h3>;
    case 'h4':
      return <h4 key={key}>{children}</h4>;
    case 'blockquote':
      return <blockquote key={key}>{children}</blockquote>;
    case 'hr':
      return <hr key={key} />;
    case 'a':
      if (!node.href) return <span key={key}>{children}</span>;
      return node.href.startsWith('http://') || node.href.startsWith('https://') ? (
        <a key={key} href={node.href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      ) : (
        <a key={key} href={node.href}>
          {children}
        </a>
      );
    case 'img':
      if (!node.src) return null;
      return (
        <img
          key={key}
          src={node.src}
          alt={node.alt ?? ''}
          title={node.title}
          width={node.width}
          height={node.height}
          loading="lazy"
          decoding="async"
          className="my-4 h-auto max-w-full rounded-xl border border-[var(--border-subtle)]"
        />
      );
    case 'iframe':
      if (!node.src) return null;
      return (
        <div
          key={key}
          className="my-4 aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black/20"
        >
          <iframe
            src={node.src}
            title={node.title || 'Ugrađeni video'}
            sandbox={node.sandbox ?? SAFE_IFRAME_SANDBOX}
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      );
    case 'span':
      return <span key={key}>{children}</span>;
    case 'div':
      return <div key={key}>{children}</div>;
    default:
      return null;
  }
}

export function SafeCmsHtml({ html, className }: { html: string; className?: string }) {
  const nodes = parseSafeCmsHtml(html);
  return <div className={className}>{nodes.map((node, index) => renderNode(node, `cms-${index}`))}</div>;
}
