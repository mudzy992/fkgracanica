import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
test('contact container uses Vite PageContainer responsive vertical padding',()=>{
 const s=read('../app/kontakt/page.tsx');
 assert.match(s,/max-w-6xl px-4 py-10 sm:px-6 sm:py-12/);
});
test('museum filters inherit Vite sm/lg 16px and xl 13px button font sizes',()=>{
 const s=read('../components/public/museum/MuseumCollection.tsx');
 assert.match(s,/sm:text-\[16px\].*lg:text-\[16px\].*xl:text-\[15px\]/);
 assert.match(s,/text-\[14px\].*xl:text-\[13px\]/);
});
test('news glass card has no border from the invalid Vite rgba variable declaration',()=>{
 const css=read('../app/globals.css');
 assert.match(css,/\.news-card-vite \.glass-premium\s*\{\s*border:\s*0\s*;/);
});
test('contact glass omits Vite invalid rgba borders; museum retains previous border',()=>{
 const css=read('../app/globals.css');
 assert.match(css,/\.contact-content \.glass-premium\s*\{\s*border:\s*0\s*;/);
 assert.match(css,/:is\(#liga[^\n]*\.museum-hero, \.museum-collection[^\n]*\.glass-premium \{[^\n]*border: 1px solid/);
});

test('hero dock preserves Vite link border-white/10 instead of overriding it with blue',()=>{
 const css=read('../app/globals.css');
 const dock=read('../components/public/cms/HeroMatchDock.tsx');
 assert.match(dock,/glass-premium[^"\n]*border border-white\/10/);
 const rule=css.match(/\.hero-match-dock \.glass-premium\s*\{([^}]*)\}/);
 assert.ok(rule);
 assert.match(rule[1],/backdrop-filter:\s*blur\(16px\)/);
 assert.doesNotMatch(rule[1],/\bborder\s*:/);
 assert.doesNotMatch(css,/:is\([^\n]*\.hero-match-dock[^\n]*\) \.glass-premium/);
});
