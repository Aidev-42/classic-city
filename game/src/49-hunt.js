/* ================= The chest of the day =================
   Every day something else is buried on your block. The closer you come, the faster it beeps. Twelve finds make a set, and
   the set makes golden paint. A day that you miss costs nothing: the next chest is there tomorrow. */
const FINDS = [
  ['disk', 'A floppy disk', 'The label says "backup of the backup". It is empty.'],
  ['cable', 'A golden network cable', 'Two metres long. Somebody was sure it made the blocks faster.'],
  ['mug', 'A coffee mug', '"I survived the restart". The handle is gone.'],
  ['fan', 'A fan from an old server', 'It still turns when the wind is right.'],
  ['sock', 'One surfing sock', 'Nobody has ever found the other one.'],
  ['stamp', 'A rubber stamp', 'It prints one word: FINAL.'],
  ['duck', 'A rubber duck', 'It has heard about every bug. It never said a word.'],
  ['dice', 'A pair of dice', 'Both show a one, whatever you do. That is called a deterministic system.'],
  ['bell', 'A small bell', 'Somebody rang it for every new block. For about a minute.'],
  ['map', 'Half a map', 'It leads to a chest that you have dug up already.'],
  ['tooth', 'A shark tooth', 'The shark says it is not his.'],
  ['shell', 'A golden snail shell', 'Very old, very heavy, and never in a hurry.'],
];
const HU = { d: 0, k: 0, p: null, beep: 0, near: 0, pile: null, ring: 0, box: null, open: 0 };
const huntDone = () => (G.hu?.g || []).length >= FINDS.length,
  huntToday = () => G.hu?.d === utcDay(),
  huntOn = () => G.step > 3 && home() && !huntToday() && !!HU.p;
/* the same place all day, another one tomorrow, always on your side of the river */
function huntPlace() {
  const r = seed(utcDay() * 97 + G.k * 7919 + 13);
  for (let i = 0; i < 400; i++) {
    const a = r() * 6.283,
      d = 26 + r() * 74,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (height(x, z) < 0.15 || !flatAt(x, z, 3) || east(V(x, 0, z)) || boxHit(x, z, 2.2) || onBridge(x, z)) continue;
    if (trapped(x, z)) continue;
    return V(x, height(x, z), z);
  }
  return null;
}
const huntHint = () => {
  if (!HU.p) return '';
  // north is the top of the small map
  const a = (Math.round(Math.atan2(HU.p.x, -HU.p.z) / 0.7854) + 8) % 8,
    d = Math.hypot(HU.p.x, HU.p.z);
  return `Look in the ${['north', 'north east', 'east', 'south east', 'south', 'south west', 'west', 'north west'][a]} of your block, ${d < 50 ? 'not far from the square' : d < 78 ? 'a short walk from the square' : 'far out'}.`;
};
function huntTick(dt) {
  if (!home() || G.step < 4) return void (HU.near = 0);
  const d0 = utcDay();
  if (HU.d !== d0 || HU.k !== G.k || HU.land !== land[0]) {
    HU.d = d0;
    HU.k = G.k;
    HU.land = land[0];
    HU.p = huntToday() ? null : huntPlace();
  }
  if (!huntOn() || IN || RC.on || paused || fly()) return void (HU.near = 0);
  const d = Math.hypot(HU.p.x - P.p.x, HU.p.z - P.p.z);
  HU.near = d < 3 ? 4 : d < 9 ? 3 : d < 18 ? 2 : d < 30 ? 1 : 0;
  if (!HU.near) return;
  if ((HU.beep -= dt) <= 0) {
    HU.beep = Math.max(0.16, d / 22);
    tone(700 + (30 - d) * 26, 0.05, 'sine', 0.05);
    HU.ring = 1;
  }
}
const huntWord = () => ['', 'Something is buried near here', 'Warm', 'Hot', 'Right here'][HU.near];
function drawHunt(dt) {
  const e = $('hunt'),
    show = HU.near > 0 && !place1 && !dressing;
  if (e.hidden === show) e.hidden = !show;
  if (show) {
    put(e.lastChild, huntWord());
    e.dataset.n = HU.near;
    HU.ring = Math.max(0, HU.ring - dt * 5);
    e.firstChild.style.transform = `scale(${1 + HU.ring * 0.7})`;
  }
  if (!HU.box) return;
  // the chest comes out of the ground, and its lid goes up
  HU.open += dt;
  const k = Math.min(1, HU.open / 0.7);
  HU.box.position.y = HU.box.y0 - 1.1 * (1 - k) ** 2;
  HU.box.lid.rotation.x = -1.9 * ss(0.6, 1.2, HU.open);
  if (HU.open > 9) {
    HU.box.parent?.remove(HU.box);
    HU.box = null;
  }
}
function chestMesh() {
  const g = new T.Group(),
    b = new Batch(),
    c = new Batch();
  b.of('earth').cyl(0, -0.25, 0, 1.15, 1.5, 0.34, '#5a4331', 0, 22);
  b.of('boards').box(0, 0, 0, 1.3, 0.62, 0.86, '#7a5230');
  b.of('gold');
  for (const x of [-0.52, 0, 0.52]) b.box(x, 0.01, 0, 0.1, 0.63, 0.9, '#c9a24a');
  b.of('light').box(0, 0.5, 0, 1.12, 0.1, 0.7, '#ffd98a', 1.9);
  c.of('boards').add(
    new T.CylinderGeometry(0.43, 0.43, 1.3, 22, 1, false, 0, Math.PI)
      .rotateZ(Math.PI / 2)
      .rotateY(0)
      .translate(0, 0, 0.43),
    0,
    0,
    0,
    '#8a5e38',
  );
  c.of('boards').box(0, -0.02, 0.43, 1.28, 0.05, 0.84, '#5f3f25');
  c.of('gold').box(0, -0.1, 0.86, 0.2, 0.22, 0.06, '#c9a24a');
  g.lid = c.mesh('free');
  g.lid.position.set(0, 0.62, -0.43);
  g.add(b.mesh('free'), g.lid);
  return g;
}
function dig() {
  if (!huntOn() || HU.near < 4) return;
  const p = HU.p.clone(),
    got = (G.hu?.g || []).filter(k => FINDS.some(f => f[0] === k)),
    left = FINDS.filter(f => !got.includes(f[0])),
    f = left.length ? left[Math.floor(seed(utcDay() + G.k * 31)() * left.length)] : null;
  G.hu = { d: utcDay(), g: f ? [...got, f[0]] : got, n: num(G.hu?.n, 0, 1e5) + 1 };
  HU.p = null;
  HU.near = 0;
  const m = (HU.box = chestMesh());
  m.position.copy(p);
  m.y0 = p.y;
  m.rotation.y = Math.PI / 4;
  HU.open = 0;
  land[0].add(m);
  P.dir = Math.atan2(p.x - P.p.x, p.z - P.p.z);
  if (Math.hypot(p.x - P.p.x, p.z - P.p.z) < 1.6) P.p.set(p.x - Math.sin(P.dir) * 1.7, P.p.y, p.z - Math.cos(P.dir) * 1.7);
  burst(p.clone().add(V(0, 0.4, 0)), 34, ['#6e5136', '#8b6a48', '#5a4331'], 7);
  playSound('mine', p);
  gesture('cheer');
  const all = f && left.length === 1,
    g = grant((all ? 120 : 26) * fl, 'from a buried chest');
  xp(all ? 120 : 40);
  entry(`chest ${f ? f[0] : 'found'}`);
  tick('dig', 1);
  save();
  publish();
  setTimeout(() => {
    burst(p.clone().add(V(0, 1.2, 0)), 44, [YE, GR, '#fff'], 9);
    sfx.build();
    popUp('solc', g);
  }, 850);
  setTimeout(() => {
    if (IN || RC.on || !play) return;
    sheet(f ? f[1] : 'A chest full of coins', [
      ...(f ? [para(f[2])] : []),
      para(
        f
          ? `Find ${got.length + 1} of ${FINDS.length}. ${g} SOLC for you.${all ? ' You have the whole set. The golden paint is yours: see Look, Vehicle.' : ''}`
          : `${g} SOLC for you.`,
      ),
      fineP(`The next chest is buried in ${inTime(864e5 - (Date.now() % 864e5))}. Nobody knows where yet.`),
      btn('Keep it', shutAll, false, 'go'),
    ]);
  }, 1900);
}
const huntSay = () => (home() ? say('Something is buried here', huntHint() + ' Listen for the beeps.', 6) : go(G.k));
const huntList = () => {
  const L = FINDS.filter(f => (G.hu?.g || []).includes(f[0]));
  return L.length
    ? [
        el('h3', {}, `Buried things: ${L.length} of ${FINDS.length}`),
        el('ul', { class: 'notes' }, ...L.map(f => el('li', {}, el('b', {}, f[1] + ' '), f[2]))),
      ]
    : [];
};
