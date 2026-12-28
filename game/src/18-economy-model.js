/* ================= Money: every SOLC moves from one purse to another, none is made up =================
   The reserve supports people while a city is small and its purse is thin. People spend it on rent, food,
   shopping, fun and network fees. What your own buildings can offer stays in town and lands in their tills.
   The rest is spent elsewhere and goes back to the reserve. Wages come out of the tills and return to the
   people. So do the repairs of a small purse: its builders live in town. A full purse hires more and more of them from
   outside, up to a half, and that money goes back to the reserve.
   There are 10,000,000 SOLC, for ten cities or for fifty thousand. So the emptier the reserve, the more it looks after
   thin purses first (kindness). A city that nobody has played for two weeks lends its SOLC to the reserve until its owner
   is back. tools/economy-sim.mjs shows how that goes with many cities. */
const EC = {
  basic: 0.03,
  aidPop: 60,
  more: 25, // and what a large city gets on top, slowly, so that growing is worth it
  morePop: 400,
  aidHold: 2500,
  start: 400, // a young city needs about this much to begin, however little the reserve holds
  wage: 0.011,
  keep: 0.006,
  keepUp: 0.6, // a level more is not a whole building more
  local: 7000, // who holds this much gives a quarter of the repairs to builders from outside, and nobody more than a half
  spend: 1 / 45,
  out: 0.001,
  w: { rent: 0.46, food: 0.2, shop: 0.2, fun: 0.09, fee: 0.05 },
  rent: 0.38, // the share of the rent in a large city, where people go out more
  build: 0.6,
  yield: 0.005,
  stake: 7e-6,
};
const SELLS = { shop: 16, cafe: 10 },
  FUNS = { arena: 44, gallery: 16, cafe: 6, school: 10, clinic: 12, docs: 8, launch: 20, museum: 14, surf: 10, hall: 4 };
/* small cities get support for everybody, large ones for about the first sixty and a little for the others.
   The more you hold, the less you need it. The server knows the same numbers (income in server/ledger.js) */
const aided = pop => EC.aidPop * (1 - Math.exp(-pop / EC.aidPop)) + EC.more * (1 - Math.exp(-pop / EC.morePop)),
  /* 1 while the reserve is full, and quickly less when it is not. full is the part of all SOLC that is in it */
  kindness = full => Math.max(0.01, Math.min(1, Math.max(0, full)) ** 3),
  aid = (hold, g = 1, pop = 1e4) => 1 / (1 + Math.max(0, hold) / (EC.aidHold * g + EC.start * Math.exp(-pop / 40)));
/* repairs of one building a second */
const keepOf = l => EC.keep * (1 + EC.keepUp * (l - 1)),
  /* the part of it that stays in town */
  localPart = (hold, g = 1) => 0.5 + 0.5 / (1 + Math.max(0, hold) / (EC.local * g));
/* what people spend their money on: the larger the city, the more of it goes to shops, farms and places to go */
function shares(pop) {
  const rent = EC.rent + (EC.w.rent - EC.rent) * Math.exp(-pop / 80),
    f = (1 - rent) / (1 - EC.w.rent),
    o = {};
  for (const k in EC.w) o[k] = k === 'rent' ? rent : EC.w[k] * f;
  return o;
}
/* all flows of a city in SOLC a second. Nothing but arithmetic, so it can be tested on its own */
function circuit(o) {
  const S = o.hh * EC.spend * o.net,
    p = Math.max(1, o.pop),
    keep = Math.max(0.6, Math.min(1, 0.55 + (0.6 * o.mood) / 100)),
    L = { rent: 1, food: Math.min(1, o.food / p), shop: Math.min(1, o.shop / p), fun: Math.min(1, o.fun / p), fee: o.live ? 1 : 0 },
    r = { spend: S, basic: aided(o.pop) * aid(o.hold, o.g, o.pop) * EC.basic * o.perk * o.fl, miss: {} };
  const W = shares(o.pop);
  let loc = 0;
  for (const k in W) {
    const full = S * W[k];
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
const awayMost = (hold, fl, g, pop) => 150 * aid(hold, g, pop) * fl;
/* rewards: a full purse gets a quarter of them at least, as long as the reserve is full */
const rewardPart = (hold, g = 1, pop = 1e4) => 0.25 * g + 0.75 * aid(hold, g, pop);
