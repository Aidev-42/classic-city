// Reads game/projects.json, the list behind the Projects District, and stops the build when something in it is wrong.
// So a typo shows up here, with the name of the project, and never in the game.
import fs from 'node:fs';
import path from 'node:path';
const KEYS = ['name', 'short', 'about', 'color', 'logo', 'website', 'x', 'github'],
  LONG = { name: 28, short: 60, about: 320 },
  HOSTS = { x: ['x.com', 'twitter.com'], github: ['github.com'] },
  KINDS = { '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
export const MOST = 12; // as many buildings as the district has room for

export function checkProjects(list, logos) {
  if (!Array.isArray(list)) throw new Error('projects.json has to be a list: [ { ... }, { ... } ]');
  if (list.length > MOST) throw new Error(`projects.json has ${list.length} projects, and the district has room for ${MOST}.`);
  const seen = new Set();
  return list.map((p, i) => {
    const bad = s => {
      throw new Error(`projects.json, project ${i + 1}${typeof p?.name === 'string' ? ` (${p.name})` : ''}: ${s}`);
    };
    if (!p || typeof p !== 'object' || Array.isArray(p)) bad('has to be { ... }');
    for (const k in p) if (!KEYS.includes(k)) bad(`"${k}" is not known. Use ${KEYS.join(', ')}.`);
    const o = {};
    for (const k in LONG) {
      if (typeof p[k] !== 'string' || !p[k].trim()) bad(`"${k}" is missing.`);
      o[k] = p[k].trim();
      if (o[k].length > LONG[k]) bad(`"${k}" has ${o[k].length} letters. ${LONG[k]} is the most.`);
    }
    if (seen.has(o.name.toLowerCase())) bad('this name is already in the list.');
    seen.add(o.name.toLowerCase());
    o.color = p.color ?? '#3f7f63';
    if (!/^#[0-9a-f]{6}$/i.test(o.color)) bad('"color" has to look like #2f8f6b.');
    for (const k of ['website', 'x', 'github']) {
      if (p[k] === undefined || p[k] === '') continue;
      let u;
      try {
        u = new URL(p[k]);
      } catch {
        bad(`"${k}" is not an address. It has to start with https://`);
      }
      if (u.protocol !== 'https:' || u.username || u.password) bad(`"${k}" has to start with https://`);
      if (HOSTS[k] && !HOSTS[k].includes(u.hostname.replace(/^www\./, ''))) bad(`"${k}" has to be on ${HOSTS[k][0]}.`);
      o[k] = u.href.replace(/\/$/, '');
    }
    if (!o.website && !o.x && !o.github) bad('needs at least one of website, x and github.');
    if (p.logo) {
      const f = path.join(logos, path.basename(p.logo)),
        kind = KINDS[path.extname(f).toLowerCase()];
      if (!kind || p.logo !== path.basename(p.logo)) bad('"logo" has to be the name of a .png, .webp or .jpg file in game/logos.');
      if (!fs.existsSync(f)) bad(`game/logos/${p.logo} does not exist.`);
      if (fs.statSync(f).size > 60_000) bad(`game/logos/${p.logo} is too large. 60 KB is the most, 256 by 256 is enough.`);
      o.logo = `data:${kind};base64,${fs.readFileSync(f).toString('base64')}`;
    }
    return o;
  });
}
export const readProjects = dir =>
  checkProjects(JSON.parse(fs.readFileSync(path.join(dir, 'projects.json'), 'utf8')), path.join(dir, 'logos'));
