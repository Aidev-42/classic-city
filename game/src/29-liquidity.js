/* ================= Liquidity: lend goods and SOLC to the market and earn its fees ================= */
const lpAll = k => [G.lp[k], ...others().map(p => p.lp[k])].filter(Boolean),
  lpW = a => (a ? Math.sqrt(Math.max(0, a[0] * a[1])) : 0),
  lpShare = k => {
    const m = lpW(G.lp[k]);
    return m ? m / (Math.sqrt(MB[k][0] * MB[k][1]) + lpAll(k).reduce((a, q) => a + lpW(q), 0)) : 0;
  };
const feesOf = k => (G.fv[k] || 0) + others().reduce((a, p) => a + (p.fv[k] || 0), 0),
  lpHeld = () => Object.values(G.lp).reduce((a, q) => a + (q?.[0] || 0), 0);
function lpTick() {
  for (const k in MB) {
    const f = feesOf(k),
      was = G.lf[k];
    if (was === undefined || f < was) {
      G.lf[k] = f;
      continue;
    }
    if (f > was) {
      const x = (f - was) * lpShare(k);
      G.lf[k] = f;
      if (x > 0) {
        G.res.solc += x;
        logged('solc', x, 'fees from the market pool');
        G.total += x;
        G.le = (G.le || 0) + x;
      }
    }
  }
}
function lend(k, n) {
  const c = n * priceOf(k);
  if (!(G.res[k] >= n && G.res.solc >= c)) return;
  const a = G.lp[k] || [0, 0];
  lpTick();
  G.res[k] -= n;
  G.res.solc -= c;
  logged(k, -n, 'lent to the market');
  logged('solc', -c, 'lent to the market');
  G.lp[k] = [a[0] + c, a[1] + n];
  entry(`lend ${n} ${k} and ${c.toFixed(1)}`);
  xp(15);
  sfx.coin(5);
  pubT = Math.min(pubT, 1);
  save();
  tradeUI();
}
function unlend(k) {
  const a = G.lp[k];
  if (!a) return;
  lpTick();
  const s = lpShare(k),
    r = reserves(k),
    o = r[0] * s,
    g = r[1] * s,
    e = eff(G.mk[k], Date.now());
  delete G.lp[k];
  G.mk[k] = [Math.max(-2e4, Math.min(2e4, e[0] + a[0] - o)), Math.max(-2e4, Math.min(2e4, e[1] + a[1] - g)), Date.now()];
  G.res.solc += o;
  logged(k, g, 'back from the market');
  logged('solc', o, 'back from the market');
  G.res[k] += g;
  entry(`take back ${g.toFixed(1)} ${k} and ${o.toFixed(1)}`);
  sfx.coin(4);
  pubT = Math.min(pubT, 1);
  save();
  tradeUI();
}
