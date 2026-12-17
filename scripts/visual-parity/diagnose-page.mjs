// One isolated browser per invocation. Run only against the synthetic E2E stack.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [id, widthArg] = process.argv.slice(2), width = Number(widthArg);
const out = process.env.VISUAL_OUT ?? 'visual-artifacts';
fs.mkdirSync(out, {recursive:true});
const row = {page:id,width,crash:false,pageerrors:[],consoleErrors:[],failedRequests:[],lastRequest:null,before:null,after:null,status:null,error:null};
const save = () => fs.writeFileSync(`${out}/diagnostic-${id}-${width}.json`, JSON.stringify(row,null,2));
// Never log URLs with credentials/query or request/response bodies.
const requestPath = request => { try { return new URL(request.url()).pathname.slice(0,200); } catch { return '[invalid URL]'; } };
const safeMessage = value => String(value).replace(/https?:\/\/\S+/g,'[url]').replace(/(token|password|secret|cookie|authorization)(["'\s:=]+)[^\s,"'}]+/gi,'$1$2[redacted]').slice(0,300);
let browser, context;
try {
 const routes = {layout:'/', home:'/', league:'/liga', team:'/tim', membership:'/clanstvo', sponsors:'/sponzori', trophies:'/trofeji'};
 if (id === 'player') {
   const res = await fetch('http://127.0.0.1:3000/api/v1/players'); if (!res.ok) throw Error(`players fixture HTTP ${res.status}`);
   const v = await res.json(), players=Array.isArray(v)?v:v.data;
   const player=players.find(p=>p.id==='e2e-visual-player-1') ?? players.find(p=>p.id); if(!player) throw Error('player fixture unavailable');
   routes.player='/igrac/'+encodeURIComponent(player.id);
 }
 if (id === 'club') { const res=await fetch('http://127.0.0.1:3000/api/v1/clubs/own'); if(!res.ok) throw Error(`club fixture HTTP ${res.status}`); const club=await res.json(); if(!club?.slug) throw Error('club slug unavailable'); routes.club='/klub/'+encodeURIComponent(club.slug); }
 if (!routes[id] || ![375,768,1280].includes(width)) throw Error('Unknown page or viewport');
 browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage','--disable-gpu']});
 context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce',colorScheme:'dark',locale:'bs-BA',timezoneId:'UTC'});
 const page=await context.newPage();
 page.on('crash',()=>{row.crash=true;save();});
 page.on('pageerror',e=>{row.pageerrors.push(safeMessage(e.message));save();});
 page.on('console',msg=>{if(msg.type()==='error'){row.consoleErrors.push(safeMessage(msg.text()));save();}});
 page.on('request',req=>{row.lastRequest=requestPath(req);save();});
 page.on('requestfailed',req=>{row.failedRequests.push({path:requestPath(req),error:safeMessage(req.failure()?.errorText ?? 'unknown')});save();});
 const snapshot = () => page.evaluate(() => ({dom:document.querySelectorAll('*').length,heap:performance.memory ? {used:performance.memory.usedJSHeapSize,total:performance.memory.totalJSHeapSize,limit:performance.memory.jsHeapSizeLimit} : null}));
 row.before=await snapshot(); save();
 const response=await page.goto('http://127.0.0.1:4175'+routes[id],{waitUntil:'domcontentloaded',timeout:30000}); row.status=response?.status() ?? null; save();
 await page.waitForLoadState('networkidle',{timeout:15000});
 row.after=await snapshot(); save();
 const height=await page.evaluate(()=>Math.max(document.documentElement.scrollHeight,document.body.scrollHeight));
 await page.screenshot(height>20000?{clip:{x:0,y:0,width,height:20000},animations:'disabled',path:`${out}/diagnostic-${id}-${width}.png`}:{fullPage:true,animations:'disabled',path:`${out}/diagnostic-${id}-${width}.png`});
 row.height=height;row.capture='ok';
} catch(e) {row.error=safeMessage(e.message);}
finally {
 save(); console.log(`::notice title=Browser diagnostic ${id} ${width}::${JSON.stringify(row)}`);
 if(context) await context.close().catch(()=>{});
 if(browser) await browser.close().catch(()=>{});
}
if(row.error || row.crash || (row.status ?? 500)>=400) process.exitCode=1;
