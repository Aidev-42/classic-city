/* ================= Trees with real leaves, rocks, crystals ================= */
const LK4 = [
  [0, 0],
  [0.5, 0],
  [0, 0.5],
  [0.5, 0.5],
];
class Leaves {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
  }
  card(c, r, q, nr, k, s, quad) {
    const a = V(-0.5, quad === 2 ? 0 : -0.5, 0),
      L = [
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ],
      o = this.p.length / 3,
      Y = quad === 2 ? [0, 0, 1, 1] : [-0.5, -0.5, 0.5, 0.5];
    for (let j = 0; j < 4; j++) {
      const v = V((L[j][0] - 0.5) * s, Y[j] * s, 0)
        .applyQuaternion(q)
        .add(c);
      this.p.push(v.x, v.y, v.z);
      this.n.push(nr.x, nr.y, nr.z);
      this.u.push(LK4[quad][0] + (0.01 + L[j][0] * 0.98) * 0.5, LK4[quad][1] + (0.01 + L[j][1] * 0.98) * 0.5);
      this.c.push(k.r, k.g, k.b);
    }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  geo() {
    const g = new T.BufferGeometry();
    for (const [k, a, n] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['uv', this.u, 2],
      ['color', this.c, 3],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, n));
    g.setIndex(this.i);
    return g;
  }
}
/* sp: broad, fir, flat (desert), bare */
function tree(sp, sd, tint) {
  const r = seed(sd * 977 + 13),
    b = new Batch().of('bark'),
    L = new Leaves(),
    R = (a, c) => a + r() * (c - a),
    k = new T.Color(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    few = touch ? 0.55 : 1;
  if (sp === 'fir') {
    const H = R(6.2, 7.6);
    b.limb([0, -0.3, 0], [0, H * 0.93, 0], 0.2, 0.04, '#b8a48c', 7);
    const T1 = touch ? 8 : 11;
    for (let i = 0; i < T1; i++) {
      const f = i / T1,
        y = 1 + f * (H - 1.4),
        len = (1 - f) * 2.15 + 0.5,
        m = Math.max(4, Math.round((8 - f * 3) * (touch ? 0.75 : 1)));
      for (let j = 0; j < m; j++) {
        const a = (j / m) * 6.283 + i * 0.7 + R(-0.2, 0.2);
        e.set(0, -a + Math.PI / 2, 0);
        q.setFromEuler(e).multiply(new T.Quaternion().setFromEuler(new T.Euler(1.57 + 0.32 - f * 0.4 + R(-0.1, 0.1), 0, 0)));
        const sh = 0.55 + 0.45 * f + R(-0.08, 0.12);
        k.set(tint).multiplyScalar(sh);
        L.card(V(0, y, 0), 0, q, V(Math.cos(a) * 0.6, 0.75, Math.sin(a) * 0.6).normalize(), k, len, 2);
      }
    }
    for (let j = 0; j < 3; j++) {
      q.setFromEuler(e.set(0, j * 1.05, 0));
      L.card(V(0, H - 1.2, 0), 0, q, V(0, 1, 0), k.set(tint), 1.5, 2);
    }
    return [b, L.geo()];
  }
  const flat = sp === 'flat',
    H = flat ? R(2.6, 3.2) : R(2.1, 2.9),
    bend = R(-0.25, 0.25),
    top = [bend, H, R(-0.2, 0.2)];
  b.limb([0, -0.35, 0], [bend * 0.4, H * 0.5, 0], 0.3, 0.21, '#c9b79f', 9).limb([bend * 0.4, H * 0.5, 0], top, 0.21, 0.14, '#c9b79f', 8);
  b.cyl(0, -0.35, 0, 0.3, 0.52, 0.5, '#b5a48e', 0, 9);
  const bl = [],
    nb = flat ? 6 : 7;
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * 6.283 + R(-0.4, 0.4),
      d = flat ? R(1.1, 1.9) : R(0.7, 1.35),
      y = H + (flat ? R(0.5, 0.9) : R(0.3, 2.1));
    const c = V(top[0] + Math.cos(a) * d, y, top[2] + Math.sin(a) * d);
    b.limb(top, [c.x * 0.8, c.y - 0.1, c.z * 0.8], 0.11, 0.035, '#b8a68f', 6);
    bl.push([c, flat ? R(0.75, 1) : R(0.85, 1.2)]);
  }
  if (!flat) bl.push([V(top[0], H + 2.5, top[2]), 1.05]);
  if (sp === 'bare') {
    for (const [c] of bl)
      for (let i = 0; i < 2; i++)
        b.limb([c.x * 0.8, c.y - 0.1, c.z * 0.8], [c.x + R(-0.8, 0.8), c.y + R(0.3, 1.1), c.z + R(-0.8, 0.8)], 0.04, 0.012, '#8f8377', 5);
  }
  const cen = V(top[0], H + (flat ? 0.5 : 1.15), top[2]),
    n = Math.round((sp === 'bare' ? 5 : flat ? 110 : 190) * few);
  for (let i = 0; i < n; i++) {
    const [c, rad] = bl[i % bl.length],
      d = V(R(-1, 1), R(flat ? -0.35 : -0.75, 1), R(-1, 1)).normalize(),
      p = c.clone().addScaledVector(d, rad * R(0.45, 1.02) * (flat ? 1 : 1));
    if (flat) p.y = c.y + (p.y - c.y) * 0.45;
    const nr = p
      .clone()
      .sub(cen)
      .normalize()
      .multiplyScalar(0.8)
      .add(V(0, 0.45, 0))
      .normalize();
    q.setFromUnitVectors(
      V(0, 0, 1),
      d
        .clone()
        .add(V(R(-0.7, 0.7), R(-0.3, 0.9), R(-0.7, 0.7)))
        .normalize(),
    ).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), R(0, 6.28)));
    const hi = ss(H - 0.4, H + 3.1, p.y),
      o = p.distanceTo(cen);
    k.set(tint).multiplyScalar((0.5 + 0.35 * hi + 0.22 * Math.min(1, o / 1.9)) * R(0.86, 1.16));
    L.card(p, 0, q, nr, k, (flat ? 1.2 : 1.28) * (touch ? 1.3 : 1) * R(0.75, 1.2), [0, 1, 3][(r() * 3) | 0]);
  }
  return [b, L.geo()];
}
const FOREST = {
  Meadow: [
    ['broad', '#d9e6b8'],
    ['broad', '#e8f0c4'],
    ['fir', '#cfe0c4'],
  ],
  Autumn: [
    ['broad', '#ffb14a'],
    ['broad', '#ff8f3d'],
    ['broad', '#ffd060'],
  ],
  Snowfield: [
    ['fir', '#dfeaf0'],
    ['fir', '#c4d6d6'],
    ['fir', '#eef4f8'],
  ],
  Desert: [
    ['flat', '#e2e0a0'],
    ['flat', '#cfd39a'],
    ['bare', '#b0a070'],
  ],
  Blossom: [
    ['broad', '#ffd0e4'],
    ['broad', '#ffb8d6'],
    ['broad', '#ffe6f0'],
  ],
  Ashland: [
    ['bare', '#6a6258'],
    ['bare', '#7d7468'],
    ['bare', '#5c564f'],
  ],
};
/* pink and orange crowns need leaves without their own green */
const dyeLeaf = (g, sp, k) => {
  const c = g.attributes.color,
    m = /^#ff/.test(k) ? 1 : 0;
  if (m) {
    col.set(k);
    for (let i = 0; i < c.count; i++) {
      const l = c.array[i * 3] / Math.max(0.05, col.r);
      c.array[i * 3] = col.r * l * 3.7;
      c.array[i * 3 + 1] = col.g * l * 3.1;
      c.array[i * 3 + 2] = col.b * l * 3.05;
    }
  } else for (let i = 0; i < c.array.length; i++) c.array[i] *= 1.35;
  return g;
};
const woods = {};
function forest(n) {
  return (woods[n] ??= FOREST[n].map(([sp, k], i) => {
    const [b, l] = tree(sp, i + 1 + n.length * 3, k);
    return { wood: b.mesh(0).geometry, leaf: dyeLeaf(l, sp, k) };
  }));
}
function boulder(sd, sx, sy, sz) {
  const g = new T.IcosahedronGeometry(1, touch ? 3 : 5),
    p = g.attributes.position,
    o = sd * 7.3;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = noise(x * 1.3 + o, z * 1.3 + y * 1.1 + o) - 0.5,
      b = noise(x * 3.1 + y * 2.3 + o, z * 3.1 - y * 1.7) - 0.5,
      f = 1 + a * 0.7 + b * 0.22;
    p.setXYZ(i, x * sx * f, Math.max(-0.35, y * sy * f), z * sz * f);
  }
  g.deleteAttribute('uv');
  const m = mergeV(g);
  m.computeVertexNormals();
  return m.toNonIndexed();
}
/* weld equal corners so that light runs smoothly over them */
function mergeV(g) {
  const p = g.attributes.position,
    mp = new Map(),
    ix = [],
    np = [];
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 1e3) + '_' + Math.round(p.getY(i) * 1e3) + '_' + Math.round(p.getZ(i) * 1e3);
    let j = mp.get(k);
    if (j === undefined) {
      j = np.length / 3;
      mp.set(k, j);
      np.push(p.getX(i), p.getY(i), p.getZ(i));
    }
    ix.push(j);
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(np, 3));
  o.setIndex(ix);
  return o;
}
const crystal = (b, x, z, h, r, a, c, k, gl) => {
  const g = new T.CylinderGeometry(r * 0.86, r, h, 6).toNonIndexed();
  g.computeVertexNormals();
  const t = new T.ConeGeometry(r * 0.86, r * 1.5, 6).toNonIndexed();
  t.computeVertexNormals();
  t.translate(0, h / 2 + r * 0.75, 0);
  b.add(g, x, h / 2 - 0.2, z, k, gl, 0, a, c).add(t, x, h / 2 - 0.2, z, k, gl, 0, a, c);
};
const looks = {
  rock: () =>
    new Batch()
      .of('rock')
      .add(boulder(1, 1.15, 0.85, 1), 0, 0.35, 0, '#ffffff')
      .add(boulder(2, 0.55, 0.45, 0.6), 1.05, 0.12, 0.55, '#f2efe8')
      .add(boulder(3, 0.45, 0.35, 0.42), -0.9, 0.05, 0.75, '#e6e2da'),
  gem: () => {
    const b = new Batch()
      .of('rock')
      .add(boulder(5, 0.95, 0.4, 0.9), 0, 0.02, 0, '#b8aec4')
      .of('glass');
    b.of('smooth');
    for (const [x, z, h, r, a, c] of [
      [0, 0, 2.2, 0.34, 0.08, -0.05],
      [0.5, 0.25, 1.5, 0.24, -0.1, -0.42],
      [-0.48, 0.3, 1.25, 0.22, 0.2, 0.45],
      [0.05, -0.55, 1.1, 0.2, -0.45, 0.1],
      [-0.3, -0.35, 0.8, 0.15, -0.3, 0.4],
      [0.45, -0.35, 0.7, 0.14, -0.35, -0.5],
    ])
      crystal(b, x, z, h, r, a, c, '#7a4fc0', 0.22);
    return b;
  },
  scrap: () => {
    const b = new Batch();
    b.of('metal')
      .rb(0, 0.4, 0, 1.7, 0.85, 1.2, 0.06, '#6b6e70', 0, 0.4)
      .rb(0.55, 1, 0.2, 0.95, 0.7, 0.85, 0.05, '#7d6452', 0, -0.5)
      .rb(-0.85, 0.65, 0.1, 0.75, 1.3, 0.6, 0.05, '#585e63', 0, 0.9)
      .cyl(0.95, 0, -0.75, 0.36, 0.36, 1, '#8a5a3c', 0, 16)
      .of('smooth');
    for (let i = 0; i < 4; i++) b.rb(-0.5 + i * 0.34, 1.02, 0.62, 0.16, 0.07, 0.09, 0.02, i % 2 ? '#1f7f8f' : '#a03050', i % 2 ? 0.9 : 0, 0.4);
    b.of('metal')
      .limb([-0.2, 0.8, -0.3], [0.9, 1.5, -0.6], 0.04, 0.04, '#9a8f86', 6)
      .limb([0.1, 0.3, 0.8], [1.2, 0.15, 1.1], 0.05, 0.05, '#7a5a44', 6);
    return b;
  },
};
