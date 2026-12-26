/* ================= Every building, by kind and level ================= */
function make(l) {
  const v = l.lv || 1,
    k = l.k || 0,
    b = new Batch(),
    g = new T.Group(),
    K = kit(b, k + v * 3),
    L = (g.userData.L = []);
  g.userData.p = l;
  const S = (s, w, h, _k, x, y, z, bg, f) => {
      w *= 1.28;
      h *= 1.28;
      const m = sign(s, w, h, _k, 0, bg);
      b.of('metal');
      if (f === 'x') {
        m.rotation.y = Math.PI / 2;
        b.box(x - 0.05, y - h / 2 - 0.05, z, 0.09, h + 0.1, w + 0.1, DRK);
      } else b.box(x, y - h / 2 - 0.05, z - 0.05, w + 0.1, h + 0.1, 0.09, DRK);
      m.position.set(x + (f === 'x' ? 0.004 : 0), y, z + (f === 'x' ? 0 : 0.004));
      g.add(m);
      return m;
    },
    glow = (x, y, z, r = 7, c = '#ffb469', p = 1) => L.push([x, y, z, r, c, p]);
  const R = {
    house() {
      const lawn = true;
      K.pad('concrete', '#a7a297', lawn && '#c9cdb0');
      const w = WALLS[k % 6],
        rf = ROOFS[k % 4];
      if (v === 1) {
        K.path(0.95, 2.75, 1, 1.2);
        b.of('concrete').box(-0.1, 0.05, -0.4, 4.9, 0.3, 4.3, '#8d877c');
        b.of('plaster').box(-0.1, 0.3, -0.4, 4.7, 2.5, 4.1, w);
        b.of('tiles').gable(-0.1, 2.8, -0.4, 4.1, 1.65, 4.7, rf, 0.4, 1, ['plaster', w]);
        b.of('smooth').box(-0.1, 2.68, 1.75, 5.4, 0.12, 0.12, '#d9d5ca');
        b.of('brick').box(-1.5, 3.2, -0.9, 0.6, 1.7, 0.6, '#8a5142').of('concrete').box(-1.5, 4.9, -0.9, 0.72, 0.1, 0.72, '#a9a59b');
        K.door('z', 1.65, 0.95, ['#3d5a4a', '#5b4030', '#7a3a30'][k % 3], 0.9, 1.95, 1);
        b.of('boards')
          .box(0.95, 2.3, 2.05, 1.5, 0.09, 0.9, '#7b5a3e')
          .box(0.35, 0.1, 2.4, 0.1, 2.2, 0.1, WHT)
          .box(1.55, 0.1, 2.4, 0.1, 2.2, 0.1, WHT);
        const sh = ['#4a5d52', '#4d5a68', '#6b4438'][k % 3];
        K.win('z', 1.65, -0.55, 1, 0.85, 1.1, { sh }).win('z', 1.65, -1.75, 1, 0.6, 1.1);
        K.win('x', 2.25, 0.6, 1, 0.9, 1.1, { sh }).win('x', 2.25, -1.4, 1, 0.9, 1.1, { sh }).win('x', 2.25, -0.4, 3.15, 0.6, 0.7, { sill: 0 });
        b.of('boards');
        for (let i = 0; i < 9; i++) if (Math.abs(-3 + i * 0.75 - 0.95) > 0.7) b.box(-3 + i * 0.75, 0.08, 3.2, 0.09, 0.72, 0.05, '#d8d3c6');
        b.box(-1.55, 0.55, 3.2, 3, 0.07, 0.05, '#d8d3c6').box(2.4, 0.55, 3.2, 1.5, 0.07, 0.05, '#d8d3c6');
        for (let i = 0; i < 9; i++) b.box(3.2, 0.08, -3 + i * 0.75, 0.05, 0.72, 0.09, '#d8d3c6');
        b.box(3.2, 0.55, 0, 0.05, 0.07, 6.3, '#d8d3c6');
        bushes(g, [
          [-1.7, 2.2, 0.75],
          [-0.6, 2.15, 0.65],
          [2.7, 1.6, 0.7],
          [2.75, -0.4, 0.8],
          [2.7, -2.2, 0.7],
        ]);
        flowers(
          g,
          Array.from({ length: 14 }, (_, i) => [1.9 + (i % 5) * 0.24, 2.35 + ((i / 5) | 0) * 0.2, 0.7, 0.3]),
        );
        lawnG(g, 60, 6, 6);
      } else {
        const n = [0, 0, 2, 4, 6][v],
          wd = v === 4 ? 4.6 : 5,
          fh = 1.95,
          h = n * fh + 0.5,
          brick = k % 2,
          m = brick ? 'brick' : 'plaster',
          c = brick ? BRICKS[k % 4] : w;
        K.path(0, 2.9, 6.4, 1);
        b.of('concrete').box(0, 0.05, -0.2, wd + 0.2, 0.55, wd + 0.2, '#8d877c');
        b.of(m).box(0, 0.55, -0.2, wd, h, wd, c);
        b.of('concrete');
        for (let i = 1; i < n + 1; i++) b.box(0, 0.5 + i * fh, -0.2, wd + 0.12, 0.1, wd + 0.12, '#c8c2b4');
        const z = wd / 2 - 0.2;
        K.rows('z', z, 0, wd, 1.05, n, fh, 4, { h: 1.15, w: 0.68, skip: (i, j) => i === 0 && (j === 1 || j === 2) });
        K.rows('x', wd / 2, -0.2, wd, 1.05, n, fh, 3, { h: 1.15, w: 0.75, skip: (i, j) => i > 0 && j === 1 });
        K.door('z', z, 0, '#3a332c', 1.35, 1.9, 1);
        b.of('metal').box(0, 2.18, z + 0.45, 2, 0.09, 0.95, '#3d4346');
        for (let i = 1; i < n; i++) {
          const y = 0.55 + i * fh;
          b.of('concrete').box(wd / 2 + 0.42, y, -0.2, 0.85, 0.12, 1.7, '#b8b2a5');
          K.rail(wd / 2 + 0.82, -1, wd / 2 + 0.82, 0.6, y + 0.1, 0.75);
          b.of('glass');
          K.pane('x', wd / 2 + 0.03, -0.2, y + 0.15, 1.1, 1.4, K.lit());
        }
        K.flat(0, -0.2, wd + 0.1, wd + 0.1, 0.55 + h, { ac: 2 });
        if (v === 4) b.of('metal').cyl(1.2, 0.6 + h, 1, 0.03, 0.05, 2.6, '#8a9093', 0, 8);
        if (v > 2) {
          b.of('boards')
            .cyl(-1.4, 1.2 + h, -1.2, 0.75, 0.75, 1.2, '#8b6a48', 0, 18)
            .of('metal')
            .cyl(-1.4, 2.4 + h, -1.2, 0.05, 0.82, 0.4, '#6b7174', 0, 18);
          for (const [x, q] of [
            [-1.9, -1.7],
            [-0.9, -1.7],
            [-1.9, -0.7],
            [-0.9, -0.7],
          ])
            b.box(x, 0.6 + h, q, 0.08, 0.65, 0.08, '#555b5e');
        }
        bushes(g, [
          [-2, 2.9, 0.6],
          [2, 2.9, 0.6],
          [2.9, 2, 0.6],
        ]);
      }
      glow(0.8, 2.2, 2.9);
    },
    rows() {
      K.pad('paving', '#aaa397');
      const n = 1 + v,
        h = 0.5 + n * 1.9;
      for (let i = 0; i < 3; i++) {
        const x = -2.1 + i * 2.1,
          c = [BRICKS[(k + i) % 4], WALLS[(k + i) % 6]],
          m = (i + k) % 3 === 1 ? 'plaster' : 'brick';
        b.of('concrete').box(x, 0.05, -0.3, 2.08, 0.45, 4.7, '#8d877c');
        b.of(m).box(x, 0.5, -0.3, 2.06, h - 0.5, 4.6, m === 'brick' ? c[0] : c[1]);
        b.of('concrete').box(x, h - 0.02, -0.25, 2.12, 0.16, 4.8, '#c9c3b6');
        K.door('z', 2, x - 0.45, ['#2f4a3e', '#6b2f28', '#2e4258'][i], 0.75, 1.8);
        b.of('concrete').box(x - 0.45, 0.05, 2.45, 0.95, 0.22, 0.8, '#9d988d');
        K.win('z', 2, x + 0.5, 0.95, 0.62, 1.1);
        for (let q = 1; q < n; q++) for (const s of [-0.48, 0.48]) K.win('z', 2, x + s, 0.95 + q * 1.9, 0.6, 1.15);
        b.of('tiles').gable(x, h + 0.12, -0.3, 2.06, 0.95, 4.7, ROOFS[(i + k) % 4], 0.06, 0, [m, m === 'brick' ? c[0] : c[1]]);
        b.of('brick').box(x + 0.7, h + 0.5, -1.2, 0.42, 1, 0.42, '#7d4c3e');
      }
      K.rows('x', 3.13, -0.3, 4.4, 0.95, n, 1.9, 3, { w: 0.65, h: 1.1 });
      K.rail(-3.2, 3.15, 3.2, 3.15, 0.08, 0.7);
      bushes(g, [
        [-1.65, 2.75, 0.5],
        [0.5, 2.75, 0.5],
        [2.6, 2.75, 0.5],
      ]);
      glow(0, 2.4, 3);
    },
    tower() {
      K.pad('paving', '#a29c91');
      const h = 11 + v * 4.5,
        n = Math.floor((h - 2.6) / 1.5),
        c = ['#b9c2c6', '#c7bba6', '#9aa3a8', '#a8b3ae'][k % 4];
      b.of('smooth').box(0, 0.05, 0, 5.2, 2.5, 5.2, '#23282b');
      b.of('glass');
      K.pane('z', 2.62, 0, 0.3, 4.6, 2, 1.1);
      K.pane('x', 2.62, 0, 0.3, 4.6, 2, 1.1);
      b.of('metal').box(0, 2.4, 2.9, 3, 0.12, 1.4, '#6b7276');
      b.of('smooth').box(0, 2.5, 0, 4.9, h - 2.5, 4.9, '#1b2024');
      for (let i = 0; i < n; i++) {
        const y = 2.7 + i * 1.5;
        b.of('concrete').box(0, y - 0.2, 0, 5.12, 0.26, 5.12, c);
        for (let j = 0; j < 6; j++) {
          const u = -2.04 + j * 0.816;
          b.of('glass');
          K.pane('z', 2.47, u, y + 0.06, 0.78, 1.24, K.lit(0.42));
          K.pane('x', 2.47, u, y + 0.06, 0.78, 1.24, K.lit(0.42));
          if (j) {
            b.of('metal');
            K.slab('z', 2.45, u - 0.408, y, 0.06, 1.3, 0.1, '#7d858a');
            K.slab('x', 2.45, u - 0.408, y, 0.06, 1.3, 0.1, '#7d858a');
          }
        }
      }
      for (const [x, z] of [
        [1, 1],
        [-1, 1],
        [1, -1],
      ])
        b.of('concrete').box(x * 2.43, 2.4, z * 2.43, 0.36, h - 2.4, 0.36, c);
      K.flat(0, 0, 5.2, 5.2, h, { ac: 0, c, h: 0.6 });
      b.of('concrete').box(-0.5, h, -0.5, 2.8, 1.7, 2.8, '#8f989c');
      K.flat(-0.5, -0.5, 2.9, 2.9, h + 1.7, { ac: 1, c: '#8f989c' });
      b.of('metal').cyl(1.6, h, 1.6, 0.03, 0.07, 3.6, '#a7adaf', 0, 8);
      b.of('light').ball(1.6, h + 3.65, 1.6, 0.09, '#ff4030', 3, 0);
      glow(0, 2, 3.2, 9, '#ffd09a', 1.2);
      glow(3.2, 2, 0, 8, '#ffd09a', 0.8);
    },
    park() {
      K.pad('concrete', '#a7a297', '#c4cba8');
      K.path(0, 1.55, 6.5, 1);
      K.path(-0.6, -1.4, 1, 4.6);
      b.of('concrete').cyl(1.75, 0.04, -1.2, 1.35, 1.4, 0.24, '#a39d91', 0, 28);
      b.of('glass').cyl(1.75, 0.2, -1.2, 1.18, 1.18, 0.05, '#7fa3a6', 0, 28);
      K.bench(1.5, 2.55).bench(-2.1, 0.55).lampPost(-1.35, 2.4, 2.7);
      grove(
        g,
        [
          [-2.1, -1.7, 0.78],
          [2.3, 0.65, 0.55],
        ],
        0,
      );
      grove(g, [[-2.3, 2.3, 0.52]], 1);
      bushes(g, [
        [0.3, -2.6, 0.75],
        [2.8, -2.7, 0.8],
        [3, 0.0, 0.6],
        [-1.5, -2.8, 0.6],
      ]);
      flowers(
        g,
        Array.from({ length: 22 }, (_, i) => [0.25 + (i % 4) * 0.22, -0.9 + ((i / 4) | 0) * 0.24, 0.65, 0.3]),
      );
      lawnG(g, 130, 6.2, 6.2);
      glow(-1.35, 2.8, 2.4, 8);
    },
    trees() {
      K.pad('concrete', '#a7a297', '#bfc6a4');
      grove(
        g,
        [
          [-1.8, -1.7, 0.85],
          [1.9, 1.7, 0.8],
          [0.1, 0.1, 0.95],
        ],
        0,
      );
      grove(
        g,
        [
          [1.8, -1.9, 0.8],
          [-1.8, 1.9, 0.85],
        ],
        1,
      );
      bushes(g, [
        [-0.2, 2.6, 0.7],
        [2.8, 0, 0.7],
        [-2.8, 0.2, 0.6],
      ]);
      lawnG(g, 110, 6.2, 6.2);
    },
    garden() {
      K.pad('paving', '#b0a798');
      b.of('boards');
      for (const z of [-2.1, 0, 2.1])
        b.box(0, 0.05, z, 5.6, 0.38, 1.3, '#84603f').of('earth').box(0, 0.1, z, 5.4, 0.36, 1.12, '#6e5a48').of('boards');
      for (const z of [-2.1, 0, 2.1])
        bushes(
          g,
          Array.from({ length: 6 }, (_, i) => [-2.3 + i * 0.92, z, 0.42, 0.42]),
        );
      flowers(
        g,
        Array.from({ length: 72 }, (_, i) => [
          -2.6 + (i % 12) * 0.47,
          [-2.1, 0, 2.1][(i / 24) | 0] + (i % 24 < 12 ? -0.28 : 0.28),
          0.75,
          0.72 + hash2(i, k) * 0.12,
        ]),
      );
      K.bench(0, -3.05);
    },
    road() {
      b.of('asphalt').box(0, -0.7, 0, 7.02, 0.78, 7.02, '#ffffff');
      b.of('smooth')
        .box(0, 0.01, 0, 0.12, 0.08, 1.6, '#c9c6ba')
        .box(0, 0.01, -2.6, 0.12, 0.08, 1.2, '#c9c6ba')
        .box(0, 0.01, 2.6, 0.12, 0.08, 1.2, '#c9c6ba');
    },
    lamp() {
      K.pad('paving', '#b0a798');
      for (const [x, z] of [
        [-2.2, -2.2],
        [2.2, -2.2],
        [-2.2, 2.2],
        [2.2, 2.2],
      ])
        K.lampPost(x, z, 3.1);
      b.of('concrete').cyl(0, 0.05, 0, 1.2, 1.25, 0.45, '#a39d91', 0, 24);
      bushes(g, [
        [0, 0, 1, 0.35],
        [0.5, 0.4, 0.6, 0.4],
        [-0.5, 0.3, 0.6, 0.4],
      ]);
      K.bench(0, 2.2).bench(2.2, 0, Math.PI / 2);
      glow(2.2, 3, 2.2, 8.5, '#ffbd78', 1.4);
      glow(-2.2, 3, -2.2, 8, '#ffbd78', 1);
    },
    flag() {
      K.pad('paving', '#b0a798');
      b.of('concrete').cyl(0, 0.05, 0, 1.5, 1.6, 0.22, '#a39d91', 0, 28).cyl(0, 0.25, 0, 1, 1.1, 0.22, '#b5afa2', 0, 28);
      b.of('metal').cyl(0, 0.45, 0, 0.055, 0.09, 7.6, '#c9cdce', 0, 12);
      b.of('gold').ball(0, 8.12, 0, 0.13, '#b8924a');
      const c = NE[(home() ? crewOf(G.in)?.c : crewOf(guest?.in)?.c) ?? 0],
        p = new T.PlaneGeometry(2.7, 1.65, 14, 3),
        a = p.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i) + 1.35;
        a.setZ(i, (Math.sin(x * 2.4) * 0.16 * x) / 2.7);
        a.setX(i, x);
      }
      p.computeVertexNormals();
      b.of('cloth').add(p, 0.06, 7.1, 0, c, 0, 0.5);
      const bk = new T.PlaneGeometry(2.7, 1.65, 14, 3),
        d = bk.attributes.position;
      for (let i = 0; i < d.count; i++) {
        const x = d.getX(i) + 1.35;
        d.setZ(i, (Math.sin(x * 2.4) * 0.16 * x) / 2.7 - 0.01);
        d.setX(i, x);
      }
      const ix = bk.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        const t1 = ix[i];
        ix[i] = ix[i + 1];
        ix[i + 1] = t1;
      }
      bk.computeVertexNormals();
      b.add(bk, 0.06, 7.1, 0, c, 0, 0.5);
    },
    workshop() {
      K.pad('concrete', '#a19c92');
      b.of('brick').box(0, 0.05, -0.4, 5.4, 1, 4.4, '#8a5142');
      b.of('siding').box(0, 1.05, -0.4, 5.3, 1.9, 4.3, '#6f8087');
      b.of('metal').gable(0, 2.95, -0.4, 4.4, 1.15, 5.5, '#5d6568', 0.3, 1, ['siding', '#6f8087']);
      b.of('smooth');
      K.slab('z', 1.78, -0.9, 0.1, 2.7, 2.35, 0.06, '#2a2e31');
      b.of('glass');
      K.pane('z', 1.85, -0.9, 0.12, 2.5, 2.2, 0.8);
      b.of('boards')
        .box(-1.6, 0.1, 2.2, 0.12, 0.75, 0.9, '#8b6a48')
        .box(-0.2, 0.1, 2.2, 0.12, 0.75, 0.9, '#8b6a48')
        .box(-0.9, 0.8, 2.2, 1.8, 0.1, 1, '#a87a4c');
      b.of('metal').rb(-0.6, 1, 2.2, 0.35, 0.25, 0.25, 0.03, '#a33a2c');
      K.win('z', 1.75, 1.7, 1.35, 1.1, 1).win('x', 2.65, 0.6, 1.35, 1.2, 1).win('x', 2.65, -1.4, 1.35, 1.2, 1);
      b.of('metal').cyl(1.7, 3.2, -1.2, 0.16, 0.16, 1.5, '#7b8285', 0, 14).cyl(1.7, 4.7, -1.2, 0.05, 0.24, 0.18, '#6b7276', 0, 14);
      S('WORKSHOP', 2.9, 0.55, '#fff', -0.7, 2.95, 1.92, '#6b2f28');
      K.crate(2.5, 0.08, 2.5, 0.75).crate(2.6, 0.83, 2.45, 0.55, '#b08a5c', 0.3);
      b.of('metal').cyl(1.7, 0.08, 2.65, 0.28, 0.28, 0.85, '#3f5f73', 0, 18);
      glow(-0.9, 2.4, 2.8);
    },
    farm() {
      K.pad('earth', '#8c6f52');
      b.of('earth');
      const rn = 5 + v;
      for (let i = 0; i < rn; i++) {
        const z = -0.35 + (i * 3.4) / rn;
        b.of('earth').rb(0, 0.12, z, 6.2, 0.22, 0.36, 0.1, '#7a5d44');
      }
      const crop = [];
      for (let i = 0; i < rn; i++)
        for (let j = 0; j < 13; j++) crop.push([-2.95 + j * 0.49, -0.35 + (i * 3.4) / rn, 0.42 + v * 0.05 + hash2(i, j) * 0.12, 0.12]);
      bushes(
        g,
        crop.filter((_, i) => ((i / 13) | 0) % 2 === 0),
      );
      inst(
        g,
        BLADE,
        grassM,
        crop
          .filter((_, i) => ((i / 13) | 0) % 2 === 1)
          .flatMap(([x, z]) => [
            [x, z, 1.5 + v * 0.15, 0.15],
            [x + 0.2, z + 0.06, 1.35 + v * 0.15, 0.15],
          ]),
        () => C1.set('#c9a24a').multiplyScalar(0.8 + Math.random() * 0.4),
      );
      const h = 1.8 + v * 0.35;
      b.of('concrete').box(-1.5, 0.05, -2.2, 3.3, 0.25, 2, '#8d877c');
      b.of('boards').box(-1.5, 0.25, -2.2, 3.2, h, 1.9, '#8c3c30');
      b.of('metal').gable(-1.5, h + 0.25, -2.2, 1.9, 1, 3.3, '#7d8386', 0.25, 1, ['boards', '#8c3c30']);
      b.of('boards');
      K.slab('z', -1.25, -1.5, 0.12, 1.3, 1.6, 0.07, WHT);
      K.slab('z', -1.2, -1.5, 0.2, 1.1, 1.42, 0.07, '#7a3026');
      K.win('z', -1.25, -2.6, 0.95, 0.45, 0.6, { sill: 0 });
      b.of('metal').cyl(1.55, 0.05, -2.2, 0.8, 0.8, 2.6 + v * 0.6, '#b9bec0', 0, 26);
      b.add(new T.SphereGeometry(0.82, 22, 8, 0, 7, 0, 1.57), 1.55, 2.65 + v * 0.6, -2.2, '#c9cdce');
      b.of('metal').box(2.38, 0.05, -2.2, 0.05, 2.6 + v * 0.6, 0.35, '#6b7276');
      b.of('boards');
      for (let i = 0; i < 8; i++) b.box(-3.2 + i * 0.91, 0.05, 3.25, 0.1, 0.75, 0.1, '#8b6f50');
      b.box(0, 0.6, 3.25, 6.4, 0.09, 0.05, '#8b6f50').box(0, 0.3, 3.25, 6.4, 0.09, 0.05, '#8b6f50');
      glow(-1.5, 2, -0.6, 6);
    },
    sawmill() {
      K.pad('earth', '#94795c');
      const h = 2.1 + v * 0.5;
      b.of('concrete').box(-0.9, 0.05, -1, 4.5, 0.25, 3.5, '#8d877c');
      b.of('boards');
      for (const [x, z] of [
        [-3, 0.6],
        [-0.9, 0.6],
        [1.2, 0.6],
        [1.2, -2.6],
      ])
        b.box(x, 0.3, z, 0.2, h, 0.2, '#6e5136');
      b.box(-0.9, 0.3, -2.65, 4.3, h, 0.12, '#8f6d49')
        .box(-3.05, 0.3, -1, 0.12, h, 3.4, '#8f6d49')
        .box(-0.9, h + 0.2, 0.6, 4.5, 0.2, 0.16, '#6e5136')
        .box(1.2, h + 0.2, -1, 0.16, 0.2, 3.4, '#6e5136');
      b.of('metal').gable(-0.9, h + 0.35, -1, 3.6, 1.1, 4.5, '#5b6a5c', 0.4, 1, ['boards', '#8f6d49']);
      b.of('metal').box(-1.2, 0.3, -0.5, 3.2, 0.5, 0.8, '#5d6467');
      b.add(new T.CylinderGeometry(0.62, 0.62, 0.05, 28), -0.7, 1, -0.5, '#c9cdce', 0, 0, Math.PI / 2);
      b.of('bark').limb([-2.6, 0.98, -0.5], [-1.2, 0.98, -0.5], 0.2, 0.2, '#b39a7c', 12);
      for (let i = 0; i < 4 + v * 2; i++) {
        const y = i < 4 ? 0 : i < 7 ? 1 : 2,
          q = i < 4 ? i : i < 7 ? i - 3.5 : i - 6;
        b.of('bark').limb([0.9, 0.36 + y * 0.5, 1.5 + q * 0.58], [3.1, 0.36 + y * 0.5, 1.5 + q * 0.58], 0.28, 0.27, '#a58b6d', 12);
        b.of('smooth').add(
          new T.CylinderGeometry(0.24, 0.24, 0.02, 16),
          3.38 - 0.02,
          0.36 + y * 0.5,
          1.5 + q * 0.58,
          '#c7a372',
          0,
          0,
          0,
          Math.PI / 2,
        );
      }
      b.of('boards');
      for (let i = 0; i < 5; i++) b.box(-1.9, 0.1 + i * 0.17, 2.2, 2, 0.13, 1.1, i % 2 ? '#c09a68' : '#ad8656');
      S('SAWMILL', 2.2, 0.5, '#fff', -1, h + 0.02, 0.78, '#4c5a4c');
      glow(-0.9, 2, 1.4);
    },
    cutter() {
      K.pad('earth', '#9c9284');
      const h = 2 + v * 0.4;
      b.of('concrete').box(-1.3, 0.05, -1.4, 3.4, h + 0.1, 2.8, '#9a958a');
      b.of('metal').gable(-1.3, h + 0.15, -1.4, 2.8, 0.8, 3.4, '#6b7276', 0.25, 1, ['concrete', '#9a958a']);
      b.of('smooth');
      K.slab('z', 0, -1.3, 0.1, 1.7, 1.7, 0.05, '#2a2e31');
      K.win('x', 0.4, -1.4, 1, 0.9, 0.8);
      const H1 = 4.6 + v * 0.7;
      K.lattice(2.4, 0.05, -2.2, 0.7, H1, '#c79a2f', 1);
      b.of('metal')
        .box(0.9, H1, -2.2, 4.4, 0.3, 0.34, '#c79a2f')
        .box(-0.4, H1 - 0.12, -2.2, 0.4, 0.2, 0.5, '#3a4044')
        .limb([-0.4, H1 - 0.1, -2.2], [-0.4, 3.2, -2.2], 0.018, 0.018, '#2b2f31', 5);
      b.of('rock').box(-0.4, 2.7, -2.2, 0.8, 0.5, 0.6, '#d6d0c4');
      for (let i = 0; i < 5 + v * 2; i++) {
        const n = i % 4,
          y = (i / 4) | 0;
        b.of('rock').rb(
          -2.3 + n * 1.35 + y * 0.3,
          0.42 + y * 0.72,
          1.75 + (i % 2) * 0.12,
          1.15,
          0.68,
          0.95,
          0.05,
          ['#e4ded2', '#d3ccbf', '#efe9de'][i % 3],
          0,
          ((i % 3) - 1) * 0.06,
        );
      }
      b.of('metal').rb(1.7, 0.75, -0.1, 1.6, 0.7, 1, 0.06, '#c79a2f').cyl(1.7, 0.05, -0.1, 0.4, 0.4, 0.35, '#3a4044', 0, 16);
      b.add(new T.CylinderGeometry(0.5, 0.5, 0.05, 26), 1.7, 1.2, 0.55, '#c9cdce', 0, 0, Math.PI / 2);
      b.of('rock').add(boulder(4, 0.8, 0.5, 0.7), 2.2, 0.1, 2.7, '#ddd7cb');
      glow(-1.3, 2, 0.8);
    },
    drill() {
      K.pad('concrete', '#96928a');
      const h = 6 + v * 1.3;
      K.lattice(0, 0.1, 0, 3.2, h, '#6b7478', 0.3);
      b.of('metal')
        .cyl(0, 0.1, 0, 0.16, 0.16, h - 0.2, '#b9bec0', 0, 14)
        .cyl(0, h * 0.42, 0, 0.42, 0.42, 0.9, '#7a5fae', 0, 18)
        .box(0, h * 0.42 - 0.2, 0, 1.9, 0.14, 1.9, '#4d5558')
        .cyl(0, 0.05, 0, 0.8, 0.95, 0.4, '#565e62', 0, 24)
        .box(0, h, 0, 1.4, 0.16, 1.4, '#4d5558');
      K.rail(-0.7, 0.7, 0.7, 0.7, h + 0.15, 0.6).rail(0.7, -0.7, 0.7, 0.7, h + 0.15, 0.6);
      b.of('metal').cyl(-2.3, 0.05, -2.2, 0.65, 0.65, 1.9, '#9aa1a4', 0, 22);
      b.add(new T.SphereGeometry(0.66, 20, 7, 0, 7, 0, 1.57), -2.3, 1.95, -2.2, '#a9b0b2');
      b.of('metal').limb([-1.7, 0.6, -2], [-0.7, 0.4, -0.5], 0.07, 0.07, '#8a9194', 8);
      b.of('boards').box(2.1, 0.05, 2, 1.7, 0.5, 1.4, '#7a5a3e');
      b.of('smooth');
      for (let i = 0; i < 7; i++)
        crystal(
          b,
          1.6 + (i % 4) * 0.33,
          1.65 + ((i / 4) | 0) * 0.6,
          0.75 + hash2(i, 2) * 0.4,
          0.13,
          0.3 - (i % 3) * 0.25,
          0.3 - (i % 4) * 0.18,
          '#7a4fc0',
          0.35,
        );
      b.of('siding').box(-2.1, 0.05, 2.1, 1.9, 1.9, 1.5, '#7b7f8c');
      K.win('z', 2.85, -2.1, 0.9, 0.8, 0.7);
      b.of('metal').box(-2.1, 1.95, 2.1, 2.05, 0.12, 1.65, '#5b6366');
      S('CRYSTAL', 1.7, 0.42, '#fff', -2.1, 1.85, 2.95, '#4a3a6b');
      glow(0, 3, 2.2, 8, '#c9a8ff', 0.9);
    },
    fab() {
      K.pad('concrete', '#a19c92');
      const h = 2.7 + v * 1.1;
      b.of('concrete').box(-0.2, 0.05, -0.3, 6, 0.35, 5.3, '#7f7b73');
      b.of('siding').box(-0.2, 0.4, -0.3, 5.9, h, 5.2, '#c3c9cb');
      b.of('smooth').box(-0.2, 0.4 + h * 0.42, -0.3, 5.96, 0.9, 5.26, '#23282b');
      b.of('glass');
      for (let i = 0; i < 5; i++) {
        K.pane('z', 2.34, -2.35 + i * 1.08, 0.46 + h * 0.42, 1, 0.78, 1);
        K.pane('x', 2.79, -2.3 + i * 1.0, 0.46 + h * 0.42, 0.94, 0.78, 1);
      }
      K.flat(-0.2, -0.3, 6, 5.3, 0.4 + h, { ac: 3, c: '#aab1b4', m: 'metal' });
      for (let i = 0; i < v + 1; i++)
        b.of('metal')
          .cyl(-2.1 + i * 1.2, 0.4 + h, 0.9, 0.22, 0.26, 1.7 + i * 0.2, '#b9bfc1', 0, 20)
          .cyl(-2.1 + i * 1.2, 2.05 + h + i * 0.2, 0.9, 0.28, 0.28, 0.12, '#8a9194', 0, 20);
      b.of('metal').limb([-2.1, h + 1.2, 0.9], [2.2, h + 1.2, 0.9], 0.09, 0.09, '#a9b0b2', 10);
      K.door('z', 2.3, 1.9, '#3d464a', 1, 1.9, 1);
      b.of('metal').cyl(3, 0.05, 2.6, 0.42, 0.42, 1.9, '#d3d6d6', 0, 20).cyl(2.05, 0.05, 2.85, 0.3, 0.3, 1.2, '#d3d6d6', 0, 20);
      S('CHIPS', 2, 0.6, '#fff', -1.6, 1.15, 2.36, '#24505f');
      glow(1.6, 2.3, 3.1);
      glow(3, 2.4, 0, 6);
    },
    solar() {
      K.pad('concrete', '#a7a297', '#c2c6a6');
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) {
          const x = -1.6 + j * 3.2,
            z = -2 + i * 2.05;
          b.of('metal')
            .cyl(x - 0.9, 0.05, z, 0.06, 0.06, 0.75, '#8a9194', 0, 8)
            .cyl(x + 0.9, 0.05, z, 0.06, 0.06, 0.75, '#8a9194', 0, 8);
          b.add(new T.BoxGeometry(2.86, 0.07, 1.62), x, 0.98, z, '#aab1b4', 0, 0, 0.5);
          for (let q = 0; q < 4; q++)
            for (let w = 0; w < 2; w++) {
              const G2 = new T.BoxGeometry(0.66, 0.03, 0.74);
              G2.translate(-1.04 + q * 0.695, 0.05, -0.39 + w * 0.78);
              b.of('glass').add(G2, x, 0.98, z, ['', '#40639c', '#3a5c9c', '#4b4b94'][v], 0, 0, 0.5);
            }
        }
      b.of('metal').rb(2.9, 0.6, 3, 0.6, 1, 0.4, 0.04, '#c9cdce');
      b.of('light').box(2.9, 0.85, 3.21, 0.1, 0.06, 0.02, LED, 2.2);
      lawnG(g, 60, 6.2, 6.2);
    },
    engine() {
      K.pad('concrete', '#8f8b83');
      const h = 2.6 + v * 0.8;
      b.of('brick').box(-0.8, 0.05, 0.5, 4.4, h, 3.8, '#8a5142');
      b.of('concrete').box(-0.8, h * 0.5, 0.5, 4.5, 0.14, 3.9, '#b3ada0');
      K.flat(-0.8, 0.5, 4.5, 3.9, h + 0.05, { ac: 0 });
      for (let i = 0; i < 4; i++) K.win('z', 2.4, -2.4 + i * 1.08, 0.75, 0.7, h * 0.55, { q: 0.9 });
      for (let i = 0; i < 3; i++) K.win('x', 1.4, -0.6 + i * 1.1, 0.75, 0.7, h * 0.55, { q: 0.9 });
      const H1 = h * 2.1 + 1.5;
      for (const [x, z, s] of [
        [2.1, -2, 1],
        [0.1, -2.3, 0.8],
      ]) {
        b.of('concrete').cyl(x, 0.05, z, 0.46 * s, 0.72 * s, H1 * s, '#b5afa4', 0, 26);
        b.of('smooth')
          .cyl(x, H1 * s * 0.86, z, 0.5 * s, 0.515 * s, 0.4, '#a23a2c', 0, 26)
          .cyl(x, H1 * s * 0.7, z, 0.53 * s, 0.545 * s, 0.4, '#a23a2c', 0, 26)
          .cyl(x, H1 * s + 0.03, z, 0.36 * s, 0.36 * s, 0.04, '#1b1d1f', 0, 20);
        b.of('light').ball(x + 0.4 * s, H1 * s, z + 0.4 * s, 0.07, '#ff4030', 3, 0);
      }
      b.of('metal').limb([1.4, 1.6, 1], [2.5, 1.6, 1], 0.2, 0.2, '#9aa1a4', 14).cyl(2.5, 0.05, 1, 0.6, 0.6, 2.2, '#a9b0b2', 0, 24);
      for (let i = 0; i < 3; i++) {
        b.of('metal').rb(2.5, 0.5, 2 + i * 0.6 - 0.1, 0.8, 0.8, 0.42, 0.04, '#6e777a');
      }
      S('POWER', 2, 0.55, '#fff', -0.8, h - 0.1, 2.52, '#5a2a22');
      glow(-0.8, 2, 3.2, 8, '#ff9a50', 1.2);
    },
    store() {
      K.pad('concrete', '#9d988e');
      const h = 2.3 + v * 0.45;
      b.of('concrete').box(0, 0.05, -0.5, 6.1, 0.5, 4.9, '#8d877c');
      b.of('metal').box(0, 0.5, -0.5, 6, h, 4.8, '#5d7a80');
      b.of('metal').gable(0, h + 0.5, -0.5, 4.8, 0.9, 6.1, '#8a9194', 0.25, 1, ['metal', '#5d7a80']);
      for (let i = 0; i < 2; i++) {
        b.of('smooth');
        K.slab('z', 1.9, -1.7 + i * 2.6, 0.5, 1.9, 1.9, 0.05, '#2a2e31');
        b.of('metal');
        K.slab('z', 1.93, -1.7 + i * 2.6, i ? 1.2 : 0.5, 1.75, i ? 1.1 : 1.8, 0.05, '#c9cdce');
      }
      b.of('concrete').box(0, 0.05, 2.2, 6, 0.45, 0.7, '#9a958a');
      K.win('x', 3, 0.2, 1.5, 1, 0.7).win('x', 3, -1.8, 1.5, 1, 0.7);
      for (let i = 0; i < 3 + v; i++)
        K.crate(
          -2.7 + (i % 4) * 0.95 + (i > 3 ? 0.4 : 0),
          0.08 + (i > 3 ? 0.72 : 0),
          3 - (i % 2) * 0.05,
          0.72,
          ['#a5794c', '#b08a5c', '#94704a'][i % 3],
          ((i % 3) - 1) * 0.08,
        );
      b.of('metal').rb(2.4, 0.6, 3, 0.7, 0.8, 1, 0.06, '#c79a2f').box(2.4, 0.1, 3.55, 0.6, 0.06, 0.7, '#565e62');
      S('STORE', 2.2, 0.6, '#fff', 1.2, h + 0.35, 1.98, '#2f4a50');
      glow(0, 2.6, 2.9);
    },
    shop() {
      const c =
          l.id === 'shop' ? ['#c9a58c', '#7a2f28', 'SHOP', 'brick', BRICKS[(k + 1) % 4]] : ['#d3c3a4', '#2f5f58', 'CAFE', 'plaster', '#cbb999'],
        n = v - 1,
        h = 2.9 + n * 1.95;
      K.pad('paving', '#aea699');
      b.of(c[3]).box(0, 0.05, -0.6, 5.4, h, 4.6, c[4]);
      b.of('concrete').box(0, 2.72, -0.6, 5.55, 0.2, 4.75, '#c6c0b2');
      b.of('smooth').box(0, 0.08, 1.66, 5, 2.4, 0.12, c[1]);
      b.of('glass');
      K.pane('z', 1.74, -1.35, 0.5, 2, 1.7, 1.25);
      K.pane('z', 1.74, 1.65, 0.5, 1.3, 1.7, 1.25);
      b.of('smooth');
      K.slab('z', 1.72, -1.35, 0.5, 0.06, 1.7, 0.05, c[1]);
      b.of('boards');
      K.slab('z', 1.72, 0.35, 0.08, 0.95, 2.05, 0.06, c[1]);
      b.of('glass');
      K.pane('z', 1.8, 0.35, 0.6, 0.7, 1.4, 1.2);
      b.of('smooth');
      K.slab('x', 2.68, 0.6, 0.5, 1.7, 1.75, 0.06, c[1]);
      b.of('glass');
      K.pane('x', 2.76, 0.6, 0.55, 1.55, 1.6, 1.2);
      const aw = (x, w) => {
        for (let i = 0; i < 8; i++) {
          const q = new T.BoxGeometry(w / 8, 0.05, 1.25);
          b.of('cloth').add(q, x - w / 2 + ((i + 0.5) * w) / 8, 2.42, 2.25, i % 2 ? '#e6e1d5' : c[1], 0, 0, 0.32);
        }
      };
      aw(0, 5.2);
      if (n) {
        K.rows('z', 1.7, 0, 5.2, 3.35, n, 1.95, 4, { w: 0.72, h: 1.15 });
        K.rows('x', 2.7, -0.6, 4.4, 3.35, n, 1.95, 3, { w: 0.72, h: 1.15 });
      }
      K.flat(0, -0.6, 5.55, 4.75, h + 0.05, { ac: 1 + (n > 0) });
      S(c[2], 2.2, 0.5, '#fff', 0, 2.98, 1.86, c[1]);
      if (l.id === 'cafe') {
        for (const x of [-2, 0, 2]) {
          b.of('metal').cyl(x, 0.08, 2.95, 0.04, 0.04, 0.72, '#33383a', 0, 8).cyl(x, 0.08, 2.95, 0.22, 0.24, 0.04, '#33383a', 0, 14);
          b.of('boards').cyl(x, 0.8, 2.95, 0.42, 0.42, 0.05, '#a87a4c', 0, 20);
          for (const s of [-1, 1]) {
            b.of('metal').cyl(x + s * 0.55, 0.08, 3, 0.16, 0.16, 0.42, '#4a5053', 0, 10);
            b.of('boards').cyl(x + s * 0.55, 0.5, 3, 0.19, 0.19, 0.05, '#8b6a48', 0, 14);
          }
        }
        b.of('metal').cyl(2.1, 0.85, 2.95, 0.03, 0.03, 1.6, '#d9d5ca', 0, 8);
        b.of('cloth').add(new T.ConeGeometry(1, 0.42, 8), 2.1, 2.55, 2.95, '#d9cfb8');
      } else {
        b.of('boards');
        for (let i = 0; i < 3; i++) {
          b.box(-2 + i * 0.85, 0.08, 2.7, 0.75, 0.5, 0.6, '#a87a4c');
          for (let q = 0; q < 6; q++)
            b.of('smooth').ball(
              -2.22 + i * 0.85 + (q % 3) * 0.22,
              0.66,
              2.58 + ((q / 3) | 0) * 0.24,
              0.12,
              ['#b0412e', '#c98a2c', '#5f8a3a'][i],
              0,
              0,
            );
          b.of('boards');
        }
      }
      glow(-1.2, 1.8, 2.6, 7.5, '#ffc07a', 1.3);
    },
    cafe() {
      R.shop();
    },
    school() {
      K.pad('concrete', '#a19c92', '#c0c5a5');
      K.path(0, 2.7, 2.2, 1.4);
      const n = 1 + (v > 2 ? 1 : 0),
        h = 1.2 + n * 1.7 + v * 0.25;
      b.of('concrete').box(0, 0.05, -0.6, 6.2, 0.4, 4, '#8d877c');
      b.of('brick').box(0, 0.4, -0.6, 6.1, h, 3.9, '#a06a50');
      b.of('concrete').box(0, h + 0.35, -0.6, 6.25, 0.14, 4.05, '#cbc5b7');
      b.of('tiles').gable(0, h + 0.45, -0.6, 3.9, 1.3, 6.1, '#56524f', 0.25, 1, ['brick', '#a06a50']);
      b.of('brick').box(0, 0.4, 1.25, 1.8, h + 0.7, 0.7, '#a06a50');
      b.of('tiles').gable(0, h + 1.1, 1.25, 1.8, 0.8, 0.7, '#56524f', 0.12, 0, ['brick', '#a06a50']);
      b.of('concrete');
      b.box(0, 0.05, 1.95, 1.9, 0.24, 0.8, '#a9a59b');
      b.of('boards');
      K.slab('z', 1.6, 0, 0.28, 1.2, 1.95, 0.07, '#6b2f28');
      b.of('glass');
      K.pane('z', 1.7, -0.28, 1.1, 0.4, 0.9, 0.9);
      K.pane('z', 1.7, 0.28, 1.1, 0.4, 0.9, 0.9);
      b.of('smooth').add(new T.CylinderGeometry(0.42, 0.42, 0.06, 28), 0, h + 0.9, 1.63, '#efece2', 0, 0, Math.PI / 2);
      b.of('smooth')
        .box(0, h + 0.88, 1.67, 0.04, 0.3, 0.02, '#222')
        .box(0.1, h + 0.88, 1.67, 0.22, 0.04, 0.02, '#222');
      for (let i = 0; i < n; i++) for (const x of [-2.45, -1.5, 1.5, 2.45]) K.win('z', 1.35, x, 1.05 + i * 1.7, 0.68, 1.2);
      K.rows('x', 3.05, -0.6, 3.6, 1.05, n, 1.7, 3, { w: 0.7, h: 1.2 });
      b.of('metal').cyl(-2.7, 0.05, 2.7, 0.035, 0.05, 4.6, '#c9cdce', 0, 8);
      b.of('cloth').box(-2.2, 3.9, 2.7, 0.95, 0.6, 0.03, '#2f6a3a');
      bushes(g, [
        [-2, 1.95, 0.6],
        [2, 1.95, 0.6],
        [2.8, 1.95, 0.55],
      ]);
      lawnG(g, 60, 6, 1.6, 0, 2.6);
      S('SCHOOL', 1.7, 0.4, '#fff', 0, 2.62, 1.68, '#4a3a30');
      glow(0, 2.4, 2.6);
    },
    clinic() {
      K.pad('paving', '#aaa59b');
      const n = 1 + v,
        h = n * 1.8 + 0.6;
      b.of('concrete').box(0, 0.05, -0.5, 5.7, 0.35, 4.8, '#8d877c');
      b.of('plaster').box(0, 0.4, -0.5, 5.6, h, 4.7, '#dddfdb');
      for (let i = 0; i < n; i++) {
        const y = 1 + i * 1.8;
        b.of('smooth').box(0, y - 0.08, -0.5, 5.68, 1.1, 4.78, '#2a2f32');
        b.of('glass');
        for (let j = 0; j < 6; j++) {
          K.pane('z', 1.92, -2.33 + j * 0.93, y, 0.86, 0.94, K.lit(0.7));
          if (j < 5) K.pane('x', 2.87, -2.4 + j * 0.95, y, 0.88, 0.94, K.lit(0.7));
        }
        b.of('concrete').box(0, y - 0.18, -0.5, 5.8, 0.12, 4.9, '#c9cbc6');
      }
      b.of('smooth').box(0, 0.4, 2, 2.2, 2.2, 0.9, '#dfe1dd');
      b.of('glass');
      K.pane('z', 2.47, 0, 0.45, 1.7, 1.7, 1.3);
      b.of('metal').box(0, 2.5, 2.6, 2.6, 0.1, 1.3, '#8a9194');
      K.flat(0, -0.5, 5.7, 4.8, h + 0.4, { ac: 2, c: '#cdd0cb' });
      b.of('light');
      K.slab('z', 1.93, 2.1, h - 0.95, 0.24, 0.95, 0.08, '#d13a2e', 1);
      K.slab('z', 1.93, 2.1, h - 0.59, 0.95, 0.24, 0.08, '#d13a2e', 1);
      bushes(g, [
        [-2.3, 2.7, 0.6],
        [2.3, 2.7, 0.6],
      ]);
      glow(0, 2.2, 3.2, 7.5, '#dfe9ff', 1);
    },
    arena() {
      K.pad('concrete', '#96928a');
      const h = 2.1 + v * 0.5,
        seg = 28;
      const ring = (r0, r1, y0, y1, m, c) => {
        const s = [
            [r0, 0],
            [r0, y1 - y0],
            [r1, y1 - y0],
            [r1, 0],
          ].map(q => new T.Vector2(q[0], q[1])),
          q = new T.LatheGeometry([...s].reverse(), 36);
        b.of(m).add(q, 0, y0, 0, c);
      };
      ring(2.95, 3.25, 0.05, h, 'concrete', '#b5b0a5');
      for (let i = 0; i < 4 + v; i++) ring(1.75 + i * 0.24, 3, 0.05, 0.5 + (i * (h - 0.6)) / (4 + v), 'concrete', i % 2 ? '#8d5f4a' : '#a39d91');
      b.of('grass').cyl(0, 0.05, 0, 1.76, 1.76, 0.12, '#c9e0a0', 0, 36);
      b.of('smooth').box(0, 0.14, 0, 0.05, 0.05, 3.1, WHT);
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * 6.283,
          c = Math.cos(a),
          s = Math.sin(a);
        b.of('concrete').box(c * 3.28, 0.05, s * 3.28, 0.16, h + 0.25, 0.2, '#9b968b', 0, -a);
        if (i % 2) {
          b.of('glass');
          const g2 = new T.PlaneGeometry(0.5, 1.3).rotateY(Math.PI / 2);
          b.add(g2, c * 3.262, 1.05, s * 3.262, '#fff', K.lit(0.8), -a);
        }
      }
      for (const [x, z] of [
        [-2.75, -2.75],
        [2.75, -2.75],
        [-2.75, 2.75],
        [2.75, 2.75],
      ]) {
        b.of('metal').cyl(x, 0.05, z, 0.06, 0.11, h + 3.4, '#8a9194', 0, 10);
        const a = Math.atan2(-x, -z);
        b.of('metal').add(new T.BoxGeometry(1.2, 0.6, 0.12), x, h + 3.6, z, '#4a5053', 0, a);
        b.of('light');
        for (let q = 0; q < 4; q++) {
          const G2 = new T.BoxGeometry(0.22, 0.22, 0.05).translate(-0.42 + q * 0.28, 0, 0.08);
          b.add(G2, x, h + 3.72, z, '#fff2d8', 3.4, a).add(
            new T.BoxGeometry(0.22, 0.18, 0.05).translate(-0.42 + q * 0.28, -0.24, 0.08),
            x,
            h + 3.72,
            z,
            '#fff2d8',
            3.4,
            a,
          );
        }
      }
      glow(0, 4, 0, 9, '#fff0d8', 2.2);
    },
    gallery() {
      K.pad('paving', '#b3aca0');
      const h = v === 1 ? 3 : 5 + v;
      b.of('concrete').box(0, 0.05, -0.5, 6, h, 4.8, '#cfccc4');
      for (let i = 1; i < h / 1.5; i++) b.of('smooth').box(0, i * 1.5, -0.5, 6.02, 0.03, 4.82, '#a5a29a');
      b.of('smooth').box(-1.9, 0.08, 1.93, 1.7, 2.3, 0.08, '#23282b');
      b.of('glass');
      K.pane('z', 1.99, -1.9, 0.15, 1.5, 2.1, 1.3);
      b.of('glass');
      for (let i = 0; i < 4; i++) K.pane('x', 3.02, -2.3 + i * 1.15, 0.6, 0.95, h - 1.4, 0.7);
      K.flat(0, -0.5, 6.1, 4.9, h + 0.05, { ac: 1, c: '#c3c0b8' });
      if (v > 1) {
        const mh = h - 2.9;
        b.of('smooth').box(0.0, 2.55, 1.93, mh * 0.86 + 0.3, mh + 0.3, 0.1, '#23282b');
        muralM = new T.Mesh(new T.PlaneGeometry(mh * 0.86, mh), std({ roughness: 0.6, color: 0xcfccc4 }));
        muralM.position.set(0, 2.7 + mh / 2, 2.05);
        g.add(muralM);
      }
      S('GALLERY', 2, 0.45, '#fff', 1.3, 1.8, 1.94, '#23282b');
      b.of('smooth')
        .add(new T.TorusGeometry(0.5, 0.13, 12, 30), 2.2, 0.95, 2.7, '#8a2f28', 0, 0.5)
        .box(2.2, 0.05, 2.7, 0.6, 0.3, 0.6, '#8f8b83');
      glow(-1.2, 2.3, 3, 7.5, '#fff0dc', 1.2);
    },
    fountain() {
      K.pad('paving', '#b3aca0');
      b.of('concrete').cyl(0, 0.05, 0, 2.7, 2.8, 0.55, '#b5b0a5', 0, 40).cyl(0, 0.55, 0, 2.82, 2.76, 0.12, '#c6c1b5', 0, 40);
      b.of('glass').cyl(0, 0.66, 0, 2.4, 2.4, 0.03, '#8fb4b8', 0, 40);
      b.of('concrete').cyl(0, 0.5, 0, 0.28, 0.45, 1.3, '#b5b0a5', 0, 20).cyl(0, 1.7, 0, 1.15, 0.35, 0.28, '#c6c1b5', 0, 32);
      b.of('glass').cyl(0, 1.96, 0, 1.02, 1.02, 0.03, '#8fb4b8', 0, 32);
      b.of('concrete').cyl(0, 1.9, 0, 0.13, 0.2, 0.75, '#b5b0a5', 0, 16).cyl(0, 2.6, 0, 0.5, 0.18, 0.16, '#c6c1b5', 0, 24);
      b.of('smooth');
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628;
        for (let q = 0; q < 4; q++) {
          const f = q / 4,
            f2 = (q + 1) / 4,
            at = t1 => [Math.cos(a) * (1.05 + t1 * 0.75), 1.98 + t1 * 0.9 - t1 * t1 * 2.2, Math.sin(a) * (1.05 + t1 * 0.75)];
          b.limb(at(f), at(f2), 0.028, 0.022, '#dcecf0', 5);
        }
      }
      b.cyl(0, 2.7, 0, 0.03, 0.07, 0.7, '#dcecf0', 0, 8);
      for (const [x, z] of [
        [-2.8, -2.8],
        [2.8, 2.8],
      ])
        K.lampPost(x, z, 2.6);
      bushes(g, [
        [-2.8, 2.8, 0.6],
        [2.8, -2.8, 0.6],
      ]);
      glow(2.8, 2.7, 2.8, 8);
      glow(0, 1.4, 0, 5, '#bfe4ff', 0.7);
    },
    statue() {
      K.pad('paving', '#b3aca0');
      b.of('concrete')
        .box(0, 0.05, 0, 3.9, 0.3, 3.3, '#a39d91')
        .box(0, 0.35, 0, 3.4, 1.1, 2.8, '#b9b4a8')
        .box(0, 1.45, 0, 3.6, 0.16, 3, '#c6c1b5');
      const z = '#7a6a45';
      b.of('gold').add(new T.SphereGeometry(1, 22, 12).scale(1.75, 0.42, 0.62), 0.1, 1.9, 0, z);
      b.add(new T.SphereGeometry(1.2, 28, 18).scale(1, 1, 0.72), -0.35, 2.95, 0, z);
      for (let i = 0; i < 4; i++) b.add(new T.TorusGeometry(1.05 - i * 0.26, 0.11, 10, 34), -0.35 + i * 0.05, 2.95, 0.62 + i * 0.1, '#8a784e');
      b.limb([1.35, 2, 0], [1.75, 3, 0], 0.32, 0.26, z, 14)
        .ball(1.8, 3.15, 0, 0.32, z, 0, 1)
        .limb([1.85, 3.35, 0.12], [2, 3.9, 0.25], 0.045, 0.035, z, 8)
        .limb([1.85, 3.35, -0.12], [2, 3.9, -0.25], 0.045, 0.035, z, 8)
        .ball(2, 3.95, 0.25, 0.08, z, 0, 0)
        .ball(2, 3.95, -0.25, 0.08, z, 0, 0);
      b.of('gold').box(0, 0.7, 1.42, 1.6, 0.45, 0.04, '#94804f');
      bushes(g, [
        [-2.6, 2.6, 0.7],
        [2.6, 2.6, 0.7],
        [2.6, -2.6, 0.7],
      ]);
      glow(1.6, 1.2, 2.6, 6, '#ffd9a0', 1);
    },
    clock() {
      K.pad('paving', '#aea699');
      const H1 = [0, 6.5, 10, 12.5][v],
        w = v === 1 ? 2.5 : 3;
      b.of('rock').box(0, 0.05, 0, w + 1, 0.8, w + 1, '#d6d0c4');
      b.of('brick').box(0, 0.85, 0, w, H1, w, '#a07a5e');
      for (const [x, z] of [
        [1, 1],
        [-1, 1],
        [1, -1],
      ])
        for (let y = 0.85; y < H1 + 0.6; y += 0.62) b.of('concrete').box(x * (w / 2 - 0.08), y, z * (w / 2 - 0.08), 0.44, 0.3, 0.44, '#cbc5b7');
      b.of('concrete')
        .box(0, H1 * 0.62, 0, w + 0.25, 0.16, w + 0.25, '#cbc5b7')
        .box(0, H1 + 0.75, 0, w + 0.4, 0.22, w + 0.4, '#cbc5b7');
      b.of('tiles').add(flat4((w + 0.5) * 0.707, v === 1 ? 2.2 : 3.2), 0, H1 + 0.95 + (v === 1 ? 1.1 : 1.6), 0, '#4c5558', 0, Math.PI / 4);
      b.of('gold')
        .cyl(0, H1 + (v === 1 ? 3.1 : 4), 0, 0.02, 0.05, 0.9, '#b8924a', 0, 8)
        .ball(0, H1 + (v === 1 ? 3.3 : 4.3), 0, 0.13, '#b8924a', 0, 0);
      K.door('z', w / 2, 0, '#4a3626', 1, 1.9);
      for (let y = 3.1; y < H1 * 0.62 - 1; y += 1.8) {
        K.win('z', w / 2, 0, y, 0.5, 1.1);
        K.win('x', w / 2, 0, y, 0.5, 1.1);
      }
      const r = w * 0.36,
        y = H1 * 0.62 + 0.4 + r * 1.12;
      for (const f of [0, 1]) {
        const q = new T.Group(),
          d = new T.Mesh(new T.CircleGeometry(r, 44), clockM);
        q.add(d);
        const rim = new T.Mesh(new T.TorusGeometry(r, 0.09, 10, 44), brassM);
        q.add(rim);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6,
            m = new T.Mesh(new T.PlaneGeometry(i % 3 ? 0.035 : 0.07, r * (i % 3 ? 0.1 : 0.17)), inkM);
          m.position.set(Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, 0.012);
          m.rotation.z = -a;
          q.add(m);
        }
        const hs = [];
        for (const [L1, w1] of [
          [r * 0.78, 0.07],
          [r * 0.5, 0.11],
        ]) {
          const hm = new T.Mesh(new T.PlaneGeometry(w1, L1).translate(0, L1 * 0.42, 0), inkM);
          hm.position.z = 0.03 + w1 * 0.1;
          q.add(hm);
          hs.push(hm);
        }
        q.position.set(f ? w / 2 + 0.03 : 0, y, f ? 0 : w / 2 + 0.03);
        q.rotation.y = f ? Math.PI / 2 : 0;
        g.add(q);
        hands.push([hs, 0]);
      }
      if (v > 1) for (let i = 0; i < v + 1; i++) K.rack('x', w / 2 + 0.02, -w * 0.28 + i * 0.62, 1.1, 0.5, 1.5);
      K.lampPost(2.7, 2.7, 2.6);
      bushes(g, [
        [-2.6, 2.6, 0.7],
        [2.7, -2.6, 0.7],
      ]);
      glow(2.7, 2.7, 2.7, 8);
      glow(0, y, 3.4, 6, '#ffe2b0', 0.8);
    },
    val() {
      K.pad('concrete', '#8f8b83');
      const n = v,
        h = 2.6 + v * 1.55;
      b.of('concrete').box(-0.2, 0.05, -0.4, 5.7, 0.4, 5.1, '#7f7b73');
      b.of('metal').box(-0.2, 0.45, -0.4, 5.5, h, 4.9, '#3b4247');
      for (let f = 0; f < n; f++) {
        const y = 0.75 + f * 1.95;
        for (let i = 0; i < 4; i++) K.rack('z', 2.06, -2.2 + i * 1.12, y, 1, 1.6);
        for (let i = 0; i < 4; i++) K.rack('x', 2.56, -2.25 + i * 1.05, y, 0.95, 1.6);
        b.of('glass');
      }
      b.of('metal');
      for (let i = 0; i < 5; i++) K.slab('z', 2.05, -2.76 + i * 1.12, 0.45, 0.09, h, 0.14, '#5d6568');
      for (let i = 0; i < 5; i++) K.slab('x', 2.55, -2.78 + i * 1.05, 0.45, 0.09, h, 0.14, '#5d6568');
      K.flat(-0.2, -0.4, 5.7, 5.1, h + 0.45, { ac: 0, m: 'metal', c: '#565e62' });
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          const x = -1.5 + i * 2.3,
            z = -1.6 + j * 2;
          b.of('metal').rb(x, h + 1.05, z, 1.7, 1, 1.5, 0.06, '#aeb4b6');
          b.of('smooth').cyl(x, h + 1.54, z, 0.55, 0.55, 0.06, '#1d2022', 0, 24);
          b.of('metal');
          for (let q = 0; q < 4; q++) b.box(x, h + 1.6, z, 1, 0.02, 0.09, '#7d858a', 0, q * 0.785);
        }
      K.led('z', 2.08, -0.2, h + 0.3, 5.5, 0.06).led('x', 2.58, -0.4, h + 0.3, 4.9, 0.06);
      b.of('metal').limb([-2.7, 0.3, 2.5], [-2.7, h + 0.6, 2.5], 0.07, 0.07, '#7d858a', 8);
      b.of('metal').rb(2.7, 0.6, 2.8, 0.9, 1.1, 0.8, 0.05, '#59704f');
      S('VALIDATOR', 2.7, 0.5, '#fff', -0.2, 0.95, 2.3, '#15191b');
      glow(0, 1.6, 3.2, 7, '#a8ffb0', 0.7);
    },
    stake() {
      K.pad('paving', '#b3aca0');
      const h = 2.6 + v * 0.45;
      b.of('concrete');
      for (let i = 0; i < 3; i++) b.box(0, 0.05 + i * 0.2, 0.1 - i * 0.05, 6.2 - i * 0.35, 0.2, 5.8 - i * 0.35, '#bdb8ac');
      b.of('concrete').box(0, 0.65, -0.7, 5, h, 3.5, '#cbc6ba');
      b.of('smooth');
      K.slab('z', 1.05, 0, 0.65, 1.4, 2, 0.04, '#2a2622');
      b.of('gold');
      K.slab('z', 1.06, 0, 0.68, 1.2, 1.9, 0.05, '#6b5836');
      for (let i = 0; i < 6; i++) {
        const x = -2.3 + i * 0.92;
        b.of('concrete')
          .cyl(x, 0.65, 1.75, 0.2, 0.24, h - 0.2, '#d3cec3', 0, 22)
          .box(x, 0.65, 1.75, 0.56, 0.14, 0.56, '#c3beb2')
          .box(x, h + 0.42, 1.75, 0.56, 0.2, 0.56, '#c3beb2');
      }
      b.of('concrete')
        .box(0, h + 0.62, 0.2, 5.5, 0.55, 4.6, '#c6c1b5')
        .box(0, h + 1.15, 0.2, 5.8, 0.14, 4.9, '#d3cec3');
      b.of('metal').gable(0, h + 1.28, 0.2, 5.7, 1.15, 4.7, '#6f7b74', 0.1, 0, ['concrete', '#cbc6ba']);
      b.of('gold').add(new T.CylinderGeometry(0.42, 0.42, 0.08, 28), 0, h + 1.8, 2.6, '#b8924a', 0, 0, Math.PI / 2);
      for (let i = 0; i < 3; i++) K.win('x', 2.5, -1.9 + i * 1.1, 1.3, 0.6, 1.4);
      S('STAKE', 2.2, 0.36, '#fff', 0, h + 0.9, 2.52, '#4a4334');
      for (const x of [-2.9, 2.9]) K.lampPost(x, 3, 2.2);
      glow(2.9, 2.3, 3, 7);
      glow(0, 2, 2.6, 6);
    },
    wallet() {
      K.pad('paving', '#aea699');
      const h = 2.9 + (v - 1) * 2,
        w = 5.4;
      b.of('rock').box(0, 0.05, -0.4, w + 0.2, 1, 4.9, '#c9c3b7');
      b.of('concrete').box(0, 1, -0.4, w, h - 0.9, 4.7, '#bab4a7');
      b.of('smooth').box(0, 0.15, 1.98, 2.5, 2.4, 0.1, '#23282b');
      b.of('metal')
        .add(new T.CylinderGeometry(1.02, 1.02, 0.2, 40), 0, 1.38, 2.08, '#8f979b', 0, 0, Math.PI / 2)
        .add(new T.TorusGeometry(1.02, 0.1, 12, 44), 0, 1.38, 2.18, '#b9bfc1')
        .add(new T.TorusGeometry(0.42, 0.05, 10, 30), 0, 1.38, 2.27, '#b9bfc1');
      for (let i = 0; i < 3; i++) {
        const g2 = new T.BoxGeometry(0.95, 0.06, 0.06);
        g2.rotateZ(i * 1.047);
        b.of('metal').add(g2, 0, 1.38, 2.27, '#b9bfc1');
      }
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628;
        b.of('smooth').ball(Math.cos(a) * 0.8, 1.38 + Math.sin(a) * 0.8, 2.19, 0.055, '#5d6568', 0, 0);
      }
      K.rows('z', 1.95, 0, 5.2, 3.35, v - 1, 2, 5, { w: 0.62, h: 1.2 });
      K.rows('x', 2.7, -0.4, 4.4, 1.45, 1, 2, 3, { w: 0.7, h: 1 });
      K.rows('x', 2.7, -0.4, 4.4, 3.35, v - 1, 2, 4, { w: 0.62, h: 1.2 });
      b.of('concrete').box(0, h - 0.02, -0.4, w + 0.35, 0.22, 5.05, '#cbc5b7');
      K.flat(0, -0.4, w + 0.1, 4.8, h + 0.2, { ac: 1 });
      S('WALLET', 2.3, 0.42, '#fff', 0, 2.85, 2.08, '#2c4a42');
      K.led('z', 2.02, 0, 2.56, 2.5, 0.05);
      bushes(g, [
        [-2.3, 2.7, 0.55],
        [2.3, 2.7, 0.55],
      ]);
      glow(0, 2.4, 3.1, 7, '#ffd09a', 1.1);
    },
    rpc() {
      K.pad('concrete', '#96928a');
      const h = 5.4 + v * 2;
      K.lattice(-0.9, 0.1, -0.9, 2, h, '#c3c7c8', 0.3);
      for (let i = 0; i < 3 + v; i++) {
        const y = h - 0.4 - i * 0.85,
          s = 0.42 + (1 - y / h) * 0.5;
        for (const a of [0.6, 2.7, 4.8]) {
          const x = -0.9 + Math.sin(a) * s,
            z = -0.9 + Math.cos(a) * s;
          b.of('smooth').add(new T.BoxGeometry(0.2, 0.72, 0.09), x, y, z, '#e4e6e5', 0, a);
        }
      }
      K.dish(-0.1, h * 0.55, -0.1, 0.75, 0.78, 1.2).dish(-1.6, h * 0.4, -0.05, 0.6, -0.1, 1.25);
      b.of('light').ball(-0.9, h + 0.55, -0.9, 0.09, '#ff4030', 3, 0);
      b.of('metal').cyl(-0.9, h, -0.9, 0.03, 0.05, 0.6, '#c3c7c8', 0, 8);
      b.of('siding').box(1.5, 0.05, 1.5, 2.7, 2, 2.5, '#b4bab8');
      b.of('metal').box(1.5, 2.05, 1.5, 2.9, 0.14, 2.7, '#6b7276');
      K.rack('z', 2.76, 1, 0.35, 0.9, 1.5).rack('z', 2.76, 2.05, 0.35, 0.9, 1.5);
      K.win('x', 2.85, 1.5, 1, 1, 0.6);
      b.of('metal').rb(-2.2, 0.55, 2.2, 1, 1, 0.7, 0.05, '#8a9194');
      K.rail(-3.2, 3.2, -0.2, 3.2, 0.08, 1, '#8a9194').rail(3.2, -3.2, 3.2, 0, 0.08, 1, '#8a9194');
      b.of('metal').limb([-0.3, 0.25, -0.3], [0.6, 0.25, 0.8], 0.05, 0.05, '#33383a', 6);
      S('RPC', 1, 0.32, '#fff', 1.5, 1.98, 2.86, '#23343a');
      glow(1.5, 1.6, 3.4, 6, '#c8ffd0', 0.7);
    },
    relay() {
      K.pad('concrete', '#96928a');
      const h = 3.6 + v * 1.2;
      b.of('concrete')
        .cyl(-0.6, 0.05, -0.6, 0.62, 0.95, h, '#b9b5ab', 0, 28)
        .cyl(-0.6, h, -0.6, 1.5, 0.7, 0.5, '#a8a49a', 0, 30)
        .cyl(-0.6, h + 0.5, -0.6, 1.5, 1.5, 0.14, '#b9b5ab', 0, 30);
      const n = 2 + v;
      for (let i = 0; i < n; i++) {
        const a = 0.78 + (i - (n - 1) / 2) * 0.95;
        K.dish(-0.6 + Math.sin(a) * 1.35, h + 0.95 - (i % 2) * 1.5, -0.6 + Math.cos(a) * 1.35, 0.8, a, 1.15);
      }
      b.of('metal')
        .cyl(-0.6, h + 0.6, -0.6, 0.05, 0.09, 2.3, '#c3c7c8', 0, 10)
        .limb([-1.1, h + 1.6, -0.6], [-0.1, h + 1.6, -0.6], 0.025, 0.025, '#c3c7c8', 6)
        .limb([-0.6, h + 2.1, -1], [-0.6, h + 2.1, -0.2], 0.025, 0.025, '#c3c7c8', 6);
      b.of('light').ball(-0.6, h + 2.95, -0.6, 0.09, '#ff4030', 3, 0);
      b.of('brick').box(1.7, 0.05, 1.8, 2.6, 1.9, 2.2, '#8a6a5a');
      K.flat(1.7, 1.8, 2.7, 2.3, 1.95, { ac: 0 });
      K.door('z', 2.9, 2.4, '#3d464a', 0.75, 1.6);
      K.rack('z', 2.92, 1.2, 0.4, 0.9, 1.35);
      K.win('x', 3, 1.7, 0.95, 0.9, 0.6);
      b.of('metal').limb([0.2, 0.3, 0.2], [0.9, 0.3, 0.9], 0.06, 0.06, '#33383a', 6);
      S('RELAY', 1.1, 0.34, '#fff', 1.35, 2.12, 2.98, '#23343a');
      glow(1.6, 1.7, 3.4, 6, '#ffd9a0', 0.8);
    },
    arch() {
      K.pad('paving', '#b0a99c');
      const h = 2.8 + v * 1.3;
      b.of('rock').box(0, 0.05, -0.4, 6, 1, 5, '#c9c3b7');
      b.of('concrete').box(0, 1.05, -0.4, 5.7, h, 4.7, '#a8a296');
      for (let i = 0; i < 5; i++) {
        const x = -2.28 + i * 1.14;
        b.of('smooth');
        K.slab('z', 1.9, x, 1.35, 0.62, h - 0.7, 0.03, '#1b1f22');
        b.of('light');
        for (let y = 1.55; y < h + 0.3; y += 0.3) {
          K.slab('z', 1.94, x - 0.14, y, 0.1, 0.045, 0.01, hash2(i, y * 9) > 0.2 ? LED : '#ffb43c', 1.8);
          K.slab('z', 1.94, x + 0.1, y, 0.22, 0.03, 0.01, '#dfe6e8', 0.7);
        }
        b.of('concrete');
        if (i < 4) K.slab('z', 1.95, x + 0.57, 1.05, 0.3, h, 0.22, '#bdb7aa');
      }
      for (let i = 0; i < 4; i++) {
        b.of('concrete');
        K.slab('x', 2.85, -2.45 + i * 1.37, 1.05, 0.35, h, 0.22, '#bdb7aa');
        if (i < 3) {
          b.of('glass');
          K.pane('x', 2.87, -1.76 + i * 1.37, 1.4, 0.55, h - 0.8, 0.5);
        }
      }
      b.of('concrete').box(0, h + 1.05, -0.4, 6, 0.35, 5, '#c3bdb0');
      K.flat(0, -0.4, 5.8, 4.8, h + 1.4, { ac: 2 });
      K.door('z', 2.12, 0, '#4a3626', 1.1, 1.95);
      S('LEDGER', 2.2, 0.42, '#fff', 0, 2.45, 2.24, '#2a3136');
      glow(0, 2.4, 3.1, 7);
    },
    port() {
      K.pad('concrete', '#8f8b83');
      const h = 4.4 + v * 0.7;
      b.of('asphalt').box(0, 0.06, 0.2, 6.4, 0.06, 3.6, '#dcdcdc');
      b.of('metal');
      for (const x of [-2.7, 2.7])
        for (const z of [-2.2, 2.4]) b.box(x, 0.05, z, 0.3, h, 0.3, '#b5502e').box(x, 0.05, z, 0.6, 0.3, 0.7, '#3a4044');
      for (const x of [-2.7, 2.7]) b.box(x, h, 0.1, 0.36, 0.36, 5.2, '#b5502e').limb([x, h * 0.35, -2.2], [x, h, 2.4], 0.05, 0.05, '#b5502e', 6);
      b.box(0, h + 0.3, -0.5, 6.1, 0.4, 0.34, '#b5502e')
        .box(0, h + 0.3, 0.6, 6.1, 0.4, 0.34, '#b5502e')
        .rb(0.4, h + 0.6, 0.05, 1.3, 0.6, 1.4, 0.05, '#4a5053');
      for (const [x, z] of [
        [-0.2, -0.3],
        [1, -0.3],
        [-0.2, 0.5],
        [1, 0.5],
      ])
        b.limb([x, h + 0.3, z], [x, 3, z], 0.016, 0.016, '#1d2022', 4);
      const cont = (x, y, z, c) => {
        b.of('metal')
          .box(x, y, z, 2.6, 1.1, 1.1, c)
          .box(x, y, z, 2.66, 0.1, 1.16, '#4a5053')
          .box(x, y + 1.02, z, 2.66, 0.1, 1.16, '#4a5053');
        for (const s of [-1, 1]) b.box(x + s * 1.28, y, z, 0.1, 1.12, 1.16, '#4a5053');
      };
      cont(0.4, 1.95, 0.1, '#3f7a4a');
      cont(-1.4, 0.1, -1.6, '#2f5a7a');
      cont(1.4, 0.1, -1.6, '#8a4a34');
      if (v > 1) cont(-1.2, 1.22, -1.6, '#8d8a50');
      if (v > 2) cont(1.5, 1.22, -1.6, '#5b6266');
      b.of('siding').box(-2.2, 0.05, 2.9, 1.7, 1.9, 0.9, '#b4bab8');
      b.of('metal').box(-2.2, 1.95, 2.9, 1.85, 0.12, 1.05, '#6b7276');
      K.win('z', 3.35, -2.2, 0.9, 0.9, 0.7);
      S('BRIDGE', 2.6, 0.5, '#fff', 0, h + 0.5, 0.82, '#23343a');
      K.led('z', 0.78, 0, h + 0.24, 6);
      glow(0, 2.6, 1.8, 8, '#ffe6c0', 1.2);
    },
    bridge() {
      b.of('boards');
      for (let i = 0; i < 32; i++)
        b.box(
          -7.75 + i * 0.5,
          -0.12 + Math.sin(((i + 0.5) / 32) * Math.PI) * 0.14,
          0,
          0.46,
          0.14,
          4.7,
          ['#9c7a54', '#8d6d4a', '#a7855d'][(i * 7) % 3],
        );
      for (const s of [-1, 1]) {
        b.of('metal')
          .box(0, -0.42, s * 2, 16.2, 0.34, 0.2, '#4d5558')
          .box(0, 1.02, s * 2.35, 16, 0.09, 0.12, '#4d5558')
          .box(0, 0.55, s * 2.35, 16, 0.05, 0.06, '#4d5558');
        for (let i = 0; i < 17; i++) b.box(-8 + i, -0.1, s * 2.35, 0.09, 1.15, 0.09, '#4d5558');
      }
      for (const x of [-4, 4]) {
        b.of('rock').box(x, -6, 0, 1.3, 5.6, 4, '#cfc8ba').box(x, -0.5, 0, 1.5, 0.2, 4.3, '#c2bbad');
      }
      for (const [x, z] of [
        [-7.6, 2.7],
        [7.6, 2.7],
        [-7.6, -2.7],
        [7.6, -2.7],
      ])
        K.lampPost(x, z, 2.7);
      glow(-7.6, 2.8, 2.7, 8);
      glow(7.6, 2.8, 2.7, 8);
    },
    launch() {
      K.pad('concrete', '#8f8b83');
      b.of('concrete').cyl(0.4, 0.05, 0.3, 2.9, 3, 0.22, '#a8a49a', 0, 44).cyl(0.4, 0.22, 0.3, 1.3, 1.3, 0.12, '#4a4a48', 0, 32);
      const h = v === 1 ? 5.6 : 9;
      K.lattice(-1.7, 0.1, -1.3, 1, h, '#b5502e', 1);
      b.of('metal').box(-1.7, h + 0.05, -1.3, 1.3, 0.14, 1.3, '#4a5053');
      for (let i = 1; i < h / 2.4; i++) b.of('metal').box(-0.95, i * 2.3, -0.7, 1.3, 0.12, 0.35, '#b5502e', 0, -0.6);
      b.of('metal').cyl(-2.6, 0.05, 2.4, 0.55, 0.55, 1.9, '#d3d6d6', 0, 24);
      b.add(new T.SphereGeometry(0.56, 22, 7, 0, 7, 0, 1.57), -2.6, 1.95, 2.4, '#dfe1e0');
      b.of('metal').limb([-2.1, 0.3, 2], [-0.4, 0.3, 0.8], 0.07, 0.07, '#aeb4b6', 8);
      b.of('light');
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628;
        b.cyl(0.4 + Math.cos(a) * 2.75, 0.26, 0.3 + Math.sin(a) * 2.75, 0.07, 0.09, 0.08, '#ffd9a0', 2.4, 10);
      }
      b.ball(-1.7, h + 0.3, -1.3, 0.09, '#ff4030', 3, 0);
      S('FAIR LAUNCH', 2.4, 0.42, '#fff', 1.6, 0.62, 3.25, '#23343a');
      const r = new Batch();
      r.of('smooth');
      r.cyl(0, 0.75, 0, 0.62, 0.62, 3.4, '#e6e6e2', 0, 30);
      const nose = new T.LatheGeometry(
        [...Array(9)].map((_, i) => new T.Vector2(0.62 * Math.max(0, Math.cos((i / 8) * 1.5708)) ** 0.75, (i / 8) * 1.5)),
        30,
      );
      r.add(nose, 0, 4.15, 0, '#e6e6e2').cyl(0, 2.6, 0, 0.63, 0.63, 0.16, '#22272a', 0, 30).cyl(0, 1.1, 0, 0.63, 0.63, 0.1, '#22272a', 0, 30);
      r.of('metal').cyl(0, 0.2, 0, 0.28, 0.5, 0.6, '#4a5053', 0, 26);
      r.of('smooth');
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.785;
        const f = new T.ExtrudeGeometry(
          new T.Shape(
            [
              [0.55, 0],
              [1.15, -0.35],
              [1.15, 0.1],
              [0.55, 1.1],
            ].map(q => new T.Vector2(...q)),
          ),
          { depth: 0.07, bevelEnabled: false },
        ).translate(0, 0, -0.035);
        r.add(f, 0, 0.8, 0, '#22272a', 0, a);
      }
      r.of('glass')
        .add(new T.CylinderGeometry(0.2, 0.2, 0.06, 24), 0.44, 3.4, 0.44, '#fff', 0.8, 0, 0, 0)
        .ball(0.43, 3.45, 0.43, 0.2, '#fff', 0.8, 1);
      r.of('light');
      for (let i = 0; i < 3; i++) r.box(0.445, 1.6 + i * 0.24, 0.445, 0.42, 0.09, 0.05, LED, 0.9, Math.PI / 4);
      const m = r.mesh(0);
      m.position.set(0.4, 0.2, 0.3);
      m.scale.setScalar(v === 1 ? 0.9 : 1.5);
      g.add(m);
      if (v > 1) {
        rocket = m;
        rocket.y0 = 0.2;
      }
      glow(0.4, 1.5, 2.8, 9, '#ffe0b0', 1.6);
    },
    amm() {
      K.pad('paving', '#aea699');
      b.of('concrete').box(0, 0.05, -0.9, 5.9, 0.35, 3.9, '#8d877c');
      for (const x of [-2.7, -0.9, 0.9, 2.7]) {
        b.of('metal').cyl(x, 0.4, 0.95, 0.07, 0.07, 2.3, '#4d5558', 0, 10);
      }
      b.of('glass').box(0, 0.4, -1.6, 5.5, 2.4, 2.3, '#fff');
      K.pane('z', -0.44, 0, 0.45, 5.4, 2.3, 1);
      K.pane('x', 2.76, -1.6, 0.45, 2.2, 2.3, 1);
      b.of('metal').box(0, 2.75, -0.9, 6.1, 0.2, 4.1, '#5d6568');
      for (let i = 0; i < 3; i++) {
        b.of('boards').box(-1.9 + i * 1.9, 0.4, 0.45, 1.4, 0.85, 0.6, '#8b6a48');
        for (let q = 0; q < 8; q++)
          b.of('smooth').ball(
            -2.4 + i * 1.9 + (q % 4) * 0.33,
            1.32,
            0.33 + ((q / 4) | 0) * 0.25,
            0.11,
            ['#b0412e', '#d0a030', '#5f8a3a'][(i + q) % 3],
            0,
            0,
          );
      }
      if (v === 1) {
        for (const s of [-1, 1]) {
          b.of('metal').cyl(s * 1.4, 2.95, -1.2, 0.75, 0.75, 1.3, '#aeb4b6', 0, 26);
          b.of('light').cyl(s * 1.4, 3.2, -1.2, 0.765, 0.765, 0.16, s < 0 ? LED : CY, 0.9, 26);
        }
      } else {
        const y = 2.95,
          sh = 2.9 + v * 0.4;
        b.of('metal').box(0, y, -1.6, 5.6, sh, 0.3, '#33383b');
        b.of('smooth');
        K.slab('z', -1.45, 0, y + 0.12, 5.3, sh - 0.24, 0.03, '#0b0f11');
        chart = new T.Group();
        chart.position.set(0, y - 0.15, -1.3);
        chart.scale.set(0.95, sh / 8.4, 0.15);
        g.add(chart);
        K.led('z', -1.41, 0, y + 0.3, 5, 0.025, '#4a5a5f', 0.8).led('z', -1.41, 0, y + sh * 0.5, 5, 0.02, '#34424a', 0.8);
      }
      S('MARKET', 2, 0.42, '#fff', 0, 2.5, 1.2, '#23343a');
      for (let i = 0; i < 4; i++) b.of('cloth').box(-2.25 + i * 1.5, 2.55, 1.35, 1.5, 0.06, 0.7, i % 2 ? '#e6e1d5' : '#2f5f58');
      K.bench(-1.6, 2.8).lampPost(2.8, 2.8, 2.7);
      glow(0, 2.2, 1.9, 7.5, '#ffcf94', 1.2);
      glow(2.8, 2.8, 2.8, 7);
    },
    explorer() {
      K.pad('paving', '#aea699');
      const h = 2.2 + (v - 1) * 1.6,
        r = 2.5;
      b.of('concrete').cyl(0, 0.05, 0, r + 0.25, r + 0.35, 0.4, '#8d877c', 0, 40);
      b.of('brick').cyl(0, 0.4, 0, r, r, h, '#a88a70', 0, 40);
      b.of('concrete').cyl(0, h + 0.35, 0, r + 0.18, r + 0.18, 0.22, '#cbc5b7', 0, 40);
      b.of('metal');
      b.add(new T.SphereGeometry(r - 0.05, 40, 16, 0, 7, 0, 1.571), 0, h + 0.55, 0, '#aeb4b6');
      for (let i = 0; i < 16; i++) {
        const a = i * 0.3927,
          g2 = new T.TorusGeometry(r - 0.03, 0.025, 5, 14, Math.PI / 2);
        g2.rotateY(a);
        b.add(g2, 0, h + 0.55, 0, '#7d858a');
      }
      b.of('smooth');
      {
        const s = new T.SphereGeometry(r - 0.01, 8, 16, Math.PI * 0.5 - 0.17, 0.34, 0, 1.25);
        b.add(s, 0, h + 0.55, 0, '#15191b', 0, Math.PI * 0.25);
      }
      b.of('smooth')
        .limb([0.3, h + 1.7, 0.3], [1.35, h + 3.7, 1.35], 0.3, 0.38, '#e4e6e5', 22)
        .limb([1.3, h + 3.6, 1.3], [1.38, h + 3.76, 1.38], 0.42, 0.42, '#33383a', 22);
      const n = Math.max(1, v);
      for (let f = 0; f < n; f++)
        for (let i = 0; i < 7; i++) {
          const a = -0.5 + i * 0.43;
          if (f === 0 && (i === 1 || i === 2)) continue;
          const y = 0.95 + f * 1.6;
          if (y > h - 0.7) continue;
          const g2 = new T.PlaneGeometry(0.62, 1).translate(0, 0.5, r + 0.05),
            g3 = new T.BoxGeometry(0.78, 1.14, 0.08).translate(0, 0.5, r - 0.01);
          b.of('smooth').add(g3, 0, y, 0, WHT, 0, a);
          b.of('glass').add(g2, 0, y, 0, '#fff', K.lit(0.7), a);
        }
      b.of('boards').add(new T.BoxGeometry(0.95, 1.95, 0.12).translate(0, 0.98, r + 0.02), 0, 0.35, 0, '#4a3626', 0, 0.12);
      S('EXPLORER', 1.9, 0.36, '#fff', 0.3, 2.0, 2.85, '#23343a');
      K.lampPost(2.8, 2.9, 2.5);
      bushes(g, [
        [-2.8, 2.6, 0.65],
        [2.9, -2.6, 0.65],
      ]);
      glow(2.8, 2.6, 2.9, 7.5);
    },
    faucet() {
      K.pad('paving', '#b0a99c');
      b.of('concrete').cyl(0, 0.05, 0, 2.2, 2.3, 0.5, '#b5b0a5', 0, 40).cyl(0, 0.5, 0, 2.3, 2.25, 0.1, '#c6c1b5', 0, 40);
      b.of('glass').cyl(0, 0.58, 0, 2, 2, 0.03, '#8fb4b8', 0, 40);
      const c = '#b9bfc1';
      b.of('gold').cyl(-1.5, 0.5, 0, 0.26, 0.32, 3.2, c, 0, 24).cyl(-1.5, 0.5, 0, 0.5, 0.55, 0.25, c, 0, 24);
      b.limb([-1.5, 3.7, 0], [-0.9, 4.2, 0], 0.26, 0.25, c, 18)
        .limb([-0.9, 4.2, 0], [-0.05, 4.2, 0], 0.25, 0.25, c, 18)
        .limb([-0.05, 4.2, 0], [0.35, 3.75, 0], 0.25, 0.24, c, 18)
        .limb([0.35, 3.75, 0], [0.35, 3.35, 0], 0.24, 0.24, c, 18)
        .cyl(0.35, 3, 0, 0.3, 0.3, 0.25, c, 0, 22)
        .cyl(-1.5, 3.9, 0, 0.1, 0.1, 0.7, c, 0, 14);
      b.of('smooth').rb(-1.5, 4.7, 0, 1.2, 0.18, 0.24, 0.08, '#a23a2c');
      b.cyl(0.35, 0.6, 0, 0.05, 0.09, 2.4, '#dcecf0', 0, 12);
      bushes(g, [
        [-2.7, 2.7, 0.65],
        [2.7, 2.7, 0.65],
      ]);
      K.lampPost(2.8, -2.8, 2.5);
      glow(0.35, 1.6, 1.6, 6, '#cfeaff', 0.9);
    },
    docs() {
      K.pad('paving', '#b0a99c');
      const h = 2.6 + v * 0.9;
      b.of('concrete').box(0, 0.05, -0.4, 5.9, 0.5, 4.7, '#a39d91');
      b.of('brick').box(0, 0.5, -0.4, 5.6, h, 4.4, '#8f5f4a');
      b.of('concrete').box(0, h + 0.45, -0.4, 5.85, 0.22, 4.65, '#cbc5b7');
      for (let i = 0; i < 5; i++) {
        if (i === 2) continue;
        const x = -2.2 + i * 1.1;
        b.of('concrete');
        K.slab('z', 1.8, x, 0.95, 0.86, h - 0.75, 0.06, '#cbc5b7');
        b.of('glass');
        K.pane('z', 1.88, x, 1.05, 0.64, h - 0.95, 1.1);
        b.of('boards');
        K.slab('z', 1.86, x, 1.05 + (h - 0.95) * 0.5, 0.64, 0.06, 0.04, WHT);
      }
      K.rows('x', 2.8, -0.4, 4.2, 1.05, 1, 2, 3, { w: 0.7, h: h - 0.95, q: 0.9 });
      b.of('concrete').box(0, 0.05, 2.2, 1.9, 0.24, 1, '#b5b0a5').box(0, 0.25, 2, 1.7, 0.22, 0.7, '#bdb8ac');
      K.door('z', 1.85, 0, '#4a3626', 1.05, 2.2, 1);
      b.of('metal').gable(0, h + 0.65, -0.4, 4.4, 0.95, 5.7, '#5b6a62', 0.12, 1, ['brick', '#8f5f4a']);
      S('LIBRARY', 2.2, 0.4, '#fff', 0, h + 0.18, 1.94, '#3a2e24');
      for (const x of [-2.9, 2.9]) K.lampPost(x, 2.9, 2.4);
      bushes(g, [
        [-1.9, 2.6, 0.6],
        [1.9, 2.6, 0.6],
      ]);
      glow(2.9, 2.4, 2.9, 7);
    },
  };
  R[l.id]?.();
  if (b.p.length) g.add(b.mesh(0));
  g.position.set(l.x, l.y || 0, l.z);
  if (l.id === 'gallery' && v > 1) hang();
  if (!l.pv) W0.add(g);
  return g;
}
const clockM = std({ color: 0xefe9da, roughness: 0.5, emissive: 0xffe2b0, emissiveIntensity: 0 }),
  brassM = std({ color: 0x9c7a3c, metalness: 1, roughness: 0.35 }),
  inkM = std({ color: 0x14110e, roughness: 0.6 });
