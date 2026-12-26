// The fingerprint of the whole world. Same rules as the "Proof of History" tab in the game.
import { createHash } from 'node:crypto';
const sha = s => createHash('sha256').update(s).digest('hex');
export const heads = players =>
  Object.values(players)
    .filter(p => p.head)
    .map(p => `${p.k}:${p.len}:${p.head}`)
    .sort();
export function merkleRoot(list) {
  let l = list.map(sha);
  if (!l.length) return '';
  while (l.length > 1) {
    const o = [];
    for (let i = 0; i < l.length; i += 2) o.push(sha(l[i] + (l[i + 1] || l[i])));
    l = o;
  }
  return l[0];
}
export const memoOf = list => (list.length ? `classiccity:v1:${list.length}:${merkleRoot(list)}` : '');
/* The notary: documents stand in the same list as the cities, as "note:<sha-256>". The path is all you need to get from one line to the root. */
export const noteLine = h => `note:${h}`;
export function merklePath(list, i) {
  let l = list.map(sha);
  const path = [];
  while (l.length > 1) {
    const j = i ^ 1;
    path.push([i & 1 ? 'left' : 'right', l[j] || l[i]]);
    const o = [];
    for (let k = 0; k < l.length; k += 2) o.push(sha(l[k] + (l[k + 1] || l[k])));
    l = o;
    i >>= 1;
  }
  return path;
}
export const climb = (line, path) => path.reduce((h, [side, x]) => sha(side === 'left' ? x + h : h + x), sha(line));
export const worldMemo = players => memoOf(heads(players));
