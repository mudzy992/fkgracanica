// GitHub artifact blob storage may be unavailable in restricted environments.
// Publish the same machine-readable JSON compressed in bounded check annotations.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
const file = 'visual-artifacts/results.json';
if (!fs.existsSync(file)) { console.log('No visual report to publish.'); process.exit(0); }
const encoded = gzipSync(fs.readFileSync(file)).toString('base64');
const chunks = encoded.match(/.{1,3500}/g) ?? [];
const group = Number(process.argv[2] ?? 0);
if (chunks.length > 100) throw new Error(`Report needs ${chunks.length} chunks; exceeds configured capacity.`);
for (let i = group * 10; i < Math.min(chunks.length, (group + 1) * 10); i++) console.log(`::notice title=Visual JSON gzip ${i + 1}/${chunks.length}::${chunks[i]}`);
