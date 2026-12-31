// The same formulas as the game, for a whole world over a long time. Takes a few minutes.
//   node tools/economy-sim.mjs                       the usual worlds
//   node tools/economy-sim.mjs 10000 60 0.35 0 30 170    cities, days, part of the day they are played, part of them that
//                                                    stops after some days, days until everybody has joined,
//                                                    and how many people live in an ordinary large city
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../game/src/18-economy-model.js', import.meta.url), 'utf8');
const { EC, keepOf, localPart, circuit, throttle, stakeYield, aided, aid, awayMost, kindness, rewardPart } = new Function(
  src + ';return{EC,keepOf,localPart,circuit,throttle,stakeYield,aided,aid,awayMost,kindness,rewardPart}',
)();
const SUPPLY = 1e7,
  DAY = 86_400,
  dt = 60;
const H = c => c.hh + c.purse + c.st;
export function world(N, days, { active = 0.35, frugal = 0.3, quit = 0, joined = 1, most = 170 } = {}, show = () => {}) {
  let R = SUPPLY, // what no city that is awake has in its hands
    want = 0,
    playing = 1,
    lowest = 1;
  const C = Array.from({ length: N }, (_, i) => {
    const born = (joined * DAY * i) / N;
    return {
      pop: 6,
      hh: 0,
      purse: 0,
      st: 0,
      lv: 3,
      q: 0.3 + (0.7 * ((i * 37) % 100)) / 100, // how well it is built
      fr: ((i * 13) % 100) / 100 < frugal, // stops building and only saves
      ph: (i * 0.618) % 1,
      born,
      end: ((i * 71) % 100) / 100 < quit ? born + DAY * (1 + ((i * 29) % 10)) : Infinity,
      last: born,
      off: true,
      till: 0,
      t30: 0,
    };
  });
  const steps = Math.round((days * DAY) / dt);
  for (let n = 0; n < steps; n++) {
    const s = n * dt,
      g = kindness(R / SUPPLY),
      fl = throttle(Math.max(0, R), want),
      stakes = Math.floor(s / 640) > Math.floor((s - dt) / 640);
    lowest = Math.min(lowest, R / SUPPLY);
    let on = 0,
      staked = 0;
    if (n % 60 === 0)
      for (const c of C)
        if (!c.asleep && s - c.last > 14 * DAY) {
          c.asleep = true; // lent to the reserve
          R += H(c);
        }
    if (stakes) for (const c of C) staked += c.st;
    want = 0;
    const y = stakes ? stakeYield(R, staked) : 0;
    for (const c of C) {
      if (s < c.born || s > c.end) continue;
      if (s - c.born > 7200 && (c.ph + s / DAY) % 1 > active) {
        c.off = true;
        continue;
      }
      on++;
      c.last = s;
      if (c.off) {
        // coming back: what the city earned meanwhile, the order of the day (60), and everybody finishes
        // all goals: three a day (160 together) and three a week (360, so 51 a day)
        const x = c.till ? Math.min(c.till * 28800, awayMost(H(c), fl, g, c.pop)) + 271 * fl * rewardPart(H(c), g, c.pop) : 0;
        c.off = false;
        c.purse += x;
        R -= x;
      }
      const hold = H(c),
        jobs = c.pop * 0.5 * c.q,
        f = circuit({
          hh: c.hh,
          pop: c.pop,
          hold,
          food: c.pop * 1.1 * c.q,
          shop: c.pop * c.q,
          fun: c.pop * c.q * 0.7,
          mood: 40 + 50 * c.q,
          net: 0.95,
          live: c.pop > 30,
          perk: 1.2,
          fl,
          g,
        });
      want += aided(c.pop, g) * aid(hold, g, c.pop) * EC.basic * 1.2;
      const sp = Math.min(c.hh + f.basic * dt, f.spend * dt),
        r = f.spend > 0 ? sp / f.spend : 0,
        till = (f.rent + f.food + f.shop + f.fun + f.fee * 0.5) * r;
      c.hh += f.basic * dt - sp;
      c.purse += till;
      c.till = till / dt;
      const fix = (c.lv / 2) * keepOf(2),
        all = jobs * EC.wage + fix,
        due = Math.min(all * dt, c.purse),
        out = ((due * fix) / all) * (1 - localPart(hold, g, c.pop));
      c.purse -= due;
      c.hh += due - out;
      // goods sold on the shared market, contracts and restarts
      const m = (0.47 / playing) * dt * (c.pop > 30 ? 1 : 0.3) + 0.037 * dt * aid(hold, g, c.pop);
      c.purse += m;
      R += (f.leak + f.fee * 0.5) * r + out - f.basic * dt - m;
      // most players build with what they have, frugal ones only save
      if (c.purse > 60 + c.pop * 2 && !(c.fr && c.pop > 80) && c.pop < most * (0.4 + c.q)) {
        const x = c.purse * 0.7;
        c.pop += x / (14 + c.pop * 0.3);
        c.lv += x / (25 + c.lv * 1.5);
        c.purse -= x;
        c.hh += x * EC.build;
        R += x * (1 - EC.build);
      }
      if (c.purse > 400) {
        const x = (c.purse - 400) * 0.02;
        c.purse -= x;
        c.st += x;
      }
      if (stakes) {
        const v = c.st * y * 0.95;
        c.st += v;
        R -= v;
      }
      if (!c.t30 && c.pop >= 30) c.t30 = (s - c.born) / 60;
    }
    playing = Math.max(1, on);
    if ((n + 1) % Math.floor(steps / 6) === 0) {
      const awake = C.filter(c => s >= c.born && s <= c.end),
        a = awake.map(H).sort((p, q) => p - q),
        held = C.reduce((p, c) => p + (c.asleep ? 0 : H(c)), 0),
        fresh = C.filter(c => c.t30 && c.born > s - (days * DAY) / 6);
      show({
        day: Math.round(s / DAY),
        cities: C.filter(c => s >= c.born).length,
        played: awake.length,
        online: on,
        reserve: `${((R / SUPPLY) * 100).toFixed(1)}%`,
        sum: Math.round(R + held),
        support: `${Math.round(fl * 100)}%`,
        middle: Math.round(a[a.length >> 1] || 0),
        richest: Math.round(a.at(-1) || 0),
        'minutes to 30 people': fresh.length ? Math.round(fresh.reduce((p, c) => p + c.t30, 0) / fresh.length) : '',
      });
    }
  }
  return { lowest };
}
const [n, d, active, quit, joined, most] = process.argv.slice(2).map(Number);
for (const [N, days, o] of n
  ? [[n, d || 30, { active: active || 0.35, quit: quit || 0, joined: joined || 1, most: most || 170 }]]
  : [
      [65, 60, {}],
      [1500, 60, { joined: 40 }],
      [10_000, 60, { joined: 40 }],
      [20_000, 180, { active: 0.08, quit: 0.8, joined: 160 }],
    ]) {
  console.log(
    `\n${N} cities, ${days} days, played ${Math.round((o.active || 0.35) * 24)} hours a day, ${Math.round((o.quit || 0) * 100)}% stop`,
  );
  const rows = [],
    r = world(N, days, o, q => rows.push(q));
  console.table(rows);
  console.log(`The reserve never held less than ${(r.lowest * 100).toFixed(1)}%.`);
}
