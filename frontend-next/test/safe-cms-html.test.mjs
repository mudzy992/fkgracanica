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

test('F-B-003: SafeCmsHtml allows HTTPS and relative images while blocking unsafe image URLs and event handlers', () => {
  const nodes = parseSafeCmsHtml(
    '<p><img src="https://cdn.fkgracanica.ba/img.webp" alt="Stadion &amp; ekipa" width="800" height="450" onerror="alert(1)" />' +
      '<img src="/api/backend/uploads/files/originals/test.webp" alt="Upload" />' +
      '<img src="http://insecure.example/a.png" alt="HTTP" />' +
      '<img src="javascript:alert(1)" alt="JS" />' +
      '<img src="data:image/svg+xml,<svg onload=alert(1)>" alt="Data" />' +
      '<img src="//evil.example/proto.png" alt="Proto" /></p>',
  );
  const paragraph = nodes[0];
  assert.equal(paragraph.tag, 'p');
  const imgs = paragraph.children.filter((child) => child.tag === 'img');
  assert.equal(imgs.length, 2);
  assert.equal(imgs[0].src, 'https://cdn.fkgracanica.ba/img.webp');
  assert.equal(imgs[0].alt, 'Stadion & ekipa');
  assert.equal(imgs[0].width, 800);
  assert.equal(imgs[0].height, 450);
  assert.equal(imgs[1].src, '/api/backend/uploads/files/originals/test.webp');
  assert.equal(imgs[1].alt, 'Upload');
});

test('F-B-003: SafeCmsHtml allows only HTTPS YouTube/Vimeo iframes normalized with strict sandbox and drops unsafe embeds', () => {
  const nodes = parseSafeCmsHtml(
    '<iframe src="https://www.youtube.com/watch?v=dQw4w9WgXcQ" title="Gol &amp; sažetak">fallback</iframe>' +
      '<iframe src="https://vimeo.com/123456789" sandbox="allow-top-navigation"></iframe>' +
      '<iframe src="http://www.youtube.com/embed/dQw4w9WgXcQ">http</iframe>' +
      '<iframe src="https://evil.example/embed">evil</iframe>' +
      '<iframe srcdoc="<script>alert(1)</script>">srcdoc</iframe>',
  );
  const iframes = nodes.filter((node) => node.tag === 'iframe');
  assert.equal(iframes.length, 2);
  assert.equal(iframes[0].src, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(iframes[0].title, 'Gol & sažetak');
  assert.equal(iframes[0].sandbox, 'allow-scripts allow-same-origin allow-presentation');
  assert.equal(iframes[1].src, 'https://player.vimeo.com/video/123456789');
  assert.equal(iframes[1].sandbox, 'allow-scripts allow-same-origin allow-presentation');
  assert.doesNotMatch(JSON.stringify(nodes), /evil\.example|srcdoc|fallback|http:/);
});
