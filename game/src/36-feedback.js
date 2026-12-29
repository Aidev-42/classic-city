/* ================= What you get, and what you can touch ================= */
/* "+6 wood" rises from you. While you go on gathering, the same number counts up */
const POPS = [];
function popUp(k, n, x = '') {
  if (!play || IN || !n) return;
  const o = POPS.find(q => q.k === k && q.up === n > 0 && !x && q.t < 0.75);
  if (o) {
    o.n += n;
    o.t = Math.min(o.t, 0.12);
  } else {
    if (POPS.length > 7) POPS.shift().el.remove();
    const e = el('div', { class: 'pop' }, el('i', { style: `background:${RES[k].k}` }), el('b', {}));
    $('pops').append(e);
    POPS.push({ k, n, x, el: e, t: 0, up: n > 0, p: P.p.clone(), o: Object.keys(RES).indexOf(k) });
  }
  const q = o || POPS.at(-1);
  put(q.el.lastChild, `${q.n > 0 ? '+' : '−'}${Math.abs(Math.round(q.n * 10) / 10)} ${RES[k].n}${x}`);
}
function drawPops(dt) {
  for (let i = POPS.length - 1; i >= 0; i--) {
    const q = POPS[i];
    q.t += dt;
    if (q.t > 1.5 || IN) {
      q.el.remove();
      POPS.splice(i, 1);
      continue;
    }
    q.p.lerp(P.p, Math.min(1, dt * 5));
    pj.copy(q.p);
    pj.y += 2.5 + q.t * 1.1;
    pj.project(cam);
    const row = POPS.slice(i + 1).length;
    q.el.style.transform = `translate(${((pj.x * 0.5 + 0.5) * W + 26) | 0}px,${((-pj.y * 0.5 + 0.5) * H - row * 26) | 0}px) scale(${1 + 0.3 * Math.max(0, 1 - q.t * 7)})`;
    q.el.style.opacity = Math.min(1, (1.5 - q.t) * 2.4);
  }
}
/* ---------- a ring around what the button would use, and around the next thing to gather ---------- */
const HL = zone(),
  HL2 = zone();
let hlK = 0,
  hlW = null,
  hlN = '';
function drawNear(dt) {
  HL.visible = HL2.visible = false;
  const h1 = U.uHi.value;
  h1[0].w = h1[1].w = 0;
  const key = $('key');
  const ok = play && !paused && !dressing && !PHOTO.on && !IN && !place1 && !RC.on,
    at = ok && near1 ? near1[3] : null;
  if (at?.x !== hlW && (!at || hlN !== near1[1])) {
    hlW = at?.x;
    hlN = near1?.[1];
    hlK = 0;
  }
  hlK = Math.min(1, hlK + dt * 5);
  const b = 0.5 + 0.5 * Math.sin(t * 5);
  if (at) {
    const y = Math.max(0, ground(at.x, at.z));
    setZone(HL, at.x, y + 0.13, at.z, (at.r || 1) * (1.35 - 0.35 * hlK + b * 0.04), '#b6ff8f', (0.62 + 0.3 * b) * hlK, {
      sq: at.sq,
      w: at.sq ? 0.07 : 0.2,
      f: 0.12,
    });
    h1[0].set(at.x, at.z, (at.r || 1) * 0.95, (0.35 + 0.3 * b) * hlK);
    U.uHc.value[0].set('#8dff62');
    if (!touch) place(key, A.set(at.x, y, at.z), at.h || 2.6);
  }
  if (!at || touch) key.hidden = true;
  if (!ok || G.ride === 'ship' || P.hold) return;
  const n = near(P.p.x, P.p.z, 6.5, n => alive(n, 0));
  if (n) {
    const k = KIND[n.kind] === 'crystal' && !G.tools.pick ? '#ffb43c' : '#ffffff';
    h1[1].set(n.x, n.z, 1.7, 0.2 + 0.2 * b);
    U.uHc.value[1].set(k);
    setZone(HL2, n.x, n.y + 0.12, n.z, 1.35 + b * 0.06, k, 0.35 + 0.25 * b, { w: 0.14, f: 0.05 });
  }
}
