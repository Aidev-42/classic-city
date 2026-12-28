/* ================= While you were away =================
   A city goes on at a quarter of its speed for up to eight hours, and tells you about it when you are back. */
const SLOWLY = 0.25,
  AW = { from: 0, t: 0, done: false, gifts: [], votes: 0 };
function catchUp(sec) {
  const s = Math.min(sec, 28800),
    r = { solc: 0, built: 0, goods: {} },
    lim = cap1k();
  let left = awayMost(holdings(), fl, gv, city.pop);
  for (const b of G.b.slice()) {
    if (b.t > 0 && (b.t -= s) <= 0) {
      finish(b);
      r.built++;
    }
    const x = Math.min((b.rate || 0) * s * SLOWLY, Math.max(0, stCap(b) - b.st), left);
    if (x > 0) {
      left -= x;
      b.st += x; // it comes from the reserve, which holds whatever nobody else has
      r.solc += x;
    }
    const q = TYPE[b.id];
    if (!q.out || q.use || !up1(b)) continue;
    for (const k in q.out) {
      const n = Math.min(((q.out[k] * b.lv) / 60) * s * SLOWLY * city.eff * city.pw, Math.max(0, lim - G.res[k]));
      G.res[k] += n;
      r.goods[k] = (r.goods[k] || 0) + n;
    }
  }
  return r;
}
const names3 = L =>
    L.length < 4
      ? L.slice(0, -1).join(', ') + (L.length > 1 ? ' and ' : '') + L.at(-1)
      : `${L.slice(0, 2).join(', ')} and ${L.length - 2} others`,
  span = s => (s < 5400 ? `${Math.round(s / 60)} minutes` : s < 129600 ? `${Math.round(s / 3600)} hours` : `${Math.round(s / 86400)} days`);
async function awayTick(dt) {
  if (AW.done) return;
  AW.t += dt;
  if (AW.t < 1.5 || (window.__server && !N.ready && AW.t < 8)) return;
  AW.done = true;
  const gone = (Date.now() - AW.from) / 1000,
    from = AW.from;
  if (!from || gone < 600 || !G.b.length) return AW.gifts.length ? say('A gift for you', AW.gifts.join('. '), 5) : undefined;
  const r = catchUp(gone),
    v = window.__server ? await window.__ask('away') : {},
    who = (v.who || []).map(n => noLinks(str(n, 16)) || 'Somebody'),
    neu = others().filter(p => p.born > from).length,
    L = [];
  if (r.solc >= 1) L.push(`Your city earned ${Math.round(r.solc)} SOLC. It waits in your buildings.`);
  const gd = Object.entries(r.goods).filter(([, n]) => n >= 1);
  if (gd.length) L.push(`Your workers brought ${gd.map(([k, n]) => `${Math.round(n)} ${RES[k].n}`).join(' and ')}.`);
  if (r.built) L.push(`${r.built} ${r.built === 1 ? 'building is' : 'buildings are'} finished.`);
  if (who.length) L.push(`${names3(who)} came to visit.`);
  if (AW.votes) L.push(`${AW.votes} ${AW.votes === 1 ? 'player' : 'players'} voted for your city: ${AW.votes * 5} SOLC.`);
  L.push(...AW.gifts.map(g => g + '.'));
  const rank1 = rankLine();
  if (rank1) L.push(rank1);
  if (neu) L.push(`${neu} new ${neu === 1 ? 'city' : 'cities'} on the chain.`);
  if (G.step >= 10 && OD.o) L.push(orderLine());
  if (SE.m && G.step >= 4) L.push(seasonLine());
  save();
  publish();
  if (IN || RC.on || !L.length) return;
  sheet('Welcome back', [
    para(`You were away for ${span(gone)}.`),
    el('ul', { class: 'notes' }, ...L.map(x => el('li', {}, x))),
    el(
      'div',
      { class: 'two' },
      btn('Keep building', shutAll, false, 'go'),
      ...(rank1 ? [btn('Leaderboard', () => $('topB').onclick())] : []),
      ...(!rank1 && G.step >= 10 && OD.o && !OD.o.done ? [btn("Today's order", () => social('give'))] : []),
    ),
  ]);
}
