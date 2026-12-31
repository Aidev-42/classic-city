/* ================= The living city ================= */
const cap1k = () => 250 + 250 * G.b.filter(b => b.id === 'store' && done(b)).reduce((a, b) => a + b.lv, 0),
  stCap = b => (b.id === 'wallet' ? 240 : b.id === 'shop' || b.id === 'cafe' || b.id === 'arena' ? 70 : 40) * (has('store') ? 2 : 1) * b.lv,
  near3 = (a, b) => Math.abs(a.i - b.i) <= 3 && Math.abs(a.j - b.j) <= 3;
const rateOf = () => G.b.reduce((a, b) => a + (b.rate || 0), 0) * 60;
let fl = 1,
  gv = 1, // how generous the reserve is towards full purses, see kindness
  flT = 0,
  FW = null,
  EL = null,
  X = { basic: 0, leak: 0, fees: 0, wages: 0, upkeep: 0, build: 0, back: 0, grant: 0, t: 0 },
  OWE = { r: 0, t: 0, said: -1e9 }; // wages and repairs that nobody could pay, a second, and for how long already
const flow = () => fl,
  perkAll = () => perk() * (final1() ? 1.1 : 1) * (lawOf('mix') === 1 ? 1.2 : lawOf('mix') === 2 ? 0.85 : 1),
  askRate = () => aided(city.pop, gv) * aid(holdings(), gv, city.pop) * EC.basic * perkAll() + (has('faucet') ? 0.1 : 0),
  rawRate = () => askRate() * 60;
/* money from the reserve: thin purses get all of it, full ones less */
const grant = (n, why = 'from the reserve') => {
  const g = Math.round(n * rewardPart(holdings(), gv, city.pop) * 10) / 10;
  G.res.solc += g;
  G.total += g;
  X.grant += g;
  logged('solc', g, why);
  return g;
};
/* what you spend on buildings and tools pays the builders, who live in your city */
const paid = n => {
  const h = city.pop ? n * EC.build : 0;
  G.hh += h;
  X.build += h;
  X.back += n - h;
};
/* a workplace that can make nothing: the stock is full, or something is missing. Its people go home, and nobody pays them */
const idle = b => {
  const q = TYPE[b.id];
  if (!q.out) return '';
  const lim = cap1k();
  if (Object.keys(q.out).every(k => G.res[k] >= lim - 0.01)) return 'full';
  return q.use && Object.keys(q.use).some(k => G.res[k] < 0.01) ? 'empty' : '';
};
/* who sells what, worked out once a second */
function lists() {
  const L = { rent: [], food: [], shop: [], fun: [] },
    w = [];
  let shop = 0,
    fun = 0;
  const rp = G.b.filter(b => b.id === 'rpc' && live(b));
  for (const b of G.b) {
    if (!up1(b)) continue;
    const q = TYPE[b.id],
      l = lvl(b),
      bo = b.bo > 0 ? 2 : 1;
    if (q.pop && b.pop) L.rent.push([b, b.pop * (rp.some(r => near3(r, b)) ? 1.15 : 1) * (1 + 0.07 * (b.co || 0))]);
    if (q.food) L.food.push([b, q.food * l]);
    const s = (SELLS[b.id] || 0) * l * bo * (b.pr === 1 ? 0.8 : b.pr === -1 ? 1.15 : 1);
    if (s) {
      shop += s;
      L.shop.push([b, s * (b.pr === 1 ? 1.3 : b.pr === -1 ? 0.85 : 1)]);
    }
    const f = (FUNS[b.id] || 0) * l * bo * (b.id === 'launch' && !G.tk ? 0 : 1);
    if (f) {
      fun += f;
      L.fun.push([b, f]);
    }
    if (q.good) fun += 4 * l;
    b.nap = idle(b);
    if (q.w && !b.nap) w.push([b, q.w * l]);
  }
  // trees and parks are nice to look at, but somebody has to sell something, or the money is spent elsewhere
  if (!L.fun.length) fun = 0;
  for (const k in L) L[k].s = L[k].reduce((a, q) => a + q[1], 0) || 1;
  EL = { L, w, shop, fun };
}
/* unpaid wages keep a city small: people get less, spend less, and the tills stay empty. Say so, but not for a few coins,
   and not to a small city that has just spent its last SOLC on a building */
function owing(n, dt) {
  OWE.r += (n - OWE.r) * Math.min(1, dt / 4);
  OWE.t = OWE.r * 60 > 5 ? OWE.t + dt : 0;
  if (OWE.t > 20 && city.pop > 30 && t - OWE.said > 900 && play && home() && !IN) {
    OWE.said = t;
    say('Not everybody gets paid', `Your tills and your purse are empty. ${touch ? 'Tap your SOLC' : 'Press I'} to see what to do.`, 6);
  }
}
/* enough for ten minutes, in round numbers. n is what is missing a minute */
const tideOver = n => Math.min(Math.floor(G.staked || 0), Math.ceil(n / 10) * 100);
function economy(dt) {
  fairTick(dt);
  if ((flT -= dt) <= 0) {
    flT = 1;
    const r = treasury(),
      now = Date.now();
    gv = kindness(r / SUPPLY);
    // only cities that somebody plays right now ask for support
    fl = throttle(r, others().reduce((a, p) => a + (p.at && now - p.at > 3_600_000 ? 0 : p.rate), 0) / 60 + askRate());
    lists();
    lpTick();
  }
  if (!EL) lists();
  const bo = boost1(),
    lim = cap1k(),
    pop = city.pop;
  for (const b of G.b) {
    if (b.bo > 0) b.bo -= dt;
    if (b.t > 0) {
      let s = 1;
      if (home()) {
        if (Math.hypot(b.x - P.p.x, b.z - P.p.z) < 9) s += 2;
        for (const a of AV.values()) if (Math.hypot(b.x - a.p.x, b.z - a.p.z) < 9) s += 1;
      }
      b.t -= dt * s;
      if (b.t <= 0) {
        finish(b);
        lists();
      }
    }
    b.rate = 0;
  }
  // people: support comes in, spending goes out
  FW = circuit({
    hh: G.hh,
    pop,
    hold: holdings(),
    food: EL.L.food.length ? city.food : 0,
    shop: EL.shop,
    fun: EL.fun,
    mood: city.mood,
    net: netF(),
    live: NW.vals.length > 0,
    perk: perkAll(),
    fl,
    g: gv,
  });
  const slow = easy();
  FW.basic *= slow;
  const basic = FW.basic * dt,
    sp = Math.min(G.hh + basic, FW.spend * dt),
    r = FW.spend > 1e-9 ? sp / FW.spend : 0;
  G.hh += basic - sp;
  X.basic += basic;
  for (const k of ['rent', 'food', 'shop', 'fun']) {
    const L = EL.L[k],
      x = FW[k] * r;
    if (!L.length) {
      G.hh += 0;
      X.leak += x;
      continue;
    }
    for (const [b, w] of L) {
      const y = (x * w) / L.s,
        put = Math.min(y, Math.max(0, stCap(b) - b.st));
      b.st += put;
      b.rate += y / dt;
      G.hh += y - put;
    }
  }
  NW.pot += FW.fee * r;
  X.fees += FW.fee * r;
  X.leak += FW.leak * r;
  // Wages and repairs: each building pays out of its own till. What is missing comes out of the tills of the others,
  // and only when all of them are empty out of your purse. While the city takes it slow, everybody works less and costs less.
  const ef = city.eff;
  let open1 = 0; // what the own till could not pay
  for (const [b, w] of EL.w) {
    const full = w * ef * EC.wage * dt * slow,
      a = Math.min(full, b.st);
    b.st -= a;
    open1 += b.due = full - a;
    b.full = full;
    X.wages += full;
    G.hh += full;
  }
  let fix1 = 0;
  const lp = localPart(holdings(), gv, pop);
  for (const b of G.b) {
    if (TYPE[b.id].g === 'deco' || !up1(b)) continue;
    const full = keepOf(lvl(b)) * dt * slow,
      a = Math.min(full, b.st);
    b.st -= a;
    fix1 += full - a;
    X.upkeep += full;
    X.back += full * (1 - lp);
    G.hh += full * lp;
  }
  {
    const all = open1 + fix1,
      tills = all > 0 ? G.b.reduce((a, b) => a + b.st, 0) : 0,
      last = lastCoins(pop),
      mine = all > tills ? Math.min(tills * OWNER, Math.max(0, last - G.res.solc)) : 0,
      a = Math.min(all, tills - mine);
    if (a + mine > 0) for (const b of G.b) b.st *= 1 - (a + mine) / tills;
    G.res.solc += mine;
    G.total += mine;
    // repairs leave you the last five coins, wages do not. In a large city both leave you a little more
    const rest = all - a,
      w = rest * (all ? open1 / all : 0),
      c = Math.min(w, Math.max(0, G.res.solc - last)),
      e = Math.min(rest - w, Math.max(0, G.res.solc - c - Math.max(5, last))),
      short = w - c,
      left = rest - w - e;
    G.res.solc -= c + e;
    RUN.pay += c + e;
    G.hh -= short + left * lp;
    X.wages -= short;
    X.upkeep -= left;
    X.back -= left * (1 - lp);
    owing((short + left) / dt, dt);
    for (const [b] of EL.w) {
      const k = b.full > 0 && open1 > 0 ? 1 - (b.due * (short / open1)) / b.full : 1;
      b.ok = (b.ok ?? 1) + (k - (b.ok ?? 1)) * Math.min(1, dt);
    }
  }
  if (has('faucet'))
    for (const b of G.b)
      if (b.id === 'faucet') {
        const y = 0.1 * slow * fl * b.lv * aid(holdings(), gv, city.pop) * dt,
          put = Math.min(y, Math.max(0, stCap(b) - b.st));
        b.st += put;
        b.rate += y / dt;
        X.basic += put;
      }
  for (const b of G.b) {
    const q = TYPE[b.id];
    if (!q.out || b.nap || (b.t > 0 && b.lv < 2)) continue;
    for (const k in q.out) {
      let n = ((q.out[k] * b.lv) / 60) * dt * ef * city.pw * bo * (b.ok ?? 1) * (b.bo > 0 ? 2 : 1) * slow;
      if (q.use)
        for (const u in q.use) {
          const w = (n / q.out[k]) * q.use[u];
          if (G.res[u] < w) {
            n = 0;
            break;
          }
          G.res[u] -= w;
        }
      if (G.res[k] < lim) {
        G.res[k] += n;
        RUN.make[k] = (RUN.make[k] || 0) + n;
      }
    }
  }
  const wl = G.b.filter(b => b.id === 'wallet' && done(b));
  for (const w of wl)
    for (const b of G.b)
      if (b !== w && b.st >= 0.5 && b.id !== 'wallet' && w.st < stCap(w) && near3(w, b)) {
        const x = Math.min(b.st, dt * 4, stCap(w) - w.st);
        b.st -= x;
        w.st += x;
      }
  X.t += dt;
  if (X.t > 60) {
    for (const k in X) X[k] *= 0.5;
  }
  if (launchT > 0 && (launchT += dt) > 76) launchT = 0;
  netTick(dt);
  const e = wDay();
  if (e !== G.ep) {
    G.ep = e;
    const r = stakeDay();
    entry('day ' + e);
    if (G.fe && G.fe < e) {
      G.fe = 0;
      G.fm = 0;
    }
    say(`Day ${e}`, r > 0 ? `Your stake earned ${r.toFixed(2)} SOLC.` : 'A new day on the chain.', 3);
    flT = 0;
  }
}
