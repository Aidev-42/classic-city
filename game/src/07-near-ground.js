/* ================= The ground right around you: short grass, clover, small stones, dry leaves =================
   Nobody can see a pebble from far above, so these grow only around the place you look at, and only when the camera is low.
   The land is cut into squares. Each square is worked out once, when you come near it, and takes the place of one that you
   have left. So nothing is created while you walk. Low has none of it. */
const NRS = 3, // the side of a square
  NRT = touch ? 7 : 11, // squares in a row
  NRK = touch ? 34 : 74, // tufts in a square
  NRP = touch ? 3 : 6, // stones and leaves in a square
  NR = { on: false, key: '', at: new Array(NRT * NRT).fill('') };
const sprig = () => {
  // short grass: nine blades in a ring that lean outwards, one triangle each
  const p = [],
    n = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996,
      r = 0.03 + 0.12 * Math.sqrt(i / 9),
      c = Math.cos(a),
      s = Math.sin(a),
      w = 0.013 + (i % 3) * 0.003,
      h = 0.1 + ((i * 5) % 9) * 0.013,
      b = r + 0.05 + ((i * 4) % 9) * 0.013;
    p.push(c * r - s * w, 0, s * r + c * w, c * r + s * w, 0, s * r - c * w, c * b, h, s * b);
    for (let q = 0; q < 3; q++) n.push(c * 0.3, 0.95, s * 0.3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  return g;
};
const pebble = () => {
  const g = new T.IcosahedronGeometry(1, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      f = 0.8 + 0.4 * noise(x * 2 + 31, z * 2 + y * 1.7);
    p.setXYZ(i, x * f * 0.1, y * f * 0.055, z * f * 0.085);
  }
  g.deleteAttribute('uv');
  const m = mergeV(g);
  m.computeVertexNormals();
  return m.toNonIndexed();
};
const nrMesh = (g, m, n) => {
    const q = new T.InstancedMesh(g, m, n);
    q.instanceMatrix.setUsage(T.DynamicDrawUsage);
    q.instanceMatrix.array.fill(0);
    for (let i = 0; i < n; i++) q.setColorAt(i, C1.setScalar(1));
    q.frustumCulled = false;
    q.receiveShadow = true;
    q.visible = false;
    scene.add(q);
    return q;
  },
  nrG = nrMesh(sprig(), nearM, NRT * NRT * NRK),
  nrP = nrMesh(new Batch().of('rock').add(pebble(), 0, 0, 0, '#ffffff').mesh(0).geometry, solidM, NRT * NRT * NRP),
  // a dry leaf, a little rolled up
  nrL = nrMesh(
    (() => {
      const g = new T.BufferGeometry(),
        v = [
          [-0.07, 0.014, 0],
          [0, 0.004, 0.034],
          [0, 0.004, -0.034],
          [0.075, 0.02, 0],
        ];
      g.setAttribute('position', new T.Float32BufferAttribute([...v[0], ...v[1], ...v[2], ...v[2], ...v[1], ...v[3]], 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(new Array(6).fill([0, 1, 0]).flat(), 3));
      g.setAttribute('color', new T.Float32BufferAttribute(new Array(18).fill(1), 3));
      return g;
    })(),
    flowerM,
    NRT * NRT * NRP,
  );
const DRYLEAF = ['#7a5426', '#8f6a2c', '#5d4422', '#94783a'];
/* one square: what grows there is always the same, whenever you come back */
function nrFill(i, a, b) {
  const r = seed((((a * 7349) ^ (b * 9151)) + F.i * 131 + 77) & 0x3fffffff || 3),
    dry = F.b.n === 'Desert' || F.b.n === 'Ashland' ? 0.12 : F.b.n === 'Snowfield' ? 0.1 : 1,
    woods1 = D2(a * NRS, b * NRS, F.WOOD) < 44,
    none = () => {
      M.elements.fill(0);
      return M;
    };
  const spot = () => {
    const x = (a + r()) * NRS,
      z = (b + r()) * NRS,
      h = height(x, z),
      d = roadD(x, z);
    return [
      x,
      z,
      h,
      d,
      h > -0.35 &&
        h < 9 &&
        Math.hypot(x, z) > 11.2 &&
        !(F.i === 0 && onPath(x, z)) &&
        !(F.i === 0 && Math.abs(x - PITCH.x) < PITCH.a + 1 && Math.abs(z - PITCH.z) < PITCH.b + 0.6) &&
        !boxHit(x, z, 1.05),
    ];
  };
  for (let k = 0; k < NRK; k++) {
    const [x, z, h, d, ok] = spot(),
      n = noise(x * 0.35 + 11, z * 0.35),
      o = i * NRK + k,
      // it gets thin towards the ways, the sand and the rock
      full =
        ss(1.9, 2.9, d) *
        ss(-0.15, 0.25, h) *
        ss(9.6, 12, Math.abs(x - riverX(z))) *
        ss(28, 32, D2(x, z, F.LAKE)) *
        ss(23, 27, D2(x, z, F.QUARRY)) *
        ss(24, 34, D2(x, z, F.SCRAP)) *
        ss(22, 30, D2(x, z, F.CRATER));
    if (!ok || r() > full * dry * (0.6 + n)) {
      nrG.setMatrixAt(o, none());
      continue;
    }
    const s = 0.75 + r() * 0.55 + n * 0.3;
    M.compose(A.set(x, h - 0.012, z), Q.setFromEuler(E.set(0, r() * 6.283, 0)), V(s, s * (0.7 + r() * 0.7), s));
    nrG.setMatrixAt(o, M);
    grassTone(r());
    C1.multiplyScalar(0.8 + 0.5 * r());
    C1.g *= 1.05;
    nrG.setColorAt(o, C1);
  }
  for (let k = 0; k < NRP; k++) {
    const [x, z, h, d, ok] = spot(),
      o = i * NRP + k,
      stony = Math.max(ss(3.2, 1.9, d) * ss(0.4, 1.2, d), ss(-0.1, -0.3, h), ss(30, 24, D2(x, z, F.QUARRY)));
    if (!ok || r() > 0.12 + 0.75 * stony) nrP.setMatrixAt(o, none());
    else {
      const s = 0.35 + r() * r() * 0.95;
      M.compose(A.set(x, h, z), Q.setFromEuler(E.set(0, r() * 6.283, 0)), V(s, s * (0.7 + r() * 0.5), s));
      nrP.setMatrixAt(o, M);
      nrP.setColorAt(o, C1.setRGB(1.12, 1.05, 0.94).multiplyScalar(1 + r() * 0.9));
    }
    const [u, w, q, , ok1] = spot();
    if (!ok1 || r() > (woods1 ? 0.8 : 0.16) || F.b.n === 'Snowfield' || F.b.n === 'Ashland') nrL.setMatrixAt(o, none());
    else {
      const s = 0.6 + r() * 0.6;
      M.compose(A.set(u, q + 0.02, w), Q.setFromEuler(E.set((r() - 0.5) * 0.7, r() * 6.283, (r() - 0.5) * 0.7)), V(s, s, s));
      nrL.setMatrixAt(o, M);
      nrL.setColorAt(o, C1.set(F.b.n === 'Blossom' ? '#e8a9c2' : DRYLEAF[(r() * 4) | 0]));
    }
  }
}
/* something was built or taken down: look at the squares again */
const nrAgain = () => NR.at.fill('');
function nearGround() {
  const far = (NRT * NRS) / 2 - 1.2,
    // it comes up out of the ground while the camera comes down
    k = U.uQ.value < 1 || IN || !F || !play ? 0 : ss(44, 28, camD * zoom),
    on = k > 0.04;
  nrG.visible = nrP.visible = nrL.visible = on;
  if (!on) return;
  U.uNr.value.set(look.x, look.z, far, k);
  const part = grassF < 0.9 ? 0.55 : 1; // Medium has fewer
  nrG.count = NRT * NRT * NRK;
  const key = `${F.i}:${part}`;
  if (key !== NR.key) {
    NR.key = key;
    nrAgain();
  }
  const x0 = Math.floor(look.x / NRS) - (NRT >> 1),
    z0 = Math.floor(look.z / NRS) - (NRT >> 1),
    m = (v, n) => ((v % n) + n) % n;
  let left = 14; // not all of them in one frame
  for (let a = x0; a < x0 + NRT && left; a++)
    for (let b = z0; b < z0 + NRT && left; b++) {
      const i = m(a, NRT) * NRT + m(b, NRT),
        w = a + ',' + b;
      if (NR.at[i] === w) continue;
      NR.at[i] = w;
      nrFill(i, a, b);
      if (part < 1)
        for (let q = Math.round(NRK * part); q < NRK; q++) {
          M.elements.fill(0);
          nrG.setMatrixAt(i * NRK + q, M);
        }
      for (const [g, n] of [
        [nrG, NRK],
        [nrP, NRP],
        [nrL, NRP],
      ]) {
        g.instanceMatrix.addUpdateRange(i * n * 16, n * 16);
        g.instanceColor.addUpdateRange(i * n * 3, n * 3);
        g.instanceMatrix.needsUpdate = g.instanceColor.needsUpdate = true;
      }
      left--;
    }
}
