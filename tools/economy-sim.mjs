// The same formulas as the game, for a whole world over a long time. Takes about two minutes.
// Change the last line to try other numbers of cities, days, savers (frugal) or the hour at which a newcomer joins.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../game/src/18-economy-model.js', import.meta.url), 'utf8');
const { EC, circuit, throttle, stakeYield, aided, aid, awayMost } = new Function(
  src + ';return{EC,circuit,throttle,stakeYield,aided,aid,awayMost}',
)();
const SUPPLY = 1e7;
export function world(N, hours, { active = 0.35, frugal = 0, join = 0 } = {}) {
  let R = SUPPLY;
  const mk = i => ({
      pop: 6,
      hh: 0,
      purse: 0,
      st: 0,
      lv: 3,
      q: 0.3 + (0.7 * ((i * 37) % 100)) / 100,
      fr: ((i * 13) % 100) / 100 < frugal ? 1 : 0,
      born: 0,
    }),
    C = Array.from({ length: N }, (_, i) => mk(i)),
    log = [],
    dt = 30;
  let emT = 0,
    lkT = 0,
    h = 0,
    day = 0,
    newbie = null;
  const H = c => c.hh + c.purse + c.st;
  for (let s = 0; s < hours * 3600; s += dt) {
    const on = i => (i * 0.618 + s / 86400) % 1 < active;
    if (join && s === join * 3600) {
      newbie = mk(70);
      newbie.born = s;
      newbie.nb = 1;
      C.push(newbie);
    }
    let want = 0,
      n = 0;
    C.forEach((c, i) => {
      if (c.nb || on(i)) {
        want += aided(c.pop) * aid(H(c)) * EC.basic * 1.2;
        n++;
      }
    });
    const fl = throttle(R, want);
    C.forEach((c, i) => {
      if (!(c.nb || on(i))) return void (c.off = true);
      if (c.off) {
        // coming back: what the city earned meanwhile, the order of the day (60), and everybody finishes
        // all goals: three a day (160 together) and three a week (360, so 51 a day)
        const x = Math.min((c.till || 0) * 28800, awayMost(H(c), fl)) + (60 + 160 + 51) * fl * (0.25 + 0.75 * aid(H(c)));
        c.off = false;
        c.purse += x;
        R -= x;
      }
      const jobs = c.pop * 0.5 * c.q,
        f = circuit({
          hh: c.hh,
          pop: c.pop,
          hold: H(c),
          food: c.pop * 1.1 * c.q,
          shop: c.pop * c.q,
          fun: c.pop * c.q * 0.7,
          mood: 40 + 50 * c.q,
          net: 0.95,
          live: c.pop > 30,
          perk: 1.2,
          fl,
        }),
        k = dt;
      const sp = Math.min(c.hh + f.basic * k, f.spend * k),
        r = f.spend > 0 ? sp / (f.spend * k) : 0;
      c.hh += f.basic * k - sp;
      R -= f.basic * k;
      emT += f.basic * k;
      const till = (f.rent + f.food + f.shop + f.fun + f.fee * 0.5) * k * r,
        lk = (f.leak + f.fee * 0.5) * k * r;
      R += lk;
      lkT += lk;
      c.purse += till;
      c.till = till / k;
      const due = Math.min((jobs * EC.wage + c.lv * EC.keep) * k, c.purse),
        mat = (due * c.lv * EC.keep * 0.5) / (jobs * EC.wage + c.lv * EC.keep);
      c.purse -= due;
      c.hh += due - mat;
      R += mat;
      lkT += mat;
      // goods sold on the shared market, contracts and restarts
      const m = (0.47 / Math.max(1, n)) * k * (c.pop > 30 ? 1 : 0.3),
        g = (0.02 + 0.017) * k * aid(H(c));
      c.purse += m + g;
      R -= m + g;
      // most players build with what they have, frugal ones only save
      if (c.purse > 60 + c.pop * 2 && !(c.fr && c.pop > 80)) {
        const x = c.purse * 0.7;
        if (c.pop < 170 * (0.4 + c.q)) {
          c.pop += x / (14 + c.pop * 0.3);
          c.lv += x / (25 + c.lv * 1.5);
          c.purse -= x;
          c.hh += x * EC.build;
          R += x * (1 - EC.build);
        }
      }
      if (c.purse > 400) {
        const x = (c.purse - 400) * 0.02;
        c.purse -= x;
        c.st += x;
      }
    });
    if (s / 640 >= day) {
      day++;
      const T = C.reduce((a, c) => a + c.st, 0),
        y = stakeYield(R, T);
      C.forEach((c, i) => {
        if (c.nb || on(i)) {
          const r = c.st * y * 0.95;
          c.st += r;
          R -= r;
        }
      });
    }
    if (newbie && !newbie.t30 && newbie.pop >= 30) newbie.t30 = (s - newbie.born) / 60;
    if (newbie && !newbie.t90 && newbie.pop >= 90) newbie.t90 = (s - newbie.born) / 60;
    if (s / 3600 >= h || s + dt >= hours * 3600) {
      h += hours / 6;
      const a = C.map(H).sort((a, b) => a - b),
        held = a.reduce((x, y) => x + y, 0);
      log.push({
        day: +(s / 86400).toFixed(1),
        reserve: Math.round(R),
        held: Math.round(held),
        sum: Math.round(R + held),
        support: +fl.toFixed(3),
        people: Math.round(C.reduce((a, c) => a + c.pop, 0) / C.length),
        middle: Math.round(a[a.length >> 1]),
        richest: Math.round(a.at(-1)),
      });
    }
  }
  return { log, emT, lkT, newbie };
}
for (const [n, d, o] of [
  [1, 30, {}],
  [20, 180, { frugal: 0.3, join: 170 * 24 }],
  [300, 180, { frugal: 0.3, join: 170 * 24 }],
  [1500, 60, { frugal: 0.3, join: 50 * 24 }],
]) {
  const r = world(n, d * 24, o);
  console.log(
    `\n${n} cities, ${d} days: support paid ${(r.emT / 1e6).toFixed(2)}M, back to the reserve ${(r.lkT / 1e6).toFixed(2)}M${r.newbie ? `. A newcomer reaches 30 people after ${r.newbie.t30?.toFixed(0)} min, 90 after ${r.newbie.t90?.toFixed(0)}` : ''}`,
  );
  console.table(r.log);
}
