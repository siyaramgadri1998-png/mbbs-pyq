// Writes every drawing as {name: svg} JSON:  node app/pictures/drawings.mjs OUT.json
import { readdirSync, writeFileSync } from 'node:fs';
const all = {}, dir = new URL('draw/', import.meta.url);
for (const f of readdirSync(dir)) for (const [k, v] of Object.entries((await import(new URL(f, dir))).default)) {
  if (all[k]) throw Error('two drawings called ' + k);
  all[k] = v;
}
writeFileSync(process.argv[2], JSON.stringify(all));
