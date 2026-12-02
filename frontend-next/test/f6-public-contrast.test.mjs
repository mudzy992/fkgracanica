import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cards = readFileSync(new URL('../components/news/NewsCards.tsx', import.meta.url), 'utf8');
const cms = readFileSync(new URL('../components/public/CmsPageSections.tsx', import.meta.url), 'utf8');

test('news grid and club about CTA use theme-aware foreground tokens', () => {
  const grid = cards.split('export function NewsGridCard')[1].split('export function NewsFeaturedCard')[0];
  assert.match(grid, /leading-snug text-text group-hover:text-primary-light/);
  const cta = cms.split("if (widgetType === 'club-about-cta')")[1].split("if (widgetType === 'news-feed')")[0];
  assert.match(cta, /tracking-\[0\.2em\] text-primary-light/);
  assert.match(cta, /text-2xl font-bold text-text/);
  assert.match(cta, /border border-border px-4 py-3 text-sm font-semibold text-text/);
});
