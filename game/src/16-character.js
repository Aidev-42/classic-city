/* ================= Your character ================= */
const LK = [
  { k: 'Skin', c: ['#f2cba8', '#e6ae86', '#c98a63', '#a36a45', '#7a4a30', '#4f2f20'] },
  { k: 'Hair', o: ['Short', 'Bald', 'Long', 'Bun', 'Mohawk', 'Afro', 'Spikes'] },
  { k: 'Hair colour', c: ['#3a2418', '#111418', '#c9a25a', '#a23b1f', '#e8e4dc', '#ff4f9a', '#4AE220', '#35a8ff', '#9a5cff'] },
  { k: 'Outfit', o: ['Hoodie', 'Coat', 'Vest', 'Armour'] },
  { k: 'Outfit colour', c: ['#1f8a3a', '#e4573d', '#2f6fd0', '#f2b632', '#8a4fd8', '#1d2530', '#f3f3ee', '#ff7ab0', '#2aa79b', '#7a4a32'] },
  { k: 'Trousers', c: ['#26303a', '#4a3a30', '#e8e2d4', '#2c4a7a', '#5a2f4a', '#111418'] },
  { k: 'Scarf', c: ['#4AE220', '#ff4f9a', '#35dcff', '#ffd24a', '#ffffff', '#e4573d', 'none'] },
  { k: 'Hat', o: ['None', 'Cap', 'Beanie', 'Headphones', 'Top hat', 'Helmet', 'Visor', 'Crown', 'Snail'], l: [0, 0, 0, 2, 2, 3, 4, 6, 8] },
  { k: 'Face', o: ['Plain', 'Glasses', 'Shades', 'Moustache', 'Beard'] },
  { k: 'Back', o: ['Nothing', 'Backpack', 'Cape', 'Jetpack', 'Wings', 'Light cape'], l: [0, 0, 2, 5, 7, -1] },
];
const DEF = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  fixLook = a =>
    LK.map((q, i) => {
      const n = (q.c || q.o).length,
        v = Array.isArray(a) ? a[i] | 0 : DEF[i];
      return v >= 0 && v < n ? v : DEF[i];
    });
/* where the plates of the armour sit: [bones, matrix], for one side */
const PADF = (x, y, z) => {
    let d = sdE(x, y, z, 0.1, 0.086, 0.104);
    d -= 0.006 * hill(y, -0.012, 0.009) + 0.005 * hill(y, 0.03, 0.007);
    return Math.max(smx(d, -sdE(x, y + 0.004, z, 0.087, 0.074, 0.09), 0.004), -0.02 - y);
  },
  BRACEF = (x, y, z) => {
    let d = sdC(x, y, z, 0, -0.05, 0.002, 0, -0.215, 0.004, 0.061, 0.05);
    d -= 0.005 * (hill(y, -0.065, 0.008) + hill(y, -0.2, 0.008));
    return Math.max(d, -0.212 - y, y + 0.055);
  },
  SCARFF = (x, y, z) => {
    const a = Math.atan2(x, z + 0.012),
      r = Math.hypot(x, z + 0.012),
      w = 0.0032 * Math.sin(a * 5 + (y - 1.69) * 55) + 0.0022 * Math.sin(a * 9 - (y - 1.69) * 70 + z * 20);
    return smn(
      Math.hypot(r - 0.096, (y - 1.665 + 0.016 * Math.cos(a)) * 0.95) - 0.03 - w,
      Math.hypot(r - 0.086, (y - 1.708 + 0.012 * Math.cos(a - 0.7)) * 0.95) - 0.027 - w,
      0.006,
    );
  },
  PACKF = (x, y, z) => {
    let d = sdR(x, y - 1.4, z + 0.255, 0.165, 0.225, 0.098, 0.07) - 0.008 * (noise(x * 14, y * 12) - 0.5);
    d = smn(d, sdR(x, y - 1.31, z + 0.35, 0.12, 0.1, 0.05, 0.04), 0.012); // the pocket
    d = smn(d, sdE(x, y - 1.595, z + 0.255, 0.16, 0.055, 0.105), 0.012); // the lid
    return d + 0.006 * hill(y, 1.565, 0.006);
  };
/* lod: 1 for you, more for the others, who are never as close to the camera */
function avatar(look, lod = 1) {
  const L = fixLook(look),
    v = i => (LK[i].c ? LK[i].c[L[i]] : L[i]),
    g = new T.Group(),
    F1 = new Flesh(),
    b = new Batch(),
    hb = new Batch(),
    bk = new Batch(),
    bf = new Flesh(),
    sk = v(0),
    hc = v(2),
    oc = v(4),
    h = v(1) > 2 && [1, 2, 4, 5, 7, 8].includes(v(7)) ? 0 : v(1),
    o = v(3),
    tr = v(5);
  legsOn(F1, tr, lod);
  handsOn(F1, sk, lod);
  shoesOn(F1, o === 1 || o === 3, ['#e9e5da', '#33251b', '#7a4f30', '#2b2f33'][o], ['#f2efe6', '#17120e', '#e6dcc6', '#15181a'][o], lod);
  if (o === 0) {
    topOn(F1, 'hoodie', oc, 0, lod);
    b.of('cotton')
      .limb([0.034, 1.625, 0.112], [0.037, 1.54, 0.144], 0.0055, 0.0055, '#ece7da', 6)
      .limb([0.037, 1.54, 0.144], [0.04, 1.44, 0.159], 0.0055, 0.0055, '#ece7da', 6)
      .limb([-0.034, 1.625, 0.112], [-0.037, 1.54, 0.144], 0.0055, 0.0055, '#ece7da', 6)
      .limb([-0.037, 1.54, 0.144], [-0.041, 1.415, 0.159], 0.0055, 0.0055, '#ece7da', 6)
      .of('chrome')
      .ball(0.04, 1.435, 0.159, 0.0075, '#c9cdcd', 0, 0)
      .ball(-0.041, 1.41, 0.159, 0.0075, '#c9cdcd', 0, 0);
  }
  if (o === 1) {
    topOn(F1, 'shirt', '#e3ded1', 0, lod, TOPS.coat[0]);
    topOn(F1, 'coat', oc, 0, lod);
    const belt = mold(
      'belt' + lod,
      (x, y, z) => Math.max(trunk(x, y, z) - 0.024, Math.abs(y - 1.13) - 0.021),
      [-0.24, 1.05, -0.2],
      [0.24, 1.21, 0.2],
      0.0125 * lod,
    );
    F1.add(belt, 'leather', '#3a2618', wTop, { dark: 0.3 });
    b.of('chrome')
      .rb(0.004, 1.13, 0.137, 0.052, 0.05, 0.012, 0.005, '#b59a5a')
      .of('leather')
      .rb(0.004, 1.13, 0.14, 0.03, 0.028, 0.012, 0.004, '#3a2618');
    b.of('chrome');
    for (const [y, z] of [
      [1.27, 0.131],
      [1.02, 0.137],
      [0.92, 0.148],
      [0.82, 0.163],
    ])
      b.add(new T.CylinderGeometry(0.0125, 0.0125, 0.007, 14), 0.042, y, z, '#a98c52', 0, 0, Math.PI / 2 - 0.08);
  }
  if (o === 2) {
    topOn(F1, 'shirt', '#e3ded1', 0, lod, (x, y, z) => (y > 1.635 ? 1 : TOPS.vest[0](x, y, z)));
    topOn(F1, 'vest', oc, 0, lod);
    b.of('chrome');
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) b.ball(s * 0.03, 1.05 + i * 0.045, 0.136 + 0.012 * hill(i, 7, 3), 0.004, '#c9cdcd', 0, 0);
  }
  if (o === 3) {
    topOn(F1, 'suit', oc, 0, lod, TOPS.plate[0]);
    topOn(F1, 'plate', '#9aa3a8', 'chrome', lod);
    const pad = mold('pad' + lod, PADF, [-0.13, -0.05, -0.13], [0.13, 0.11, 0.13], 0.0095 * lod),
      br = mold('brace' + lod, BRACEF, [-0.08, -0.24, -0.08], [0.08, -0.03, 0.08], 0.0095 * lod),
      kn = mold('kneecap' + lod, KNEEF, [-0.1, -0.36, -0.06], [0.1, 0.1, 0.12], 0.013 * lod);
    for (const s of [-1, 1]) {
      F1.add(pad, 'chrome', '#a7afb3', [BN.arm + side(s), 0.6, BN.spine, 0.4], {
        at: new T.Matrix4().makeRotationZ(-s * 0.32).setPosition(s * 0.207, 1.607, -0.002),
        dark: 0.4,
      });
      F1.add(br, 'chrome', '#8f989c', BN.elb + side(s), { at: atArm(s), dark: 0.4 });
      F1.add(kn, 'chrome', '#8f989c', BN.knee + side(s), { at: new T.Matrix4().setPosition(s * 0.083, 0.54, 0.006), dark: 0.4 });
    }
    b.of('light').add(new T.CylinderGeometry(0.022, 0.022, 0.012, 20), 0, 1.44, 0.158, LED, 1.8, 0, Math.PI / 2);
    b.of('chrome').add(new T.TorusGeometry(0.027, 0.006, 8, 24), 0, 1.44, 0.156, '#5b6266');
  }
  face(F1, sk, hc, (L[0] * 7 + L[2] * 3 + L[1]) % IRIS.length, lod);
  hairOn(F1, h, hc, lod, HATS[{ 1: 'cap', 2: 'beanie', 4: 'cap', 5: 'helmet' }[v(7)]]);
  const t = v(7),
    soft = (k, m, c, lo = HBOX[0], hi = HBOX[1], at = headAt, hq = 0.0098) =>
      F1.add(mold('hat-' + k + lod, HATS[k], lo, hi, hq * lod), m, c, BN.head, { at, dark: 0.55 });
  if (t === 1) soft('cap', 'cotton', oc);
  if (t === 2) {
    soft('beanie', 'knit', oc);
    soft(
      'pom',
      'cotton',
      '#ece7da',
      [-0.06, -0.06, -0.06],
      [0.06, 0.06, 0.06],
      new T.Matrix4().setPosition(0, HEADY + 0.262, -0.012),
      0.0085,
    );
  }
  if (t === 3) {
    hb.of('rubber').add(new T.TorusGeometry(0.45, 0.04, 12, 40, Math.PI), 0, 1.8, -0.02, '#23272a');
    hb.of('chrome').add(new T.TorusGeometry(0.475, 0.014, 8, 40, Math.PI), 0, 1.8, -0.02, '#aab1b4');
    for (const s of [-1, 1])
      hb.of('leather')
        .add(new T.TorusGeometry(0.115, 0.05, 12, 28).rotateY(Math.PI / 2), s * 0.385, 1.68, 0, '#1b1e20')
        .of('paint')
        .add(new T.CylinderGeometry(0.135, 0.15, 0.09, 28), s * 0.445, 1.68, 0, '#2b3034', 0, 0, 0, -s * (Math.PI / 2))
        .of('light')
        .add(new T.TorusGeometry(0.088, 0.011, 8, 28).rotateY(Math.PI / 2), s * 0.492, 1.68, 0, LED, 1.4);
  }
  if (t === 4)
    hb.of('cotton')
      .add(
        new T.LatheGeometry(
          [
            [0, 0.03],
            [0.4, 0.03],
            [0.54, 0.05],
            [0.575, 0.075],
            [0.56, 0.085],
            [0.52, 0.06],
            [0.37, 0.05],
            [0.345, 0.12],
            [0.34, 0.35],
            [0.365, 0.56],
            [0.36, 0.585],
            [0.33, 0.595],
            [0, 0.6],
          ].map(q => new T.Vector2(...q)),
          40,
        ),
        0,
        2.0,
        -0.03,
        '#1b1d1f',
      )
      .add(new T.CylinderGeometry(0.349, 0.36, 0.1, 40, 1, true), 0, 2.11, -0.03, '#7a2c30');
  if (t === 5) {
    soft('helmet', 'paint', oc);
    hb.of('leather')
      .limb([-0.37, 1.66, 0.1], [-0.14, 1.27, 0.2], 0.018, 0.018, '#1d2022', 7)
      .limb([0.37, 1.66, 0.1], [0.14, 1.27, 0.2], 0.018, 0.018, '#1d2022', 7);
  }
  if (t === 6) {
    hb.of('paint')
      .add(new T.CylinderGeometry(0.425, 0.425, 0.2, 40, 1, true, -1.1, 2.2), 0, 1.69, 0.02, '#14181a')
      .of('rubber')
      .add(new T.TorusGeometry(0.4, 0.03, 10, 40).scale(0.95, 1, 1), 0, 1.7, -0.01, '#1d2022', 0, 0, Math.PI / 2)
      .of('light')
      .add(new T.CylinderGeometry(0.43, 0.43, 0.03, 40, 1, true, -1, 2), 0, 1.69, 0.02, CY, 1.6);
  }
  if (t === 7) {
    hb.of('gold')
      .add(new T.CylinderGeometry(0.385, 0.365, 0.16, 40, 1, true), 0, 2.06, -0.03, '#e0b050')
      .add(new T.CylinderGeometry(0.355, 0.375, 0.16, 40, 1, true).scale(-1, 1, 1), 0, 2.06, -0.03, '#8a6a2a')
      .add(new T.TorusGeometry(0.375, 0.02, 8, 40).rotateX(Math.PI / 2), 0, 1.985, -0.03, '#e0b050');
    for (let i = 0; i < 8; i++) {
      const x = Math.cos(i * 0.785) * 0.37,
        z = Math.sin(i * 0.785) * 0.37 - 0.03;
      hb.of('gold')
        .add(new T.ConeGeometry(0.075, 0.2, 10), x, 2.23, z, '#e0b050')
        .ball(x, 2.34, z, 0.03, '#e0b050', 0, 1);
      hb.of('gem').ball(x * 1.03, 2.07, z * 1.03, 0.034, i % 2 ? '#c02040' : '#2050c0', 0, 1);
    }
  }
  if (t === 8) {
    const at = new T.Matrix4().makeScale(0.25, 0.25, 0.25).setPosition(0, HEADY + 0.182, -0.03);
    const [a, q] = snailM();
    F1.add(a, 'wet', '#a58e68', BN.head, { at });
    F1.add(
      q,
      'paint',
      ['#b07a3e', (x, y, z, c) => c.multiplyScalar(0.62 + 0.75 * (0.5 + 0.5 * Math.sin(Math.hypot(y - 0.46, z + 0.12) * 46)))],
      BN.head,
      { at },
    );
  }
  const f = v(8),
    X1 = EYE[0] * HQ,
    Y1 = HEADY + EYE[1] * HQ - 0.002,
    Z1 = (EYE[2] + EYE[3]) * HQ + 0.016,
    fb = new Batch();
  if (f === 1)
    for (const s of [-1, 1])
      fb.of('paint')
        .add(new T.TorusGeometry(0.0345, 0.0042, 10, 32), s * (X1 + 0.002), Y1, Z1, '#15181a', 0, s * 0.12)
        .limb([s * (X1 + 0.036), Y1 + 0.006, Z1 - 0.004], [s * 0.129, Y1 + 0.006, -0.004], 0.0036, 0.0036, '#15181a', 6)
        .limb([s * 0.013, Y1 + 0.005, Z1 + 0.002], [0, Y1 + 0.009, Z1 + 0.004], 0.0034, 0.0034, '#15181a', 6);
  if (f === 2) {
    for (const s of [-1, 1])
      fb.of('paint')
        .rb(s * (X1 + 0.003), Y1 - 0.002, Z1, 0.074, 0.046, 0.012, 0.0055, '#07090a', 0, s * 0.14)
        .limb([s * (X1 + 0.036), Y1 + 0.013, Z1 - 0.006], [s * 0.129, Y1 + 0.006, -0.004], 0.0044, 0.0036, '#15181a', 6);
    fb.rb(0, Y1 + 0.013, Z1 + 0.003, 0.03, 0.008, 0.008, 0.003, '#07090a');
  }
  if (f === 3 || f === 4)
    F1.add(mold('tash' + lod, BEARDS.tash, [-0.06, -0.09, 0.07], [0.06, -0.04, 0.15], 0.0052 * lod), 'hair', hc, BN.head, { at: headAt });
  if (f === 4)
    F1.add(mold('beard' + lod, BEARDS.beard, [-0.15, -0.23, -0.06], [0.15, 0.03, 0.16], 0.0078 * lod), 'hair', hc, BN.head, {
      at: headAt,
      dark: 0.6,
    });
  if (hb.p.length) F1.batch(hb, BN.head, hatAt);
  if (fb.p.length) F1.batch(fb, BN.head);
  if (L[6] < 6)
    F1.add(
      mold('scarf' + lod, SCARFF, [-0.17, 1.58, -0.18], [0.17, 1.79, 0.16], 0.013 * lod),
      'knit',
      LK[6].c[L[6]],
      [BN.spine, 0.6, BN.head, 0.4],
      {
        dark: 0.7,
      },
    );
  if (b.p.length) F1.batch(b, wTop);
  const k = v(9),
    cl = (x, y, z, w, hh, c, gl, e) => {
      const p = new T.BoxGeometry(w, hh, 0.016, 18, 14, 1),
        q = p.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const f1 = 0.5 - q.getY(i) / hh;
        q.setX(i, q.getX(i) * (0.62 + f1 * 0.45));
        q.setZ(i, q.getZ(i) - f1 * f1 * 0.16 + Math.cos((q.getX(i) / w) * 20) * 0.026 * f1 - q.getX(i) * q.getX(i) * -1.5 * (1 - f1));
        q.setY(i, q.getY(i) - q.getX(i) * q.getX(i) * 1.5 * Math.max(0, 1 - f1 * 2)); // it lies over the shoulders
      }
      p.computeVertexNormals();
      return bk.of(gl > 0.6 ? 'light' : 'cotton').add(p, x, y, z, c, gl, 0, e);
    };
  if (k === 1) {
    bf.add(mold('pack' + lod, PACKF, [-0.2, 1.14, -0.42], [0.2, 1.68, -0.12], 0.0145 * lod), 'cotton', '#6b5638', 0, { dark: 0.6 });
    for (const s of [-1, 1]) {
      const q = [
        [s * 0.1, 1.6, -0.17],
        [s * 0.112, 1.665, -0.03],
        [s * 0.118, 1.62, 0.09],
        [s * 0.128, 1.45, 0.148],
        [s * 0.155, 1.3, 0.1],
        [s * 0.16, 1.24, -0.16],
      ];
      for (let i = 0; i < 5; i++) bk.of('leather').limb(q[i], q[i + 1], 0.0165, 0.0165, '#4a3421', 7);
      bk.rb(s * 0.07, 1.5, -0.36, 0.028, 0.15, 0.012, 0.005, '#4a3421')
        .of('chrome')
        .rb(s * 0.07, 1.45, -0.368, 0.034, 0.03, 0.01, 0.004, '#b9a06a');
    }
  }
  if (k === 2 || k === 5) {
    cl(0, 1.15, -0.2, 0.62, 1.05, k === 5 ? '#16201d' : L[6] === 6 ? '#7a2434' : LK[6].c[L[6]], 0, 0.05);
    if (k === 5)
      for (let i = 0; i < 3; i++) bk.of('light').box(0, 1.42 - i * 0.2, -0.24 - i * 0.045, 0.3, 0.05, 0.02, [GR, CY, PK][i], 1.6);
  }
  if (k === 3)
    for (const s of [-1, 1])
      bk.of('chrome')
        .add(new T.CapsuleGeometry(0.085, 0.34, 10, 26), s * 0.1, 1.42, -0.26, '#c3c9cb')
        .add(new T.TorusGeometry(0.087, 0.009, 8, 28).rotateX(Math.PI / 2), s * 0.1, 1.54, -0.26, '#5b6266')
        .add(new T.TorusGeometry(0.087, 0.009, 8, 28).rotateX(Math.PI / 2), s * 0.1, 1.3, -0.26, '#5b6266')
        .of('leather')
        .rb(s * 0.1, 1.42, -0.17, 0.05, 0.3, 0.05, 0.02, '#3a2618')
        .of('metal')
        .cyl(s * 0.1, 1.08, -0.26, 0.05, 0.075, 0.1, '#3a3f42', 0, 20)
        .of('light')
        .cyl(s * 0.1, 0.98, -0.26, 0.05, 0.02, 0.1, '#ffb050', 2.6, 12);
  if (k === 4)
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const a = 0.25 + i * 0.2;
        bk.of('cotton').add(
          new T.SphereGeometry(1, 12, 8).scale(0.055, 0.36 - i * 0.025, 0.02).translate(0, -0.26, 0),
          s * (0.1 + i * 0.085),
          1.72 - i * 0.012,
          -0.2 - i * 0.012,
          '#e6e4dc',
          0,
          0,
          -0.1,
          s * (1.5 - a),
        );
      }
  flesh(g, F1);
  if (k) {
    g.cape = new T.Group();
    g.cape.position.set(0, 1.62 - SPN, -0.13);
    g.cape.soft = k === 2 || k === 5;
    const m = bf.batch(bk).mesh();
    m.position.set(0, -1.62, 0.13);
    g.cape.add(m);
    g.spine.add(g.cape);
  }
  if (L[6] < 6) {
    const e = new Batch().of('knit').rb(0, 0, -0.25, 0.115, 0.022, 0.52, 0.009, LK[6].c[L[6]]).mesh('body');
    e.position.set(0.05, 1.68 - SPN, -0.09);
    g.spine.add(e);
    g.scarf = e;
  }
  pose(g, 0, 0, 0);
  g.scale.setScalar(1.08);
  return g;
}
const wearNote = 0;
function wear() {
  const o = hero;
  hero = avatar(G.look);
  (IN ? scI : scene).add(hero);
  o.removeFromParent();
  o.traverse(x => x.geometry?.dispose());
}
const level = () => Math.floor(Math.sqrt(G.xp / 30)) + 1,
  XPn = l => 30 * (l - 1) ** 2;
function xp(n) {
  const a = level();
  G.xp += n;
  if (level() > a) {
    say(`Level ${level()}`, LK.some(q => q.l?.includes(level())) ? 'New looks unlocked. Open Look.' : 'Keep going.', 3.5);
    sfx.build();
  }
}
