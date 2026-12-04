import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { htmlToParagraphs } from '../../mobile/src/lib/html-text.ts';
import {
  NEWS_ALLOWED_TAGS,
  normalizeNewsHtmlForComparison,
  sanitizeNewsHtml,
} from '../lib/news-rich-html.ts';

const nextRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

const FIXTURE_NEWS_HTML = [
  '<h2>Pobjeda FK Gračanica na domaćem terenu</h2>',
  '<p>U derbiju kola <strong>FK Gračanica</strong> je ostvarila <em>zasluženu</em> pobjedu uz <u>sjajnu atmosferu</u> na tribinama.</p>',
  '<blockquote><p>Ponosni smo na zalaganje cijele ekipe.</p></blockquote>',
  '<h3>Ključni trenuci utakmice</h3>',
  '<ul><li>Prvi gol u 24. minuti</li><li>Drugi pogodak iz kontre u 68. minuti</li></ul>',
  '<p>Više detalja na <a href="https://fkgracanica.ba/liga" rel="noopener noreferrer">stranici lige</a>.</p>',
  '<img src="/api/backend/uploads/files/medium/match.jpg" alt="Slavlje igrača">',
  '<div data-youtube-video=""><iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" sandbox="allow-scripts allow-same-origin allow-presentation" referrerpolicy="strict-origin-when-cross-origin" loading="lazy" allowfullscreen=""></iframe></div>',
].join('');

test('F4-3 MOBILE-CRITICAL: fixture news HTML survives load -> sanitize -> save round-trip identically and renders cleanly in mobile htmlToParagraphs', () => {
  // Round-trip: sanitize(fixture) === sanitize(sanitize(fixture)) and matches normalized fixture
  const firstPass = sanitizeNewsHtml(FIXTURE_NEWS_HTML);
  const secondPass = sanitizeNewsHtml(firstPass);

  assert.equal(
    normalizeNewsHtmlForComparison(firstPass),
    normalizeNewsHtmlForComparison(FIXTURE_NEWS_HTML),
    'Valid Vite/Next fixture news HTML must survive round-trip semantically unchanged',
  );
  assert.equal(firstPass, secondPass, 'Sanitizer must be idempotent across repeated saves');

  // Mobile contract check using REAL mobile/src/lib/html-text.ts
  const paragraphs = htmlToParagraphs(firstPass);
  assert.ok(paragraphs.length >= 3, 'Mobile must extract readable paragraphs');
  const joined = paragraphs.join('\n');
  assert.match(joined, /Pobjeda FK Gračanica/);
  assert.match(joined, /FK Gračanica je ostvarila zasluženu pobjedu/);
  assert.match(joined, /Ponosni smo na zalaganje cijele ekipe/);
  assert.doesNotMatch(joined, /<[a-z!/]/i, 'Mobile output must never leak raw HTML tags');
});

test('F4-3: sanitizeNewsHtml strips XSS, unsafe iframes, inline styles, tables, forms, and normalizes video embeds strictly via toSafeVideoEmbedUrl', () => {
  const hostile = [
    '<p style="color:red" onclick="alert(1)">Siguran tekst</p>',
    '<script>alert("xss")</script>',
    '<style>body{display:none}</style>',
    '<a href="javascript:alert(1)">Klik</a>',
    '<a href="https://fkgracanica.ba">Ispravan link</a>',
    '<img src="javascript:alert(1)" onerror="alert(2)">',
    '<img src="/api/backend/uploads/files/medium/ok.jpg" alt="OK" onerror="alert(3)">',
    '<iframe src="https://evil.example/embed/123"></iframe>',
    '<iframe src="https://youtu.be/dQw4w9WgXcQ"></iframe>',
    '<table><tr><td>Zabranjena tabela</td></tr></table>',
    '<form action="https://evil.example"><input name="x"></form>',
  ].join('');

  const cleaned = sanitizeNewsHtml(hostile);

  assert.doesNotMatch(cleaned, /<script/i);
  assert.doesNotMatch(cleaned, /<style/i);
  assert.doesNotMatch(cleaned, /onclick|onerror|style=/i);
  assert.doesNotMatch(cleaned, /javascript:/i);
  assert.doesNotMatch(cleaned, /evil\.example/i);
  assert.doesNotMatch(cleaned, /<table|<form|<input/i);

  assert.match(cleaned, /<p>Siguran tekst<\/p>/);
  assert.match(cleaned, /<a href="https:\/\/fkgracanica\.ba\/?" rel="noopener noreferrer">Ispravan link<\/a>/);
  assert.match(cleaned, /<img src="\/api\/backend\/uploads\/files\/medium\/ok\.jpg" alt="OK">/);
  assert.match(
    cleaned,
    /<div data-youtube-video=""><iframe src="https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ" sandbox="allow-scripts allow-same-origin allow-presentation"/,
  );
  assert.ok(NEWS_ALLOWED_TAGS.has('p') && !NEWS_ALLOWED_TAGS.has('script') && !NEWS_ALLOWED_TAGS.has('table'));
});

test('F4-3: WriterDashboard hides publish/approve actions and TiptapNewsEditor uses toSafeVideoEmbedUrl and sanitizeNewsHtml', () => {
  const writerDash = readFileSync(
    resolve(nextRoot, 'components/admin/dashboards/WriterDashboard.tsx'),
    'utf8',
  );
  assert.doesNotMatch(writerDash, /\/status['"`]|Objavi|Odobri/);

  const tiptapSrc = readFileSync(
    resolve(nextRoot, 'components/admin/news/TiptapNewsEditor.tsx'),
    'utf8',
  );
  assert.match(tiptapSrc, /@tiptap\/react/);
  assert.match(tiptapSrc, /toSafeVideoEmbedUrl/);
  assert.match(tiptapSrc, /sanitizeNewsHtml/);
});

test('F6: exact reported H2 text survives news sanitizer and mobile extraction', () => {
  const input = '<h2>Izvještaj sa utakmice</h2><p><strong>Pobjeda FK Gračanica</strong> u derbiju kola.</p>';
  const clean = sanitizeNewsHtml(input);
  assert.equal(clean, input);
  assert.equal(sanitizeNewsHtml(clean), input);
  assert.match(htmlToParagraphs(clean).join('\n'), /Izvještaj sa utakmice/);
});
