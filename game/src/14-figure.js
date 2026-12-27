/* ================= The human figure: one skin over all joints =================
   Clothes, hands and heads are sculpted once with formulas (see 03-bodies.js). They are made with the arms held out a little,
   because cloth around a shoulder folds better that way. The bones then bring the arms down. */
const HIP = 1.0,
  SHO = 1.6,
  HEADY = 1.895,
  SPN = HIP + 0.08, // where the back bends
  NECK = 1.7,
  ARMA = 0.72, // how far the arms are held out while the cloth is made
  AS = Math.sin(ARMA),
  AC = Math.cos(ARMA),
  HQ = 1.1, // heads are a little larger than in life, so you can read a face from far away
  BN = { pel: 0, spine: 1, head: 2, leg: 3, knee: 5, foot: 7, arm: 9, elb: 11, lid: 13 }; // the right side first, then the left
const side = x => (x < 0 ? 0 : 1),
  // the place along the arm, and how far above its middle
  armT = (ax, y) => (ax - 0.205) * AS + (SHO - y) * AC,
  armU = (ax, y) => (ax - 0.205) * AC - (SHO - y) * AS,
  armP = q => [0.205 + AS * q, SHO - AC * q];
const wTop = (x, y) => {
    const ax = Math.abs(x),
      s = side(x),
      k = armT(ax, y),
      a = ss(-0.07, 0.07, k) * ss(-0.21, -0.05, armU(ax, y)) * ss(0.06, 0.18, ax),
      e = ss(-0.05, 0.05, k - 0.29),
      w = ss(1.0, 1.2, y);
    return [BN.arm + s, a * (1 - e), BN.elb + s, a * e, BN.spine, (1 - a) * w, BN.pel, (1 - a) * (1 - w)];
  },
  wLeg = (x, y) => {
    const s = side(x),
      l = ss(1.05, 0.88, y),
      k = ss(0.055, -0.055, y - 0.54);
    return [BN.leg + s, l * (1 - k), BN.knee + s, l * k, BN.pel, 1 - l];
  },
  // a long coat hangs from the hips, and the legs push it
  wCoat = (x, y, z) => {
    if (y > 1.02) return wTop(x, y, z);
    const l = 0.82 * ss(1.04, 0.74, y),
      r = ss(0.09, -0.09, x);
    return [BN.leg, l * r, BN.leg + 1, l * (1 - r), BN.pel, 1 - l];
  },
  wNeck = (x, y) => {
    const h = ss(1.62, 1.76, y);
    return [BN.head, h, BN.spine, 1 - h];
  };
/* height, half width, half depth, how far forward */
const TRUNK = [
    [0.9, 0.166, 0.118, -0.006],
    [1.02, 0.168, 0.12, -0.006],
    [1.15, 0.15, 0.106, 0],
    [1.28, 0.156, 0.112, 0.006],
    [1.42, 0.177, 0.124, 0.01],
    [1.52, 0.176, 0.117, 0.004],
    [1.6, 0.138, 0.1, -0.006],
    [1.66, 0.084, 0.08, -0.012],
    [1.72, 0.06, 0.062, -0.014],
  ],
  trunk = (x, y, z, R = TRUNK) => {
    const [, a, b, o] = along(R, y),
      p = Math.abs(x) / a,
      q = Math.abs(z - o) / b;
    return ((p ** 2.3 + q ** 2.3) ** 0.4348 - 1) * b * 0.96;
  },
  sleeve = (ax, y, z, r1, r2, r3, end) => {
    const e = armP(0.29),
      w = armP(end);
    return smn(sdC(ax, y, z, 0.165, 1.592, -0.004, e[0], e[1], 0, r1, r2), sdC(ax, y, z, e[0], e[1], 0, w[0], w[1], 0.004, r2, r3), 0.03);
  },
  // cloth gathers inside the elbow, above the cuff and above the hem
  folds = (ax, y, z, hem, amp = 1) => {
    const k = armT(ax, y),
      on = ss(-0.12, -0.08, armU(ax, y)) * ss(0.02, 0.1, k);
    return (
      amp *
      (on * (0.006 * Math.sin(k * 105 + z * 22) * hill(k, 0.29, 0.075) + 0.0045 * Math.sin(k * 130 - z * 15) * ss(0.4, 0.47, k)) +
        (1 - on) *
          (0.0055 * Math.sin(y * 88 + ax * 14 + z * 9) * hill(y, hem + 0.09, 0.06) +
            0.01 * (noise(ax * 11 + z * 3, y * 7 - z * 8) - 0.5) +
            0.004 * Math.sin((y + ax * 0.9) * 70) * hill(ax, 0.17, 0.05) * hill(y, 1.45, 0.09)))
    );
  };
/* ---------- clothes ---------- */
const COATF = open => (x, y, z) => {
    const ax = Math.abs(x),
      k = armT(ax, y),
      an = Math.atan2(x, z);
    const low = [
      [0.54, 0.236, 0.19, 0],
      [0.8, 0.208, 0.168, -0.004],
      [1.0, 0.189, 0.146, -0.01],
      [1.12, 0.168, 0.124, -0.002],
    ];
    let d = y < 1.12 ? trunk(x, y, z, low) : trunk(x, y, z) - 0.018;
    d -= 0.011 * Math.cos(an * 8 + 0.6) * ss(1.02, 0.6, y);
    d = smn(d, sleeve(ax, y, z, 0.079, 0.061, 0.053, 0.52), 0.07);
    d -= folds(ax, y, z, 1.12, 0.75);
    d += 0.007 * hill(k, 0.43, 0.006) * (k > 0.1 ? 1 : 0); // the seam of the cuff
    if (z > 0) {
      const v = ax - (y - 1.3) * 0.27;
      if (y > 1.28) {
        d -= 0.012 * ss(0.06, 0.05, v) * ss(-0.004, 0.004, v) * ss(1.29, 1.34, y);
        d = smx(d, Math.min(0.03, -v * 0.9), 0.006); // open at the chest
      } else d += 0.012 * Math.exp(-(((x - 0.012) / 0.007) ** 2));
    }
    // the collar stands up behind the neck
    d = smn(d, Math.max(Math.abs(Math.hypot(x, (z + 0.012) * 1.02) - 0.092) - 0.011, Math.abs(y - 1.675) - 0.045, z - 0.045), 0.02);
    // open from below, except for the people far away
    if (open) d = smx(d, -Math.max(d + 0.03, y - 0.66), 0.01);
    return Math.max(d, 0.55 - y, k > 0.1 && armU(ax, y) > -0.12 ? k - 0.525 : -1);
  },
  COAT0 = COATF(false);
const TOPS = {
  hoodie: [
    (x, y, z) => {
      const ax = Math.abs(x),
        k = armT(ax, y);
      let d = smn(trunk(x, y, z) - 0.016, sleeve(ax, y, z, 0.073, 0.056, 0.047, 0.525), 0.1);
      d -= folds(ax, y, z, 1.0);
      // ribbed ends pull the cloth together
      d += 0.011 * hill(y, 1.0, 0.032) * (k < 0.1 || y > 1.3 ? 1 : 0) + 0.008 * hill(k, 0.51, 0.025);
      // the hood lies on the back
      const a = Math.atan2(x, z + 0.02),
        ty = 1.668 + 0.026 * -Math.cos(a);
      d = smn(d, Math.hypot(Math.hypot(x / 1.08, z + 0.026) - 0.093, y - ty) - 0.03 - 0.008 * -Math.cos(a), 0.028);
      d = smn(d, sdE(x, y - 1.6, z + 0.128, 0.098, 0.085, 0.042), 0.035);
      d = smx(d, -sdE(x, y - 1.72, z + 0.03, 0.066, 0.055, 0.062), 0.02);
      // the pocket
      const pk = Math.max(sdR(x, y - 1.14, z - 0.115, 0.105, 0.058, 0.026, 0.02), (ax - 0.075 - (1.17 - y) * 0.7) * 0.8);
      d = smn(d, pk, 0.007);
      return Math.max(d, 0.975 - y, k > 0.1 && armU(ax, y) > -0.12 ? k - 0.535 : -1);
    },
    'cotton',
    wTop,
  ],
  shirt: [
    (x, y, z) => {
      const ax = Math.abs(x),
        k = armT(ax, y);
      let d = smn(trunk(x, y, z) - 0.006, sleeve(ax, y, z, 0.07, 0.054, 0.045, 0.53), 0.07);
      d -= folds(ax, y, z, 1.02, 0.8);
      d = smn(d, Math.hypot(Math.hypot(x, z + 0.012) - 0.07, (y - 1.672) * 0.75) - 0.013, 0.012);
      return Math.max(d, 0.99 - y, y - 1.685, k > 0.1 && armU(ax, y) > -0.12 ? k - 0.54 : -1);
    },
    'cotton',
    wTop,
  ],
  // a college jacket: a thick body, ribbed ends, a small standing collar
  jacket: [
    (x, y, z) => {
      const ax = Math.abs(x),
        k = armT(ax, y);
      let d = smn(trunk(x, y, z) - 0.017, sleeve(ax, y, z, 0.076, 0.06, 0.05, 0.525), 0.085);
      d -= folds(ax, y, z, 1.02, 0.7);
      d += 0.012 * hill(y, 1.035, 0.03) * (k < 0.1 || y > 1.3 ? 1 : 0) + 0.009 * hill(k, 0.505, 0.026);
      if (y < 1.07 && k < 0.1) d -= 0.0016 * Math.sin(Math.atan2(x, z) * 70);
      d = smn(d, Math.hypot(Math.hypot(x, z + 0.012) - 0.083, (y - 1.68) * 0.6) - 0.016, 0.014);
      return Math.max(d, 0.99 - y, y - 1.705, k > 0.1 && armU(ax, y) > -0.12 ? k - 0.535 : -1);
    },
    'cotton',
    wTop,
  ],
  coat: [COATF(true), 'cotton', wCoat],
  vest: [
    (x, y, z) => {
      const ax = Math.abs(x),
        w = Math.abs(Math.sin((y - 1.0) * 41.9)) ** 0.6; // sewn in rows, filled with down
      let d = trunk(x, y, z) - 0.019 - 0.013 * w;
      d = smn(d, Math.hypot(Math.hypot(x, z + 0.012) - 0.088, (y - 1.68) * 0.7) - 0.02, 0.02);
      const e = armP(0.3);
      d = smx(d, -sdC(ax, y, z, 0.2, 1.6, -0.004, e[0], e[1], 0, 0.086, 0.09), 0.016);
      if (z > 0) d = smx(d, 0.024 + 0.05 * ss(1.4, 1.66, y) - ax, 0.012);
      return Math.max(d, 1.0 - y, y - 1.725);
    },
    'cotton',
    wTop,
  ],
  suit: [
    (x, y, z) => {
      const ax = Math.abs(x),
        k = armT(ax, y);
      let d = smn(trunk(x, y, z) - 0.003, sleeve(ax, y, z, 0.068, 0.053, 0.043, 0.535), 0.065);
      d -= 0.004 * Math.sin(y * 95) * hill(y, 1.13, 0.06) + 0.004 * Math.sin(k * 110) * hill(k, 0.29, 0.05);
      return Math.max(d, 0.96 - y, y - 1.7, k > 0.1 && armU(ax, y) > -0.12 ? k - 0.54 : -1);
    },
    'leather',
    wTop,
  ],
  plate: [
    (x, y, z) => {
      const ax = Math.abs(x);
      let d = trunk(x, y, z) - 0.03 - 0.012 * hill(ax, 0.075, 0.05) * hill(y, 1.43, 0.08) * (z > 0 ? 1 : 0.4);
      if (z > 0) d -= 0.01 * hill(x, 0, 0.012) * ss(1.2, 1.3, y);
      const e = armP(0.3);
      d = smx(d, -sdC(ax, y, z, 0.19, 1.6, -0.004, e[0], e[1], 0, 0.088, 0.09), 0.012);
      d = smx(d, -(Math.hypot(x, z - 0.012) - 0.098 + (1.62 - y) * 0.6), 0.01);
      d += 0.012 * (hill(y, 1.255, 0.008) + hill(y, 1.19, 0.008));
      return Math.max(d, 1.1 - y, y - 1.645);
    },
    'metal',
    wTop,
  ],
};
const LEGF = (x, y, z) => {
    const ax = Math.abs(x);
    let d = Math.max(trunk(x, y, z) - 0.004, 0.93 - y);
    d = smn(d, sdE(ax - 0.07, y - 0.94, z + 0.045, 0.078, 0.085, 0.074), 0.05);
    d = smn(
      d,
      smn(
        sdC(ax, y, z, 0.084, 0.95, 0.002, 0.083, 0.54, 0.014, 0.09, 0.063),
        smn(
          sdC(ax, y, z, 0.083, 0.54, 0.014, 0.082, 0.1, -0.004, 0.063, 0.053),
          sdE(ax - 0.083, y - 0.42, z + 0.018, 0.055, 0.12, 0.056),
          0.04,
        ),
        0.03,
      ),
      0.045,
    );
    d = smx(d, 0.005 - ax, 0.012);
    d -=
      0.005 * Math.sin(y * 92 + z * 30) * hill(y, 0.2, 0.075) +
      0.005 * Math.sin(y * 78 - z * 25) * hill(y, 0.55, 0.07) +
      0.0045 * Math.sin((y - ax * 1.4) * 80) * hill(y, 0.9, 0.05) * (z > 0 ? 1 : 0.4) +
      0.007 * (noise(x * 12 + z * 5, y * 6) - 0.5);
    d += 0.004 * hill(ax - 0.146 + (y - 0.95) * 0.06, 0, 0.0065); // the seam at the side
    d += 0.016 * ss(0.96, 1.02, y);
    return Math.max(d, 0.092 - y, y - 1.07);
  },
  KNEEF = (x, y, z) =>
    Math.max(
      smn(sdE(x, y, z - 0.014, 0.072, 0.075, 0.078), sdC(x, y, z, 0, -0.05, 0.004, 0, -0.33, -0.008, 0.069, 0.058), 0.02) +
        0.007 * hill(y, -0.075, 0.008),
      -z - 0.01,
      -0.34 - y,
    );
/* shoes, with the ankle in the middle */
const SOLE = (x, z) => smn(sdE(x, 0, z + 0.022, 0.05, 1, 0.062), sdE(x + 0.004, 0, z - 0.105, 0.055, 1, 0.075), 0.05),
  SHOES = {
    low: [
      (x, y, z) => {
        let d = smn(sdE(x, y + 0.085, z + 0.026, 0.049, 0.062, 0.057), sdC(x, y, z, 0, -0.075, 0, 0, -0.098, 0.11, 0.05, 0.038), 0.03);
        d = smn(d, sdE(x, y + 0.098, z - 0.118, 0.051, 0.037, 0.058), 0.03);
        d = smn(d, sdC(x, y, z, 0, -0.06, -0.018, 0, 0.0, -0.022, 0.047, 0.05), 0.03);
        d += 0.004 * hill(z, 0.098 - Math.abs(x) * 0.25, 0.005);
        return Math.max(d, -0.12 - y, y - 0.012);
      },
      0.0115,
    ],
    high: [
      (x, y, z) => {
        let d = smn(sdE(x, y + 0.085, z + 0.026, 0.052, 0.064, 0.06), sdC(x, y, z, 0, -0.07, 0, 0, -0.096, 0.11, 0.053, 0.042), 0.03);
        d = smn(d, sdE(x, y + 0.094, z - 0.118, 0.054, 0.042, 0.06), 0.03);
        d = smn(d, sdC(x, y, z, 0, -0.06, -0.016, 0, 0.13, -0.014, 0.05, 0.064), 0.03);
        d -= 0.004 * Math.sin(y * 110) * hill(y, 0.02, 0.04) + 0.007 * hill(y, 0.125, 0.012);
        return Math.max(d, -0.12 - y, y - 0.14);
      },
      0.0125,
    ],
    sole: [(x, y, z) => Math.max(Math.abs(y + 0.128 - 0.016 * ss(0.12, 0.19, z)) - 0.0155, SOLE(x, z) - 0.004), 0.0115],
  };
/* a left hand that hangs down: the palm looks at the leg, the thumb points forward */
const HANDF = (x, y, z) => {
  let d = sdC(x, y, z, 0, -0.18, 0, 0, -0.262, 0.002, 0.031, 0.026);
  d = smn(d, sdR(x, y + 0.306, z - 0.002, 0.0165, 0.05, 0.042, 0.016), 0.02);
  for (let i = 0; i < 4; i++) {
    const f = 0.033 - i * 0.021,
      l = [0.066, 0.076, 0.07, 0.054][i],
      m = -0.35 - l * 0.55;
    d = smn(
      d,
      Math.min(
        sdC(x, y, z, 0.002, -0.342, f, -0.006, m, f * 1.03, 0.0112, 0.0104),
        sdC(x, y, z, -0.006, m, f * 1.03, -0.021, -0.35 - l * 0.98, f, 0.0104, 0.0086),
      ),
      0.0045,
    );
  }
  const q = Math.min(
    sdC(x, y, z, -0.004, -0.275, 0.03, -0.014, -0.322, 0.057, 0.0165, 0.0125),
    sdC(x, y, z, -0.014, -0.322, 0.057, -0.02, -0.36, 0.059, 0.0125, 0.0096),
  );
  return smn(d, q, 0.012);
};
/* ---------- the head. Zero is between the eyes ---------- */
const EYE = [0.0425, 0.004, 0.0925, 0.0245],
  HEADF = (x, y, z) => {
    const ax = Math.abs(x);
    let d = sdE(ax, y - 0.05, z + 0.012, 0.111, 0.121, 0.132);
    if (d > 0.14 && y > -0.05) return d;
    d = smn(d, sdE(ax, y + 0.038, z - 0.024, 0.0885, 0.1, 0.0915), 0.05);
    d = smn(d, sdE(ax - 0.047, y + 0.08, z - 0.022, 0.036, 0.036, 0.052), 0.045);
    d = smn(d, sdE(ax, y + 0.127, z - 0.068, 0.035, 0.024, 0.032), 0.04);
    d = smn(d, sdE(ax - 0.05, y + 0.04, z - 0.08, 0.031, 0.03, 0.022), 0.04);
    d = smn(d, sdE(ax - 0.04, y - 0.036, z - 0.098, 0.037, 0.012, 0.016), 0.03);
    if (z > 0.05) {
      d = smx(d, -sdE(ax - 0.043, y - 0.003, z - 0.131, 0.029, 0.0165, 0.02), 0.026);
      d = smn(d, sdC(ax, y, z, 0, 0.022, 0.105, 0, -0.036, 0.1335, 0.0085, 0.0145), 0.016);
      d = smn(d, sdE(ax - 0.0125, y + 0.0435, z - 0.1215, 0.0098, 0.0088, 0.0125), 0.009);
      d = smx(d, -sdE(ax - 0.0075, y + 0.0555, z - 0.13, 0.0042, 0.005, 0.0062), 0.004);
      d = smn(d, sdE(ax, y + 0.0775, z - 0.1105, 0.0295, 0.0078, 0.0135), 0.009);
      d = smn(d, sdE(ax, y + 0.0925, z - 0.1085, 0.0255, 0.0088, 0.0135), 0.009);
      d = smx(d, -sdE(ax, y + 0.0862 - ax * ax * 4.2, z - 0.1255, 0.036, 0.0021, 0.013), 0.005);
      // the lids: a thin shell around the eye, with an almond cut out
      d = smn(d, Math.hypot(ax - EYE[0], y - EYE[1], z - EYE[2]) - EYE[3] - 0.0028, 0.006);
      const u = (ax - EYE[0] - 0.0005) / 0.0215;
      d = smx(d, -sdE(ax - EYE[0] - 0.0005, y - EYE[1] + 0.0011 - 0.0013 * u, z - 0.122, 0.0212, 0.0074 + 0.0008 * u, 0.02), 0.0028);
    }
    if (ax > 0.07) {
      const e = z + 0.012 + (y + 0.005) * 0.25;
      d = smn(d, sdE(ax - 0.113 - Math.max(0, -e) * 0.35, y + 0.006, e, 0.0125, 0.034, 0.0215), 0.008);
      d = smx(d, -sdE(ax - 0.125, y + 0.002, e - 0.003, 0.007, 0.021, 0.0115), 0.008);
    }
    return smn(d, sdC(x, y, z, 0, -0.09, -0.02, 0, -0.3, -0.034, 0.05, 0.058), 0.035);
  },
  // a face is not one colour
  FACEC = (x, y, z, c) => {
    const ax = Math.abs(x);
    const red = Math.min(
        1,
        0.75 * hill(ax, 0.055, 0.028) * hill(y, -0.035, 0.026) * ss(0.05, 0.09, z) +
          0.7 * hill(ax, 0, 0.018) * hill(y, -0.04, 0.016) * ss(0.11, 0.13, z) +
          0.7 * ss(0.108, 0.118, ax) * hill(y, -0.005, 0.045),
      ),
      lip = ss(
        0.0025,
        -0.001,
        Math.min(sdE(ax, y + 0.0775, z - 0.1105, 0.031, 0.0086, 0.0165), sdE(ax, y + 0.0925, z - 0.1085, 0.0275, 0.0096, 0.0165)),
      ),
      lid = ss(0.006, 0.001, Math.abs(Math.hypot(ax - EYE[0], y - EYE[1], z - EYE[2]) - EYE[3] - 0.002)) * ss(0.1, 0.106, z);
    c.r *= 1 + 0.1 * red - 0.1 * lip - 0.12 * lid;
    c.g *= 1 - 0.2 * red - 0.42 * lip - 0.24 * lid;
    c.b *= 1 - 0.2 * red - 0.38 * lip - 0.2 * lid;
  };
/* ---------- hair ---------- */
const HAIRL = (ax, y, z) => {
    // below this line the skin shows
    const f = z > 0 ? 0.093 * ss(0.03, 0.105, z) + 0.012 * hill(ax, 0.075, 0.02) * ss(0.05, 0.08, z) : -0.09 * ss(-0.01, -0.09, z);
    return y - f + 0.018 * ss(0.085, 0.1, ax) * hill(z, 0.02, 0.022) - 0.026 * hill(z, -0.015, 0.02) * ss(0.08, 0.1, ax);
  },
  strand = (x, y, z, a = 0.0042) => {
    const an = Math.atan2(x, z + 0.02);
    return (
      a * Math.sin(an * 19 + noise(an * 3 + 9, y * 14) * 7) * ss(0.02, 0.07, Math.hypot(x, z + 0.02)) +
      a * 1.6 * (noise(an * 7 + 20, y * 9 + 3) - 0.5)
    );
  },
  scalp = (x, y, z, o, t1 = 0) =>
    smx(sdE(x, y - 0.05, z + 0.014, 0.111 + o, 0.121 + o + t1, 0.133 + o) - strand(x, y, z), -HAIRL(Math.abs(x), y, z), 0.014),
  FLATH = (x, y, z) => scalp(x, y, z, 0.0055), // pressed down by a hat
  HAIRS = [
    // short, parted at the side
    (x, y, z) => {
      let d = scalp(x, y, z, 0.013, 0.012);
      d = smn(d, sdE(x - 0.018, y - 0.158, z - 0.05, 0.078, 0.024, 0.062) - strand(x, y, z, 0.005), 0.03);
      return smn(d, sdE(x + 0.03, y - 0.135, z - 0.1, 0.05, 0.022, 0.024) - strand(x, y, z, 0.004), 0.02);
    },
    null,
    // long
    (x, y, z) => {
      const ax = Math.abs(x),
        w = 0.006 * Math.sin(y * 26 + ax * 9),
        g = strand(x, y * 0.3, z, 0.0055);
      let d = scalp(x, y, z, 0.015, 0.008);
      const c = Math.max(
        (Math.hypot(x / (0.128 - 0.05 * ss(-0.18, -0.34, y)), (z + 0.056 + w) / 0.075) - 1) * 0.075,
        y - 0.06,
        -0.32 - 0.02 * Math.cos(x * 60) - y,
      );
      d = smn(d, c - g, 0.03);
      d = smn(d, sdC(ax, y, z, 0.096, 0.09, 0.055, 0.112 + w, -0.2, 0.018, 0.02, 0.013) - g, 0.02);
      return smn(d, sdC(ax, y, z, 0.012, 0.172, 0.05, 0.094, 0.07, 0.07, 0.014, 0.014) - g, 0.02);
    },
    // a bun
    (x, y, z) => {
      const l = Math.hypot(x, z + 0.02),
        d = smx(
          sdE(x, y - 0.05, z + 0.014, 0.121, 0.131, 0.143) - 0.003 * Math.sin(Math.atan2(x, y - 0.1) * 26) * ss(0.01, 0.05, l),
          -HAIRL(Math.abs(x), y, z),
          0.012,
        ),
        a = Math.atan2(x, y - 0.142);
      return smn(d, sdE(x, y - 0.142, z + 0.135, 0.052, 0.05, 0.046) - 0.004 * Math.sin(a * 5 + z * 130), 0.012);
    },
    // a mohawk
    (x, y, z) => {
      const a = Math.atan2(y - 0.03, z + 0.012),
        r = Math.hypot(y - 0.05, z + 0.012),
        on = ss(0.55, 0.85, a) * ss(3.6, 3.0, a < -1.5 ? a + 6.2832 : a),
        h1 = 0.118 + 0.085 * on * (0.75 + 0.25 * Math.abs(Math.sin(a * 6.5))) + 0.012 * hill(a, 1.57, 0.6);
      return smn(
        scalp(x, y, z, 0.0045) + 0.001,
        Math.max(Math.abs(x) - 0.017 - 0.007 * ss(0.2, 0.13, r) - 0.003 * Math.sin(a * 40), r - h1, 0.05 - r, on < 0.05 ? 0.02 : -1) * 0.8,
        0.012,
      );
    },
    // an afro
    (x, y, z) => {
      const ax = Math.abs(x),
        d =
          sdE(x, y - 0.068, z + 0.03, 0.17, 0.158, 0.16) -
          0.022 * (noise(x * 34 + 40, y * 34 + z * 21) - 0.5) -
          0.02 * (noise(z * 30 + 7, y * 26 - x * 19) - 0.5);
      return smx(smx(d, -HAIRL(ax * 0.8, y, z), 0.014), -sdE(ax, y + 0.03, z - 0.13, 0.095, 0.115, 0.07), 0.012);
    },
    // spikes
    (x, y, z) => {
      let d = scalp(x, y, z, 0.009);
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4,
          r = 0.9 * Math.sqrt((i + 0.4) / 17),
          sx = Math.cos(a) * r,
          sz = Math.sin(a) * r * 0.95 - 0.02,
          sy = Math.sqrt(Math.max(0.05, 1 - sx * sx - sz * sz)),
          l = 0.17 + 0.03 * Math.sin(i * 3.7);
        d = smn(d, sdC(x, y, z, sx * 0.09, 0.05 + sy * 0.095, sz * 0.11, sx * l * 0.95, 0.07 + sy * l, sz * l + 0.012, 0.03, 0.003), 0.016);
      }
      return d;
    },
  ],
  BEARDS = {
    beard: (x, y, z) => {
      const ax = Math.abs(x);
      let d = HEADF(x, y, z) - 0.0095 - 0.004 * Math.sin(ax * 160 + y * 40) - 0.006 * (noise(x * 60, y * 40) - 0.5);
      d = smn(d, sdE(x, y + 0.15, z - 0.07, 0.042, 0.035, 0.036), 0.03);
      const top = -0.062 + 0.045 * ss(0.05, 0.1, ax) - 0.02 * hill(ax, 0.055, 0.018); // it climbs to the ears
      d = smx(d, y - top, 0.012);
      d = smx(d, -0.02 - z + 0.02 * ss(-0.02, -0.12, y), 0.012);
      d = smx(d, -sdE(ax - 0.118, y + 0.0, z + 0.012, 0.024, 0.046, 0.034), 0.008); // not over the ears
      return smx(smx(d, -sdE(ax, y + 0.0855, z - 0.13, 0.034, 0.0155, 0.03), 0.006), -0.185 - y, 0.01);
    },
    tash: (x, y, z) => {
      const ax = Math.abs(x);
      return (
        smn(
          sdC(ax, y, z, 0.004, -0.0655, 0.1265, 0.027, -0.0705, 0.1165, 0.0085, 0.0075),
          sdC(ax, y, z, 0.027, -0.0705, 0.1165, 0.047, -0.064, 0.099, 0.0075, 0.0025),
          0.008,
        ) -
        0.0012 * Math.sin(ax * 420)
      );
    },
  };
/* ---------- soft hats ---------- */
const HATS = {
  cap: (x, y, z) => {
    const an = Math.atan2(x, z + 0.012);
    let d = Math.max(
      sdE(x, y - 0.056, z + 0.012, 0.133, 0.138, 0.152) +
        0.0028 * hill(((an / 1.0472) % 1) - Math.sign(an) * 0.5, 0, 0.022) * ss(0.19, 0.14, y),
      0.068 - z * 0.1 - y,
    );
    const yc = 0.082 - x * x * 2.6 - Math.max(0, z - 0.12) * 0.22;
    d = smn(d, Math.max(Math.abs(y - yc) - 0.0052, (Math.hypot(x / 0.104, (z - 0.105) / 0.128) - 1) * 0.1), 0.006);
    return smn(d, sdE(x, y - 0.195, z + 0.012, 0.012, 0.007, 0.012), 0.003);
  },
  beanie: (x, y, z) => {
    const an = Math.atan2(x, z + 0.014),
      w = 0.0032 * Math.cos(an * 34),
      b = ss(0.105, 0.098, y);
    return Math.max(
      smn(
        sdE(x, y - 0.06, z + 0.014, 0.134, 0.152 + 0.01 * ss(-0.05, 0.05, -z), 0.153) - w * 0.7,
        sdE(x, y - 0.06, z + 0.014, 0.142, 0.4, 0.161) - w + (1 - b) * 0.06,
        0.006,
      ),
      0.046 - z * 0.05 - y,
    );
  },
  pom: (x, y, z) => Math.hypot(x, y, z) - 0.036 - 0.014 * (noise(x * 130 + 9, y * 130 + z * 90) - 0.5),
  helmet: (x, y, z) => {
    let d = sdE(x, y - 0.045, z + 0.012, 0.146, 0.152, 0.166);
    d = smn(d, Math.max(Math.abs(x) - 0.018, sdE(x, y - 0.045, z + 0.012, 0.2, 0.175, 0.188)), 0.02);
    d += 0.004 * hill(Math.abs(x), 0.075, 0.005) * ss(0.08, 0.12, y);
    d = smx(d, -sdE(x, y + 0.045, z - 0.16, 0.112, 0.112, 0.13), 0.008);
    return Math.max(d, -0.075 - y - ss(0.02, -0.1, z) * 0.035);
  },
};
const HBOX = [
    [-0.21, -0.36, -0.22],
    [0.21, 0.28, 0.24],
  ],
  headAt = new T.Matrix4().makeScale(HQ, HQ, HQ).setPosition(0, HEADY, 0),
  // older hard hats were made for a head of another size
  hatAt = new T.Matrix4().makeScale(0.375, 0.375, 0.375).setPosition(0, HEADY + 0.056 * HQ - 1.8 * 0.375, -0.004);
// how much coarser the people in the street are, on a phone
const CWD = touch ? 1.15 : 1;
/* an eye: white, a ring, the iris, the pupil. The corners sit exactly where the colours change */
const eyeM = (() => {
  const R1 = [0, 0.2, 0.21, 0.36, 0.48, 0.51, 0.54, 0.66, 0.9, 1.3, 1.8],
    n = 22,
    o = { p: [], n: [], ao: [], ix: [], a: [] };
  R1.forEach((a, i) => {
    for (let j = 0; j < n; j++) {
      const w = (j / n) * 6.2832,
        x = Math.sin(a) * Math.cos(w),
        y = Math.sin(a) * Math.sin(w),
        z = Math.cos(a);
      o.n.push(x, y, z);
      o.p.push(x, y, z + (a < 0.54 ? 0.035 * (1 - (a / 0.54) ** 2) : 0));
      o.ao.push(1);
      if (i) {
        const k = i * n + j,
          m = i * n + ((j + 1) % n);
        o.ix.push(k - n, k, m, k - n, m, m - n);
      }
    }
  });
  return o;
})();
const IRIS = ['#5a3a1e', '#3f6b7d', '#4d6a35', '#6b4a24', '#2e2015', '#54707a'];
/* the head with its eyes and brows. sk: skin, hc: hair, eye: which colour of the eyes */
function face(f, sk, hc, eye, lod = 1) {
  f.add(mold('head' + lod, HEADF, ...HBOX, 0.0076 * lod, lod > 1.55 ? CWD : undefined), 'skin', [sk, FACEC], wNeck, {
    at: headAt,
    dark: 0.5,
  });
  const ir = lod < 2.5 && new T.Color(IRIS[eye % IRIS.length]);
  // from far away an eye is a dark dot
  if (!ir) {
    const e = new Batch().of('eye');
    for (const s of [-1, 1])
      e.add(new T.SphereGeometry(0.017, 6, 4), s * EYE[0] * HQ, HEADY + EYE[1] * HQ, (EYE[2] + 0.021) * HQ, '#17110d');
    f.batch(e, BN.head);
  } else
    for (const s of [-1, 1]) {
      const r = EYE[3] * HQ,
        m = new T.Matrix4()
          .makeRotationY(s * 0.03)
          .scale(V(r, r, r))
          .setPosition(s * EYE[0] * HQ, HEADY + EYE[1] * HQ, EYE[2] * HQ);
      f.add(
        eyeM,
        'eye',
        [
          '#e6e1d8',
          (x, y, z, c) => {
            const a = Math.acos(Math.min(1, z > 0.9 ? Math.sqrt(1 - x * x - y * y) : z));
            if (a < 0.205) c.set('#070504');
            else if (a < 0.49) c.copy(ir).multiplyScalar(a > 0.42 ? 0.5 : y < 0 ? 1.45 : 0.9);
            else if (a < 0.525) c.copy(ir).multiplyScalar(0.25);
            else c.multiplyScalar(y > 0.12 ? 0.55 : 0.85); // the lid throws a shadow
          },
        ],
        BN.head,
        { at: m },
      );
    }
  if (lod > 1.55) return f;
  // the lids that close when it blinks
  const lid = new Batch()
    .of('skin')
    .add(new T.SphereGeometry(EYE[3] * HQ * 1.075, 18, 8, 0, Math.PI, 0.25, 1.15).rotateX(-0.25), 0, 0, 0, sk);
  for (const s of [-1, 1]) f.batch(lid, BN.lid, new T.Matrix4().setPosition(s * EYE[0] * HQ, HEADY + EYE[1] * HQ, EYE[2] * HQ));
  f.add(
    mold(
      'brows' + (lod > 2.5),
      (x, y, z) => {
        const ax = Math.abs(x);
        return smn(
          sdC(ax, y, z, 0.017, 0.0325, 0.1185, 0.043, 0.0405, 0.1105, 0.0044, 0.0045),
          sdC(ax, y, z, 0.043, 0.0405, 0.1105, 0.064, 0.0335, 0.091, 0.0045, 0.002),
          0.004,
        );
      },
      [-0.08, 0.01, 0.07],
      [0.08, 0.06, 0.14],
      lod > 2.5 ? 0.009 : 0.0048,
    ),
    'hair',
    [hc, (x, y, z, c) => c.multiplyScalar(0.7)],
    BN.head,
    { at: headAt, dark: 0 },
  );
  return f;
}
function hairOn(f, h, c, lod = 1, under) {
  if (under && !h)
    return f.add(mold('hair-flat', FLATH, ...HBOX, 0.0095), 'hair', c, BN.head, {
      at: headAt,
      dark: 0.75,
      under,
      tight: 0.004,
      reach: 0.016,
    });
  if (!HAIRS[h]) return f;
  return f.add(
    mold('hair' + h + lod, HAIRS[h], ...HBOX, (h === 5 ? 0.0125 : 0.0102) * lod, lod > 1.55 ? CWD : undefined),
    'hair',
    c,
    BN.head,
    { at: headAt, dark: 0.75, under, tight: 0.004, reach: 0.016 },
  );
}
const TOPBOX = [
  [-0.68, 0.5, -0.26],
  [0.68, 1.76, 0.26],
];
const topOn = (f, k, c, o, lod = 1, under) => {
  const [q, m, w] = TOPS[k];
  return f.add(
    mold('top-' + k + lod, lod > 1.55 && k === 'coat' ? COAT0 : q, ...TOPBOX, 0.0195 * lod, lod > 1.55 ? CWD : undefined),
    o || m,
    c,
    w,
    { dark: 0.6, under },
  );
};
const atArm = s => {
  // from a hanging arm, with the elbow at zero, to the arm as it is while the shape is made
  const e = armP(0.29);
  return new T.Matrix4().makeRotationZ(s * ARMA).setPosition(s * e[0], e[1], 0);
};
function handsOn(f, sk, lod = 1) {
  const m = mold('hand' + lod, HANDF, [-0.05, -0.45, -0.07], [0.05, -0.16, 0.1], 0.0082 * lod, lod > 1.55 ? CWD : undefined),
    tint = (x, y, z, c) => {
      if (y < -0.4) ((c.g *= 0.9), (c.b *= 0.88));
    };
  for (const s of [-1, 1]) f.add(m, 'skin', [sk, tint], BN.elb + side(s), { at: atArm(s), flip: s < 0, dark: 0.7 });
  return f;
}
function legsOn(f, c, lod = 1) {
  return f.add(
    mold('legs' + lod, LEGF, [-0.24, 0.06, -0.2], [0.24, 1.14, 0.2], 0.0195 * lod, lod > 1.55 ? CWD : undefined),
    'denim',
    c,
    wLeg,
    { dark: 0.6 },
  );
}
function shoesOn(f, high, c, sole, lod = 1) {
  const k = high ? 'high' : 'low',
    m = mold('shoe' + k + lod, SHOES[k][0], [-0.09, -0.15, -0.12], [0.09, 0.17, 0.22], SHOES[k][1] * lod, lod > 1.55 ? CWD : undefined),
    q = mold('sole' + lod, SHOES.sole[0], [-0.09, -0.17, -0.12], [0.09, -0.08, 0.22], SHOES.sole[1] * lod, lod > 1.55 ? CWD : undefined);
  const lace = new Batch().of('cotton');
  for (let i = 0; i < 4; i++)
    lace.limb([-0.022, -0.028 - i * 0.012, 0.036 + i * 0.017], [0.022, -0.028 - i * 0.012, 0.036 + i * 0.017], 0.0042, 0.0042, sole, 5);
  for (const s of [-1, 1]) {
    const at = new T.Matrix4().setPosition(s * 0.082, HIP - 0.88, 0),
      b = BN.foot + side(s);
    f.add(m, 'leather', c, b, { at, flip: s < 0 });
    f.add(q, 'rubber', sole, b, { at, flip: s < 0, dark: 0.3 });
    if (lod < 1.3) f.batch(lace, b, at);
  }
  return f;
}
/* hips, knees, ankles, shoulders and elbows: everything hangs from the pelvis. The skin is laid over them at the end */
function skeleton(g) {
  const bone = (p, x, y, z) => {
    const b = new T.Bone();
    b.position.set(x, y, z);
    p.add(b);
    return b;
  };
  g.pel = bone(g, 0, HIP, 0);
  g.spine = bone(g.pel, 0, SPN - HIP, 0);
  g.head = bone(g.spine, 0, NECK - SPN, 0);
  g.legs = [-1, 1].map(s => {
    const l = bone(g.pel, s * 0.082, 0, 0);
    l.knee = bone(l, 0, -0.46, 0);
    l.foot = bone(l.knee, 0, -0.42, 0);
    return l;
  });
  g.arms = [-1, 1].map(s => {
    const a = bone(g.spine, s * 0.205, SHO - SPN, 0);
    a.rotation.z = s * ARMA;
    a.elbow = bone(a, 0, -0.29, 0);
    return a;
  });
  g.lid = bone(g.head, 0, HEADY + EYE[1] * HQ - NECK, EYE[2] * HQ);
  g.updateMatrixWorld(true);
  const [r, l] = g.legs,
    [q, w] = g.arms;
  return [g.pel, g.spine, g.head, r, l, r.knee, l.knee, r.foot, l.foot, q, w, q.elbow, w.elbow, g.lid];
}
function flesh(g, f) {
  const m = f.skin(skeleton(g));
  g.add(m);
  g.skin = m;
  return g;
}
