/* ================= The slot race: one lap on Genesis, the same kart for everybody =================
   The online server times every lap itself, gate by gate. The best laps of the week are on the board. */
const RC = { on: false, n: 0, t: 0, cd: 0, was: '', rec: [], recT: 0, busy: false, last: 0, heat: null },
  WEEK = 604800000,
  weekNow = () => Math.floor(Date.now() / WEEK),
  sec = ms => (ms / 1000).toFixed(2),
  gateDir = i => {
    const [a, b] = TRACK[(i + TRACK.length - 1) % TRACK.length],
      [c, d] = TRACK[(i + 1) % TRACK.length];
    return Math.atan2(c - a, d - b);
  };
/* posts, lamps and the start arch */
let gateG = null;
function raceTrack() {
  if (HERE.k !== 0 || !land[0]) return;
  const g = new T.Group(),
    b = new Batch();
  TRACK.forEach(([x, z], i) => {
    const a = gateDir(i),
      w = i ? 4.4 : 5.4,
      cx = Math.cos(a),
      sz = -Math.sin(a);
    for (const s of [-1, 1]) {
      const px = x + cx * w * s,
        pz = z + sz * w * s,
        y = Math.max(0, height(px, pz));
      b.of('concrete').cyl(px, y - 0.3, pz, 0.42, 0.5, 0.55, '#a39d91', 0, 16);
      b.of('metal').cyl(px, y + 0.2, pz, 0.09, 0.11, i ? 2.3 : 5.2, '#39413f', 0, 12);
      b.of('light').ball(px, y + (i ? 2.62 : 5.6), pz, i ? 0.2 : 0.26, i ? '#9dff7a' : '#ffe6b8', 1.7, 2);
      LT0.push([px, y + 2.4, pz, 4.5, i ? '#8dff6a' : '#ffd9a0', 0.45]);
      for (let k = 0; k < 3; k++) b.of('smooth').cyl(px, y + 0.7 + k * 0.36, pz, 0.13, 0.13, 0.18, k % 2 ? '#f2f2ea' : '#c8352b', 0, 12);
    }
  });
  {
    const [x, z] = TRACK[0],
      a = gateDir(0),
      y = Math.max(0, height(x, z)),
      q = sign('SLOT RACE', 6.4, 1.15, 0, 0, '#12251d'),
      r = q.clone();
    q.position.set(x + Math.sin(a) * 0.12, y + 4.7, z + Math.cos(a) * 0.12);
    q.rotation.y = a;
    r.position.set(x - Math.sin(a) * 0.12, y + 4.7, z - Math.cos(a) * 0.12);
    r.rotation.y = a + Math.PI;
    g.add(q, r);
    b.of('metal')
      .box(x, y + 4.05, z, 10.8, 0.14, 0.14, '#39413f', 0, a)
      .box(x, y + 5.3, z, 10.8, 0.14, 0.14, '#39413f', 0, a);
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 2; j++) {
        const u = (i - 5.5) * 0.8,
          v = (j - 0.5) * 0.8;
        b.of('concrete').box(
          x + Math.cos(a) * u + Math.sin(a) * v,
          y + 0.02,
          z - Math.sin(a) * u + Math.cos(a) * v,
          0.8,
          0.07,
          0.8,
          (i + j) % 2 ? '#e8e8e0' : '#1c1f1e',
          0,
          a,
        );
      }
  }
  g.add(b.mesh(0));
  land[0].add(g);
  gateG = g;
}
/* your own best lap drives with you, as a see-through kart */
let ghost = null;
const ghostNow = () => {
  if (ghost) return ghost;
  ghost = veh.kart.clone(true);
  ghost.children.filter(m => m.name === 'beam').forEach(m => ghost.remove(m));
  ghost.traverse(o => {
    if (o.isMesh) {
      o.material = new T.MeshBasicMaterial({ color: new T.Color(0.35, 1.2, 0.3), transparent: true, opacity: 0.22, depthWrite: false });
      o.castShadow = o.receiveShadow = false;
    }
  });
  ghost.visible = false;
  scene.add(ghost);
  return ghost;
};
const myRace = () => (G.rc && G.rc[0] === weekNow() ? G.rc[1] : 0),
  /* this week's laps, the fastest first */
  raceBoard = () =>
    others()
      .filter(p => p.rc && p.rc[0] === weekNow())
      .map(p => [p.id, p.n, p.rc[1]])
      .concat(myRace() ? [[me1(), G.name, myRace()]] : [])
      .sort((a, b) => a[2] - b[2]);
// a moment later, so that the server knows first where the kart is
const askRace = async (s, more = {}) => {
  if (!window.__server || !N.uid) return {};
  await new Promise(r => setTimeout(r, 70));
  return window.__ask('race', { s, ...more });
};
/* ---------- side by side ----------
   One player calls a race. Everybody else sees a button for twenty seconds, and then all start together. */
const CALL = { n: '', till: 0 };
addEventListener('classic-call', e => {
  if (!play || RC.on || G.step < 3) return;
  CALL.n = noLinks(str(e.detail.n, 16)) || 'A player';
  CALL.till = Date.now() + num(e.detail.in, 0, 30000);
  tone(660, 0.18, 'triangle', 0.08);
  tone(880, 0.25, 'triangle', 0.08, 0.16);
});
addEventListener('classic-heat', e => {
  if (!RC.heat) return;
  RC.heat.who = (e.detail.who || []).slice(0, 12).map(q => ({
    id: String(q.id),
    n: q.id === N.uid ? G.name : noLinks(str(q.n, 16)) || 'Player',
    g: num(q.g, 1, 99) | 0,
    ms: num(q.ms, 0, 2e5) | 0,
    out: !!q.out,
  }));
  const L = $('heatL');
  if (L) L.replaceWith(heatList());
});
const canMeet = () => !!window.__server && !!N.uid && N.lobby.length > 1;
function raceAsk() {
  if (!canMeet()) return raceStart();
  sheet('The slot race', [
    para('Everybody drives the same kart. The best lap of the week counts, whether you drive alone or with others.'),
    btn('Race together', () => heatJoin(), false, 'go'),
    fineP('All players online are asked to come. The start is in 20 seconds.'),
    btn('Race alone', () => (shutAll(), raceStart())),
  ]);
}
async function heatJoin() {
  if (RC.on || RC.busy || !play) return;
  RC.busy = true;
  CALL.till = 0;
  shutAll();
  let r = {};
  if (HERE.k) go(0, 0, true);
  for (let i = 0; i < 8; i++) {
    r = await askRace('heat');
    if (r.err !== 'Go to Genesis first.') break;
    await new Promise(q => setTimeout(q, 350));
  }
  RC.busy = false;
  if (r.err) return nope('No race right now.', r.err, 3);
  const [x, z] = TRACK[0],
    a = gateDir(0),
    i = num(r.i, 0, 11) | 0,
    back = 2.5 + (i >> 2) * 3.4,
    side = [-1.3, 1.3, -3.6, 3.6][i % 4];
  Object.assign(RC, {
    on: true,
    n: 1,
    t: 0,
    cd: r.in / 1000,
    was: G.ride,
    rec: [],
    recT: 0,
    live: true,
    bad: '',
    said: 0,
    heat: { who: [] },
  });
  SIT = null;
  G.ride = 'kart';
  P.v.set(0, 0, 0);
  P.p.set(x - Math.sin(a) * back + Math.cos(a) * side, 0, z - Math.cos(a) * back - Math.sin(a) * side);
  P.dir = a;
  look.copy(P.p);
  wave(true);
}
const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'),
  /* who is ahead: more gates, or closer to the next one */
  ahead = q => {
    if (q.ms) return 1e6 - q.ms / 1000;
    const g = q.id === N.uid ? RC.n : q.g,
      p = q.id === N.uid ? P.p : N.peers.find(p => p.by === q.id)?.presence,
      [x, z] = TRACK[g % TRACK.length];
    return (q.out ? -1000 : 0) + g * 200 - (p ? Math.min(190, Math.hypot(num(p.x, -200, 200) - x, num(p.z, -200, 200) - z)) : 190);
  },
  heatOrder = () => (RC.heat?.who || []).slice().sort((a, b) => ahead(b) - ahead(a));
const heatList = () =>
  el(
    'ol',
    { class: 'rank', id: 'heatL' },
    ...heatOrder().map(q =>
      el(
        'li',
        { class: q.id === N.uid ? 'on' : '' },
        el('b', {}, q.n),
        el('span', {}, q.ms ? sec(q.ms) : q.out ? 'stopped' : `gate ${Math.min(q.g, TRACK.length)}`),
      ),
    ),
  );
$('call').onclick = () => heatJoin();
async function raceStart() {
  if (RC.on || RC.busy || HERE.k !== 0 || !play) return;
  RC.busy = true;
  RC.heat = null;
  shutAll();
  const r = await askRace('go');
  RC.busy = false;
  if (r.err && r.err !== 'The game server is offline.') return nope('No race right now.', r.err, 3);
  const [x, z] = TRACK[0],
    a = gateDir(0);
  Object.assign(RC, { on: true, n: 1, t: 0, cd: 3, was: G.ride, rec: [], recT: 0, live: !r.err && !!window.__server && !!N.uid, bad: '' });
  SIT = null;
  G.ride = 'kart';
  P.v.set(0, 0, 0);
  P.p.set(x - Math.sin(a) * 2.5, 0, z - Math.cos(a) * 2.5);
  P.dir = a;
  look.copy(P.p);
  wave(true);
}
function raceEnd(why) {
  if (!RC.on) return;
  RC.on = false;
  runClear();
  if (ghost) ghost.visible = false;
  G.ride = G.tools[RC.was] ? RC.was : '';
  if (why) {
    say(why, '', 2.5);
    if (RC.live) askRace('quit');
    RC.heat = null;
  }
}
/* runs with every step of the world, and returns true while the kart has to wait */
function raceStep(dt) {
  if (!RC.on) return false;
  if (RC.run) return runStep(dt);
  if (HERE.k !== 0) return (raceEnd('You left the race.'), false);
  if (RC.cd > 0) {
    const a = Math.ceil(RC.cd);
    RC.cd -= dt;
    if (Math.ceil(RC.cd) !== a || a === 3) {
      if (RC.said !== a && a < 4) tone(440, 0.16, 'triangle', 0.12);
      RC.said = a;
    }
    if (RC.cd <= 0) {
      RC.said = 0;
      RC.t = 0;
      tone(880, 0.4, 'triangle', 0.14);
      if (RC.live && !RC.heat) askRace('off');
      return false;
    }
    return true;
  }
  RC.t += dt;
  if ((RC.recT -= dt) <= 0) {
    RC.recT += 0.2;
    if (RC.rec.length < 900) RC.rec.push(+P.p.x.toFixed(1), +P.p.z.toFixed(1));
  }
  const i = RC.n % TRACK.length,
    [x, z] = TRACK[i];
  if (Math.hypot(P.p.x - x, P.p.z - z) < (i ? 6 : 6.6)) {
    burst(V(x, 1.4, z), 12, [GR, '#fff'], 6);
    sfx.gate(RC.n);
    if (i === 0) return (raceDone(Math.round(RC.t * 1000)), false);
    if (RC.live) {
      wave(true);
      askRace('gate', { i });
    }
    RC.n++;
  }
  if (RC.t > 120) raceEnd('Too slow. Try again.');
  return false;
}
async function raceDone(ms) {
  const rec = RC.rec,
    live = RC.live;
  raceEnd();
  RC.last = ms;
  P.v.multiplyScalar(0.3);
  sfx.build();
  wave(true);
  const r = live ? await askRace('end', { ms }) : { ms };
  if (r.err) {
    RC.heat = null;
    return nope('This lap does not count.', r.err, 4);
  }
  const best = myRace(),
    mine = !best || ms < best;
  if (mine) {
    G.rc = [weekNow(), ms];
    xp(20);
    entry(`race ${sec(ms)}`);
  }
  if (!G.gh || ms < G.gh.ms) G.gh = { ms, p: rec };
  tick('race', 1);
  const pay1 = once('race', 3) ? grant(8, 'for a lap') : 0;
  publish();
  save();
  raceSheet(ms, mine, pay1);
}
function raceSheet(ms, mine, pay1) {
  const L = raceBoard(),
    at = L.findIndex(q => q[0] === me1()) + 1;
  for (let i = 0; i < (mine ? 3 : 1); i++) burst(V(P.p.x, 3, P.p.z), 30, [GR, YE, CY, '#fff'], 11);
  sheet(`${sec(ms)} seconds`, [
    para(
      (mine ? 'Your best lap this week. ' : `Your best this week is ${sec(myRace())}. `) +
        (L.length > 1 ? `Place ${at} of ${L.length}.` : 'Nobody else has raced this week yet.') +
        (pay1 ? ` ${pay1} SOLC for you.` : ''),
    ),
    ...(RC.heat?.who.length > 1 ? [el('h3', {}, 'This race'), heatList(), el('h3', {}, 'This week')] : []),
    raceList(8),
    el('div', { class: 'two' }, btn('Race again', raceAsk, false, 'go'), btn('Done', shutAll)),
  ]);
}
const raceList = n =>
  el(
    'ol',
    { class: 'rank' },
    ...raceBoard()
      .slice(0, n)
      .map(q => el('li', { class: q[0] === me1() ? 'on' : '' }, el('b', {}, q[1]), el('span', {}, sec(q[2])))),
  );
function raceTab(B) {
  const L = raceBoard(),
    left = Math.ceil(((weekNow() + 1) * WEEK - Date.now()) / 86400000);
  B.replaceChildren(
    el(
      'p',
      {},
      `One lap through ${TRACK.length} gates on Genesis. Everybody drives the same kart, so you need nothing to start. ${touch ? 'Dash' : 'Space'} gives you a push.`,
    ),
    ...(canMeet() ? [btn('Race together, start in 20 seconds', heatJoin, false, 'go')] : []),
    btn(HERE.k ? 'Go to the start line' : 'Race alone', raceGo, false, canMeet() ? '' : 'go'),
    el('h3', {}, 'The fastest this week'),
    L.length ? raceList(20) : el('p', { class: 'fine' }, 'Nobody has raced this week yet. The first place is free.'),
    el(
      'p',
      { class: 'fine' },
      `A new week starts in ${left} ${left === 1 ? 'day' : 'days'}. ${window.__server ? 'The server times every lap itself.' : 'In this version each browser times its own laps.'}`,
    ),
  );
}
function raceGo() {
  shutAll();
  const to = () => {
    const [x, z] = TRACK[0],
      a = gateDir(0);
    P.p.set(x - Math.sin(a) * 6, 0, z - Math.cos(a) * 6);
    P.dir = a;
    look.copy(P.p);
  };
  if (!HERE.k) return raceStart();
  go(0);
  setTimeout(to, 900);
}
function drawRace() {
  const left = Math.ceil((CALL.till - Date.now()) / 1000),
    c = $('call');
  c.hidden = left < 3 || RC.on || !!IN;
  if (!c.hidden) put(c, `${CALL.n} starts a race. Join: ${left}`);
  const h = $('race'),
    on = RC.on;
  if (h.hidden === on) {
    h.hidden = !on;
    $('hud').classList.toggle('racing', on);
  }
  if (!on) {
    if (ghost) ghost.visible = false;
    return;
  }
  if (RC.run) {
    const [a, b] = runText();
    put(h.firstChild, a);
    put(h.lastChild, b);
    return;
  }
  h.classList.remove('low');
  put(h.firstChild, RC.cd > 0 ? String(Math.ceil(RC.cd)) : sec(RC.t * 1000));
  const H1 = RC.heat && heatOrder(),
    n = H1?.length || 0;
  put(
    h.lastChild,
    (n > 1 && RC.cd <= 0 ? `${ordinal(H1.findIndex(q => q.id === N.uid) + 1)} of ${n} · ` : '') +
      (RC.cd > 0
        ? RC.heat && RC.cd > 3.2
          ? n > 1
            ? `${n} racers at the start`
            : 'Waiting for others'
          : 'Get ready'
        : `Gate ${Math.min(RC.n, TRACK.length)} of ${TRACK.length}`),
  );
  const g = G.gh?.p,
    k = RC.t / 0.2,
    i = Math.floor(k) * 2;
  const run = !!g && RC.cd <= 0 && i + 3 < g.length;
  if (run || ghost) ghostNow().visible = run;
  if (run) {
    const f = k % 1,
      x = g[i] + (g[i + 2] - g[i]) * f,
      z = g[i + 1] + (g[i + 3] - g[i + 1]) * f;
    if (Math.hypot(g[i + 2] - g[i], g[i + 3] - g[i + 1]) > 0.3) ghost.rotation.y = Math.atan2(g[i + 2] - g[i], g[i + 3] - g[i + 1]);
    ghost.position.set(x, Math.max(0, height(x, z)), z);
  }
}
