// Writes server/costs.js from the game's own price list, so that the server knows what everything costs.
//   node tools/costs.mjs          after a change in game/src/10-building-types.js. A test notices when it is forgotten.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root = path.join(import.meta.dirname, '..');
export function costs() {
  const src = fs.readFileSync(path.join(root, 'game/src/10-building-types.js'), 'utf8'),
    from = src.indexOf('const TYPE = {'),
    to = src.indexOf('\nconst CRAFT = {'),
    T = vm.runInNewContext(`${src.slice(from, to)}\nTYPE`),
    out = {};
  for (const [k, q] of Object.entries(T))
    out[k] = { c: q.c, max: q.max, ...(q.out ? { out: q.out } : {}), ...(q.pop ? { pop: q.pop } : {}) };
  return `// Made by tools/costs.mjs from game/src/10-building-types.js. Do not change it by hand.\n// prettier-ignore\nexport const COST = {\n${Object.entries(
    out,
  )
    .map(([k, v]) => `  ${k}: ${JSON.stringify(v).replaceAll('"', '').replaceAll(':', ': ').replaceAll(',', ', ')},`)
    .join('\n')}\n};\n`;
}
if (process.argv[1] === import.meta.filename) fs.writeFileSync(path.join(root, 'server/costs.js'), costs());
