import { createElement, Fragment, type ReactNode } from 'react';
import { parseSafeCmsHtml, type SafeHtmlNode } from './parse-safe-cms-html';

function renderNodes(nodes: SafeHtmlNode[]): ReactNode[] {
  return nodes.map((node, index) => {
    if (node.text !== undefined) return node.text;
    if (!node.tag) return <Fragment key={index}>{renderNodes(node.children)}</Fragment>;
    const children = renderNodes(node.children);
    const props = node.tag === 'a' && node.href
      ? { href: node.href, ...(node.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }
      : {};
    return createElement(node.tag, { ...props, key: index }, ...children);
  });
}

export function SafeCmsHtml({ html, className = '' }: { html: string; className?: string }) {
  const nodes = parseSafeCmsHtml(html);
  if (!nodes.length) return null;
  return <div className={`rich-content ${className}`}>{renderNodes(nodes)}</div>;
}
