// GitHub artifact blob storage may be unavailable in restricted environments.
// Publish the same machine-readable JSON compressed in bounded check annotations.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
const file = 'visual-artifacts/results.json';
if (!fs.existsSync(file)) { console.log('No visual report to publish.'); process.exit(0); }
const encoded = gzipSync(fs.readFileSync(file)).toString('base64');
const chunks = encoded.match(/.{1,45000}/g) ?? [];
if (chunks.length > 10) throw new Error(`Report needs ${chunks.length} annotations; exceeds GitHub per-step limit.`);
for (let i = 0; i < chunks.length; i++) console.log(`::notice title=Visual JSON gzip ${i + 1}/${chunks.length}::${chunks[i]}`);
