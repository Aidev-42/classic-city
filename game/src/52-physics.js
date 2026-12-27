/* ================= Physics =================
   Vehicles have weight and grip, the ground tilts and throws them, and small things can be kicked, hit and dropped. */
const GRAV = 25;
/* what the wheels stand on: how well they hold, and what flies up behind them */
function surf(x, z) {
  const b = at(Math.round(x / TS), Math.round(z / TS));
  if (b?.id === 'road' || onBridge(x, z) || Math.hypot(x, z) < 10) return { g: 9, k: '' };
  if (Math.abs(z) < 2.9 && Math.abs(x) < GATE) return { g: 9, k: '' };
  const n = F.b.n;
  if (n === 'Snowfield') return { g: 2.6, k: '#eef3f8', mark: '#8fa3b5' };
  if (roadD(x, z) < 2.6) return { g: 5.2, k: '#a98a66', mark: '#4a3220' };
  if (n === 'Desert') return { g: 3.6, k: '#dcc49a', mark: '#8a7048' };
  return { g: 4.6, k: n === 'Ashland' ? '#6d6660' : '#8a8a5a', mark: '#3c3a1e' };
}
/* P.pt and P.rl are pitch and roll, P.hy is the travel of the springs */
Object.assign(P, { vy: 0, air: 0, pt: 0, rl: 0, pv: 0, rv: 0, hy: 0, hv: 0, acc: 0, slip: 0, spin: 0, turn: 0 });
function drive(dt, wx, wz, m, sp) {
  const s = (P.on = surf(P.p.x, P.p.z)),
    air = P.air > 0.08,
    f0 = P.v.x * Math.sin(P.dir) + P.v.z * Math.cos(P.dir);
  let d = 0;
  if (m > 0.1) d = wrapA(Math.atan2(wx, wz) - P.dir);
  const rate = (4.6 - 1.1 * Math.min(1, Math.abs(f0) / 22)) * (0.6 + 0.4 * Math.min(1, Math.abs(f0) / 5)) * (air ? 0.25 : 1),
    want = m > 0.1 ? Math.max(-1, Math.min(1, d * 5)) : 0;
  P.turn += (want - P.turn) * Math.min(1, dt * 11);
  P.dir += P.turn * rate * dt;
  P.lean = P.turn * 0.6;
  const fx = Math.sin(P.dir),
    fz = Math.cos(P.dir);
  let f = P.v.x * fx + P.v.z * fz,
    q = P.v.x * fz - P.v.z * fx;
  if (!air) {
    const to = m * sp * Math.max(0.3, Math.cos(d * 0.8)) * (RC.on ? 1.045 : 1); // so a lap takes as long as before the wheels could slide
    f += (to - f) * (1 - Math.exp(-dt * (boost > 0 ? 6 : to > f ? 4.4 : 2.2)));
    q *= Math.exp(-dt * s.g * (boost > 0 ? 0.6 : 1));
  }
  P.v.set(fx * f + fz * q, 0, fz * f - fx * q);
  P.acc = (f - f0) / dt;
  P.slip = q;
  P.spin += (f * dt) / 0.38;
  if (boost > 0 && !air) boostFx(P.p, P.dir, f, dt);
  // wheels that slide throw up what they stand on
  const v = Math.abs(f);
  if (!air && s.k && v > 7 && Math.random() < dt * (touch ? 10 : 26) * (0.35 + Math.min(1, Math.abs(q) / 5)))
    puff(
      P.p.x - fx * 1.2 + rand(-0.5, 0.5),
      P.p.y + 0.25,
      P.p.z - fz * 1.2 + rand(-0.5, 0.5),
      -fx * 1.5,
      0.9,
      -fz * 1.5,
      0.8 + Math.abs(q) * 0.08,
      s.k,
      0.34,
      0.9,
    );
  if (!air && P.p.y < -0.9 && v > 4) puff(P.p.x, -0.9, P.p.z, rand(-2, 2), 2.4, rand(-2, 2), 0.9, '#dff0f4', 0.5, 0.6);
  if (!air && s.mark && v > 3) skid(P.p.x, P.p.z, P.dir, s.mark, 0.16 + Math.min(0.3, Math.abs(q) * 0.05));
  else trackN = null;
}
/* up and down: over a crest the wheels leave the ground */
function heave(dt, g) {
  P.vy -= GRAV * dt;
  const y = P.p.y + P.vy * dt;
  if (y > g + 0.02 && y - g < 40) {
    P.air += dt;
    P.p.y = y;
    return;
  }
  const up = (g - P.p.y) / Math.max(dt, 1e-3);
  if (P.air > 0.22) {
    const hit = Math.min(1, -P.vy / 11);
    P.hv -= 2.6 * hit;
    if (hit > 0.35) {
      tone(80, 0.18, 'sine', 0.16 * hit, 0, 40);
      for (let i = 0; i < 7; i++)
        puff(g === g ? P.p.x : 0, g + 0.2, P.p.z, rand(-3, 3), rand(0.4, 1.2), rand(-3, 3), 1, P.on?.k || '#b9b4a8', 0.4 * hit, 0.9);
    }
    if (P.air > 0.7) say(`${P.air.toFixed(1)} seconds in the air`, '', 1.6);
  }
  P.air = 0;
  P.p.y = g;
  P.vy = Math.abs(up * dt) > 0.6 ? 0 : Math.max(-6, Math.min(8, up * 0.8)); // more than that in one step is a journey, not a slope
}
/* the body leans on its springs: brake and it dips, turn and it rolls, and it follows the slope */
function springs(dt) {
  const s = Math.sin(P.dir),
    c = Math.cos(P.dir),
    h = (a, b) => ground(P.p.x + s * a + c * b, P.p.z + c * a - s * b),
    on = P.air < 0.08,
    pt = on ? Math.atan2(h(-1.1, 0) - h(1.1, 0), 2.2) - Math.max(-0.1, Math.min(0.1, P.acc * 0.0045)) : P.pt + 0.25 * dt,
    rl = on
      ? Math.atan2(h(0, 0.8) - h(0, -0.8), 1.6) +
        Math.max(-0.16, Math.min(0.16, P.slip * 0.022 + P.turn * Math.min(1, Math.hypot(P.v.x, P.v.z) / 14) * 0.09))
      : P.rl;
  for (let n = 0; n < 2; n++) {
    const q = dt / 2;
    P.pv += ((pt - P.pt) * 150 - P.pv * 15) * q;
    P.rv += ((rl - P.rl) * 150 - P.rv * 14) * q;
    P.hv += (-P.hy * 190 - P.hv * 13) * q;
    P.pt += P.pv * q;
    P.rl += P.rv * q;
    P.hy = Math.max(-0.2, Math.min(0.2, P.hy + P.hv * q));
  }
}
/* bumping into something: part of the speed comes back */
function bump1(nx, nz) {
  const l = Math.hypot(nx, nz);
  if (l < 1e-4) return;
  nx /= l;
  nz /= l;
  const v = P.v.x * nx + P.v.z * nz;
  if (v > -2) return;
  P.v.x -= nx * v * 1.35;
  P.v.z -= nz * v * 1.35;
  const hit = Math.min(1, -v / 18);
  P.pv -= hit * 3;
  P.hv += hit * 1.4;
  if (hit > 0.25) {
    shake = Math.max(shake, 0.25 * hit);
    tone(120, 0.14, 'square', 0.07 * hit, 0, 50);
    burst(V(P.p.x - nx, P.p.y + 0.7, P.p.z - nz), 6, ['#c9c4b6', '#8f8a7c'], 5 * hit + 2);
  }
}

/* ---------- tyre tracks: they stay for a while and fade ---------- */
const TRN = touch ? 160 : 420;
let trackN = null,
  trackI = 0;
const tracks = (() => {
  const g = new T.BufferGeometry(),
    p = new T.BufferAttribute(new Float32Array(TRN * 8 * 3), 3),
    c = new T.BufferAttribute(new Float32Array(TRN * 8 * 4), 4),
    ix = [];
  for (let i = 0; i < TRN * 2; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  p.setUsage(T.DynamicDrawUsage);
  c.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', p);
  g.setAttribute('color', c);
  g.setIndex(ix);
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  scene.add(m);
  return m;
})();
function skid(x, z, dir, k, a) {
  if (trackN && Math.hypot(x - trackN[0], z - trackN[1]) < 0.7) return;
  const s = Math.sin(dir),
    c = Math.cos(dir),
    now1 = [x, z, s, c],
    was = trackN;
  trackN = now1;
  if (!was || Math.hypot(x - was[0], z - was[1]) > 4) return;
  const p = tracks.geometry.attributes.position,
    q = tracks.geometry.attributes.color,
    n = trackI++ % TRN;
  col.set(k);
  const L = 1 - 0.75 * mix;
  for (let w = 0; w < 2; w++)
    for (let e = 0; e < 4; e++) {
      const [X, Z, S, C] = e < 2 ? was : now1,
        o = (w ? 0.72 : -0.72) + (e % 2 ? 0.12 : -0.12) - S * 0,
        px = X - S * 0.85 + C * o,
        pz = Z - C * 0.85 - S * o,
        i = n * 8 + w * 4 + e;
      p.setXYZ(i, px, ground(px, pz) + 0.035, pz);
      q.setXYZW(i, col.r * L, col.g * L, col.b * L, a);
    }
  // the oldest ones ahead of the new one fade out
  for (let j = 1; j < 30; j++) {
    const i = ((n + j) % TRN) * 8;
    for (let e = 0; e < 8; e++) q.setW(i + e, q.getW(i + e) * (j / 30));
  }
  p.needsUpdate = q.needsUpdate = true;
}
const wipeTracks = () => {
  tracks.geometry.attributes.color.array.fill(0);
  tracks.geometry.attributes.color.needsUpdate = true;
  trackN = null;
};

/* ---------- small things with a body ---------- */
const KINDS = {
    ball: { r: 0.36, m: 0.35, e: 0.66, f: 0.85, round: 1, n: 3 },
    crate: { r: 0.46, m: 1, e: 0.22, f: 3.2, n: 24 },
    barrel: { r: 0.42, m: 1.1, e: 0.25, f: 1.6, n: 8 },
    cone: { r: 0.3, m: 0.3, e: 0.35, f: 2.6, n: 34 },
    chip: { r: 0.17, m: 0.2, e: 0.35, f: 2.4, n: 40 },
  },
  bodies = [],
  BI = {};
{
  const ball = () => {
    const b = new Batch().of('leather');
    b.add(new T.SphereGeometry(0.36, 36, 24), 0, 0, 0, '#ece9df');
    // twelve dark patches, where a football has them
    const g = (1 + Math.sqrt(5)) / 2;
    for (const [x, y, z] of [
      [0, 1, g],
      [0, 1, -g],
      [0, -1, g],
      [0, -1, -g],
      [1, g, 0],
      [1, -g, 0],
      [-1, g, 0],
      [-1, -g, 0],
      [g, 0, 1],
      [g, 0, -1],
      [-g, 0, 1],
      [-g, 0, -1],
    ]) {
      const c = new T.CircleGeometry(0.115, 5),
        d = V(x, y, z).normalize();
      c.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), d)).translate(d.x * 0.3605, d.y * 0.3605, d.z * 0.3605);
      b.add(c, 0, 0, 0, '#1b1e20');
    }
    return b;
  };
  /* boards on every side, a frame around them, iron on the corners and an arrow: this side up */
  const crate = () => {
    const b = new Batch().of('boards'),
      k = ['#b08a5c', '#a07a4c', '#b99365', '#96704a'];
    b.box(0, -0.37, 0, 0.74, 0.74, 0.74, '#2a1d12');
    for (let i = 0; i < 4; i++) {
      const u = -0.285 + i * 0.19,
        q = [0.004, -0.003, 0.002, -0.004][i];
      for (const s of [-1, 1])
        b.box(u, -0.37, s * (0.378 + q), 0.18, 0.74, 0.03, k[i])
          .box(s * (0.378 + q), -0.37, -u, 0.03, 0.74, 0.18, k[(i + 2) % 4])
          .box(-u, s * (0.378 + q) - 0.015, 0, 0.18, 0.03, 0.74, k[(i + 1) % 4]);
    }
    for (const s of [-1, 1])
      for (const y of [-0.355, 0.355])
        b.rb(0, y, s * 0.393, 0.86, 0.12, 0.052, 0.012, '#7d5a36', 0, 0, 0, 0, 2).rb(
          s * 0.393,
          y,
          0,
          0.052,
          0.12,
          0.76,
          0.012,
          '#7d5a36',
          0,
          0,
          0,
          0,
          2,
        );
    for (const x of [-0.375, 0.375]) for (const z of [-0.375, 0.375]) b.rb(x, 0, z, 0.1, 0.62, 0.1, 0.012, '#87633d', 0, 0, 0, 0, 2);
    // one board across, on two sides
    for (const s of [-1, 1]) b.rb(0, 0, s * 0.397, 0.1, 0.82, 0.032, 0.01, '#87633d', 0, 0, 0, s * 0.82, 2);
    b.of('metal');
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        for (const z of [-1, 1])
          b.box(x * 0.366, y * 0.412 - 0.008, z * 0.366, 0.14, 0.016, 0.14, '#4d5458')
            .box(x * 0.366, y * 0.366 - 0.07, z * 0.421, 0.14, 0.14, 0.012, '#4d5458')
            .box(x * 0.421, y * 0.366 - 0.07, z * 0.366, 0.012, 0.14, 0.14, '#4d5458');
    b.of('smooth');
    for (const s of [-1, 1])
      b.add(new T.CylinderGeometry(0.075, 0.075, 0.004, 3).rotateX(Math.PI / 2), 0.4, 0.09, 0, '#1d1712', 0, (s * Math.PI) / 2)
        .box(s * 0.396, -0.13, 0, 0.004, 0.19, 0.05, '#1d1712')
        .add(new T.CylinderGeometry(0.075, 0.075, 0.004, 3).rotateX(-Math.PI / 2), -0.4, 0.09, 0, '#1d1712', 0, (-s * Math.PI) / 2);
    return b;
  };
  /* staves that bulge in the middle, held by four hoops */
  const barrel = () => {
    const b = new Batch().of('boards'),
      N1 = 16,
      R1 = y => 0.29 + 0.062 * (1 - (y / 0.46) ** 2);
    for (let i = 0; i < N1; i++) {
      const pr = [];
      for (let q = 0; q <= 6; q++) {
        const y = -0.45 + q * 0.15;
        pr.push(new T.Vector2(R1(y) - (i % 3) * 0.002, y));
      }
      b.add(
        new T.LatheGeometry(pr, 2, (i / N1) * 6.2832 + 0.012, 6.2832 / N1 - 0.024),
        0,
        0,
        0,
        ['#8d6540', '#7c5633', '#9a704a', '#86603b'][(i * 7) % 4],
      );
    }
    b.add(new T.CylinderGeometry(0.288, 0.288, 0.86, 20), 0, 0, 0, '#2a1d12');
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const u = -0.207 + i * 0.138,
          l = 2 * Math.sqrt(0.275 ** 2 - (Math.abs(u) + 0.03) ** 2);
        b.box(u, s * 0.432 - 0.006, 0, 0.134, 0.012, l, ['#94703f', '#86653b', '#9c7a4c', '#8d6b40'][i]);
      }
    b.of('metal');
    for (const y of [-0.38, -0.2, 0.2, 0.38]) {
      b.add(new T.CylinderGeometry(R1(y + 0.028) + 0.009, R1(y - 0.028) + 0.009, 0.056, 28, 1, true), 0, y, 0, '#4d5458');
      for (let i = 0; i < 2; i++)
        b.add(
          new T.SphereGeometry(0.011, 6, 5),
          Math.sin(i * 0.12 + y * 9) * (R1(y) + 0.012),
          y,
          Math.cos(i * 0.12 + y * 9) * (R1(y) + 0.012),
          '#7d8588',
        );
    }
    return b.of('leather').cyl(0, 0.44, 0.15, 0.03, 0.03, 0.02, '#5b3d22', 0, 10);
  };
  const cone = () =>
    new Batch()
      .of('rubber')
      .rb(0, -0.278, 0, 0.5, 0.045, 0.5, 0.018, '#1f2122', 0, 0, 0, 0, 2)
      .of('smooth')
      .add(
        new T.LatheGeometry(
          [
            [0.215, -0.255],
            [0.2, -0.235],
            [0.186, -0.225],
            [0.056, 0.33],
            [0.046, 0.352],
            [0.03, 0.355],
            [0.026, 0.3],
          ].map(q => new T.Vector2(...q)),
          26,
        ),
        0,
        0,
        0,
        '#e25a24',
      )
      .add(new T.CylinderGeometry(0.113, 0.144, 0.13, 26, 1, true), 0, 0.04, 0, '#f3f1ea')
      .add(new T.CylinderGeometry(0.084, 0.097, 0.055, 26, 1, true), 0, 0.2, 0, '#f3f1ea');
  const G5 = { ball, crate, barrel, cone, chip: () => new Batch().of('rock').add(boulder(4, 0.17, 0.14, 0.16), 0, 0, 0, '#d8d3c8') };
  for (const k in KINDS) {
    const m = new T.InstancedMesh(G5[k]().mesh('body').geometry, bodyM, KINDS[k].n);
    m.count = 0;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    BI[k] = m;
  }
}
let bodyD = true;
function body(k, x, z, y, o = {}) {
  const K1 = KINDS[k],
    b = {
      k,
      K: K1,
      p: V(x, y ?? Math.max(0, height(x, z)) + K1.r, z),
      v: V(),
      q: new T.Quaternion(),
      w: V(),
      sleep: true,
      still: 0,
      life: 0,
      ...o,
    };
  b.home = b.p.clone();
  if (o.ry) b.q.setFromEuler(E.set(0, o.ry, 0));
  bodies.push(b);
  bodyD = true;
  return b;
}
const wake = (x, z, r) => {
  for (const b of bodies) if (Math.abs(b.p.x - x) < r && Math.abs(b.p.z - z) < r) ((b.sleep = false), (b.still = 0));
};
/* Genesis has a football pitch and a pile to drive through. Every other block has a ball and some crates */
const PITCH = { x: 9.2, z: 19.5, a: 8.2, b: 4.2 },
  GOALW = 1.7;
let pitchG = null,
  score = [0, 0];
function propsHere() {
  bodies.length = 0;
  bodyD = true;
  wipeTracks();
  wipePrints();
  score = [0, 0];
  const r = seed(RSEED(HERE.k) + 333);
  r();
  const free1 = (x, z, d = 2.2) =>
    height(x, z) > -0.2 &&
    flatAt(x, z, 1.5) &&
    !cur.some(b => Math.abs(b.x - x) < 3.5 + d && Math.abs(b.z - z) < 3.5 + d) &&
    !near(x, z, d, n => alive(n)) &&
    !old.some(o => Math.hypot(o.x - x, o.z - z) < 4.5);
  if (HERE.k) {
    body('ball', 5.7, -5.9);
    for (let i = 0, n = 0; i < 60 && n < 3; i++) {
      const a = r() * 6.283,
        d = 13 + r() * 30,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (Math.abs(z) < 5 || x > 34 || !free1(x, z, 2.6)) continue;
      n++;
      const y = Math.max(0, height(x, z));
      for (let j = 0; j < 3; j++) body('crate', x + (j - 1) * 0.94, z, y + 0.42, { ry: r() * 0.12 });
      for (let j = 0; j < 2; j++) body('crate', x + (j - 0.5) * 0.94, z, y + 1.26, { ry: r() * 0.2 });
      body('crate', x, z, y + 2.1, { ry: r() });
      body('barrel', x + 1.9, z + 0.4, y + 0.45);
    }
    return;
  }
  for (const n of nodes)
    if (!n.dead && Math.abs(n.x - PITCH.x) < PITCH.a + 2.2 && Math.abs(n.z - PITCH.z) < PITCH.b + 1.8) {
      n.dead = true;
      plot(n);
    }
  body('ball', PITCH.x, PITCH.z, undefined, { shared: 1 });
  // cones on the outside of the bends
  TRACK.forEach(([x, z], i) => {
    if (!i || i % 2) return;
    const a = gateDir(i);
    for (let j = -1; j < 2; j++) {
      const o = j * 2.2,
        s = i % 4 ? 6.4 : -6.4;
      if (free1(x + Math.sin(a) * o + Math.cos(a) * s, z + Math.cos(a) * o - Math.sin(a) * s, 1))
        body('cone', x + Math.sin(a) * o + Math.cos(a) * s, z + Math.cos(a) * o - Math.sin(a) * s);
    }
  });
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4 - j; i++)
      body('crate', RAMP.x + 13.2, RAMP.z + (i - (3 - j) / 2) * 0.94, 0.42 + j * 0.84 + Math.max(0, height(RAMP.x + 13.2, RAMP.z)));
  // lines, goals and the ramp
  const b = new Batch(),
    w = '#f1f0ea',
    { x, z, a, b: c } = PITCH,
    line = (x0, z0, lx, lz) => b.of('concrete').box(x0, Math.max(0, height(x0, z0)) + 0.012, z0, lx, 0.03, lz, w);
  for (const s of [-1, 1]) {
    for (let i = -4; i < 4; i++) line(x + (i + 0.5) * (a / 4), z + s * c, a / 4, 0.09);
    for (let i = -2; i < 2; i++) line(x + s * a, z + (i + 0.5) * (c / 2), 0.09, c / 2);
    const gx = x + s * a,
      y = Math.max(0, height(gx, z));
    b.of('smooth')
      .limb([gx, y, z - GOALW], [gx, y + 1.75, z - GOALW], 0.06, 0.06, w, 10)
      .limb([gx, y, z + GOALW], [gx, y + 1.75, z + GOALW], 0.06, 0.06, w, 10)
      .limb([gx, y + 1.75, z - GOALW], [gx, y + 1.75, z + GOALW], 0.06, 0.06, w, 10);
    b.of('metal');
    for (let i = 0; i <= 8; i++) {
      const q = z - GOALW + (i * GOALW) / 4;
      b.limb([gx, y + 1.72, q], [gx + s * 1.1, y + 0.03, q], 0.012, 0.012, '#c9cdcd', 4);
    }
    for (let i = 1; i < 6; i++)
      b.limb(
        [gx + s * 1.1 * (i / 6), y + 1.72 * (1 - i / 6), z - GOALW],
        [gx + s * 1.1 * (i / 6), y + 1.72 * (1 - i / 6), z + GOALW],
        0.012,
        0.012,
        '#c9cdcd',
        4,
      );
  }
  for (let i = -2; i < 2; i++) line(x, z + (i + 0.5) * (c / 2), 0.09, c / 2);
  for (let i = 0; i < 20; i++) {
    const q = i * 0.314;
    b.of('concrete').box(x + Math.cos(q) * 1.6, Math.max(0, height(x, z)) + 0.012, z + Math.sin(q) * 1.6, 0.09, 0.03, 0.52, w, 0, -q);
  }
  {
    const R1 = RAMP,
      y = Math.max(0, height(R1.x, R1.z)),
      L = Math.hypot(R1.l, R1.h),
      g = new T.BoxGeometry(L, 0.14, R1.w).rotateZ(Math.atan2(R1.h, R1.l));
    b.of('boards').add(g, R1.x, y + R1.h / 2 - 0.05, R1.z, '#a98256');
    for (const s of [-1, 1]) {
      b.limb(
        [R1.x + R1.l / 2 - 0.1, y, R1.z + s * (R1.w / 2 - 0.15)],
        [R1.x + R1.l / 2 - 0.1, y + R1.h, R1.z + s * (R1.w / 2 - 0.15)],
        0.09,
        0.09,
        '#7d5c3a',
        8,
      );
      b.limb([R1.x, y, R1.z + s * (R1.w / 2 - 0.15)], [R1.x, y + R1.h / 2, R1.z + s * (R1.w / 2 - 0.15)], 0.08, 0.08, '#7d5c3a', 8);
      b.of('light')
        .box(R1.x + R1.l / 2 - 0.06, y + R1.h - 0.02, R1.z + s * (R1.w / 2 - 0.1), 0.08, 0.1, 0.14, '#ffb43c', 2)
        .of('boards');
    }
  }
  pitchG = b.mesh(0);
  land[0].add(pitchG);
}
/* a wooden ramp near the start line: drive up its low end and fly over */
const RAMP = { x: 12, z: -53, l: 6, w: 4.2, h: 1.7 };
const rampH = (x, z) => {
  if (HERE.k !== 0 || Math.abs(z - RAMP.z) > RAMP.w / 2 || Math.abs(x - RAMP.x) > RAMP.l / 2) return -99;
  return Math.max(0, height(RAMP.x, RAMP.z)) + ((x - RAMP.x) / RAMP.l + 0.5) * RAMP.h;
};
const qA = new T.Quaternion(),
  vA = V(),
  vB = V();
function kick(b, nx, ny, nz, dv) {
  b.sleep = false;
  b.still = 0;
  b.v.x += nx * dv;
  b.v.y += ny * dv;
  b.v.z += nz * dv;
  b.w.set(nz * dv, rand(-1, 1) * dv * 0.3, -nx * dv).multiplyScalar(1 / b.K.r / 2);
  bodyD = true;
}
/* the ball on Genesis is the same for everybody: whoever touched it last says where it is */
const BALL = { n: 0, by: 0 };
const ballNow = () => {
  const b = HERE.k === 0 && bodies.find(b => b.shared);
  return b && BALL.by ? [BALL.n, ...[b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z].map(v => +v.toFixed(2))] : null;
};
function ballFrom(d) {
  if (!Array.isArray(d) || d.length !== 7 || HERE.k) return;
  const n = num(d[0], 0, 1e9) | 0;
  if (n < BALL.n || (n === BALL.n && BALL.by)) return;
  const b = bodies.find(b => b.shared);
  if (!b) return;
  const fresh2 = n > BALL.n;
  BALL.n = n;
  BALL.by = 0;
  vA.set(num(d[1], -60, 60), num(d[2], -3, 30), num(d[3], -60, 60));
  if (b.p.distanceTo(vA) > 6 || fresh2) b.p.lerp(vA, b.p.distanceTo(vA) > 6 ? 1 : 0.6);
  else b.p.lerp(vA, 0.15);
  b.v.set(num(d[4], -40, 40), num(d[5], -40, 40), num(d[6], -40, 40));
  b.sleep = b.v.lengthSq() < 0.01 && b.p.distanceTo(vA) < 0.05;
  bodyD = true;
}
function physics(dt) {
  if (!bodies.length) return;
  const R = RIDE[G.ride],
    hr = fly() ? 0 : R ? R.r + 0.35 : 0.42,
    hv = Math.hypot(P.v.x, P.v.z);
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i],
      K1 = b.K;
    if (b.life && (b.life -= dt) <= 0) {
      bodies.splice(i, 1);
      bodyD = true;
      continue;
    }
    if (b.held) continue;
    // you, on foot or at the wheel
    if (hr && (R || b.K.round || P.p.y < b.p.y + 0.2)) {
      const dx = b.p.x - P.p.x,
        dz = b.p.z - P.p.z,
        d = Math.hypot(dx, dz) || 0.01,
        o = hr + K1.r - d;
      if (o > 0 && b.p.y - P.p.y < 1.9 && b.p.y - P.p.y > -0.7) {
        const nx = dx / d,
          nz = dz / d,
          into = (P.v.x - b.v.x) * nx + (P.v.z - b.v.z) * nz;
        b.p.x += nx * o;
        b.p.z += nz * o;
        if (into < -5.5) struck(b, -into);
        if (into > 0.4) {
          const dash1 = P.roll >= 0 || boost > 0 ? 1.35 : 1;
          kick(b, nx, K1.round ? 0.34 : 0.22 + (R ? 0.14 : 0), nz, into * (1 + K1.e) * (R ? 1 : 0.95 / (0.55 + K1.m * 0.45)) * dash1);
          if (R) {
            P.v.multiplyScalar(1 - 0.05 * K1.m);
            P.hv += 0.25 * K1.m;
          } else P.v.multiplyScalar(1 - 0.16 * K1.m);
          if (into > 3) {
            tone(K1.round ? 210 : 130, 0.09, K1.round ? 'sine' : 'square', Math.min(0.1, into * 0.008), 0, K1.round ? 120 : 70);
            wake(b.p.x, b.p.z, 1.3);
          }
          if (b.shared) {
            BALL.n++;
            BALL.by = 1;
            wave(true);
          }
        } else b.sleep = false;
        bodyD = true;
      }
    }
    if (b.sleep) continue;
    bodyD = true;
    const wet = b.p.y < -0.85 && height(b.p.x, b.p.z) < -1;
    b.v.y -= GRAV * dt;
    if (wet) {
      if (!b.wet) {
        b.wet = 1;
        splash(b.p.x, b.p.z, Math.min(1.4, 0.4 + K1.m * 0.4 - b.v.y * 0.05));
      } else if (Math.random() < dt * 2) ripple(b.p.x, b.p.z, 1.2, 0.5);
      b.v.y += (GRAV + (-0.95 + K1.r * 0.4 - b.p.y) * 30) * dt;
      b.v.multiplyScalar(Math.exp(-dt * 2.4));
    }
    if (!wet) b.wet = 0;
    b.p.addScaledVector(b.v, dt);
    // the ground, with its slope
    const g = ground(b.p.x, b.p.z) + K1.r;
    if (b.p.y < g) {
      vA.set(
        ground(b.p.x - 0.4, b.p.z) - ground(b.p.x + 0.4, b.p.z),
        0.8,
        ground(b.p.x, b.p.z - 0.4) - ground(b.p.x, b.p.z + 0.4),
      ).normalize();
      const vn = b.v.dot(vA);
      b.p.y = g;
      if (vn < 0) {
        const e = vn < -1.6 ? K1.e : 0;
        b.v.addScaledVector(vA, -vn * (1 + e));
        if (vn < -5) tone(K1.round ? 170 : 105, 0.07, 'sine', Math.min(0.07, -vn * 0.006), 0, 60);
      }
      const fr = Math.exp(-dt * K1.f);
      b.v.x *= fr;
      b.v.z *= fr;
      if (K1.round) b.w.set(b.v.z / K1.r, b.w.y * fr, -b.v.x / K1.r);
      else {
        b.w.multiplyScalar(Math.exp(-dt * 5));
        // a box comes to rest on one of its sides
        if (b.v.lengthSq() < 6) {
          let best = null,
            m = 0;
          for (const [x, y, z] of [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ]) {
            vB.set(x, y, z).applyQuaternion(b.q);
            if (Math.abs(vB.y) > m) {
              m = Math.abs(vB.y);
              best = vB.clone().multiplyScalar(Math.sign(vB.y));
            }
          }
          if (b.k === 'cone') best = vB.set(0, 1, 0).applyQuaternion(b.q).clone();
          if (b.k !== 'cone' || best.y > 0.6) {
            qA.setFromUnitVectors(best, A.set(0, 1, 0));
            qA.multiply(b.q);
            b.q.slerp(qA, Math.min(1, dt * 9));
          }
        }
      }
    }
    // houses and trees
    if (b.p.y < 3.4) {
      const h = boxHit(b.p.x, b.p.z, K1.r);
      if (h) {
        const ox = h[2] + K1.r - Math.abs(b.p.x - h[0]),
          oz = h[2] + K1.r - Math.abs(b.p.z - h[1]);
        if (ox < oz) {
          const s = b.p.x < h[0] ? -1 : 1;
          b.p.x += s * ox;
          if (b.v.x * s < 0) b.v.x *= -K1.e;
        } else {
          const s = b.p.z < h[1] ? -1 : 1;
          b.p.z += s * oz;
          if (b.v.z * s < 0) b.v.z *= -K1.e;
        }
      }
      const n = near(b.p.x, b.p.z, 0.55 + K1.r, n => alive(n));
      if (n) {
        const dx = b.p.x - n.x,
          dz = b.p.z - n.z,
          d = Math.hypot(dx, dz) || 0.01,
          v = (b.v.x * dx + b.v.z * dz) / d;
        b.p.x = n.x + (dx / d) * (0.55 + K1.r);
        b.p.z = n.z + (dz / d) * (0.55 + K1.r);
        if (v < 0) {
          b.v.x -= (dx / d) * v * (1 + K1.e);
          b.v.z -= (dz / d) * v * (1 + K1.e);
        }
      }
    }
    // each other
    for (let j = 0; j < bodies.length; j++) {
      const c = bodies[j];
      if (c === b || c.held || (!c.sleep && j < i)) continue;
      vA.subVectors(b.p, c.p);
      const rr2 = (K1.r + c.K.r) * 0.96,
        d = vA.length() || 0.01;
      if (d >= rr2) continue;
      vA.multiplyScalar(1 / d);
      const v = vB.subVectors(b.v, c.v).dot(vA),
        w = c.K.m / (K1.m + c.K.m);
      if (c.sleep && v > -0.9) {
        b.p.addScaledVector(vA, rr2 - d);
        if (v < 0) b.v.addScaledVector(vA, -v);
        continue;
      }
      if (c.sleep) wake(c.p.x, c.p.z, 1.1);
      b.p.addScaledVector(vA, (rr2 - d) * w);
      c.p.addScaledVector(vA, -(rr2 - d) * (1 - w));
      if (v < 0) {
        const q = -v * (1 + Math.min(K1.e, c.K.e));
        b.v.addScaledVector(vA, q * w);
        c.v.addScaledVector(vA, -q * (1 - w));
        c.w.add(A.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(q * 0.8));
      }
    }
    const wl = b.w.length();
    if (wl > 0.02) {
      qA.setFromAxisAngle(vA.copy(b.w).multiplyScalar(1 / wl), Math.min(wl, 24) * dt);
      b.q.premultiply(qA);
    }
    if (b.v.lengthSq() < (K1.round ? 0.012 : 0.05) && b.p.y < g + 0.05) {
      if ((b.still += dt) > (K1.round ? 0.3 : 0.7)) {
        b.sleep = true;
        b.v.set(0, 0, 0);
        b.w.set(0, 0, 0);
      }
    } else b.still = 0;
    // what is lost comes back
    if (!b.life && ((wet && (b.lost = (b.lost || 0) + dt) > 12) || b.p.distanceTo(b.home) > 75 || b.p.y < -8)) {
      b.p.copy(b.home);
      b.v.set(0, 0, 0);
      b.lost = 0;
      b.sleep = true;
    }
    if (b.shared) goalCheck(b);
  }
  if (hv > 0 && R && !fly()) P.p.y = Math.max(P.p.y, ground(P.p.x, P.p.z));
}
let goalT = 0;
function goalCheck(b) {
  const s = b.p.x < PITCH.x ? -1 : 1;
  if (
    Date.now() < goalT ||
    Math.abs(b.p.x - PITCH.x) < PITCH.a + b.K.r ||
    Math.abs(b.p.x - PITCH.x) > PITCH.a + 1.4 ||
    Math.abs(b.p.z - PITCH.z) > GOALW ||
    b.p.y > 2
  )
    return;
  goalT = Date.now() + 4000;
  b.v.multiplyScalar(0.12); // the net holds it
  score[s > 0 ? 0 : 1]++;
  burst(b.p.clone().add(V(0, 1.5, 0)), 60, [GR, YE, CY, PK, '#fff'], 10);
  sfx.build();
  say('Goal!', `${score[0]} : ${score[1]}`, 3);
  if (BALL.by) {
    xp(5);
    gesture('cheer');
  }
  const mine = BALL.by;
  setTimeout(() => {
    if (HERE.k || !bodies.includes(b)) return;
    b.p.copy(b.home);
    b.v.set(0, 0, 0);
    b.sleep = true;
    bodyD = true;
    if (mine) {
      BALL.n++;
      BALL.by = 1;
      wave(true);
    }
  }, 2600);
}
function drawBodies() {
  if (!bodyD) return;
  bodyD = false;
  for (const k in BI) BI[k].count = 0;
  for (const b of bodies) {
    const m = BI[b.k],
      s = b.life && b.life < 0.5 ? b.life * 2 : 1;
    if (b.held || m.count >= KINDS[b.k].n) continue;
    if (b.life) bodyD = true;
    M.compose(b.p, b.q, A.set(s, s, s));
    m.setMatrixAt(m.count++, M);
  }
  for (const k in BI) BI[k].instanceMatrix.needsUpdate = true;
}

/* ---------- trees fall away from the axe, rocks break into pieces ---------- */
const falling = [];
function felled(n) {
  const [wood, leaf] = INS['tree' + n.v]?.ms || [];
  if (!wood || calm) return;
  const g = new T.Group(),
    mk = src => {
      const m = new T.InstancedMesh(src.geometry, src.material, 1);
      m.setMatrixAt(0, M.compose(A.set(0, 0, 0), Q.setFromEuler(E.set(0, n.ry, 0)), V(n.s, n.s, n.s)));
      if (src.instanceColor) m.setColorAt(0, col.setScalar(1));
      m.castShadow = true;
      m.frustumCulled = false;
      g.add(m);
    };
  mk(wood);
  mk(leaf);
  g.position.set(n.x, n.y, n.z);
  land[0].add(g);
  falling.push({ g, a: Math.atan2(n.x - P.p.x, n.z - P.p.z), f: 0.05, v: 0.25, t: 0, s: n.s, hit: 0 });
}
function drawFalling(dt) {
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i];
    f.t += dt;
    if (f.f < 1.5) {
      f.v += Math.sin(f.f) * 5.2 * dt;
      f.f += f.v * dt;
      if (f.f >= 1.5) {
        f.f = 1.5;
        if (f.v > 0.9 && !f.hit) {
          f.hit = f.t;
          f.v *= -0.22;
          f.f = 1.499;
          tone(70, 0.25, 'sine', 0.14, 0, 36);
          for (let k = 2; k < 7; k++)
            puff(
              f.g.position.x + Math.sin(f.a) * k,
              f.g.position.y + 0.3,
              f.g.position.z + Math.cos(f.a) * k,
              rand(-1.5, 1.5),
              rand(0.5, 1.2),
              rand(-1.5, 1.5),
              1.3,
              '#b7ab8c',
              0.35,
              1.1,
            );
        } else f.v = 0;
      }
    }
    const gone = f.hit ? Math.max(0, f.t - f.hit - 1.1) : 0;
    f.g.quaternion.setFromAxisAngle(vA.set(Math.cos(f.a), 0, -Math.sin(f.a)), f.f);
    f.g.scale.setScalar(Math.max(0.001, 1 - gone * 1.6));
    if (gone > 0.62 || f.t > 7 || !f.g.parent) {
      f.g.parent?.remove(f.g);
      f.g.children.forEach(m => m.dispose());
      falling.splice(i, 1);
    }
  }
}
function broken(n) {
  if (n.kind === 'tree') return felled(n);
  if (n.kind !== 'rock' && n.kind !== 'gem') return;
  let free1 = KINDS.chip.n - bodies.filter(b => b.k === 'chip').length;
  for (let i = 0; i < 7 && free1-- > 0; i++) {
    const a = rand(0, 6.28),
      b = body('chip', n.x + Math.cos(a) * 0.5, n.z + Math.sin(a) * 0.5, n.y + rand(0.4, 1.1), { life: rand(2.5, 4) });
    kick(b, Math.cos(a) * 0.7, 0.9, Math.sin(a) * 0.7, rand(2.5, 5));
  }
  for (let i = 0; i < 4; i++) puff(n.x, n.y + 0.6, n.z, rand(-1.5, 1.5), rand(0.3, 1), rand(-1.5, 1.5), 1.2, '#b9b4a8', 0.4, 0.9);
}

/* ---------- light of the headlamps on the road ---------- */
const beamT = tex(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w * 0.98, 4, w / 2, w * 0.7, w * 0.62);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.35, '#8a8172');
    g.addColorStop(1, '#000');
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, w);
    c.beginPath();
    c.moveTo(w * 0.4, w);
    c.lineTo(0, 0);
    c.lineTo(w, 0);
    c.lineTo(w * 0.6, w);
    c.clip();
    c.filter = 'blur(6px)';
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  }),
  beamM = new T.MeshBasicMaterial({
    map: beamT,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    color: new T.Color(1.1, 0.95, 0.7),
  });
const beam = () => {
  const m = new T.Mesh(new T.PlaneGeometry(9, 13, 1, 6).rotateX(-Math.PI / 2).rotateY(Math.PI), beamM);
  m.name = 'beam';
  m.position.set(0, 0.12, 7.6);
  m.renderOrder = 3;
  m.visible = false;
  return m;
};
/* wheels that turn, lamps that shine: for you and for everybody else */
function rolling(m, spin1, turn, dt) {
  for (const w of m.children) {
    if (w.name === 'beam') w.visible = mix > 0.35;
    else if (w.name[0] === 'w') w.rotation.set(spin1, w.name[1] === 'f' ? turn * 0.42 : 0, 0, 'YXZ');
  }
}
