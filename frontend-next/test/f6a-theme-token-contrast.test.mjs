import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
function luminance(hex) {
  const rgb = hex.match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16) / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function ratio(a, b) { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); }

test('success text palette token passes measured dark and light badge backgrounds', () => {
  const dark = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1];
  const light = css.match(/html\[data-theme='light'\]\s*\{([\s\S]*?)\n\}/)?.[1];
  const token = (text) => text?.match(/--color-green-700:\s*(#[0-9a-f]{6})/i)?.[1];
  const darkValue = token(dark); const lightValue = token(light);
  assert.ok(darkValue && lightValue, 'both theme token overrides are required');
  assert.ok(ratio(darkValue, '#092729') >= 4.5);
  assert.ok(ratio(lightValue, '#e5faee') >= 4.5);
});

test('semantic warning and emerald foreground tokens pass measured surfaces in both themes', () => {
  const dark = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1];
  const light = css.match(/html\[data-theme='light'\]\s*\{([\s\S]*?)\n\}/)?.[1];
  const token = (text, name) => text?.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
  for (const [section, name, background] of [
    [dark, 'warning-foreground', '#0a1525'], [light, 'warning-foreground', '#ffffff'],
    [dark, 'success-foreground', '#082e32'], [light, 'success-foreground', '#d3f1e9'],
  ]) {
    const value = token(section, name);
    assert.ok(value, `${name} is defined in both themes`);
    assert.ok(ratio(value, background) >= 4.5, `${value} on ${background}`);
  }
  assert.match(css, /\.text-amber-700\s*\{\s*color:\s*var\(--warning-foreground\)/);
  assert.match(css, /\.text-emerald-500\s*\{\s*color:\s*var\(--success-foreground\)/);
});

test('news category pills use theme text on measured light and dark surfaces', () => {
  const source = readFileSync(new URL('../components/news/NewsCategoryFilter.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /text-white(?:\/80)?/);
  assert.match(source, /bg-primary\/20 text-text/);
  assert.match(source, /bg-surface-deep\/60 text-text/);
  for (const background of ['#ccd4e5', '#f2f5f9']) assert.ok(ratio('#0f172a', background) >= 4.5, background);
  for (const background of ['#0a142c', '#060e1b']) assert.ok(ratio('#f8fafc', background) >= 4.5, background);
});

test('disabled button tokens stay readable in both themes without opacity fades', () => {
  const dark = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1];
  const light = css.match(/html\[data-theme='light'\]\s*\{([\s\S]*?)\n\}/)?.[1];
  const token = (text, name) => text?.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
  for (const section of [dark, light]) {
    const foreground = token(section, 'color-button-disabled-text');
    const background = token(section, 'color-button-disabled-surface');
    assert.ok(foreground && background, 'disabled text/surface tokens required for both themes');
    assert.ok(ratio(foreground, background) >= 4.5, `${foreground} on ${background}`);
  }
  const source = readFileSync(new URL('../components/ui/button-variants.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /disabled:opacity-50|transition-all/);
  assert.match(source, /disabled:text-button-disabled-text/);
  assert.match(source, /disabled:bg-button-disabled-surface/);
});
