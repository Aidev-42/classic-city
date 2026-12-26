/* ================= The market: one for everybody ================= */
const MB = { wood: [400, 400], stone: [400, 400], crystal: [900, 300], chips: [1500, 300] },
  HALFL = 1200000;
const eff = (a, now) =>
  Array.isArray(a) ? [a[0], a[1]].map(v => num(v, -1e6, 1e6) * 0.5 ** (Math.max(0, now - num(a[2], 0, 9e15)) / HALFL)) : [0, 0];
function reserves(k) {
  const now = Date.now(),
    r = MB[k].slice();
  for (const a of [G.mk[k], ...others().map(p => p.mk[k])]) {
    const e = eff(a, now);
    r[0] += e[0];
    r[1] += e[1];
  }
  for (const q of lpAll(k)) {
    r[0] += q[0];
    r[1] += q[1];
  }
  return [Math.max(MB[k][0] * 0.08, r[0]), Math.max(MB[k][1] * 0.08, r[1])];
}
const priceOf = k => {
    const r = reserves(k);
    return r[0] / r[1];
  },
  sellFor = (k, n) => {
    const [s, m] = reserves(k);
    return (s - (s * m) / (m + n)) * (1 - lawV('fee'));
  },
  buyFor = (k, n) => {
    const [s, m] = reserves(k);
    return n >= m ? Infinity : ((s * m) / (m - n) - s) * (1 + lawV('fee'));
  };
function trade(k, n) {
  const now = Date.now(),
    e = eff(G.mk[k], now);
  if (n > 0) {
    if (G.res[k] < n) return;
    const o = sellFor(k, n);
    G.fv[k] = (G.fv[k] || 0) + o * lawV('fee');
    G.res[k] -= n;
    gain1('solc', o, `for ${n} ${k} in Trade`);
    logged(k, -n, 'sold in Trade');
    G.mk[k] = [e[0] - o, e[1] + n, now];
    tick('trade', n);
    entry(`sell ${n} ${k} for ${o.toFixed(2)}`);
  } else {
    const c = buyFor(k, -n);
    if (!(G.res.solc >= c)) return;
    G.fv[k] = (G.fv[k] || 0) + c * lawV('fee');
    G.res.solc -= c;
    logged('solc', -c, `for ${-n} ${k} in Trade`);
    gain1(k, -n, 'bought in Trade');
    G.mk[k] = [e[0] + c, e[1] + n, now];
    tick('trade', -n);
    entry(`buy ${-n} ${k} for ${c.toFixed(2)}`);
  }
  pubT = Math.min(pubT, 1);
  save();
  tradeUI();
}
const pool = { c: [], o: 1, k: 0 };
for (let i = 0; i < 13; i++) {
  const o = 1 + Math.sin(i * 0.7) * 0.1;
  pool.c.push({ o, c: o + rand(-0.06, 0.06) });
}
const price = () => priceOf('wood');
