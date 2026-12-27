import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
const visited = new Set(), assets = new Set();
function visit(key) {
  if (visited.has(key)) return;
  visited.add(key);
  const entry = manifest[key];
  if (!entry) throw new Error('Missing static manifest import: ' + key);
  if (entry.file.endsWith('.js')) assets.add(entry.file);
  for (const imported of entry.imports || []) visit(imported);
}
const entries = Object.keys(manifest).filter(key => manifest[key].isEntry);
if (!entries.length) throw new Error('No application entry found');
entries.forEach(visit);
const bytes = [...assets].reduce((sum, asset) => sum + gzipSync(readFileSync('dist/'+asset)).length, 0);
const limit = 400 * 1024;
console.log(JSON.stringify({ staticInitialJsGzipBytes: bytes, limit, files: [...assets] }, null, 2));
if (bytes > limit) throw new Error('Initial static JavaScript exceeds the 400 KiB gzip budget');
