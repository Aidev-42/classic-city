/* ================= Coins from the launchpad: one billion units, all in the pool, liquidity locked for good ================= */
const BIL = 1e9,
  me1 = () => N.uid || 'me',
  coinsAll = () =>
    [
      ...others()
        .filter(p => p.tk)
        .map(p => ({ id: p.id, by: p.n, ...p.tk })),
      ...(G.tk ? [{ id: me1(), by: G.name, ...G.tk }] : []),
    ].sort((a, b) => a.t - b.t);
function poolOf(c) {
  let s = c.s,
    k = BIL;
  for (const t of [G.tt[c.id], ...others().map(p => p.tt[c.id])])
    if (t) {
      s += t[0];
      k += t[1];
    }
  return [Math.max(c.s * 0.02, s), Math.max(1e3, k)];
}
const pools = () => coinsAll().reduce((a, c) => a + poolOf(c)[0], 0),
  myCoin = id => Math.max(0, -(G.tt[id]?.[1] || 0)),
  buyCoin = (c, x) => {
    const [s, k] = poolOf(c);
    return k - (s * k) / (s + x * 0.99);
  },
  sellCoin = (c, n) => {
    const [s, k] = poolOf(c);
    return (s - (s * k) / (k + n)) * 0.99;
  };
function tradeCoin(c, x) {
  const t = G.tt[c.id] || (G.tt[c.id] = [0, 0]);
  if (x > 0) {
    if (G.res.solc < x) return;
    const o = buyCoin(c, x);
    G.res.solc -= x;
    logged('solc', -x, `for ${c.n} coins`);
    t[0] += x;
    t[1] -= o;
    entry(`buy ${c.n} for ${x}`);
    tick('trade', 10);
  } else {
    const n = myCoin(c.id) * -x,
      o = sellCoin(c, n);
    if (!(n > 0 && o > 0) || !mayEarn('coin', Math.max(0, o - Math.max(0, t[0])))) return;
    t[0] -= o;
    t[1] += n;
    gain1('solc', o, `for ${c.n} coins you sold`);
    entry(`sell ${c.n} for ${o.toFixed(2)}`);
    tick('trade', 10);
  }
  pubT = Math.min(pubT, 1);
  save();
  tradeUI();
}
function mintCoin(n) {
  n = n
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  if (n.length < 2) return nope('Pick a name', '2 to 8 letters or numbers.');
  if (coinsAll().some(c => c.n === n)) return nope('Taken', 'A coin with this name is already on the market.');
  if (G.tk || G.res.solc < 100) return;
  G.res.solc -= 100;
  logged('solc', -100, `to launch ${n}`);
  G.tk = { n, t: Date.now(), s: 100 };
  launchT = 69;
  entry(`launch coin ${n}`);
  xp(60);
  shutAll();
  sfx.build();
  say(`${n} is live`, 'One billion units, all in the pool. The liquidity is locked for good.', 5);
  pubT = 1;
  save();
}
