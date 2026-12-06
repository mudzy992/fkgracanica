import { chromium } from '@playwright/test';
import pngjs from 'pngjs';
import fs from 'node:fs';
import path from 'node:path';
const { PNG } = pngjs;
const out = 'visual-artifacts'; fs.mkdirSync(out, { recursive: true });
const api = await fetch('http://127.0.0.1:3000/api/v1/news/published');
if (!api.ok) throw new Error(`Cannot fetch published news: ${api.status}`);
const data = await api.json(); const articles = Array.isArray(data) ? data : data.data;
const slug = articles?.find(x => typeof x.slug === 'string' && x.slug)?.slug;
if (!slug) throw new Error('No seeded published news slug; refusing to measure a fallback page');
const routes = [{id:'layout', route:'/', layout:true}, {id:'home',route:'/'}, {id:'news',route:'/vijesti'}, {id:'article',route:'/vijesti/'+encodeURIComponent(slug)}];
const browser = await chromium.launch({headless:true});
async function capture(origin, item, width) {
  const context = await browser.newContext({viewport:{width,height:900}, deviceScaleFactor:1, reducedMotion:'reduce', colorScheme:'dark', locale:'bs-BA'});
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date('2026-12-05T12:00:00Z'));
  await page.addInitScript(() => { localStorage.setItem('fk_theme','dark'); localStorage.setItem('fk-theme','dark'); localStorage.setItem('fk_lang','bs'); });
  const response = await page.goto(origin+item.route,{waitUntil:'networkidle',timeout:45000});
  if (!response || response.status() >= 400) throw new Error(`${origin}${item.route}: ${response?.status()}`);
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important} time,[data-visual-dynamic]{visibility:hidden!important}'});
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
    // Same semantic masks on both applications; keep the geometry intact.
    const volatile = /^(?:\d{1,2}:\d{2}(?::\d{2})?|(?:prije|za)\s+\d+\s+(?:sekund[aei]?|minut[aei]?|sat[ai]?|dan[ai]?)|\d+\s+(?:seconds?|minutes?|hours?|days?)\s+ago|live|u[žz]ivo)$/i;
    for (const el of document.querySelectorAll('body *')) {
      if (!el.children.length && volatile.test(el.textContent.trim())) el.setAttribute('data-visual-dynamic', '');
    }
  });
  await page.waitForTimeout(500);
  let result;
  if (item.layout) {
    const h = PNG.sync.read(await page.locator('header').first().screenshot({animations:'disabled'}));
    const f = PNG.sync.read(await page.locator('footer').first().screenshot({animations:'disabled'}));
    const combined = new PNG({width:Math.max(h.width,f.width), height:h.height+f.height});
    PNG.bitblt(h,combined,0,0,h.width,h.height,0,0); PNG.bitblt(f,combined,0,0,f.width,f.height,0,h.height);
    result=PNG.sync.write(combined);
  } else result=await page.screenshot({fullPage:true, animations:'disabled'});
  await context.close(); return result;
}
function compare(a,b) {
  const x=PNG.sync.read(a), y=PNG.sync.read(b); const width=Math.max(x.width,y.width),height=Math.max(x.height,y.height),diff=new PNG({width,height}); let changed=0;
  for (let row=0;row<height;row++) for(let col=0;col<width;col++) {
    const i=(row*width+col)*4, xx=(row*x.width+col)*4, yy=(row*y.width+col)*4;
    const different=col>=x.width||row>=x.height||col>=y.width||row>=y.height||[0,1,2,3].some(c=>x.data[xx+c]!==y.data[yy+c]);
    if(different)changed++; diff.data[i]=different?255:235; diff.data[i+1]=different?0:235; diff.data[i+2]=different?0:235; diff.data[i+3]=255;
  }
  return {percent:100*changed/(width*height),diff:PNG.sync.write(diff),dimensions:[width,height]};
}
const rows=[];
try {
 for (const item of routes) for (const width of [375,768,1280]) {
  const id=`${item.id}-${width}`;
  const a=await capture('http://127.0.0.1:4177',item,width), repeat=await capture('http://127.0.0.1:4177',item,width), next=await capture('http://127.0.0.1:4175',item,width);
  const stability=compare(a,repeat), delta=compare(a,next);
  for(const [name,bytes] of [['vite',a],['vite-repeat',repeat],['next',next],['diff',delta.diff],['vite-diff',stability.diff]]) fs.writeFileSync(path.join(out,`${id}-${name}.png`),bytes);
  const row={page:item.id,route:item.route,width, viteVsVite:stability.percent, viteVsNext:delta.percent, dimensions:delta.dimensions}; rows.push(row); console.log(`VISUAL_RESULT ${JSON.stringify(row)}`);
 }
} finally { await browser.close(); fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(rows,null,2)); }
const table=['| Stranica | Viewport | Vite → Next | Vite → Vite |','|---|---:|---:|---:|',...rows.map(r=>`| ${r.page} | ${r.width} | ${r.viteVsNext.toFixed(4)}% | ${r.viteVsVite.toFixed(4)}% |`)];
fs.writeFileSync(path.join(out,'results.md'),table.join('\n')+'\n');
console.log(table.join('\n'));
console.log(`::notice title=Visual results JSON::${JSON.stringify(rows)}`);
if (rows.some(r=>r.viteVsVite > 0.1)) throw new Error('Vite repeat differs by more than 0.1%; determinism not established; Next differences are not accepted as evidence.');
