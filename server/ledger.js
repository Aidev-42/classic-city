// The server keeps its own books. The game runs in the browser, so a browser can claim anything. Here is what every city
// could have at most: what it had, plus what it could gather, make, earn or receive since then, minus everything it spent.
//   Spending what was never earned is refused: a building, a gift, a trade.
//   Money that nobody can explain does not count: the others see only the part that the books allow.
import { COST } from './costs.js';
import { support } from './rules.js';
export const GOODS = ['wood', 'stone', 'crystal', 'chips'];
const ALL = [...GOODS, 'solc'],
  WT = { wood: 1, stone: 1, crystal: 3, chips: 3, solc: 0.5 };
/* a minute of gathering, as fast as the game allows: a truck hits every 0.14 seconds, and good tools take two of wood or
   stone at once (hitT in game/src/31-art.js). Only minutes in which the player really moved count, see server.js.
   A heap is empty after some seconds, so nobody keeps this up. What one day can bring is limited by DAY.hand */
const GATHER = { wood: 860, stone: 860, crystal: 430, chips: 430 };
/* ---------- what one day can bring ----------
   A program that never sleeps must not get more than somebody who really plays. So a day has an end: after this much the
   rest of the day brings a quarter, or nothing. The game knows the same numbers (game/src/26-fair.js) and tells the player. */
export const DAY = {
  hand: { wood: 5000, stone: 5000, crystal: 1000, chips: 1000 }, // gathered by hand
  full: 360, // minutes in which the city earns in full, afterwards a quarter
  idle: 10, // so long after the last step it counts as resting, which also brings a quarter
  sell: 1500, // SOLC from selling goods
  coin: 200, // SOLC from coins of players, more than was paid for them
  gets: { goods: 300, solc: 300 }, // gifts that arrive in one city, from everybody together. The rest arrives later
};
/* Small things the server does not follow one by one: goals, discoveries, relics, neighbours who trade. They come out of
   pots, and a pot opens only for somebody who moves: [the most at once, a minute of play]. */
const EXTRA = { solc: [600, 10], wood: [400, 5], stone: [400, 5], crystal: [40, 0.5], chips: [40, 0.5] },
  POT = { solc: 500, wood: 600, stone: 600, crystal: 80, chips: 80 }, // a day
  WEEK = 360, // goals of the week
  ONCE = 900; // first steps, discoveries and relics: once in the life of a city
/* minutes of play that make somebody a real neighbour: before that, no votes, and no bonus for the others */
export const KNOWN = 60;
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
    const cash = Math.min(pos(got), pos(best), pos(DAY.sell - io.day.sell));
    io.day.sell += cash;
    io.in.solc += cash;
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
    const back = Math.min(pos(-ds), worth),
      paid = Math.min(back, pos(a0)), // what was paid for them comes back in any case
      won = Math.min(back - paid, pos(DAY.coin - io.day.coin));
    io.day.coin += won;
    io.in.solc += paid + won;
    io.out.solc += Math.max(pos(ds), price);
  }
  return '';
}

/* ---------- income ---------- */
export const worldLevel = all => {
  const p = Object.values(all).reduce((a, q) => a + ALL.reduce((s, k) => s + (q.give?.[k] || 0) * WT[k], 0), 0);
  return Math.min(10, Math.floor((p / 80) ** (1 / 1.7) + 1e-9));
};
/* how generous the reserve is towards full purses. The same as kindness in game/src/18-economy-model.js, a little kinder,
   because the browser may know older numbers. Cities that nobody has played for two weeks lend their SOLC to the reserve */
let kind = { all: null, t: 0, g: 1 };
export function kindnessOf(all, now = Date.now()) {
  if (kind.all === all && Math.abs(now - kind.t) < 10_000) return kind.g;
  let held = 0;
  for (const id in all) if (!all[id].at || now - all[id].at < 14 * 86_400_000) held += pos(all[id].hold);
  return (kind = { all, t: now, g: Math.max(0.02, Math.min(1, 1.03 * Math.max(0, 1 - held / 1e7)) ** 3) }).g;
}
/* the most SOLC a minute that a city gets from the reserve, with every bonus there is */
export function income(d, all, people, g = 1) {
  const mates = d.in ? Object.values(all).filter(p => p.in === d.in && p.ac).length - (d.ac ? 1 : 0) : 0,
    perk = (1 + 0.04 * worldLevel(all) + 0.04 * Math.max(0, Math.min(5, mates))) * 1.1 * 1.2;
  return 1.15 * support(people, d.hold, g) * perk + (d.b.some(q => q[0] === 'faucet') ? 18 : 0);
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
  book.x = Object.fromEntries(ALL.map(k => [k, EXTRA[k][0] * (first ? 0.5 : 1)]));
  book.once = ONCE;
  book.act = book.full = 0;
}
/* today's page of the book */
function today(book, now) {
  const d = Math.floor(now / 86_400_000),
    w = Math.floor(now / 604_800_000);
  if (book.d?.d !== d) book.d = { d, hand: {}, full: 0, sell: 0, coin: 0, gets: {}, pot: { ...POT } };
  if (book.w7?.w !== w) book.w7 = { w, pot: WEEK };
  return book.d;
}
/* somebody moved, or it is time to count: adds the seconds that were play and not rest */
export function awake(book, now, step) {
  const last = book.mv || 0,
    from = Math.max(book.cnt || 0, last);
  if (last) book.full = (book.full || 0) + Math.max(0, Math.min(now, last + DAY.idle * 60_000) - from) / 1000;
  book.cnt = now;
  if (step) {
    book.act = (book.act || 0) + step;
    book.all = (book.all || 0) + step / 60;
    book.mv = now;
  }
}
export function audit(id, d, all, now, book, since, people, known = false) {
  const old = all[id],
    short = {};
  if (!old || !book.a) {
    // the first page of a newcomer
    if (!old && !known) {
      const [c] = works({ b: [] }, d);
      if (pos(c.crystal) + pos(c.chips) > 60 || pos(c.solc) > 600) return { err: 'start here, not with a finished city' };
    }
    openBook(book, d, old || known ? d.r : Object.fromEntries(GOODS.map(k => [k, Math.min(START[k], pos(d.r?.[k]))])), !old);
    if (!old && !known && d.hold > START.solc) {
      short.solc = d.hold - START.solc;
      book.a.solc = START.solc;
    }
    if (!old && known) book.a.solc = Math.min(5000, d.hold);
    book.at = now;
    book.g = structuredClone(d.gift || {});
    return { err: '', hold: Math.floor(book.a.solc), short };
  }
  awake(book, now, 0);
  const day = structuredClone(today(book, now)),
    min = Math.max(0, Math.min(1440, (now - (book.at || old.at || now)) / 60_000)),
    on = Math.min(min, Math.max(0, (now - since) / 60_000)),
    off = min - on,
    play = on + Math.min(BLIP, off),
    away = Math.min(480, Math.max(0, off - BLIP)),
    act = Math.min(play, (book.act || 0) / 60 + Math.min(BLIP, off)),
    full = Math.min(play, (book.full || 0) / 60 + Math.min(BLIP, off), Math.max(0, DAY.full - day.full)),
    slow = play - full + away, // resting, or a very long day
    io = { in: {}, out: {}, hand: {}, day },
    x = {};
  for (const k of ALL) io.in[k] = io.out[k] = 0;

  // what the city could have made and earned
  const g = kindnessOf(all, now),
    rate = Math.max(income({ ...old, in: d.in }, all, people(old.b), g), income({ ...d, hold: old.hold }, all, people(d.b), g)),
    made = making(d.b.length > old.b.length ? d.b : old.b);
  io.in.solc +=
    rate * (full + (play - full) * 0.25) +
    (away ? Math.min(150, rate * away * 0.25) : 0) +
    Math.max(stakePay(old, all, id), stakePay(d, all, id)) * (play + (away ? 11 : 0));
  day.full += full;
  for (const k of GOODS) {
    const n = Math.min(GATHER[k] * act, DAY.hand[k] - (day.hand[k] || 0));
    io.hand[k] = pos(n);
    io.in[k] += io.hand[k] + pos(made[k]) * (full + slow * 0.25);
  }

  // what changed hands
  const e = market(old, d, all, min, now, io) || coins(old, d, all, io);
  if (e) return { err: e, short };
  const [cost, back] = works({ b: old.b, w: book.w }, d);
  for (const k of ALL) {
    let n = pos((d.give?.[k] || 0) - (old.give?.[k] || 0));
    const sent = book.g || old.gift; // paid for already, even when it has not arrived yet
    for (const o in d.gift || {}) n += pos((d.gift[o][k] || 0) - (sent?.[o]?.[k] || 0));
    io.in[k] += back[k] || 0;
    // six of ten SOLC for a building go to the people of the city, so they stay in it
    io.out[k] += n + (cost[k] || 0) * (k === 'solc' ? 0.4 : 1);
  }

  // does it fit?
  const a = {},
    o = { ...book.o };
  let once = book.once ?? ONCE,
    week = book.w7.pot;
  for (const k of ALL) {
    x[k] = Math.min(EXTRA[k][0], (book.x[k] ?? 0) + EXTRA[k][1] * act);
    const need = io.out[k] + (k === 'solc' ? (cost.solc || 0) * 0.6 : 0), // this much has to be there at least
      claim = pos(k === 'solc' ? d.hold : d.r?.[k]);
    let have = book.a[k] + io.in[k],
      lack = Math.max(claim + io.out[k], need) - have;
    // what was gathered less than possible stays for later today
    if (k !== 'solc') day.hand[k] = (day.hand[k] || 0) + pos(io.hand[k] - pos(-lack));
    // first the gifts that were waiting
    const g = Math.min(pos(o[k]), pos(lack));
    o[k] = pos(o[k]) - g;
    // then the small things: the pot of the day, of the week, and the one that is there once
    const n = Math.min(pos(lack - g), x[k], day.pot[k] + (k === 'solc' ? week + once : 0));
    x[k] -= n;
    let left1 = n - Math.min(n, day.pot[k]);
    day.pot[k] -= n - left1;
    if (k === 'solc') {
      const w = Math.min(left1, week);
      week -= w;
      once -= left1 - w;
    }
    have += g + n;
    if (need - have > 1)
      return {
        err: k === 'solc' ? 'that SOLC was never earned' : `that ${k} was never gathered`,
        short: { [k]: need - have },
      };
    const left = have - io.out[k];
    if (claim - left > 1) short[k] = claim - left;
    a[k] = Math.min(left, claim);
  }
  Object.assign(book, { a, o, x, once, d: day, w7: { ...book.w7, pot: week }, g: structuredClone(d.gift || {}), at: now, act: 0, full: 0 });
  return { err: '', hold: Math.floor(Math.max(0, a.solc)), short };
}
/* Gifts travel, but not without end: one city gets so much a day, from everybody together. So ten cities cannot make the
   eleventh rich. The rest waits and arrives on the next days. was is what has arrived, the answer is what has arrived now. */
export function deliver(sent, was, bookOf, now) {
  const out = {};
  for (const to in sent) {
    const b = bookOf(to),
      g = { ...was?.[to] };
    if (b) {
      const page = today(b, now).gets;
      for (const k of ALL) {
        const kind = k === 'solc' ? 'solc' : 'goods',
          n = Math.min(pos((sent[to][k] || 0) - (g[k] || 0)), pos(DAY.gets[kind] - (page[kind] || 0)));
        if (!n) continue;
        g[k] = (g[k] || 0) + n;
        page[kind] = (page[kind] || 0) + n;
        b.o ??= {};
        b.o[k] = Math.min(1e5, pos(b.o[k]) + n);
      }
    }
    if (Object.keys(g).length) out[to] = g;
  }
  return out;
}
