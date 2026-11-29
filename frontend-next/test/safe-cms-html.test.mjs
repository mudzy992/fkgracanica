import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSafeCmsHtml } from '../lib/parse-safe-cms-html.ts';

function collect(nodes) {
  return nodes.map((node) => node.text ?? `${node.tag || ''}${node.href ? ` href=${node.href}` : ''}${collect(node.children)}`).join('');
}

test('CMS rich text retains safe formatting and links while removing scripts and event attributes', () => {
  const nodes = parseSafeCmsHtml('<h2 onclick="alert(1)">Naslov</h2><p><strong>Tekst</strong> <a href="/vijesti" onclick="run()">Vijest</a></p><script>alert(1)</script>');
  assert.equal(collect(nodes), 'h2NaslovpstrongTekst a href=/vijestiVijest');
  assert.equal(nodes[0].children[0].text, 'Naslov');
  assert.equal(nodes[1].children[2].href, '/vijesti');
});

test('unsafe links, protocol-relative links, forms, embeds, and executable subtrees are not retained', () => {
  const nodes = parseSafeCmsHtml('<p><a href="javascript:alert(1)">bad</a> <a href="//evil.example">external</a> <a href="/\\evil.example">backslash</a></p><iframe src="https://evil.example"></iframe><form><input value="secret"></form><svg><script>x</script></svg>');
  assert.equal(nodes.length, 1);
  const paragraph = nodes[0];
  assert.equal(paragraph.tag, 'p');
  assert.equal(paragraph.children[0].tag, 'a');
  assert.equal(paragraph.children[0].href, undefined);
  assert.equal(paragraph.children[2].href, undefined);
  assert.equal(paragraph.children[4].href, undefined);
});

test('entities are decoded only to text and remain safe for React rendering', () => {
  const nodes = parseSafeCmsHtml('<p>A &amp; B &#x3C;script&#x3E;alert(1)&#x3C;/script&#x3E;</p>');
  assert.equal(nodes[0].children[0].text, 'A & B <script>alert(1)</script>');
  assert.equal(nodes[0].children[0].tag, undefined);
});
