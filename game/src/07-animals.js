/* ================= Animals in the water: the whale in the lake and the shark in the river =================
   Both are only there to look at. They have a spine of bones, so a wave runs through them when they swim. x is forward. */
const WHALEB = [
    // along the body: half height, half width, middle
    [-4.55, 0.1, 0.08, 0.12],
    [-3.7, 0.27, 0.2, 0.1],
    [-2.6, 0.55, 0.43, 0.06],
    [-1.2, 1.0, 0.95, 0],
    [0.4, 1.3, 1.32, -0.06],
    [1.8, 1.22, 1.26, -0.12],
    [2.9, 0.92, 1.04, -0.16],
    [3.6, 0.58, 0.74, -0.2],
    [3.98, 0.12, 0.2, -0.24],
  ],
  tubeF = (B, x, y, z) => {
    const [, a, b, o] = along(B, x),
      m = Math.min(a, b),
      e = Math.max(B[0][0] - x, x - B.at(-1)[0], 0);
    return Math.hypot((Math.hypot((y - o) / a, z / b) - 1) * m * (0.9 - 0.2 * ss(2.4, 3.9, x)), e);
  },
  inTube = (B, x, y, z) => {
    const [, a, b, o] = along(B, x);
    return Math.hypot((y - o) / a, z / b) < 1 && x > B[0][0] && x < B.at(-1)[0] ? -1 : 1;
  },
  bodyF = (B, x, y, z) => tubeF(B, x, y, z) * inTube(B, x, y, z),
  // a thin blade between two points: flat in one direction
  finF = (x, y, z, a, b, r1, r2, flat, k) => {
    const s = 1 / flat;
    return k
      ? sdC(x, y, z * s, a[0], a[1], a[2] * s, b[0], b[1], b[2] * s, r1, r2) * flat
      : sdC(x, y * s, z, a[0], a[1] * s, a[2], b[0], b[1] * s, b[2], r1, r2) * flat;
  },
  WHALEF = (x, y, z) => {
    const az = Math.abs(z);
    let d = bodyF(WHALEB, x, y, z);
    // folds under the chin
    const th = Math.atan2(az, -(y + 0.15));
    d += 0.045 * (0.5 + 0.5 * Math.cos(th * 21)) * ss(1.35, 1.1, th) * ss(-0.6, 0.6, x) * ss(3.7, 3.2, x);
    // the long mouth
    d += 0.07 * Math.exp(-(((y + 0.12 + 0.16 * ss(1.7, 2.6, x) - 0.2 * ss(2.7, 3.7, x)) / 0.035) ** 2)) * ss(1.75, 2.0, x);
    // knobs on the head, a low fin on the back
    if (x > 1.6 && y > 0)
      for (let i = 0; i < 9; i++)
        d = smn(
          d,
          Math.hypot(
            x - 2.1 - i * 0.19,
            y - along(WHALEB, 2.1 + i * 0.19)[1] * 0.93 + along(WHALEB, 2.1 + i * 0.19)[3] * -1,
            az - (i % 3) * 0.24,
          ) - 0.055,
          0.05,
        );
    d = smn(d, sdE(x + 1.9 + (y - 0.85) * 0.75, y - 0.85, z, 0.5, 0.36, 0.1), 0.18);
    d = smn(d, sdE(x + 2.9, y - 0.52, z, 1.0, 0.1, 0.09), 0.15);
    // flippers and tail
    const f = finF(x, y, az, [1.35, -0.5, 0.95], [-0.35, -0.95, 3.0], 0.42, 0.16, 0.24);
    d = smn(d, f - 0.03 * Math.max(0, Math.sin(az * 9)) * ss(0.2, 0.5, x - 1.3 + (az - 0.9) * 0.8), 0.16);
    let t1 = finF(x, y, az, [-4.45, 0.12, 0.1], [-5.15, 0.16, 1.55], 0.42, 0.07, 0.2);
    t1 = smn(t1, finF(x, y, az, [-4.35, 0.12, 0], [-4.75, 0.12, 0.75], 0.42, 0.3, 0.2), 0.1);
    t1 = smx(t1, -(Math.hypot(x + 5.28, z) - 0.24), 0.05);
    return smn(d, t1, 0.16);
  },
  SHARKB = [
    [-1.72, 0.07, 0.05, 0.05],
    [-1.25, 0.12, 0.085, 0.03],
    [-0.65, 0.255, 0.18, 0.01],
    [0.1, 0.4, 0.31, 0],
    [0.7, 0.42, 0.34, 0],
    [1.2, 0.33, 0.29, 0.015],
    [1.6, 0.185, 0.19, 0.045],
    [1.92, 0.03, 0.04, 0.085],
  ],
  SHARKF = (x, y, z) => {
    const az = Math.abs(z);
    let d = bodyF(SHARKB, x, y, z);
    d = smn(d, sdE(x - 0.42 + (y - 0.42) * 0.72, y - 0.5, z, 0.3, 0.36, 0.036), 0.06); // the fin everybody knows
    d = smn(d, sdE(x + 1.12 + (y - 0.13) * 0.6, y - 0.15, z, 0.1, 0.09, 0.02), 0.03);
    d = smn(d, sdE(x + 1.12 - (y + 0.1) * 0.6, y + 0.12, z, 0.1, 0.08, 0.02), 0.03);
    d = smn(d, finF(x, y, az, [0.62, -0.2, 0.24], [0.12, -0.42, 1.0], 0.19, 0.06, 0.19), 0.07);
    d = smn(d, finF(x, y, az, [-0.55, -0.2, 0.08], [-0.78, -0.3, 0.32], 0.1, 0.045, 0.26), 0.05);
    // the tail stands upright
    let q = finF(x, y, z, [-1.7, 0.08, 0], [-2.22, 0.72, 0], 0.17, 0.06, 0.22, 1);
    q = smn(q, finF(x, y, z, [-1.72, 0.02, 0], [-2.05, -0.36, 0], 0.14, 0.055, 0.22, 1), 0.06);
    d = smn(d, q, 0.05);
    d = smn(d, sdE(x + 1.5, y - 0.03, az, 0.24, 0.03, 0.1), 0.04);
    // five gills, a mouth under the nose, a place for the eyes
    for (let i = 0; i < 5; i++)
      d += 0.018 * Math.exp(-(((x - 0.72 - i * 0.075 + y * 0.12) / 0.011) ** 2)) * ss(0.23, 0.12, Math.abs(y - 0.0)) * ss(0.1, 0.2, az);
    d += 0.04 * Math.exp(-(((y + 0.095 - (1.62 - x) * -0.12) / 0.016) ** 2)) * ss(1.15, 1.22, x) * ss(1.66, 1.6, x);
    return smx(d, -(Math.hypot(x - 1.42, y - 0.1, az - 0.262) - 0.03), 0.012);
  };
/* bones along the body. xs: where they sit, from the front to the back. fin: where the arms begin */
function swimmer(f, xs, fin, r) {
  const g = new T.Group(),
    root = new T.Bone(),
    B = [root];
  g.add(root);
  g.back = xs.map((x, i) => {
    const b = new T.Bone();
    b.position.x = x - (i ? xs[i - 1] : 0);
    B.at(-1).add(b);
    B.push(b);
    return b;
  });
  g.fins = fin
    ? [-1, 1].map(s => {
        const b = new T.Bone();
        b.position.set(fin[0], fin[1], fin[2] * s);
        root.add(b);
        return b;
      })
    : [];
  g.updateMatrixWorld(true);
  const m = f.skin([...B, ...g.fins], r, 0);
  g.add(m);
  g.skin = m;
  return g;
}
const spineW = (xs, fin) => (x, y, z) => {
  if (fin) {
    const k = ss(fin[2] * 0.92, fin[2] * 1.45, Math.abs(z)) * (x > fin[3] ? 1 : 0);
    if (k > 0.01) return [xs.length + 1 + (z < 0 ? 0 : 1), k, 0, 1 - k];
  }
  let i = 0;
  while (i < xs.length && x < xs[i]) i++;
  const a = i ? xs[i - 1] : xs[0] + 1.2,
    b = xs[i] ?? a - 1,
    q = Math.max(0, Math.min(1, (a - x) / (a - b)));
  return [i, 1 - q, Math.min(xs.length, i + 1), q];
};
/* a wave from the head to the tail. ax: whales beat up and down, sharks from side to side */
function swimPose(g, ph, amp, ax) {
  g.back.forEach((b, i) => {
    b.rotation[ax] = amp * (0.35 + 0.42 * i) * Math.sin(ph - i * 0.85);
  });
  g.fins.forEach((b, i) => {
    b.rotation.x = (i ? 1 : -1) * (0.16 + 0.24 * Math.sin(ph * 0.5 - 0.8));
  });
}
const mkWhale = () => {
    const xs = [0.2, -1.4, -2.7, -3.8, -4.4],
      fin = [1.2, -0.5, 1.0, -1.6],
      f = new Flesh();
    f.add(
      mold('whale', WHALEF, [-5.9, -1.75, -3.35], [4.2, 1.6, 3.35], 0.086),
      'wet',
      [
        '#33424c',
        (x, y, z, c) => {
          const n = noise(x * 1.7 + 30, z * 1.7 + y * 2),
            w = ss(-0.25, -0.65, y + (n - 0.5) * 0.7 - 0.12 * Math.max(0, x - 1)) * ss(-3.4, -2, x);
          c.lerp(c3B.set('#c9cfcd'), w * 0.92);
          c.multiplyScalar(0.8 + 0.4 * noise(x * 3 + 9, z * 3 - y));
          if (x > 2.2 && y > 0.1 && noise(x * 9, z * 9 + y * 7) > 0.8) c.lerp(c3B.set('#a9aba2'), 0.6); // barnacles
        },
      ],
      spineW(xs, fin),
      { dark: 0.6 },
    );
    const e = new Batch().of('eye');
    for (const s of [-1, 1]) e.ball(2.12, -0.02, s * 1.155, 0.07, '#0a0c0d', 0, 2);
    const g = swimmer(f.batch(e, 0), xs, fin, 6.5);
    scene.add(g);
    return g;
  },
  mkShark = () => {
    const xs = [0.4, -0.2, -0.8, -1.3, -1.7],
      f = new Flesh();
    f.add(
      mold('shark', SHARKF, [-2.5, -0.68, -1.15], [2.0, 1.02, 1.15], 0.042),
      'wet',
      [
        '#5a6770',
        (x, y, z, c) => {
          const n = noise(x * 5 + 70, z * 6 + y * 4) - 0.5;
          c.multiplyScalar(0.85 + 0.35 * noise(x * 7, y * 7 + z * 5));
          // dark from above, white from below
          c.lerp(c3B.set('#dfe3e0'), ss(-0.045, -0.085, y + n * 0.09 - 0.06 * ss(1.2, 1.7, x)) * ss(-2.0, -1.5, x));
        },
      ],
      spineW(xs),
      { dark: 0.55 },
    );
    const e = new Batch().of('eye');
    for (const s of [-1, 1]) e.ball(1.42, 0.1, s * 0.238, 0.03, '#07090a', 0, 1);
    const g = swimmer(f.batch(e, 0), xs, null, 2.8);
    g.visible = false;
    scene.add(g);
    return g;
  };
let whale, shark;
whenIdle(() => (whale = mkWhale()));
whenIdle(() => (shark = mkShark()));
/* the whale goes around in its lake and jumps now and then */
const WH1 = { up: 0, blow: 0 };
function drawWhale(dt) {
  if (shark) drawShark(dt);
  drawBull(dt);
  if (!whale) return;
  const k = (t * 0.12) % 1,
    a = k * 6.283,
    y = -2.35 + Math.max(0, Math.sin(k * 18.85)) * 4.6,
    x = F.LAKE[0] + Math.cos(a) * 11,
    z = F.LAKE[1] + Math.sin(a) * 9;
  whale.position.set(x, y, z);
  whale.rotation.set(0.12 * Math.sin(t * 0.7), -a - Math.PI / 2, Math.cos(k * 18.85) * 0.5);
  swimPose(whale, t * 2.6, 0.17, 'z');
  const near1 = Math.hypot(x - look.x, z - look.z) < 90;
  // it breaks through the water: drops and rings, and a breath through the hole in its head
  if (near1 && y > -0.7 !== WH1.up) {
    WH1.up = y > -0.7;
    playSound('splash', A.set(x, 0, z), 1.6, 0.6);
    for (let i = 0; i < 9; i++) {
      const q = rand(0, 6.28),
        r = rand(0.5, 2.2);
      ripple(x + Math.cos(q) * r, z + Math.sin(q) * r, rand(2, 5), 1);
      dropFx(x + Math.cos(q) * r, z + Math.sin(q) * r, 1.4, 5, 5);
      puff(
        x + Math.cos(q) * r,
        -0.8,
        z + Math.sin(q) * r,
        Math.cos(q) * 1.5,
        rand(1.5, 3),
        Math.sin(q) * 1.5,
        1.3,
        '#e4f2f5',
        0.4,
        0.9,
        -4,
      );
    }
    if (WH1.up) WH1.blow = 0.5;
  }
  if (WH1.blow > 0 && !calm && near1) {
    WH1.blow -= dt;
    A.set(2.0, 1.0, 0).applyQuaternion(whale.quaternion).add(whale.position);
    puff(A.x, A.y, A.z, rand(-0.6, 0.6), rand(4, 6.5), rand(-0.6, 0.6), 0.8, '#eef6f8', 0.45, 1.3, -3);
  }
}
/* the shark follows the river. It keeps away from people and dives when somebody swims close to it */
const SHK = { z: 30, x: 0, y: -1.7, a: 0, to: -1, ph: 0, key: '' };
function drawShark(dt) {
  const s = SHK;
  if (s.key !== F.i + '') {
    s.key = F.i + '';
    s.z = 34 * (F.mz < 0 ? -1 : 1);
    s.x = riverX(s.z);
    s.a = Math.PI / 2;
  }
  const lim = q => q * F.mz < 112 && q * F.mz > -128;
  if (!lim(s.z + s.to * 6)) s.to = -s.to;
  const px = Math.hypot(P.p.x - s.x, P.p.z - s.z),
    shy = px < 9 && P.p.y < -0.6,
    tz = s.z + s.to * 5,
    tx = riverX(tz) + 1.7 * Math.sin(t * 0.21),
    w = wrapA(Math.atan2(-(tz - s.z), tx - s.x) - s.a),
    sp = shy ? 5 : 2.2 + 0.7 * Math.sin(t * 0.3);
  s.a += Math.max(-1.1, Math.min(1.1, w)) * Math.min(1, dt * 1.6);
  s.x += Math.cos(s.a) * sp * dt;
  s.z -= Math.sin(s.a) * sp * dt;
  const rx = riverX(s.z);
  s.x = Math.max(rx - 3.6, Math.min(rx + 3.6, s.x));
  s.y += ((shy ? -2.7 : -1.66 - 0.3 * Math.max(0, Math.sin(t * 0.17))) - s.y) * Math.min(1, dt * 1.2);
  s.ph += dt * (2.2 + sp * 0.9);
  shark.visible = Math.hypot(s.x - look.x, s.z - look.z) < 110;
  if (!shark.visible) return;
  shark.position.set(s.x, s.y, s.z);
  shark.rotation.set(-w * 0.25, s.a, 0, 'YXZ');
  swimPose(shark, s.ph, 0.2, 'y');
  // the fin draws a line in the water and throws up spray. When it dives, the water closes over it
  const fx = s.x + Math.cos(s.a) * 0.3,
    fz = s.z - Math.sin(s.a) * 0.3;
  if (s.y > -1.85) {
    if (Math.random() < dt * 5) ripple(fx, fz, 1.1, 0.5);
    for (let i = few(dt * 34, fx, fz, 55); i-- > 0;) {
      const q = Math.random() < 0.5 ? 1 : -1;
      mote(
        BIT.drop,
        fx + Math.cos(s.a) * 0.4,
        -0.93,
        fz - Math.sin(s.a) * 0.4,
        Math.cos(s.a) * sp * 0.4 + Math.sin(s.a) * q * rand(0.4, 1.3),
        rand(0.9, 2.1),
        -Math.sin(s.a) * sp * 0.4 + Math.cos(s.a) * q * rand(0.4, 1.3),
        rand(0.09, 0.18),
        '#eaf7fb',
        0.9,
        0.8,
        0,
        -0.98,
      );
    }
  }
  const down = s.y < -1.95;
  if (down !== s.down) {
    s.down = down;
    dropFx(s.x, s.z, 1.2, 16, 3.6);
    playSound('shark', A.set(s.x, 0, s.z));
    ripple(s.x, s.z, 3, 1);
  }
}
