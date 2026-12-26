/* ================= Bridge terminal: lock, wait for finality, 3 of 5 signatures, release ================= */
function lock(to, name, k, n) {
  if (!(G.res[k] >= n) || G.br.length > 5) return;
  G.res[k] -= n;
  G.br.push({ to, name, k, n, s: NW.s });
  entry(`bridge lock ${n} ${k}`);
  say('Locked', `${n} ${RES[k].n} for ${name}. It leaves after finality.`, 3);
  save();
}
const brState = q => {
  const d = NW.fin - q.s;
  return d < 0 ? `Waiting for finality, ${-d} slots` : `Finalized. ${Math.min(3, Math.floor(d / 5))} of 3 signatures`;
};
function bridgeWork() {
  for (const q of G.br.slice())
    if (NW.fin - q.s >= 15 && on1('port').length) {
      G.br.splice(G.br.indexOf(q), 1);
      if (q.to === 'genesis') G.give[q.k] = (G.give[q.k] || 0) + q.n;
      else {
        const g = G.gift[q.to] || (G.gift[q.to] = {});
        g[q.k] = (g[q.k] || 0) + q.n;
        tick('gift', 1);
      }
      entry(`bridge release ${q.n} ${q.k}`);
      say('Released', `${q.n} ${RES[q.k].n} arrived at ${q.name}.`, 3);
      pubT = Math.min(pubT, 1);
      save();
    }
}
