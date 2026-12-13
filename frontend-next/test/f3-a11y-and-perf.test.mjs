import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const read = (rel) => readFileSync(resolve(root, rel), 'utf8');

function hexToRgb(hex) {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  assert.match(full, /^[0-9a-f]{6}$/i, `Expected 6-digit hex color, got ${hex}`);
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractCssBlock(css, headerPattern) {
  const match = css.match(headerPattern);
  assert.ok(match, `Missing CSS block matching ${headerPattern}`);
  const start = match.index + match[0].length;
  let depth = 1;
  let i = start;
  while (i < css.length && depth > 0) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') depth -= 1;
    i += 1;
  }
  return css.slice(start, i - 1);
}

function parseColorVars(block) {
  const vars = {};
  for (const match of block.matchAll(/--color-([a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

test('F3-4: WCAG 2.1 AA contrast passes for all core tokens in BOTH dark and light themes', () => {
  const css = read('app/globals.css');
  const darkVars = parseColorVars(extractCssBlock(css, /@theme\s*\{/));
  const lightOverrides = parseColorVars(
    extractCssBlock(css, /html\.light,\s*\n?html\[data-theme='light'\]\s*\{/),
  );
  const lightVars = { ...darkVars, ...lightOverrides };

  assert.ok(darkVars.border, 'Dark @theme must define --color-border so border-border works');
  assert.ok(lightOverrides.border, 'Light theme must override --color-border');

  const darkChecks = [
    ['text on background', darkVars.text, darkVars.background, 7.0],
    ['text-muted on background', darkVars['text-muted'], darkVars.background, 4.5],
    ['text on surface', darkVars.text, darkVars.surface, 7.0],
    ['text-muted on surface', darkVars['text-muted'], darkVars.surface, 4.5],
    ['primary-light on background', darkVars['primary-light'], darkVars.background, 4.5],
    ['white on primary', '#ffffff', darkVars.primary, 4.5],
    ['white on stripe', '#ffffff', darkVars.stripe, 4.5],
    ['white on paypal', '#ffffff', darkVars.paypal, 4.5],
    ['white on monri', '#ffffff', darkVars.monri, 4.5],
    ['success on background', darkVars.success, darkVars.background, 4.5],
    ['danger on background', darkVars.danger, darkVars.background, 4.5],
  ];

  for (const [label, fg, bg, minRatio] of darkChecks) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= minRatio, `Dark ${label} (${fg} on ${bg}) = ${ratio.toFixed(2)}:1 < ${minRatio}:1`);
  }

  const lightChecks = [
    ['text on background', lightVars.text, lightVars.background, 7.0],
    ['text-muted on background', lightVars['text-muted'], lightVars.background, 4.5],
    ['text on surface', lightVars.text, lightVars.surface, 7.0],
    ['text-muted on surface', lightVars['text-muted'], lightVars.surface, 4.5],
    ['primary-light on background', lightVars['primary-light'], lightVars.background, 4.5],
    ['primary-light on surface', lightVars['primary-light'], lightVars.surface, 4.5],
    ['success on background', lightVars.success, lightVars.background, 4.5],
    ['success on surface', lightVars.success, lightVars.surface, 4.5],
    ['danger on background', lightVars.danger, lightVars.background, 4.5],
    ['danger on surface', lightVars.danger, lightVars.surface, 4.5],
  ];

  for (const [label, fg, bg, minRatio] of lightChecks) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= minRatio, `Light ${label} (${fg} on ${bg}) = ${ratio.toFixed(2)}:1 < ${minRatio}:1`);
  }
});

test('F3-4: globals.css enforces prefers-reduced-motion and accessible :focus-visible outline', () => {
  const css = read('app/globals.css');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /animation-duration:\s*0\.01ms\s*!important/);
  assert.match(css, /transition-duration:\s*0\.01ms\s*!important/);
  assert.match(css, /:focus-visible\s*\{/);
});

test('F3-4: public shell & key pages provide semantic <main>, <h1>, focusable skip target, and keyboard Escape', () => {
  const shell = read('components/public/PublicShell.tsx');
  assert.match(shell, /<main\s+id="sadrzaj"/);
  assert.match(shell, /href="#sadrzaj"/);
  assert.match(shell, /id="sadrzaj"[^>]*tabIndex=\{-1\}/);
  assert.match(shell, /event\.key === 'Escape'/);

  for (const file of [
    'app/galerija/[slug]/page.tsx',
    'app/vijesti/[slug]/page.tsx',
    'app/igrac/[id]/page.tsx',
    'app/klub/[slug]/page.tsx',
    'app/liga/page.tsx',
    'app/prijava/PrijavaClient.tsx',
    'app/live/[id]/LiveMatchClient.tsx',
    'app/utakmice/[id]/MatchCenterClient.tsx',
  ]) {
    const page = read(file);
    if (file === 'app/liga/page.tsx') assert.match(page, /<LeagueClient\b/);
    const src = page + (file === 'app/liga/page.tsx' ? read('app/liga/LeagueClient.tsx') : '');
    if (file === 'app/prijava/PrijavaClient.tsx' || file === 'app/live/[id]/LiveMatchClient.tsx') {
      assert.match(src, /<main[\s>]/, `${file} is outside PublicShell and needs its own landmark`);
    } else {
      assert.doesNotMatch(src, /<main[\s>]/, `${file} must use the PublicShell landmark`);
    }
    assert.match(src, /<h1[\s>]/, `${file} must render an <h1> heading`);
  }

  const login = read('app/prijava/PrijavaClient.tsx');
  assert.match(login, /htmlFor="login-email"/);
  assert.match(login, /id="login-email"/);
  assert.match(login, /htmlFor="login-password"/);
  assert.match(login, /id="login-password"/);
});

test('F3-4: mobile responsive tables & light-mode-safe detail headers prevent overflow and invisible text', () => {
  const ligaClient = read('app/liga/LeagueClient.tsx');
  assert.match(ligaClient, /<LeagueStandingsTable\b/);
  const liga = read('app/liga/page.tsx') + ligaClient + read('components/public/cms/league/LeagueStandingsTable.tsx');
  assert.match(liga, /overflow-x-auto/);
  assert.match(liga, /<th scope="col"/);

  const player = read('app/igrac/[id]/page.tsx');
  assert.match(player, /flex-col[^>]*sm:flex-row/);

  // bg-surface-deep detail headers adapt to light mode, so they must not hardcode text-white.
  for (const file of [
    'app/galerija/[slug]/page.tsx',
    'app/igrac/[id]/page.tsx',
    'app/klub/[slug]/page.tsx',
    'app/vijesti/[slug]/page.tsx',
  ]) {
    const src = read(file);
    assert.doesNotMatch(src, /text-white(?:\/[0-9]+)?\b/, `${file} must use theme-adaptive text-text/text-text-muted on bg-surface-deep`);
  }

  // Dark-surface public components must not use low-contrast white/40..60 for readable text.
  for (const file of [
    'app/clanstvo/MembershipCardView.tsx',
    'app/live/[id]/LiveMatchClient.tsx',
    'app/live/[id]/LiveHalftimePanel.tsx',
    'app/live/[id]/LivePrematchAudio.tsx',
    'app/live/[id]/LivePrematchPanel.tsx',
    'app/utakmice/[id]/MatchCenterClient.tsx',
    'components/public/GalleryPhotoGrid.tsx',
    'app/platforma/page.tsx',
  ]) {
    const src = read(file);
    assert.doesNotMatch(src, /text-white\/(?:40|45|50|55|60)\b/, `${file} must use >= white/75 contrast for readable text`);
  }
});

test('F3-4: key public routes adopt next/image for LCP priority and CLS stability', () => {
  for (const file of [
    'components/public/PublicShell.tsx',
    'app/vijesti/[slug]/page.tsx',
    'app/galerija/[slug]/page.tsx',
    'app/igrac/[id]/page.tsx',
    'app/klub/[slug]/page.tsx',
    'app/trofeji/page.tsx',
    'app/tim/page.tsx',
    'components/public/sponsors/SponsorsTierSection.tsx',
  ]) {
    const src = read(file);
    assert.match(src, /from 'next\/image'/, `${file} should import next/image`);
    assert.match(src, /<Image\b/, `${file} should render next/image <Image />`);
  }
  // CMS widgets preserve the Vite image sizing and use native lazy images rather than next/image transformations.
  const cms = read('components/public/CmsPageSections.tsx');
  assert.match(cms, /<img loading="lazy" decoding="async"/);
  assert.match(cms, /object-contain/);
  const museum = read('components/public/museum/MuseumCollection.tsx');
  assert.match(museum, /<img loading="lazy" decoding="async"/);
  assert.match(museum, /object-cover/);
  const hall = read('components/public/hall-of-fame/HofLegendCard.tsx');
  assert.match(hall, /<img loading="lazy" decoding="async"/);
  assert.match(hall, /object-cover/);
});
