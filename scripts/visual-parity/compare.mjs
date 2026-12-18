import { chromium } from '@playwright/test';
import pngjs from 'pngjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { imageMetrics, pairLandmarks } from './metrics.mjs';
const pixelmatch = (await import(pathToFileURL(process.env.VISUAL_PIXELMATCH_PATH ?? '/tmp/visual-tools/node_modules/pixelmatch/index.js').href)).default;
const { PNG } = pngjs;
// The explicit bounded font wait below replaces Playwright's unbounded screenshot font wait.
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
const out = process.env.VISUAL_OUT ?? 'visual-artifacts'; fs.mkdirSync(out, { recursive: true });
const progress = {side:'setup', stage:'fixture-setup', events:[]};
function checkpoint(side, stage, detail) {
  progress.side=side; progress.stage=stage;
  if (detail) progress.events.push(String(detail).replace(/https?:\/\/[^\s]+/g,'[url]').slice(0,300));
  progress.events=progress.events.slice(-20);
  fs.writeFileSync(path.join(out,'capture-progress.json'),JSON.stringify(progress,null,2));
}
function event(side, kind, detail) {
  progress.events.push(`${side} ${kind}: ${String(detail).replace(/https?:\/\/[^\s]+/g,'[url]').slice(0,200)}`);
  progress.events=progress.events.slice(-20);
  fs.writeFileSync(path.join(out,'capture-progress.json'),JSON.stringify(progress,null,2));
}
checkpoint('setup','fixture-setup');
const api = await fetch('http://127.0.0.1:3000/api/v1/news/published');
if (!api.ok) throw new Error(`Cannot fetch published news: ${api.status}`);
const data = await api.json(); const articles = Array.isArray(data) ? data : data.data;
const slug = articles?.find(x => x.slug === 'e2e-vizualna-vijest-0')?.slug ?? articles?.find(x => typeof x.slug === 'string' && x.slug)?.slug;
if (!slug) throw new Error('No seeded published news slug; refusing to measure a fallback page');
// Resolve real fixture IDs from the shared seeded backend; never measure placeholder 404s.
async function fixture(endpoint) {
  const response = await fetch(`http://127.0.0.1:3000/api/v1${endpoint}`);
  if (!response.ok) throw new Error(`Cannot fetch fixture ${endpoint}: ${response.status}`);
  return response.json();
}
const [matchesData, playersData, club] = await Promise.all([fixture('/matches'), fixture('/players'), fixture('/clubs/own')]);
const list = value => Array.isArray(value) ? value : value?.data ?? [];
const matches = list(matchesData), players = list(playersData);
const match = matches.find(x => x.id), live = matches.find(x => x.id && x.status === 'LIVE'), player = players.find(x => x.id === 'e2e-visual-player-1') ?? players.find(x => x.id);
if (!match?.id || !live?.id || !player?.id || !club?.slug) throw new Error('Missing seeded match, LIVE match, player or own club slug; refusing fallback pages');
const routes = [{id:'layout', route:'/', layout:true}, {id:'layout-scrolled', route:'/', layout:true, interaction:'scroll'}, {id:'layout-menu', route:'/', interaction:'menu'}, {id:'home',route:'/'}, {id:'news',route:'/vijesti'}, {id:'article',route:'/vijesti/'+encodeURIComponent(slug)},
  {id:'match',route:'/utakmice/'+encodeURIComponent(match.id)}, {id:'live',route:'/live/'+encodeURIComponent(live.id)},
  {id:'league',route:'/liga'}, {id:'team',route:'/tim'},
  {id:'player',route:'/igrac/'+encodeURIComponent(player.id)}, {id:'membership',route:'/clanstvo'}, {id:'tickets',route:'/ulaznice'},
  {id:'story',route:'/o-klubu'}, {id:'sponsors',route:'/sponzori'}, {id:'trophies',route:'/trofeji'}, {id:'gallery',route:'/galerija'}, {id:'gallery-detail',route:'/galerija/e2e-vizualni-album'}, {id:'search',route:'/pretraga'}, {id:'app',route:'/aplikacija'}, {id:'login',route:'/prijava'}, {id:'monri',route:'/placanje/monri'}, {id:'unsubscribe',route:'/newsletter/unsubscribe'}, {id:'cms',route:'/p/privatnost'}, {id:'showcase',route:'/platforma?showcase=1'},
  {id:'contact',route:'/kontakt'}, {id:'museum',route:'/muzej'}, {id:'hall',route:'/o-klubu/kuca-slavnih'}, {id:'club',route:'/klub/'+encodeURIComponent(club.slug)},
  {id:'membership-member',route:'/clanstvo',auth:true}, {id:'tickets-member',route:'/ulaznice',auth:true,interaction:'orders'},
  {id:'account-member',route:'/clanstvo',nextRoute:'/moj-racun',auth:true}, {id:'card-member',route:'/clanstvo',auth:true}];
const selectedIds = (process.env.VISUAL_PAGES ?? '').split(',').map(value => value.trim()).filter(Boolean);
const selectedRoutes = selectedIds.length ? routes.filter(item => selectedIds.includes(item.id)) : routes.filter(item => !item.auth);
if (selectedIds.some(id => !routes.some(item => item.id === id))) throw new Error('Unknown visual page ID');
const launch = () => chromium.launch({headless:true, args:['--disable-lcd-text','--font-render-hinting=none','--disable-dev-shm-usage','--disable-gpu']});
let browser = await launch();
// Per-frontend storageState stays in memory only; no credential or QR goes to an artifact.
async function memberStorage(origin) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(`${origin}/prijava`, { waitUntil: 'networkidle', timeout: 60000 });
    await page.locator('input[type="email"]').fill('clan@e2e.fkgracanica.test');
    await page.locator('input[type="password"]').fill(process.env.E2E_PASSWORD ?? 'E2ePassword123!');
    await Promise.all([page.waitForURL(url => url.pathname !== '/prijava', { timeout: 20000 }), page.locator('button[type="submit"]').click()]);
    await page.goto(`${origin}/clanstvo`, { waitUntil: 'networkidle', timeout: 60000 });
    await page.getByText('Moj račun', { exact: true }).first().waitFor({ state: 'visible', timeout: 20000 });
    return await context.storageState();
  } finally { await context.close().catch(error => { progress.events.push(`context close: ${String(error.message).slice(0,200)}`); fs.writeFileSync(path.join(out,'capture-progress.json'),JSON.stringify(progress,null,2)); }); }
}
const memberStates = selectedRoutes.some(item => item.auth) ? {
  vite: await memberStorage('http://127.0.0.1:4177'),
  next: await memberStorage('http://127.0.0.1:4175'),
} : null;
async function capture(origin, item, width) {
  const isNext = origin === 'http://127.0.0.1:4175';
  const context = await browser.newContext({viewport:{width,height:900}, deviceScaleFactor:1, reducedMotion:'reduce', colorScheme:'dark', locale:'bs-BA', timezoneId:'UTC', ...(item.auth ? { storageState: isNext ? memberStates.next : memberStates.vite } : {})});
  try {
  const page = await context.newPage();
  const side = isNext ? 'Next' : 'Vite';
  page.on('crash', () => event(side,'crash','page crash'));
  page.on('close', () => { progress.events.push(`${side} page closed`); fs.writeFileSync(path.join(out,'capture-progress.json'),JSON.stringify(progress,null,2)); });
  page.on('pageerror', error => event(side,'pageerror',error.message));
  page.on('console', message => { if (message.type()==='error') event(side, 'console-error', message.text()); });
  page.on('requestfailed', request => { let pathname='[invalid]'; try { pathname=new URL(request.url()).pathname; } catch {} event(side,'requestfailed', `${pathname} ${request.failure()?.errorText ?? ''}`); });
  checkpoint(side,'navigation');
  await page.clock.setFixedTime(new Date('2026-12-05T12:00:00Z'));
  await page.addInitScript(() => {
    Math.random = () => 0.5; localStorage.setItem('fk_theme','dark'); localStorage.setItem('fk-theme','dark'); localStorage.setItem('fk_lang','bs');
    const eager = root => {
      if (root instanceof HTMLImageElement) { if (root.loading !== 'eager') root.loading = 'eager'; if (root.decoding !== 'sync') root.decoding = 'sync'; }
      root.querySelectorAll?.('img').forEach(img => { if (img.loading !== 'eager') img.loading = 'eager'; if (img.decoding !== 'sync') img.decoding = 'sync'; });
    };
    new MutationObserver(records => records.forEach(record => { if (record.type === 'attributes') eager(record.target); else record.addedNodes.forEach(eager); })).observe(document, {subtree:true, childList:true, attributes:true, attributeFilter:['loading','decoding']});
    eager(document);
  });
  const pending = new Set();
  page.on('request', request => pending.add(request));
  page.on('requestfinished', request => pending.delete(request));
  page.on('requestfailed', request => pending.delete(request));
  let response;
  try { response = await page.goto(origin+(isNext && item.nextRoute ? item.nextRoute : item.route),{waitUntil:'networkidle',timeout:60000}); }
  catch (error) {
    console.error('Pending request paths:', [...pending].map(request => new URL(request.url()).pathname));
    throw error;
  }
  if (!response || response.status() >= 400) throw new Error(`${origin}${item.route}: ${response?.status()}`);
  if (item.interaction === 'orders') {
    await page.getByRole('button', {name: /Moje narudžbe|Moje ulaznice/}).first().click();
    await page.waitForLoadState('networkidle', {timeout:60000});
  }
  checkpoint(side,'styles-and-evaluate');
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important} time,[data-visual-dynamic]{visibility:hidden!important}'});
  checkpoint(side,'scroll-and-settle');
  const settle = await page.evaluate(async () => {
    // Visit each viewport to activate intersection observers as well as native lazy images.
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.max(1, innerHeight)) {
      window.scrollTo(0, y);
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise(resolve => setTimeout(resolve, 40));
    window.scrollTo(0, 0);
    const deadline = performance.now() + 8000;
    let fontsReady = false;
    document.fonts.ready.then(() => { fontsReady = true; });
    const state = () => ({fontsReady, fontsStatus: document.fonts.status, imagesIncomplete: [...document.images].filter(image => !image.complete).length, imageCount: document.images.length});
    while (performance.now() < deadline) {
      const current = state();
      if (current.fontsReady && current.imagesIncomplete === 0) return {...current, timedOut:false};
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return {...state(), timedOut:true};
  });
  const settleMessage = `${settle.timedOut ? 'settle timeout' : 'settle complete'}: fonts.ready=${settle.fontsReady}, fonts.status=${settle.fontsStatus}, incomplete images=${settle.imagesIncomplete}/${settle.imageCount}, pending requests=${pending.size}`;
  console.log(`${side} ${settleMessage}`);
  event(side,'settle',settleMessage);
  await page.evaluate(() => {
    // Same semantic masks on both applications; keep the geometry intact.
    const volatile = /^(?:\d{1,2}:\d{2}(?::\d{2})?|(?:prije|za)\s+\d+\s+(?:sekund[aei]?|minut[aei]?|sat[ai]?|dan[ai]?)|\d+\s+(?:seconds?|minutes?|hours?|days?)\s+ago|live|u[žz]ivo)$/i;
    for (const el of document.querySelectorAll('body *')) {
      if (!el.children.length && volatile.test(el.textContent.trim())) el.setAttribute('data-visual-dynamic', '');
    }
  });
  // Refuse to record a page that is still changing. This is separate from the
  // repeat comparison between two independently-created browser contexts.
  checkpoint(side,'height-evaluate');
  const height = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  const screenshotOptions = height > 20000 ? { clip: { x: 0, y: 0, width, height: 20000 }, animations: 'disabled' } : { fullPage: true, animations: 'disabled' };
  checkpoint(side,'stability-screenshots');
  let previous = await page.screenshot(screenshotOptions);
  let settled = false;
  for (let attempt = 0; attempt < 8; attempt++) {
    await page.waitForTimeout(250);
    const current = await page.screenshot(screenshotOptions);
    if (previous.equals(current) && pending.size === 0) { settled = true; break; }
    previous = current;
  }
  if (!settled && settle.timedOut) event(side,'stability','screenshots or network still changing after settle timeout; recording requested snapshot');
  if (!settled && !settle.timedOut) throw new Error(`Page did not settle: ${origin}${item.route} width=${width}; pending=${[...pending].map(request => new URL(request.url()).pathname).join(',')}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  if (item.interaction === 'scroll') {
    await page.evaluate(() => window.scrollTo(0, 200));
    await page.waitForTimeout(100);
  }
  if (item.interaction === 'menu') {
    await page.getByRole('button', {name: 'Otvori meni'}).click();
    await page.locator('dialog[open]').waitFor({state:'visible'});
    await page.waitForTimeout(100);
  }
  // Selectors are deliberately identical across applications and pairing is by
  // DOM order, not inferred visual equivalence. Hidden elements are excluded.
  const selectors = {
    header: 'body > div header, header', navigation: 'header nav', hero: 'main section, main header',
    cards: 'main article.group', h1: 'main h1', h2: 'main h2',
    footer: 'footer', buttons: 'header button, main button, footer button',
  };
  checkpoint(side,'landmarks-evaluate');
  const dom = await page.evaluate(({selectorMap, isLayout}) => {
    const result = {};
    for (const [category, selector] of Object.entries(selectorMap)) {
      const candidates = [...document.querySelectorAll(selector)].filter(el => !(isLayout && category === 'buttons' && el.closest('main')));
      const selected = ['header', 'navigation', 'hero', 'footer'].includes(category) ? candidates.slice(0, 1) : candidates;
      result[category] = selected.flatMap((el) => {
        const rect = el.getBoundingClientRect(), style = getComputedStyle(el);
        if (!rect.width || !rect.height || style.visibility === 'hidden' || style.display === 'none') return [];
        const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 160);
        const key = category === 'cards' ? (el.querySelector('a[href]')?.getAttribute('href') ?? text) : category === 'buttons' ? (el.getAttribute('aria-label') ?? text) : text;
        return [{ key, text,
          box: { x: rect.x + scrollX, y: rect.y + scrollY, width: rect.width, height: rect.height },
          position: style.position, fontFamily: style.fontFamily, fontSize: style.fontSize,
          fontWeight: style.fontWeight, color: style.color, backgroundColor: style.backgroundColor,
          padding: style.padding, margin: style.margin, borderRadius: style.borderRadius }];
      });
    }
    return { documentHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight), fonts: [...document.fonts].map(font => ({family:font.family, status:font.status, weight:font.weight})), landmarks: result };
  }, {selectorMap:selectors, isLayout:Boolean(item.layout)});
  checkpoint(side,'final-screenshot');
  let result;
  if (item.layout) {
    const h = PNG.sync.read(await page.locator('header').first().screenshot({animations:'disabled'}));
    const f = PNG.sync.read(await page.locator('footer').first().screenshot({animations:'disabled'}));
    const combined = new PNG({width:Math.max(h.width,f.width), height:h.height+f.height});
    PNG.bitblt(h,combined,0,0,h.width,h.height,0,0); PNG.bitblt(f,combined,0,0,f.width,f.height,0,h.height);
    result=PNG.sync.write(combined);
  } else result=await page.screenshot(item.interaction === 'menu' ? {animations:'disabled'} : screenshotOptions);
  return { image: result, dom, settle, clipped: height > 20000 };
  } finally { await context.close().catch(error => { progress.events.push(`context close: ${String(error.message).slice(0,200)}`); fs.writeFileSync(path.join(out,'capture-progress.json'),JSON.stringify(progress,null,2)); }); }
}
function compare(a,b) {
  const metrics = imageMetrics(PNG.sync.read(a), PNG.sync.read(b), pixelmatch, PNG);
  return {...metrics, diff:PNG.sync.write(metrics.diff)};
}
await browser.close();
const rows=[];
const widths = (process.env.VISUAL_WIDTHS ?? '375,768,1280').split(',').map(Number);
if (widths.some(width => ![375,768,1280].includes(width))) throw Error('Invalid visual width');
for (const item of selectedRoutes) for (const width of widths) {
 if (item.interaction === 'menu' && width >= 1024) continue;
 let browserInstance;
 try {
  browserInstance = await launch(); browser = browserInstance;
  const id=`${item.id}-${width}`;
  const a=await capture('http://127.0.0.1:4177',item,width), repeat=await capture('http://127.0.0.1:4177',item,width), next=await capture('http://127.0.0.1:4175',item,width);
  checkpoint('comparator','pixelmatch');
  const stability=compare(a.image,repeat.image), delta=compare(a.image,next.image);
  const landmarks = pairLandmarks(a.dom.landmarks, next.dom.landmarks);
  const scope = item.layout ? ['header','navigation','footer','buttons'] : Object.keys(landmarks);
  const missing = scope.flatMap(key => landmarks[key]).filter(p => p.status === 'nedostaje Next' || p.status === 'nedostaje Vite').length;
  for(const [name,bytes] of [['vite',a.image],['vite-repeat',repeat.image],['next',next.image],['diff',delta.diff],['vite-diff',stability.diff]]) fs.writeFileSync(path.join(out,`${id}-${name}.png`),bytes);
  const row={page:item.id,route:item.route,width, viteVsVite:stability.exactPercent, viteVsNext:delta.exactPercent, pixelmatchPercent:delta.pixelmatchPercent, repeatDifference:{bounds:stability.exactBounds,strips:stability.strips}, height:{vite:a.dom.documentHeight,next:next.dom.documentHeight}, fonts:{vite:a.dom.fonts,next:next.dom.fonts}, dimensions:[delta.width,delta.height], clipped:a.clipped || next.clipped, strips:delta.strips, landmarks, missingLandmarks:missing, settle:{vite:a.settle,viteRepeat:repeat.settle,next:next.settle}, events:[...progress.events]}; rows.push(row); console.log(`VISUAL_RESULT ${JSON.stringify({page:row.page,width:row.width,exact:row.viteVsNext,pixelmatch:row.pixelmatchPercent,height:row.height,missing:row.missingLandmarks})}`);
 } catch (error) {
  const reason = String(error?.message ?? error).replace(/https?:\/\/[^\s]+/g, '[url]').slice(0, 500);
  console.error(`capture failed: ${item.id} ${width} ${reason}`);
  rows.push({page:item.id, route:item.route, width, error:reason, side:progress.side, stage:progress.stage, events:progress.events});
 } finally {
  if (browserInstance) await browserInstance.close().catch(() => {});
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(rows,null,2));
 }
}
const table=['| Stranica | Viewport | Vite → Next | Vite → Vite |','|---|---:|---:|---:|',...rows.map(r=>r.error ? `| ${r.page} | ${r.width} | FAILED: ${r.error.replaceAll('|','/').replaceAll('\n',' ')} | — |` : `| ${r.page} | ${r.width} | ${r.viteVsNext.toFixed(4)}%${r.clipped ? ' (clipped)' : ''} | ${r.viteVsVite.toFixed(4)}% |`)];
fs.writeFileSync(path.join(out,'results.md'),table.join('\n')+'\n');
console.log(table.join('\n'));
console.log(`::notice title=Visual results summary::${JSON.stringify(rows.map(({page,width,viteVsVite,viteVsNext,pixelmatchPercent,height,missingLandmarks,repeatDifference,error,clipped}) => ({page,width,viteVsVite,viteVsNext,pixelmatchPercent,height,missingLandmarks,error,clipped,repeatDifference: viteVsVite > 0.05 ? repeatDifference : undefined})))}`);
if (rows.some(r=>r.viteVsVite > 0.05)) console.warn('Vite repeat noise exceeds 0.05%: investigate and disclose it; do not discard the measurement.');

if (rows.some(row => row.error)) process.exitCode = 1;
