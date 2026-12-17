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
test('contact and museum glass omit Vite invalid rgba borders',()=>{
 const css=read('../app/globals.css');
 for (const scope of ['contact-hero','contact-content','museum-hero','museum-collection']) assert.match(css,new RegExp(`\\.${scope} \\.glass-premium`));
 assert.match(css,/\.museum-collection \.glass-premium\s*\{\s*border:\s*0\s*;/);
});
