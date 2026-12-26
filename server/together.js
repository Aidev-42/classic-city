// What all players do together: the order of the day, the tower that grows from it, votes for cities,
// and who came by while somebody was away. Everything is counted here, so no browser can add to it by itself.
import { week } from './race.js';
export const DAY = 86_400_000,
  SHARE = 10; // give at least this much and the reward is yours too
const day = now => Math.floor(now / DAY);
const clip = (v, a, b) => Math.max(a, Math.min(b, v));

/* A new order at midnight UTC: wood and stone take turns. The more people played yesterday, the more is needed. */
export function orderOf(world, now = Date.now()) {
  const d = day(now);
  if (world.order?.d === d) return world.order;
  const busy = Object.values(world.players).filter(p => p.b.length && now - p.at < DAY).length;
  world.prev = world.order || null;
  world.order = { d, k: d % 2 ? 'stone' : 'wood', need: clip(busy * 12, 100, 5000), got: 0, who: {}, done: 0 };
  return world.order;
}
/* What somebody gave to Genesis since the last time counts for the order. Returns true when anything changed. */
export function credit(world, id, old, d, now = Date.now()) {
  const o = orderOf(world, now);
  if (!old) return false; // what somebody brings from playing alone was not given today
  const n = (d.give?.[o.k] || 0) - (old.give?.[o.k] || 0);
  if (!(n > 0)) return false;
  o.got += n;
  o.who[id] = (o.who[id] || 0) + n;
  if (!o.done && o.got >= o.need) {
    o.done = now;
    const best = Object.entries(o.who).sort((a, b) => b[1] - a[1]);
    world.tower.push({
      d: o.d,
      k: o.k,
      n: o.need,
      c: best.length,
      by: best.slice(0, 3).map(([i]) => (i === id ? d.n : world.players[i]?.n) || 'Somebody'),
    });
    world.tower = world.tower.slice(-1000);
  }
  return true;
}
export function orderMsg(world, id, now = Date.now()) {
  const { who, ...o } = orderOf(world, now),
    p = world.prev,
    last = world.likes.last;
  return {
    t: 'order',
    o: { ...o, mine: who[id] || 0, c: Object.keys(who).length },
    prev: p?.done && p.who[id] >= SHARE ? { d: p.d } : null,
    tower: { n: world.tower.length, last: world.tower.slice(-12) },
    top: last && world.players[last.id] ? { id: last.id, n: last.n } : null,
  };
}

/* One vote per player, city and week. Last week's first is the city of the week. */
export function likesOf(world, now = Date.now()) {
  const w = week(now),
    l = world.likes;
  if (l.w === w) return l;
  const [first] = Object.entries(l.by || {})
    .map(([id, v]) => [id, Object.keys(v).length])
    .filter(([id]) => world.players[id])
    .sort((a, b) => b[1] - a[1] || world.players[b[0]].pop - world.players[a[0]].pop);
  world.likes = { w, by: {}, last: first ? { w: l.w, id: first[0], n: first[1] } : null };
  return world.likes;
}
/* net is a fingerprint of the connection. A family can vote from one, but nobody makes ten cities to vote for the eleventh */
export function like(world, from, to, there, now = Date.now(), net = '') {
  const l = likesOf(world, now);
  if (from === to) return { err: 'This is your own city.' };
  if (!world.players[to]) return { err: 'This city is gone.' };
  if (!world.players[from]?.b.length) return { err: 'Build your first house, then you can vote.' };
  if (!there) return { err: 'Visit the city first.' };
  const v = (l.by[to] ??= {});
  if (v[from]) return { err: 'You already voted for this city this week.' };
  if (net) {
    if (now - (world.players[from].born || 0) < 600_000) return { err: 'Your city is too young. You can vote after ten minutes.' };
    if (world.books?.[to]?.net === net) return { err: 'You are on the same connection as the owner of this city.' };
    const n = ((l.net ??= {})[to] ??= {});
    if ((n[net] || 0) >= 3) return { err: 'Three votes for this city came from your connection already.' };
    n[net] = (n[net] || 0) + 1;
  }
  v[from] = 1;
  return { n: Object.keys(v).length };
}
export const likes = (world, id, now) => {
  const l = likesOf(world, now);
  return [l.w, Object.keys(l.by[id] || {}).length];
};

/* what the owner hears when coming back */
export function visited(world, owner, from) {
  const who = (world.visits[owner] ??= {});
  if (Object.keys(who).length < 40) who[from] = world.players[from]?.n || 'Somebody new';
}
export function whileAway(world, id) {
  const who = Object.values(world.visits[id] || {});
  delete world.visits[id];
  return { who };
}
