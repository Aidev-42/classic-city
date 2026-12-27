// The season: one week in which every player collects points for coming back and playing, never for having much.
// Only what this server saw with its own eyes counts, and every day has an end, so nobody gets ahead by never sleeping.
// The first three of a week get a badge. There is nothing to win that has a value.
import { week } from './race.js';
import { SHARE } from './together.js';

export const PTS = { play: 20, tower: 15, lap: 10, meet: 30, clock: 10, vote: 5, votes: 50, fast: [60, 40, 25, 15, 10] },
  RULES = {
    play: 15, // minutes of moving that make a day of play
    meet: 10, // minutes on Genesis during the meeting
  };
const DAY = 86_400_000,
  WEEK = 7 * DAY;
export const dayOf = now => Math.floor(now / DAY);
/* everybody meets on Genesis once a week: Sunday, 20:00 to 21:00 UTC. Weeks begin on Thursday, so that is day 3 */
export const meeting = w => [w * WEEK + 3 * DAY + 20 * 3_600_000, w * WEEK + 3 * DAY + 21 * 3_600_000];
export const endOf = w => (w + 1) * WEEK;

const empty = w => ({ w, by: {} });
/* the season of this week. When a week is over, the last one is closed first */
export function seasonOf(world, now = Date.now()) {
  const w = week(now),
    s = world.season;
  if (s?.w === w) return s;
  if (s) closeSeason(world, s);
  return (world.season = empty(w));
}
const mine = (s, id) => (s.by[id] ??= { d: {}, m: 0, v: 0, r: 0, t: 0 });
const page = (q, now) => (q.d[dayOf(now)] ??= { p: 0, o: 0, l: 0 });

/* ---------- what counts ---------- */
/* somebody moved for so many seconds. Returns true when that brought points */
export function played(world, id, sec, onGenesis, now = Date.now()) {
  const s = seasonOf(world, now),
    q = mine(s, id),
    d = page(q, now),
    was = d.p >= RULES.play * 60;
  d.p += sec;
  let got = !was && d.p >= RULES.play * 60;
  const [a, b] = meeting(s.w);
  if (onGenesis && now >= a && now < b) {
    const m = q.m >= RULES.meet * 60;
    q.m += sec;
    if (!m && q.m >= RULES.meet * 60) got = true;
  }
  if (got) q.t = now;
  return got;
}
/* somebody gave to the order of the day. Enough for a share is enough for the points */
export function gave(world, id, n, now = Date.now()) {
  if (!(n >= SHARE)) return false;
  const q = mine(seasonOf(world, now), id),
    d = page(q, now);
  if (d.o) return false;
  d.o = 1;
  q.t = now;
  return true;
}
export function lapped(world, id, ms, now = Date.now()) {
  const q = mine(seasonOf(world, now), id),
    d = page(q, now),
    first = !d.l;
  d.l = 1;
  if (first || !q.r || ms < q.r) q.t = now;
  if (!q.r || ms < q.r) q.r = ms;
  return first;
}
/* somebody made a piece of the Long Clock again and it was right */
export function proved(world, id, now = Date.now()) {
  const q = mine(seasonOf(world, now), id),
    d = page(q, now);
  if (d.c) return false;
  d.c = 1;
  q.t = now;
  return true;
}
export function voted(world, id, n, now = Date.now()) {
  const q = mine(seasonOf(world, now), id);
  if (n * PTS.vote <= PTS.votes) q.t = now;
  q.v = n;
}

/* ---------- the table ---------- */
export function score(q, place = -1) {
  const d = Object.values(q.d),
    days = d.filter(x => x.p >= RULES.play * 60).length,
    o = {
      days,
      play: days * PTS.play,
      tower: d.filter(x => x.o).length * PTS.tower,
      lap: d.filter(x => x.l).length * PTS.lap,
      meet: q.m >= RULES.meet * 60 ? PTS.meet : 0,
      clock: d.filter(x => x.c).length * PTS.clock,
      vote: Math.min(PTS.votes, q.v * PTS.vote),
      fast: place >= 0 ? PTS.fast[place] || 0 : 0,
    };
  o.sum = o.play + o.tower + o.lap + o.meet + o.clock + o.vote + o.fast;
  return o;
}
/* everybody with points, best first. Who had the same points earlier stands higher */
export function table(world, s = world.season) {
  const fast = Object.entries(s.by)
    .filter(([id, q]) => q.r && world.players[id])
    .sort((a, b) => a[1].r - b[1].r)
    .map(q => q[0]);
  return Object.entries(s.by)
    .filter(([id]) => world.players[id])
    .map(([id, q]) => ({ id, t: q.t, ...score(q, fast.indexOf(id)) }))
    .filter(q => q.sum)
    .sort((a, b) => b.sum - a.sum || a.t - b.t);
}
export function closeSeason(world, s) {
  world.seasons ??= [];
  if (world.seasons.some(q => q.w === s.w)) return;
  const T = table(world, s);
  if (!T.length) return;
  world.seasons.push({
    w: s.w,
    top: T.slice(0, 3).map(q => ({ id: q.id, n: world.players[q.id].n, k: world.players[q.id].k, p: q.sum })),
  });
  world.seasons = world.seasons.slice(-60);
}

/* ---------- what a player sees ---------- */
export function seasonMsg(world, id, now = Date.now()) {
  const s = seasonOf(world, now),
    T = table(world, s),
    i = T.findIndex(q => q.id === id),
    q = s.by[id],
    d = q?.d[dayOf(now)];
  return {
    t: 'season',
    w: s.w,
    end: endOf(s.w),
    meet: meeting(s.w),
    now,
    n: T.length,
    top: T.slice(0, 20).map(q => ({ id: q.id, p: q.sum, d: q.days })),
    me: {
      i,
      ...(i >= 0 ? T[i] : score({ d: {}, m: 0, v: 0 })),
      week: Array.from({ length: 7 }, (_, j) => ((q?.d[s.w * 7 + j]?.p || 0) >= RULES.play * 60 ? 1 : 0)),
      today: [Math.floor((d?.p || 0) / 60), d?.o || 0, d?.l || 0, d?.c || 0],
      met: Math.floor((q?.m || 0) / 60),
      won: (world.seasons || []).some(s => s.top.some(x => x.id === id)) ? 1 : 0,
      next: i > 0 ? { n: world.players[T[i - 1].id].n, p: T[i - 1].sum - T[i].sum } : null,
    },
    last: (world.seasons || []).slice(-4).reverse(),
  };
}
