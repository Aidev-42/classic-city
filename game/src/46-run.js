/* ================= The parcel run: bring the post to your neighbours before the time is up =================
   It starts at the mailbox next to your first House, and it needs nothing: the kart is borrowed. Every parcel gives more
   time, and a little less than the one before. It uses the stage of the slot race: the same camera, tyres and numbers. */
const PO = {
  go: null, // the run that is on
  box: null,
  at: null,
  seen: 0,
  STARS: [6, 12, 20],
};
const postHouse = () => (home() ? G.b.find(b => b.id === 'house' && done(b)) || G.b.find(b => TYPE[b.id].pop && done(b)) : null),
  postSpot = b => V(b.x + 2.95, b.y, b.z + 3.15),
  runBest = () => num(G.pr?.[0], 0, 999);
/* ---------- the mailbox ---------- */
function mailbox() {
  const b = new Batch();
  b.of('boards').box(0, -0.3, 0, 0.13, 1.35, 0.13, '#7a5a3c');
  b.of('smooth')
    .box(0, 1.02, 0, 0.42, 0.26, 0.66, '#2f7fd0')
    .add(
      new T.CylinderGeometry(0.21, 0.21, 0.66, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2),
      0,
      1.28,
      0,
      '#2f7fd0',
    )
    .box(0.24, 1.2, -0.1, 0.03, 0.4, 0.05, '#e4573d')
    .box(0.25, 1.5, -0.02, 0.03, 0.14, 0.2, '#e4573d');
  b.of('metal').box(0, 1.14, 0.34, 0.14, 0.03, 0.03, '#d8d8d0');
  for (const [x, y, z, s, a] of [
    [-0.75, 0, 0.05, 0.52, 0.3],
    [-0.72, 0.52, 0.02, 0.4, -0.2],
    [-0.2, 0, 0.62, 0.36, 0.7],
  ])
    parcelOn(b, x, y, z, s, a);
  return b.mesh('free');
}
function parcelOn(b, x, y, z, s, a = 0) {
  b.of('boards')
    .box(x, y, z, s, s * 0.8, s, '#c79a63', 0, a)
    .of('cloth')
    .box(x, y + 0.004, z, s * 0.16, s * 0.81, s * 1.02, '#e8dcc0', 0, a)
    .box(x, y + 0.004, z, s * 1.02, s * 0.81, s * 0.16, '#e8dcc0', 0, a);
}
let parcelG = null;
const parcel = () => {
  if (!parcelG) {
    const b = new Batch();
    parcelOn(b, 0, 0, 0, 0.62);
    parcelG = b.mesh('free');
  }
  return parcelG.clone();
};
/* the mailbox stands where the first house stands, also after you moved it */
function postTick() {
  const h = land[0] && postHouse();
  if (!h) {
    if (PO.box) ((PO.box.parent?.remove(PO.box), (PO.box = null)), (PO.at = null));
    return;
  }
  PO.box ??= mailbox();
  PO.at = postSpot(h);
  PO.box.position.copy(PO.at);
  for (const n of nodes)
    if (!n.dead && Math.hypot(n.x - PO.at.x, n.z - PO.at.z) < 3.6) {
      n.dead = true;
      plot(n);
    }
  if (PO.box.parent !== land[0]) land[0].add(PO.box);
}
const postNear = () => (PO.at && home() && !IN ? Math.hypot(PO.at.x - P.p.x, PO.at.z - P.p.z) : 99);
/* somebody who has just moved in hears about it once. It is the first thing here that is only for fun */
const postNew = () =>
  !!PO.at && home() && !G.pr && !G.ps && !G.tools.kart && G.step > 3 && G.step < 9 && !IN && !RC.on && !place1 && PO.seen < 100;
const postGoal = () =>
  postNew()
    ? {
        s: 'Your mailbox is full. Drive the parcels to your neighbours',
        d: 'You get a kart for it. It is only borrowed, but it is fast.',
        at: route(PO.at),
      }
    : null;

/* ---------- where parcels can go ---------- */
function postPlaces() {
  const o = [],
    side = east(P.p),
    free = (x, z) =>
      Math.abs(x) < 140 &&
      Math.abs(z) < 140 &&
      height(x, z) > 0.05 &&
      flatAt(x, z, 3) &&
      (brOpen() || east(V(x, 0, z)) === side) &&
      !boxHit(x, z, 1.7) &&
      !near(x, z, 2.7, n => alive(n, 0)) &&
      !(PO.at && Math.hypot(PO.at.x - x, PO.at.z - z) < 7),
    try1 = (q, d, w) => {
      for (const [a, b] of [
        [0, d],
        [d, 0],
        [-d, 0],
        [0, -d],
      ])
        if (free(q.x + a, q.z + b)) return o.push([q.x + a, q.z + b, w]);
    };
  for (const b of G.b) if (done(b) && TYPE[b.id].g !== 'deco') try1(b, 5.6, 3);
  for (const q of old) if (Math.hypot(q.x, q.z) < 115) try1(q, 5.2, 3);
  // a young city has few doors, so some neighbours wait on the grass
  for (let i = 0; i < 70 && o.length < 26; i++) {
    const a = Math.random() * 6.283,
      r = rand(18, 82),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (free(x, z) && !o.some(q => Math.hypot(q[0] - x, q[1] - z) < 13)) o.push([x, z, 1]);
  }
  return o;
}
/* no way through deep water, or up a wall */
function postWay(x, z, X, Z) {
  const d = Math.hypot(X - x, Z - z),
    n = Math.ceil(d / 3);
  let h = height(x, z);
  for (let i = 1; i <= n; i++) {
    const u = x + ((X - x) * i) / n,
      v = z + ((Z - z) * i) / n,
      q = height(u, v);
    if ((q < -0.55 && !onBridge(u, v)) || Math.abs(q - h) > 3.2) return false;
    h = q;
  }
  return true;
}
/* how many buildings stand between here and there: an open street is more fun than a wall */
function postWalls(x, z, X, Z) {
  const n = Math.ceil(Math.hypot(X - x, Z - z) / 3);
  let k = 0;
  for (let i = 1; i < n; i++) if (boxHit(x + ((X - x) * i) / n, z + ((Z - z) * i) / n, 0.6)) k++;
  return k;
}
function postNext(R) {
  let best = null,
    s0 = -1e9;
  for (const q of R.L) {
    const d = Math.hypot(q[0] - P.p.x, q[1] - P.p.z);
    if (d < 17 || R.last.includes(q)) continue;
    const ahead1 = ((q[0] - P.p.x) * Math.sin(P.dir) + (q[1] - P.p.z) * Math.cos(P.dir)) / d,
      s =
        q[2] * 5 -
        Math.abs(d - 38) * 0.6 +
        ahead1 * 9 +
        Math.random() * 24 -
        postWalls(P.p.x, P.p.z, q[0], q[1]) * 9 -
        (postWay(P.p.x, P.p.z, q[0], q[1]) ? 0 : 200);
    if (s > s0) ((s0 = s), (best = q));
  }
  if (!best) return false;
  R.last = [...R.last.slice(-2), best];
  R.to = V(best[0], Math.max(0, height(best[0], best[1])), best[1]);
  R.d = Math.hypot(best[0] - P.p.x, best[1] - P.p.z);
  // a leg: what a good driver needs, and a little on top that gets smaller
  R.wall = postWalls(P.p.x, P.p.z, best[0], best[1]);
  R.leg = R.d / (12.5 + Math.min(7, R.n * 0.16)) + Math.min(3, R.wall * 0.8) + Math.max(0.4, 4.2 - R.n * 0.18);
  R.t0 = R.t;
  return true;
}

/* ---------- the run ---------- */
let postM = null;
const postMark = () => {
  if (postM) return postM;
  const g = new T.Group(),
    glow = (c, o) =>
      new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide, fog: false }),
    r = new T.Mesh(new T.RingGeometry(3.1, 3.7, 48).rotateX(-Math.PI / 2), glow('#7dff52', 0.85)),
    c = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, 9, 40, 1, true).translate(0, 4.5, 0), glow('#7dff52', 0.13));
  r.position.y = 0.14;
  g.add(r, c);
  g.box = parcel();
  g.box.scale.setScalar(1.7);
  g.add(g.box);
  g.ring = r;
  g.visible = false;
  scene.add(g);
  return (postM = g);
};
function runStart() {
  if (RC.on || RC.busy || !play || !postHouse()) return;
  shutAll();
  if (P.hold) letGo();
  SIT = null;
  if (PO.at && (postNear() > 14 || east(P.p) !== east(PO.at))) P.p.set(PO.at.x + 1.6, 0, PO.at.z + 1.6);
  const R = { L: postPlaces(), last: [], n: 0, pts: 0, t: 0, left: 0, fast: 0, to: null, fly: [], lay: [] };
  if (R.L.length < 3) return nope('No place to drive here', 'Clear some trees around your House first.', 3);
  Object.assign(RC, { on: true, n: 1, t: 0, cd: 3, was: G.ride, rec: [], recT: 0, live: false, bad: '', heat: null, run: R, said: 0 });
  G.ride = 'kart';
  P.v.set(0, 0, 0);
  if (!postNext(R)) return void raceEnd('No place to drive here');
  R.left = 6 + R.leg;
  P.dir = Math.atan2(R.to.x - P.p.x, R.to.z - P.p.z);
  look.copy(P.p);
  wave(true);
}
/* at full speed a kart knocks a tree down. It costs some speed, and the tree grows back */
function runSmash() {
  const v = Math.hypot(P.v.x, P.v.z);
  if (v < 8 || hitT > 0) return;
  const n = near(P.p.x + (P.v.x / v) * 1.5, P.p.z + (P.v.z / v) * 1.5, 1.75, n => alive(n, 0) && KIND[n.kind] === 'wood');
  if (!n) return;
  hitT = 0.12;
  n.hp[0] = 0;
  n.t[0] = 0.1;
  n.back = 70;
  broken(n);
  hitFx('wood', n.x, n.y + 1.1, n.z, -P.v.x / v, -P.v.z / v, true);
  playSound('fall', n);
  gain1('wood', 1, FROM.wood);
  plot(n);
  hot1.add(n);
  shake = Math.max(shake, 0.16);
  P.v.multiplyScalar(0.74);
}
/* called by the step of the race. True while the kart has to wait */
function runStep(dt) {
  const R = RC.run;
  if (!home()) return (raceEnd('The parcel run is over.'), false);
  if (RC.cd > 0) {
    const a = Math.ceil(RC.cd);
    RC.cd -= dt;
    if (Math.ceil(RC.cd) !== a || (a === 3 && !RC.said)) tone(440, 0.16, 'triangle', 0.12);
    RC.said = 1;
    if (RC.cd <= 0) tone(880, 0.4, 'triangle', 0.14);
    return RC.cd > 0;
  }
  const was = R.left;
  runSmash();
  R.t += dt;
  R.left -= dt;
  if (R.left < 5 && Math.ceil(was) !== Math.ceil(R.left) && R.left > 0) tone(520 + (5 - R.left) * 70, 0.08, 'square', 0.05);
  if (Math.hypot(P.p.x - R.to.x, P.p.z - R.to.z) < 4.3) {
    const fast = R.t - R.t0 < R.d / 12.5 + 0.9 + Math.min(3, R.wall * 0.8);
    R.n++;
    R.pts += fast ? 2 : 1;
    R.row = fast ? (R.row || 0) + 1 : 0;
    if (fast) R.fast++;
    R.word = fast ? (R.row > 2 ? `Express, ${R.row} in a row` : 'Express, 2 points') : 'Delivered';
    R.wordT = 1.5;
    const m = parcel();
    m.position.copy(P.p);
    scene.add(m);
    R.fly.push([m, P.p.clone().add(V(0, 1.4, 0)), R.to.clone(), 0]);
    burst(R.to.clone().add(V(0, 1.6, 0)), fast ? 30 : 16, fast ? [YE, GR, '#fff'] : [GR, '#fff'], fast ? 10 : 7);
    for (let i = 0; i < (fast ? 3 : 2); i++) tone([660, 880, 1175][i] * (1 + Math.min(8, R.row) * 0.03), 0.13, 'triangle', 0.1, i * 0.07);
    if (!postNext(R)) return (runDone(), false);
    R.left = Math.min(30, R.left + R.leg);
  }
  if (R.left <= 0) runDone();
  return false;
}
function runClear() {
  const R = RC.run;
  if (!R) return;
  for (const q of R.fly) scene.remove(q[0]);
  for (const m of R.lay) scene.remove(m);
  if (postM) postM.visible = false;
  RC.run = null;
}
/* what the neighbours give. The first five runs of a day in full, eight more for a third, and after that you drive for fun.
   The server has a pot for small jobs like this, and it has an end (server/ledger.js) */
function runPay(pts) {
  const f = once('post', 5) ? 1 : once('post2', 8) ? 0.34 : 0;
  if (!f) return '';
  const w = Math.round(Math.min(45, 6 + pts * 2.2) * f),
    s = Math.round(Math.min(30, 4 + pts * 1.4) * f),
    c = grant(Math.min(26, 3 + pts * 1.1) * f * fl, 'for a parcel run');
  gain1('wood', w, 'from your neighbours');
  gain1('stone', s, 'from your neighbours');
  popUp('solc', c);
  return `${w} wood, ${s} stone and ${c} SOLC`;
}
function runDone() {
  const { pts, n, fast } = RC.run,
    first = !G.pr,
    was = runBest();
  raceEnd();
  P.v.multiplyScalar(0.25);
  const best = Math.max(was, pts),
    stars = PO.STARS.filter(q => pts >= q).length,
    next = PO.STARS.find(q => pts < q);
  if (n) G.pr = [best, num(G.pr?.[1], 0, 1e6) + 1, num(G.pr?.[2], 0, 1e7) + n];
  const got = n ? runPay(pts) : '';
  if (n) {
    xp(6 + pts * 2);
    tick('post', n);
    entry(`parcels ${n} points ${pts}`);
  }
  sfx.build();
  if (pts > was && n) for (let i = 0; i < 3; i++) burst(V(P.p.x, 3, P.p.z), 30, [GR, YE, CY, '#fff'], 11);
  save();
  publish();
  sheet(`${pts} ${pts === 1 ? 'point' : 'points'}`, [
    el(
      'div',
      { class: 'stars', role: 'img', ariaLabel: `${stars} of 3 stars` },
      ...PO.STARS.map((q, i) => el('i', { class: i < stars ? 'on' : '' }, '★')),
    ),
    para(
      `${n} ${n === 1 ? 'parcel' : 'parcels'}, ${fast} of them express. ${pts > was ? 'Your best run so far.' : `Your best is ${best}.`}${next ? ` The next star needs ${next} points.` : ''}`,
    ),
    ...(got
      ? [para(`Your neighbours say thank you: ${got}.`)]
      : n
        ? [fineP('Your neighbours have nothing left to give today. This one was for fun.')]
        : []),
    el('div', { class: 'two' }, btn('Drive again', runStart, false, 'go'), btn('Done', shutAll)),
    fineP(
      first && !G.tools.kart
        ? 'The kart was only borrowed. Build a Workshop and you can make your own. The mailbox next to your House starts the next run.'
        : 'Drive straight and fast to a door: an express parcel counts twice. The boost helps.',
    ),
  ]);
}
/* from the list of goals, wherever you are */
function runGo() {
  shutAll();
  if (home()) return runStart();
  go(G.k);
  setTimeout(runStart, 1400);
}
/* the picture: the ring at the next door, parcels in the air and on the kart */
let loadG = null;
function drawRun(dt) {
  const R = RC.run;
  if (loadG) loadG.visible = !!R;
  if (!R) return;
  if (!loadG) {
    const b = new Batch();
    parcelOn(b, -0.2, 0, 0, 0.44, 0.2);
    parcelOn(b, 0.27, 0, 0.05, 0.36, -0.3);
    parcelOn(b, 0, 0.35, 0.02, 0.34, 0.5);
    loadG = b.mesh('free');
    loadG.position.set(0, 0.98, -1.12);
    loadG.scale.setScalar(0.85);
    veh.kart.add(loadG);
  }
  const m = postMark();
  m.visible = true;
  m.position.copy(R.to);
  m.box.position.y = 2 + Math.sin(t * 3) * 0.25;
  m.box.rotation.y = t * 1.6;
  m.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.05);
  for (let i = R.fly.length - 1; i >= 0; i--) {
    const q = R.fly[i],
      k = Math.min(1, (q[3] += dt * 1.9));
    q[0].position.lerpVectors(q[1], q[2], k);
    q[0].position.y += Math.sin(k * Math.PI) * 2.4;
    q[0].rotation.set(k * 6.28, k * 3, 0);
    if (k >= 1) {
      q[0].rotation.set(0, k * 3, 0);
      R.lay.push(q[0]);
      R.fly.splice(i, 1);
      if (R.lay.length > 12) scene.remove(R.lay.shift());
    }
  }
  if (R.wordT > 0) R.wordT -= dt;
  $('race').classList.toggle('low', RC.cd <= 0 && R.left < 5);
}
const runText = () => {
  const R = RC.run;
  return RC.cd > 0
    ? [String(Math.ceil(RC.cd)), 'Follow the arrow to the green ring']
    : [
        Math.max(0, R.left).toFixed(1),
        R.wordT > 0 ? R.word : `${R.pts} ${R.pts === 1 ? 'point' : 'points'}${runBest() ? ` · best ${runBest()}` : ''}`,
      ];
};
let postT = 0;
function postTicker(dt) {
  if ((postT -= dt) > 0) return;
  postT = 0.5;
  postTick();
  if (postNew() && !paused) PO.seen += 0.5;
  if (PO.seen >= 100 && !G.ps) G.ps = 1;
}
