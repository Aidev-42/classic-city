// The server keeps its own books. The game runs in the browser, so a browser can claim anything. Here is what every city
// could have at most: what it had, plus what it could gather, make, earn or receive since then, minus everything it spent.
//   Spending what was never earned is refused: a building, a gift, a trade.
//   Money that nobody can explain does not count: the others see only the part that the books allow.
import { COST } from './costs.js';
export const GOODS = ['wood', 'stone', 'crystal', 'chips'];
const ALL = [...GOODS, 'solc'],
  WT = { wood: 1, stone: 1, crystal: 3, chips: 3, solc: 0.5 };
/* a minute of gathering. Only minutes in which the player really moved count, see server.js */
const GATHER = { wood: 300, stone: 300, crystal: 90, chips: 90 };
/* small things the server does not follow one by one: goals, discoveries, relics, neighbours who trade.
   [the most at once, a minute, a minute of play] */
const EXTRA = { solc: [900, 0.45, 3], wood: [400, 0.3, 2], stone: [400, 0.3, 2], crystal: [60, 0.04, 0.3], chips: [60, 0.04, 0.3] };
/* what a newcomer may bring along */
const START = { solc: 600, wood: 400, stone: 400, crystal: 60, chips: 60 };
const BLIP = 10; // minutes without a connection that count like play
const pos = v => (Number.isFinite(v) && v > 0 ? v : 0);

/* ---------- prices ---------- */
/* everything it takes to bring a building from one level to another. A Library makes upgrades 15% cheaper */
export function costOf(id, from, to, docs) {
  const c = {},
    q = COST[id];
  for (let l = from; l < to; l++)
    if (!l) for (const k in q.c) c[k] = (c[k] || 0) + q.c[k];
    else {
      const m = 1.5 * l * (docs ? 0.85 : 1);
      for (const k in q.c) c[k] = (c[k] || 0) + Math.ceil(q.c[k] * m);
      c.solc = (c.solc || 0) + Math.ceil(20 * l * l * (docs ? 0.85 : 1));
    }
  return c;
}
/* the buildings that are paid for: the finished ones, and those that are still going up */
const plots = d => {
  const m = new Map();
  for (const [id, i, j, l] of d.b || []) m.set(i * 1000 + j, [id, l]);
  for (const [id, i, j, l] of d.w || []) m.set(i * 1000 + j, [id, l]);
  return m;
};
/* [what the new buildings cost, what came back from the removed ones] */
export function works(old, d) {
  const cost = {},
    back = {},
    A = plots(old),
    B = plots(d),
    docs = [...A.values(), ...B.values()].some(q => q[0] === 'docs'),
    add = (o, c, f = 1) => {
      for (const k in c) o[k] = (o[k] || 0) + c[k] * f;
    };
  for (const [at, [id, l]] of B) {
    const was = A.get(at);
    if (was?.[0] === id) l > was[1] && add(cost, costOf(id, was[1], l, docs));
    else add(cost, costOf(id, 0, l, docs));
  }
  for (const [at, [id, l]] of A)
    if (B.get(at)?.[0] !== id) for (const k in COST[id].c) if (k !== 'solc') back[k] = (back[k] || 0) + Math.floor((COST[id].c[k] * l) / 2);
  return [cost, back];
}

/* ---------- the market, the same sums as in the game ---------- */
const MB = { wood: [400, 400], stone: [400, 400], crystal: [900, 300], chips: [1500, 300] },
  HALF = 1_200_000,
  fade = (a, now) => 0.5 ** (Math.max(0, now - a[2]) / HALF),
  lpW = a => (a ? Math.sqrt(Math.max(0, a[0] * a[1])) : 0);
export function pool(k, all, now) {
  const r = MB[k].slice();
  for (const p of Object.values(all)) {
    const a = p.mk?.[k],
      l = p.lp?.[k];
    if (a) for (const i of [0, 1]) r[i] += a[i] * fade(a, now);
    if (l) for (const i of [0, 1]) r[i] += l[i];
  }
  return [Math.max(MB[k][0] * 0.08, r[0]), Math.max(MB[k][1] * 0.08, r[1])];
}
const tr0 = [0, 0, 0, 0]; // sold, SOLC for it, bought, SOLC paid
/* Trades since the last time. The browser says how much changed hands, and the pool says what that was worth.
   mk, the mark that a player leaves on the price, is set to what these trades can leave, so nobody moves prices without trading. */
function market(old, d, all, min, now, io) {
  const more = 1 + min / 20; // the price comes back within the hour, so in a long time somebody can sell more than once
  for (const k in MB) {
    const a = old.tr?.[k] || tr0,
      b = d.tr?.[k] || tr0,
      [sold, got, bought, paid] = b.map((v, i) => v - a[i]);
    if (Math.min(sold, got, bought, paid) < -0.01) return 'trades cannot be taken back';
    const [s, m] = pool(k, all, now),
      l0 = old.lp?.[k],
      l1 = d.lp?.[k],
      add = [0, 0];
    // what comes out of the pool, when somebody stops lending
    if (l0 && (!l1 || l1[1] < l0[1] - 0.05)) {
      const w = Object.values(all).reduce((q, p) => q + lpW(p.lp?.[k]), 0),
        share = lpW(l0) / (Math.sqrt(MB[k][0] * MB[k][1]) + w);
      add[0] = l0[0] - s * share;
      add[1] = l0[1] - m * share;
      io.in.solc += pos(-add[0]);
      io.in[k] += pos(-add[1]);
    }
    const part = Math.min(bought / more, m * 0.95),
      best = (s - (s * m) / (m + pos(sold) / more)) * more * 1.005,
      least = ((s * m) / (m - pos(part)) - s) * more * 0.99;
    io.in.solc += Math.min(pos(got), pos(best));
    io.out.solc += Math.max(pos(paid), pos(least));
    io.in[k] += pos(bought);
    io.out[k] += pos(sold);
    const q = d.mk?.[k];
    if (!q) continue;
    const was = old.mk?.[k],
      f = 0.5 ** ((min * 60_000) / HALF),
      e = [0, 1].map(i => (was ? was[i] * fade(was, q[2]) : 0) + add[i]),
      lim = [
        [e[0] + paid * f - got, e[0] + paid - got * f],
        [e[1] + sold * f - bought, e[1] + sold - bought * f],
      ];
    for (const i of [0, 1]) {
      const slack = 0.5 + Math.abs(e[i]) * 0.02 + Math.abs(add[i]) * 0.1;
      q[i] = Math.max(lim[i][0] - slack, Math.min(lim[i][1] + slack, q[i]));
    }
  }
  return '';
}
/* coins of players: SOLC that comes out of a pool never exceeds what the units are worth */
function coins(old, d, all, io) {
  for (const c in d.tt || {}) {
    const [a0, a1] = old.tt?.[c] || [0, 0],
      [b0, b1] = d.tt[c],
      ds = b0 - a0,
      dk = b1 - a1;
    if (!ds && !dk) continue;
    if (b1 > 1) return 'nobody can sell coins without having them';
    let s = 100,
      k = 1e9;
    for (const p of Object.values(all))
      if (p.tt?.[c]) {
        s += p.tt[c][0];
        k += p.tt[c][1];
      }
    s = Math.max(2, s);
    k = Math.max(1e3, k);
    const worth = dk > 0 ? s - (s * k) / (k + dk) : 0,
      price = dk < 0 ? (-dk < k * 0.98 ? (s * k) / (k + dk) - s : Infinity) : 0;
    if (-ds > worth * 1.5 + 1) return 'these coins are not worth that much';
    if (price === Infinity) return 'there are not that many coins';
    io.in.solc += Math.min(pos(-ds), worth);
    io.out.solc += Math.max(pos(ds), price);
  }
  return '';
}

/* ---------- income ---------- */
export const worldLevel = all => {
  const p = Object.values(all).reduce((a, q) => a + ALL.reduce((s, k) => s + (q.give?.[k] || 0) * WT[k], 0), 0);
  return Math.min(10, Math.floor((p / 80) ** (1 / 1.7) + 1e-9));
};
/* the most SOLC a minute that a city gets from the reserve, with every bonus there is */
export function income(d, all, people) {
  const mates = d.in ? Object.values(all).filter(p => p.in === d.in).length - 1 : 0,
    perk = (1 + 0.04 * worldLevel(all) + 0.04 * Math.max(0, Math.min(5, mates))) * 1.1 * 1.2;
  return 1.15 * ((60 * (1 - Math.exp(-people / 60)) * 1.8 * perk) / (1 + d.hold / 2500)) + (d.b.some(q => q[0] === 'faucet') ? 18 : 0);
}
/* stake pays once in every day of the game, about ten minutes, also while you are away */
const stakePay = (d, all, id) =>
  0.00075 * (d.sk || 0) + 0.000075 * Object.values(all).reduce((a, p) => a + (p.dg === id ? p.sk || 0 : 0), 0);
const making = b => {
  const o = {};
  for (const [id, , , l] of b) for (const k in COST[id].out || {}) o[k] = (o[k] || 0) + COST[id].out[k] * l * 2;
  return o;
};

/* ---------- the books ----------
   book.a  the most this player can have    book.o  gifts that wait to be picked up
   book.x  room for small things            book.act  seconds in which the player moved
   Returns { err, hold, short }: err refuses, hold is what counts, short says what could not be explained. */
export function openBook(book, d, res, first = false) {
  book.a = { solc: d.hold };
  for (const k of GOODS) book.a[k] = Math.min(5000, pos(res?.[k]));
  book.o ??= {};
  book.x = Object.fromEntries(ALL.map(k => [k, EXTRA[k][0] * (first ? 0.4 : 1)]));
  book.act = 0;
}
export function audit(id, d, all, now, book, since, people) {
  const old = all[id],
    short = {};
  if (!old || !book.a) {
    // the first page of a newcomer
    if (!old) {
      const [c] = works({ b: [] }, d);
      if (pos(c.crystal) + pos(c.chips) > 60 || pos(c.solc) > 600) return { err: 'start here, not with a finished city' };
    }
    openBook(book, d, old ? d.r : Object.fromEntries(GOODS.map(k => [k, Math.min(START[k], pos(d.r?.[k]))])), !old);
    if (!old && d.hold > START.solc) {
      short.solc = d.hold - START.solc;
      book.a.solc = START.solc;
    }
    book.at = now;
    return { err: '', hold: Math.floor(book.a.solc), short };
  }
  const min = Math.max(0, Math.min(1440, (now - (book.at || old.at || now)) / 60_000)),
    on = Math.min(min, Math.max(0, (now - since) / 60_000)),
    off = min - on,
    play = on + Math.min(BLIP, off),
    away = Math.min(480, Math.max(0, off - BLIP)),
    act = Math.min(play, (book.act || 0) / 60 + Math.min(BLIP, off)),
    io = { in: {}, out: {} },
    x = {};
  for (const k of ALL) io.in[k] = io.out[k] = 0;

  // what the city could have made and earned
  const rate = Math.max(income({ ...old, in: d.in }, all, people(old.b)), income({ ...d, hold: old.hold }, all, people(d.b))),
    made = making(d.b.length > old.b.length ? d.b : old.b);
  io.in.solc +=
    rate * play +
    (away ? Math.min(150, rate * away * 0.25) : 0) +
    Math.max(stakePay(old, all, id), stakePay(d, all, id)) * (play + (away ? 11 : 0));
  for (const k of GOODS) io.in[k] += GATHER[k] * act + pos(made[k]) * (play + away * 0.25);

  // what changed hands
  const e = market(old, d, all, min, now, io) || coins(old, d, all, io);
  if (e) return { err: e, short };
  const [cost, back] = works({ b: old.b, w: book.w }, d);
  for (const k of ALL) {
    let n = pos((d.give?.[k] || 0) - (old.give?.[k] || 0));
    for (const o in d.gift || {}) n += pos((d.gift[o][k] || 0) - (old.gift?.[o]?.[k] || 0));
    io.in[k] += back[k] || 0;
    // six of ten SOLC for a building go to the people of the city, so they stay in it
    io.out[k] += n + (cost[k] || 0) * (k === 'solc' ? 0.4 : 1);
  }

  // does it fit?
  const a = {},
    o = { ...book.o };
  for (const k of ALL) {
    x[k] = Math.min(EXTRA[k][0], (book.x[k] ?? 0) + EXTRA[k][1] * min + EXTRA[k][2] * act);
    const need = io.out[k] + (k === 'solc' ? (cost.solc || 0) * 0.6 : 0), // this much has to be there at least
      claim = pos(k === 'solc' ? d.hold : d.r?.[k]);
    let have = book.a[k] + io.in[k],
      lack = Math.max(claim + io.out[k], need) - have;
    // first the gifts that were waiting, then the small things
    for (const from of [o, x]) {
      const n = Math.min(pos(from[k]), pos(lack));
      from[k] = pos(from[k]) - n;
      have += n;
      lack -= n;
    }
    if (need - have > 1)
      return {
        err: k === 'solc' ? 'that SOLC was never earned' : `that ${k} was never gathered`,
        short: { [k]: need - have },
      };
    const left = have - io.out[k];
    if (claim - left > 1) short[k] = claim - left;
    a[k] = Math.min(left, claim);
  }
  Object.assign(book, { a, o, x, at: now, act: 0 });
  return { err: '', hold: Math.floor(Math.max(0, a.solc)), short };
}
/* what somebody is given waits here until the game picks it up */
export function received(book, gift, was) {
  book.o ??= {};
  for (const k of ALL) {
    const n = pos((gift?.[k] || 0) - (was?.[k] || 0));
    if (n) book.o[k] = Math.min(1e5, pos(book.o[k]) + n);
  }
}
