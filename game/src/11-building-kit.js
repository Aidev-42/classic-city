/* ================= Building kit: walls, framed windows, roofs, street furniture ================= */
function kit(b, k = 0) {
  const r = seed(k * 131 + 17);
  r();
  const K = {
    r,
    /* f is the side: z faces down-left of the screen, x down-right. p is where the wall ends, u the place along it */
    slab(f, p, u, y, w, h, t, c, gl = 0) {
      return f === 'z' ? b.box(u, y, p + t / 2, w, h, t, c, gl) : b.box(p + t / 2, y, u, t, h, w, c, gl);
    },
    pane(f, p, u, y, w, h, gl = 0, c = '#ffffff') {
      const g = new T.PlaneGeometry(w, h);
      return f === 'z' ? b.add(g, u, y + h / 2, p, c, gl) : b.add(g, p, y + h / 2, u, c, gl, Math.PI / 2);
    },
    lit: (q = 0.5) => (r() < q ? 0.7 + r() * 0.9 : 0.03),
    win(f, p, u, y, w, h, o = {}) {
      const c = o.c || WHT;
      b.of('smooth');
      K.slab(f, p - 0.03, u, y - 0.06, w + 0.14, h + 0.12, 0.09, c);
      if (o.sill !== 0) {
        b.of('concrete');
        K.slab(f, p, u, y - 0.14, w + 0.26, 0.09, 0.17, '#c9c4b8');
      }
      b.of('glass');
      K.pane(f, p + 0.066, u, y, w, h, o.gl ?? K.lit(o.q));
      b.of('smooth');
      if (o.bar !== 0) {
        K.slab(f, p + 0.06, u, y, 0.05, h, 0.03, c);
        if (h > 1) K.slab(f, p + 0.06, u, y + h * 0.62, w, 0.05, 0.03, c);
      }
      if (o.sh) {
        b.of('boards');
        for (const s of [-1, 1]) K.slab(f, p, u + s * (w / 2 + 0.24), y - 0.05, 0.3, h + 0.1, 0.06, o.sh);
      }
      return K;
    },
    rows(f, p, u, w, y0, n, fh, m, o = {}) {
      const ww = o.w || 0.72,
        hh = o.h || 1.25;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) if (!o.skip?.(i, j)) K.win(f, p, u + ((j - (m - 1) / 2) * w) / m, y0 + i * fh, ww, hh, o);
      return K;
    },
    door(f, p, u, c = '#5b4030', w = 0.95, h = 1.95, glass = 0) {
      b.of('smooth');
      K.slab(f, p - 0.02, u, 0.08, w + 0.2, h + 0.1, 0.09, WHT);
      b.of('boards');
      K.slab(f, p + 0.01, u, 0.08, w, h, 0.08, c);
      b.of('gold');
      b.ball(...(f === 'z' ? [u + w * 0.36, 1.05, p + 0.12] : [p + 0.12, 1.05, u - w * 0.36]), 0.045, '#b08a40');
      if (glass) {
        b.of('glass');
        K.pane(f, p + 0.1, u, 0.5, w * 0.66, h * 0.66, 0.9);
      }
      b.of('concrete');
      K.slab(f, p, u, 0.02, w + 0.5, 0.12, 0.6, '#a9a59b');
      return K;
    },
    /* flat roof with a low wall round it and machines on top */
    flat(x, z, w, d, y, o = {}) {
      const c = o.c || '#b9b4a8',
        t = 0.16,
        h = o.h || 0.42;
      b.of('concrete')
        .box(x, y - 0.02, z, w - 0.1, 0.06, d - 0.1, ['#77756f', '#858078', '#6d6e6e'][k % 3])
        .of('metal')
        .box(x + w * 0.12, y + 0.03, z - d * 0.02, 0.3, 0.05, d * 0.55, '#8d9294');
      b.of(o.m || 'concrete');
      b.box(x + w / 2 - t / 2, y - 0.06, z, t, h, d, c)
        .box(x - w / 2 + t / 2, y - 0.06, z, t, h, d, c)
        .box(x, y - 0.06, z + d / 2 - t / 2, w - t * 2, h, t, c)
        .box(x, y - 0.06, z - d / 2 + t / 2, w - t * 2, h, t, c);
      if (o.ac !== 0) {
        const n = o.ac || 1;
        for (let i = 0; i < n; i++) {
          const q = x - w * 0.22 + i * 1.25,
            v = z - d * 0.2 + (i % 2) * 0.5;
          b.of('metal').rb(q, y + 0.42, v, 0.95, 0.62, 0.7, 0.05, '#c3c7c8');
          b.of('smooth').cyl(q, y + 0.72, v, 0.24, 0.24, 0.05, '#3a3f42', 0, 16);
        }
        b.of('metal').cyl(x + w * 0.28, y, z - d * 0.28, 0.12, 0.12, 0.75, '#9aa0a2', 0, 12);
      }
      return K;
    },
    /* a plot: foundation and what covers it */
    pad(m = 'paving', c = '#b7b0a3', lawn) {
      b.of('concrete').box(0, -2.4, 0, 6.86, 2.46, 6.86, '#8f8b83');
      b.of(m).box(0, 0.0, 0, 6.6, 0.09, 6.6, c);
      if (lawn) b.of('grass').box(0, 0.0, 0, 6.5, 0.11, 6.5, lawn);
      return K;
    },
    path(x, z, w, d, c = '#b3ab9d') {
      b.of('paving').box(x, 0.02, z, w, 0.12, d, c);
      return K;
    },
    lampPost(x, z, h = 3) {
      b.of('metal')
        .cyl(x, 0.05, z, 0.055, 0.09, h, '#363b3e', 0, 10)
        .cyl(x, 0.05, z, 0.13, 0.16, 0.32, '#363b3e', 0, 12)
        .cyl(x, h + 0.32, z, 0.1, 0.24, 0.16, '#2c3033', 0, 12);
      b.of('light').cyl(x, h, z, 0.16, 0.11, 0.34, '#ffe0ae', 2.6, 12);
      return K;
    },
    bench(x, z, ry = 0) {
      const c = Math.cos(ry),
        s = Math.sin(ry),
        at = (a, q) => [x + a * c + q * s, z - a * s + q * c];
      b.of('boards');
      for (let i = 0; i < 3; i++) {
        const p = at(0, -0.18 + i * 0.18);
        b.box(p[0], 0.5, p[1], 1.5, 0.06, 0.14, '#a87a4c', 0, ry);
      }
      for (let i = 0; i < 2; i++) {
        const p = at(0, -0.36);
        b.box(p[0], 0.68 + i * 0.2, p[1], 1.5, 0.13, 0.05, '#a87a4c', 0, ry);
      }
      b.of('metal');
      for (const q of [-0.6, 0.6]) {
        const p = at(q, 0);
        b.box(p[0], 0.05, p[1], 0.07, 0.46, 0.5, '#33383a', 0, ry);
      }
      return K;
    },
    crate(x, y, z, s = 0.8, c = '#a5794c', ry = 0) {
      b.of('boards').box(x, y, z, s, s, s, c, 0, ry);
      b.box(x, y + s * 0.42, z, s * 1.03, s * 0.14, s * 1.03, '#805a36', 0, ry).box(
        x,
        y,
        z,
        s * 1.03,
        s * 0.12,
        s * 1.03,
        '#805a36',
        0,
        ry,
      );
      return K;
    },
    rail(x0, z0, x1, z1, y, h = 0.9, c = '#3a4044', st = 0.8) {
      const l = Math.hypot(x1 - x0, z1 - z0),
        n = Math.max(1, Math.round(l / st));
      b.of('metal');
      for (let i = 0; i <= n; i++) b.box(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.05, h, 0.05, c);
      for (const q of [0.5, 1])
        b.box((x0 + x1) / 2, y + h * q - 0.04, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.05, 0.05, Math.abs(z1 - z0) + 0.05, c);
      return K;
    },
    led(f, p, u, y, w, h = 0.05, c = LED, gl = 2.2) {
      b.of('light');
      K.slab(f, p, u, y, w, h, 0.03, c, gl);
      return K;
    },
    /* a rack of machines behind glass */
    rack(f, p, u, y, w, h) {
      b.of('smooth');
      K.slab(f, p - 0.02, u, y, w, h, 0.05, '#14181b');
      for (let q = y + 0.14; q < y + h - 0.1; q += 0.17) {
        b.of('metal');
        K.slab(f, p + 0.02, u, q, w * 0.86, 0.11, 0.03, '#4a5155');
        b.of('light');
        K.slab(f, p + 0.05, u - w * 0.34, q + 0.035, 0.05, 0.045, 0.01, r() < 0.8 ? LED : '#ffb43c', 2.4);
        if (r() < 0.7) K.slab(f, p + 0.05, u - w * 0.24, q + 0.035, 0.05, 0.045, 0.01, r() < 0.6 ? LED : CY, 2);
      }
      return K;
    },
    dish(x, y, z, s, a, t = 0.75) {
      const g = new T.SphereGeometry(s, 22, 8, 0, 7, 0, 0.95).translate(0, -s * 0.62, 0).scale(1, -1, 1);
      const i = g.index.array;
      for (let q = 0; q < i.length; q += 3) {
        const v = i[q];
        i[q] = i[q + 1];
        i[q + 1] = v;
      }
      const g2 = g.clone(),
        j = g2.index.array,
        nn = g2.attributes.normal.array;
      for (let q = 0; q < j.length; q += 3) {
        const v = j[q];
        j[q] = j[q + 1];
        j[q + 1] = v;
      }
      for (const o of [g, g2]) o.computeVertexNormals();
      b.of('smooth');
      b.add(g, x, y, z, '#dfe2e2', 0, a, t).add(g2, x, y, z, '#eceeee', 0, a, t);
      const d = V(0, 1, 0).applyEuler(new T.Euler(t, a, 0));
      b.of('metal').limb([x, y, z], [x + d.x * s * 0.75, y + d.y * s * 0.75, z + d.z * s * 0.75], 0.025, 0.025, '#7b8285', 6);
      b.of('smooth').ball(x + d.x * s * 0.78, y + d.y * s * 0.78, z + d.z * s * 0.78, 0.09, '#4a5053', 0, 0);
      return K;
    },
    lattice(x, y, z, w, h, c = '#b7bcbe', top = 0.35) {
      b.of('metal');
      const n = Math.max(2, Math.round(h / 1.3)),
        q = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ],
        at = (i, j) => {
          const f = i / n,
            s = (w / 2) * (1 - f * (1 - top));
          return [x + q[j % 4][0] * s, y + h * f, z + q[j % 4][1] * s];
        };
      for (let j = 0; j < 4; j++) {
        b.limb(at(0, j), at(n, j), 0.055, 0.04, c, 6);
        for (let i = 0; i < n; i++) {
          b.limb(at(i, j), at(i + 1, j + 1), 0.024, 0.024, c, 5);
          b.limb(at(i + 1, j), at(i + 1, j + 1), 0.024, 0.024, c, 5);
        }
      }
      return K;
    },
  };
  return K;
}
/* real trees and shrubs standing on a plot */
const shrub = (() => {
  let g;
  return () => {
    if (g) return g;
    const L = new Leaves(),
      r = seed(77),
      q = new T.Quaternion(),
      k = new T.Color();
    for (let i = 0; i < 26; i++) {
      const d = V(r() * 2 - 1, r() * 1.1, r() * 2 - 1).normalize(),
        p = d
          .clone()
          .multiplyScalar(0.42)
          .add(V(0, 0.32, 0));
      q.setFromUnitVectors(
        V(0, 0, 1),
        d
          .clone()
          .add(V(r() - 0.5, r() * 0.5, r() - 0.5))
          .normalize(),
      );
      k.set('#dcecc0').multiplyScalar(0.7 + 0.5 * Math.max(0, d.y) + r() * 0.15);
      L.card(
        p,
        0,
        q,
        d
          .clone()
          .add(V(0, 0.5, 0))
          .normalize(),
        k,
        0.85,
        3,
      );
    }
    return (g = L.geo());
  };
})();
const inst = (g, geo, mat, list, kf) => {
  const m = new T.InstancedMesh(geo, mat, list.length);
  list.forEach(([x, z, s, y = 0], i) => {
    M.compose(A.set(x, y, z), Q.setFromEuler(E.set(0, x * 3.7 + z * 1.9, 0)), V(s, s, s));
    m.setMatrixAt(i, M);
    if (kf) m.setColorAt(i, kf(i));
  });
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
};
const grove = (g, list, v = 0) => {
  const w = forest(F?.b.n || 'Meadow')[v];
  inst(g, w.wood, trunkM, list);
  inst(g, w.leaf, leafM, list);
};
const bushes = (g, list) => inst(g, shrub(), leafM, list, i => C1.setScalar(0.85 + hash2(i, 3) * 0.3));
const flowers = (g, list) =>
  inst(
    g,
    FLOWER,
    flowerM,
    list.map(([x, z, s, y = 0]) => [x, z, s, Math.max(y, 0.42 * s + 0.03)]),
    i => C1.set(['#d64f6e', '#e9b93c', '#f0ece0', '#9a63c4', '#d9713a'][i % 5]),
  );
const lawnG = (g, n, w, d, x = 0, z = 0) => {
  const r = seed((n + x * 7 + 3) | 0 || 5),
    l = [];
  for (let i = 0; i < n; i++) l.push([x + (r() - 0.5) * w, z + (r() - 0.5) * d, 0.55 + r() * 0.4, 0.08]);
  const m = inst(g, BLADE, grassM, l, () => grassTone(r()));
  m.castShadow = false;
};
const WALLS = ['#d9cbb2', '#c9b79c', '#b9c3c2', '#d8c0a4', '#cdd2c4', '#c7a58e'],
  ROOFS = ['#8a4a38', '#5b5f63', '#6e4636', '#4c5558'],
  BRICKS = ['#9a5a45', '#8a5142', '#a8755a', '#7d5a4e'];
