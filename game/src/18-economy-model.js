/* ================= Money: every SOLC moves from one purse to another, none is made up =================
   The reserve supports people while a city is small and its purse is thin. People spend it on rent, food,
   shopping, fun and network fees. What your own buildings can offer stays in town and lands in their tills.
   The rest is spent elsewhere and goes back to the reserve. Wages come out of the tills and return to the people. */
const EC = {
  basic: 0.03,
  aidPop: 60,
  aidHold: 2500,
  wage: 0.011,
  keep: 0.006,
  spend: 1 / 45,
  out: 0.0004,
  w: { rent: 0.46, food: 0.2, shop: 0.2, fun: 0.09, fee: 0.05 },
  build: 0.6,
  yield: 0.005,
  stake: 7e-6,
};
const SELLS = { shop: 16, cafe: 10 },
  FUNS = { arena: 44, gallery: 16, cafe: 6, school: 10, clinic: 12, docs: 8, launch: 20, museum: 14, surf: 10, hall: 4 };
/* small cities get support for everybody, large ones for about the first sixty. The more you hold, the less you need it */
const aided = pop => EC.aidPop * (1 - Math.exp(-pop / EC.aidPop)),
  aid = hold => 1 / (1 + Math.max(0, hold) / EC.aidHold);
/* all flows of a city in SOLC a second. Nothing but arithmetic, so it can be tested on its own */
function circuit(o) {
  const S = o.hh * EC.spend * o.net,
    p = Math.max(1, o.pop),
    keep = Math.max(0.6, Math.min(1, 0.55 + (0.6 * o.mood) / 100)),
    L = { rent: 1, food: Math.min(1, o.food / p), shop: Math.min(1, o.shop / p), fun: Math.min(1, o.fun / p), fee: o.live ? 1 : 0 },
    r = { spend: S, basic: aided(o.pop) * aid(o.hold) * EC.basic * o.perk * o.fl, miss: {} };
  let loc = 0;
  for (const k in EC.w) {
    const full = S * EC.w[k];
    r[k] = full * L[k] * (k === 'fee' || k === 'rent' ? 1 : keep);
    r.miss[k] = full - r[k];
    loc += r[k];
  }
  r.leak = S - loc;
  r.local = S > 1e-9 ? loc / S : 1;
  return r;
}
/* what the reserve can give per second: a fixed part of what it holds, so it can never run dry */
const throttle = (reserve, wanted) => Math.min(1, (reserve * EC.out) / Math.max(1e-9, wanted));
const stakeYield = (reserve, staked, mix = 1) => Math.min(EC.yield * mix, (reserve * EC.stake * mix) / Math.max(1, staked));
/* what a city can earn at most while nobody plays: enough to help a small one, and next to nothing for a rich one */
const awayMost = (hold, fl) => 150 * aid(hold) * fl;
