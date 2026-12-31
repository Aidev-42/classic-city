/* ================= Rooms: furniture first, then what stands in which building ================= */
const FT = {
  // every piece looks towards +z and stands on the floor
  // a stand in the museum: with a relic on it, or with a cloth over the empty place
  stand: (b, i) => {
    const r = RELICS[i],
      on = G.rl.includes(r[0]) && home();
    b.of('concrete')
      .box(0, 0, 0, 0.8, 0.12, 0.8, '#b9b2a4')
      .box(0, 0.12, 0, 0.62, 0.62, 0.62, '#d9d2c1')
      .box(0, 0.74, 0, 0.74, 0.07, 0.74, '#c6bfae');
    b.of('gold').box(0, 0.42, 0.315, 0.36, 0.12, 0.02, '#c9a24a');
    if (on) {
      const q = new Batch();
      relicOn(q, r[0], 1.4);
      b.into(q, new T.Matrix4().makeScale(0.58, 0.58, 0.58));
    } else
      b.of('cloth')
        .add(new T.SphereGeometry(0.26, 16, 10).scale(1, 0.9, 1), 0, 0.98, 0, '#8d8a80')
        .add(new T.CylinderGeometry(0.26, 0.36, 0.26, 16), 0, 0.92, 0, '#8d8a80');
    return [0.8, 0.8];
  },
  // the four pages behind glass
  pages: b => {
    b.of('boards').box(0, 0.95, 0, 3.1, 1.25, 0.07, '#4a2f1e');
    for (let i = 0; i < 4; i++) {
      const on = home() && (G.pg || 0) > i;
      b.of('cotton').box(-1.12 + i * 0.75, 1.1, 0.045, 0.62, 0.92, 0.01, on ? '#f3ead0' : '#6b5a48');
      if (on)
        for (let n = 0; n < 9; n++)
          b.of('leather').box(-1.14 + i * 0.75 - (n % 3) * 0.02, 1.84 - n * 0.08, 0.052, 0.44 - (n % 4) * 0.05, 0.018, 0.004, '#4a4436');
    }
    return [0, 0];
  },
  surfb: (b, c = '#e4573d', s = '#f1ead8') => {
    b.of('paint')
      .add(new T.SphereGeometry(1, 26, 18).scale(0.26, 1.15, 0.05), 0, 1.2, 0, c)
      .add(new T.SphereGeometry(1, 22, 14).scale(0.055, 1.13, 0.054), 0, 1.2, 0, s);
    return [0.5, 0.2];
  },
  table: (b, w = 1.6, d = 0.9) => {
    b.of('boards').box(0, 0.72, 0, w, 0.07, d, '#9c7448');
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08), 0.08, 0.72, 0.08, '#7d5a38');
    return [w, d];
  },
  chair: b => {
    b.of('boards').box(0, 0.42, 0, 0.46, 0.06, 0.46, '#8b6a48').box(0, 0.5, -0.2, 0.46, 0.5, 0.05, '#8b6a48');
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * 0.19, 0, z * 0.19, 0.05, 0.42, 0.05, '#5b4030');
    return [0.4, 0.4];
  },
  sofa: (b, c = '#4f6a72') => {
    b.of('cloth')
      .rb(0, 0.28, 0, 2, 0.36, 0.85, 0.1, c)
      .rb(0, 0.62, -0.33, 2, 0.6, 0.26, 0.1, c)
      .rb(-0.92, 0.45, 0.02, 0.24, 0.5, 0.85, 0.1, c)
      .rb(0.92, 0.45, 0.02, 0.24, 0.5, 0.85, 0.1, c)
      .rb(-0.42, 0.5, 0.06, 0.78, 0.16, 0.6, 0.07, c)
      .rb(0.42, 0.5, 0.06, 0.78, 0.16, 0.6, 0.07, c);
    return [2.1, 0.9];
  },
  bed: (b, c = '#7a8f86') => {
    b.of('boards')
      .box(0, 0.05, 0, 1.5, 0.3, 2.1, '#7d5a38')
      .box(0, 0.05, -1.05, 1.5, 1, 0.09, '#6e4d30')
      .of('cloth')
      .rb(0, 0.45, 0.05, 1.42, 0.24, 1.98, 0.09, '#e6e1d6')
      .rb(0, 0.52, 0.4, 1.46, 0.2, 1.25, 0.08, c)
      .rb(-0.36, 0.64, -0.72, 0.58, 0.16, 0.38, 0.07, '#f2efe8')
      .rb(0.36, 0.64, -0.72, 0.58, 0.16, 0.38, 0.07, '#f2efe8');
    return [1.5, 2.1];
  },
  shelf: (b, h = 2, seed1 = 1, goods = 0) => {
    const r = seed(seed1 * 97 + 5);
    b.of('boards')
      .box(-0.62, 0, 0, 0.06, h, 0.34, '#7d5a38')
      .box(0.62, 0, 0, 0.06, h, 0.34, '#7d5a38')
      .box(0, 0, -0.15, 1.24, h, 0.03, '#6e4d30');
    for (let y = 0.08; y < h; y += 0.44) {
      b.of('boards').box(0, y, 0, 1.2, 0.05, 0.34, '#8b6a48');
      let x = -0.54;
      if (goods) {
        while (x < 0.46) {
          const w = 0.13 + r() * 0.12,
            k = ['#b0412e', '#c98a2c', '#5f8a3a', '#dcd2bc', '#3f6a7a', '#8a5a3a'][(r() * 6) | 0];
          if (r() < 0.45) b.of('smooth').cyl(x + w / 2, y + 0.05, 0.02, w * 0.36, w * 0.4, 0.16 + r() * 0.12, k, 0, 14);
          else b.of(r() < 0.5 ? 'cloth' : 'boards').box(x + w / 2, y + 0.05, 0.02, w, 0.14 + r() * 0.14, 0.22, k);
          x += w + 0.03;
        }
        continue;
      }
      while (x < 0.5) {
        const w = 0.05 + r() * 0.06,
          q = 0.24 + r() * 0.12;
        if (r() < 0.85)
          b.of('cloth').box(
            x + w / 2,
            y + 0.05,
            0.02,
            w,
            q,
            0.22,
            ['#7a3b34', '#3f5a4c', '#4d5f7a', '#a58a4e', '#5b4a63', '#8f8577'][(r() * 6) | 0],
          );
        x += w + 0.008;
      }
    }
    return [1.3, 0.4];
  },
  counter: (b, w = 2.4, c = '#5b4030') => {
    b.of('boards')
      .box(0, 0, 0, w, 0.95, 0.6, c)
      .of('smooth')
      .box(0, 0.95, 0.02, w + 0.12, 0.07, 0.72, '#d3cec2');
    return [w, 0.7];
  },
  kitchen: b => {
    b.of('smooth')
      .box(0, 0, 0, 2.2, 0.88, 0.62, '#dcd8cd')
      .box(0, 0.88, 0.01, 2.24, 0.06, 0.66, '#5d5a55')
      .box(0, 1.55, -0.12, 2.2, 0.65, 0.36, '#dcd8cd')
      .of('metal')
      .rb(0.65, 0.92, 0, 0.6, 0.05, 0.5, 0.02, '#2a2e31')
      .rb(-0.55, 0.93, 0, 0.6, 0.04, 0.4, 0.015, '#b9bfc1')
      .limb([-0.55, 0.92, -0.22], [-0.55, 1.22, -0.22], 0.02, 0.02, '#b9bfc1', 8)
      .limb([-0.55, 1.22, -0.22], [-0.55, 1.2, -0.02], 0.02, 0.02, '#b9bfc1', 8)
      .of('smooth')
      .box(0.65, 0.2, 0.315, 0.52, 0.5, 0.02, '#23282b');
    return [2.2, 0.65];
  },
  desk: (b, on = 1) => {
    FT.table(b, 1.5, 0.75);
    b.of('smooth')
      .rb(0, 1.12, -0.15, 0.72, 0.44, 0.04, 0.015, '#1a1d1f')
      .box(0, 0.79, -0.15, 0.07, 0.15, 0.07, '#33383a')
      .box(0, 0.79, -0.14, 0.24, 0.015, 0.16, '#33383a')
      .rb(0, 0.8, 0.17, 0.44, 0.02, 0.15, 0.006, '#33383a');
    b.of('light').box(0, 0.93, -0.122, 0.64, 0.36, 0.008, on ? '#7fd6a0' : '#223', on ? 0.9 : 0.7);
    for (let i = 0; i < 5; i++) b.box(-0.18 + (i % 2) * 0.05, 0.98 + i * 0.055, -0.116, 0.2 + (i % 3) * 0.06, 0.018, 0.004, '#0d2417', 0.7);
    return [1.5, 0.8];
  },
  rack: (b, k = 1) => {
    b.of('metal').rb(0, 1.08, 0, 0.72, 2.16, 0.8, 0.03, '#23282b');
    const r = seed(k * 71 + 3);
    for (let y = 0.18; y < 2.05; y += 0.135) {
      b.of('metal').box(0, y, 0.4, 0.6, 0.1, 0.02, '#3f464a');
      b.of('light').box(-0.24, y + 0.03, 0.412, 0.03, 0.03, 0.01, r() < 0.86 ? LED : '#ffb43c', 2.6);
      if (r() < 0.7) b.box(-0.18, y + 0.03, 0.412, 0.03, 0.03, 0.01, r() < 0.6 ? LED : CY, 2.2);
      if (r() < 0.3) b.box(0.1, y + 0.035, 0.412, 0.22, 0.018, 0.01, '#9fd8b8', 1);
    }
    return [0.8, 0.85];
  },
  plant: b => {
    b.of('concrete').cyl(0, 0, 0, 0.2, 0.15, 0.38, '#a5694a', 0, 18);
    b.of('grass');
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 0.12 + (i % 4) * 0.07;
      b.add(
        new T.SphereGeometry(1, 8, 5).scale(0.05, 0.3, 0.012).translate(0, 0.28, 0),
        Math.cos(a) * 0.06,
        0.36,
        Math.sin(a) * 0.06,
        ['#8fb45c', '#6f9a48', '#a5c46c'][i % 3],
        0,
        a,
        0,
        -0.25 - r * 1.6,
      );
    }
    return [0.45, 0.45];
  },
  lamp: b => {
    b.of('metal')
      .cyl(0, 0, 0, 0.16, 0.18, 0.04, '#33383a', 0, 20)
      .cyl(0, 0.04, 0, 0.018, 0.018, 1.5, '#33383a', 0, 8)
      .of('light')
      .cyl(0, 1.5, 0, 0.13, 0.22, 0.3, '#ffe2b4', 2, 20);
    return [0.3, 0.3];
  },
  crate: b => {
    kit(b).crate(0, 0, 0, 0.7);
    return [0.7, 0.7];
  },
  bench: b => {
    b.of('boards')
      .box(0, 0.42, 0, 1.7, 0.07, 0.42, '#a87a4c')
      .box(-0.7, 0, 0, 0.08, 0.42, 0.36, '#5b4030')
      .box(0.7, 0, 0, 0.08, 0.42, 0.36, '#5b4030');
    return [1.7, 0.45];
  },
  bar: b => {
    b.of('metal')
      .cyl(0, 0.66, 0, 0.17, 0.17, 0.05, '#8b6a48', 0, 18)
      .cyl(0, 0, 0, 0.03, 0.03, 0.66, '#4a5053', 0, 8)
      .cyl(0, 0, 0, 0.18, 0.2, 0.03, '#4a5053', 0, 18);
    return [0.3, 0.3];
  },
  coffee: b => {
    b.of('metal')
      .rb(0, 0.24, 0, 0.7, 0.46, 0.44, 0.05, '#a33a2c')
      .rb(0, 0.12, 0.2, 0.5, 0.04, 0.18, 0.015, '#2a2e31')
      .cyl(-0.16, 0.2, 0.2, 0.04, 0.05, 0.1, '#c9cdce', 0, 12)
      .cyl(0.16, 0.2, 0.2, 0.04, 0.05, 0.1, '#c9cdce', 0, 12);
    return [0, 0];
  },
  safe: b => {
    b.of('metal')
      .rb(0, 0.75, 0, 1.5, 1.5, 0.9, 0.05, '#5d6568')
      .add(new T.CylinderGeometry(0.5, 0.5, 0.08, 34), 0, 0.78, 0.46, '#9aa1a4', 0, 0, Math.PI / 2)
      .add(new T.TorusGeometry(0.2, 0.028, 8, 24), 0, 0.78, 0.55, '#c9cdce');
    for (let i = 0; i < 3; i++) b.add(new T.BoxGeometry(0.4, 0.03, 0.03).rotateZ(i * 1.047), 0, 0.78, 0.55, '#c9cdce');
    return [1.5, 1];
  },
  easel: b => {
    b.of('boards')
      .limb([-0.35, 0, 0.15], [0, 1.6, -0.05], 0.025, 0.025, '#8b6a48', 6)
      .limb([0.35, 0, 0.15], [0, 1.6, -0.05], 0.025, 0.025, '#8b6a48', 6)
      .limb([0, 0, -0.45], [0, 1.5, -0.06], 0.025, 0.025, '#8b6a48', 6)
      .of('smooth')
      .add(new T.BoxGeometry(0.8, 0.8, 0.03), 0, 1.12, 0.06, '#efece2', 0, 0, -0.12);
    return [0.8, 0.6];
  },
  bed2: b => {
    b.of('metal').box(0, 0.3, 0, 0.9, 0.08, 1.95, '#c9cdce');
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * 0.4, 0, z * 0.9, 0.05, 0.6, 0.05, '#aeb4b6');
    b.of('cloth')
      .rb(0, 0.46, 0, 0.86, 0.18, 1.9, 0.06, '#eef0ee')
      .rb(0, 0.54, 0.3, 0.88, 0.12, 1.2, 0.05, '#9fc3bd')
      .rb(0, 0.6, -0.7, 0.6, 0.12, 0.34, 0.05, '#ffffff');
    return [0.95, 2];
  },
  bank: (b, c = '#7d8f94') => {
    b.of('metal')
      .rb(0, 0.55, 0, 1.7, 1.1, 0.9, 0.05, c)
      .rb(0.2, 1.22, 0, 0.9, 0.3, 0.7, 0.04, '#4a5053')
      .cyl(-0.6, 1.1, 0, 0.1, 0.1, 0.5, '#8a9194', 0, 14)
      .of('light')
      .box(0.55, 0.8, 0.455, 0.24, 0.12, 0.01, LED, 1.6)
      .box(0.55, 0.62, 0.455, 0.24, 0.04, 0.01, '#ffb43c', 1.6)
      .of('smooth')
      .cyl(-0.3, 0.85, 0.44, 0.13, 0.13, 0.03, '#e6e1d5', 0, 20);
    return [1.7, 0.95];
  },
  board: (b, c = '#24382f') => {
    b.of('boards').box(0, 0.85, 0, 2.9, 1.35, 0.05, '#7d5a38').of('smooth').box(0, 0.92, 0.03, 2.72, 1.2, 0.03, c);
    for (let i = 0; i < 5; i++) b.box(-0.5 - (i % 2) * 0.2, 1.85 - i * 0.17, 0.05, 1.2 + (i % 3) * 0.4, 0.03, 0.004, '#dfe6e0');
    return [0, 0];
  },
  scope: b => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      b.of('metal').limb([Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [0, 1.1, 0], 0.035, 0.03, '#4a5053', 8);
    }
    b.of('smooth')
      .limb([0.35, 0.95, 0.35], [-0.5, 1.95, -0.5], 0.13, 0.19, '#e4e6e5', 22)
      .limb([0.35, 0.95, 0.35], [0.46, 0.84, 0.46], 0.07, 0.06, '#33383a', 14);
    return [0.9, 0.9];
  },
  stove: b => {
    b.of('metal')
      .rb(0, 0.45, 0, 0.8, 0.8, 0.6, 0.04, '#2f3436')
      .cyl(0.1, 0.85, -0.1, 0.08, 0.08, 1.9, '#3a4044', 0, 14)
      .of('light')
      .box(0, 0.35, 0.31, 0.4, 0.22, 0.01, '#ff9a40', 2.2);
    return [0.85, 0.65];
  },
  pods: b => {
    b.of('smooth');
    for (let i = 0; i < 3; i++) b.rb(-0.5 + i * 0.5, 0.25 + (i % 2) * 0.02, 0, 0.42, 0.5, 0.42, 0.06, ['#3f7a4a', '#2f5a7a', '#8a4a34'][i]);
    return [1.5, 0.5];
  },
};
/* a room: size, floor, walls, furniture [kind, x, z, turn, ...more], people [x, z, turn, role], places to use [x, z, name] */
const WOODF = ['boards', '#a5794f'],
  STONEF = ['paving', '#b5ada0'],
  CONCF = ['concrete', '#a09b92'],
  TILEF = ['paving', '#d8d4ca'];
const ROOMS = {
  house: v => ({
    w: 8.4,
    d: 7,
    f: WOODF,
    wall: ['plaster', ['#d9cfbb', '#c3cbc4', '#d6c3ae'][v % 3]],
    it: [
      ['kitchen', -2.9, -3, 0],
      ['table', -0.6, -1.9, 0],
      ['chair', -0.6, -1.15, 2],
      ['chair', 0.55, -1.9, 3],
      ['sofa', 2.6, -2.9, 0, '#6b7f73'],
      ['shelf', -4, -0.6, 1, 2, v + 3],
      ['bed', -3.1, 2, 1],
      ['lamp', 3.8, -3.1, 0],
      ['plant', 3.75, 2.9, 0],
    ],
    who: [
      [1.1, -0.3, 0.9, 0],
      [-1.6, 0.6, 0.3, 1],
    ],
    use: [[2.9, 1.2, 'Renovate']],
  }),
  workshop: () => ({
    w: 8.4,
    d: 7,
    f: CONCF,
    wall: ['brick', '#9a6a56'],
    it: [
      ['table', -2.6, -2.9, 0, 2.6, 0.9],
      ['bank', 1.4, -2.8, 0, '#5d6f5a'],
      ['shelf', -3.9, -0.3, 1, 1.7, 2],
      ['crate', 3.5, -2.9, 0],
      ['crate', 3.5, -2.1, 0.3],
      ['stove', 3.7, 1.2, 3],
      ['lamp', -0.6, -3.1, 0],
    ],
    who: [[0, 0.4, 0.8, 2]],
    use: [
      [-2.6, -1.9, 'Workbench'],
      [1.4, -1.7, 'Work a shift'],
    ],
  }),
  shop: () => ({
    w: 8,
    d: 6.6,
    f: WOODF,
    wall: ['plaster', '#d3c6a8'],
    it: [
      ['counter', -1.6, -1.6, 0, 2.6],
      ['shelf', -2.7, -3, 0, 2.1, 4, 1],
      ['shelf', -1.3, -3, 0, 2.1, 5, 1],
      ['shelf', 0.1, -3, 0, 2.1, 6, 1],
      ['shelf', 1.5, -3, 0, 2.1, 7, 1],
      ['crate', 3.3, -2.8, 0],
      ['crate', 3.35, -2, 0.2],
      ['crate', 3.3, -2.4, 0],
      ['plant', -3.6, 2.7, 0],
    ],
    who: [
      [-1.6, -2.3, 0, 3],
      [1.7, 0.6, 3.6, 1],
    ],
    use: [
      [-1.6, -0.7, 'Prices'],
      [2.6, -1.4, 'Work a shift'],
    ],
  }),
  cafe: () => ({
    w: 8.4,
    d: 6.8,
    f: TILEF,
    wall: ['plaster', '#c9b492'],
    it: [
      ['counter', -2, -2, 0, 3, '#2f5f58'],
      ['shelf', -2.9, -3.1, 0, 2.1, 8, 1],
      ['shelf', -1.5, -3.1, 0, 2.1, 9, 1],
      ['bar', -2.9, -1.2, 0],
      ['bar', -1.9, -1.2, 0],
      ['table', 1.6, -1.9, 0, 1, 1],
      ['chair', 1.6, -1.1, 2],
      ['chair', 2.6, -1.9, 3],
      ['table', 2.6, 1.2, 0, 1, 1],
      ['chair', 2.6, 2, 2],
      ['plant', 3.7, -3, 0],
      ['lamp', 0.3, -3.1, 0],
    ],
    top: [['coffee', -2.8, 1.02, -2]],
    who: [
      [-1.6, -2.7, 0, 3],
      [2.6, -0.2, 0.4, 1],
    ],
    use: [
      [-1, -1, 'Order a coffee'],
      [-3.6, 0.3, 'Prices'],
      [0.4, 1.6, 'Work a shift'],
    ],
  }),
  school: () => ({
    w: 9,
    d: 7,
    f: WOODF,
    wall: ['plaster', '#cdd3c0'],
    it: [
      ['board', -0.6, -3.42, 0],
      ['desk', 2.9, -2.7, 0],
      ['table', -2.4, -0.6, 0, 1.3, 0.6],
      ['table', -0.6, -0.6, 0, 1.3, 0.6],
      ['table', 1.2, -0.6, 0, 1.3, 0.6],
      ['chair', -2.4, 0, 2],
      ['chair', -0.6, 0, 2],
      ['chair', 1.2, 0, 2],
      ['table', -2.4, 1.4, 0, 1.3, 0.6],
      ['table', -0.6, 1.4, 0, 1.3, 0.6],
      ['shelf', -4.3, 0.6, 1, 1.8, 3],
    ],
    who: [[1.4, -2.3, 0.3, 4]],
    use: [
      [-0.6, -2.3, 'Take a lesson'],
      [3.3, 1.6, 'Work a shift'],
    ],
  }),
  hall: () => ({
    w: 9,
    d: 7,
    f: WOODF,
    wall: ['plaster', '#d8cfb8'],
    it: [
      ['board', -0.8, -3.42, 0, '#2a3a30'],
      ['desk', -0.8, -2.2, 0],
      ['shelf', -3.2, -3.2, 0, 2.1, 12],
      ['shelf', 2.2, -3.2, 0, 2.1, 13],
      ['table', 2.6, -0.4, 0, 1.6, 0.9],
      ['chair', 2.6, 0.5, 2],
      ['bench', -4.0, 0.6, 1],
      ['bench', -2.0, 1.6, 2],
      ['plant', 4, -3, 0],
      ['lamp', -4.1, -3.1, 0],
    ],
    who: [
      [-0.8, -2.9, 0, 4],
      [3.4, -0.4, 4.6, 1],
    ],
    use: [
      [-0.8, -0.9, 'City accounts'],
      [1.4, 1.2, 'Money in town'],
      [-3.4, 2.2, 'Work a shift'],
    ],
  }),
  museum: () => ({
    w: 10,
    d: 7.4,
    f: WOODF,
    wall: ['plaster', '#c9bfa6'],
    it: [
      ['pages', -0.9, -3.62, 0],
      ...[
        [-4.1, -2.6],
        [-4.1, -1.1],
        [-4.1, 0.4],
        [-4.1, 1.9],
        [-2.2, -0.9],
        [-2.2, 0.8],
        [-0.4, -0.9],
        [-0.4, 0.8],
        [1.4, -0.9],
        [1.4, 0.8],
        [2.4, -2.9],
        [3.7, -2.9],
      ].map(([x, z], i) => ['stand', x, z, 0, i]),
      ['bench', 4.3, -0.4, 3],
      ['plant', 4.4, -2, 0],
    ],
    who: [[2.9, 1.7, 5.4, 4]],
    use: [
      [-0.9, -2.4, 'Read the paper'],
      [-3.1, 2.4, 'Look at the relics'],
      [3.4, 0.4, 'Work a shift'],
    ],
  }),
  surf: () => ({
    w: 8.4,
    d: 6.6,
    f: WOODF,
    wall: ['siding', '#dfeceb'],
    it: [
      ['counter', -2, -2, 0, 2.8, '#2a9aa8'],
      ['shelf', -2.9, -3.0, 0, 2.1, 21, 1],
      ['surfb', 0.4, -3.05, 0, '#e4573d', '#f1ead8'],
      ['surfb', 1.0, -3.05, 0, '#f1ead8', '#1f9a3a'],
      ['surfb', 1.6, -3.05, 0, '#2fae7c', '#f1ead8'],
      ['surfb', 2.2, -3.05, 0, '#f2b632', '#a5371f'],
      ['sofa', 2.9, 0.4, 3, '#3f8f98'],
      ['table', 1.5, 0.4, 0, 0.9, 0.9],
      ['plant', 3.7, -2.7, 0],
      ['lamp', -3.8, -2.9, 0],
    ],
    who: [[-1.8, -2.7, 0, 3]],
    use: [
      [-1.2, -1, 'Ask about the waves'],
      [-3.4, 0.6, 'Work a shift'],
    ],
  }),
  clinic: () => ({
    w: 8.8,
    d: 7,
    f: TILEF,
    wall: ['plaster', '#dfe5e1'],
    it: [
      ['bed2', -3.3, -2.2, 0],
      ['bed2', -1.7, -2.2, 0],
      ['desk', 1.2, -2.8, 0],
      ['shelf', 2.9, -3.1, 0, 2, 2],
      ['bench', 3.6, 0.9, 3],
      ['plant', 3.9, -3, 0],
      ['lamp', -0.6, -3.1, 0],
    ],
    who: [[0.2, -0.9, 0.6, 5]],
    use: [
      [-2.5, -0.6, 'Check-up'],
      [2.6, -1.6, 'Work a shift'],
    ],
  }),
  arena: () => ({
    w: 9,
    d: 7,
    f: CONCF,
    wall: ['concrete', '#8f9a96'],
    it: [
      ['counter', -1.6, -2.4, 0, 2.8, '#33434a'],
      ['bench', 2.6, -2.9, 0],
      ['bench', 2.6, -1.2, 0],
      ['bench', 2.6, 0.5, 0],
      ['rack', -4, -2.8, 1],
    ],
    who: [[-1.6, -3, 0, 3]],
    use: [
      [-1.6, -1.4, 'Game night'],
      [1, 1.6, 'Work a shift'],
    ],
  }),
  gallery: () => ({
    w: 10,
    d: 7.4,
    f: CONCF,
    wall: ['plaster', '#e3e0d8'],
    art: 1,
    it: [
      ['bench', 0.6, 0.4, 0],
      ['easel', -3.8, 1.4, 1],
      ['plant', 4.4, -3.2, 0],
      ['table', 3.4, 1.6, 0, 1.2, 0.7],
    ],
    who: [[2.8, -0.6, 3.4, 6]],
    use: [
      [-3, 1.4, 'Paint your wall'],
      [3.4, 2.5, 'Mint and collect'],
    ],
  }),
  val: v => ({
    w: 9,
    d: 7,
    f: CONCF,
    wall: ['metal', '#4a5356'],
    cool: 1,
    it: [
      ['rack', -3.6, -2.9, 0, 1],
      ['rack', -2.7, -2.9, 0, 2],
      ['rack', -1.8, -2.9, 0, 3],
      ['rack', -0.9, -2.9, 0, 4],
      ['rack', 0, -2.9, 0, 5],
      ['rack', -3.6, -0.7, 2, 6],
      ['rack', -2.7, -0.7, 2, 7],
      ['rack', -1.8, -0.7, 2, 8],
      ['desk', 2.3, -2.7, 0],
      ['chair', 2.3, -1.9, 2],
      ['bank', 3.6, 0.6, 3, '#59704f'],
    ],
    who: [[3.2, -1.4, 3.6, 7]],
    use: [
      [1.4, -1.9, 'Validator desk'],
      [-0.6, -1.8, 'Tune the machine'],
      [2.3, 1.4, 'Watch the blocks'],
    ],
  }),
  stake: () => ({
    w: 8.6,
    d: 7,
    f: STONEF,
    wall: ['concrete', '#c9c4b7'],
    it: [
      ['safe', -2.6, -2.8, 0],
      ['safe', -0.8, -2.8, 0],
      ['counter', 1.8, -1.7, 0, 2.6],
      ['lamp', 0.5, -3.1, 0],
      ['plant', 3.8, -3.1, 0],
      ['bench', -3.6, 1.6, 1],
    ],
    who: [[1.8, -2.4, 0, 8]],
    use: [
      [-1.7, -1.7, 'Lock and unlock'],
      [1.8, -0.7, 'Delegate'],
    ],
  }),
  wallet: () => ({
    w: 8.6,
    d: 7,
    f: STONEF,
    wall: ['concrete', '#c3bdae'],
    it: [
      ['counter', -1.4, -1.8, 0, 3.4],
      ['safe', 2.8, -2.8, 0],
      ['shelf', -3, -3.1, 0, 2, 3],
      ['lamp', 0.9, -3.1, 0],
      ['bench', 3.5, 1.4, 3],
      ['plant', -3.8, 2.6, 0],
    ],
    who: [[-1.4, -2.5, 0, 8]],
    use: [
      [-2.2, -0.8, 'Your name'],
      [-0.4, -0.8, 'Money in town'],
      [2.8, -1.6, 'Real wallet'],
    ],
  }),
  rpc: () => ({
    w: 7.4,
    d: 6,
    f: CONCF,
    wall: ['siding', '#a5aba9'],
    cool: 1,
    it: [
      ['rack', -2.8, -2.4, 0, 11],
      ['rack', -1.9, -2.4, 0, 12],
      ['rack', -1, -2.4, 0, 13],
      ['desk', 1.4, -2.3, 0],
      ['chair', 1.4, -1.5, 2],
    ],
    who: [[2.7, -0.8, 3.4, 7]],
    use: [
      [0.3, -1.4, 'Traffic'],
      [-1.9, -1.2, 'Tune the machine'],
    ],
  }),
  relay: () => ({
    w: 7.4,
    d: 6,
    f: CONCF,
    wall: ['brick', '#8a6a5a'],
    cool: 1,
    it: [
      ['rack', -2.8, -2.4, 0, 21],
      ['desk', -0.9, -2.3, 0],
      ['desk', 1.2, -2.3, 0],
      ['chair', -0.9, -1.5, 2],
      ['chair', 1.2, -1.5, 2],
      ['shelf', -3.4, 0.3, 1, 1.7, 5],
    ],
    who: [[0.2, -0.6, 0.7, 7]],
    use: [
      [2.7, -1.4, 'Gossip'],
      [-2.8, -1.2, 'Tune the machine'],
    ],
  }),
  arch: () => ({
    w: 9,
    d: 7,
    f: STONEF,
    wall: ['concrete', '#a8a296'],
    it: [
      ['shelf', -3.4, -3.2, 0, 2.4, 31],
      ['shelf', -2, -3.2, 0, 2.4, 32],
      ['shelf', -0.6, -3.2, 0, 2.4, 33],
      ['rack', 1, -2.9, 0, 34],
      ['rack', 1.9, -2.9, 0, 35],
      ['table', -1.4, -0.4, 0, 2.2, 1],
      ['lamp', 3.4, -3.1, 0],
      ['desk', 3.3, 1, 3],
    ],
    who: [[1.3, 0.2, 3.4, 9]],
    use: [
      [-1.4, 0.7, 'Read the ledger'],
      [1.4, -1.6, 'Prove it'],
    ],
  }),
  docs: () => ({
    w: 9.4,
    d: 7.2,
    f: WOODF,
    wall: ['plaster', '#cfc4ac'],
    it: [
      ['shelf', -3.9, -3.3, 0, 2.4, 41],
      ['shelf', -2.55, -3.3, 0, 2.4, 42],
      ['shelf', -1.2, -3.3, 0, 2.4, 43],
      ['shelf', -4.4, -1.2, 1, 2.4, 44],
      ['shelf', -4.4, 0.3, 1, 2.4, 45],
      ['counter', 2.4, -2, 0, 2.4],
      ['table', -1.2, 0.4, 0, 2, 1],
      ['chair', -1.7, 1.2, 2],
      ['chair', -0.7, 1.2, 2],
      ['lamp', 0.6, -3.3, 0],
      ['plant', 4.2, -3.2, 0],
    ],
    who: [[2.4, -2.7, 0, 9]],
    use: [
      [2.4, -1, 'Notary desk'],
      [-1.2, -0.7, 'Take a lesson'],
    ],
  }),
  amm: () => ({
    w: 9,
    d: 7,
    f: STONEF,
    wall: ['siding', '#8f9a98'],
    it: [
      ['counter', -2, -1.9, 0, 3],
      ['desk', 1.4, -2.7, 0],
      ['desk', 3.1, -2.7, 0],
      ['chair', 1.4, -1.9, 2],
      ['crate', -3.7, -3, 0],
      ['crate', -2.9, -3, 0.2],
      ['crate', -3.3, -2.3, 0],
      ['bench', 3.7, 1.3, 3],
    ],
    who: [[-1.6, -2.6, 0, 10]],
    use: [
      [-2, -0.9, 'Trade'],
      [1.4, -1.1, 'Lend to the pool'],
    ],
  }),
  launch: () => ({
    w: 8.6,
    d: 6.8,
    f: CONCF,
    wall: ['metal', '#5a5f5e'],
    cool: 1,
    it: [
      ['desk', -2.6, -2.6, 0],
      ['desk', -0.9, -2.6, 0],
      ['desk', 0.8, -2.6, 0],
      ['chair', -2.6, -1.8, 2],
      ['chair', -0.9, -1.8, 2],
      ['rack', 2.6, -2.8, 0, 51],
      ['pods', 3.2, 1, 3],
    ],
    who: [[1.8, -1, 0.5, 7]],
    use: [
      [-1.7, -1, 'Your coin'],
      [2.6, -1.5, 'Work a shift'],
    ],
  }),
  explorer: () => ({
    w: 8.6,
    d: 7,
    f: STONEF,
    wall: ['brick', '#a88a70'],
    it: [
      ['scope', -1.6, -1.2, 0],
      ['desk', 1.8, -2.8, 0],
      ['chair', 1.8, -2, 2],
      ['shelf', -3.8, -3.1, 0, 2.2, 61],
      ['shelf', 3.4, -3.2, 0, 2.2, 62],
      ['lamp', 0.3, -3.2, 0],
    ],
    who: [[2.6, -0.3, 3.4, 9]],
    use: [
      [-0.6, 0.1, 'Look at the blocks'],
      [1.9, -1.1, 'The real chain'],
    ],
  }),
  port: () => ({
    w: 8.6,
    d: 6.8,
    f: CONCF,
    wall: ['siding', '#97a19f'],
    cool: 1,
    it: [
      ['counter', -1.8, -1.9, 0, 3, '#2f4a50'],
      ['pods', 2, -2.8, 0],
      ['pods', 2, -2.1, 0],
      ['crate', 3.6, -2.8, 0],
      ['rack', -3.6, -2.8, 0, 71],
      ['bench', 3.5, 1.2, 3],
    ],
    who: [[-1.6, -2.5, 0, 10]],
    use: [
      [-1.8, -0.9, 'Send goods'],
      [2, -1, 'Work a shift'],
    ],
  }),
  store: () => ({
    w: 9,
    d: 7,
    f: CONCF,
    wall: ['metal', '#5d7a80'],
    it: [
      ...Array.from({ length: 12 }, (_, i) => ['crate', -3.8 + (i % 6) * 0.82, -3 + ((i / 6) | 0) * 0.85, 0]),
      ['table', 2.6, -2.6, 0, 1.8, 0.9],
      ['lamp', 1.2, -3.2, 0],
    ],
    who: [[1.6, -0.8, 0.6, 2]],
    use: [
      [2.6, -1.6, 'Stock'],
      [-1.8, -0.9, 'Work a shift'],
    ],
  }),
  clock: () => ({
    w: 7,
    d: 6.4,
    f: STONEF,
    wall: ['brick', '#a07a5e'],
    it: [
      ['bank', -1.8, -2.6, 0, '#8a7548'],
      ['rack', 0.4, -2.7, 0, 81],
      ['desk', 2.2, -2.6, 0],
      ['lamp', -3.1, -2.8, 0],
    ],
    who: [[1.4, -0.6, 0.6, 7]],
    use: [
      [-1.8, -1.4, 'The hash engine'],
      [2.2, -1.5, 'Prove it'],
    ],
  }),
  plant: (v, id) => ({
    w: 9,
    d: 7,
    f: CONCF,
    wall: ['siding', '#8c9698'],
    it: [
      ['bank', -2.8, -2.7, 0],
      ['bank', -0.8, -2.7, 0, '#8f7a4a'],
      ['bank', 1.2, -2.7, 0, '#5d6f7a'],
      ['crate', 3.6, -2.9, 0],
      ['crate', 3.6, -2.1, 0.2],
      ['desk', 3.6, 0.8, 3],
    ],
    who: [[0.4, -0.6, 0.5, 2]],
    use: [
      [-0.8, -1.5, 'Work a shift'],
      [2.6, 1, 'Output'],
    ],
  }),
};
for (const k of ['rows', 'tower']) ROOMS[k] = ROOMS.house;
for (const k of ['sawmill', 'cutter', 'fab', 'engine', 'drill']) ROOMS[k] = ROOMS.plant;
const ROLE = ['resident', 'resident', 'foreman', 'shopkeeper', 'teacher', 'doctor', 'artist', 'operator', 'cashier', 'librarian', 'broker'];
const FN = [
  'Ada',
  'Bruno',
  'Carla',
  'Dario',
  'Elsa',
  'Fabio',
  'Gaia',
  'Hugo',
  'Irma',
  'Jonas',
  'Kira',
  'Leo',
  'Mara',
  'Nico',
  'Olga',
  'Pablo',
  'Rita',
  'Samir',
  'Tea',
  'Ugo',
  'Vera',
  'Walt',
  'Yara',
  'Zeno',
  'Amir',
  'Bea',
  'Chiara',
  'Dina',
  'Enzo',
  'Frida',
  'Gino',
  'Hana',
  'Ivo',
  'Lena',
  'Milo',
  'Nora',
  'Otto',
  'Pia',
  'Remo',
  'Sofia',
];
const whoIs = (b, n) => FN[Math.abs(b.i * 31 + b.j * 17 + n * 7 + b.id.length * 5) % FN.length],
  lookOf = k => {
    const r = seed(k * 89 + 7);
    r();
    return [
      (r() * 6) | 0,
      [0, 2, 3, 0, 5, 2][(r() * 6) | 0],
      (r() * 5) | 0,
      [0, 1, 2, 0][(r() * 4) | 0],
      [0, 1, 2, 5, 8, 9, 6][(r() * 7) | 0],
      (r() * 6) | 0,
      6,
      r() < 0.2 ? 2 : 0,
      r() < 0.25 ? 1 : r() < 0.15 ? 3 : 0,
      0,
    ];
  };

let IN = null;
const scI = new T.Scene(),
  sunI = new T.DirectionalLight(0xfff0dc, 3.6);
scI.environment = scene.environment;
scI.background = new T.Color('#0c1210');
sunI.castShadow = true;
sunI.shadow.mapSize.set(1024, 1024);
Object.assign(sunI.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
sunI.shadow.bias = -0.0005;
sunI.shadow.normalBias = 0.03;
sunI.shadow.radius = 3;
scI.add(sunI, sunI.target);
const goIn = b => ROOMS[b?.id] && !(b.t > 0 && b.lv < 2);
function enterB(b) {
  if (IN || !goIn(b) || going || G.ride === 'ship') return;
  shutAll();
  halt();
  if (G.ride) G.ride = '';
  $('fade').className = 'on';
  setTimeout(() => {
    try {
      buildRoom(b);
    } finally {
      $('fade').className = '';
      paused = false;
    }
  }, 190);
}
function buildRoom(b) {
  const R = ROOMS[b.id](b.k, b.id),
    g = new T.Group(),
    B1 = new Batch(),
    K = kit(B1, b.k),
    W1 = R.w / 2,
    D1 = R.d / 2,
    sol = [],
    h = 3,
    at = (k, x, z, r, more, y = 0) => {
      const q = new Batch(),
        s = FT[k](q, ...more) || [0, 0],
        a = typeof r === 'number' && r % 1 === 0 ? (r * Math.PI) / 2 : r;
      B1.into(q, new T.Matrix4().makeRotationY(a).setPosition(x, y, z));
      if (s[0] && !y) {
        const c = Math.abs(Math.cos(a)),
          n = Math.abs(Math.sin(a));
        sol.push([x, z, (s[0] * c + s[1] * n) / 2, (s[0] * n + s[1] * c) / 2]);
      }
    };
  B1.of(R.f[0]).box(0, -0.3, 0, R.w, 0.3, R.d, R.f[1]);
  B1.of(R.wall[0])
    .box(-W1 - 0.1, -0.3, -0.1, 0.2, h + 0.3, R.d + 0.2, R.wall[1])
    .box(0.0, -0.3, -D1 - 0.1, R.w, h + 0.3, 0.2, R.wall[1]);
  B1.of('smooth')
    .box(-W1 + 0.02, 0, 0, 0.04, 0.14, R.d, '#e6e1d5')
    .box(0, 0, -D1 + 0.02, R.w, 0.14, 0.04, '#e6e1d5')
    .box(-W1 - 0.1, h, -0.1, 0.26, 0.06, R.d + 0.26, '#3a3d3f')
    .box(0, h, -D1 - 0.1, R.w + 0.2, 0.06, 0.26, '#3a3d3f')
    .box(0, -0.3, D1 + 0.03, R.w, 0.3, 0.06, '#5d5a55')
    .box(W1 + 0.03, -0.3, 0, 0.06, 0.3, R.d, '#5d5a55');
  // windows show the time of day outside
  if (!R.cool && !R.art)
    for (const u of [-D1 * 0.05, D1 * 0.55]) {
      B1.of('smooth');
      K.slab('x', -W1 - 0.02, u, 1.05, 1.24, 1.44, 0.06, WHT);
      B1.of('light');
      K.pane('x', -W1 + 0.05, u, 1.12, 1.1, 1.3, 0.9, night > 0.5 ? '#0f1b30' : '#bcd6ea');
      B1.of('smooth');
      K.slab('x', -W1 + 0.03, u, 1.12, 0.05, 1.3, 0.04, WHT);
    }
  for (const [k, x, z, r, ...m] of R.it) at(k, x, z, r, m);
  for (const [k, x, y, z] of R.top || []) at(k, x, z, 0, [], y);
  // the way out
  B1.of('light').box(W1 - 1.2, 0.0, D1 - 0.05, 1.7, 0.03, 0.07, LED, 1.5);
  for (const s of [-1, 1]) B1.of('smooth').box(W1 - 1.2 + s * 0.92, -0.3, D1 + 0.02, 0.1, 2.5, 0.12, '#4a4f4c');
  B1.box(W1 - 1.2, 2.2, D1 + 0.02, 1.94, 0.1, 0.12, '#4a4f4c');
  B1.of('light');
  for (const [x, z] of R.use) B1.add(new T.TorusGeometry(0.3, 0.014, 6, 34).rotateX(Math.PI / 2), x, 0.015, z, LED, 1.3);
  if (b.co > 0 && TYPE[b.id].pop) {
    at('plant', 1.4, -3.1, 0, []);
    if (b.co > 1) {
      at('shelf', 0.4, -3.25, 0, [2, 77]);
      B1.of('smooth')
        .box(3, 1.5, -D1 + 0.03, 1.3, 0.8, 0.05, '#1a1d1f')
        .of('light')
        .box(3, 1.55, -D1 + 0.06, 1.2, 0.7, 0.01, '#4d7f96', 0.9);
    }
    if (b.co > 2) at('desk', 3.5, 0.2, 3, []);
  }
  const m = B1.mesh('free');
  g.add(m);
  const mine = home(),
    A1 = [];
  if (R.art) {
    const list = [
      ...(G.mural && mine ? [[imS(G.mural), 'Your wall']] : guest?.m ? [[imS(guest.m), guest.n]] : []),
      ...Object.values(mine ? G.co : {}).map(c => [c.im, `${c.n} by ${c.by}`]),
    ].slice(0, 7);
    list.forEach(([im], i) => {
      const x = i < 5 ? -4 + i * 1.95 : 0,
        wall = i < 5,
        t1 = tex(8, 8, c =>
          [...im].forEach((k, q) => {
            c.fillStyle = PAL[k] || '#fff';
            c.fillRect(q % 8, q >> 3, 1, 1);
          }),
        );
      t1.magFilter = T.NearestFilter;
      t1.minFilter = T.NearestFilter;
      t1.generateMipmaps = false;
      const q = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), std({ map: t1, roughness: 0.8 }));
      if (wall) q.position.set(x, 1.65, -D1 + 0.09);
      else {
        q.position.set(-W1 + 0.09, 1.65, -1.6 + (i - 5) * 2);
        q.rotation.y = Math.PI / 2;
      }
      const f = new T.Mesh(new T.BoxGeometry(1.54, 1.54, 0.06), inkM);
      f.position.copy(q.position);
      f.rotation.copy(q.rotation);
      if (wall) f.position.z -= 0.035;
      else f.position.x -= 0.035;
      g.add(f, q);
    });
    A1.push(...list);
  }
  const ppl = R.who.map(([x, z, r, role], i) => {
    const a = avatar(lookOf(Math.abs(b.i * 13 + b.j * 7 + i * 3 + b.k) + 1), 1.5);
    a.position.set(x, 0, z);
    a.rotation.y = r;
    g.add(a);
    return { a, x, z, r, role, n: whoIs(b, i), i };
  });
  R.more?.(g, b, W1, D1);
  scI.add(g);
  IN = { b, g, W1, D1, sol, ppl, use: R.use, cool: !!R.cool, p: V(W1 - 1.2, 0, D1 - 0.9), v: V(), dir: Math.PI * 1.25, ph: 0, art: A1 };
  scI.add(hero);
  lmKey = '';
  look.set(0, 0, 0);
  near1 = null;
  tone(330, 0.12, 'triangle', 0.06);
}
function leaveB() {
  if (!IN) return;
  $('fade').className = 'on';
  halt();
  setTimeout(() => {
    closeRoom();
    $('fade').className = '';
    paused = false;
  }, 170);
}
function closeRoom() {
  if (!IN) return;
  const { b, g } = IN;
  scI.remove(g);
  g.traverse(o => o.geometry?.dispose());
  scene.add(hero);
  IN = null;
  lmKey = '';
  near1 = null;
  if (cur.includes(b) && b.x !== undefined) {
    P.p.set(b.x + 1.2, b.y, b.z + 3.9);
    P.v.set(0, 0, 0);
    P.dir = Math.PI * 0.2;
    safe.copy(P.p);
    look.copy(P.p);
  }
  tone(260, 0.12, 'triangle', 0.06);
}
function stepIn(dt) {
  let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + mv.x,
    iy = (keys.u ? 1 : 0) - (keys.d ? 1 : 0) + mv.y,
    m = Math.hypot(ix, iy);
  if (m > 1) {
    ix /= m;
    iy /= m;
    m = 1;
  }
  const wx = (ix - iy) * R2,
    wz = (-ix - iy) * R2,
    q = IN,
    sp = 5.4;
  q.v.x += (wx * sp - q.v.x) * Math.min(1, dt * 13);
  q.v.z += (wz * sp - q.v.z) * Math.min(1, dt * 13);
  if (m > 0.1) {
    const a = Math.atan2(wx, wz),
      d = ((a - q.dir + 9.4248) % 6.2832) - 3.1416;
    q.dir += d * Math.min(1, dt * 13);
  }
  let x = q.p.x + q.v.x * dt,
    z = q.p.z + q.v.z * dt;
  const r = 0.28;
  for (let i = 0; i < 2; i++)
    for (const [cx, cz, w, d] of [...q.sol, ...q.ppl.map(p => [p.x, p.z, 0.24, 0.24])]) {
      const ox = w + r - Math.abs(x - cx),
        oz = d + r - Math.abs(z - cz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) x += (x < cx ? -1 : 1) * ox;
        else z += (z < cz ? -1 : 1) * oz;
      }
    }
  q.p.x = Math.max(-q.W1 + r, Math.min(q.W1 - r, x));
  q.p.z = Math.max(-q.D1 + r, Math.min(q.D1 - 0.1, z));
  q.ph += Math.hypot(q.v.x, q.v.z) * dt;
  if (q.p.z > q.D1 - 0.25 && q.p.x > q.W1 - 2.1 && q.v.z > 0.5) leaveB();
}
function drawIn(dt) {
  const q = IN,
    s = Math.hypot(q.v.x, q.v.z),
    nt = mix;
  U.uN.value = q.cool ? 0.75 : 0.35 + 0.6 * nt;
  U.uE.value.set(q.cool ? '#aebccb' : '#e9dcc8').multiplyScalar(q.cool ? 0.34 : 0.5 - 0.18 * nt);
  envI.v = U.uE.value.g;
  sunI.color.set(nt > 0.5 ? '#b9c8e6' : '#ffe9cc');
  sunI.intensity = q.cool ? 1.1 : 2.3 - 1.5 * nt;
  sunI.position.set(5.5, 11, 7.5);
  U.uSc.value.copy(sunI.color).multiplyScalar(sunI.intensity);
  U.uSd.value.copy(sunI.position).normalize();
  mOut.uniforms.ex.value = q.cool ? 1.05 : 0.95 + 0.15 * nt;
  zoomS *= (zoomU / zoomS) ** soft(7, dt);
  look.lerp(A.set(q.p.x * 0.42, 0.7, q.p.z * 0.42), 1 - Math.exp(-dt * 5));
  const D = (W / H < 0.8 ? 29 : W / H < 1.2 ? 24 : 19) * Math.max(0.7, Math.min(1.25, zoomS));
  cam.clearViewOffset();
  CD.copy(CD0);
  cam.position.copy(look).addScaledVector(CD0, D);
  cam.lookAt(look);
  cam.updateMatrixWorld();
  if (lmKey !== 'in') {
    lmKey = 'in';
    U.uLo.value.set(-20, -20, 1 / 40);
    const c = LMX;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.fillStyle = '#000';
    c.fillRect(0, 0, 256, 256);
    c.globalCompositeOperation = 'lighter';
    for (const [x, z, r, k] of q.cool
      ? [
          [-1.5, -1.5, 6, '#8fc4d8'],
          [2.4, 0, 5, '#d8e6ea'],
        ]
      : [
          [-1.6, -1.4, 6, '#ffb870'],
          [2.4, -0.6, 5.5, '#ffc48a'],
        ]) {
      const X = (x + 20) * 6.4,
        Z = (z + 20) * 6.4,
        R1 = r * 6.4,
        g = c.createRadialGradient(X, Z, 0, X, Z, R1);
      g.addColorStop(0, k);
      g.addColorStop(0.45, k + '99');
      g.addColorStop(1, k + '00');
      c.globalAlpha = 0.62;
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    }
    lmT.needsUpdate = true;
  }
  hero.visible = true;
  hero.position.set(q.p.x, 0, q.p.z);
  hero.rotation.set(0, q.dir, 0);
  hand(hero, '');
  carry(hero, '');
  rig(hero, { v: s }, dt);
  for (const p of q.ppl) {
    const d = Math.hypot(q.p.x - p.x, q.p.z - p.z),
      want = d < 2.2 ? Math.atan2(q.p.x - p.x, q.p.z - p.z) : p.r,
      u = ((want - p.a.rotation.y + 9.4248 * 3) % 6.2832) - 3.1416;
    p.a.rotation.y += u * Math.min(1, dt * 4);
    rig(
      p.a,
      { v: 0, look: d < 4 ? Math.max(-1, Math.min(1, wrapA(Math.atan2(q.p.x - p.x, q.p.z - p.z) - p.a.rotation.y))) : undefined },
      dt,
    );
  }
  hud(dt);
}
