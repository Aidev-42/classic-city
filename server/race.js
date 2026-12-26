// The slot race. The server uses its own clock for every lap: the browser only says "I am at the next gate".
// The gates are the same as in game/src/03-world.js.
// prettier-ignore
export const TRACK = [[-10, -34], [-45, -48], [-85, -46], [-120, -34], [-128, -10], [-112, 8], [-84, -2], [-66, -26], [-44, -14], [-38, 9], [-28, 21], [0, 33], [29, 22], [31, -6], [22, -30]];
const WEEK = 604_800_000,
  TOP = 36, // metres a second. A kart with a push does 34
  NEAR = 16; // where the player seems to be may be a moment old
export const week = (now = Date.now()) => Math.floor(now / WEEK);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/* r is the race of one connection, at is where that player is on Genesis: {x, z}, or nothing when away */
export function race(r, m, at, now = Date.now()) {
  if (m.s === 'go') return at ? { race: { s: 'ready', t: now } } : { err: 'Go to Genesis first.' };
  if (!r) return { err: 'Start again.' };
  if (!at) return { err: 'You left Genesis.' };
  const here = i => dist([at.x, at.z], TRACK[i]) < NEAR;
  if (m.s === 'off') {
    if (r.s !== 'ready' || now - r.t < 2500) return { err: 'You started too early.' };
    if (!here(0)) return { err: 'You were not at the start line.' };
    return { race: { s: 'on', t: now, way: 0, n: 1 } };
  }
  if (r.s !== 'on') return { err: 'You started too early.' };
  const i = m.s === 'end' ? 0 : r.n;
  if (m.s === 'end' ? r.n !== TRACK.length : m.s !== 'gate' || m.i !== r.n || r.n >= TRACK.length) return { err: 'You missed a gate.' };
  // Counted from the start, not from the last gate: on a slow connection messages come late and then all at once.
  // A gate has a radius of 6.6 metres, so the shortest way through is a little shorter than from middle to middle.
  const way = r.way + Math.max(0, dist(TRACK[r.n - 1], TRACK[i]) - 13.2);
  if (!here(i) || now - r.t < (way / TOP) * 1000 - 250) return { err: 'That was faster than a kart can drive.' };
  if (m.s === 'gate') return { race: { ...r, way, n: r.n + 1 } };
  const took = now - r.t;
  if (took > 125_000) return { err: 'It took more than two minutes.' };
  if (took < 13_000 || !Number.isFinite(m.ms)) return { err: 'That was faster than a kart can drive.' };
  if (Math.abs(m.ms - took) > 3000) return { err: 'Your connection was too slow to time this lap.' };
  // the browser is more exact, but it may only be a quarter of a second better than the server's own clock
  return { ms: Math.round(Math.max(m.ms, took - 250)) };
}

/* ---------- racing side by side ----------
   One player calls a race, and whoever stands at the start line when the time is up drives with the others.
   `send` tells one racer something, `where` says where on Genesis somebody is. */
export const WAIT = 20_000;
export function grid(send, where) {
  const open = () => heats.find(h => !h.on && h.at - Date.now() > 1500),
    heats = [];
  const tell = h => {
    const who = [...h.who].map(([w, q]) => ({ id: w.id, n: q.n, g: q.g, ms: q.ms, out: q.out }));
    for (const w of h.who.keys()) send(w, { t: 'heat', in: h.at - Date.now(), on: h.on, who });
  };
  const of = w => heats.find(h => h.who.has(w));
  function go(h) {
    h.on = true;
    for (const [w, q] of h.who) {
      const at = where(w);
      if (at && dist([at.x, at.z], TRACK[0]) < 20) w.race = { s: 'on', t: h.at, way: 0, n: 1 };
      else q.out = true;
    }
    tell(h);
    setTimeout(() => heats.splice(heats.indexOf(h), 1), 130_000).unref?.();
  }
  return {
    /* returns the milliseconds until the start, and whether this player called the race */
    join(w, n) {
      const mine = of(w);
      if (mine && !mine.on) return { in: mine.at - Date.now(), i: 0 };
      mine?.who.delete(w);
      let h = open(),
        first = false;
      if (!h) {
        first = true;
        h = { at: Date.now() + WAIT, on: false, who: new Map() };
        heats.push(h);
        setTimeout(go, WAIT, h).unref?.();
      }
      if (h.who.size > 11) return { err: 'This race is full.' };
      h.who.set(w, { n, g: 1, ms: 0, out: false });
      w.race = null;
      tell(h);
      return { in: h.at - Date.now(), first, i: h.who.size - 1 };
    },
    /* after a gate, a finish or a mistake */
    at(w, { g, ms, out }) {
      const h = of(w),
        q = h?.who.get(w);
      if (!q || !h.on) return;
      if (g) q.g = g;
      if (ms) q.ms = ms;
      if (out) q.out = true;
      tell(h);
    },
    leave(w) {
      const h = of(w);
      if (!h) return;
      if (h.on) h.who.get(w).out = true;
      else h.who.delete(w);
      tell(h);
    },
  };
}
