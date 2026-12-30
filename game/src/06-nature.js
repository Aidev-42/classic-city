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
const ROLLQ = [0.95, -0.95].map(a => new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a));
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
        const nr = V(Math.cos(a) * 0.6, 0.75, Math.sin(a) * 0.6).normalize();
        L.card(V(0, y, 0), 0, q, nr, k, len, 2);
        // a second twig along the same branch, turned to the side: from the street a flat one would only be a line
        if (!touch) L.card(V(0, y - 0.05, 0), 0, q.multiply(ROLLQ[(i + j) & 1]), nr, k.multiplyScalar(0.86), len * 0.94, 2);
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
    n = Math.round((sp === 'bare' ? 5 : flat ? 120 : 215) * few);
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
    L.card(p, 0, q, nr, k, (flat ? 1.15 : 1.19) * (touch ? 1.3 : 1) * R(0.75, 1.2), [0, 1, 3][(r() * 3) | 0]);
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
/* the same tree for far away: a trunk with four sides, and every third twig, but larger. From there nobody can tell */
const farTree = (sp, sd, k, l) => {
  DET = 0.5;
  const w = tree(sp, sd, k)[0].mesh(0).geometry;
  DET = 1;
  const p = l.attributes.position,
    n = p.count / 4,
    every = sp === 'bare' ? 1 : sp === 'fir' ? (touch ? 2 : 1) : 3,
    grow1 = sp === 'fir' ? 1.35 : 1.62,
    g = new T.BufferGeometry(),
    ix = [];
  for (let i = 0; i < n; i += every) {
    if (every === 1 && sp === 'fir' && (i & 3) % 3) continue; // one flat twig, and the turned one of the next branch
    const o = i * 4;
    ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const q = p.clone(),
    c = V();
  for (let i = 0; i < n; i++) {
    // firs grow out of the trunk, so their twigs get wider and not longer
    c.set(0, 0, 0);
    for (let j = 0; j < 4; j++) ((c.x += p.getX(i * 4 + j) / 4), (c.y += p.getY(i * 4 + j) / 4), (c.z += p.getZ(i * 4 + j) / 4));
    for (let j = 0; j < 4; j++) {
      const a = i * 4 + j;
      q.setXYZ(a, c.x + (p.getX(a) - c.x) * grow1, c.y + (p.getY(a) - c.y) * grow1, c.z + (p.getZ(a) - c.z) * grow1);
    }
  }
  g.setAttribute('position', q);
  for (const a of ['normal', 'uv', 'color']) g.setAttribute(a, l.attributes[a]);
  g.setIndex(ix);
  return { wood: w, leaf: g };
};
const woods = {};
function forest(n) {
  return (woods[n] ??= FOREST[n].map(([sp, k], i) => {
    const [b, l] = tree(sp, i + 1 + n.length * 3, k);
    return { wood: b.mesh(0).geometry, leaf: dyeLeaf(l, sp, k), far: farTree(sp, i + 1 + n.length * 3, k, l) };
  }));
}
function boulder(sd, sx, sy, sz) {
  const g = new T.IcosahedronGeometry(1, DET < 1 ? 2 : touch ? 3 : 5),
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
      .of('gem');
    for (const [x, z, h, r, a, c] of [
      [0, 0, 2.2, 0.34, 0.08, -0.05],
      [0.5, 0.25, 1.5, 0.24, -0.1, -0.42],
      [-0.48, 0.3, 1.25, 0.22, 0.2, 0.45],
      [0.05, -0.55, 1.1, 0.2, -0.45, 0.1],
      [-0.3, -0.35, 0.8, 0.15, -0.3, 0.4],
      [0.45, -0.35, 0.7, 0.14, -0.35, -0.5],
    ])
      crystal(b, x, z, h, r, a, c, '#7a4fc0', 0.22);
    // splinters around the foot
    for (let i = 0; i < 9; i++)
      crystal(
        b,
        Math.sin(i * 2.4) * (0.62 + 0.1 * (i % 3)),
        Math.cos(i * 2.4) * (0.58 + 0.1 * (i % 2)),
        0.42 + 0.1 * (i % 4),
        0.06,
        Math.cos(i * 2.4) * 0.6,
        -Math.sin(i * 2.4) * 0.6,
        '#9a6fe0',
        0.22,
      );
    return b;
  },
  /* old servers: torn racks, boards with gold on their edges, a fan, cables */
  scrap: () => {
    const b = new Batch();
    b.of('metal')
      .rb(0, 0.4, 0, 1.7, 0.85, 1.2, 0.05, '#5c6468', 0, 0.4)
      .rb(0.55, 1, 0.2, 0.95, 0.7, 0.85, 0.04, '#7f8f8c', 0, -0.5)
      .rb(-0.85, 0.65, 0.1, 0.75, 1.3, 0.6, 0.04, '#454c51', 0, 0.9)
      .cyl(0.95, 0, -0.75, 0.36, 0.36, 1, '#8d8478', 0, 24);
    const c4 = Math.cos(0.4),
      s4 = Math.sin(0.4),
      on = (u, y, w) => [u * c4 + w * s4, y, -u * s4 + w * c4]; // a place on the front of the large rack
    for (let i = 0; i < 4; i++) {
      const [x, y, z] = on(0, 0.15 + i * 0.18, 0.605);
      b.of('smooth').rb(x, y, z, 1.5, 0.13, 0.03, 0.01, '#1a1e20', 0, 0.4);
      for (let j = 0; j < 7; j++) {
        const [p, q, r] = on(-0.62 + j * 0.17, 0.15 + i * 0.18, 0.625);
        b.of('metal').rb(p, q, r, 0.12, 0.085, 0.015, 0.006, '#7d8588', 0, 0.4, 0, 0, 2);
      }
      const [p, q, r] = on(0.66, 0.15 + i * 0.18, 0.63);
      b.of('light').rb(p, q, r, 0.03, 0.03, 0.012, 0.004, i % 2 ? '#35dcff' : '#ff4f5e', i % 2 ? 1.6 : 0.8, 0.4, 0, 0, 2);
    }
    // the boards everybody wants
    for (let i = 0; i < 5; i++) {
      const x = -0.55 + i * 0.3,
        z = 0.05 + 0.12 * Math.sin(i * 2),
        a = 0.4 + 0.5 * Math.sin(i * 3.1),
        e = 0.5 + 0.3 * Math.cos(i * 2.2);
      b.of('smooth').add(new T.BoxGeometry(0.34, 0.02, 0.24), x, 0.98 + 0.05 * (i % 2), z, i % 2 ? '#17644a' : '#1f4f7a', 0, a, e);
      b.of('gold').add(new T.BoxGeometry(0.3, 0.024, 0.03).translate(0, 0, 0.12), x, 0.98 + 0.05 * (i % 2), z, '#d8a840', 0, a, e);
      for (let j = 0; j < 3; j++)
        b.of('smooth').add(
          new T.BoxGeometry(0.07, 0.03, 0.07).translate(-0.1 + j * 0.1, 0.018, -0.03),
          x,
          0.98 + 0.05 * (i % 2),
          z,
          '#101314',
          0,
          a,
          e,
        );
    }
    // a fan
    b.of('smooth').add(new T.TorusGeometry(0.2, 0.035, 8, 26), 0.62, 1.12, 0.66, '#1a1e20', 0, -0.5);
    for (let i = 0; i < 6; i++)
      b.of('metal').add(
        new T.BoxGeometry(0.07, 0.17, 0.012).rotateY(0.5).translate(0, 0.1, 0),
        0.62,
        1.12,
        0.66,
        '#8d9598',
        0,
        -0.5,
        0,
        i * 1.047,
      );
    b.of('smooth');
    for (const [p, q, r, k] of [
      [[-0.2, 0.8, -0.3], [0.4, 1.35, -0.62], [0.95, 1.2, -0.7], '#23282b'],
      [[0.1, 0.3, 0.8], [0.7, 0.06, 1.05], [1.25, 0.12, 0.9], '#a03050'],
      [[-0.9, 1.25, 0.2], [-0.6, 1.42, 0.42], [-0.3, 0.98, 0.5], '#1f7f8f'],
      [[-0.95, 0.4, 0.4], [-1.2, 0.05, 0.65], [-0.7, 0.05, 0.95], '#c98a2a'],
    ]) {
      let o = p;
      for (let i = 1; i < 7; i++) {
        const u = i / 6,
          n = p.map((v, j) => v * (1 - u) ** 2 + 2 * q[j] * u * (1 - u) + r[j] * u * u);
        b.limb(o, n, 0.028, 0.028, k, 6);
        o = n;
      }
    }
    return b;
  },
};
/* what stays when a tree is gone: bark around, rings on top */
const stumpB = () => {
  const b = new Batch().of('bark');
  b.add(
    new T.LatheGeometry(
      [
        [0.62, -0.3],
        [0.5, -0.05],
        [0.36, 0.12],
        [0.31, 0.3],
        [0.3, 0.42],
        [0.285, 0.44],
      ].map(q => new T.Vector2(...q)),
      22,
    ),
    0,
    0,
    0,
    '#b5a48e',
  );
  for (let i = 0; i < 5; i++)
    b.limb(
      [Math.sin(i * 1.26) * 0.25, 0.1, Math.cos(i * 1.26) * 0.25],
      [Math.sin(i * 1.26 + 0.2) * 0.75, -0.12, Math.cos(i * 1.26 + 0.2) * 0.75],
      0.13,
      0.05,
      '#a8967f',
      8,
    );
  for (let i = 0; i < 7; i++)
    b.of('boards').add(
      new T.CylinderGeometry(0.284 - i * 0.04, 0.284 - i * 0.04, 0.02, 22),
      0,
      0.436 + i * 0.0016,
      0,
      i % 2 ? '#b08a58' : '#d8b682',
    );
  // one splinter that did not want to break
  return b.of('boards').add(new T.ConeGeometry(0.05, 0.22, 5), 0.16, 0.5, -0.08, '#d8b682', 0, 0.4, 0.2, -0.15);
};
