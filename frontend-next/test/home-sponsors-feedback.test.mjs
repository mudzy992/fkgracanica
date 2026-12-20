import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('home hero is larger and shorter on mobile without changing wider breakpoints', () => {
  const source = read('../components/public/cms/HeroWidget.tsx');
  assert.match(source, /min-h-\[calc\(100dvh-2rem\)\].*sm:min-h-\[100dvh\]/);
  assert.match(source, /max-w-\[11\.5rem\] text-4xl.*sm:text-4xl.*md:text-5xl/);
});

test('news cards have a bottom link to the safe configured news destination', () => {
  const source = read('../components/public/CmsPageSections.tsx');
  const news = source.slice(source.indexOf("if (widgetType === 'news-feed')"), source.indexOf("if (widgetType === 'gallery')"));
  const cards = news.indexOf('<NewsGridCard');
  const link = news.indexOf("'Sve vijesti'");
  assert.ok(cards >= 0 && link > cards, 'link follows the card grids');
  assert.match(news.slice(cards, link), /safeCmsHref\(configString\(config, 'viewAllUrl'\), '\/vijesti'\)/);
});

test('only gold tier receives enlarged logo height', () => {
  const source = read('../components/public/sponsors/SponsorsTierSection.tsx');
  assert.match(source, /GOLD: \[[^\n]*'h-16 w-full object-contain sm:h-20'/);
  assert.match(source, /SILVER: \[[^\n]*'h-12 w-full object-contain sm:h-14'/);
});
