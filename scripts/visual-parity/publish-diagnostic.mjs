import fs from 'node:fs';
const [page,width] = process.argv.slice(2);
const file = `visual-artifacts/diagnostic-${page}-${width}.json`;
const row = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : {page,width:Number(width),crash:null,error:'No diagnostic result'};
row.processExit = Number(process.env.DIAG_STATUS);
if (row.processExit === 124 || row.processExit === 137) row.timeout = true;
console.log(`::notice title=Browser diagnostic result ${page} ${width}::${JSON.stringify(row)}`);
