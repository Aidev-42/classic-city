/* ================= Relics: small pieces of the history of Solana, hidden behind old houses =================
   One on every block. The facts come from the project's own history page and its reports. */
const RELICS = [
  [
    'surf',
    'A surfboard',
    'Solana is named after Solana Beach, a small town north of San Diego. Three of its builders lived and surfed there.',
  ],
  [
    'paper',
    'An old paper',
    'November 2017: Anatoly Yakovenko publishes his paper about Proof of History, a clock for computers that do not trust each other.',
  ],
  ['loom', 'A weaving loom', 'The project was first called Loom. Another one had almost the same name, so in 2018 it became Solana.'],
  [
    'silk',
    'A roll of silk',
    'February 2018: the first public prototype has the name Silk. It handles 10,000 signed transactions in about half a second.',
  ],
  ['gear', 'A rusty gear', 'The first version was written in C. Greg Fitzgerald asked for Rust. Two weeks later all of it had moved.'],
  ['gpu', 'A graphics card', 'Stephen Akridge let graphics cards check the signatures. That made the network a lot faster.'],
  ['lamps', 'Small green lamps', 'July 2018: a test network of 50 nodes reaches 250,000 transactions a second in short bursts.'],
  ['cake', 'A birthday cake', 'Mainnet Beta started on 16 March 2020. The cake is still fresh. Nobody knows why.'],
  [
    'alarm',
    'An alarm clock',
    'September 2021: the network stands still for 17 hours, until its validators start it again together. That is why the cluster stops here too.',
  ],
  [
    'key',
    'A big key',
    'After a stop, at least 80% of the stake has to come back before new blocks are made. On Genesis that is 4 of 5 nodes.',
  ],
  ['glass', 'An hourglass', 'A slot takes about 0.4 seconds, and a leader gets four of them in a row. Then it is somebody else’s turn.'],
  ['snail', 'A tiny snail', 'It is not slow. It checks every hash.'],
];
let RELIC = null;
const relicOf = k => RELICS[(k * 5 + 3) % RELICS.length];
const relicMesh = k => {
  const b = new Batch();
  relicOn(b, k, 0.35);
  return b.mesh(0);
};
/* a relic on its stone, or on a stand in the museum. y is where it stands */
function relicOn(b, k, y) {
  const w = '#e8e3d6';
  if (y < 0.5) b.of('rock').cyl(0, -0.2, 0, 0.62, 0.75, 0.55, '#b9b3a6', 0, 22);
  if (k === 'surf')
    b.of('smooth')
      .add(new T.SphereGeometry(1, 20, 14).scale(0.3, 1.05, 0.07), 0, y + 1, 0, '#35b7d6', 0, 0.5)
      .add(new T.SphereGeometry(1, 20, 14).scale(0.06, 1.0, 0.085), 0, y + 1, 0, '#fff', 0, 0.5);
  if (k === 'paper')
    b.of('cloth')
      .box(0, y, 0, 0.8, 0.95, 0.03, w, 0, 0.5)
      .of('smooth')
      .ball(0.2, y + 0.18, 0.16, 0.07, '#a23a2c', 0, 1);
  if (k === 'loom' || k === 'silk')
    b.of('boards')
      .box(-0.5, y, 0, 0.09, 1.1, 0.09, '#8b6a48')
      .box(0.5, y, 0, 0.09, 1.1, 0.09, '#8b6a48')
      .box(0, y + 1.02, 0, 1.1, 0.09, 0.09, '#8b6a48')
      .of('cloth')
      .box(
        0,
        y + (k === 'silk' ? 0.35 : 0.1),
        0,
        0.86,
        k === 'silk' ? 0.6 : 0.8,
        k === 'silk' ? 0.34 : 0.03,
        k === 'silk' ? '#b48bff' : '#4a9a6a',
      );
  if (k === 'gear') {
    b.of('metal').add(new T.TorusGeometry(0.42, 0.14, 12, 30), 0, y + 0.62, 0, '#9a5a34', 0, 0.6);
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628;
      b.add(new T.BoxGeometry(0.16, 0.2, 0.2).translate(0, 0.6, 0), 0, y + 0.62, 0, '#9a5a34', 0, 0.6, 0, a);
    }
  }
  if (k === 'gpu')
    b.of('metal')
      .box(0, y + 0.2, 0, 1.2, 0.62, 0.2, '#23282b')
      .add(new T.TorusGeometry(0.2, 0.05, 10, 24), -0.3, y + 0.5, 0.12, '#8a9194')
      .add(new T.TorusGeometry(0.2, 0.05, 10, 24), 0.3, y + 0.5, 0.12, '#8a9194')
      .of('light')
      .box(0, y + 0.84, 0, 1.1, 0.03, 0.12, '#9dff7a', 1.8);
  if (k === 'lamps')
    for (let i = 0; i < 9; i++) b.of('light').ball(((i % 3) - 1) * 0.3, y + 0.15 + ((i / 3) | 0) * 0.3, 0, 0.09, '#9dff7a', 2.2, 1);
  if (k === 'cake') {
    b.of('smooth')
      .cyl(0, y, 0, 0.5, 0.5, 0.34, '#f0d9c4', 0, 30)
      .cyl(0, y + 0.34, 0, 0.36, 0.36, 0.28, '#ff9ab4', 0, 30);
    for (let i = 0; i < 5; i++)
      b.of('smooth')
        .cyl(Math.cos(i * 1.257) * 0.22, y + 0.62, Math.sin(i * 1.257) * 0.22, 0.02, 0.02, 0.2, '#fff', 0, 6)
        .of('light')
        .ball(Math.cos(i * 1.257) * 0.22, y + 0.87, Math.sin(i * 1.257) * 0.22, 0.045, '#ffd48a', 3, 0);
  }
  if (k === 'alarm')
    b.of('metal')
      .add(new T.CylinderGeometry(0.42, 0.42, 0.22, 30).rotateX(Math.PI / 2), 0, y + 0.5, 0, '#c8352b')
      .add(new T.CylinderGeometry(0.35, 0.35, 0.24, 30).rotateX(Math.PI / 2), 0, y + 0.5, 0, w)
      .ball(-0.26, y + 0.98, 0, 0.15, '#c8352b', 0, 1)
      .ball(0.26, y + 0.98, 0, 0.15, '#c8352b', 0, 1)
      .box(0, y + 0.5, 0.13, 0.04, 0.26, 0.02, '#111');
  if (k === 'key')
    b.of('gold')
      .add(new T.TorusGeometry(0.24, 0.07, 12, 26), 0, y + 1.05, 0, '#c9a24a')
      .cyl(0, y + 0.05, 0, 0.06, 0.06, 0.8, '#c9a24a', 0, 12)
      .box(0.14, y + 0.12, 0, 0.24, 0.09, 0.07, '#c9a24a')
      .box(0.12, y + 0.3, 0, 0.2, 0.09, 0.07, '#c9a24a');
  if (k === 'glass')
    b.of('gold')
      .cyl(0, y, 0, 0.36, 0.36, 0.07, '#94804f', 0, 26)
      .cyl(0, y + 1, 0, 0.36, 0.36, 0.07, '#94804f', 0, 26)
      .of('glass')
      .add(new T.ConeGeometry(0.28, 0.48, 24), 0, y + 0.3, 0, '#e9d9a4')
      .add(new T.ConeGeometry(0.28, 0.48, 24).rotateX(Math.PI), 0, y + 0.76, 0, '#cfe6ea');
  if (k === 'snail')
    b.of('smooth')
      .add(new T.SphereGeometry(1, 20, 12).scale(0.55, 0.12, 0.2), 0.05, y + 0.1, 0, '#c9b08a')
      .add(new T.SphereGeometry(0.33, 22, 16).scale(1, 1, 0.7), -0.1, y + 0.44, 0, '#b0713c')
      .limb([0.5, y + 0.15, 0], [0.58, y + 0.5, 0], 0.09, 0.07, '#c9b08a', 10)
      .ball(0.62, y + 0.62, 0.07, 0.04, '#111', 0, 0)
      .ball(0.62, y + 0.62, -0.07, 0.04, '#111', 0, 0);
}
/* behind one of the old houses, on the side that the camera does not see */
function relicPlace() {
  RELIC = null;
  if (!old.length || !land[0]) return;
  const r = seed(RSEED(HERE.k) + 91);
  r();
  const near1 = old.filter(o => Math.hypot(o.x, o.z) < 105 && !east(o)),
    L = near1.length ? near1 : old,
    o = L[(r() * L.length) | 0],
    [id, n, x] = relicOf(HERE.k);
  RELIC = { id, n, x, p: V(o.x - 3.7, height(o.x - 3.7, o.z - 3.5), o.z - 3.5), told: false, m: null };
  if (G.rl.includes(id)) return;
  RELIC.m = relicMesh(id);
  RELIC.m.position.copy(RELIC.p);
  RELIC.m.rotation.y = Math.PI / 4;
  land[0].add(RELIC.m);
  LT0.push([RELIC.p.x, RELIC.p.y + 1, RELIC.p.z, 4, '#9dff7a', 0.8]);
}
function relicTick() {
  if (!RELIC?.m) return;
  const d = Math.hypot(RELIC.p.x - P.p.x, RELIC.p.z - P.p.z);
  if (d < 24 && !RELIC.told && wait <= 0 && !RC.on) {
    RELIC.told = true;
    tone(1040, 0.5, 'sine', 0.05);
    tone(1560, 0.6, 'sine', 0.04, 0.12);
    say('Something is hidden here', 'Look behind the old houses.', 3);
  }
  if (d > 2.3 || G.ride === 'ship') return;
  RELIC.m.parent?.remove(RELIC.m);
  RELIC.m = null;
  if (G.rl.includes(RELIC.id)) return;
  G.rl.push(RELIC.id);
  const all = G.rl.length >= RELICS.length,
    g = grant(all ? 150 : 15, 'for a relic');
  xp(all ? 200 : 35);
  entry(`relic ${RELIC.id}`);
  burst(RELIC.p.clone().add(V(0, 1.4, 0)), 40, [GR, YE, '#fff'], 8);
  sfx.build();
  save();
  sheet(RELIC.n, [
    para(RELIC.x),
    fineP(
      `Relic ${G.rl.length} of ${RELICS.length}. ${g} SOLC for you. ${all ? 'You have found them all. The history of Solana is in good hands.' : 'Every block hides another one.'}`,
    ),
    btn('Keep it', shutAll, false, 'go'),
  ]);
}
const relicList = () => [
  ...(G.pg
    ? [
        el('h3', {}, `The lost paper: ${G.pg} of ${PAGES.length} pages`),
        el(
          'ul',
          { class: 'notes' },
          ...PAGES.slice(0, G.pg).map(([n, x], i) => el('li', {}, el('b', {}, n + ' '), i === G.pg - 1 && PAGES[i][2] ? PAGES[i][2] : x)),
        ),
        ...(paperDone() ? [btn('Read the whole paper', paperSheet)] : []),
      ]
    : []),
  ...(G.rl.length
    ? [
        el('h3', {}, `Relics: ${G.rl.length} of ${RELICS.length}`),
        el('ul', { class: 'notes' }, ...RELICS.filter(r => G.rl.includes(r[0])).map(r => el('li', {}, el('b', {}, r[1] + ' '), r[2]))),
      ]
    : []),
];
