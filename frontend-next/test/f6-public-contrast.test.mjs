import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cards = readFileSync(new URL('../components/news/NewsCards.tsx', import.meta.url), 'utf8');
const cta = readFileSync(new URL('../components/public/cms/ClubAboutCtaWidget.tsx', import.meta.url), 'utf8');

test('Vite dark news grid and club about CTA use legible foregrounds', () => {
  const grid = cards.split('export function NewsGridCard')[1].split('export function NewsFeaturedCard')[0];
  assert.match(grid, /leading-snug text-white group-hover:text-primary-light/);
  assert.match(cta, /text-amber-100/);
  assert.match(cta, /text-3xl font-bold tracking-tight text-white/);
  assert.match(cta, /bg-white px-5 py-3 text-sm font-semibold text-slate-950/);
});
