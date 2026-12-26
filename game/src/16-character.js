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
function avatar(look) {
  const L = fixLook(look),
    v = i => (LK[i].c ? LK[i].c[L[i]] : L[i]),
    g = new T.Group(),
    b = new Batch(),
    hb = new Batch(),
    bk = new Batch(),
    sk = v(0),
    hc = v(2),
    oc = v(4),
    h = v(1) > 2 && [1, 2, 4, 5, 7, 8].includes(v(7)) ? 0 : v(1),
    o = v(3),
    tr = v(5);
  let arm = oc,
    am = 'cloth';
  if (o === 0) {
    torso(b, oc, { b: tr });
    b.of('cloth');
    loft(
      b,
      [
        [1.0, 0.166, 0.117],
        [1.04, 0.17, 0.121],
        [1.12, 0.166, 0.117],
        [1.16, 0.15, 0.1],
      ],
      oc,
    );
    b.add(new T.TorusGeometry(0.098, 0.04, 12, 26).scale(1.1, 1.15, 1), 0, 1.665, -0.03, oc, 0, 0, Math.PI / 2 + 0.3)
      .rb(0, 1.2, 0.105, 0.2, 0.12, 0.04, 0.018, oc)
      .of('smooth')
      .limb([0.03, 1.62, 0.09], [0.035, 1.42, 0.133], 0.006, 0.006, '#e6e1d5', 5)
      .limb([-0.03, 1.62, 0.09], [-0.035, 1.4, 0.133], 0.006, 0.006, '#e6e1d5', 5);
  }
  if (o === 1) {
    torso(b, oc, { b: oc });
    b.of('cloth');
    loft(
      b,
      [
        [0.52, 0.225, 0.17],
        [0.54, 0.23, 0.175],
        [0.75, 0.205, 0.15],
        [0.98, 0.18, 0.125],
        [1.12, 0.165, 0.115],
        [1.2, 0.158, 0.11],
      ],
      oc,
    );
    b.of('smooth')
      .limb([0, 1.52, 0.127], [0, 1.15, 0.112], 0.005, 0.005, '#17120e', 5)
      .limb([0, 1.1, 0.115], [0, 0.56, 0.172], 0.005, 0.005, '#17120e', 5);
    b.of('cloth');
    for (const s of [-1, 1]) b.rb(s * 0.055, 1.545, 0.105, 0.085, 0.19, 0.025, 0.012, oc, 0, 0, -0.12, s * 0.42);
    b.of('smooth');
    for (let i = 0; i < 4; i++) b.ball(0.03, 1.4 - i * 0.13, 0.125 - Math.abs(i - 1) * 0.004, 0.011, '#b59a6a', 0, 0);
    loft(
      b.of('smooth'),
      [
        [1.13, 0.164, 0.116],
        [1.17, 0.164, 0.116],
      ],
      '#3a2a1c',
    );
  }
  if (o === 2) {
    arm = '#dcd8cc';
    torso(b, arm, { b: tr });
    b.of('cloth');
    loft(
      b,
      [
        [1.05, 0.172, 0.122],
        [1.13, 0.168, 0.12],
        [1.24, 0.163, 0.114],
        [1.38, 0.188, 0.128, 0.006],
        [1.5, 0.206, 0.134, 0.008],
        [1.58, 0.196, 0.122, 0.002],
        [1.63, 0.15, 0.1, -0.004],
        [1.67, 0.1, 0.08, -0.006],
      ],
      oc,
      26,
      0.42,
      5.44,
    );
  }
  if (o === 3) {
    am = 'smooth';
    torso(b, oc, { b: tr });
    b.of('metal');
    loft(
      b,
      [
        [1.26, 0.165, 0.118, 0.004],
        [1.34, 0.182, 0.134, 0.012],
        [1.46, 0.203, 0.148, 0.014],
        [1.55, 0.196, 0.134, 0.006],
        [1.6, 0.15, 0.1, 0],
      ],
      '#8a9194',
      26,
    );
    loft(
      b,
      [
        [1.1, 0.166, 0.118],
        [1.12, 0.17, 0.122],
        [1.17, 0.166, 0.118],
      ],
      '#5b6266',
      26,
    );
    for (const s of [-1, 1]) b.add(new T.SphereGeometry(0.105, 18, 10, 0, 7, 0, 1.7), s * 0.215, 1.565, 0, '#9aa1a4', 0, 0, 0, -s * 0.45);
    b.of('light').add(new T.CylinderGeometry(0.024, 0.024, 0.012, 18), 0, 1.46, 0.163, LED, 1.8, 0, Math.PI / 2);
  }
  b.of('skin').limb([0, 1.6, -0.01], [0, 1.76, 0.0], 0.07, 0.062, sk, 14);
  /* the head: every look keeps its own shape, drawn at human size */
  hb.of('skin')
    .add(new T.SphereGeometry(0.4, 30, 22).scale(0.84, 1.04, 0.96), 0, 1.79, 0.0, sk)
    .add(new T.SphereGeometry(0.3, 24, 16).scale(0.86, 0.86, 0.95), 0, 1.54, 0.075, sk)
    .add(new T.SphereGeometry(0.1, 14, 10).scale(0.95, 0.6, 0.7), 0, 1.35, 0.24, sk)
    .add(new T.SphereGeometry(0.05, 12, 10).scale(0.75, 1.7, 1.1), 0, 1.71, 0.375, sk, 0, 0, -0.18)
    .add(new T.SphereGeometry(0.05, 12, 8).scale(1.15, 0.75, 0.95), 0, 1.645, 0.405, sk);
  for (const s of [-1, 1]) {
    hb.of('skin')
      .add(new T.SphereGeometry(0.09, 12, 9).scale(0.38, 1.05, 0.75), s * 0.335, 1.7, -0.01, sk)
      .add(new T.SphereGeometry(0.1, 12, 9).scale(1.1, 0.8, 0.5), s * 0.165, 1.63, 0.245, sk)
      .add(new T.SphereGeometry(0.07, 12, 8).scale(1.2, 0.42, 0.55), s * 0.14, 1.815, 0.335, sk);
    hb.of('smooth')
      .add(new T.SphereGeometry(0.05, 14, 9).scale(1.05, 0.5, 0.5), s * 0.14, 1.765, 0.347, '#e9e5dc')
      .add(new T.SphereGeometry(0.025, 12, 8).scale(0.95, 1, 0.45), s * 0.14, 1.765, 0.367, '#2a1c12');
    hb.of('cloth').add(new T.SphereGeometry(0.05, 10, 6).scale(1.45, 0.22, 0.4), s * 0.145, 1.85, 0.355, hc, 0, 0, 0, -s * 0.1);
  }
  hb.of('skin')
    .add(new T.SphereGeometry(0.05, 12, 6).scale(1.55, 0.2, 0.5), 0, 1.523, 0.352, '#8f5348')
    .add(new T.SphereGeometry(0.05, 12, 6).scale(1.2, 0.24, 0.5), 0, 1.505, 0.348, '#a3665a');
  hb.of('cloth');
  const cap = (r, th, k) => hb.add(new T.SphereGeometry(r, 24, 12, 0, 7, 0, th).scale(0.9, 1.07, 1), 0, 1.8, -0.035, k);
  if (h === 0 || h === 2 || h === 3 || h === 6) cap(0.435, 1.3, hc);
  if (h === 0 || h === 2 || h === 3) hb.add(new T.SphereGeometry(0.42, 20, 12, 0, 7, 1.1, 0.9).scale(0.92, 1.05, 0.7), 0, 1.8, -0.12, hc);
  if (h === 2) hb.rb(0, 1.42, -0.27, 0.66, 0.75, 0.22, 0.1, hc);
  if (h === 3) hb.ball(0, 2.22, -0.2, 0.17, hc, 0, 2);
  if (h === 4)
    for (let i = 0; i < 9; i++) {
      const a = -0.75 + i * 0.26;
      hb.add(new T.BoxGeometry(0.07, 0.2, 0.12), 0, 1.8 + Math.cos(a) * 0.5, -0.04 - Math.sin(a) * 0.46, hc, 0, 0, -a);
    }
  if (h === 5) {
    for (let i = 0; i < 34; i++) {
      const y = 1 - (i / 33) * 1.15,
        r = Math.sqrt(Math.max(0, 1 - y * y)),
        a = i * 2.4,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      if (z > 0.55 && y < 0.35) continue;
      hb.ball(x * 0.42, 1.86 + y * 0.4, z * 0.4 - 0.06, 0.17, hc, 0, 1);
    }
  }
  if (h === 6)
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = 0.1 + 0.27 * Math.sqrt(i / 13);
      hb.add(
        new T.ConeGeometry(0.075, 0.3, 7),
        Math.cos(a) * r,
        2.24 - r * 0.45,
        Math.sin(a) * r - 0.05,
        hc,
        0,
        0,
        Math.sin(a) * r * 2,
        -Math.cos(a) * r * 2,
      );
    }
  const t = v(7);
  if (t === 1) {
    hb.of('cloth');
    cap(0.46, 1.25, oc);
    hb.add(new T.SphereGeometry(0.44, 20, 4, Math.PI * 1.18, Math.PI * 0.64, 1.35, 0.12).scale(0.85, 1, 1.65), 0, 2.02, 0, oc);
    hb.rb(0, 1.93, 0.5, 0.5, 0.05, 0.36, 0.02, oc, 0, 0, 0.12);
  }
  if (t === 2) {
    hb.of('cloth');
    cap(0.465, 1.35, oc);
    hb.add(new T.TorusGeometry(0.4, 0.07, 10, 28).scale(0.94, 1.04, 1), 0, 1.93, -0.03, oc, 0, 0, Math.PI / 2).ball(
      0,
      2.32,
      -0.03,
      0.1,
      '#e6e1d5',
      0,
      1,
    );
  }
  if (t === 3) {
    hb.of('smooth').add(new T.TorusGeometry(0.45, 0.04, 10, 28, Math.PI), 0, 1.8, -0.02, '#1d2022');
    for (const s of [-1, 1])
      hb.add(new T.CylinderGeometry(0.15, 0.15, 0.12, 20), s * 0.41, 1.72, 0, '#1d2022', 0, 0, 0, Math.PI / 2)
        .of('light')
        .add(new T.TorusGeometry(0.09, 0.012, 6, 20).rotateY(Math.PI / 2), s * 0.475, 1.72, 0, LED, 1.4)
        .of('smooth');
  }
  if (t === 4)
    hb.of('cloth')
      .cyl(0, 2.02, -0.03, 0.56, 0.56, 0.035, '#17191a', 0, 30)
      .cyl(0, 2.04, -0.03, 0.36, 0.34, 0.52, '#17191a', 0, 28)
      .cyl(0, 2.06, -0.03, 0.35, 0.35, 0.1, '#5a2a2a', 0, 28);
  if (t === 5) {
    hb.of('smooth');
    hb.add(new T.SphereGeometry(0.5, 28, 16, 0, 7, 0, 1.75).scale(0.95, 1.05, 1.05), 0, 1.8, -0.03, oc)
      .box(0, 2.16, -0.05, 0.12, 0.17, 0.62, '#e6e1d5')
      .limb([-0.4, 1.7, 0.1], [-0.12, 1.36, 0.26], 0.02, 0.02, '#1d2022', 6)
      .limb([0.4, 1.7, 0.1], [0.12, 1.36, 0.26], 0.02, 0.02, '#1d2022', 6);
  }
  if (t === 6) {
    hb.of('smooth')
      .add(new T.CylinderGeometry(0.44, 0.44, 0.2, 28, 1, true, -1.1, 2.2), 0, 1.76, 0, '#14181a')
      .add(new T.TorusGeometry(0.41, 0.03, 8, 28).scale(0.95, 1, 1), 0, 1.76, -0.02, '#1d2022', 0, 0, Math.PI / 2)
      .of('light')
      .add(new T.CylinderGeometry(0.445, 0.445, 0.03, 28, 1, true, -1, 2), 0, 1.76, 0, CY, 1.6);
  }
  if (t === 7) {
    hb.of('gold')
      .add(new T.CylinderGeometry(0.38, 0.36, 0.16, 28, 1, true), 0, 2.08, -0.03, '#d0a040')
      .add(new T.CylinderGeometry(0.35, 0.37, 0.16, 28, 1, true), 0, 2.08, -0.03, '#8a6a2a', 0, 0, Math.PI);
    for (let i = 0; i < 8; i++)
      hb.add(new T.ConeGeometry(0.075, 0.2, 8), Math.cos(i * 0.785) * 0.36, 2.25, Math.sin(i * 0.785) * 0.36 - 0.03, '#d0a040').ball(
        Math.cos(i * 0.785) * 0.37,
        2.36,
        Math.sin(i * 0.785) * 0.37 - 0.03,
        0.03,
        '#d0a040',
        0,
        0,
      );
  }
  if (t === 8) {
    hb.of('smooth')
      .add(new T.SphereGeometry(0.24, 20, 14).scale(0.7, 1, 1), 0, 2.4, -0.1, '#9a6a35')
      .add(new T.SphereGeometry(1, 16, 8).scale(0.12, 0.07, 0.4), 0, 2.22, 0.02, '#8f7a58')
      .limb([-0.04, 2.3, 0.32], [-0.08, 2.45, 0.38], 0.018, 0.012, '#8f7a58', 6)
      .limb([0.04, 2.3, 0.32], [0.08, 2.45, 0.38], 0.018, 0.012, '#8f7a58', 6);
    for (const s of [-1, 1]) hb.add(new T.TorusGeometry(0.16, 0.035, 8, 22).rotateY(Math.PI / 2), s * 0.13, 2.4, -0.1, '#b58348');
  }
  const f = v(8);
  hb.of('smooth');
  if (f === 1)
    for (const s of [-1, 1])
      hb.add(new T.TorusGeometry(0.095, 0.013, 8, 22), s * 0.14, 1.76, 0.4, '#1d2022').limb(
        [s * 0.23, 1.77, 0.39],
        [s * 0.35, 1.77, 0.05],
        0.01,
        0.01,
        '#1d2022',
        5,
      );
  if (f === 2)
    hb.rb(-0.14, 1.76, 0.39, 0.21, 0.13, 0.04, 0.02, '#0b0d0e')
      .rb(0.14, 1.76, 0.39, 0.21, 0.13, 0.04, 0.02, '#0b0d0e')
      .box(0, 1.78, 0.4, 0.1, 0.02, 0.03, '#0b0d0e');
  hb.of('cloth');
  if (f === 3) hb.add(new T.SphereGeometry(0.09, 12, 8).scale(1.35, 0.35, 0.5), 0, 1.57, 0.36, hc);
  if (f === 4)
    hb.add(new T.SphereGeometry(0.31, 20, 12, 0, 7, 1.45, 1.4).scale(0.96, 0.95, 0.92), 0, 1.54, 0.085, hc).add(
      new T.SphereGeometry(0.09, 12, 8).scale(1.35, 0.35, 0.5),
      0,
      1.57,
      0.36,
      hc,
    );
  const k = v(9),
    cl = (x, y, z, w, hh, c, gl, e) => {
      const p = new T.BoxGeometry(w, hh, 0.025, 6, 10, 1),
        q = p.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const f1 = 0.5 - q.getY(i) / hh;
        q.setX(i, q.getX(i) * (0.62 + f1 * 0.45));
        q.setZ(i, q.getZ(i) - f1 * f1 * 0.16 + Math.cos((q.getX(i) / w) * 9) * 0.03 * f1);
      }
      p.computeVertexNormals();
      return bk.of(gl > 0.6 ? 'light' : 'cloth').add(p, x, y, z, c, gl, 0, e);
    };
  if (k === 1)
    bk.of('cloth')
      .rb(0, 1.42, -0.27, 0.36, 0.5, 0.22, 0.09, '#5a4a34')
      .rb(0, 1.3, -0.4, 0.27, 0.22, 0.08, 0.04, '#6b5a40')
      .of('smooth')
      .rb(-0.13, 1.46, -0.02, 0.05, 0.44, 0.36, 0.02, '#3a3022')
      .rb(0.13, 1.46, -0.02, 0.05, 0.44, 0.36, 0.02, '#3a3022');
  if (k === 2 || k === 5) {
    cl(0, 1.17, -0.2, 0.62, 1.05, k === 5 ? '#16201d' : L[6] === 6 ? '#7a2434' : LK[6].c[L[6]], 0, 0.05);
    if (k === 5) for (let i = 0; i < 3; i++) bk.of('light').box(0, 1.42 - i * 0.2, -0.24 - i * 0.045, 0.3, 0.05, 0.02, [GR, CY, PK][i], 1.6);
  }
  if (k === 3)
    for (const s of [-1, 1])
      bk.of('metal')
        .add(new T.CapsuleGeometry(0.085, 0.34, 6, 18), s * 0.1, 1.42, -0.24, '#b9bfc1')
        .cyl(s * 0.1, 1.08, -0.24, 0.05, 0.075, 0.1, '#3a3f42', 0, 16)
        .of('light')
        .cyl(s * 0.1, 0.98, -0.24, 0.05, 0.02, 0.1, '#ffb050', 2.6, 12);
  if (k === 4)
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const a = 0.25 + i * 0.2;
        bk.of('cloth').add(
          new T.SphereGeometry(1, 8, 6).scale(0.055, 0.36 - i * 0.025, 0.02).translate(0, -0.26, 0),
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
  limbs(g, tr, arm, sk, am);
  const hang1 = (q, p, y, z = 0) => {
    const m = q.mesh('free');
    m.position.set(0, -y, -z);
    p.add(m);
    return m;
  };
  hang1(b, g.spine, SPN);
  hang1(new Batch().into(hb, new T.Matrix4().makeScale(0.44, 0.44, 0.44).setPosition(0, HEADY - 1.72 * 0.44, 0.01)), g.head, NECK);
  if (k) {
    g.cape = new T.Group();
    g.cape.position.set(0, 1.62 - SPN, -0.13);
    g.cape.soft = k === 2 || k === 5;
    hang1(bk, g.cape, 1.62, -0.13);
    g.spine.add(g.cape);
  }
  if (L[6] < 6) {
    const c = LK[6].c[L[6]],
      q = new Batch()
        .of('cloth')
        .add(new T.TorusGeometry(0.105, 0.05, 10, 22).scale(0.92, 0.86, 0.8), 0, 0, 0, c, 0, 0, Math.PI / 2)
        .add(new T.TorusGeometry(0.115, 0.04, 10, 22).scale(1, 0.94, 0.85), 0, -0.045, 0.008, c, 0, 0, Math.PI / 2 + 0.12)
        .mesh('free');
    q.position.y = 1.695 - SPN;
    g.spine.add(q);
    const e = new Batch().of('cloth').rb(0, 0, -0.25, 0.12, 0.03, 0.52, 0.012, c).mesh('free');
    e.position.set(0.05, 1.68 - SPN, -0.07);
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
