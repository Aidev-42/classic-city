/* ================= Bodies: soft shapes for people, animals and cars =================
   A shape is a formula that says how far away its surface is. Two shapes can melt into each other, so an arm grows out of
   a shoulder and a fin out of a back, without a seam. sculpt() lays a skin over the formula once, and keeps it. */
const smn = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  },
  smx = (a, b, k) => -smn(-a, -b, k),
  // an egg: x y z from its middle, and its three radii
  sdE = (x, y, z, a, b, c) => {
    const p = x / a,
      q = y / b,
      r = z / c,
      k = Math.sqrt(p * p + q * q + r * r),
      m = Math.sqrt((p * p) / (a * a) + (q * q) / (b * b) + (r * r) / (c * c));
    return m < 1e-6 ? -Math.min(a, b, c) : (k * (k - 1)) / m;
  },
  // a limb from one point to another, thick at the first end and thin at the other
  sdC = (x, y, z, ax, ay, az, bx, by, bz, r1, r2) => {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      px = x - ax,
      py = y - ay,
      pz = z - az,
      h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
    return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - r1 - (r2 - r1) * h;
  },
  // a box with round edges: half its size, and the radius
  sdR = (x, y, z, a, b, c, r) => {
    const p = Math.abs(x) - a + r,
      q = Math.abs(y) - b + r,
      s = Math.abs(z) - c + r;
    return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r;
  },
  // a smooth line through points [where, value, value, ...]
  along = (R, y) => {
    let i = 1;
    while (i < R.length - 1 && y > R[i][0]) i++;
    const a = R[i - 1],
      b = R[i],
      f = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))),
      k = f * f * (3 - 2 * f) * 0.5 + f * 0.5;
    return a.map((v, j) => v + (b[j] - v) * k);
  },
  hill = (x, m, w) => Math.exp(-(((x - m) / w) ** 2));
const COARSE = touch ? 1.5 : 1; // simple devices get fewer corners
/* f(x, y, z) is the distance. lo and hi are the corners of the space to look in, h how fine the skin is */
function sculpt(f, lo, hi, h0, c0 = COARSE) {
  const h = h0 * c0,
    B4 = 4,
    n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h / B4) * B4),
    [nx, ny, nz] = n,
    sx = nx + 1,
    sy = (nx + 1) * (ny + 1),
    v = new Float32Array(sy * (nz + 1)).fill(1e9),
    id = new Int32Array(sy * (nz + 1)).fill(-1),
    far = B4 * h * 0.866 * 1.4 + h,
    blocks = [],
    p = [],
    nr = [],
    ix = [];
  for (let k = 0; k < nz; k += B4)
    for (let j = 0; j < ny; j += B4)
      for (let i = 0; i < nx; i += B4) {
        if (Math.abs(f(lo[0] + (i + 2) * h, lo[1] + (j + 2) * h, lo[2] + (k + 2) * h)) > far) continue;
        blocks.push(i, j, k);
        for (let c = k; c <= k + B4; c++)
          for (let b = j; b <= j + B4; b++)
            for (let a = i; a <= i + B4; a++) {
              const q = a + b * sx + c * sy;
              if (v[q] > 1e8) v[q] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
            }
      }
  const e = h * 0.5,
    N = [0, 0, 0],
    grad = (x, y, z) => {
      const a = f(x + e, y - e, z - e),
        b = f(x - e, y - e, z + e),
        c = f(x - e, y + e, z - e),
        d = f(x + e, y + e, z + e);
      N[0] = a - b - c + d;
      N[1] = -a - b + c + d;
      N[2] = -a + b - c + d;
      const l = Math.hypot(...N) || 1;
      N[0] /= l;
      N[1] /= l;
      N[2] /= l;
    };
  for (let w = 0; w < blocks.length; w += 3)
    for (let k = blocks[w + 2]; k < blocks[w + 2] + B4; k++)
      for (let j = blocks[w + 1]; j < blocks[w + 1] + B4; j++)
        for (let i = blocks[w]; i < blocks[w] + B4; i++) {
          const o = i + j * sx + k * sy;
          let m = 0,
            x = 0,
            y = 0,
            z = 0,
            s = 0;
          for (let c = 0; c < 8; c++) if (v[o + (c & 1) + ((c >> 1) & 1) * sx + (c >> 2) * sy] < 0) m |= 1 << c;
          if (!m || m === 255) continue;
          for (let c = 0; c < 8; c++)
            for (const d of [1, 2, 4]) {
              if (c & d || !((m >> c) & 1) === !((m >> (c | d)) & 1)) continue;
              const q = c | d,
                a = v[o + (c & 1) + ((c >> 1) & 1) * sx + (c >> 2) * sy],
                b = v[o + (q & 1) + ((q >> 1) & 1) * sx + (q >> 2) * sy],
                g = a / (a - b);
              x += (c & 1) + (d === 1 ? g : 0);
              y += ((c >> 1) & 1) + (d === 2 ? g : 0);
              z += (c >> 2) + (d === 4 ? g : 0);
              s++;
            }
          x = lo[0] + (i + x / s) * h;
          y = lo[1] + (j + y / s) * h;
          z = lo[2] + (k + z / s) * h;
          // one step towards the true surface
          grad(x, y, z);
          const t1 = Math.max(-h * 0.5, Math.min(h * 0.5, f(x, y, z)));
          id[o] = p.length / 3;
          p.push(x - N[0] * t1, y - N[1] * t1, z - N[2] * t1);
          nr.push(N[0], N[1], N[2]);
        }
  for (let w = 0; w < blocks.length; w += 3)
    for (let k = blocks[w + 2]; k < blocks[w + 2] + B4; k++)
      for (let j = blocks[w + 1]; j < blocks[w + 1] + B4; j++)
        for (let i = blocks[w]; i < blocks[w] + B4; i++) {
          const o = i + j * sx + k * sy,
            q0 = v[o] < 0;
          for (const [d, a, b] of [
            [1, sx, sy],
            [sx, sy, 1],
            [sy, 1, sx],
          ]) {
            if (q0 === v[o + d] < 0 || v[o + d] > 1e8) continue;
            const A1 = id[o - a - b],
              B1 = id[o - b],
              C1 = id[o],
              D1 = id[o - a];
            if (!(A1 >= 0 && B1 >= 0 && C1 >= 0 && D1 >= 0)) continue;
            if (q0) ix.push(A1, B1, C1, A1, C1, D1);
            else ix.push(A1, C1, B1, A1, D1, C1);
          }
        }
  const P1 = new Float32Array(p),
    N1 = new Float32Array(p.length),
    ao = new Float32Array(p.length / 3);
  for (let i = 0; i < P1.length; i += 3) {
    const x = P1[i],
      y = P1[i + 1],
      z = P1[i + 2];
    N[0] = N1[i] = nr[i];
    N[1] = N1[i + 1] = nr[i + 1];
    N[2] = N1[i + 2] = nr[i + 2];
    // how open the place is: folds and corners stay a little darker
    const r = h * 5;
    ao[i / 3] = Math.max(0, Math.min(1, f(x + N[0] * r, y + N[1] * r, z + N[2] * r) / r));
  }
  return { p: P1, n: N1, ao, ix };
}
/* every shape is made once, everybody who needs it gets a copy */
const MOLDS = {},
  mold = (k, f, lo, hi, h, c) => (MOLDS[k] ??= sculpt(f, lo, hi, h, c));
/* a stripe painted on a shape: of a thin shell only the outside stays */
const peel = (m, f) => {
  const ix = [];
  for (let i = 0; i < m.ix.length; i += 3) {
    const a = m.ix[i] * 3,
      b = m.ix[i + 1] * 3,
      c = m.ix[i + 2] * 3,
      p = m.p;
    if (f((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3) > 0.0005)
      ix.push(m.ix[i], m.ix[i + 1], m.ix[i + 2]);
  }
  return tuck({ ...m, ix }, () => 9, 0);
};
/* what is not needed in the first second is made afterwards, one piece at a time */
const LATER = [],
  whenIdle = f => LATER.push(f);
const tuck = (m, f, tight, reach = 0.045) => {
  const n = m.p.length / 3,
    p = m.p.slice(),
    gone = new Uint8Array(n),
    ix = [];
  for (let i = 0; i < n; i++) {
    const o = i * 3,
      d = f(p[o], p[o + 1], p[o + 2]);
    if (d < -0.022) gone[i] = 1;
    const k = Math.max(0, d + tight) * ss(reach, reach * 0.45, d);
    for (let j = 0; j < 3; j++) p[o + j] -= m.n[o + j] * k;
  }
  for (let i = 0; i < m.ix.length; i += 3)
    if (!(gone[m.ix[i]] && gone[m.ix[i + 1]] && gone[m.ix[i + 2]])) ix.push(m.ix[i], m.ix[i + 1], m.ix[i + 2]);
  // corners that no longer belong to anything
  const id = new Int32Array(n).fill(-1),
    o = { p: [], n: [], ao: [], ix: [] };
  for (const q of ix) {
    if (id[q] < 0) {
      id[q] = o.ao.length;
      for (let j = 0; j < 3; j++) (o.p.push(p[q * 3 + j]), o.n.push(m.n[q * 3 + j]));
      o.ao.push(m.ao[q]);
    }
    o.ix.push(id[q]);
  }
  return o;
};
const c3A = new T.Color(),
  c3B = new T.Color(),
  V3a = V();
/* Collects shapes and older parts into one mesh, and remembers which bones move each corner */
class Flesh {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.g = [];
    this.s = [];
    this.j = [];
    this.w = [];
    this.ix = [];
    this.k = 0;
    this.slot = null; // for the crowd: which of its own colours a corner takes
  }
  /* m: a sculpted shape. surf: name of the surface. c: one colour, or a function (x, y, z, colour) that changes it.
     b: one bone, or a function (x, y, z) that gives [bone, share, bone, share, ...]. at: a matrix to move it.
     under: the formula of what is worn over it. What would stick out is pressed in, what nobody can see is left away */
  add(m0, surf, c, b = 0, { at, dark = 0.55, gl = 0, flip, under, tight = 0.007, reach } = {}) {
    const m = under ? tuck(m0, under, tight, reach) : m0;
    const o = this.k,
      n = m.p.length / 3,
      s = SF[surf],
      base = new T.Color(typeof c === 'string' ? c : (c[0] ?? '#fff')),
      fn = Array.isArray(c) ? c[1] : null,
      nm = at && new T.Matrix3().getNormalMatrix(at);
    for (let i = 0; i < n; i++) {
      let x = m.p[i * 3],
        y = m.p[i * 3 + 1],
        z = m.p[i * 3 + 2];
      c3A.copy(base);
      if (fn) fn(x, y, z, c3A, m.n[i * 3], m.n[i * 3 + 1], m.n[i * 3 + 2]);
      c3A.multiplyScalar(1 - dark * (1 - m.ao[i]));
      this.c.push(c3A.r, c3A.g, c3A.b);
      V3a.set(m.n[i * 3], m.n[i * 3 + 1], m.n[i * 3 + 2]);
      if (flip) ((x = -x), (V3a.x = -V3a.x));
      if (at) {
        V3a.applyMatrix3(nm).normalize();
        this.n.push(V3a.x, V3a.y, V3a.z);
        V3a.set(x, y, z).applyMatrix4(at);
        x = V3a.x;
        y = V3a.y;
        z = V3a.z;
      } else this.n.push(V3a.x, V3a.y, V3a.z);
      this.p.push(x, y, z);
      this.g.push(this.slot ?? gl);
      this.s.push(s);
      this.bone(typeof b === 'function' ? b(x, y, z) : b);
    }
    this.k += n;
    for (let i = 0; i < m.ix.length; i += 3) this.ix.push(o + m.ix[i], o + m.ix[i + (flip ? 2 : 1)], o + m.ix[i + (flip ? 1 : 2)]);
    return this;
  }
  bone(b) {
    if (typeof b === 'number') {
      this.j.push(b, 0, 0, 0);
      this.w.push(1, 0, 0, 0);
      return;
    }
    const l = [];
    let s = 0;
    for (let i = 0; i < b.length; i += 2) if (b[i + 1] > 0.004) l.push([b[i], b[i + 1]]);
    l.sort((q, r) => r[1] - q[1]);
    l.length = Math.min(4, l.length);
    for (const q of l) s += q[1];
    for (let i = 0; i < 4; i++) {
      this.j.push(l[i]?.[0] ?? 0);
      this.w.push(l[i] ? l[i][1] / s : 0);
    }
  }
  /* hard parts made of boxes and tubes: buttons, glasses, armour, lamps */
  batch(q, b = 0, at) {
    if (at) q = new Batch().into(q, at);
    const n = q.p.length / 3;
    for (const k of ['p', 'n', 'c', 'g', 's']) for (let i = 0; i < q[k].length; i++) this[k].push(q[k][i]);
    for (let i = 0; i < n; i++) {
      this.bone(typeof b === 'function' ? b(q.p[i * 3], q.p[i * 3 + 1], q.p[i * 3 + 2]) : b);
      this.ix.push(this.k + i);
    }
    this.k += n;
    return this;
  }
  geo(bones) {
    const g = new T.BufferGeometry(),
      put1 = (k, a, n) => g.setAttribute(k, new T.BufferAttribute(a, n));
    put1('position', new Float32Array(this.p), 3);
    put1('normal', new Float32Array(this.n), 3);
    put1('color', new Float32Array(this.c), 3);
    put1('glow', new Float32Array(this.g), 1);
    put1('sid', new Float32Array(this.s), 1);
    if (bones) {
      put1('skinIndex', new Uint8Array(this.j), 4);
      put1('skinWeight', new Float32Array(this.w), 4);
    }
    g.setIndex(this.ix);
    return g;
  }
  mesh() {
    const m = new T.Mesh(this.geo(), bodyM);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  /* bones have to stand in the pose in which the shape was made */
  skin(bones, r = 1.7, y = 1) {
    const g = this.geo(true),
      m = new T.SkinnedMesh(g, bodyM),
      k = new T.Skeleton(bones);
    m.bind(k, new T.Matrix4());
    m.castShadow = m.receiveShadow = true;
    m.boundingSphere = new T.Sphere(V(0, y, 0), r);
    g.addEventListener('dispose', () => k.dispose());
    return m;
  }
}
/* ---------- fine detail: pores, knitting, denim, hair. Drawn here once, no pictures to load ----------
   Red and green say how the surface tilts, blue how high it is, the fourth channel how rough. */
const DTN = { skin: 0, knit: 1, denim: 2, cotton: 3, leather: 4, hair: 5, wet: 6, flake: 7 },
  DTS = touch ? 128 : 256,
  dtT = (() => {
    const N = DTS,
      r = seed(90210),
      R1 = Array.from({ length: 4096 }, r),
      // noise that repeats after a and b steps
      nz = (u, v, a, b, s = 0) => {
        const x = u * a,
          y = v * b,
          i = Math.floor(x),
          j = Math.floor(y),
          p = x - i,
          q = y - j,
          f = p * p * (3 - 2 * p),
          g = q * q * (3 - 2 * q),
          h = (m, n) => R1[(((n % b) * 61 + (m % a) * 17 + s * 131) * 7 + (m % a) * (n % b)) & 4095];
        return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g;
      },
      cells = (u, v, a, s) => {
        let d = 9,
          e = 9;
        const i = Math.floor(u * a),
          j = Math.floor(v * a);
        for (let m = -1; m < 2; m++)
          for (let n = -1; n < 2; n++) {
            const c = (i + m + a) % a,
              w = (j + n + a) % a,
              x = i + m + R1[(c * 53 + w * 97 + s) & 4095] - u * a,
              y = j + n + R1[(c * 31 + w * 71 + s + 9) & 4095] - v * a,
              l = Math.hypot(x, y);
            if (l < d) ((e = d), (d = l));
            else if (l < e) e = l;
          }
        return Math.min(1, (e - d) * 2.2);
      },
      S = [
        [(u, v) => 0.55 * cells(u, v, 26, 3) + 0.3 * nz(u, v, 14, 14) + 0.15 * nz(u, v, 60, 60, 2), 1.1, 0.5],
        [
          (u, v) => {
            const c = u * 12 - Math.floor(u * 12),
              q = Math.abs(c * 2 - 1),
              w = v * 14 + q * 0.9,
              y = w - Math.floor(w);
            return Math.sqrt(Math.max(0, 1 - (2 * y - 1) ** 2)) * (1 - (Math.abs(q - 0.5) * 2) ** 3) * 0.85 + 0.15 * nz(u, v, 80, 80);
          },
          2.6,
          0.3,
        ],
        [
          (u, v) => {
            const d = u * 28 + v * 28,
              k = Math.abs((d - Math.floor(d)) * 2 - 1);
            return 0.6 * k + 0.25 * nz(u, v, 56, 90, 1) + 0.3 * nz(u, v, 5, 9, 3);
          },
          1.5,
          0.45,
        ],
        [
          (u, v) =>
            0.1 * (Math.sin(u * 402.1) * Math.sin(v * 402.1) * 0.5 + 0.5) +
            0.5 * nz(u, v, 4, 5, 4) +
            0.3 * nz(u, v, 9, 8, 6) +
            0.12 * nz(u, v, 100, 60),
          2.2,
          0.3,
        ],
        [(u, v) => 0.75 * cells(u, v, 18, 40) + 0.25 * nz(u, v, 6, 6, 5), 1.7, 0.7],
        [(u, v) => 0.5 * nz(u, v, 90, 3, 7) + 0.3 * nz(u, v, 44, 2, 8) + 0.3 * nz(u, v, 16, 2, 9), 2.4, 0.5],
        [
          (u, v) =>
            0.4 * nz(u, v, 5, 5, 11) +
            0.25 * nz(u, v, 12, 12, 12) +
            0.25 * nz(u, v, 60, 9, 13) +
            0.15 * (nz(u, v, 30, 30, 14) > 0.86 ? 1 : 0),
          1.0,
          0.6,
        ],
        [(u, v) => nz(u, v, 128, 128, 15), 0.9, 0.2],
        // short fur: locks that lie one over the other, and single hairs in them
        [
          (u, v) => {
            const w = 0.09 * (nz(u, v, 6, 5, 21) - 0.5) + 0.03 * (nz(u, v, 14, 12, 22) - 0.5),
              a = nz(u + w + 2, v, 40, 9, 23),
              b = nz(u + w * 1.4 + 2, v, 96, 16, 24);
            return 0.42 * a + 0.34 * b + 0.24 * nz(u + 2, v, 12, 10, 25);
          },
          2.6,
          0.35,
        ],
        // horn: long fine lines and a few dents
        [(u, v) => 0.5 * nz(u, v, 6, 60, 26) + 0.3 * nz(u, v, 9, 110, 27) + 0.2 * nz(u, v, 14, 14, 28), 1.5, 0.5],
      ],
      d = new Uint8Array(N * N * 4 * S.length),
      h = new Float32Array(N * N);
    S.forEach(([f, tilt, ro], l) => {
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = f(i / N, j / N);
      const k = (tilt * N) / 256;
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const o = (l * N * N + j * N + i) * 4,
            x = (h[j * N + ((i + N - 1) % N)] - h[j * N + ((i + 1) % N)]) * k,
            y = (h[((j + N - 1) % N) * N + i] - h[((j + 1) % N) * N + i]) * k,
            q = 1 / Math.sqrt(1 + x * x + y * y);
          d[o] = 127.5 + 127 * x * q;
          d[o + 1] = 127.5 + 127 * y * q;
          d[o + 2] = 255 * Math.min(1, h[j * N + i]);
          d[o + 3] = 255 * (1 - ro * Math.min(1, h[j * N + i]));
        }
    });
    const t = new T.DataArrayTexture(d, N, N, S.length);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = touch ? 1 : 4;
    t.needsUpdate = true;
    return t;
  })();
U.uDt = { value: dtT };
/* people, animals and cars all wear this one material. The number of the surface decides what it is.
   With High and Ultra, car paint gets a clear coat and cloth its soft sheen, with Low there is only colour and light */
const bodyM = solid({ clearcoat: 1, clearcoatRoughness: 0.08, sheen: 1, sheenRoughness: 0.55 }, 0, 0, 1),
  crowdM = solid({ clearcoat: 0, sheen: 0 }, 0, 0, 2),
  // the same joints for their shadows
  crowdD = (() => {
    const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\n' + CROWDV)
        .replace('#include <begin_vertex>', 'vec3 cwP=position,cwN=vec3(0.,1.,0.);bend(cwP,cwN);vec3 transformed=cwP;');
    };
    return m;
  })();
const crowdPic = { q: 1 };
function bodyPic(q) {
  crowdPic.q = q; // with Low the people in the street have only their soft shadow

  const c = q > 1 ? 1 : 0;
  if (bodyM.clearcoat === c) return;
  bodyM.clearcoat = bodyM.sheen = c;
  bodyM.needsUpdate = true;
}
