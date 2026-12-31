/* ================= The Classic Bull: he stands next to the Projects District, wears sunglasses, and laughs =================
   z is forward. Bones: 0 the body, 1 the head, 2 the jaw, 3 the tail. */
const BULLP = V(-9.3, 0, 40.6), // where he stands
  BULLH = { a: V(0, 1.36, 0.95), j: V(0, 1.42, 1.32), t: V(0, 1.38, -1.12) }, // where the head, the jaw and the tail are fixed
  BULLF = (x, y, z) => {
    const s = x < 0 ? -1 : 1,
      a = Math.abs(x);
    let d = sdE(x, y - 1.08, z + 0.15, 0.5, 0.5, 1.05);
    d = smn(d, sdE(x, y - 1.36, z - 0.42, 0.37, 0.4, 0.52), 0.3); // the hump over the shoulders
    d = smn(d, sdE(a - 0.12, y - 1.2, z + 0.82, 0.34, 0.42, 0.38), 0.2);
    d = smn(d, sdC(x, y, z, 0, 1.3, 0.55, 0, 1.42, 1.12, 0.4, 0.27), 0.22);
    d = smn(d, sdE(x, y - 0.92, z - 0.72, 0.17, 0.3, 0.3), 0.16); // the loose skin under the neck
    // in front the legs stand under the shoulders, behind they bend
    let l = sdC(a, y, z, 0.27, 0.95, 0.46, 0.28, 0.46, 0.5, 0.185, 0.1);
    l = smn(l, sdC(a, y, z, 0.28, 0.46, 0.5, 0.28, 0.12, 0.49, 0.095, 0.075), 0.05);
    let h = sdC(a, y, z, 0.27, 0.98, -0.82, 0.29, 0.54, -1.0, 0.24, 0.105);
    h = smn(h, sdC(a, y, z, 0.29, 0.54, -1.0, 0.29, 0.12, -0.92, 0.095, 0.075), 0.05);
    d = smn(d, Math.min(l, h), 0.12);
    // hooves with a gap in the middle
    for (const [q, w] of [
      [0.28, 0.52],
      [0.29, -0.89],
    ])
      d = smn(
        d,
        sdR(a - q, y - 0.055, z - w, 0.1, 0.06, 0.125, 0.035) + 0.02 * Math.exp(-(((a - q) / 0.014) ** 2)) * ss(0.02, 0.1, z - w),
        0.03,
      );
    return d - 0.012 * (noise(x * 9 + 40 + s, z * 7 + y * 8) - 0.5);
  },
  BHEADF = (x, y, z) => {
    const a = Math.abs(x);
    let d = sdC(x, y, z, 0, 1.6, 1.3, 0, 1.3, 1.53, 0.215, 0.165);
    d = smn(d, sdE(x, y - 1.5, z - 1.12, 0.25, 0.25, 0.3), 0.14);
    d = smn(d, sdE(x, y - 1.24, z - 1.6, 0.185, 0.115, 0.115), 0.09); // the nose
    d = smn(d, sdE(a - 0.1, y - 1.28, z - 1.35, 0.1, 0.13, 0.17), 0.08); // cheeks, pushed up by the grin
    d = smx(d, -sdE(a - 0.085, y - 1.265, z - 1.715, 0.04, 0.032, 0.05), 0.02);
    // ears hang out to the sides
    d = smn(d, sdE(a - 0.42 - (1.52 - y) * 0.2, y - 1.5 + (a - 0.3) * 0.38, z - 1.2, 0.2, 0.085, 0.045), 0.05);
    return d - 0.008 * (noise(x * 14 + 20, z * 13 + y * 12) - 0.5);
  },
  BJAWF = (x, y, z) => {
    let d = sdC(x, y, z, 0, 1.3, 1.24, 0, 1.07, 1.5, 0.125, 0.12);
    d = smn(d, sdE(x, y - 1.05, z - 1.53, 0.15, 0.06, 0.09), 0.05);
    return smn(d, sdC(x, y, z, 0, 1.02, 1.5, 0, 0.87, 1.5, 0.045, 0.012), 0.05); // a small beard
  },
  // one horn, from the middle of the forehead out, down and up again
  HORN = [
    [0.02, 1.8, 1.27, 0.125],
    [0.24, 1.8, 1.27, 0.13],
    [0.46, 1.69, 1.24, 0.108],
    [0.68, 1.62, 1.22, 0.09],
    [0.87, 1.7, 1.23, 0.072],
    [0.97, 1.89, 1.26, 0.053],
    [0.93, 2.08, 1.3, 0.034],
    [0.82, 2.19, 1.33, 0.012],
  ],
  HORNF = (x, y, z) => {
    const a = Math.abs(x);
    let d = 9;
    for (let i = 1; i < HORN.length; i++) {
      const [p, q] = [HORN[i - 1], HORN[i]];
      d = smn(d, sdC(a, y, z, p[0], p[1], p[2], q[0], q[1], q[2], p[3], q[3]), 0.045);
    }
    // rings near the head, a line where the two horns meet
    return d + 0.003 * Math.sin(a * 74) * ss(0.75, 0.3, a) + 0.03 * Math.exp(-((x / 0.012) ** 2));
  },
  BTAILF = (x, y, z) =>
    smn(sdC(x, y, z, 0, 1.38, -1.1, 0, 0.78, -1.32, 0.045, 0.024), sdE(x, y - 0.66, z + 1.34, 0.055, 0.15, 0.055), 0.05);
let bull = null;
const mkBull = () => {
  const f = new Flesh(),
    fur = (x, y, z, c) => {
      c.multiplyScalar(0.72 + 0.7 * noise(x * 11 + 7, z * 9 + y * 13));
      if (y < 0.12) c.lerp(c3B.set('#2b241d'), 0.8); // hooves
      c.lerp(c3B.set('#4a3626'), 0.4 * ss(1.35, 1.75, y) * noise(x * 3, z * 3)); // the sun on his back
    };
  f.add(mold('bull', BULLF, [-0.72, -0.03, -1.45], [0.72, 1.95, 1.55], 0.038), 'fur', ['#493830', fur], 0, { dark: 0.55 });
  f.add(
    mold('bullHead', BHEADF, [-0.75, 1.02, 0.7], [0.75, 1.95, 1.85], 0.024),
    'fur',
    [
      '#493830',
      (x, y, z, c) => {
        fur(x, y, z, c);
        c.lerp(c3B.set('#5d534d'), ss(1.6, 1.68, z) * ss(1.42, 1.3, y)); // the bare nose
        if (Math.hypot(Math.abs(x) - 0.085, y - 1.265) < 0.05 && z > 1.6) c.multiplyScalar(0.25);
      },
    ],
    1,
    { dark: 0.6 },
  );
  f.add(mold('bullJaw', BJAWF, [-0.3, 0.8, 1.05], [0.3, 1.5, 1.72], 0.022), 'fur', ['#56463c', fur], 2, { dark: 0.6 });
  f.add(
    mold('bullHorn', HORNF, [-1.1, 1.45, 1.0], [1.1, 2.28, 1.5], 0.021),
    'horn',
    [
      '#a3967f',
      (x, y, z, c) => {
        const a = Math.abs(x);
        c.multiplyScalar(0.72 + 0.45 * noise(a * 16, y * 14 + z * 9));
        c.lerp(c3B.set('#6d6152'), 0.75 * ss(1.95, 2.18, y)); // darker at the ends
      },
    ],
    1,
    { dark: 0.6 },
  );
  f.add(mold('bullTail', BTAILF, [-0.12, 0.46, -1.45], [0.12, 1.48, -1.0], 0.024), 'hair', ['#241c18', fur], 3, { dark: 0.7 });
  // the grin: a dark mouth, teeth above and below
  const up = new Batch().of('wet'),
    lo = new Batch().of('tooth'),
    g1 = new Batch().of('lens');
  up.add(new T.SphereGeometry(1, 18, 12).scale(0.15, 0.06, 0.16), 0, 1.16, 1.42, '#5a1f22');
  up.of('tooth');
  for (let i = -4; i < 5; i++) {
    const a = i * 0.27,
      x = Math.sin(a) * 0.142,
      z = 1.462 + Math.cos(a) * 0.17,
      l = Math.abs(i) * 0.006; // the corners of the mouth go up
    up.rb(x, 1.132 + l, z, 0.0338, 0.068, 0.026, 0.008, '#f2ead6', 0, a);
    lo.rb(x * 0.93, 1.128 + l, z - 0.022, 0.0318, 0.05, 0.022, 0.0075, '#e6dabf', 0, a);
  }
  // sunglasses, made for a wide head
  for (const s of [-1, 1]) {
    const lens = new T.SphereGeometry(1, 24, 14).scale(0.128, 0.105, 0.03);
    g1.add(lens, s * 0.145, 1.535, 1.56, '#0b0f14', 0, s * 0.3, -0.42);
    up.of('chrome').add(
      new T.TorusGeometry(1, 0.075, 8, 30).scale(0.132, 0.109, 0.12),
      s * 0.145,
      1.535,
      1.562,
      '#c9ccd0',
      0,
      s * 0.3,
      -0.42,
    );
    up.limb([s * 0.265, 1.57, 1.51], [s * 0.3, 1.53, 1.16], 0.009, 0.009, '#c9ccd0', 6);
  }
  up.limb([-0.05, 1.58, 1.592], [0.05, 1.58, 1.592], 0.009, 0.009, '#c9ccd0', 6).limb(
    [-0.11, 1.635, 1.555],
    [0.11, 1.635, 1.555],
    0.008,
    0.008,
    '#c9ccd0',
    6,
  );
  f.batch(up, 1).batch(lo, 2).batch(g1, 1);
  const g = new T.Group(),
    root = new T.Bone(),
    head = new T.Bone(),
    jaw = new T.Bone(),
    tail = new T.Bone();
  head.position.copy(BULLH.a);
  jaw.position.copy(BULLH.j).sub(BULLH.a);
  tail.position.copy(BULLH.t);
  g.add(root);
  root.add(head, tail);
  head.add(jaw);
  g.updateMatrixWorld(true);
  g.add(f.skin([root, head, jaw, tail], 2.6, 1.1));
  Object.assign(g, { head, jaw, tail, root, laugh: 0, look: 0 });
  g.position.copy(BULLP);
  g.rotation.y = 0.62;
  g.scale.setScalar(1.12);
  scene.add(g);
  return g;
};
/* he breathes, waves his tail, looks at whoever comes close, and now and then he finds something funny */
let bullT = 9,
  bullN = 0;
function drawBull(dt) {
  if (HERE.k) {
    if (bull) bull.visible = false;
    return;
  }
  if (!bull) {
    if (bull === null) {
      bull = undefined;
      whenIdle(() => (bull = mkBull()));
    }
    return;
  }
  const d = Math.hypot(P.p.x - BULLP.x, P.p.z - BULLP.z);
  bull.visible = Math.hypot(look.x - BULLP.x, look.z - BULLP.z) < 130;
  if (!bull.visible) return;
  bull.position.y = height(BULLP.x, BULLP.z);
  if ((bullT -= dt) <= 0) {
    bullT = 14 + Math.random() * 16;
    if (d < 40) bullLaugh(0.5);
  }
  bull.laugh = Math.max(0, bull.laugh - dt);
  const l = ss(0, 0.35, bull.laugh),
    to =
      d < 13
        ? Math.max(-0.75, Math.min(0.75, wrapA(Math.atan2(P.p.x - BULLP.x, P.p.z - BULLP.z) - bull.rotation.y)))
        : 0.22 * Math.sin(t * 0.23);
  bull.look += (to - bull.look) * Math.min(1, dt * 2.2);
  bull.head.rotation.set(
    0.03 * Math.sin(t * 1.3) - l * (0.16 + 0.07 * Math.sin(t * 17)),
    bull.look,
    0.05 * Math.sin(t * 0.61) + l * 0.05 * Math.sin(t * 8.5),
  );
  bull.jaw.rotation.x = 0.1 + 0.02 * Math.sin(t * 1.3) + l * (0.2 + 0.16 * Math.sin(t * 17));
  bull.tail.rotation.set(-0.08, 0, 0.32 * Math.sin(t * 1.7) * (0.4 + 0.6 * ss(-0.2, 0.8, Math.sin(t * 0.31))));
  const b = 1 + 0.008 * Math.sin(t * 1.9);
  bull.root.scale.set(b, 1, 1);
}
/* the shade under him: a wide soft one, and one at each hoof */
function bullShade() {
  const { x, y, z } = bull.position,
    a = bull.rotation.y,
    s = Math.sin(a),
    c = Math.cos(a);
  blobL(x - s * 0.15, y, z - c * 0.15, a, 1.7, 3.1, 0.75);
  for (const [q, w] of [
    [0.31, 0.58],
    [-0.31, 0.58],
    [0.32, -1],
    [-0.32, -1],
  ])
    blobL(x + c * q + s * w, y, z - s * q + c * w, a, 0.5, 0.6, 1.1);
}
function bullLaugh(vol = 1) {
  if (bull) bull.laugh = 1.9;
  playSound('bull', A.copy(BULLP).setY(1.5), vol);
}
const BULLSAY = [
  'He laughs. Nothing worries him.',
  'He has seen many blocks, and he liked them all.',
  'He takes the sunglasses off only for eclipses.',
  'He waits for the next slot. He has time.',
  'He would like a photo. Press the camera and smile.',
];
function bullHello() {
  P.dir = Math.atan2(BULLP.x - P.p.x, BULLP.z - P.p.z);
  gesture('hello');
  bullLaugh();
  say('Classic Bull', BULLSAY[bullN++ % BULLSAY.length], 3);
}
