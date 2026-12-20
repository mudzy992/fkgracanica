import fs from 'node:fs';
import path from 'node:path';
const [page,width] = process.argv.slice(2), dir=process.env.VISUAL_OUT;
const read = file => { try { return JSON.parse(fs.readFileSync(path.join(dir,file),'utf8')); } catch { return null; } };
const data=read('results.json')?.[0], progress=read('capture-progress.json');
const status=Number(process.env.VISUAL_STATUS);
const summary = data ? {page,width:Number(width),status,side:data.side,stage:data.stage,error:data.error,pixelmatchPercent:data.pixelmatchPercent,viteVsVite:data.viteVsVite,height:data.height,missingLandmarks:data.missingLandmarks,settle:data.settle,events:data.events,strips:data.strips} : {page,width:Number(width),status,error:status===124?'process timeout':'no result',side:progress?.side ?? 'setup',stage:progress?.stage ?? 'setup',events:progress?.events ?? []};
console.log(`::notice title=Single visual ${page} ${width}::${JSON.stringify(summary).replaceAll('%','%25').replaceAll('\n','%0A').replaceAll('\r','%0D')}`);

// Preserve every 100px band in compact annotations even when GitHub truncates
// the full human-readable summary. Pixelmatch data itself is unchanged.
if (data?.strips) {
  const compact = data.strips.map(({pixelmatchPercent}) => Number(pixelmatchPercent.toFixed(3)));
  console.log(`::notice title=100px strips ${page} ${width}::${JSON.stringify({page,width:Number(width),step:100,pixelmatchPercent:compact})}`);
}
