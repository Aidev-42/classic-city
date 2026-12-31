// What the server accepts from a player. Everything else is refused.
import { createHash } from 'node:crypto';
import { COST } from './costs.js';
/* ---------- rules for a player's public page ---------- */
export const HEX = /^[0-9a-f]{64}$/,
  RES = ['wood', 'stone', 'crystal', 'chips', 'solc'];
export const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
/* roads, trees and lamps count too, so a grown city needs a lot of room. The game stops at the same number (MOST) */
export const MOST = 600;
const sumRes = g => RES.reduce((a, k) => a + (g?.[k] || 0), 0);
const okRes = g => isObj(g) && Object.entries(g).every(([k, v]) => RES.includes(k) && Number.isFinite(v) && v >= 0 && v <= 1e7);
const grows = (a, b) => RES.every(k => (b?.[k] || 0) >= (a?.[k] || 0));

/* ---------- how much can change in how much time ----------
   The economy runs in the player's browser. So the server asks one question: could this city have earned that much?
   Every limit is a bucket. It holds a certain amount for busy moments, and fills up again minute by minute. */
const HOMES = { house: 4, rows: 9, tower: 20 },
  LEVEL = [0, 1, 1.9, 3, 4.6],
  DECOR = new Set(['road', 'trees', 'garden', 'lamp', 'flag']);
/* the most people these homes can hold, with the best neighbours */
export const mostPeople = b => b.reduce((a, [id, , , l]) => a + (HOMES[id] ? Math.max(1, Math.round(HOMES[id] * LEVEL[l] * 2.12)) : 0), 0);
/* the support for this many people, and how much less of it a full purse gets: a large city may hold more.
   The same numbers as aided, sizeOf and aid in game/src/18-economy-model.js. g is how generous the reserve is */
const spare = g => Math.max(0, Math.min(1, (Math.cbrt(g) - 0.25) / 0.35));
export const support = (people, hold, g = 1) =>
  ((60 * (1 - Math.exp(-people / 60)) + 22 * Math.log(1 + people / 300) + 0.2 * Math.max(0, people - 60) ** 0.86 * spare(g)) * 1.8) /
  (1 + hold / (2500 * (1 + 5 * (1 - Math.exp(-people / 2500))) * g + 400));
/* the most SOLC a minute: support for the people with every bonus there is, a faucet, stake rewards and small jobs */
export const mostIncome = (b, hold) => 40 + support(mostPeople(b), hold) * 2.8 + (b.some(q => q[0] === 'faucet') ? 18 : 0) + hold * 0.0006;
export const levels = b => b.reduce((a, [id, , , l]) => a + (DECOR.has(id) ? 0 : l), 0);
const ROOM = { hold: 2500, give: 3000, gift: 600, fee: 60, hash: 16_000, built: 40 };
export function roomFor(book, old, now) {
  const min = Math.max(0, Math.min(1440, (now - (book.t || old.at || now)) / 60_000)),
    pace = { hold: mostIncome(old.b, old.hold), give: 1200, gift: 300, fee: 60, hash: 69_000, built: 10 },
    r = {};
  for (const k in ROOM) r[k] = (book[k] ?? ROOM[k]) + pace[k] * min;
  return r;
}

/* book is what the server remembers about the pace of this player. It changes only when everything is fine */
// known: the host has let this newcomer in, although the city grew somewhere else
export function checkPlayer(id, d, all, now = Date.now(), book = {}, books = false, known = false) {
  if (!isObj(d)) return 'not an object';
  const old = all[id];
  if (typeof d.n !== 'string' || d.n.length > 16) return 'bad name';
  if (!Number.isInteger(d.k) || d.k < 1 || d.k > 1e5) return 'bad block';
  for (const [o, p] of Object.entries(all)) if (o !== id && p.k === d.k) return 'block taken';
  if (Array.isArray(d.b) && d.b.length > MOST) return `a city has room for ${MOST} things`;
  if (
    !Array.isArray(d.b) ||
    !d.b.every(
      q =>
        Array.isArray(q) &&
        typeof q[0] === 'string' &&
        q[0].length < 12 &&
        Number.isInteger(q[1]) &&
        Number.isInteger(q[2]) &&
        [1, 2, 3, 4].includes(q[3]),
    )
  )
    return 'bad city';
  if (d.b.some(q => !Object.hasOwn(COST, q[0]) || q[3] > COST[q[0]].max) || new Set(d.b.map(q => q[1] * 1000 + q[2])).size < d.b.length)
    return 'bad city';
  // goods in the purse, buildings that are still going up, and all trades so far
  if (d.r != null && !okRes(d.r)) return 'bad goods';
  if (
    d.w != null &&
    !(
      Array.isArray(d.w) &&
      d.w.length <= 60 &&
      d.w.every(
        q =>
          Array.isArray(q) &&
          Object.hasOwn(COST, q[0]) &&
          Number.isInteger(q[1]) &&
          Number.isInteger(q[2]) &&
          Number.isInteger(q[3]) &&
          q[3] >= 1 &&
          q[3] <= COST[q[0]].max,
      )
    )
  )
    return 'bad city';
  if (
    d.tr != null &&
    !(
      isObj(d.tr) &&
      Object.entries(d.tr).every(
        ([k, v]) => RES.includes(k) && Array.isArray(v) && v.length === 4 && v.every(x => Number.isFinite(x) && x >= 0 && x <= 1e9),
      )
    )
  )
    return 'bad trades';
  if (!Number.isInteger(d.len) || d.len < 0 || !Array.isArray(d.hs) || d.hs.length !== Math.min(40, d.len) || !d.hs.every(h => HEX.test(h)))
    return 'bad history';
  if (d.len && d.hs.at(-1) !== d.head) return 'bad head';
  if (!Number.isFinite(d.hold) || d.hold < 0 || d.hold > 1e7) return 'bad balance';
  if (d.hold > (old?.hold || 0) && Object.entries(all).reduce((a, [o, p]) => a + (o === id ? 0 : p.hold || 0), d.hold) > 1e7)
    return 'there is not that much SOLC';
  if (d.pop > Math.max(mostPeople(d.b) + 1, old?.pop || 0)) return 'more people than these homes can hold';
  if (!okRes(d.give || {})) return 'bad gifts to Genesis';
  if (!isObj(d.gift || {}) || !Object.values(d.gift || {}).every(okRes)) return 'bad gifts';
  if (
    !Number.isFinite(d.pn) ||
    d.pn < 0 ||
    !isObj(d.mk || {}) ||
    !Object.entries(d.mk || {}).every(
      ([k, v]) =>
        RES.includes(k) && Array.isArray(v) && v.length === 3 && Math.abs(v[0]) <= 2e4 && Math.abs(v[1]) <= 2e4 && v[2] <= now + 60_000,
    )
  )
    return 'bad trades';
  if (d.tk != null && !(isObj(d.tk) && /^[A-Z0-9]{2,8}$/.test(d.tk.n) && d.tk.s === 100 && Number.isFinite(d.tk.t))) return 'bad coin';
  if (old?.tk && d.tk?.n !== old.tk.n) return 'a coin cannot be changed';
  if (d.tk && !old?.tk && Object.entries(all).some(([i, p]) => i !== id && p.tk?.n === d.tk.n)) return 'this coin name is taken';
  if (
    d.tt != null &&
    !(
      isObj(d.tt) &&
      Object.keys(d.tt).length <= 60 &&
      Object.values(d.tt).every(v => Array.isArray(v) && v.length === 2 && Math.abs(v[0]) <= 1e6 && Math.abs(v[1]) <= 1e9)
    )
  )
    return 'bad trades';
  if (d.dn != null && d.dn !== '' && !/^[a-z][a-z0-9]{2,11}$/.test(d.dn)) return 'bad name';
  if (d.dn && Object.entries(all).some(([i, p]) => i !== id && p.dn === d.dn)) return 'this name is taken';
  if (d.sk != null && !(Number.isFinite(d.sk) && d.sk >= 0 && d.sk <= d.hold + 2)) return 'bad stake';
  if (d.dg != null && !(typeof d.dg === 'string' && d.dg.length <= 80)) return 'bad stake';
  if (d.vo != null && !(isObj(d.vo) && Object.keys(d.vo).length <= 8 && Object.values(d.vo).every(v => [0, 1, 2].includes(v))))
    return 'bad vote';
  if (
    d.lp != null &&
    !(
      isObj(d.lp) &&
      Object.entries(d.lp).every(
        ([k, v]) => RES.includes(k) && Array.isArray(v) && v.length === 2 && v.every(x => Number.isFinite(x) && x >= 0 && x <= 2e4),
      ) &&
      Object.values(d.lp).reduce((a, v) => a + v[0], 0) <= d.hold + 5
    )
  )
    return 'bad pool';
  if (d.fv != null && !(isObj(d.fv) && Object.entries(d.fv).every(([k, v]) => RES.includes(k) && Number.isFinite(v) && v >= 0 && v <= 1e6)))
    return 'bad fees';
  if (
    d.ed != null &&
    !(
      isObj(d.ed) &&
      /^[0-5]{64}$/.test(d.ed.im) &&
      typeof d.ed.n === 'string' &&
      d.ed.n.length <= 20 &&
      Number.isFinite(d.ed.t) &&
      d.ed.p >= 1 &&
      d.ed.p <= 200
    )
  )
    return 'bad art';
  if (d.co != null && !(isObj(d.co) && Object.keys(d.co).length <= 40 && Object.values(d.co).every(Number.isFinite))) return 'bad art';
  const t = d.tail;
  if (
    d.len &&
    !(
      isObj(t) &&
      HEX.test(t.f) &&
      Array.isArray(t.l) &&
      t.l.length &&
      t.l.length <= 6 &&
      t.l.at(-1).h === d.head &&
      t.l.every(
        e =>
          isObj(e) && HEX.test(e.h) && typeof e.w === 'string' && e.w.length <= 120 && Number.isInteger(e.d) && e.d >= 0 && e.d <= 60_400,
      )
    )
  )
    return 'bad Proof of History';
  if (old) {
    // history is append-only: what others have seen can never change
    if (d.len < old.len) return 'history got shorter';
    const add = d.len - old.len;
    if (add < d.hs.length)
      for (let i = 0; i < d.hs.length - add; i++) {
        const was = old.hs[old.hs.length - (d.hs.length - add) + i];
        if (was && was !== d.hs[i]) return 'history was rewritten';
      }
    else if (old.len) return 'too much history at once';
    const room = roomFor(book, old, now),
      use = {};
    use.hash = d.pn - old.pn;
    if (use.hash < 0 || use.hash > room.hash) return 'that many hashes do not fit in that time';
    for (const k in old.fv || {}) if ((d.fv?.[k] || 0) < old.fv[k] - 0.02) return 'fees cannot be taken back';
    use.fee = Math.max(0, ...RES.map(k => (d.fv?.[k] || 0) - (old.fv?.[k] || 0)));
    if (use.fee > room.fee) return 'too many trades at once';
    use.give = sumRes(d.give) - sumRes(old.give);
    if (!grows(old.give, d.give) || use.give > room.give) return 'gifts to Genesis do not add up';
    use.gift = 0;
    let away = (d.give?.solc || 0) - (old.give?.solc || 0); // SOLC that was given away has been earned too
    for (const k in old.gift || {}) if (!grows(old.gift[k], d.gift?.[k])) return 'gifts cannot be taken back';
    for (const k in d.gift || {}) {
      use.gift += sumRes(d.gift[k]) - sumRes(old.gift?.[k]);
      away += (d.gift[k].solc || 0) - (old.gift?.[k]?.solc || 0);
    }
    if (books) use.gift = 0; // they arrive little by little, see deliver in ledger.js
    if (use.gift > room.gift) return 'too many gifts at once';
    use.hold = Math.max(0, d.hold - old.hold + away);
    if (books) use.hold = 0; // ledger.js knows better
    if (use.hold > room.hold) return 'balance grew too fast';
    use.built = Math.max(0, levels(d.b) - levels(old.b));
    if (use.built > room.built) return 'that many buildings do not fit in that time';
    const e = checkHistory(d, old);
    if (e) return e;
    for (const k in ROOM) book[k] = Math.min(Math.max(ROOM[k], book[k] ?? 0), room[k] - use[k]);
    book.t = now;
    return '';
  } else if (!known && (d.hold > 5000 || sumRes(d.give) > 3000 || d.len > 40 || levels(d.b) > 40))
    return 'start here, not with a finished city';
  return checkHistory(d, old);
}

/* ---------- Proof of History ---------- */
const sha = (x, out) => createHash('sha256').update(x).digest(out);
export function spin(h, n) {
  let b = Buffer.from(h, 'hex');
  while (n-- > 0) b = sha(b);
  return b.toString('hex');
}
export const link = (h, e) => sha(spin(h, e.d) + '|' + e.w, 'hex');
/* Repeats the hashing behind the newest entries. A player makes 1,000 hashes a second, so this stays cheap. */
function checkHistory(d, old) {
  if (!d.len || d.head === old?.head) return '';
  let left = 125_000;
  const l = d.tail.l,
    add = d.len - (old?.len || 0),
    from = Math.max(0, l.length - add);
  if (old?.len && add <= l.length && (from ? l[from - 1].h : d.tail.f) !== old.head) return 'history does not continue';
  for (let i = l.length - 1; i >= from && l[i].d <= left; i--) {
    left -= l[i].d;
    if (link(i ? l[i - 1].h : d.tail.f, l[i]) !== l[i].h) return 'the hashes are wrong';
  }
  return '';
}
/* Entries that quote a Solana Classic block must quote a real one. */
export function checkBlocks(d, knows) {
  for (const e of d.tail?.l || []) {
    const m = /^block (\d{1,15}) (\w{32,44})$/.exec(e.w);
    if (m && knows(+m[1], m[2]) === false) return 'that is not a Solana Classic block';
  }
  return '';
}
