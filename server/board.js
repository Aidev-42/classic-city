// The leaderboard: which city has the most building levels. The server works it out from what it accepted itself:
// every building was paid for (ledger.js), and only so many fit into a minute (rules.js). Wallets and the real SOLC
// token play no part.
/* roads and decoration do not count. The game says the same with the group deco, and a test compares both */
export const DECO = new Set(['road', 'trees', 'garden', 'lamp', 'gate', 'flag']);
/* a new building is one level, and every upgrade is one more */
export const cityLevels = b => (b || []).reduce((a, [id, , , l]) => a + (DECO.has(id) ? 0 : l), 0);
/* since when a city has had this number. Who has it longer is ahead */
export const since = (old, b, now) => (!old ? now : cityLevels(b) === cityLevels(old.b) ? old.up || old.born || now : now);
export function boardOf(players, hidden = []) {
  const gone = new Set(hidden);
  return Object.entries(players)
    .filter(([id]) => !gone.has(id))
    .map(([, p]) => ({
      name: p.n,
      block: p.k,
      levels: cityLevels(p.b),
      buildings: (p.b || []).filter(q => !DECO.has(q[0])).length,
      since: p.up || p.born || 0,
    }))
    .filter(q => q.levels > 0)
    .sort((a, b) => b.levels - a.levels || a.since - b.since || a.block - b.block)
    .map((q, i) => ({ place: i + 1, ...q }));
}
