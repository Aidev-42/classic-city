/* ================= The Projects District: who else builds on Solana Classic =================
   Every project in game/projects.json has a building on Genesis. To add one, only that file changes.
   The buildings are ordinary houses of the block: they stand on the grid, have a door and light at night. */
// nobody can build these two: no page offers them, and the server does not know them
TYPE.project = { n: 'Project', g: '', c: {}, t: 0, u: 1e9, max: 1, d: '' };
TYPE.lot = { n: 'Free lot', g: '', c: {}, t: 0, u: 1e9, max: 1, d: '' };
const siteOf = p => p.website || p.github || p.x,
  hostOf = u => new URL(u).hostname.replace(/^www\./, ''),
  // letters that can be read on this color
  inkOn = c => {
    const n = parseInt(c.slice(1), 16);
    return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150 && '#14201b') || '#ffffff';
  };
const projectLots = () =>
  LOTS.map(([i, j], n) => {
    const b = newB(PROJECTS[n] ? 'project' : 'lot', i, j);
    b.pj = PROJECTS[n];
    b.k = n;
    return b;
  });
const districtHere = () => HERE.k === 0 && !!land[0];
/* the ways between the houses: one from the square, one in front of every row */
const DPATHS = [
  [-2.9, DIS.z0 + 1, 2.9, DIS.z1 - 1],
  ...[...new Set(LOTS.map(l => l[1]))].map(j => [DIS.x0 + 1, j * TS + 3.5, DIS.x1 - 1, j * TS + 8.4]),
];
const onPath = (x, z) => DPATHS.some(([a, b, c, d]) => x > a - 0.4 && x < c + 0.4 && z > b - 0.4 && z < d + 0.4);

/* ---------- pictures: the logo, and the board inside. Each is drawn once and kept ---------- */
const PJT = new Map(),
  pjTex = (key, w, h, draw) => PJT.get(key) || PJT.set(key, draw(w, h)).get(key),
  BIGL = s => `900 ${s}px "Big Shoulders Display","Arial Narrow",Arial,sans-serif`,
  TXTL = s => `600 ${s}px Barlow,Arial,sans-serif`;
function logoTex(p) {
  return pjTex('logo ' + p.name, 256, 256, (w, h) => {
    let c0;
    const t1 = tex(w, h, c => {
      c0 = c;
      c.fillStyle = p.color;
      c.fillRect(0, 0, w, h);
      if (p.logo) return;
      // no picture: the first letters of the name
      const s = p.name
        .split(/\s+/)
        .map(q => q[0])
        .join('')
        .slice(0, 3)
        .toUpperCase();
      c.fillStyle = inkOn(p.color);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = BIGL(s.length > 2 ? 128 : 168);
      c.fillText(s, w / 2, h * 0.53);
    });
    if (p.logo) {
      const i = new window.Image();
      i.onload = () => {
        const k = Math.min(w / i.width, h / i.height);
        c0.imageSmoothingQuality = 'high';
        c0.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k);
        t1.needsUpdate = true;
      };
      i.src = p.logo;
    }
    return t1;
  });
}
/* text in lines that fit. Gives back where the next line would stand */
function lines(c, s, x, y, w, lh, most = 9) {
  const L = [''];
  for (const q of s.split(/\s+/)) {
    const n = L.at(-1) ? L.at(-1) + ' ' + q : q;
    if (c.measureText(n).width > w && L.at(-1)) L.push(q);
    else L[L.length - 1] = n;
  }
  L.slice(0, most).forEach((l, i) => c.fillText(l, x, y + i * lh, w));
  return y + Math.min(most, L.length) * lh;
}
const boardTex = p =>
  pjTex('board ' + p.name, 1024, 480, (w, h) =>
    tex(w, h, c => {
      c.fillStyle = '#f3efe4';
      c.fillRect(0, 0, w, h);
      c.fillStyle = p.color;
      c.fillRect(0, 0, w, 118);
      c.fillStyle = inkOn(p.color);
      c.textBaseline = 'alphabetic';
      c.font = BIGL(84);
      c.fillText(p.name.toUpperCase(), 44, 90, w - 88);
      c.fillStyle = '#1d2a25';
      c.font = TXTL(40);
      const y = lines(c, p.short, 44, 178, w - 88, 48, 2);
      c.fillStyle = '#48554f';
      c.font = TXTL(31);
      lines(c, p.about, 44, y + 12, w - 88, 40, 6);
    }),
  );
const picM = new Map(),
  /* a picture on a wall. It shines a little after dark, as the signs of the shops do */
  framed = (t1, w, h) => {
    let m = picM.get(t1);
    if (!m) {
      m = std({ map: t1, emissiveMap: t1, emissive: 0xffffff, roughness: 0.6 });
      m.emissiveIntensity = 0.06 + mix * 0.9;
      signMs.push(new WeakRef(m));
      picM.set(t1, m);
    }
    return new T.Mesh(new T.PlaneGeometry(w, h), m);
  };

/* ---------- the buildings: three kinds, in turns ---------- */
MORE.project = ({ b, g, K, S, glow, l }) => {
  const p = l.pj,
    v = l.k % 3,
    c = p.color,
    logo = (s, x, y, z, ry = 0) => {
      const q = framed(logoTex(p), s, s);
      q.position.set(x, y, z);
      q.rotation.y = ry;
      g.add(q);
      b.of('metal');
      if (ry) b.box(x - 0.06, y - s / 2 - 0.07, z, 0.1, s + 0.14, s + 0.14, DRK);
      else b.box(x, y - s / 2 - 0.07, z - 0.06, s + 0.14, s + 0.14, 0.1, DRK);
    };
  K.pad('paving', '#b3aca0');
  let top;
  if (v === 0) {
    // a hall of glass and light concrete
    top = 4.1;
    b.of('concrete').box(0, 0.05, -0.6, 6, 0.3, 4.9, '#8f8b83');
    b.of('concrete').box(0, 0.35, -0.6, 5.7, top - 0.35, 4.6, '#d6d2c6');
    b.of('smooth').box(0, 0.42, 1.72, 5.1, 2.4, 0.12, '#23282b').box(2.87, 0.42, -0.6, 0.12, 2.4, 4, '#23282b');
    b.of('glass');
    for (let i = 0; i < 4; i++) if (i !== 1) K.pane('z', 1.79, -1.88 + i * 1.25, 0.5, 1.16, 2.22, 1.1);
    for (let i = 0; i < 3; i++) K.pane('x', 2.94, -1.9 + i * 1.3, 0.5, 1.2, 2.22, 0.95);
    K.door('z', 1.76, -0.63, '#2c3330', 1.05, 2.1, 1);
    b.of('paint').box(0, 2.95, 2.25, 6, 0.16, 1.5, c);
    b.of('metal')
      .limb([-2.8, 0.1, 2.9], [-2.8, 2.95, 2.9], 0.05, 0.05, '#3a4044', 8)
      .limb([2.8, 0.1, 2.9], [2.8, 2.95, 2.9], 0.05, 0.05, '#3a4044', 8);
    K.flat(0, -0.6, 5.8, 4.7, top, { ac: 1, c: '#c9c5ba' });
    S(p.name.toUpperCase(), 3.7, 0.56, 0, 0, 3.62, 1.76, c);
    logo(1.7, -1.6, top + 1.45, -0.2);
    b.of('metal').box(-1.6, top, -0.36, 0.1, 0.7, 0.1, DRK);
  } else if (v === 1) {
    // a brick house with a steep roof and tall windows
    top = 3.5;
    b.of('concrete').box(0, 0.05, -0.6, 5.9, 0.4, 4.9, '#8d877c');
    b.of('brick').box(0, 0.45, -0.6, 5.6, top - 0.45, 4.6, '#96604a');
    b.of('concrete').box(0, top - 0.05, -0.6, 5.8, 0.16, 4.8, '#cbc5b7');
    for (const x of [-2, 2]) K.win('z', 1.72, x, 0.95, 1.1, 1.75, { q: 1, gl: 1.2 });
    K.rows('x', 2.82, -0.6, 4.2, 0.95, 1, 2, 3, { w: 0.85, h: 1.75, q: 0.9 });
    K.door('z', 1.72, 0, c, 1.15, 2.15, 1);
    b.of('tiles').gable(0, top + 0.1, -0.6, 4.6, 1.75, 5.6, '#56524f', 0.3, 1, ['brick', '#96604a']);
    S(p.name.toUpperCase(), 3.4, 0.5, 0, 0, 3.12, 1.76, c);
    // the logo hangs at the corner, where both streets see it
    logo(1.3, 2.89, 2.45, 1.95, Math.PI / 2);
    b.of('metal').box(2.8, 3.1, 1.95, 0.2, 0.08, 0.08, DRK);
    bushes(g, [
      [-1.95, 2.35, 0.55],
      [1.95, 2.35, 0.55],
    ]);
  } else {
    // a studio of wood with a tower that carries the logo
    top = 3.2;
    b.of('concrete').box(0, 0.05, -0.6, 5.9, 0.3, 4.9, '#8f8b83');
    b.of('siding').box(0.7, 0.35, -0.6, 4.3, top - 0.35, 4.5, '#c9b08a');
    b.of('concrete').box(-1.95, 0.35, -0.3, 1.9, 5.2, 4, '#d6d2c6');
    b.of('smooth').box(1.25, 0.6, 1.66, 2.9, 1.9, 0.1, '#23282b');
    b.of('glass');
    for (const x of [0.55, 1.95]) K.pane('z', 1.73, x, 0.7, 1.3, 1.7, 1.1);
    K.rows('x', 2.87, -0.6, 4, 0.95, 1, 2, 2, { w: 1.2, h: 1.3, q: 1 });
    K.door('z', 1.72, -1.95, c, 1.05, 2.1, 1);
    K.flat(0.7, -0.6, 4.4, 4.6, top, { ac: 1, c: '#a58f6c' });
    b.of('paint').box(-1.95, 5.55, -0.3, 2.1, 0.16, 4.2, c).box(1.25, 2.62, 2.05, 3.2, 0.1, 0.9, c);
    S(p.name.toUpperCase(), 2.7, 0.44, 0, 1.02, 3.02, 1.7, c);
    logo(1.5, -1.95, 4.2, 1.8);
    bushes(g, [
      [1.1, 2.7, 0.5],
      [2.3, 2.7, 0.5],
    ]);
  }
  K.lampPost(2.95, 2.95, 2.5);
  glow(0, 2.3, 3, 7.5, '#ffe2b8', 1.1);
  glow(2.95, 2.5, 2.95, 5, '#ffbd78', 0.8);
};
/* a lot that nobody has yet: a lawn, four posts with a rope, and a sign */
MORE.lot = ({ b, g, K, S, glow }) => {
  b.of('concrete').box(0, -2.4, 0, 6.86, 2.46, 6.86, '#8f8b83');
  b.of('grass').box(0, 0, 0, 6.6, 0.1, 6.6, '#a9bb86');
  for (const [x, z] of [
    [-2.9, -2.9],
    [2.9, -2.9],
    [2.9, 2.6],
    [-2.9, 2.6],
  ])
    b.of('boards').cyl(x, 0.05, z, 0.06, 0.07, 0.95, '#8b6a48', 0, 8);
  b.of('cloth');
  for (const [x0, z0, x1, z1] of [
    [-2.9, -2.9, 2.9, -2.9],
    [2.9, -2.9, 2.9, 2.6],
    [-2.9, 2.6, -2.9, -2.9],
  ])
    b.limb([x0, 0.85, z0], [(x0 + x1) / 2, 0.62, (z0 + z1) / 2], 0.02, 0.02, '#d9d2c1', 5).limb(
      [(x0 + x1) / 2, 0.62, (z0 + z1) / 2],
      [x1, 0.85, z1],
      0.02,
      0.02,
      '#d9d2c1',
      5,
    );
  b.of('boards').box(-1.5, 0.05, 0, 0.14, 1.9, 0.14, '#6e5136').box(1.5, 0.05, 0, 0.14, 1.9, 0.14, '#6e5136');
  S('FREE LOT', 2.6, 0.62, 0, 0, 1.62, 0.1, '#2b3a33');
  flowers(g, [
    [-1.9, 0.6, 0.8, 0.12],
    [-1.2, 0.5, 0.7, 0.12],
    [1.3, 0.6, 0.8, 0.12],
    [2, 0.5, 0.7, 0.12],
  ]);
  glow(0, 1.7, 1.2, 4, '#ffd9a0', 0.5);
};

/* ---------- the street: ways, lamps, benches, and the arch with the name ---------- */
function projectStreet() {
  if (!districtHere()) return;
  const g = new T.Group(),
    b = new Batch(),
    K = kit(b, 5),
    { x: gx, z: gz } = DIS.gate;
  DPATHS.forEach(([x0, z0, x1, z1], i) =>
    b.of('paving').box((x0 + x1) / 2, -0.3, (z0 + z1) / 2, x1 - x0, 0.35 + (i ? 0 : 0.012), z1 - z0, i ? '#bdb5a6' : '#c9c1b1'),
  );
  // the arch
  for (const s of [-1, 1]) {
    b.of('concrete').box(gx + s * 3.3, -0.3, gz, 0.8, 0.8, 0.8, '#a39d91');
    b.of('metal').box(gx + s * 3.3, 0.5, gz, 0.26, 4.9, 0.26, '#2f3a36');
    b.of('light').ball(gx + s * 3.3, 5.62, gz, 0.2, '#ffe6b8', 1.8, 2);
  }
  b.of('metal')
    .box(gx, 3.3, gz, 6.9, 0.12, 0.2, '#2f3a36')
    .box(gx, 5.2, gz, 6.9, 0.12, 0.2, '#2f3a36')
    .box(gx, 3.42, gz, 6.4, 1.78, 0.1, '#16231d');
  for (const s of [1, -1])
    for (const [w, y, tw, h, c] of [
      ['PROJECTS DISTRICT', 4.62, 6, 0.98, '#16231d'],
      ['Projects building on Solana Classic', 3.78, 6, 0.6, '#1f5a3a'],
    ]) {
      const q = sign(w, tw, h, 0, 0, c);
      q.position.set(gx, y, gz + s * 0.07);
      if (s < 0) q.rotation.y = Math.PI;
      g.add(q);
    }
  LT0.push([gx, 3.4, gz + 1.6, 7, '#ffd9a0', 1], [gx, 3.4, gz - 1.6, 7, '#ffd9a0', 0.8]);
  // lamps and benches along the way, never on it
  const rows = [...new Set(LOTS.map(l => l[1]))].sort((p, q) => p - q);
  for (const j of rows)
    for (const x of [3.3, 14]) {
      if (x > DIS.x1) continue;
      const z = j * TS + (x < 4 ? 3.9 : 0);
      K.lampPost(x, z, 3.1);
      LT0.push([x, 3, z, 7, '#ffbd78', 1]);
      if (x > 4) {
        K.bench(x, z + 1.6, 0);
        K.bench(x, z - 1.6, Math.PI);
      }
    }
  g.add(b.mesh(0));
  land[0].add(g);
  bushes(g, [
    [gx - 4.4, gz, 0.8],
    [gx + 4.4, gz, 0.8],
    ...rows.flatMap(j => [
      [12.6, j * TS + 2.6, 0.6],
      [15.4, j * TS + 2.6, 0.6],
    ]),
  ]);
  flowers(
    g,
    rows.flatMap(j => [-1, 0, 1].map(k => [14 + k * 0.7, j * TS - 2.9, 0.8, 0.05])),
  );
}
/* the first steps under the arch */
let disSaid = false;
function districtTick() {
  if (HERE.k || IN || !play || RC.on) return;
  const d = disD(P.p.x, P.p.z);
  if (d > 30) disSaid = false;
  else if (d < 1 && !disSaid) {
    disSaid = true;
    say('Projects District', 'Projects building on Solana Classic. Walk in and look around.', 4);
  }
}
/* on the map: a frame around it, and the name on the large one */
function mapDistrict(x, X, Z, big, s) {
  x.strokeStyle = '#ffd24a';
  x.lineWidth = big ? 3 : 2;
  x.strokeRect(X(DIS.x0), Z(DIS.z0), (DIS.x1 - DIS.x0) * s, (DIS.z1 - DIS.z0) * s);
  if (!big) return;
  x.font = '800 17px Barlow,sans-serif';
  x.textAlign = 'center';
  x.strokeStyle = '#06120e';
  x.lineWidth = 5;
  x.fillStyle = '#ffd24a';
  const at1 = [X((DIS.x0 + DIS.x1) / 2), Z(DIS.z1) + 20];
  x.strokeText('Projects District', ...at1);
  x.fillText('Projects District', ...at1);
}

/* ---------- inside ---------- */
ROOMS.project = k => ({
  w: 8.4,
  d: 7,
  f: k % 3 === 1 ? WOODF : TILEF,
  wall: ['plaster', ['#e4e0d6', '#dcd3c2', '#dfe3dc'][k % 3]],
  it: [
    ['sofa', -3.2, 1.7, 1, '#4c5f58'],
    ['plant', -3.7, -3, 0],
    ['plant', 3.7, -3, 0],
    ['lamp', -3.75, 0.2, 0],
    ['desk', 2.5, 0.2, 3],
    ['shelf', -3.95, -1.5, 1, 1.5, 40 + k],
  ],
  who: [[-1.9, -1.2, 0.5, 9]],
  use: [
    [0.6, -1.9, 'Read about it'],
    [1.4, 0.2, 'Visit project'],
  ],
  more(g, b, W1, D1) {
    const p = b.pj,
      q = framed(boardTex(p), 4.7, 2.2),
      l = framed(logoTex(p), 1.7, 1.7),
      f = new Batch();
    q.position.set(1.2, 1.72, -D1 + 0.1);
    l.position.set(-2.55, 1.75, -D1 + 0.1);
    f.of('metal')
      .box(1.2, 0.56, -D1 + 0.04, 4.86, 2.32, 0.08, DRK)
      .box(-2.55, 0.84, -D1 + 0.04, 1.84, 1.84, 0.08, DRK)
      .of('light')
      .box(1.2, 2.93, -D1 + 0.16, 4.6, 0.04, 0.08, '#ffe9c8', 1.8)
      // a carpet in the color of the project
      .of('cloth')
      .box(0.6, 0.005, 0.6, 3.6, 0.02, 2.2, p.color);
    const m = f.mesh('free', 1, false);
    m.receiveShadow = false; // so flat that the soft shadows would find it in its own way
    g.add(q, l, m);
  },
});

/* ---------- the pages ---------- */
const LINKN = { website: 'Website', x: 'X', github: 'GitHub' },
  // a real link, so everybody sees where it goes before it opens
  linkTo = (u, text, cls = '') => el('a', { class: 'btnA ' + cls, href: u, target: '_blank', rel: 'noopener noreferrer' }, text),
  careful = () =>
    fineP('These sites belong to their makers, not to Classic City. Never type your recovery code or the words of your wallet there.');
/* b: the house on the street. w: who told you */
function projectSheet(p, b, w) {
  sheet(p.name, [
    w ? para(`${w.n}: "Welcome! ${p.short}. Have a look."`) : para(p.short + '.'),
    para(p.about),
    el('div', { class: 'btns' }, linkTo(siteOf(p), `Visit project: ${hostOf(siteOf(p))}`, 'go')),
    el(
      'div',
      { class: 'btns' },
      ...Object.keys(LINKN)
        .filter(k => p[k] && p[k] !== siteOf(p))
        .map(k => linkTo(p[k], LINKN[k])),
      b && !IN && Math.hypot(b.x - P.p.x, b.z - P.p.z) < 16 ? btn('Go inside', () => enterB(b)) : '',
    ),
    careful(),
  ]);
}
const ASKFORM = 'https://github.com/Aidev-42/classic-city/issues/new?template=project.yml';
function lotSheet() {
  sheet('Free lot', [
    para('Do you build something on Solana Classic? This place can be yours. A building costs nothing.'),
    para('Ask for it with a short form on GitHub, or write to @PlayClassicCity on X.'),
    el('div', { class: 'btns' }, linkTo(ASKFORM, 'Ask for this lot', 'go'), linkTo('https://x.com/PlayClassicCity', '@PlayClassicCity')),
  ]);
}
OUT.lot = ['Ask about this lot', lotSheet];
/* everybody on one page: from the sign, from the map and from More */
function districtSheet() {
  const near = HERE.k === 0 && disD(P.p.x, P.p.z) < 6;
  sheet('Projects District', [
    para('Projects building on Solana Classic. Each one has a building on Genesis.'),
    near || G.step < 4 ? null : el('div', { class: 'btns' }, btn('Take me there', toDistrict, false, 'go')),
    ...PROJECTS.map(p =>
      el(
        'div',
        { class: 'cd pjc' },
        el('b', {}, el('i', { style: 'background:' + p.color }), ' ' + p.name),
        el('em', {}, p.short + '.'),
        el(
          'div',
          { class: 'two' },
          linkTo(siteOf(p), 'Visit project'),
          btn('Read more', () => projectSheet(p)),
        ),
      ),
    ),
    PROJECTS.length < 12 ? el('div', { class: 'btns' }, btn('Add your project', lotSheet)) : null,
    careful(),
  ]);
}
function toDistrict() {
  const put1 = () => {
    P.p.set(DIS.gate.x, 0, DIS.gate.z - 2.6);
    P.v.set(0, 0, 0);
    P.dir = 0;
    safe.copy(P.p);
    look.copy(P.p);
  };
  if (IN) closeRoom();
  if (HERE.k) go(0, 0, false, false, put1);
  else (shutAll(), put1());
}
$('disB').onclick = districtSheet;
