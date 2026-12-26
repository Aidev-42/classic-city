/* ================= HUD ================= */
function place(el, p, dy) {
  pj.copy(p);
  pj.y += dy;
  pj.project(cam);
  const x = (pj.x * 0.5 + 0.5) * W,
    y = (-pj.y * 0.5 + 0.5) * H,
    ok = pj.z < 1 && x > 40 && x < W - 40 && y > 110 && y < H - 60;
  el.hidden = !ok;
  if (ok) el.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-100%)`;
}
const bump = k => {
  const e = $('r_' + k);
  e.classList.remove('up');
  void e.offsetWidth;
  e.classList.add('up');
};
$('res').innerHTML = Object.entries(RES)
  .map(([k, r]) => `<div id="r_${k}"><i style="background:${r.k}"></i><b>0</b><span>${r.n}</span><em></em></div>`)
  .join('');
let G0 = null,
  gT = 0,
  mT = 0,
  hT2 = 0;
function hud(dt) {
  if ((gT -= dt) <= 0 || !G0) {
    gT = 0.15;
    G0 = goal();
  }
  const g = G0;
  put($('goal').firstElementChild, g.s);
  {
    const l = g.n !== undefined;
    $('goal').className = g.warn ? 'warn' : l ? 'les' : '';
    $('goH').hidden = !l;
    if (l) put($('goH'), `Lesson ${g.n + 1} of 6: ${LESSONS[g.n][0]}`);
    $('goD').hidden = !g.d;
    if (g.d) put($('goD'), g.d);
    $('goB').hidden = !l || g.n < 3;
    $('hint').hidden = !l || g.n > 0 || paused;
    $('goal').querySelector('i').style.width = (l ? (g.n > 2 ? LSN.t / LSN.len : g.bar) : G.step / STEPS.length) * 100 + '%';
  }
  for (const i of ['bB', 'cB', 'rB', 'hB', 'tB', 'togB']) $(i).classList.toggle('hot', g.btn === i && !place1);
  $('act').classList.toggle('hot', !!g.act);
  for (const k in RES) {
    const e = $('r_' + k),
      v = Math.floor(G.res[k]);
    put(e.children[1], v > 99999 ? Math.floor(v / 1000) + 'k' : String(v));
    const s = v > 0 || k === 'wood' || k === 'solc' || (k === 'stone' && G.step > 0) || ((k === 'crystal' || k === 'chips') && G.step > 17);
    if (e.hidden === s) e.hidden = !s;
    const lk = short1(k) && !g.warn;
    e.classList.toggle('low', lk || (k === 'solc' && v < 5 && G.step > 6));
    put(e.children[3], lk ? `need ${LACK.n} more` : '');
  }
  if ((hT2 -= dt) <= 0) {
    hT2 = 0.4;
    const h = home();
    drawStats();
    drawDay();
    if (TIP.e && !TIP.e.isConnected) tipHide();
    else if (TIP.e && !TIP.until) tipShow(TIP.e, TIP.k);
    $('cB').hidden = !has('workshop');
    $('rB').hidden = !Object.keys(RIDE).some(k => G.tools[k]);
    $('tB').hidden = !has('amm');
    $('hB').hidden = h;
    // a new player sees the goal and nothing else until the first house stands
    $('hud').classList.toggle('new', G.step < 3 && G.b.length < 2);
    $('talk').hidden = !N.room || !!place1 || W < 821;
    $('like').hidden = !guest || !window.__server || !N.ready || !!IN;
    if (guest) {
      const n = likesOf(N.all.get(guest.id)),
        v = votedFor(guest.id);
      put($('like'), `${v ? 'You voted for this city' : 'Vote for this city'}${n ? ` · ${n}` : ''}`);
      $('like').disabled = v;
    }
    put($('togN'), N.lobby.length > 1 ? `${N.lobby.length} online` : N.db ? 'Shared world' : 'Solo');
    const L = wbLeft(),
      m = Math.ceil((WBP - (Date.now() % WBP)) / 60000);
    put($('ev'), L > 0 && G.wb !== wbNow() ? 'Cluster restart on Genesis now' : `Cluster restart in ${m} min`);
    $('ev').hidden = G.step < 12 || !!place1 || m > 5 || (wait > 0 && W < 821);
    put($('poS'), `Slot ${liveNow() ? '' : '≈'}${wSlot().toLocaleString('en')}`);
    put($('poE'), `Day ${wDay()} · ${isNight() ? 'night' : 'day'}`);
    put($('poH'), w2h(ph).slice(0, 14));
    $('poR').style.background = `conic-gradient(var(--ok) ${phase() * 360}deg,#29463a 0)`;
  }
  put($('dash').firstChild, G.ride ? 'Boost' : swims() ? 'Swim' : P.air > 0.12 ? 'Roll' : 'Jump');
  const small = g.small;
  if (TIP.until && performance.now() > TIP.until) tipHide();
  mark.visible = !!g.at && !small && !g.warn;
  if (mark.visible) {
    mark.position.set(g.at.x, Math.max(0, height(g.at.x, g.at.z)), g.at.z);
    mark.fill.visible = !!g.pad;
    mark.scale.setScalar((g.near || g.up ? 1.9 : 1) * (1 + Math.sin(t * 5) * 0.04));
  }
  arrow.visible = !!g.at && !g.warn && Math.hypot(g.at.x - P.p.x, g.at.z - P.p.z) > (g.near ? 8 : 3.4);
  if (arrow.visible) {
    const h = Math.atan2(g.at.x - P.p.x, g.at.z - P.p.z),
      o = (G.ride ? 3.6 : 2.3) + Math.sin(t * 8) * 0.18;
    arrow.position.set(P.p.x + Math.sin(h) * o, P.p.y + 0.35, P.p.z + Math.cos(h) * o);
    arrow.rotation.y = h;
    arrow.scale.setScalar(G.ride ? 1.5 : 1.1);
  }
  {
    const a = near1 && !paused ? near1 : null,
      b = $('act');
    if (b.hidden !== !a) b.hidden = !a;
    if (a) put(b.firstChild, a[1]);
  }
  if (BUB && (BUB.t -= dt) > 0 && !IN) {
    const f = folk[BUB.i];
    put($('bub2'), BUB.x);
    place($('bub2'), f.p, 3.1);
  } else {
    $('bub2').hidden = true;
    BUB = null;
  }
  $('names').hidden = !!IN;
  $('hud').classList.toggle('in', !!IN);
  const d = g.at && !IN ? Math.hypot(g.at.x - P.p.x, g.at.z - P.p.z) : 0;
  if (d > 14) {
    place($('tag'), P.p, 4.2);
    put($('tag'), `${Math.round(d)} m`);
  } else $('tag').hidden = true;
  const site = home() && !IN ? G.b.filter(b => b.t > 0 && Math.hypot(b.x - P.p.x, b.z - P.p.z) < 26).slice(0, 3) : [];
  for (let i = 0; i < 3; i++) {
    const s = $('s' + i),
      b = site[i];
    if (!b) {
      s.hidden = true;
      continue;
    }
    place(s, A.set(b.x, b.y, b.z), 7.5);
    put(s, `${Math.ceil(b.t / SLOT)} slots`);
  }
  {
    // after a few seconds only this small line is left. A tap brings the message back
    const q = closest(darkNodes()),
      show = !!q && !g.warn && !RC.on;
    $('boss').hidden = !show;
    if (show) {
      put($('bossT'), HERE.k ? `${q.n} is off · ${Math.round(q.d)} m` : `Cluster: ${bits(wbMask())} of 4 nodes · ${Math.round(q.d)} m`);
      $('boss').querySelector('i').style.width = (HERE.k ? Math.min(1, q.p) : Math.min(1, (bits(wbMask()) + q.p) / 4)) * 100 + '%';
    }
  }
  if (!$('soc').hidden && tab === 'chain' && (NW.uiT = (NW.uiT || 0) - dt) <= 0) {
    NW.uiT = 0.2;
    chainLive();
  }
  if ((mT -= dt) <= 0) {
    mT = 0.12;
    mini($('mm'), false, g.at);
  }
}
$('boss').onclick = () => {
  ALERT.until = t + ALERT.s;
  gT = 0;
  document.activeElement?.blur();
};
