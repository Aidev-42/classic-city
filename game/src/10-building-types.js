/* ================= What you can build ================= */
const CAT = { home: 'Homes', make: 'Production', life: 'Life', net: 'Network', deco: 'Roads and decor' };
const TYPE = {
  house: { n: 'House', g: 'home', c: { wood: 10, stone: 4 }, pop: 4, t: 14, u: 0, d: 'A home for 4 people.' },
  rows: { n: 'Row houses', g: 'home', c: { wood: 22, stone: 16, solc: 20 }, pop: 9, pw: 1, t: 30, u: 14, d: '9 people on the same plot.' },
  tower: {
    n: 'Tower',
    g: 'home',
    c: { stone: 45, crystal: 8, chips: 6, solc: 120 },
    pop: 20,
    pw: 2,
    t: 60,
    u: 22,
    d: '20 people. Needs power and services.',
  },
  workshop: { n: 'Workshop', g: 'make', c: { wood: 10, stone: 8 }, t: 20, u: 6, one: 1, d: 'Craft tools and vehicles.' },
  turbine: {
    n: 'Wind turbine',
    g: 'make',
    c: { wood: 10, stone: 16, solc: 12 },
    gen: 4,
    t: 24,
    u: 13,
    d: '4 power. It turns to the wind by itself.',
  },
  green: {
    n: 'Greenhouse',
    g: 'make',
    c: { stone: 16, wood: 14, solc: 30 },
    w: 2,
    pw: 1,
    food: 40,
    t: 28,
    u: 15,
    d: 'Feeds 40 people on one plot, even in the snow.',
  },
  farm: { n: 'Farm', g: 'make', c: { wood: 14 }, w: 2, food: 26, t: 20, u: 5, d: 'Feeds 26 people.' },
  sawmill: {
    n: 'Sawmill',
    g: 'make',
    c: { wood: 16, stone: 10, solc: 15 },
    w: 3,
    pw: 1,
    out: { wood: 12 },
    bad: 1,
    t: 28,
    u: 13,
    d: '12 wood a minute.',
  },
  cutter: {
    n: 'Stone cutter',
    g: 'make',
    c: { wood: 18, stone: 12, solc: 15 },
    w: 3,
    pw: 1,
    out: { stone: 10 },
    bad: 1,
    t: 28,
    u: 13,
    d: '10 stone a minute.',
  },
  drill: {
    n: 'Crystal drill',
    g: 'make',
    c: { wood: 20, stone: 25, crystal: 6, solc: 60 },
    w: 4,
    pw: 2,
    out: { crystal: 5 },
    bad: 1,
    t: 40,
    u: 23,
    d: '5 crystal a minute.',
  },
  fab: {
    n: 'Chip factory',
    g: 'make',
    c: { stone: 30, crystal: 12, solc: 80 },
    w: 5,
    pw: 3,
    out: { chips: 5 },
    use: { crystal: 1 },
    bad: 1,
    t: 45,
    u: 23,
    d: '5 chips a minute, from 1 crystal.',
  },
  solar: { n: 'Solar field', g: 'make', c: { stone: 14, wood: 6 }, gen: 5, t: 22, u: 12, d: '5 power. Clean.' },
  engine: {
    n: 'Power plant',
    g: 'make',
    c: { wood: 20, stone: 35, solc: 50 },
    w: 3,
    gen: 16,
    bad: 1,
    t: 40,
    u: 20,
    d: '16 power. Nobody wants it next door.',
  },
  store: {
    n: 'Warehouse',
    g: 'make',
    c: { wood: 30, stone: 20, solc: 30 },
    w: 1,
    t: 30,
    u: 15,
    d: 'Buildings keep twice as much SOLC and goods.',
  },
  shop: { n: 'Shop', g: 'life', c: { wood: 18, stone: 12, solc: 30 }, w: 2, pw: 1, mood: 8, t: 25, u: 14, d: 'Happier people pay more.' },
  cafe: {
    n: 'Cafe',
    g: 'life',
    c: { wood: 16, stone: 8, solc: 25 },
    w: 2,
    mood: 7,
    food: 8,
    t: 22,
    u: 14,
    d: 'Good coffee, and food for 8.',
  },
  school: {
    n: 'School',
    g: 'life',
    c: { wood: 25, stone: 25, solc: 60 },
    w: 3,
    pw: 1,
    mood: 10,
    t: 35,
    u: 25,
    d: 'All workshops and factories work 10% faster.',
  },
  clinic: {
    n: 'Clinic',
    g: 'life',
    c: { stone: 30, chips: 4, solc: 70 },
    w: 3,
    pw: 1,
    mood: 10,
    t: 35,
    u: 25,
    d: 'People feel safe here.',
  },
  arena: {
    n: 'Arena',
    g: 'life',
    c: { wood: 40, stone: 50, solc: 150 },
    w: 5,
    pw: 3,
    mood: 14,
    t: 60,
    u: 30,
    one: 1,
    d: 'Game night for the whole block.',
  },
  gallery: {
    n: 'Gallery',
    g: 'life',
    c: { wood: 20, chips: 8, solc: 60 },
    w: 2,
    pw: 1,
    mood: 10,
    t: 35,
    u: 25,
    one: 1,
    d: 'Paint its wall yourself.',
  },
  hall: {
    n: 'Town hall',
    g: 'life',
    c: { wood: 24, stone: 30, solc: 45 },
    w: 2,
    mood: 9,
    t: 40,
    u: 9,
    one: 1,
    d: 'The heart of the city. People like to be asked.',
  },
  museum: {
    n: 'Museum',
    g: 'life',
    c: { wood: 20, stone: 34, solc: 55 },
    w: 2,
    pw: 1,
    mood: 10,
    t: 38,
    u: 15,
    one: 1,
    d: 'Shows the relics and pages you found.',
  },
  surf: {
    n: 'Surf club',
    g: 'life',
    c: { wood: 28, stone: 8, solc: 30 },
    w: 2,
    mood: 8,
    food: 4,
    t: 26,
    u: 14,
    d: 'Solana has its name from a town with good waves.',
  },
  play: { n: 'Playground', g: 'life', c: { wood: 10, stone: 3 }, mood: 3, good: 1, t: 12, u: 8, max: 1, d: 'Families move in next to it.' },
  park: { n: 'Park', g: 'life', c: { wood: 6 }, mood: 2, good: 1, t: 10, u: 8, d: 'Homes that touch it fill up faster.' },
  fountain: {
    n: 'Fountain',
    g: 'life',
    c: { stone: 16, solc: 15 },
    mood: 3,
    good: 1,
    t: 14,
    u: 14,
    d: 'Water, light and a place to meet.',
  },
  statue: {
    n: 'Snail statue',
    g: 'life',
    c: { stone: 30, crystal: 4, solc: 40 },
    mood: 4,
    good: 1,
    t: 20,
    u: 19,
    d: 'Slow, steady, still here.',
  },
  clock: {
    n: 'PoH Clock',
    g: 'net',
    c: { wood: 12, stone: 14 },
    t: 24,
    u: 4,
    one: 1,
    max: 3,
    d: 'Proof of History puts events in order. Everything works 10% faster per level.',
  },
  val: {
    n: 'Validator',
    g: 'net',
    c: { stone: 16, solc: 25 },
    w: 1,
    pw: 1,
    t: 30,
    u: 16,
    d: 'Leads four slots at a time, makes blocks and votes. Earns half of the fees. At level 3 its blocks are never full.',
  },
  stake: {
    n: 'Staking vault',
    g: 'net',
    c: { stone: 35, crystal: 10, solc: 80 },
    w: 1,
    pw: 1,
    t: 40,
    u: 26,
    one: 1,
    d: 'Lock SOLC behind your validators and earn each day.',
  },
  wallet: { n: 'Wallet', g: 'net', c: { stone: 18, crystal: 6 }, w: 1, t: 25, u: 18, d: 'Collects SOLC from buildings within 3 tiles.' },
  rpc: {
    n: 'RPC node',
    g: 'net',
    c: { stone: 20, chips: 8, solc: 60 },
    w: 1,
    pw: 2,
    t: 35,
    u: 24,
    d: 'Takes in 14 transactions a second. Homes within 3 tiles pay 15% more.',
  },
  amm: {
    n: 'Market',
    g: 'net',
    c: { wood: 20, crystal: 6, solc: 40 },
    w: 2,
    pw: 1,
    t: 35,
    u: 19,
    one: 1,
    d: 'An AMM shared by all players. x times y stays the same.',
  },
  launch: {
    n: 'Launchpad',
    g: 'net',
    c: { stone: 35, crystal: 15, chips: 12, solc: 120 },
    w: 4,
    pw: 3,
    t: 60,
    u: 32,
    one: 1,
    d: 'Launch your own coin. Residents trade it and pay you fees.',
  },
  snap: {
    n: 'Snapshot vault',
    g: 'net',
    c: { stone: 28, chips: 6, solc: 55 },
    w: 1,
    pw: 1,
    t: 34,
    u: 25,
    one: 1,
    d: 'A copy of the last state. Dark nodes start again twice as fast.',
  },
  explorer: {
    n: 'Explorer',
    g: 'net',
    c: { stone: 20, crystal: 8, chips: 6, solc: 50 },
    w: 2,
    pw: 1,
    t: 35,
    u: 27,
    one: 1,
    d: 'Reveals the map. Search your history and watch every block.',
  },
  relay: {
    n: 'Gossip relay',
    g: 'net',
    c: { stone: 18, chips: 6, solc: 40 },
    w: 1,
    pw: 1,
    t: 30,
    u: 28,
    one: 1,
    d: 'Replays the history of other players by itself and signs what is correct.',
  },
  arch: {
    n: 'Ledger archive',
    g: 'net',
    c: { stone: 26, wood: 20, solc: 45 },
    w: 1,
    pw: 1,
    t: 32,
    u: 29,
    one: 1,
    d: 'Keeps 300 more entries of your history per level.',
  },
  port: {
    n: 'Bridge terminal',
    g: 'net',
    c: { stone: 40, crystal: 10, chips: 8, solc: 90 },
    w: 2,
    pw: 2,
    t: 45,
    u: 30,
    one: 1,
    d: 'Locks goods here and releases them on another block after finality.',
  },
  faucet: {
    n: 'Faucet',
    g: 'net',
    c: { stone: 10, wood: 8 },
    t: 15,
    u: 9,
    one: 1,
    d: 'Drips 6 SOLC a minute. Every chain starts with one.',
  },
  docs: {
    n: 'Library',
    g: 'net',
    c: { wood: 22, stone: 18, solc: 35 },
    w: 1,
    mood: 4,
    t: 28,
    u: 15,
    one: 1,
    d: 'Good docs: upgrades cost 15% less.',
  },
  road: { n: 'Road', g: 'deco', c: { stone: 1 }, t: 0, u: 7, d: 'Drive 30% faster.' },
  trees: { n: 'Trees', g: 'deco', c: { wood: 3 }, good: 1, t: 4, u: 8, d: 'Shade for the neighbours.' },
  garden: { n: 'Garden', g: 'deco', c: { wood: 4 }, good: 1, t: 5, u: 8, d: 'Flowers all year.' },
  lamp: { n: 'Lamps', g: 'deco', c: { stone: 4 }, t: 3, u: 8, mood: 2, d: 'Light for the evening. People like it.' },
  gate: { n: 'Classic gate', g: 'deco', c: { stone: 12, solc: 5 }, t: 6, u: 11, mood: 3, d: 'Walk through it and you know where you are.' },
  flag: { n: 'Flag', g: 'deco', c: { wood: 5, solc: 2 }, t: 3, u: 11, d: 'The Solana Classic flag. Your crew flies its colour below.' },
};
for (const k in TYPE)
  TYPE[k].max ??=
    TYPE[k].g === 'deco' || k === 'workshop' || k === 'statue' || k === 'fountain' || k === 'park' ? 1 : TYPE[k].g === 'home' ? 4 : 3;
const CRAFT = {
  axe: { n: 'Axe', c: { wood: 6, stone: 4 }, u: 7, d: 'Double wood.' },
  kart: { n: 'Kart', c: { wood: 15, stone: 10, solc: 8 }, u: 7, d: 'Twice your speed.' },
  pick: { n: 'Pickaxe', c: { wood: 8, stone: 12, solc: 15 }, u: 17, d: 'Double stone, and it breaks crystal.' },
  truck: { n: 'Truck', c: { wood: 25, stone: 25, crystal: 6, chips: 8, solc: 30 }, u: 21, d: 'Harvests everything it drives past.' },
  hover: { n: 'Hoverbike', c: { crystal: 12, chips: 12, solc: 80 }, u: 33, d: 'Faster than the kart, and it crosses water.' },
  ship: { n: 'Balloon', c: { wood: 35, crystal: 20, chips: 12, solc: 120 }, u: 34, d: 'Fly over everything.' },
};
const LVN = ['', '', 'II', 'III', 'IV'],
  upCost = b => {
    const c = {},
      m = 1.5 * b.lv * (has('docs') ? 0.85 : 1);
    for (const k in TYPE[b.id].c) c[k] = Math.ceil(TYPE[b.id].c[k] * m);
    c.solc = (c.solc || 0) + Math.ceil(20 * b.lv * b.lv * (has('docs') ? 0.85 : 1));
    return c;
  };
const LIM = () => 300 + 300 * lvOf('arch');
const fresh = () => ({
  v: 7,
  fix: 0,
  br: [],
  tk: null,
  tt: {},
  step: 0,
  res: { wood: 0, stone: 0, crystal: 0, chips: 0, solc: 0 },
  b: [],
  tools: {},
  ride: '',
  bridge: 0,
  mural: null,
  ledger: [],
  hp: [], // fingerprints from before the ledger starts, after a rejoin
  len: 0,
  poh: { h: GEN, n: 0, s: 0, t: 0 },
  seen: {},
  seenB: [],
  poi: [],
  vis: [],
  won: false,
  total: 0,
  time: 0,
  earned: 0,
  x: 0,
  z: 9,
  at: 1,
  staked: 0,
  ep: wDay(),
  mk: {},
  tr: {},
  sold: 0,
  hh: 0,
  met: 0,
  vo: {},
  lp: {},
  lf: {},
  fv: {},
  le: 0,
  dg: '',
  dc: 0,
  dn: '',
  ed: null,
  co: {},
  rq: [],
  rqN: 0,
  dd: {},
  pan: null,
  fe: 0,
  fm: 0,
  nt: [],
  rc: null,
  gh: null,
  pr: null, // the parcel run: best, runs, parcels
  ps: 0,
  rk: null, // the last place on the leaderboard, and how many cities there were
  iq: null, // the minute of putting messages in order: best, games
  hu: null, // the chest of the day: day, finds
  od: 0, // the last order of the day that was paid
  lo: null,
  lt: 0,
  lk: null,
  li: null,
  rl: [],
  pg: 0, // pages of the lost paper
  nq: 0,
  tu: 0, // lessons done
  kc: 0,
  k: 1,
  born: 0,
  t: 0,
  name: 'Player ' + ((10 + Math.random() * 90) | 0),
  look: DEF.slice(),
  xp: 0,
  cape: 0,
  wb: 0,
  give: {},
  gift: {},
  claim: {},
  signs: {},
  crew: null,
  in: '',
  post: null,
  mut: [],
  day: null,
});
const done = b => !(b.t > 0),
  has = id => (id === 'bridge' ? G.bridge : G.b.some(b => b.id === id && done(b))),
  count = id => G.b.filter(b => b.id === id).length,
  lvOf = id => Math.max(0, ...G.b.filter(b => b.id === id && done(b)).map(b => b.lv));
const grid = new Map(),
  gk = (i, j) => i * 1000 + j,
  at = (i, j) => grid.get(gk(i, j)),
  around8 = (i, j) => {
    const o = [];
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        if (a || b) {
          const q = at(i + a, j + b);
          if (q) o.push(q);
        }
    return o;
  };
/* how many people a home holds: neighbours decide */
function homePop(id, lv, i, j, extra) {
  const n = around8(i, j).map(b => b.id);
  if (extra) n.push(extra);
  const good = Math.min(
      4,
      new Set(n.filter(k => TYPE[k].good || TYPE[k].g === 'life')).size + (n.filter(k => TYPE[k].good).length > 2 ? 1 : 0),
    ),
    bad = Math.min(3, n.filter(k => TYPE[k].bad).length);
  return Math.max(1, Math.round(TYPE[id].pop * [0, 1, 1.9, 3, 4.6][lv] * (1 + 0.14 * good - 0.24 * bad)));
}
const zero = () => ({ pop: 0, jobs: 0, gen: 0, use: 0, food: 0, mood: 50, eff: 1, crew: 0, busy: 1, pw: 1, out: {}, rent: 0 });
let city = zero(),
  vc = zero();
function sum() {
  const c = zero(),
    kinds = new Set();
  let mood = 0;
  for (const b of cur) {
    const q = TYPE[b.id];
    if ((!done(b) && b.lv < 2) || b.off > 0) continue;
    const l = done(b) ? b.lv : b.lv - 1;
    if (q.pop) {
      b.pop = homePop(b.id, l, b.i, b.j);
      c.pop += b.pop;
    }
    if (q.w) c.jobs += q.w * l;
    if (q.gen) c.gen += q.gen * l;
    if (q.pw) c.use += q.pw * l;
    if (q.food) c.food += q.food * l;
    if (q.mood) {
      mood += kinds.has(b.id) ? q.mood * 0.3 * l : q.mood * (1 + 0.3 * (l - 1));
      kinds.add(b.id);
    }
  }
  if (home()) {
    if (G.pan && G.pan.e >= wDay()) c.food += G.pan.n;
    mood +=
      (G.fm || 0) -
      cur.reduce((a, b) => a + (b.pr === 1 ? 3 : b.pr === -1 ? -2 : 0), 0) +
      Math.min(8, cur.reduce((a, b) => a + (b.co || 0), 0) * 0.5);
  }
  c.crew = Math.ceil(c.pop * 0.6);
  c.eff = c.jobs ? Math.min(1, c.crew / c.jobs) : 1;
  c.busy = c.crew ? Math.min(1, c.jobs / c.crew) : 1;
  c.pw = c.use ? Math.min(1, c.gen / c.use) : 1;
  const fed = c.pop <= 8 || c.food >= c.pop;
  c.fed = fed;
  // a node that stays dark wears on people, a little more every ten seconds
  c.hurt = home() ? Math.round(NW.hurt || 0) : 0;
  c.mood = Math.max(
    5,
    Math.min(
      100,
      Math.round(50 + Math.min(45, mood) - c.hurt - (fed ? 0 : 25) - (c.pw < 1 ? 15 : 0) - (c.pop > 14 && c.busy < 0.4 ? 8 : 0)),
    ),
  );
  if (home()) city = c;
  else vc = c;
  netSum();
}
const boost1 = () => 1 + 0.1 * lvOf('clock') + (has('school') ? 0.1 : 0),
  lit = () => (home() ? city : vc).pw >= 0.6;
const newB = (id, i, j, lv = 1, t = 0) => ({
  co: 0,
  pr: 0,
  bo: 0,
  id,
  i,
  j,
  lv,
  t,
  t0: t || 1,
  x: i * TS,
  z: j * TS,
  st: 0,
  gd: 0,
  k: Math.abs(i * 7 + j * 13 + 3),
});
const BR = { id: 'bridge', x: 46, z: 0, y: 0.02, i: 3 };
let grow = [];
function show(b, anim) {
  if (b.g?.[0]) {
    W0.remove(b.g[0]);
    b.g[0].traverse(o => {
      if (!o.isInstancedMesh) o.geometry?.dispose();
      else o.dispose();
    });
  }
  const g = make({ ...b });
  b.sy = 1;
  b.g = [g];
  {
    const bx = new T.Box3();
    g.updateMatrixWorld(true);
    g.traverse(o => {
      if (o.isMesh && !o.isInstancedMesh) bx.expandByObject(o);
    });
    b.top = bx.max.y - g.position.y;
  }
  if (anim && done(b)) ((g.userData.grow = 0), grow.push(g));
  if (b.id === 'gallery') hang();
  return g;
}
let sumT = 0;
function refresh() {
  sum();
  for (const b of cur) if (b.g?.[0] && b.id === 'gallery') hang();
}
function mow(b) {
  nrAgain();
  if (!tufts) return;
  const m = tufts.src;
  let hit = false;
  for (let i = 0; i < tufts.n; i++) {
    const o = i * 16;
    if (m[o + 5] && Math.abs(m[o + 12] - b.x) < 3.6 && Math.abs(m[o + 14] - b.z) < 3.6) {
      m[o] = m[o + 5] = m[o + 10] = m[o + 2] = m[o + 8] = 0;
      hit = true;
    }
  }
  if (hit) nsD = true;
}
function addB(b, anim) {
  grid.set(gk(b.i, b.j), b);
  b.y = b.id === 'road' ? height(b.x, b.z) + 0.03 : Math.max(height(b.x, b.z), 0);
  mow(b);
  lampAway(b.x, b.z);
  wake(b.x, b.z, 5.5);
  for (const n of nodes)
    if (Math.abs(n.x - b.x) < 4.3 && Math.abs(n.z - b.z) < 4.3 && !n.dead) {
      n.dead = true;
      plot(n);
    }
  show(b, anim);
}
/* what fits into one city, roads and trees included. The server has the same limit (server/rules.js) */
const MOST = 600;
const canAt = (id, i, j) => {
  const x = i * TS,
    z = j * TS;
  if (!home()) return 'You can only build on your own block.';
  if (G.b.length >= MOST) return `A city has room for ${MOST} things. Take something down first.`;
  if (!i && !j) return 'The square stays open.';
  if (at(i, j)) return 'Something is already here.';
  if (Math.abs(Math.abs(x) - GATE) < 12 && Math.abs(z) < 9) return 'Keep the link to the next block free.';
  if (!flatAt(x, z, 3) || Math.abs(x - riverX(z)) < 12) return 'The ground is not flat enough.';
  if (old.some(o => Math.abs(o.x - x) < 6 && Math.abs(o.z - z) < 6) || POI.some(p => Math.hypot(p.x - x, p.z - z) < 8))
    return 'An old building is in the way.';
  if (id === 'clock' && Math.hypot(x, z) > 30) return 'The clock belongs near the square.';
  if (TYPE[id]?.one && count(id)) return 'One is enough.';
  if (Math.abs(P.p.x - x) > 52 || Math.abs(P.p.z - z) > 52) return 'Too far away.';
  return '';
};
const lack = c => {
    for (const k in c) if (G.res[k] < c[k]) return [k, Math.ceil(c[k] - G.res[k])];
    return null;
  },
  pay = (c, why) => {
    for (const k in c) {
      G.res[k] -= c[k];
      logged(k, -c[k], why);
    }
    if (c.solc) paid(c.solc);
  };
function build(id, i, j) {
  const q = TYPE[id],
    e = canAt(id, i, j);
  if (e || lack(q.c) || G.step < q.u) {
    nope(e || 'Not enough materials.');
    playSound('error');
    return false;
  }
  pay(q.c, `for a ${q.n}`);
  const b = newB(id, i, j, 1, q.t);
  G.b.push(b);
  cur = G.b;
  addB(b, false);
  refresh();
  xp(id === 'road' ? 1 : 10);
  tick('build', 1);
  siteFx(b.x, b.y, b.z, 2);
  playSound('place', b);
  if (q.t) {
    if (q.t > 5) say(`${q.n} started`, 'Stay close to help: it goes three times faster.', 2.6);
  } else {
    entry(`build ${id} ${i} ${j}`);
  }
  save();
  return true;
}
function finish(b) {
  const q = TYPE[b.id];
  b.t = 0;
  show(b, true);
  refresh();
  if (b.id === 'house' && b.lv === 1) b.st = 8;
  entry(`${b.lv > 1 ? 'upgrade' : 'build'} ${b.id} ${b.i} ${b.j} ${b.lv}`);
  xp(q.g === 'deco' ? 3 : 20 * b.lv);
  const near = Math.hypot(b.x - P.p.x, b.z - P.p.z) < 60 && home();
  if (near) {
    if (q.g !== 'deco') siteFx(b.x, b.y, b.z, 2.6, true);
    burst(V(b.x, b.y + 2, b.z), q.g === 'deco' ? 10 : 34, [GR, YE, PK, CY, '#fff'], 9);
    if (q.g !== 'deco') {
      shake = 0.3;
      playSound('done', b);
    }
  }
  if (q.g !== 'deco')
    say(
      `${q.n}${b.lv > 1 ? ' level ' + b.lv : ''} is ready`,
      b.lv > 1 ? 'Bigger, faster, better.' : q.pop ? `${b.pop} people moved in.` : q.d,
      3.5,
    );
  if (b.id === 'gallery' && b.lv === 1 && near)
    setTimeout(() => {
      if (!paused && !IN && !SK) openArt();
    }, 1200);
  if (b.id === 'explorer') mapAll = true;
  if (b.id === 'clock') ARENA.set(b.x, 0, b.z);
  save();
}
function upgrade(b) {
  const c = upCost(b),
    q = TYPE[b.id];
  if (b.lv >= q.max || !done(b) || lack(c)) return;
  pay(c, `to upgrade the ${q.n}`);
  b.lv++;
  b.t = b.t0 = Math.round(q.t * b.lv * 1.2);
  show(b, false);
  refresh();
  save();
  shutAll();
  siteFx(b.x, b.y, b.z, 2);
  playSound('place', b);
  say(`${q.n} to level ${b.lv}`, 'Stay close to help.', 2.4);
}
function raze(b) {
  if (!b) return;
  for (const k in TYPE[b.id].c) if (k !== 'solc') G.res[k] += Math.floor((TYPE[b.id].c[k] * b.lv) / 2);
  G.res.solc += b.st;
  logged('solc', b.st, 'from a building you removed');
  b.st = 0;
  grid.delete(gk(b.i, b.j));
  nrAgain();
  G.b = G.b.filter(q => q !== b);
  cur = G.b;
  if (b.id === 'explorer') mapAll = false;
  W0.remove(b.g[0]);
  entry(`remove ${b.id} ${b.i} ${b.j}`);
  siteFx(b.x, b.y, b.z, 2.4);
  playSound('crumble', b);
  burst(V(b.x, b.y + 2, b.z), 16, [...WOODS, ...STONES], 6);
  refresh();
  save();
  shutAll();
  say(`${TYPE[b.id].n} removed`, 'You got half of the materials back.');
}
const ARENA = V();
let mapAll = false;
