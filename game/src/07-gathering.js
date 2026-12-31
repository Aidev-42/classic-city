/* ================= Things to gather ================= */
const RES = {
  wood: { n: 'wood', k: '#c98a55' },
  stone: { n: 'stone', k: '#b8b2a6' },
  crystal: { n: 'crystal', k: '#b48bff' },
  chips: { n: 'chips', k: '#35dcff' },
  solc: { n: 'SOLC', k: YE },
};
const KIND = { tree: 'wood', rock: 'stone', gem: 'crystal', scrap: 'chips' };
const ck = (x, z) => Math.floor(x / 8) * 1000 + Math.floor(z / 8),
  east = p => p.x > riverX(p.z),
  flatAt = (x, z, s) => {
    const a = [height(x - s, z - s), height(x + s, z - s), height(x - s, z + s), height(x + s, z + s), height(x, z)];
    return Math.min(...a) > -0.3 && Math.max(...a) - Math.min(...a) < 0.95 && a[4] < 4;
  };
const near = (x, z, r, f) => {
  let b = null,
    d = r;
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      for (const n of cell.get(Math.floor(x / 8 + i) * 1000 + Math.floor(z / 8 + j)) || []) {
        const q = Math.hypot(n.x - x, n.z - z);
        if (q < d && f(n)) {
          d = q;
          b = n;
        }
      }
  return b;
};
const alive = n => !n.dead && n.hp[0] > 0;
const NG = {};
for (const k in looks) NG[k] = looks[k]().mesh(0).geometry;
const NGF = {}; // the light copies for far away
DET = 0.45;
for (const k in looks) NGF[k] = looks[k]().mesh(0).geometry;
DET = 1;
/* the colour of a blade of grass on this block */
const BLADES = {
    Meadow: ['#6f8a3c', '#93a04e'],
    Autumn: ['#9a8a3e', '#b59a4c'],
    Snowfield: ['#a9b19a', '#d5dad2'],
    Desert: ['#a8985c', '#c4b077'],
    Blossom: ['#7d9a4c', '#a9b85e'],
    Ashland: ['#5f5a48', '#7a7260'],
  },
  grassTone = n => {
    const q = BLADES[F?.b.n || 'Meadow'];
    return C1.set(q[0]).lerp(C2.set(q[1]), n);
  };
const M = new T.Matrix4(),
  Q = new T.Quaternion(),
  E = new T.Euler(),
  A = V();
/* only what stands near the camera is drawn: each set keeps all places and hands over the close ones.
   A set can have a light copy of its meshes. What stands further away goes there: fewer corners, and no shadow,
   because the picture of the shadows does not reach that far anyway */
let NS = [],
  nsX = 1e9,
  nsZ = 0,
  nsR = 0,
  nsD = true,
  nsL = 0;
const nearSet = (ms, far, card, wood) => {
  const m = ms[0],
    q = {
      ms,
      far,
      card,
      wood,
      n: m.count,
      src: m.instanceMatrix.array.slice(0, m.count * 16),
      cols: ms.map(x => (x.instanceColor ? x.instanceColor.array.slice(0, m.count * 3) : null)),
    };
  for (const x of [...ms, ...(far || []), ...(card || [])]) {
    x.instanceMatrix.setUsage(T.DynamicDrawUsage);
    x.instanceColor?.setUsage(T.DynamicDrawUsage);
  }
  NS.push(q);
  nsD = true;
  return q;
};
const handOver = (q, ms, i, c, o1 = 0) => {
  const s = q.src,
    o = i * 16,
    d = c * 16;
  for (let k = 0; k < ms.length; k++) {
    const a = ms[k].instanceMatrix.array,
      l = q.cols[k + o1];
    for (let w = 0; w < 16; w++) a[d + w] = s[o + w];
    if (l) {
      const e = ms[k].instanceColor.array;
      e[c * 3] = l[i * 3];
      e[c * 3 + 1] = l[i * 3 + 1];
      e[c * 3 + 2] = l[i * 3 + 2];
    }
  }
};
function gather(R) {
  // in thick fog nobody sees that far
  R = Math.min(R, scene.fog.far * 0.9);
  const near = lodAt();
  if (!nsD && nsL === near && Math.hypot(look.x - nsX, look.z - nsZ) < 4 && Math.abs(R - nsR) < 3) return;
  nsX = look.x;
  nsZ = look.z;
  nsR = R;
  nsL = near;
  nsD = false;
  const R1 = (R + 6) ** 2,
    L1 = near * near;
  for (const q of NS) {
    let c = 0,
      f = 0,
      e = 0;
    const s = q.src,
      L2 = q.card && drawCard(q.wood) ? cardAt() ** 2 : 1e9,
      gr = q === tufts, // blades of grass: fewer on simple devices, and none where nobody could see them
      N1 = gr ? q.n * grassF : q.n,
      far = gr ? Math.min(R1, 6400) : q.small ? Math.min(R1, 4900) : R1;
    for (let i = 0; i < N1; i++) {
      const o = i * 16,
        dx = s[o + 12] - nsX,
        dz = s[o + 14] - nsZ,
        d = dx * dx + dz * dz;
      if (!s[o + 5] || d > far) continue;
      // further out the grass stands less thick
      if (gr && d > 1100 && (i & 1 || (d > 2900 && i & 2))) continue;
      if (d > L2) {
        // the card has only the colour of the leaves
        handOver(q, q.card, i, e++, 1);
      } else if (q.far && d > L1) handOver(q, q.far, i, f++);
      else handOver(q, q.ms, i, c++);
    }
    for (const [ms, n] of [
      [q.ms, c],
      [q.far || [], f],
      [q.card || [], e],
    ])
      for (const m of ms) {
        m.count = n;
        m.visible = n > 0;
        if (!n) continue;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
  }
  rootShade();
  cityBits();
}
/* the small things that belong to a house are not drawn when it is far away, and further out they throw no shadow */
function cityBits() {
  const a = bitsAt() ** 2;
  for (const b of cur)
    for (const g of b.g || []) {
      const d = (b.x - nsX) ** 2 + (b.z - nsZ) ** 2;
      for (const m of g.children)
        if (m.isInstancedMesh) {
          m.visible = d < a;
          m.castShadow = d < a * 0.3;
        }
    }
}
function plot(n) {
  const q = INS[n.kind + (n.v ?? '')];
  if (!q) return;
  const s = alive(n, 0) ? n.s * (1 - (n.t[0] > 0 ? 0.12 : 0)) : 0;
  M.compose(A.set(n.x, n.y, n.z), Q.setFromEuler(E.set(0, n.ry, 0)), V(s, s, s)).toArray(q.src, n.k * 16);
  if (n.sk !== undefined) {
    // a tree that somebody took leaves its stump until it grows again
    const c = !n.dead && !alive(n) ? Math.min(1.15, n.s) : 0;
    M.compose(A.set(n.x, n.y, n.z), Q, V(c, c, c)).toArray(INS.stump.src, n.sk * 16);
  }
  nsD = true;
}
/* no two crowns have the same green: neighbours are alike, and here and there one is older, drier or fresher */
const leafTint = (n, c) => {
  const l = 0.8 + hash2(c, 1.7) * 0.36,
    h = (noise(n.x * 0.06 + 20, n.z * 0.06) - 0.5) * 0.34 + (hash2(c, 5.1) - 0.5) * 0.24, // warm or cool
    old1 = hash2(c, 9.3) > 0.93 ? 0.22 : 0;
  return C1.setRGB(l * (1 + h * 0.75 + old1), l * (1 + h * 0.12), l * (1 - h * 0.9 - old1));
};
const LT0 = [];
const land = [null, null];
const flat4 = (r, h) => {
  const g = new T.ConeGeometry(r, h, 4).toNonIndexed();
  g.computeVertexNormals();
  return g;
};
const WHT = '#e9e6de',
  DRK = '#2b2f33',
  LED = GR;
const cottage = v => {
  const b = new Batch(),
    K = kit(b, v * 7 + 3),
    brick = v === 1,
    w = ['#cfc0a3', '', '#b9bdb4'][v],
    m = brick ? 'brick' : 'plaster',
    c = brick ? '#94604a' : w;
  b.of('rock').box(0, -1.6, 0, 4.7, 1.9, 4.1, '#cfc8ba');
  b.of(m).box(0, 0.3, 0, 4.5, 2.5, 3.9, c);
  b.of(v === 2 ? 'boards' : 'tiles').gable(0, 2.8, 0, 3.9, 1.75, 4.5, ['#8a4a38', '#5b5f63', '#7b6a55'][v], 0.4, 1, [m, c]);
  b.of('brick').box(-1.3, 3.2, -0.7, 0.55, 1.8, 0.55, '#7d4c3e');
  K.door('z', 1.95, 0.3, ['#4a5d52', '#5b4030', '#3f4c5c'][v], 0.9, 1.9);
  for (const x of [-1.4, 1.6]) K.win('z', 1.95, x, 1, 0.8, 1.05, { sh: ['#4a5d52', '#6b4438', '#3f4c5c'][v], q: 0.8 });
  for (const z of [-1, 0.9]) K.win('x', 2.25, z, 1, 0.8, 1.05, { q: 0.8 });
  K.win('x', 2.25, 0, 3.15, 0.55, 0.6, { sill: 0 });
  return b;
};
const CG = [0, 1, 2].map(v => cottage(v).mesh(0).geometry),
  CGF = (() => {
    DET = 0.45;
    const g = [0, 1, 2].map(v => cottage(v).mesh(0).geometry);
    DET = 1;
    return g;
  })();
function poiMesh(p) {
  const b = new Batch(),
    K = kit(b, 9);
  if (p.k === 'snail') {
    const z = '#d2cabb';
    b.of('concrete')
      .cyl(0, -1.2, 0, 4.6, 4.9, 1.5, '#a39d91', 0, 40)
      .of('rock')
      .add(new T.SphereGeometry(1, 26, 14).scale(4, 0.85, 1.35), 0.2, 1, 0, z)
      .add(new T.SphereGeometry(2.5, 34, 22).scale(1, 1, 0.7), -0.6, 3.3, 0, z);
    for (let i = 0; i < 5; i++) b.add(new T.TorusGeometry(2.25 - i * 0.45, 0.22, 12, 44), -0.6 + i * 0.08, 3.3, 1.25 + i * 0.16, '#bfb6a6');
    b.limb([3.2, 1.2, 0], [4, 3.3, 0], 0.75, 0.6, z, 18)
      .ball(4.1, 3.6, 0, 0.72, z, 0, 2)
      .limb([4.2, 4, 0.25], [4.5, 5.3, 0.6], 0.1, 0.08, z, 8)
      .limb([4.2, 4, -0.25], [4.5, 5.3, -0.6], 0.1, 0.08, z, 8)
      .ball(4.5, 5.4, 0.6, 0.18, z, 0, 0)
      .ball(4.5, 5.4, -0.6, 0.18, z, 0, 0);
    b.of('gold').box(0, 0.0, 4.3, 2, 0.7, 0.1, '#94804f');
  }
  if (p.k === 'geode') {
    b.of('rock').add(boulder(8, 2.6, 1.1, 2.4), 0, -0.1, 0, '#a89db8');
    b.of('gem');
    for (const [x, z, h, r, a, c] of [
      [0, 0, 9, 1.05, 0.1, -0.06],
      [1.6, 0.8, 5.6, 0.7, -0.05, -0.4],
      [-1.5, 0.7, 4.8, 0.62, 0.1, 0.42],
      [0.2, -1.5, 4.4, 0.6, -0.4, 0.05],
      [2.2, -0.9, 3.2, 0.42, -0.3, -0.6],
      [-2, -0.8, 3, 0.4, -0.25, 0.6],
      [0.9, 1.7, 2.6, 0.34, 0.5, -0.25],
      [-0.6, 2, 2.2, 0.3, 0.55, 0.2],
    ])
      crystal(b, x, z, h, r, a, c, '#7a4fc0', 0.4);
  }
  if (p.k === 'servers')
    for (let i = 0; i < 6; i++) {
      const x = -6 + i * 2.4,
        z = Math.sin(i * 2.1) * 1.6,
        h = 3 + (i % 3) * 1.1,
        a = i * 0.23 - 0.4,
        t1 = i === 3 ? 0.5 : i === 5 ? -0.28 : 0.04;
      b.of('metal').add(new T.BoxGeometry(1.7, h, 1.5), x, h / 2 - 0.35, z, ['#6b4a38', '#5a6064', '#7b5a42'][i % 3], 0, a, 0, t1);
      for (let y = 0.4; y < h - 0.5; y += 0.42)
        if (((i + y * 7) | 0) % 4) {
          const g2 = new T.BoxGeometry(1.4, 0.28, 0.05).translate(0, y - h / 2 + 0.1, 0.77);
          b.add(g2, x, h / 2 - 0.35, z, '#33383a', 0, a, 0, t1);
          if (((i * 3 + y * 5) | 0) % 5 === 0)
            b.of('light')
              .add(new T.BoxGeometry(0.06, 0.05, 0.02).translate(-0.5, y - h / 2 + 0.1, 0.81), x, h / 2 - 0.35, z, '#ffb43c', 2.4, a, 0, t1)
              .of('metal');
        }
      if (i % 2) b.limb([x, h * 0.6, z + 0.8], [x + 1.8, 0.1, z + 2], 0.045, 0.045, '#23282b', 6);
    }
  if (p.k === 'rocket') {
    b.of('concrete')
      .cyl(0, -1.6, 0, 3.6, 3.9, 1.9, '#a39d91', 0, 40)
      .of('smooth')
      .cyl(0, 1, 0, 0.95, 0.95, 5, '#dcdcd6', 0, 34)
      .add(new T.ConeGeometry(0.95, 2.6, 34), 0, 7.3, 0, '#a23a2c')
      .cyl(0, 3.2, 0, 0.97, 0.97, 0.35, '#a23a2c', 0, 34)
      .of('metal')
      .cyl(0, 0.3, 0, 0.4, 0.75, 0.8, '#4a5053', 0, 26)
      .of('smooth');
    for (let i = 0; i < 4; i++) {
      const f = new T.ExtrudeGeometry(
        new T.Shape(
          [
            [0.85, 0],
            [1.9, -0.7],
            [1.9, 0.1],
            [0.85, 1.7],
          ].map(q => new T.Vector2(...q)),
        ),
        { depth: 0.1, bevelEnabled: false },
      ).translate(0, 0, -0.05);
      b.add(f, 0, 1, 0, '#a23a2c', 0, i * 1.571 + 0.785);
    }
    b.of('metal')
      .add(new T.TorusGeometry(0.32, 0.07, 10, 26), 0.68, 4.6, 0.68, '#8a9194', 0, 0.785)
      .of('glass')
      .ball(0.6, 4.6, 0.6, 0.28, '#fff', 0.8, 1);
  }
  if (p.k === 'mill') millBody(b, K);
  if (p.k === 'tower') {
    for (const x of [-1.5, 1.5])
      for (const z of [-1.5, 1.5]) b.of('boards').limb([x * 1.25, -1, z * 1.25], [x, 8, z], 0.17, 0.14, '#8b6f50', 8);
    for (let y = 1; y < 7; y += 2.4)
      for (const [a, c] of [
        [
          [-1, 1],
          [1, 1],
        ],
        [
          [1, 1],
          [1, -1],
        ],
        [
          [1, -1],
          [-1, -1],
        ],
        [
          [-1, -1],
          [-1, 1],
        ],
      ]) {
        b.limb([a[0] * 1.75, y, a[1] * 1.75], [c[0] * 1.6, y + 2.2, c[1] * 1.6], 0.06, 0.06, '#8b6f50', 6);
      }
    b.of('boards').box(0, 8, 0, 4.4, 0.2, 4.4, '#9c7a54').box(0, 8.2, -0.3, 2.8, 2, 2.6, '#8b6a48');
    K.rail(-2.1, 2.1, 2.1, 2.1, 8.2, 0.9, '#6e5136').rail(2.1, -2.1, 2.1, 2.1, 8.2, 0.9, '#6e5136');
    b.of('metal').add(flat4(2.5, 1.4), 0, 10.9, -0.3, '#5b6366', 0, Math.PI / 4);
    K.win('z', 1, 0, 8.8, 1, 0.9, { gl: 1.4 }).win('x', 1.4, -0.3, 8.8, 1, 0.9, { gl: 1.4 });
  }
  if (p.k === 'light') {
    b.of('rock').cyl(0, -1.6, 0, 2.4, 2.8, 2.2, '#cfc8ba', 0, 36);
    for (let i = 0; i < 5; i++)
      b.of('plaster').cyl(0, 0.6 + i * 1.75, 0, 1.6 - (i + 1) * 0.12, 1.6 - i * 0.12, 1.75, i % 2 ? '#a23a2c' : '#dcd8cd', 0, 36);
    b.of('concrete')
      .cyl(0, 9.35, 0, 1.5, 1.3, 0.2, '#a39d91', 0, 34)
      .of('glass')
      .cyl(0, 9.55, 0, 0.75, 0.75, 1.3, '#fff', 1.4, 24)
      .of('light')
      .cyl(0, 9.7, 0, 0.3, 0.3, 0.9, '#ffd48a', 6, 18)
      .of('metal')
      .add(new T.ConeGeometry(1.05, 0.9, 30), 0, 11.3, 0, '#4d5558')
      .cyl(0, 11.7, 0, 0.03, 0.05, 0.8, '#4d5558', 0, 8);
    for (let i = 0; i < 14; i++) {
      const a = i * 0.449;
      b.cyl(Math.cos(a) * 1.4, 9.55, Math.sin(a) * 1.4, 0.03, 0.03, 0.7, '#4d5558', 0, 6);
    }
    b.add(new T.TorusGeometry(1.4, 0.03, 8, 40).rotateX(Math.PI / 2), 0, 10.2, 0, '#4d5558');
    b.of('boards');
    K.slab('z', 1.55, 0, 0.6, 0.95, 1.9, 0.12, '#5b4030');
  }
  return b;
}
/* street lamps along the roads that lead out of the city, so that nobody walks home in the dark.
   Where somebody builds a house, the lamp makes room */
let ROADL = [],
  lampG = null;
function roadLamps(addI) {
  ROADL = [];
  if (!lampG) {
    const b = new Batch();
    kit(b, 1).lampPost(0, 0, 3.3);
    lampG = b.mesh(0).geometry;
  }
  let side = 1;
  for (const [a, c, d, e] of ROADS.slice(0, 7)) {
    const l = Math.hypot(d - a, e - c),
      ux = (d - a) / l,
      uz = (e - c) / l;
    for (let s = 9; s < l - 6; s += touch ? 34 : 25) {
      side = -side;
      const x = a + ux * s - uz * side * 3.7,
        z = c + uz * s + ux * side * 3.7,
        y = height(x, z);
      if (y < -0.2 || y > 8 || Math.hypot(x, z) < 13 || Math.abs(x - riverX(z)) < 9.5 || Math.abs(x) > GATE - 9) continue;
      if (
        roadD(x, z) < 2.4 ||
        [...POI, ...old].some(p => Math.hypot(p.x - x, p.z - z) < 6.5) ||
        ROADL.some(q => Math.hypot(q.x - x, q.z - z) < 12)
      )
        continue;
      const q = { kind: 'lamp', x, y: y - 0.05, z, s: 1, ry: 0, hp: [1, 1], t: [0, 0], l: [x, y + 3.2, z, 8.5, '#ffb35e', 1.25] };
      ROADL.push(q);
      LT0.push(q.l);
      for (const n of nodes) if (!n.dead && Math.hypot(n.x - x, n.z - z) < 2.2) ((n.dead = true), plot(n));
    }
  }
  if (!ROADL.length) return;
  INS.lamp = nearSet([addI(lampG, solidM, ROADL)]);
  ROADL.forEach(plot);
}
/* the lamp that stands where a building comes */
function lampAway(x, z) {
  for (const q of ROADL)
    if (!q.dead && Math.abs(q.x - x) < 4.4 && Math.abs(q.z - z) < 4.4) {
      q.dead = true;
      q.l[5] = 0;
      plot(q);
    }
}
function unload() {
  if (land[0]) {
    W0.remove(land[0]);
    land[0].traverse(o => {
      if (o.isInstancedMesh) o.dispose();
      else if (o.geometry) o.geometry.dispose();
    });
    land[0] = land[1] = null;
  }
  hub = null;
}
let hub = null;
function generate(i) {
  unload();
  setup(i);
  HG = new Float32Array(GW * GW);
  for (let j = 0; j < GW; j++) for (let k = 0; k < GW; k++) HG[j * GW + k] = rawH(k - HALF - 1, j - HALF - 1);
  land[0] = land[1] = new T.Group();
  W0.add(land[0]);
  LT0.length = 0;
  {
    const N = touch ? 225 : 340,
      g = new T.PlaneGeometry(HALF * 2, HALF * 2, N, N).rotateX(-Math.PI / 2),
      p = g.attributes.position,
      rough = (x, z, h) => (h > -0.3 && Math.hypot(x, z) > 60 ? (noise(x * 0.9, z * 0.9) - 0.5) * 0.16 * ss(3.2, 5, roadD(x, z)) : 0);
    for (let q = 0; q < p.count; q++) {
      let x = p.array[q * 3];
      const z = p.array[q * 3 + 2];
      if (z * F.mz < 126) {
        x += (riverX(z) - 46) * ss(92, 6, Math.abs(x - 46)) * ss(126, 110, z * F.mz);
        p.array[q * 3] = x;
      }
      const h = rawH(x, z);
      p.array[q * 3 + 1] = h + rough(x, z, h);
    }
    g.computeVertexNormals();
    {
      const S5 = 5,
        n1 = N / S5,
        src = g.index.array;
      for (let a = 0; a < S5; a++)
        for (let c = 0; c < S5; c++) {
          const ix = new Uint32Array(n1 * n1 * 6);
          let o = 0;
          const bx = new T.Box3();
          for (let j = 0; j < n1; j++) {
            const r = ((a * n1 + j) * N + c * n1) * 6;
            ix.set(src.subarray(r, r + n1 * 6), o);
            o += n1 * 6;
          }
          for (let q = 0; q < ix.length; q += 5) bx.expandByPoint(A.fromArray(p.array, ix[q] * 3));
          const h = new T.BufferGeometry();
          h.setAttribute('position', p);
          h.setAttribute('normal', g.attributes.normal);
          h.setIndex(new T.BufferAttribute(ix, 1));
          h.boundingBox = bx;
          h.boundingSphere = bx.getBoundingSphere(new T.Sphere());
          const m = new T.Mesh(h, groundM);
          m.receiveShadow = true;
          land[0].add(m);
        }
    }
    const d = new Uint8Array(CW * CW * 4),
      s = (HALF * 2) / CW;
    for (let j = 0; j < CW; j++)
      for (let k = 0; k < CW; k++) {
        const x = (k + 0.5) * s - HALF,
          z = (j + 0.5) * s - HALF,
          c = cover(x, z, height(x, z)),
          q = (j * CW + k) * 4;
        for (let w = 0; w < 4; w++) d[q + w] = Math.max(0, Math.min(255, c[w] * 255));
      }
    U.uW.value?.dispose();
    const cw = new T.DataTexture(d, CW, CW);
    cw.magFilter = cw.minFilter = T.LinearFilter;
    cw.needsUpdate = true;
    U.uW.value = cw;
    seaBed();
    const gd = GROUND[F.b.n];
    U.uB.value = gd[0];
    U.uBT.value.set(gd[1]);
    U.uWD.value.set(F.WOOD[0], F.WOOD[1], 42);
  }
  U.uRv.value.set(F.ph, F.amp);
  U.uLk.value.set(...F.LAKE);
  // scatter
  nodes = [];
  old = [];
  cell = new Map();
  INS = {};
  NS = [];
  for (let k = 0; k < 1400 && old.length < 60; k++) {
    const x = rs() * 300 - 150,
      z = rs() * 270 - 135;
    if (
      Math.hypot(x, z) > 50 &&
      (i || disD(x, z) > 7) &&
      flatAt(x, z, 3) &&
      Math.abs(x - riverX(z)) > 13 &&
      roadD(x, z) > 5 &&
      old.every(o => Math.hypot(o.x - x, o.z - z) > 14) &&
      POI.every(p => Math.hypot(p.x - x, p.z - z) > 12) &&
      D2(x, z, F.CRATER) > 32 &&
      Math.abs(Math.abs(x) - GATE) > 9
    )
      old.push({ x, z, y: height(x, z), v: old.length % 3 });
  }
  const occ = new Map(),
    ok2 = (x, z, r) => {
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const n of occ.get(ck(x + a * 8, z + b * 8)) || []) if (Math.hypot(n.x - x, n.z - z) < (n.r || r)) return false;
      return true;
    },
    put1 = n => {
      const k = ck(n.x, n.z);
      (occ.get(k) || occ.set(k, []).get(k)).push(n);
    };
  old.forEach(o => put1({ ...o, r: 6.4 }));
  const scatter = (kind, n, at, gap) => {
    for (let k = 0, c = 0; k < n * 12 && c < n; k++) {
      const [x, z] = at(),
        h = height(x, z);
      if (
        h > -0.35 &&
        h < 10 &&
        Math.hypot(x, z) > 15 &&
        (i || disD(x, z) > 1.5) &&
        roadD(x, z) > (i ? 2.8 : 4.6) &&
        Math.abs(x - riverX(z)) > 8.5 &&
        (Math.abs(Math.abs(x) - GATE) > 7 || Math.abs(z) > 8) &&
        POI.every(p => Math.hypot(p.x - x, p.z - z) > 6) &&
        ok2(x, z, gap)
      ) {
        const q = { kind, x, z, y: h, hp: [3, 3], s: 0.8 + rs() * 0.5, ry: rs() * 6, t: [0, 0] };
        nodes.push(q);
        put1(q);
        c++;
      }
    }
  };
  const around = (c, r) => () => {
      const a = rs() * 6.283,
        d = Math.sqrt(rs()) * r;
      return [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d];
    },
    any = () => [rs() * 310 - 155, rs() * 310 - 155];
  scatter('tree', 24, around([-22, 14], 17), 3.2);
  scatter('rock', 13, around([16, -24], 12), 3.4);
  scatter('tree', 180, around(F.WOOD, 40), 3.4);
  scatter('rock', 66, around(F.QUARRY, 25), 3.2);
  scatter('gem', 50, around(F.CRATER, 20), 3.2);
  scatter('scrap', 66, around(F.SCRAP, 27), 3.4);
  scatter('tree', F.b.n === 'Desert' ? 90 : F.b.n === 'Ashland' ? 130 : 270, any, 4);
  scatter('rock', 90, any, 5);
  // the first house needs a few things, so they stand right next to where a new player starts
  if (i === G.k && !G.b.length)
    for (const [kind, x, z] of [
      ['tree', -4, 14.6],
      ['tree', -8.6, 12.4],
      ['tree', -1, 18],
      ['rock', 9.4, 11],
      ['rock', 12.4, 7.4],
    ])
      nodes.push({ kind, x, z, y: height(x, z), hp: [3, 3], s: 1, ry: x, t: [0, 0] });
  nodes.forEach((n, k) => {
    n.i = k;
    const c = ck(n.x, n.z);
    (cell.get(c) || cell.set(c, []).get(c)).push(n);
  });
  const wd = forest(F.b.n),
    // the light copy has the same places, no shadow, and starts empty
    farI = (geo, mat, l, kf) => {
      const m = new T.InstancedMesh(geo, mat, Math.max(1, l.length));
      m.count = 0;
      m.receiveShadow = false;
      m.frustumCulled = false;
      if (kf) m.setColorAt(0, C1.setScalar(1));
      land[0].add(m);
      return m;
    },
    addI = (geo, mat, l, kf) => {
      const m = new T.InstancedMesh(geo, mat, Math.max(1, l.length));
      m.count = l.length;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      l.forEach((n, c) => {
        n.k = c;
        if (kf) m.setColorAt(c, kf(c, n));
      });
      land[0].add(m);
      return m;
    };
  for (const v of [0, 1, 2]) {
    const l = nodes.filter(n => n.kind === 'tree' && n.i % 3 === v);
    l.forEach(n => (n.v = v));
    INS['tree' + v] = nearSet(
      [addI(wd[v].wood, trunkM, l), addI(wd[v].leaf, leafM, l, (c, n) => leafTint(n, c + v * 0.5))],
      [farI(wd[v].far.wood, trunkM, l), farI(wd[v].far.leaf, leafM, l, true)],
      [farI(cardG, treeCard(wd[v]).m, l, true)],
      wd[v],
    );
  }
  for (const k in looks) {
    const l = nodes.filter(n => n.kind === k);
    INS[k] = nearSet([addI(NG[k], solidM, l, c => C1.setScalar(0.86 + hash2(c, 1) * 0.24))], [farI(NGF[k], solidM, l, true)]);
  }
  {
    const l = nodes.filter(n => n.kind === 'tree'),
      k = l.map(n => n.k);
    INS.stump = nearSet([addI((NG.stump ??= stumpB().mesh(0).geometry), solidM, l)]);
    l.forEach((n, c) => {
      n.sk = c;
      n.k = k[c];
    });
  }
  nodes.forEach(plot);
  for (const v of [0, 1, 2]) {
    const l = old.filter(o => o.v === v),
      m = new T.InstancedMesh(CG[v], solidM, Math.max(1, l.length));
    m.count = l.length;
    l.forEach((o, c) => {
      M.compose(A.set(o.x, o.y, o.z), Q.identity(), V(1, 1, 1));
      m.setMatrixAt(c, M);
      LT0.push([o.x + 0.3, o.y + 2, o.z + 2.9, 5.5, '#ffb469', 0.8]);
    });
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    land[0].add(m);
    nearSet([m], [farI(CGF[v], solidM, l)]);
  }
  {
    const gr1 = seed(RSEED(i) + 7),
      dry = F.b.n === 'Desert' ? 0.3 : F.b.n === 'Ashland' ? 0.35 : F.b.n === 'Snowfield' ? 0.25 : 1,
      n = Math.round((touch ? 3000 : 15000) * dry),
      m = new T.InstancedMesh(BLADE, grassM, n);
    let c = 0;
    for (let k = 0; k < n * 3 && c < n; k++) {
      const a = gr1() * 6.283,
        d = k % 4 ? Math.sqrt(gr1()) * 76 : Math.sqrt(gr1()) * 155,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        h = height(x, z);
      if (
        (noise(x * 0.22 + 4, z * 0.22) < 0.36 && gr1() < 0.8) ||
        h < -0.1 ||
        h > 5 ||
        Math.hypot(x, z) < 11.5 ||
        (HERE.k === 0 && Math.abs(x - PITCH.x) < PITCH.a + 1.4 && Math.abs(z - PITCH.z) < PITCH.b + 0.8) || // the pitch is mown
        (HERE.k === 0 && onPath(x, z)) ||
        roadD(x, z) < 2.9 ||
        D2(x, z, F.QUARRY) < 25 ||
        D2(x, z, F.SCRAP) < 30 ||
        D2(x, z, F.CRATER) < 24 ||
        (D2(x, z, F.WOOD) < 26 && gr1() < 0.6)
      )
        continue;
      const s = 0.62 + gr1() * 0.6;
      M.compose(A.set(x, h - 0.03, z), Q.setFromEuler(E.set(0, gr1() * 6.283, 0)), V(s, s * (0.7 + gr1() * 0.6), s));
      m.setMatrixAt(c, M);
      m.setColorAt(c++, grassTone(gr1()).multiplyScalar(0.85 + gr1() * 0.3));
    }
    m.count = c;
    m.receiveShadow = true;
    m.frustumCulled = false;
    land[0].add(m);
    tufts = nearSet([m]);
    const fl = ['#d7809a', '#efe8cf', '#e2b23c', '#a98ac8'],
      w = new T.InstancedMesh(FLOWER, flowerM, touch ? 260 : 700);
    c = 0;
    if (F.b.n !== 'Ashland')
      for (let k = 0; k < 5000 && c < w.instanceMatrix.count; k++) {
        const cx = gr1() * 250 - 125,
          cz = gr1() * 250 - 125,
          ck1 = fl[(gr1() * 4) | 0];
        for (let q = 0; q < 9 && c < w.instanceMatrix.count; q++) {
          const x = cx + gr1() * 4 - 2,
            z = cz + gr1() * 4 - 2,
            h = height(x, z);
          if (h < -0.1 || h > 4 || Math.hypot(x, z) < 12 || roadD(x, z) < 3) continue;
          const s = 0.42 + gr1() * 0.3;
          M.compose(A.set(x, h + 0.4 * s - 0.02, z), Q.setFromEuler(E.set(0, gr1() * 6.283, 0)), V(s, s, s));
          w.setMatrixAt(c, M);
          w.setColorAt(c++, col.set(ck1));
        }
      }
    w.count = c;
    w.frustumCulled = false;
    land[0].add(w);
    if (c) nearSet([w]).small = 1;
    const sh = [];
    for (let k = 0; k < 2400 && sh.length < (touch ? 110 : 240); k++) {
      const x = gr1() * 300 - 150,
        z = gr1() * 300 - 150,
        h = height(x, z);
      if (
        h < -0.1 ||
        h > 6 ||
        Math.hypot(x, z) < 16 ||
        roadD(x, z) < 4 ||
        (Math.abs(x) < 60 && Math.abs(z) < 60 && gr1() < 0.8) ||
        F.b.n === 'Ashland'
      )
        continue;
      sh.push([x, z, 0.7 + gr1() * 0.9, h - 0.08]);
    }
    if (sh.length) {
      const m = bushes(land[0], sh);
      m.frustumCulled = false;
      const q = F.b.n;
      for (let i = 0; i < sh.length; i++)
        m.setColorAt(
          i,
          q === 'Autumn'
            ? C1.setRGB(1.7, 0.95, 0.5)
            : q === 'Snowfield'
              ? C1.setRGB(1.2, 1.3, 1.5)
              : q === 'Desert'
                ? C1.setRGB(1.2, 1.05, 0.7)
                : C1.setScalar(0.75 + gr1() * 0.45),
        );
      nearSet([m]);
    }
  }
  roadLamps(addI);
  // landmarks, links to the next blocks, the square
  MILL.on = false;
  for (const p of POI) {
    p.y = Math.max(0, height(p.x, p.z));
    p.id = i + ':' + p.k;
    if (p.k === 'whale') continue;
    const m = poiMesh(p).mesh(0);
    m.position.set(p.x, p.y, p.z);
    land[0].add(m);
    LT0.push([
      p.x,
      p.y + (p.k === 'light' ? 10 : p.k === 'tower' ? 9 : 3),
      p.z + 2.5,
      p.k === 'light' ? 16 : 9,
      p.k === 'geode' ? '#b48bff' : '#ffc58a',
      p.k === 'light' ? 3 : 1,
    ]);
    if (p.k === 'mill') {
      Object.assign(MILL, { on: true, x: p.x, y: p.y + 6.55, z: p.z + 2.3 });
      const f = millSails().mesh(0);
      f.position.set(MILL.x, MILL.y, MILL.z);
      land[0].add(f);
      f.mill = true;
      spin.push([f, 0.6, 1]);
    }
  }
  {
    const b = new Batch(),
      K = kit(b, 4),
      link = (g2, x, y, z, ry) => b.of('gold').add(g2, x, y, z, '#8f8a7c', 0, ry);
    for (const s of [-1, 1]) {
      if (s < 0 && !i) continue;
      const x = s * GATE;
      for (const z of [-5.2, 5.2])
        b.of('rock').box(x, -1, z, 2.2, 4.6, 2, '#cfc8ba').of('concrete').box(x, 3.6, z, 2.5, 0.3, 2.3, '#c6c1b5');
      link(new T.TorusGeometry(5, 0.62, 18, 64).scale(1, 1.1, 1), x, 4.6, 0, Math.PI / 2);
      link(new T.TorusGeometry(1.7, 0.4, 16, 44).scale(1, 1.45, 1), x, 11.6, 0, 0);
      link(new T.TorusGeometry(1.7, 0.4, 16, 44).scale(1, 1.35, 1), x, 15.4, 0, Math.PI / 2);
      for (const z of [-3.9, 3.9]) K.lampPost(x - s * 2, z, 3);
      LT0.push([x - s * 2, 3, 3.9, 9, '#ffbd78', 1.4], [x - s * 2, 3, -3.9, 9, '#ffbd78', 1.2]);
    }
    if (i) {
      b.of('concrete')
        .cyl(0, 0.02, 0, 2.5, 2.6, 0.5, '#b5b0a5', 0, 44)
        .cyl(0, 0.5, 0, 2.62, 2.56, 0.1, '#c6c1b5', 0, 44)
        .of('glass')
        .cyl(0, 0.6, 0, 2.2, 2.2, 0.03, '#8fb4b8', 0, 40)
        .of('concrete')
        .cyl(0, 0.5, 0, 0.25, 0.4, 1.3, '#b5b0a5', 0, 22)
        .cyl(0, 1.7, 0, 0.95, 0.3, 0.24, '#c6c1b5', 0, 30)
        .of('smooth')
        .cyl(0, 1.9, 0, 0.03, 0.07, 0.8, '#dcecf0', 0, 8);
    }
    for (let q = 0; q < 4; q++) {
      const a = q * 1.571 + 0.785;
      K.lampPost(Math.cos(a) * 7.9, Math.sin(a) * 7.9, 3.1);
      LT0.push([Math.cos(a) * 7.9, 3, Math.sin(a) * 7.9, 9, '#ffbd78', 1.5]);
    }
    for (let q = 0; q < 4; q++) {
      const a = q * 1.571;
      if (i) K.bench(Math.sin(a) * 4.6, Math.cos(a) * 4.6, a + Math.PI);
    }
    land[0].add(b.mesh(0));
  }
  base = [0, 1].map(e => {
    const w = 136,
      c = document.createElement('canvas');
    c.width = c.height = w;
    const x = c.getContext('2d'),
      d = x.createImageData(w, w),
      s = (HALF * 2) / w;
    for (let j = 0; j < w; j++)
      for (let k = 0; k < w; k++) {
        const X = (k + 0.5) * s - HALF,
          Z = (j + 0.5) * s - HALF,
          h = height(X, Z),
          q = (j * w + k) * 4;
        if (h < -0.9) C1.set(e ? '#0a2b33' : '#4fb6bb');
        else tint(X, Z, h, e);
        C1.convertLinearToSRGB();
        d.data[q] = Math.min(255, C1.r * 255);
        d.data[q + 1] = Math.min(255, C1.g * 255);
        d.data[q + 2] = Math.min(255, C1.b * 255);
        d.data[q + 3] = 255;
      }
    x.putImageData(d, 0, 0);
    return c;
  });
}
let tufts = null;
/* a tuft: seven thin blades that bend outwards, each of three triangles */
const BLADE = (() => {
  const p = [],
    n = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39996,
      r = 0.03 + 0.15 * Math.sqrt(i / 7),
      cx = Math.cos(a),
      cz = Math.sin(a),
      w = 0.02 + (i % 3) * 0.004,
      h = 0.3 + ((i * 5) % 7) * 0.042,
      b = 0.08 + ((i * 3) % 7) * 0.022, // how far it bends
      at = (k, s, y, o) => [cx * (r + o) - cz * w * s * k, y, cz * (r + o) + cx * w * s * k],
      A1 = at(1, -1, 0, 0),
      B1 = at(1, 1, 0, 0),
      C1 = at(0.72, -1, h * 0.58, b * 0.35),
      D1 = at(0.72, 1, h * 0.58, b * 0.35),
      T1 = at(0, 0, h, b);
    p.push(...A1, ...B1, ...D1, ...A1, ...D1, ...C1, ...C1, ...D1, ...T1);
    for (let q = 0; q < 9; q++) n.push(cx * 0.35, 0.94, cz * 0.35);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  return g;
})();
/* a flower: six petals that rise a little, a yellow heart, a stem and two leaves. The middle of the head is at zero */
const FLOWER = (() => {
  const p = [],
    n = [],
    c = [],
    tri = (k, up, ...v) => {
      p.push(...v.flat());
      for (let i = 0; i < 3; i++) (n.push(...up), c.push(...k[i % k.length]));
    },
    in1 = [0.62, 0.62, 0.66],
    out1 = [1, 1, 1],
    yl = [0.86, 0.52, 0.08],
    gr = [0.13, 0.22, 0.05];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.0472,
      q = (r, d, y) => [Math.cos(a + d) * r, y, Math.sin(a + d) * r],
      up = [Math.cos(a) * 0.3, 0.95, Math.sin(a) * 0.3],
      lift = i % 2 ? 0.02 : 0;
    tri([in1, out1, out1], up, [0, 0, 0], q(0.15, -0.42, 0.045 + lift), q(0.15, 0.42, 0.045 + lift));
    tri([out1, out1, out1], up, q(0.15, -0.42, 0.045 + lift), q(0.215, 0, 0.035 + lift), q(0.15, 0.42, 0.045 + lift));
    tri([yl], [0, 1, 0], [0, 0.065, 0], q(0.055, 0, 0.035), q(0.055, 1.0472, 0.035));
  }
  for (const [x, z] of [
    [1, 0],
    [0, 1],
  ])
    tri([gr], [0, 1, 0], [0, 0, 0], [x * 0.016, -0.42, z * 0.016], [-x * 0.016, -0.42, -z * 0.016]);
  for (const s of [-1, 1]) tri([gr], [0, 1, 0], [0, -0.36, 0], [s * 0.15, -0.2, 0.05 * s], [s * 0.05, -0.32, 0.05]);
  const g = new T.BufferGeometry();
  for (const [k, a] of [
    ['position', p],
    ['normal', n],
    ['color', c],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
  return g;
})();
/* the shared monument on Genesis: it grows with what everybody gives */
function monument(lv) {
  if (!land[0] || F.i) return;
  if (hub)
    hub.forEach(g => {
      land[0].remove(g);
      g.traverse(o => o.geometry?.dispose());
    });
  const g = new T.Group(),
    b = new Batch(),
    K = kit(b, 2),
    n = Math.min(12, lv);
  b.of('concrete')
    .cyl(0, -0.5, 0, 4.6, 4.9, 0.85, '#a39d91', 0, 52)
    .cyl(0, 0.35, 0, 3.6, 3.8, 0.4, '#b5b0a5', 0, 48)
    .of('rock')
    .cyl(0, 0.75, 0, 2, 2.4, 0.9, '#cfc8ba', 0, 40);
  for (let k = 0; k < n + 1; k++)
    b.of('gold').add(
      new T.TorusGeometry(1.75 - k * 0.05, 0.36, 18, 48).scale(1, 1.35, 1),
      0,
      3.6 + k * 2.75,
      0,
      k % 2 ? '#8a7548' : '#94804f',
      0,
      (k * Math.PI) / 2,
    );
  b.of('gold')
    .cyl(0, 5.6 + n * 2.75, 0, 0.12, 0.4, 0.8, '#8a7548', 0, 16)
    .of('light')
    .ball(0, 6.9 + n * 2.75, 0, 0.55, '#ffe6b8', 2.2, 2);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.047 + 0.5;
    b.of('light').cyl(Math.cos(a) * 4.1, 0.35, Math.sin(a) * 4.1, 0.12, 0.14, 0.1, '#ffd9a0', 2.2, 12);
  }
  for (const [x, z, s] of [
    [-15, 9, 'COMMUNITY BOARD'],
    [15, 9, 'GIVE HERE'],
  ]) {
    b.of('boards')
      .box(x - 2, -0.3, z, 0.18, 3.5, 0.18, '#6e5136')
      .box(x + 2, -0.3, z, 0.18, 3.5, 0.18, '#6e5136')
      .box(x, 1.35, z, 4.1, 1.6, 0.12, '#8b6a48')
      .of('tiles')
      .gable(x, 3.05, z, 0.9, 0.35, 4.4, '#5b5f63', 0.1, 1);
    const q = sign(s, 3.8, 1.3, 0, 0, '#2b3a33');
    q.position.set(x, 2.15, z + 0.075);
    g.add(q);
    LT0.push([x, 2.6, z + 1.2, 5, '#ffd9a0', 0.5]);
  }
  g.add(b.mesh(0));
  land[0].add(g);
  hub = [g];
}
