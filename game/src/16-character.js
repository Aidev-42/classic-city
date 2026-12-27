/* ================= Your character ================= */
const LK = [
  { k: 'Skin', c: ['#f2cba8', '#e6ae86', '#c98a63', '#a36a45', '#7a4a30', '#4f2f20'] },
  { k: 'Hair', o: ['Short', 'Bald', 'Long', 'Bun', 'Mohawk', 'Afro', 'Spikes'] },
  { k: 'Hair colour', c: ['#3a2418', '#111418', '#c9a25a', '#a23b1f', '#e8e4dc', '#ff4f9a', '#4AE220', '#35a8ff', '#9a5cff'] },
  { k: 'Outfit', o: ['Hoodie', 'Coat', 'Vest', 'Armour', 'College jacket', 'Wetsuit', 'Validator suit'], l: [0, 0, 0, 0, 0, 2, 'val'] },
  {
    k: 'Outfit colour',
    c: [
      '#1f8a3a',
      '#e4573d',
      '#2f6fd0',
      '#f2b632',
      '#8a4fd8',
      '#1d2530',
      '#f3f3ee',
      '#ff7ab0',
      '#2aa79b',
      '#7a4a32',
      '#3a1f7a',
      '#e8dcc0',
      '#0d1112',
    ],
  },
  { k: 'Trousers', c: ['#26303a', '#4a3a30', '#e8e2d4', '#2c4a7a', '#5a2f4a', '#111418', '#1f4a33', '#c9b27c'] },
  { k: 'Scarf', c: ['#4AE220', '#ff4f9a', '#35dcff', '#ffd24a', '#ffffff', '#e4573d', 'none'] },
  {
    k: 'Hat',
    o: [
      'None',
      'Cap',
      'Beanie',
      'Headphones',
      'Top hat',
      'Helmet',
      'Visor',
      'Crown',
      'Snail',
      'Aviator',
      'Hard hat',
      'Straw hat',
      'Hash ring',
    ],
    l: [0, 0, 0, 2, 2, 3, 4, 6, 8, 'ship', 0, 0, 'paper'],
  },
  { k: 'Face', o: ['Plain', 'Glasses', 'Shades', 'Moustache', 'Beard'] },
  {
    k: 'Back',
    o: ['Nothing', 'Backpack', 'Cape', 'Jetpack', 'Wings', 'Light cape', 'Surfboard', 'Paper scroll', 'Rack'],
    l: [0, 0, 2, 5, 7, -1, 'surf', 'paper', 4],
  },
  {
    k: 'Badge',
    o: ['None', 'Classic C', 'Hash', 'Hourglass', 'Snail', 'Wave', '400 ms', 'PoH', 'Season'],
    l: [0, 0, 0, 0, 0, 0, 0, 0, 'season'],
  },
  {
    k: 'Vehicle',
    c: ['#a81d16', '#178a3a', '#15191b', '#e2d6b8', '#5a35b8', '#1c68b0', '#d9781a', '#1fa79a', '#e8b93a'],
    l: [0, 0, 0, 0, 0, 0, 0, 0, 'finds'],
  },
];
/* some looks come with a level, others with something you did */
const DEEDS = {
    val: ['a Validator', () => has('val')],
    ship: ['a Balloon', () => !!G.tools.ship],
    surf: ['the surfboard relic', () => G.rl.includes('surf')],
    paper: ['the lost paper', () => paperDone()],
    finds: ['all twelve buried things', () => huntDone()],
    season: ['a place among the first three of a season', () => !!SE.m?.me.won],
  },
  openLook = l => (typeof l === 'string' ? DEEDS[l][1]() : l < 0 ? !!G.cape : level() >= (l || 0)),
  needLook = l => (typeof l === 'string' ? DEEDS[l][0] : l < 0 ? 'cluster restart' : 'level ' + l);
/* ---------- badges for the chest and the back: drawn once each ---------- */
const BADGES = [];
function badgeM(n) {
  return (BADGES[n] ??= std({
    roughness: 0.75,
    transparent: true,
    alphaTest: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    map: tex(256, 256, (c, w) => {
      const f = (s, x, y, z) => {
        c.font = `900 ${z}px "Big Shoulders Display","Arial Narrow",Arial,sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(s, x, y);
      };
      c.clearRect(0, 0, w, w);
      c.translate(w / 2, w / 2);
      c.lineJoin = c.lineCap = 'round';
      c.fillStyle = c.strokeStyle = '#f4f1e6';
      if (n === 1) {
        // the letter of a college jacket: cream on green
        for (const [z, k] of [
          [250, '#f4f1e6'],
          [226, '#1f9a3a'],
        ]) {
          c.fillStyle = k;
          f('C', 0, 10, z);
        }
      }
      if (n === 2) f('#', 0, 10, 230);
      if (n === 3) {
        c.lineWidth = 14;
        for (const y of [-96, 96]) (c.beginPath(), c.moveTo(-66, y), c.lineTo(66, y), c.stroke());
        c.beginPath();
        c.moveTo(-52, -90);
        c.quadraticCurveTo(-48, -30, 0, 0);
        c.quadraticCurveTo(48, 30, 52, 90);
        c.moveTo(52, -90);
        c.quadraticCurveTo(48, -30, 0, 0);
        c.quadraticCurveTo(-48, 30, -52, 90);
        c.stroke();
        c.fillStyle = '#4ae220';
        c.beginPath();
        c.moveTo(-34, 88);
        c.lineTo(34, 88);
        c.lineTo(0, 40);
        c.fill();
        c.fillRect(-3, -20, 6, 60);
      }
      if (n === 4) {
        c.lineWidth = 17;
        c.beginPath();
        for (let a = 0; a < 15.5; a += 0.2) c.lineTo(-22 + Math.cos(a) * (6 + a * 4.4), -14 + Math.sin(a) * (6 + a * 4.4));
        c.stroke();
        c.beginPath();
        c.moveTo(-92, 66);
        c.lineTo(80, 66);
        c.quadraticCurveTo(106, 50, 88, -8);
        c.moveTo(88, -8);
        c.lineTo(108, -44);
        c.moveTo(86, -8);
        c.lineTo(72, -46);
        c.stroke();
      }
      if (n === 5) {
        c.lineWidth = 17;
        for (const [y, k] of [
          [-46, '#35dcff'],
          [6, '#f4f1e6'],
          [58, '#4ae220'],
        ]) {
          c.strokeStyle = k;
          c.beginPath();
          for (let x = -100; x < 101; x += 6) c.lineTo(x, y + Math.sin(x / 21) * 17);
          c.stroke();
        }
      }
      if (n === 6) {
        f('400', 0, -28, 128);
        c.fillStyle = '#4ae220';
        f('MS', 0, 66, 86);
      }
      if (n === 7) {
        f('PoH', 0, -14, 122);
        c.fillStyle = '#4ae220';
        for (let i = 0; i < 6; i++) c.fillRect(-90 + i * 32, 62, 20, 20);
      }
      if (n === 8) {
        // a gold star between two green branches
        c.fillStyle = '#ffd24a';
        c.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5 - Math.PI / 2,
            r = i % 2 ? 26 : 62;
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r - 6);
        }
        c.fill();
        c.fillStyle = '#4ae220';
        for (const s of [-1, 1])
          for (let i = 0; i < 6; i++) {
            const a = Math.PI / 2 - s * (0.35 + i * 0.4);
            c.beginPath();
            c.ellipse(Math.cos(a) * 94, Math.sin(a) * 94, 22, 10, a + s * 1.1 + Math.PI / 2, 0, 7);
            c.fill();
          }
      }
    }),
  }));
}
/* cloth is not flat: the badge is laid onto it, corner by corner */
function badge(g, n, top, y, s, back) {
  const q = new T.PlaneGeometry(s, s, 10, 10),
    p = q.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      Y = p.getY(i) + y;
    let z = 0.3;
    while (z > 0.02 && top(x, Y, back ? -z : z) > 0.003) z -= 0.004;
    p.setXYZ(i, back ? -x : x, Y, (z + 0.004) * (back ? -1 : 1));
  }
  q.computeVertexNormals();
  const m = new T.Mesh(q, badgeM(n));
  m.position.y = -SPN;
  m.renderOrder = 1;
  g.spine.add(m);
}
const DEF = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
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
    h = v(1) > 2 && [1, 2, 4, 5, 7, 8, 9, 10, 11].includes(v(7)) ? 0 : v(1),
    o = v(3),
    tr = v(5);
  const NEO = '#171b1f',
    line = new T.Color(oc);
  legsOn(F1, o === 5 ? [NEO, (x, y, z, c) => Math.abs(z) < 0.022 && Math.abs(x) > 0.07 && c.copy(line)] : o === 6 ? '#262e33' : tr, lod);
  handsOn(F1, sk, lod);
  shoesOn(
    F1,
    o === 1 || o === 3 || o === 6,
    ['#e9e5da', '#33251b', '#7a4f30', '#2b2f33', '#f1ede2', '#1d2226', '#20262a'][o],
    ['#f2efe6', '#17120e', '#e6dcc6', '#15181a', '#1f9a3a', '#0f1214', '#4ae220'][o],
    lod,
  );
  if (o === 4) {
    // cream sleeves and collar
    const cream = new T.Color('#ece6d6');
    topOn(
      F1,
      'jacket',
      [
        oc,
        (x, y, z, c) => {
          const ax = Math.abs(x);
          if (ax > 0.205 && y > 1.1 && armT(ax, y) < 0.47) c.copy(cream);
          else if (y > 1.672) c.copy(cream);
        },
      ],
      0,
      lod,
    );
    b.of('chrome');
    for (let i = 0; i < 6; i++)
      b.add(
        new T.CylinderGeometry(0.009, 0.009, 0.006, 12),
        0,
        1.09 + i * 0.09,
        0.15 + 0.012 * hill(i, 3.4, 2),
        '#e9e5da',
        0,
        0,
        Math.PI / 2,
      );
  }
  if (o === 5)
    topOn(
      F1,
      'suit',
      [
        NEO,
        (x, y, z, c) => {
          const ax = Math.abs(x);
          if (y > 1.52 || (ax > 0.2 && Math.abs(z) < 0.02)) c.copy(line);
          else if (y > 1.495) c.set('#e9e5da');
        },
      ],
      'rubber',
      lod,
    );
  if (o === 6) {
    topOn(
      F1,
      'suit',
      [
        '#2a3338',
        (x, y, z, c) => {
          const ax = Math.abs(x);
          if (y > 1.55 && ax < 0.26) c.copy(line);
          else if (ax < 0.085 && z > 0) c.set('#394349');
        },
      ],
      0,
      lod,
    );
    const belt = mold(
      'belt' + lod,
      (x, y, z) => Math.max(trunk(x, y, z) - 0.024, Math.abs(y - 1.13) - 0.021),
      [-0.24, 1.05, -0.2],
      [0.24, 1.21, 0.2],
      0.0125 * lod,
    );
    F1.add(belt, 'rubber', '#101315', wTop, { dark: 0.3 });
    // four slots in a row: a leader has them all
    for (let i = 0; i < 4; i++) b.of('light').rb(-0.054 + i * 0.036, 1.132, 0.142, 0.022, 0.016, 0.01, 0.003, LED, 2.2);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) b.of('light').rb(s * 0.105, 1.3 + i * 0.065, 0.128 - i * 0.002, 0.012, 0.045, 0.01, 0.003, LED, 1.7);
  }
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
  hairOn(F1, h, hc, lod, HATS[{ 1: 'cap', 2: 'beanie', 4: 'cap', 5: 'helmet', 9: 'helmet', 10: 'cap', 11: 'cap' }[v(7)]]);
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
  if (t === 9) {
    // leather, wool at the edge, and goggles pushed up
    soft('helmet', 'leather', '#6b4527');
    hb.of('leather').add(new T.TorusGeometry(0.415, 0.026, 8, 40).rotateX(Math.PI / 2).scale(1, 1, 1.12), 0, 1.965, -0.03, '#3a2516');
    for (const s of [-1, 1])
      hb.of('chrome')
        .add(new T.TorusGeometry(0.115, 0.028, 10, 28), s * 0.135, 1.985, 0.41, '#c9a24a', 0, s * 0.3, -0.25)
        .of('glass')
        .add(new T.SphereGeometry(0.108, 18, 10).scale(1, 1, 0.35), s * 0.135, 1.985, 0.41, '#9fd0d8', 0, s * 0.3, -0.25);
  }
  if (t === 10)
    hb.of('paint')
      .add(new T.SphereGeometry(0.405, 36, 16, 0, 6.3, 0, 1.6).scale(0.97, 0.86, 1.1), 0, 1.86, -0.03, '#f0b429')
      .add(new T.CylinderGeometry(0.42, 0.47, 0.035, 40).scale(0.97, 1, 1.12), 0, 1.865, 0.0, '#f0b429')
      .add(new T.TorusGeometry(0.4, 0.035, 8, 30, Math.PI).rotateY(Math.PI / 2).scale(1, 0.88, 1.08), 0, 1.86, -0.03, '#e0a21a')
      .of('light')
      .add(new T.CylinderGeometry(0.06, 0.06, 0.05, 18), 0, 2.02, 0.42, '#fff2d8', 2.4, 0, Math.PI / 2 - 0.25);
  if (t === 11)
    hb.of('cloth')
      .add(
        new T.LatheGeometry(
          [
            [0.0, 0.36],
            [0.2, 0.35],
            [0.31, 0.27],
            [0.36, 0.05],
            [0.42, 0.0],
            [0.68, -0.045],
            [0.8, -0.01],
            [0.8, 0.012],
            [0.68, -0.02],
            [0.42, 0.03],
          ]
            .reverse()
            .map(q => new T.Vector2(...q)),
          44,
        ),
        0,
        1.87,
        -0.03,
        '#d9b96c',
        0,
        0,
        -0.06,
      )
      .add(new T.CylinderGeometry(0.352, 0.375, 0.085, 40, 1, true), 0, 1.94, -0.03, oc, 0, 0, -0.06);
  if (t === 12)
    // sixteen signs of a hash, going round and round
    for (let i = 0; i < 16; i++) {
      const a = i * 0.3927,
        x = Math.sin(a) * 0.52,
        z = Math.cos(a) * 0.52 - 0.03;
      hb.of('light');
      if ((i * 7) % 3) hb.add(new T.BoxGeometry(0.03, 0.14, 0.03), x, 2.42, z, i % 4 ? LED : '#ffffff', 2.4, a);
      else hb.add(new T.TorusGeometry(0.05, 0.016, 6, 16).scale(1, 1.4, 1), x, 2.42, z, LED, 2.4, a);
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
  if (k === 6) {
    // a longboard with two stripes, carried across the back
    const q = new T.Matrix4().makeRotationZ(0.42).setPosition(0.02, 1.32, -0.27),
      s = new Batch(),
      sb = (w, h, d, c, z = 0) => s.of('paint').add(new T.SphereGeometry(1, 28, 20).scale(w, h, d), 0, 0, z, c);
    sb(0.215, 0.92, 0.032, '#f1ead8');
    sb(0.05, 0.9, 0.0345, oc);
    s.of('paint').add(new T.SphereGeometry(1, 24, 16).scale(0.19, 0.3, 0.0335), 0, 0.42, 0, '#2aa7b8');
    s.of('rubber').add(new T.CylinderGeometry(0.012, 0.05, 0.13, 10).scale(0.3, 1, 1), 0, -0.68, -0.08, '#1d2226', 0, 0, -Math.PI / 2);
    s.of('leather')
      .limb([-0.13, 0.2, 0.05], [0.13, 0.2, 0.05], 0.014, 0.014, '#4a3421', 6)
      .limb([-0.13, -0.16, 0.05], [0.13, -0.16, 0.05], 0.014, 0.014, '#4a3421', 6);
    bk.into(s, q);
  }
  if (k === 7) {
    // the paper from 2017, rolled up in a leather case
    bk.of('leather')
      .limb([-0.24, 1.74, -0.235], [0.21, 1.14, -0.235], 0.062, 0.062, '#6b4527', 18)
      .of('gold')
      .limb([0.2, 1.153, -0.235], [0.232, 1.11, -0.235], 0.067, 0.067, '#c9a24a', 18)
      .limb([-0.225, 1.72, -0.235], [-0.255, 1.76, -0.235], 0.067, 0.067, '#c9a24a', 18)
      .of('cotton')
      .limb([-0.25, 1.754, -0.235], [-0.33, 1.86, -0.235], 0.045, 0.047, '#efe6cc', 16)
      .limb([-0.327, 1.856, -0.235], [-0.334, 1.866, -0.235], 0.03, 0.03, '#b9a878', 12)
      .of('leather')
      .limb([-0.13, 1.6, -0.2], [0.13, 1.66, 0.0], 0.012, 0.012, '#4a2f1a', 6);
  }
  if (k === 8) {
    // a small validator for the way
    bk.of('metal').rb(0, 1.42, -0.265, 0.33, 0.46, 0.15, 0.02, '#20262a');
    for (let i = 0; i < 6; i++) {
      bk.of('metal').rb(0, 1.25 + i * 0.066, -0.342, 0.28, 0.05, 0.012, 0.004, '#3b454a');
      for (let q = 0; q < 4; q++)
        bk.of('light').rb(-0.11 + q * 0.03, 1.25 + i * 0.066, -0.35, 0.014, 0.014, 0.006, 0.002, (i * 3 + q) % 5 ? LED : '#ffb43c', 2.4);
    }
    bk.of('metal').limb([0.12, 1.64, -0.25], [0.16, 2.02, -0.28], 0.006, 0.004, '#aeb5b8', 6);
  }
  flesh(g, F1);
  if (L[10]) {
    const top = TOPS[['hoodie', 'coat', 'shirt', 'plate', 'jacket', 'suit', 'suit'][o]][0];
    // the jacket wears it on the heart, everything else in the middle. The back shows it large, if nothing hangs there
    if (o === 4 || o === 1) {
      const dx = o === 4 ? 0.085 : 0.105;
      badge(g, L[10], (x, y, z) => top(x + dx, y, z), o === 4 ? 1.44 : 1.43, o === 4 ? 0.1 : 0.085);
      g.spine.children.at(-1).position.x = dx;
    } else if (o !== 2) badge(g, L[10], top, o === 0 ? 1.325 : 1.42, 0.17);
    if (!k) badge(g, L[10], top, o === 0 ? 1.36 : 1.42, 0.25, true);
  }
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
