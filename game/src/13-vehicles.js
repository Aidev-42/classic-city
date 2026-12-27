/* ================= Vehicles ================= */
const RIDE = {
    kart: { sp: 20, r: 0.85 },
    truck: { sp: 15, r: 1.1 },
    hover: { sp: 26, r: 0.85, water: 1 },
    ship: { sp: 25, r: 1.4, fly: 9 },
  },
  veh = {};
let veh1; // only those that are already built
/* the bodywork: soft sheets of metal, sculpted once. Zero is the ground between the wheels, z points forward */
const box2 = (x, y, z, c, h, r) => sdR(x - c[0], y - c[1], z - c[2], h[0], h[1], h[2], r),
  // the arch over a wheel
  arch = (ax, y, z, X, Y, Z, r, w, t = 0.02, from = 0.05) => {
    const q = Math.hypot(y - Y, z - Z);
    return Math.max(Math.hypot(Math.max(0, Math.abs(ax - X) - w + 0.05), q - r) - t, from - (y - Y));
  };
const KARTF = (x, y, z) => {
    const ax = Math.abs(x),
      n = ss(0.5, 1.5, z); // the nose gets narrow and low
    let d = sdR(x / (1 - 0.28 * n), y - 0.6 + 0.12 * n, z - 0.93, 0.4, 0.15 - 0.045 * n, 0.56, 0.1);
    d = smn(d, sdR(x, y - 0.4, z - 1.4 + ax * ax * 0.22, 0.74, 0.05, 0.15, 0.045), 0.12);
    d = smn(d, sdR(ax - 0.58, y - 0.54 - 0.05 * ss(0.4, -0.5, z), z + 0.0, 0.17, 0.155, 0.56, 0.1), 0.05);
    d = smn(d, sdR(x, y - 0.62, z + 1.02, 0.43, 0.17, 0.33, 0.13), 0.1);
    d = smn(d, sdE(x, y - 0.8, z + 0.86, 0.2, 0.19, 0.3), 0.12);
    d = smx(d, -sdR(x, y - 1.02, z + 0.06, 0.37, 0.45, 0.6, 0.16), 0.05); // where you sit
    d = smx(d, -sdR(ax - 0.6, y - 0.6, z - 0.55, 0.1, 0.075, 0.12, 0.04), 0.03); // air for the engine
    d += 0.012 * hill(z, 0.5 - ax * 0.1, 0.009) * ss(0.55, 0.62, y); // where two sheets meet
    return d;
  },
  KARTB = (x, y, z) => {
    // the dark floor and the bumpers
    let d = sdR(x, y - 0.4, z + 0.02, 0.5, 0.055, 1.24, 0.045);
    d = smn(d, sdR(x, y - 0.335, z - 1.44 + x * x * 0.2, 0.76, 0.026, 0.16, 0.022), 0.03);
    return smn(d, sdR(x, y - 0.42, z + 1.33 - x * x * 0.1, 0.6, 0.06, 0.05, 0.045), 0.04);
  },
  SEATF = (x, y, z) => {
    let d = sdR(x, y - 0.53, z + 0.25, 0.27, 0.075, 0.3, 0.06);
    const b = z + 0.55 + (y - 0.55) * 0.27;
    d = smn(d, sdR(x, y - 0.86, b, 0.255 - 0.06 * ss(0.9, 1.2, y), 0.36, 0.07, 0.06), 0.09);
    d = smn(d, sdR(Math.abs(x) - 0.26, y - 0.62, z + 0.32, 0.05, 0.13, 0.27, 0.045), 0.05);
    return d + 0.009 * (hill(Math.abs(x), 0.09, 0.008) + 0.7 * hill(x, 0, 0.008)) * ss(0.02, -0.02, Math.abs(z + 0.3) - 0.5);
  },
  TRUCKF = (x, y, z) => {
    const ax = Math.abs(x);
    // hood, cab and four round arches
    let d = sdR(x / (1 - 0.1 * ss(1.9, 2.6, z)), y - 1.24, z - 2.02, 0.68, 0.36, 0.62, 0.17);
    d = smn(d, sdR(x, y - 1.25, z - 1.18, 0.96, 0.52, 0.66, 0.15), 0.09);
    const k = 1 - 0.12 * ss(1.7, 2.45, y);
    d = smn(d, sdR(x / k, y - 1.98, (z - 1.12 + 0.13 * ss(1.65, 2.4, y)) / 1, 0.93, 0.56, 0.6, 0.2), 0.05);
    d = smn(d, sdE(ax - 0.93, y - 0.72, z - 1.62, 0.3, 0.55, 0.86), 0.08);
    d = smx(d, -Math.max(Math.hypot(y - 0.52, z - 1.6) - 0.64, 0.6 - ax), 0.03);
    d = Math.max(d, 0.6 - y);
    // windows
    d = smx(d, -sdR(x, y - 2.06, z - 1.62 + (y - 2.06) * 0.22, 0.74, 0.29, 0.16, 0.07), 0.025);
    d = smx(d, -sdR(ax - 0.93, y - 2.06, z - 1.08, 0.13, 0.27, 0.4, 0.07), 0.025);
    d = smx(d, -sdR(x, y - 2.08, z - 0.5, 0.6, 0.22, 0.13, 0.06), 0.025);
    // doors and the edge of the hood
    const g = 0.009,
      dr = Math.min(Math.abs(z - 0.66), Math.abs(z - 1.6 + 0.12 * ss(1.5, 1, y)));
    d += 0.012 * Math.exp(-((dr / g) ** 2)) * ss(0.86, 0.9, ax) * ss(0.85, 0.95, y) * ss(2.42, 2.36, y);
    d += 0.012 * Math.exp(-(((y - 1.36) / g) ** 2)) * ss(1.66, 1.74, z) * ss(0.4, 0.5, ax);
    d -= 0.014 * hill(x, 0, 0.05) * ss(1.7, 1.8, z) * ss(1.45, 1.55, y);
    return d;
  },
  BIKEF = (x, y, z) => {
    const ax = Math.abs(x);
    let d = sdC(x, y * 1.0, z, 0, 0.74, -0.95, 0, 0.82, 0.55, 0.16, 0.23);
    d = smn(d, sdE(x, y - 0.93, z - 0.62, 0.23, 0.2, 0.56), 0.1); // the tank
    d = smn(d, sdE(x, y - 0.78, z - 1.22, 0.15, 0.13, 0.44), 0.12); // the nose
    d = smn(d, sdC(x, y, z, 0, 0.84, -0.8, 0, 1.08, -1.5, 0.15, 0.05), 0.14); // the tail
    d = smn(d, sdE(ax - 0.24, y - 0.66, z - 0.1, 0.1, 0.12, 0.62), 0.07);
    d = smx(d, -sdE(x, y - 1.16, z + 0.32, 0.4, 0.19, 0.56), 0.05); // the seat goes here
    return d + 0.01 * hill(y, 0.79 + z * 0.04, 0.008) * ss(0.05, 0.12, ax);
  },
  BAG = [
    [3.35, 0.4],
    [3.5, 0.46],
    [4.0, 0.86],
    [5.05, 1.66],
    [6.2, 2.3],
    [7.25, 2.5],
    [8.25, 2.22],
    [9.05, 1.5],
    [9.45, 0.7],
    [9.55, 0.02],
  ];
{
  const WH = [],
    wheel = (x, z, r, w) => WH.push([x, z, r, w]),
    WG = {},
    /* a tyre with real tread, a deep rim with five double spokes, and a brake behind it */
    wheelG = (r, w, s) =>
      (WG[r + ',' + s] ??= (() => {
        const b = new Batch(),
          h = w / 2,
          n = touch ? 32 : 48,
          pr = [
            [0.62, -0.72],
            [0.7, -0.92],
            [0.84, -1.0],
            [0.94, -0.93],
            [0.985, -0.76],
            [1, -0.5],
            [1, -0.3],
            [0.965, -0.27],
            [0.965, -0.2],
            [1, -0.17],
            [1, 0.17],
            [0.965, 0.2],
            [0.965, 0.27],
            [1, 0.3],
            [1, 0.5],
            [0.985, 0.76],
            [0.94, 0.93],
            [0.84, 1.0],
            [0.7, 0.92],
            [0.62, 0.72],
          ],
          t = new T.LatheGeometry(
            pr.map(q => new T.Vector2(q[0] * r, q[1] * h)),
            n,
          ),
          p = t.attributes.position;
        for (let i = 0; i < p.count; i++) {
          // every second block of the shoulder lies a little deeper
          const j = (i / pr.length) | 0,
            q = Math.hypot(p.getX(i), p.getZ(i)) / r;
          if (q > 0.93 && Math.abs(p.getY(i)) > h * 0.4 && j % 2 && j < n) {
            const k = 0.955 / q;
            p.setX(i, p.getX(i) * k);
            p.setZ(i, p.getZ(i) * k);
          }
        }
        t.computeVertexNormals();
        b.of('rubber').add(t, 0, 0, 0, '#1b1c1d', 0, 0, 0, Math.PI / 2);
        const rim = new T.LatheGeometry(
          [
            [0.6, -0.8],
            [0.66, -0.78],
            [0.66, -0.7],
            [0.58, -0.62],
            [0.56, 0.5],
            [0.6, 0.64],
            [0.66, 0.72],
            [0.66, 0.8],
            [0.62, 0.82],
            [0.57, 0.66],
          ].map(q => new T.Vector2(q[0] * r, q[1] * h)),
          touch ? 22 : 30,
        );
        b.of('chrome')
          .add(rim, 0, 0, 0, '#c4cacc', 0, 0, 0, (-Math.PI / 2) * s)
          .add(rim.clone().scale(-1, 1, 1), 0, 0, 0, '#7d8588', 0, 0, 0, (-Math.PI / 2) * s);
        b.of('metal')
          .add(new T.CylinderGeometry(r * 0.42, r * 0.42, h * 0.16, 30), -s * h * 0.05, 0, 0, '#8d9496', 0, 0, 0, Math.PI / 2)
          .of('paint')
          .rb(-s * h * 0.05, r * 0.36, r * 0.12, h * 0.36, r * 0.2, r * 0.3, r * 0.05, '#c23a22');
        b.of('chrome');
        for (let i = 0; i < 5; i++)
          for (const q of [-0.11, 0.11]) {
            const a = i * 1.2566 + q,
              c = i * 1.2566 + q * 1.9;
            b.limb(
              [s * h * 0.52, Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12],
              [s * h * 0.6, Math.cos(c) * r * 0.575, Math.sin(c) * r * 0.575],
              r * 0.052,
              r * 0.04,
              '#d3d8d9',
              6,
            );
          }
        b.add(new T.CylinderGeometry(r * 0.13, r * 0.16, h * 0.36, 22), s * h * 0.55, 0, 0, '#d3d8d9', 0, 0, 0, -s * (Math.PI / 2));
        b.of('paint').add(
          new T.SphereGeometry(r * 0.085, 16, 8, 0, 6.3, 0, 1.6),
          s * h * 0.72,
          0,
          0,
          '#1d2123',
          0,
          0,
          0,
          -s * (Math.PI / 2),
        );
        return b.mesh('body').geometry;
      })()),
    // a lamp: a chrome ring, a mirror and the light in it
    lamp = (b, x, y, z, r) =>
      b
        .of('chrome')
        .add(new T.TorusGeometry(r, r * 0.17, 8, 22), x, y, z, '#d3d8d9')
        .add(new T.SphereGeometry(r * 1.05, 20, 10, 0, 6.3, 0, 1.5), x, y, z - r * 0.55, '#9aa1a4', 0, 0, -Math.PI / 2)
        .of('light')
        .add(new T.SphereGeometry(r * 0.96, 20, 10, 0, 6.3, 0, 1.2).scale(1, 0.4, 1), x, y, z - r * 0.18, '#fff2d8', 3, 0, Math.PI / 2),
    mk = id => {
      const b = new Batch(),
        f = new Flesh();
      if (id === 'kart') {
        const box = [
          [-0.84, 0.24, -1.44],
          [0.84, 1.14, 1.64],
        ];
        f.add(mold('kart', KARTF, ...box, 0.034), 'paint', '#a81d16', 0, { dark: 0.45 });
        // a white stripe with a thin line beside it, painted over the nose and the back
        f.add(
          peel(
            mold(
              'kartS',
              (x, y, z) => smx(KARTF(x, y, z) - 0.004, Math.min(Math.abs(x) - 0.075, Math.abs(Math.abs(x) - 0.115) - 0.0165), 0.004),
              [-0.15, 0.36, -1.44],
              [0.15, 1.1, 1.62],
              0.019,
            ),
            KARTF,
          ),
          'paint',
          '#efece4',
          0,
          { dark: 0.3 },
        );
        f.add(mold('kartB', KARTB, ...box, 0.04), 'rubber', '#25292b', 0, { dark: 0.4 });
        f.add(mold('seat', SEATF, [-0.36, 0.4, -0.86], [0.36, 1.28, 0.1], 0.028), 'leather', '#2a2523', 0, { dark: 0.6 });
        // arches over the wheels
        for (const [z, q] of [
          [-0.85, 'kaB'],
          [0.92, 'kaF'],
        ])
          f.add(
            mold(
              q,
              (x, y, z1) => arch(Math.abs(x), y, z1, 0.75, 0.38, z, 0.475, 0.17, 0.014, 0.16),
              [-0.98, 0.5, z - 0.54],
              [0.98, 0.92, z + 0.54],
              0.021,
            ),
            'paint',
            '#a81d16',
            0,
            { dark: 0.3 },
          );
        // the engine behind you, with two pipes
        b.of('metal').rb(0, 0.98, -1.02, 0.4, 0.2, 0.34, 0.03, '#7f878a');
        for (let i = 0; i < 5; i++) b.of('chrome').rb(0, 0.93 + i * 0.045, -1.02, 0.46, 0.014, 0.4, 0.006, '#b4babc');
        for (const s of [-1, 1]) {
          b.of('chrome')
            .limb([s * 0.2, 0.92, -1.12], [s * 0.3, 0.84, -1.36], 0.042, 0.042, '#c9cfd1', 12)
            .limb([s * 0.3, 0.84, -1.36], [s * 0.3, 0.9, -1.56], 0.042, 0.05, '#c9cfd1', 12)
            .of('rubber')
            .add(new T.CylinderGeometry(0.038, 0.038, 0.02, 16), s * 0.3, 0.905, -1.575, '#0b0c0c', 0, 0, Math.PI / 2 - 0.3);
          // arms that hold the wheels, and their springs
          for (const [z, q] of [
            [0.92, 0.1],
            [-0.85, 0.12],
          ]) {
            b.of('metal')
              .limb([s * 0.36, 0.42, z - q], [s * 0.66, 0.38, z], 0.021, 0.021, '#8d9598', 8)
              .limb([s * 0.36, 0.42, z + q], [s * 0.66, 0.38, z], 0.021, 0.021, '#8d9598', 8);
            for (let i = 0; i < 6; i++)
              b.of('paint').add(
                new T.TorusGeometry(0.036, 0.009, 4, 10).rotateX(Math.PI / 2),
                s * (0.6 - i * 0.022),
                0.46 + i * 0.026,
                z,
                '#e8b52a',
                0,
                0,
                0,
                s * 0.7,
              );
          }
          // mirrors and the posts of the wing
          b.of('chrome')
            .limb([s * 0.4, 0.78, 0.42], [s * 0.5, 0.96, 0.36], 0.01, 0.01, '#b4babc', 6)
            .of('paint')
            .rb(s * 0.53, 1.0, 0.36, 0.13, 0.075, 0.05, 0.022, '#a81d16')
            .of('chrome')
            .rb(s * 0.53, 1.0, 0.333, 0.105, 0.054, 0.006, 0.003, '#e8edee')
            .rb(s * 0.27, 1.05, -1.22, 0.022, 0.42, 0.1, 0.008, '#b4babc');
          lamp(b, s * 0.35, 0.53, 1.475, 0.078);
          b.of('light').rb(s * 0.36, 0.63, -1.352, 0.17, 0.055, 0.025, 0.012, '#ff3020', 2.4);
          b.of('paint').rb(s * 0.69, 1.27, -1.26, 0.016, 0.17, 0.42, 0.007, '#23282b');
        }
        const w = new T.BoxGeometry(1.38, 0.022, 0.36, 1, 1, 10),
          p = w.attributes.position;
        for (let i = 0; i < p.count; i++)
          p.setY(i, p.getY(i) * (1 + 0.8 * ss(-0.18, 0.1, p.getZ(i))) - 0.055 * (1 - ((p.getZ(i) - 0.18) / 0.36) ** 2) + 0.05);
        w.computeVertexNormals();
        b.of('paint').add(w, 0, 1.27, -1.26, '#a81d16');
        // the wheel in your hands
        b.of('metal')
          .limb([0, 0.72, 0.62], [0, 1.0, 0.3], 0.024, 0.02, '#8d9598', 10)
          .of('leather')
          .add(new T.TorusGeometry(0.175, 0.021, 12, 36), 0, 1.02, 0.28, '#1b1c1d', 0, 0, -0.85)
          .of('chrome');
        for (let i = 0; i < 3; i++)
          b.add(new T.BoxGeometry(0.03, 0.165, 0.008).translate(0, 0.085, 0), 0, 1.02, 0.28, '#b4babc', 0, 0, -0.85, i * 2.094 + 1.047);
        b.of('rubber').rb(0, 0.84, 0.56, 0.44, 0.1, 0.1, 0.035, '#1b1c1d', 0, 0, -0.5);
        for (const x of [-0.12, 0, 0.12])
          b.of('chrome')
            .add(new T.TorusGeometry(0.038, 0.006, 6, 20), x, 0.862, 0.508, '#b4babc', 0, 0, -0.5)
            .of('light')
            .add(new T.CircleGeometry(0.034, 18), x, 0.86, 0.506, x ? '#dfe9d8' : '#7dff5a', 0.7, Math.PI, 0.5);
        // the bar over your head
        for (const s of [-1, 1]) b.of('chrome').limb([s * 0.3, 0.7, -0.78], [s * 0.24, 1.3, -0.74], 0.027, 0.027, '#c9cfd1', 12);
        b.limb([-0.24, 1.3, -0.74], [0.24, 1.3, -0.74], 0.027, 0.027, '#c9cfd1', 12);
        for (const x of [-0.74, 0.74]) for (const z of [-0.85, 0.92]) wheel(x, z, 0.38, 0.3);
      }
      if (id === 'truck') {
        f.add(mold('truck', TRUCKF, [-1.3, 0.54, 0.3], [1.3, 2.66, 2.76], 0.045), 'paint', '#b98a1f', 0, { dark: 0.5 });
        b.of('metal')
          .rb(0, 0.72, -0.1, 0.9, 0.18, 4.7, 0.04, '#33383a')
          .rb(0, 0.52, -1.5, 1.6, 0.13, 0.13, 0.05, '#2b2f31')
          .rb(0, 0.52, 1.6, 1.6, 0.11, 0.11, 0.05, '#2b2f31');
        for (const s of [-1, 1])
          for (const z of [-1.5, 1.6])
            for (let i = 0; i < 3; i++) b.rb(s * 0.62, 0.6 + i * 0.03, z, 0.08, 0.022, 1.2 - i * 0.28, 0.01, '#2b2f31');
        b.of('glass')
          .rb(0, 2.06, 1.6, 1.52, 0.62, 0.03, 0.01, '#fff', 0, 0, -0.216)
          .rb(0, 2.08, 0.54, 1.24, 0.5, 0.03, 0.01, '#fff')
          .rb(0.83, 2.06, 1.08, 0.03, 0.58, 0.84, 0.01, '#fff')
          .rb(-0.83, 2.06, 1.08, 0.03, 0.58, 0.84, 0.01, '#fff');
        // the grille
        b.of('rubber').rb(0, 1.13, 2.6, 0.96, 0.46, 0.06, 0.02, '#121415');
        b.of('chrome');
        for (let i = 0; i < 7; i++) b.rb(0, 0.96 + i * 0.058, 2.635, 0.94, 0.02, 0.05, 0.009, '#c9cfd1');
        b.rb(0, 0.91, 2.63, 1.06, 0.035, 0.07, 0.015, '#d3d8d9').rb(0, 1.36, 2.63, 1.06, 0.035, 0.07, 0.015, '#d3d8d9');
        for (const s of [-1, 1]) b.rb(s * 0.52, 1.135, 2.63, 0.035, 0.47, 0.07, 0.015, '#d3d8d9');
        b.add(new T.CylinderGeometry(0.105, 0.105, 2.1, 20).scale(1, 1, 0.75), 0, 0.68, 2.66, '#d3d8d9', 0, 0, 0, Math.PI / 2);
        for (const s of [-1, 1]) {
          b.add(new T.SphereGeometry(0.105, 18, 10).scale(1, 1, 0.75), s * 1.05, 0.68, 2.66, '#d3d8d9').rb(
            s * 0.42,
            0.7,
            2.66,
            0.05,
            0.27,
            0.12,
            0.02,
            '#d3d8d9',
          );
          lamp(b, s * 0.86, 1.13, 2.4, 0.145);
          b.of('chrome')
            .rb(s * 0.985, 1.42, 0.84, 0.03, 0.03, 0.17, 0.012, '#d3d8d9')
            .limb([s * 0.93, 1.86, 1.62], [s * 1.2, 1.95, 1.72], 0.014, 0.014, '#b4babc', 6)
            .rb(s * 1.24, 2.02, 1.72, 0.2, 0.3, 0.04, 0.018, '#aeb5b8')
            .rb(s * 1.24, 2.02, 1.697, 0.17, 0.26, 0.006, 0.003, '#e8edee')
            // exhaust behind the cab
            .limb([s * 0.86, 0.9, 0.36], [s * 0.86, 2.75, 0.36], 0.055, 0.055, '#c9cfd1', 14)
            .limb([s * 0.86, 2.75, 0.36], [s * 0.86, 2.9, 0.26], 0.055, 0.06, '#c9cfd1', 14)
            .of('metal')
            .add(new T.CylinderGeometry(0.085, 0.085, 0.85, 18), s * 0.86, 1.75, 0.36, '#8a9194')
            .rb(s * 0.98, 0.62, 0.76, 0.3, 0.05, 0.62, 0.02, '#3a4043')
            .of('rubber')
            .rb(s * 0.98, 0.5, -2.2, 0.38, 0.48, 0.025, 0.01, '#1b1c1d');
          b.of('light')
            .rb(s * 0.72, 0.87, -2.46, 0.24, 0.1, 0.04, 0.018, '#ff3020', 2.4)
            .rb(s * 0.95, 0.87, -2.46, 0.12, 0.1, 0.04, 0.018, '#ffa030', 1.2);
          for (const x of [0.28, 0.62]) b.rb(s * x, 2.56, 1.24, 0.1, 0.045, 0.06, 0.02, '#ffb43c', 1.8);
          b.rb(0, 2.56, 1.24, 0.1, 0.045, 0.06, 0.02, '#ffb43c', 1.8);
        }
        // the bed: planks in a steel frame
        for (let i = 0; i < 7; i++)
          b.of('boards').rb(-0.93 + i * 0.31, 0.93, -0.98, 0.3, 0.07, 2.9, 0.012, ['#94703f', '#86653b', '#9c7a4c'][i % 3]);
        for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++)
            b.of('boards').rb(s * 1.07, 1.1 + i * 0.21, -0.98, 0.05, 0.19, 2.86, 0.012, ['#9c7a4c', '#8d6b40', '#a58352'][i]);
          for (let i = 0; i < 5; i++) b.of('metal').rb(s * 1.105, 1.26, -2.36 + i * 0.69, 0.04, 0.74, 0.07, 0.012, '#3a4043');
          b.rb(s * 1.09, 0.89, -0.98, 0.08, 0.08, 2.96, 0.02, '#3a4043').rb(s * 1.09, 1.63, -0.98, 0.08, 0.04, 2.96, 0.015, '#3a4043');
        }
        for (let i = 0; i < 3; i++)
          b.of('boards')
            .rb(0, 1.1 + i * 0.21, -2.42, 2.12, 0.19, 0.05, 0.012, ['#9c7a4c', '#8d6b40', '#a58352'][i])
            .rb(0, 1.1 + i * 0.21, 0.46, 2.12, 0.19, 0.05, 0.012, ['#8d6b40', '#a58352', '#9c7a4c'][i]);
        // the load: logs with fresh cuts, held by two straps
        [
          [-0.72, 1.17, 0.2],
          [-0.28, 1.18, 0.21],
          [0.17, 1.17, 0.2],
          [0.62, 1.19, 0.22],
          [-0.5, 1.54, 0.19],
          [-0.05, 1.55, 0.2],
          [0.4, 1.55, 0.2],
        ].forEach(([x, y, r], i) => {
          const z = 0.05 * ((i * 7) % 5) - 0.1;
          b.of('bark').add(new T.CylinderGeometry(r, r * 1.04, 2.5, 18, 1, true), x, y, -0.98 + z, '#a58b6d', 0, i, Math.PI / 2);
          for (const s of [-1, 1])
            for (const [q, c] of [
              [1, '#d9b98a'],
              [0.72, '#c9a270'],
              [0.44, '#d4b080'],
              [0.18, '#b98a58'],
            ])
              b.of('smooth').add(
                new T.CylinderGeometry(r * q, r * q, 0.012, 18),
                x,
                y,
                -0.98 + z + s * (1.25 + (1 - q) * 0.006),
                c,
                0,
                0,
                Math.PI / 2,
              );
        });
        for (const z of [-1.7, -0.3])
          b.of('cotton')
            .limb([-1.06, 1.42, z], [-0.62, 1.76, z], 0.018, 0.018, '#c8632a', 6)
            .limb([-0.62, 1.76, z], [0.52, 1.77, z], 0.018, 0.018, '#c8632a', 6)
            .limb([0.52, 1.77, z], [1.06, 1.42, z], 0.018, 0.018, '#c8632a', 6);
        for (const x of [-0.98, 0.98]) for (const z of [-1.5, 1.6]) wheel(x, z, 0.52, 0.36);
      }
      if (id === 'hover') {
        f.add(mold('bike', BIKEF, [-0.42, 0.44, -1.62], [0.42, 1.2, 1.76], 0.028), 'paint', '#dcdcd8', 0, { dark: 0.5 });
        f.add(
          peel(
            mold(
              'bikeS',
              (x, y, z) => smx(BIKEF(x, y, z) - 0.004, Math.max(Math.abs(y - 0.86 - z * 0.1) - 0.028, 0.05 - Math.abs(x)), 0.004),
              [-0.42, 0.6, -1.2],
              [0.42, 1.12, 1.5],
              0.018,
            ),
            BIKEF,
          ),
          'paint',
          '#2fae1c',
          0,
          { dark: 0.3 },
        );
        f.add(
          mold(
            'bikeSeat',
            (x, y, z) =>
              smn(
                sdR(x, y - 0.94 - 0.07 * ss(-0.35, -0.85, z), z + 0.33, 0.165 - 0.05 * ss(-0.1, 0.2, z), 0.06, 0.5, 0.055),
                sdE(x, y - 1.07, z + 0.82, 0.13, 0.075, 0.1),
                0.06,
              ) +
              0.008 * hill(z, -0.32, 0.01),
            [-0.24, 0.8, -1.0],
            [0.24, 1.22, 0.3],
            0.0185,
          ),
          'leather',
          '#2a2523',
          0,
          { dark: 0.5 },
        );
        b.of('chrome')
          .limb([0, 1.02, 0.86], [0, 1.31, 0.55], 0.03, 0.026, '#b4babc', 10)
          .limb([-0.34, 1.32, 0.5], [0.34, 1.32, 0.5], 0.018, 0.018, '#c9cfd1', 10);
        for (const s of [-1, 1])
          b.of('rubber')
            .limb([s * 0.28, 1.32, 0.5], [s * 0.43, 1.3, 0.44], 0.027, 0.027, '#17191a', 10)
            .of('chrome')
            .limb([s * 0.27, 1.32, 0.52], [s * 0.4, 1.305, 0.54], 0.008, 0.007, '#c9cfd1', 6)
            .limb([s * 0.24, 1.33, 0.5], [s * 0.36, 1.51, 0.58], 0.008, 0.008, '#c9cfd1', 6)
            .rb(s * 0.38, 1.54, 0.58, 0.14, 0.08, 0.03, 0.014, '#aeb5b8')
            .of('metal')
            .rb(s * 0.3, 0.58, -0.12, 0.2, 0.03, 0.34, 0.012, '#5d6568');
        // a small windshield
        b.of('glass').add(new T.CylinderGeometry(0.2, 0.3, 0.32, 18, 1, true, -0.9, 1.8), 0, 1.24, 0.82, '#fff', 0, 0, -0.45);
        lamp(b, 0, 0.88, 1.6, 0.082);
        b.of('light').rb(0, 1.0, -1.44, 0.22, 0.04, 0.04, 0.016, '#ff3020', 2.4);
        for (const z of [-1.38, 1.4]) {
          const q = z > 0 ? 1 : -1,
            ring = [
              [0.36, -0.1],
              [0.44, -0.12],
              [0.5, -0.06],
              [0.51, 0.04],
              [0.46, 0.11],
              [0.4, 0.12],
              [0.37, 0.06],
              [0.36, -0.1],
            ].map(v => new T.Vector2(...v));
          b.of('paint')
            .add(new T.LatheGeometry(ring, 44), 0, 0.5, z, '#2b3034')
            .of('chrome')
            .add(new T.TorusGeometry(0.505, 0.012, 8, 48).rotateX(Math.PI / 2), 0, 0.5, z, '#c9cfd1')
            .add(new T.SphereGeometry(0.1, 18, 10).scale(1, 0.7, 1), 0, 0.52, z, '#aeb5b8');
          for (let i = 0; i < 9; i++)
            b.of('metal').add(new T.BoxGeometry(0.09, 0.008, 0.3).rotateZ(0.5).translate(0, 0, 0.22), 0, 0.5, z, '#8a9194', 0, i * 0.698);
          b.of('light').add(new T.TorusGeometry(0.34, 0.022, 8, 44).rotateX(Math.PI / 2), 0, 0.41, z, '#bfe4ff', 2);
          for (const s of [-1, 1])
            b.of('metal').limb([s * 0.17, 0.66, z - q * 0.62], [s * 0.3, 0.53, z - q * 0.36], 0.034, 0.03, '#5d6568', 10);
        }
      }
      if (id === 'ship') {
        // sixteen strips of cloth, blown up between their seams
        const N1 = touch ? 5 : 8,
          M1 = touch ? 5 : 8;
        for (let i = 0; i < 16; i++)
          for (let j = 1; j < BAG.length; j++) {
            const pr = [];
            for (let q = 0; q <= M1; q++) {
              const y = BAG[j - 1][0] + ((BAG[j][0] - BAG[j - 1][0]) * q) / M1;
              pr.push(new T.Vector2(along(BAG, y)[1], y));
            }
            const g = new T.LatheGeometry(pr, N1, (i * Math.PI) / 8, Math.PI / 8),
              p = g.attributes.position;
            for (let q = 0; q < p.count; q++) {
              const k = 1 + 0.045 * Math.sin((((q / (M1 + 1)) | 0) / N1) * Math.PI) ** 0.8 * ss(0.3, 1.2, along(BAG, p.getY(q))[1]);
              p.setX(q, p.getX(q) * k);
              p.setZ(q, p.getZ(q) * k);
            }
            g.computeVertexNormals();
            b.of('cotton').add(
              g,
              0,
              0,
              0,
              j === 5 || j === 9 || j === 1 ? (i % 2 ? '#e6dcc2' : '#dccfae') : (i + (j > 5 ? 1 : 0)) % 2 ? '#a52a20' : '#e6dcc2',
            );
          }
        // the basket is woven, with a leather edge
        for (let i = 0; i < 7; i++)
          for (const s of [-1, 1]) {
            const k = i % 2 ? '#a9804f' : '#94703f',
              w = 1.4 + (i % 2) * 0.03;
            b.of('boards')
              .rb(0, 0.12 + i * 0.13, s * (w / 2 - 0.05), w, 0.125, 0.1, 0.045, k)
              .rb(s * (w / 2 - 0.05), 0.12 + i * 0.13, 0, 0.1, 0.125, w, 0.045, k);
          }
        b.rb(0, 0.085, 0, 1.32, 0.05, 1.32, 0.01, '#7d5c36');
        for (let i = 0; i < 6; i++)
          for (const s of [-1, 1])
            b.rb(-0.6 + i * 0.24, 0.52, s * 0.715, 0.055, 0.94, 0.03, 0.012, '#7d5c36').rb(
              s * 0.715,
              0.52,
              -0.6 + i * 0.24,
              0.03,
              0.94,
              0.055,
              0.012,
              '#7d5c36',
            );
        b.of('leather');
        for (const s of [-1, 1])
          b.limb([-0.72, 1.03, s * 0.72], [0.72, 1.03, s * 0.72], 0.062, 0.062, '#5b3522', 12).limb(
            [s * 0.72, 1.03, -0.72],
            [s * 0.72, 1.03, 0.72],
            0.062,
            0.062,
            '#5b3522',
            12,
          );
        for (const [x, z] of [
          [-0.84, 0.35],
          [0.84, -0.3],
          [0.3, 0.84],
          [-0.35, -0.84],
        ])
          b.of('cotton')
            .add(new T.SphereGeometry(0.14, 16, 12).scale(0.85, 1.35, 0.85), x, 0.6, z, '#b59c6e')
            .cyl(x, 0.76, z, 0.03, 0.05, 0.14, '#8d7447', 0, 10);
        b.of('chrome')
          .cyl(0, 2.72, 0, 0.17, 0.21, 0.26, '#aeb5b8', 0, 20)
          .add(new T.TorusGeometry(0.2, 0.02, 8, 26).rotateX(Math.PI / 2), 0, 2.98, 0, '#c9cfd1')
          .of('light')
          .cyl(0, 3.0, 0, 0.015, 0.12, 0.55, '#ffb050', 3.5, 12);
        for (const x of [-0.66, 0.66])
          for (const z of [-0.66, 0.66]) {
            b.of('metal').limb([x, 1.02, z], [x * 0.34, 2.78, z * 0.34], 0.022, 0.018, '#5b6266', 7);
            b.of('cotton').limb([x, 1.02, z], [x * 0.58, 3.5, z * 0.58], 0.013, 0.013, '#4a3f30', 5);
          }
        for (let i = 0; i < 8; i++) {
          const a = i * 0.7854;
          b.of('cotton').limb(
            [Math.sin(a) * 0.2, 2.95, Math.cos(a) * 0.2],
            [Math.sin(a) * 0.42, 3.42, Math.cos(a) * 0.42],
            0.01,
            0.01,
            '#4a3f30',
            5,
          );
        }
      }
      const m = f.batch(b).mesh();
      for (const [x, z, r, w] of WH.splice(0)) {
        const q = new T.Mesh(wheelG(r, w, x > 0 ? 1 : -1), bodyM);
        q.castShadow = q.receiveShadow = true;
        q.name = (z > 0 ? 'wf' : 'wb') + (x > 0 ? 1 : 0);
        q.position.set(x, r, z);
        m.add(q);
      }
      m.visible = false;
      scene.add(m);
      return m;
    };
  // each one is built when somebody needs it, or when there is a quiet moment
  const made = {};
  for (const id in RIDE) {
    Object.defineProperty(veh, id, {
      enumerable: true,
      get: () => {
        if (!made[id]) {
          made[id] = mk(id);
          if (id !== 'ship') made[id].add(beam());
        }
        return made[id];
      },
    });
    whenIdle(() => veh[id]);
  }
  veh1 = made;
}
const label = w =>
  w === 'clock' ? 'checkpoint' : /^block /.test(w) ? 'Solana Classic block ' + (+w.split(' ')[1]).toLocaleString('en') : w;
function hang() {
  const mu = home() ? G.mural : guest?.m;
  if (!muralM || !mu) return;
  const m = tex(8, 8, c =>
    mu.forEach((k, i) => {
      c.fillStyle = PAL[k];
      c.fillRect(i % 8, i >> 3, 1, 1);
    }),
  );
  m.magFilter = T.NearestFilter;
  m.generateMipmaps = false;
  m.minFilter = T.NearestFilter;
  muralM.material.map = m;
  muralM.material.emissiveMap = m;
  muralM.material.color.set('#fff');
  muralM.material.emissive.set('#fff');
  muralM.material.emissiveIntensity = 0.12;
  muralM.material.needsUpdate = true;
}
/* ---------- a colour of your own for everything you drive. Only the main paint changes ---------- */
const PAINT0 = { kart: '#a81d16', truck: '#b98a1f', hover: '#2fae1c', ship: '#a52a20' },
  PAINTED = {};
function paintJob(m, id, n) {
  const key = id + n;
  if (m.painted === key) return;
  m.painted = key;
  m.plain ??= m.geometry;
  if (!n) return void (m.geometry = m.plain);
  if (!PAINTED[key]) {
    const g = m.plain.clone(),
      a = g.attributes.color,
      f = new T.Color(PAINT0[id]),
      to = new T.Color(LK[11].c[n]);
    for (let i = 0; i < a.count; i++) {
      const k = a.getX(i) / f.r || 0;
      // the same colour, only darker in the corners
      if (k > 0.05 && Math.abs(a.getY(i) - f.g * k) < 0.02 * k + 0.002 && Math.abs(a.getZ(i) - f.b * k) < 0.02 * k + 0.002)
        a.setXYZ(i, to.r * k, to.g * k, to.b * k);
    }
    PAINTED[key] = g;
  }
  m.geometry = PAINTED[key];
}
