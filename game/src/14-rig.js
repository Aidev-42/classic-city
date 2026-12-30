/* ================= Movement: feet that stay where they are put =================
   Every figure has a pelvis, a spine, a head, arms and legs. The feet say where they want to be, and hips and
   knees follow. So nobody slides over the ground, and on a slope every foot finds its own height. */
const TH = 0.46, // thigh, shin and the height of the ankle
  SHN = 0.42,
  ANK = 0.145;
/* one list of numbers is one pose */
const J0 = {
    py: 0, // pelvis: up, sideways, forward, pitch, yaw, roll
    px: 0,
    pz: 0,
    pp: 0,
    pw: 0,
    pr: 0,
    sx: 0, // spine
    sy: 0,
    sz: 0,
    hx: 0, // head
    hy: 0,
    hz: 0,
    ax: 0, // right arm: swing, twist, spread, elbow, elbow sideways
    ay: 0,
    az: 0.13,
    ae: -0.16,
    aw: 0,
    bx: 0, // left arm
    by: 0,
    bz: 0.13,
    be: -0.16,
    bw: 0,
    fx: 0.015, // right foot: outwards, up, forward, toe down
    fy: 0,
    fz: 0,
    fp: 0,
    gx: 0.015, // left foot
    gy: 0,
    gz: 0,
    gp: 0,
  },
  JK = Object.keys(J0),
  J = { ...J0 },
  blend = (o, w) => {
    if (w > 0.001) for (const k in o) J[k] += (o[k] - J[k]) * w;
  };
/* how long two steps are at this speed, and which part of the time a foot stands on the ground */
const stride = v => {
  const r = ss(2.6, 6.5, v),
    L = Math.min(4.3, 0.8 + v * 0.37);
  return [L, Math.min(0.63 - 0.25 * r, 1.12 / L), r];
};
/* one foot at one moment of the step: [forward, up, toe down] */
const footAt = (u, L, du, r) => {
  const e = (L * du) / 1.08;
  if (u < du) {
    const s = u / du;
    return [e * (0.5 - s) - 0.06 * r, 0, s < 0.22 ? -0.32 * (1 - r) * (1 - s / 0.22) : s > 0.62 ? 0.75 * ((s - 0.62) / 0.38) ** 1.5 : 0];
  }
  const s = (u - du) / (1 - du),
    k = s * s * (3 - 2 * s);
  return [
    e * (k - 0.5) - 0.06 * r - r * 0.16 * Math.sin(Math.PI * Math.min(1, s * 1.7)),
    (0.1 + 0.36 * r) * Math.sin(Math.PI * s ** (0.95 - 0.22 * r)),
    s < 0.5 ? 0.75 + (0.5 * r + 0.1) * Math.sin(Math.PI * s * 2) - 1.0 * s : 0.25 - 1.14 * (s - 0.5) * (1 - 0.6 * r),
  ];
};
function gait(ph, v, w) {
  const [L, du, r] = stride(v),
    u = ph - Math.floor(ph),
    a = footAt(u, L, du, r),
    b = footAt((u + 0.5) % 1, L, du, r),
    c = Math.cos(u * 6.2832),
    late = Math.cos((u - 0.045) * 6.2832), // shoulders follow the hips, forearms follow the shoulders
    later = Math.cos((u - 0.11) * 6.2832),
    mid = Math.cos((u - du / 2) * 12.566),
    A1 = 0.34 + 0.62 * r,
    f0 = (0.5 + 0.5 * later) ** 1.5,
    f1 = (0.5 - 0.5 * later) ** 1.5;
  blend(
    {
      py: -0.018 - 0.045 * r + mid * (0.016 - 0.05 * r),
      px: -0.024 * Math.cos((u - du / 2) * 6.2832) * (1 - 0.55 * r), // the weight goes over the foot that stands
      pw: 0.1 * c,
      pr: 0.035 * Math.sin(u * 6.2832) * (1 - r * 0.5),
      sx: 0.03 + 0.17 * r,
      sy: -(0.22 + 0.16 * r) * late,
      sz: -0.03 * Math.sin(u * 6.2832),
      hx: -0.02 - 0.13 * r - mid * 0.02,
      hy: (0.12 + 0.16 * r) * late, // the head looks straight ahead while the shoulders turn
      hz: 0.02 * Math.sin((u - 0.05) * 6.2832),
      ax: A1 * late - 0.12 * r,
      az: 0.12 + 0.05 * r - 0.16 * r * f1,
      ae: -0.2 - (1 - r) * 0.26 * f1 - r * (1.05 + 0.4 * f1),
      bx: -A1 * late - 0.12 * r,
      bz: 0.12 + 0.05 * r - 0.16 * r * f0,
      be: -0.2 - (1 - r) * 0.26 * f0 - r * (1.05 + 0.4 * f0),
      fx: -0.03 * r,
      fz: a[0],
      fy: a[1],
      fp: a[2],
      gx: -0.03 * r,
      gz: b[0],
      gy: b[1],
      gp: b[2],
    },
    w,
  );
}
/* poses that lie over the walk. u runs from 0 to 1, T is the time in seconds */
const ACTS = {
  // the blow lands when it starts, then the arms lift the tool for the next one
  chop: [
    0.4,
    (u, T) => {
      const k = Math.sin(Math.PI * Math.min(1, u * 1.25)) ** 1.3;
      return {
        ax: -0.75 - 1.75 * k,
        ae: -0.25 - 0.95 * k,
        az: -0.16,
        bx: -0.85 - 1.5 * k,
        be: -0.45 - 0.8 * k,
        bz: -0.34,
        sx: 0.34 - 0.42 * k,
        sy: 0.16 - 0.34 * k,
        hx: 0.05 + 0.2 * k,
        py: -0.09 + 0.06 * k,
      };
    },
  ],
  hello: [1.7, (u, T) => ({ ax: -2.75, az: 0.35, ae: -0.35, aw: Math.sin(T * 13) * 0.5, sz: 0.07, hz: -0.08 })],
  come: [1.8, (u, T) => ({ ax: -1.35, az: 0.1, ae: -1.35 + Math.sin(T * 9) * 0.65, hx: -0.08 + Math.sin(T * 9) * 0.05, sy: -0.15 })],
  bow: [
    1.5,
    (u, T) => ({ sx: 0.95, hx: 0.25, ax: -0.75, ae: -1.7, az: -0.3, bx: 0.3, be: -0.5, bz: 0.2, py: -0.03, pz: -0.12, fz: 0.1, gz: 0.05 }),
  ],
  help: [
    2.2,
    (u, T) => ({
      ax: -2.95,
      az: 0.4 + Math.sin(T * 11) * 0.35,
      ae: -0.2,
      bx: -2.95,
      bz: 0.4 - Math.sin(T * 11) * 0.35,
      be: -0.2,
      hx: -0.15,
      py: Math.abs(Math.sin(T * 5.5)) * 0.05,
    }),
  ],
  cheer: [
    1.6,
    (u, T) => {
      const h = Math.max(0, Math.sin(T * 9.5));
      return {
        ax: -2.8 + h * 0.3,
        az: 0.35,
        ae: -0.5 + h * 0.4,
        bx: -2.8 + h * 0.3,
        bz: 0.35,
        be: -0.5 + h * 0.4,
        hx: -0.28,
        py: h * 0.24 - 0.08 * (1 - h),
        fy: h * 0.24,
        gy: h * 0.24,
        fp: h * 0.6,
        gp: h * 0.6,
        sx: -0.06,
      };
    },
  ],
  dance: [
    1e9,
    (u, T) => {
      const b = T * 5.23, // half a beat of the music
        s = Math.sin(b),
        d = 0.5 - 0.5 * Math.cos(b * 2), // down and up again, without a corner in it
        r = ss(-0.45, 0.45, Math.sin(b - 0.25)), // the arms come a little later than the hips
        up = Math.max(0, s) ** 1.5,
        dn = Math.max(0, -s) ** 1.5,
        o = {
          py: -0.1 + d * 0.065,
          px: s * -0.075,
          pw: Math.sin(b - 0.15) * 0.2,
          pr: s * 0.11,
          sx: 0.03 + 0.05 * Math.sin(b * 2 - 0.6),
          sy: Math.sin(b - 0.35) * -0.36,
          sz: Math.sin(b - 0.2) * -0.1,
          hy: Math.sin(b - 0.5) * 0.2,
          hz: Math.sin(b - 0.4) * 0.1,
          hx: Math.sin(b * 2 - 0.9) * 0.09,
          fx: 0.09 - dn * 0.03,
          gx: 0.09 - up * 0.03,
          fy: dn * 0.1,
          gy: up * 0.1,
          fz: dn * 0.07,
          gz: up * 0.07,
          fp: dn * 0.45,
          gp: up * 0.45,
        },
        a = Math.sin(b - 0.3),
        e = Math.sin(b - 0.75),
        // three figures of the arms. One flows into the next
        A = [
          { ax: -0.85 + a * 0.55, ae: -1.45 - e * 0.2, az: 0.28, bx: -0.85 - a * 0.55, be: -1.45 + e * 0.2, bz: 0.28 },
          { ax: -2.6, az: 0.25 + a * 0.3, ae: -0.5, aw: e * 0.45, bx: -2.6, bz: 0.25 - a * 0.3, be: -0.5, bw: e * 0.45 },
          { ax: 0.2 - 2.7 * r, az: 0.5, ae: -0.95 + 0.8 * r, bx: -2.5 + 2.7 * r, bz: 0.5, be: -0.15 - 0.8 * r },
        ],
        q = T / 4.8,
        i = Math.floor(q),
        w = ss(0.88, 1, q - i),
        A0 = A[i % 3],
        A2 = A[(i + 1) % 3];
      for (const k of ['ax', 'az', 'ae', 'aw', 'bx', 'bz', 'be', 'bw']) o[k] = (A0[k] || 0) * (1 - w) + (A2[k] || 0) * w;
      return o;
    },
  ],
  rest: [
    1e9,
    (u, T) => ({
      py: -0.78,
      pz: -0.1,
      pp: -0.28,
      sx: 0.2 + Math.sin(T * 1.6) * 0.015,
      ax: 0.62,
      ae: -0.12,
      az: 0.3,
      bx: 0.62,
      be: -0.12,
      bz: 0.3,
      fz: 0.72,
      fy: 0.03,
      fp: -0.35,
      fx: 0.05,
      gz: 0.42,
      gy: 0.02,
      gp: 0,
      gx: 0.05,
      hx: 0.06,
    }),
  ],
  grab: [0.42, (u, T) => ({ py: -0.32, sx: 0.75, hx: -0.2, ax: -1.15, ae: -0.25, az: -0.05, bx: -1.15, be: -0.25, bz: -0.05, pz: -0.1 })],
  toss: [
    0.42,
    (u, T) => {
      const k = u < 0.35 ? -1 : Math.min(1, (u - 0.35) * 5);
      return {
        ax: -2.1 + k * 0.9,
        ae: -0.75 + k * 0.6,
        az: 0,
        bx: -2.1 + k * 0.9,
        be: -0.75 + k * 0.6,
        bz: 0,
        sx: 0.12 + k * 0.32,
        gz: 0.25,
        fz: -0.25,
        fp: 0.4,
      };
    },
  ],
  boot: [
    0.46,
    (u, T) => {
      const k = u < 0.3 ? -Math.sin((u / 0.3) * Math.PI * 0.5) : -1 + 2 * Math.min(1, (u - 0.3) * 4.2);
      return {
        fz: k * 0.62 + 0.08,
        fy: k < 0 ? 0.22 * -k : 0.34 * k,
        fp: k < 0 ? 0.9 : 0.35,
        sx: -0.12 * k + 0.02,
        ax: k * 0.7,
        bx: -k * 0.9,
        bz: 0.5,
        az: 0.4,
        pw: -k * 0.25,
        sy: k * 0.4,
        gz: 0.05,
      };
    },
  ],
  fish: [
    1e9,
    (u, T) => ({ ax: -0.95 + Math.sin(T * 1.3) * 0.03, ae: -0.65, az: -0.12, bx: -0.8, be: -0.95, bz: -0.4, sx: 0.06, hx: 0.16 }),
  ],
};
const ease = (a, b, k) => a + (b - a) * k,
  SIDES = ['x', 'y', 'z', 'p'].map(q => ['f' + q, 'g' + q]).concat(['x', 'y', 'z', 'e', 'w'].map(q => ['a' + q, 'b' + q]));
/* two bones reach for a point: x outwards, y down, z forward */
function reach(l, x, y, z, toe) {
  const yy = Math.hypot(x, y),
    d = Math.max(0.12, Math.min(TH + SHN - 0.004, Math.hypot(yy, z))),
    k = Math.acos(Math.max(-1, Math.min(1, (TH * TH + SHN * SHN - d * d) / (2 * TH * SHN)))),
    h = Math.acos(Math.max(-1, Math.min(1, (TH * TH + d * d - SHN * SHN) / (2 * TH * d))));
  l.rotation.set(-(Math.atan2(z, yy) + h), 0, Math.atan2(x, -y), 'ZXY');
  l.knee.rotation.x = Math.PI - k;
  l.foot.rotation.x = toe - l.rotation.x - l.knee.rotation.x;
}
/* From one movement to the next without a jump: at the change we keep the difference between the old pose and the new
   one, and let it melt away. The new movement starts at once, only the body needs a moment to arrive in it. */
function softly(A1, s, dt) {
  const act = s.act || '',
    sig =
      (s.air !== undefined && !s.swim ? 1 : 0) +
      (s.swim ? 2 : 0) +
      (s.seat || 0) * 4 +
      (s.fly ? 16 : 0) +
      (s.bike ? 32 : 0) +
      (s.roll !== undefined ? 64 : 0) +
      (s.dive ? 128 : 0);
  if (dt > 0 && A1.sig >= 0 && (sig !== A1.sig || act !== A1.sa)) {
    for (const k of JK) {
      let d = A1.was[k] - J[k];
      if (Math.abs(d) > Math.PI) d -= Math.round(d / 6.2832) * 6.2832; // a whole turn is no difference
      A1.off[k] = d;
    }
    A1.it = 0;
    A1.il = act === 'chop' || A1.sa === 'chop' || (sig & 64) !== 0 ? 0.12 : sig & 1 ? 0.16 : (A1.sig & 1) === 1 && !(sig & 2) ? 0.2 : 0.34;
  }
  A1.sig = sig;
  A1.sa = act;
  if (A1.it < A1.il) {
    A1.it += dt;
    const u = Math.min(1, A1.it / A1.il),
      w = 1 - u * u * u * (u * (u * 6 - 15) + 10);
    for (const k of JK) J[k] += A1.off[k] * w;
  }
  Object.assign(A1.was, J);
}
/* the whole figure, once a frame. s says what it does: v speed, seat, air (climbing speed or null), swim, roll, hold,
   act and T for a gesture, x y z dir for the ground under its feet */
function rig(g, s, dt) {
  if (!g.pel) return;
  const A1 = (g.A ??= {
      ph: 0,
      w: 0,
      v: 0,
      air: 0,
      vy: 0,
      swim: 0,
      hold: 0,
      seat: 0,
      act: 0,
      last: '',
      roll: 0,
      o: [0, 0],
      land: 0,
      lv: 0,
      fr: 0,
      up: [0, 0],
      T: Math.random() * 9,
      sl: 0,
      ly: 0,
      ac: 0,
      ln: 0,
      was: { ...J0 }, // the pose of the last frame
      off: { ...J0 }, // what is left of the pose before the change
      sig: -1,
      sa: '',
      it: 9,
      il: 1,
      ld: 1,
    }),
    k = r => (dt > 0 ? 1 - Math.exp(-dt * r) : 1),
    v = s.v || 0,
    on = !s.seat && s.air === undefined && !s.fly;
  A1.T += dt;
  A1.v += (v - A1.v) * k(14);
  if (s.ph !== undefined) A1.ph = s.ph;
  else if (on || s.swim) A1.ph += (A1.v * dt) / (s.swim ? 2.3 : stride(A1.v)[0]);
  A1.w += ((on ? ss(0.15, 1.3, A1.v) : 0) - A1.w) * k(13);
  A1.seat = s.seat ? 1 : 0;
  A1.swim += ((s.swim ? 1 : 0) - A1.swim) * k(7);
  A1.hold += ((s.hold ? 1 : 0) - A1.hold) * k(13);
  A1.air += ((s.air === undefined || s.swim ? 0 : 1) - A1.air) * k(s.air === undefined ? 20 : 14);
  if (s.air !== undefined) A1.vy = s.air;
  // knees give way when you land
  if (s.land) A1.lv -= Math.min(4.6, s.land * 0.42);
  A1.lv += (-A1.land * 190 - A1.lv * 17) * Math.min(dt, 0.03);
  A1.land = Math.max(-0.42, Math.min(0.08, A1.land + A1.lv * Math.min(dt, 0.03)));

  Object.assign(J, J0);
  const T1 = A1.T,
    br = Math.sin(T1 * 1.7);
  // standing: breathing, the weight moves from leg to leg, the eyes wander
  const sway = Math.sin(T1 * 0.43),
    glance = Math.sin(T1 * 0.37) * Math.max(0, Math.sin(T1 * 0.23 + 1));
  J.sx = 0.012 * br;
  J.pr = 0.028 * sway;
  J.sz = -0.035 * sway;
  J.hy = 0.55 * glance;
  J.hx = 0.02 * br;
  J.az = J.bz = 0.12 + 0.012 * br;
  J.ax = 0.02 * br;
  J.bx = -0.02 * br;
  J.py = 0.017;
  J.px = -0.022 * sway;
  J.gz = 0.05;
  J.fz = -0.03;
  gait(A1.ph, A1.v, A1.w);
  if (on) {
    // the body answers a little later than the feet: it leans into a turn, forward when you start, back when you stop
    A1.ln += ((s.lean || 0) - A1.ln) * k(9);
    A1.ac += ((s.acc || 0) - A1.ac) * k(8);
    J.sz -= A1.ln * Math.min(1, A1.v / 8) * 0.26;
    J.pr -= A1.ln * Math.min(1, A1.v / 8) * 0.05;
    J.hy += Math.max(-0.7, Math.min(0.7, (s.lean || 0) * 0.5));
    J.sx += Math.max(-0.17, Math.min(0.2, A1.ac * 0.016));
    J.ax -= A1.ac * 0.012;
    J.bx -= A1.ac * 0.012;
  } else A1.ac = 0;
  if (s.look !== undefined) {
    A1.ly += (s.look - A1.ly) * k(6);
    J.hy += A1.ly * 0.62;
    J.sy += A1.ly * 0.22;
  }
  if (A1.air > 0.01) {
    // you push off with the foot that is behind. The knees come up, and before the ground comes both legs reach for it
    if (s.air !== undefined && !(A1.sig & 1)) A1.ld = Math.cos(A1.ph * 6.2832) > 0 ? 1 : 0;
    const up = ss(-5, 5, A1.vy),
      run = ss(2.5, 6, A1.v),
      top = Math.exp(-((A1.vy / 3.6) ** 2)), // the moment at the top
      near = A1.vy < 0 && s.gap !== undefined ? ss(1.5, 0.25, s.gap) : 0,
      f = 0.12 + 0.3 * up + 0.14 * top * (1 - run * 0.4),
      b = 0.1 + 0.05 * up + 0.2 * top * (1 - run * 0.6),
      a = {
        py: -0.02 * near,
        px: 0,
        pw: 0,
        sx: 0.08 + 0.12 * up + 0.1 * top + 0.08 * near,
        sy: 0,
        hx: -0.08 + 0.2 * (1 - up),
        fy: ease(f, 0.04, near),
        fz: ease(0.1 + (0.16 + 0.2 * run) * up + 0.06 * top, 0.1, near),
        fp: ease(0.35, 0.12, near),
        gy: ease(b, 0.07, near),
        gz: ease(-0.06 - (0.16 + 0.26 * run) * up, -0.06, near),
        gp: ease(0.75, 0.35, near),
      },
      far1 = { x: -1.15 * up - 0.45 * (1 - up), z: 0.42 + 0.55 * (1 - up), e: -0.75 - 0.25 * top },
      far2 = { x: (0.35 * run - 0.5) * up - 0.55 * (1 - up), z: 0.5 + 0.55 * (1 - up), e: -0.7 - 0.2 * top };
    // the arm on the other side goes forward
    Object.assign(a, { ax: far2.x, az: far2.z, ae: far2.e, bx: far1.x, bz: far1.z, be: far1.e });
    if (!A1.ld)
      for (const [m, n] of SIDES) {
        if (!(m in a)) continue;
        const q = a[m];
        a[m] = a[n];
        a[n] = q;
      }
    blend(a, A1.air);
  }
  // in the basket of the balloon: feet apart, one hand on the edge, the other one at the burner
  if (s.fly) {
    const b = s.burn ? 1 : 0;
    A1.fb = (A1.fb || 0) + (b - (A1.fb || 0)) * k(7);
    const q = A1.fb;
    blend(
      {
        py: -0.03,
        pr: 0.02 * Math.sin(T1 * 0.9),
        sx: 0.05 - 0.09 * q + 0.02 * Math.sin(T1 * 0.7),
        sy: 0.12 * Math.sin(T1 * 0.31) * (1 - q),
        hx: 0.12 - 0.42 * q,
        hy: 0.5 * Math.sin(T1 * 0.27) * (1 - q),
        ax: ease(-0.62, -2.75, q),
        az: ease(0.42, 0.16, q),
        ae: ease(-0.55, -0.25, q),
        bx: -0.62,
        bz: 0.42,
        be: -0.55,
        fx: 0.07,
        gx: 0.07,
        fz: 0.05,
        gz: -0.05,
        fy: 0,
        gy: 0,
        fp: 0,
        gp: 0,
      },
      1,
    );
  }
  if (A1.swim > 0.01) {
    const go1 = ss(0.4, 2, A1.v),
      c = A1.ph - Math.floor(A1.ph),
      // an arm is quick over the water and slow under it, where it does the work
      arm = u => {
        u -= Math.floor(u);
        return u < 0.4 ? (u / 0.4) * Math.PI : Math.PI + ((u - 0.4) / 0.6) * Math.PI;
      },
      a = arm(c),
      a2 = arm(c + 0.5),
      over = q => Math.max(0, Math.sin(q)), // how high the elbow is
      roll = Math.sin(c * 6.2832 + 0.35),
      air1 = Math.floor(A1.ph) % 2 === 0 ? Math.max(0, Math.sin(c * 6.2832 - 0.4)) ** 2 : 0, // every second time the head turns for air
      f = A1.ph * 37.7, // six kicks for two arms
      still = {
        pp: 0.12,
        sx: 0.08,
        hx: -0.12,
        ax: -0.95 + Math.sin(T1 * 3) * 0.12,
        az: 0.55 + Math.cos(T1 * 3) * 0.32,
        ae: -0.5,
        bx: -0.95 + Math.sin(T1 * 3) * 0.12,
        bz: 0.55 + Math.cos(T1 * 3) * 0.32,
        be: -0.5,
        fz: Math.sin(T1 * 4) * 0.26,
        fy: 0.22 + Math.cos(T1 * 4) * 0.16,
        fp: 0.7,
        gz: -Math.sin(T1 * 4) * 0.26,
        gy: 0.22 - Math.cos(T1 * 4) * 0.16,
        gp: 0.7,
      },
      crawl = {
        pp: 1.44,
        pr: 0,
        sx: 0.02,
        sy: roll * 0.52,
        hx: -0.72 + 0.16 * air1,
        hy: roll * -0.42 + 1.05 * air1,
        ax: a - Math.PI * 2,
        az: 0.1 + 0.42 * over(a),
        ae: -0.12 - 1.35 * over(a) - 0.75 * Math.max(0, -Math.sin(a)) ** 2,
        bx: a2 - Math.PI * 2,
        bz: 0.1 + 0.42 * over(a2),
        be: -0.12 - 1.35 * over(a2) - 0.75 * Math.max(0, -Math.sin(a2)) ** 2,
        pw: roll * 0.2,
        fx: 0.02,
        gx: 0.02,
        fz: Math.sin(f) * 0.19,
        fy: -0.1 + 0.05 * Math.max(0, Math.sin(f)),
        fp: 1.3 + Math.cos(f) * 0.25,
        gz: -Math.sin(f) * 0.19,
        gy: -0.1 + 0.05 * Math.max(0, -Math.sin(f)),
        gp: 1.3 - Math.cos(f) * 0.25,
      };
    // under water: arms ahead, both legs together, one long wave from the chest to the toes
    A1.dv = (A1.dv || 0) + ((s.dive ? 1 : 0) - (A1.dv || 0)) * k(9);
    if (A1.dv > 0.01) {
      const w = T1 * 9,
        dol = {
          pp: 1.5 + 0.16 * Math.sin(w),
          sx: 0.18 * Math.sin(w + 1.1),
          sy: 0,
          hx: -0.35,
          hy: 0,
          ax: -3.02,
          az: -0.12,
          ae: -0.05,
          bx: -3.02,
          bz: -0.12,
          be: -0.05,
          pw: 0,
          fz: 0.2 * Math.sin(w - 1),
          fy: -0.09,
          fp: 1.45,
          fx: 0,
          gz: 0.2 * Math.sin(w - 1),
          gy: -0.09,
          gp: 1.45,
          gx: 0,
        };
      for (const q in dol) crawl[q] = ease(crawl[q] ?? 0, dol[q], A1.dv);
    }
    if (s.stroke && s.swim && !s.dive && go1 > 0.6) {
      for (let i = 0; i < 2; i++) {
        const u = c + i * 0.5 - Math.floor(c + i * 0.5) > 0.4;
        if (u && !A1.st1?.[i]) s.stroke(i);
        (A1.st1 ??= [1, 1])[i] = u;
      }
      const q = Math.floor(f / 6.2832);
      if (q !== A1.kick) s.stroke(2);
      A1.kick = q;
    }
    if (A1.dv < 0.5) for (const q in crawl) crawl[q] = ease(still[q] ?? 0, crawl[q], q === 'ax' || q === 'bx' ? (go1 > 0.5 ? 1 : 0) : go1);
    blend(crawl, A1.swim);
  }
  if (s.seat) {
    const wh = (s.turn || 0) * 0.28,
      b = s.seat === 2;
    blend(
      {
        py: 0,
        sx: b ? 0.04 : -0.05,
        sy: 0,
        sz: b ? 0 : (s.turn || 0) * -0.06,
        hy: J.hy * (b ? 1 : 0.3) - (b ? 0 : (s.turn || 0) * -0.3),
        ax: b ? -0.5 : -0.95 - wh,
        ae: b ? -0.7 : -0.45,
        az: b ? 0.1 : -0.02,
        bx: b ? -0.5 : -0.95 + wh,
        be: b ? -0.7 : -0.45,
        bz: b ? 0.1 : -0.02,
        fz: b ? 0.48 : 0.76,
        fy: b ? 0.43 : 0.5,
        fp: b ? 0 : -0.35,
        fx: 0.04,
        gz: b ? 0.44 : 0.76,
        gy: b ? 0.43 : 0.5,
        gp: b ? 0 : -0.35,
        gx: 0.04,
      },
      1,
    );
    // on the hover bike: one leg on each side, both hands on the bar
    if (s.bike)
      blend(
        {
          sx: 0.22,
          hx: -0.16,
          ax: -1.12 - wh * 0.5,
          ae: -0.22,
          az: 0.1,
          bx: -1.12 + wh * 0.5,
          be: -0.22,
          bz: 0.1,
          fx: 0.2,
          gx: 0.2,
          fz: 0.2,
          gz: 0.2,
          fy: 0.42,
          gy: 0.42,
          fp: 0.25,
          gp: 0.25,
        },
        1,
      );
  }
  if (A1.hold > 0.01)
    blend({ ax: -1.12, ae: -0.55, az: -0.06, bx: -1.12, be: -0.55, bz: -0.06, sx: J.sx * 0.5 - 0.08, sy: J.sy * 0.2 }, A1.hold);
  // a gesture comes and goes softly
  {
    const D = ACTS[s.act];
    if (D) {
      if (A1.last !== s.act) A1.last = s.act;
      A1.act += (1 - A1.act) * k(s.act === 'chop' ? 40 : 13);
    } else A1.act += (0 - A1.act) * k(11);
    const L1 = ACTS[A1.last];
    if (L1 && A1.act > 0.01) {
      if (D) A1.aT = s.T || 0;
      const o = L1[1](Math.min(1, (A1.aT || 0) / L1[0]), A1.aT || 0);
      // the legs keep walking under a wave of the hand
      if (A1.w > 0.2)
        for (const q of ['fx', 'fy', 'fz', 'fp', 'gx', 'gy', 'gz', 'gp', 'py', 'px', 'pz', 'pw', 'pr'])
          if (q in o) o[q] = ease(o[q], J[q], A1.w);
      blend(o, A1.act * (D && D[0] < 90 ? Math.min(1, (D[0] - (s.T || 0)) * 7) : 1));
    }
  }
  J.py += A1.land;
  if (A1.land < 0) {
    J.sx -= A1.land * 0.9;
    J.az -= A1.land * 0.7;
    J.bz -= A1.land * 0.7;
  }
  if (s.stag > 0) {
    const q = Math.min(1, s.stag * 2.2);
    J.sx -= 0.35 * q;
    J.az += 0.8 * q;
    J.bz += 0.8 * q;
    J.sz += Math.sin(T1 * 17) * 0.14 * q;
  }
  // a roll: head down, knees in, once around
  if (s.roll !== undefined) {
    const q = Math.min(1, s.roll),
      w = Math.sin(Math.PI * Math.min(1, q * 1.02)) ** 0.5;
    blend(
      {
        py: -0.52,
        sx: 1.15,
        sy: 0,
        hx: 0.75,
        ax: -1.5,
        ae: -1.5,
        az: 0.1,
        bx: -1.5,
        be: -1.5,
        bz: 0.1,
        fz: 0.34,
        fy: 0.62,
        fp: 0.6,
        gz: 0.3,
        gy: 0.6,
        gp: 0.6,
      },
      w,
    );
    J.pp = 6.2832 * (q * q * (3 - 2 * q));
  }
  softly(A1, s, dt);

  // the ground under each foot
  if (on && s.x !== undefined && A1.swim < 0.3) {
    const sn = Math.sin(s.dir),
      cs = Math.cos(s.dir),
      h = (side, f) =>
        Math.max(
          -0.42,
          Math.min(0.42, (s.gr || ground)(s.x + sn * f * 1.08 + cs * side * 1.08, s.z + cs * f * 1.08 - sn * side * 1.08) - s.y),
        ) / 1.08,
      a = h(-0.09 - J.fx, J.fz),
      b = h(0.09 + J.gx, J.gz),
      sl = Math.max(-0.5, Math.min(0.5, (h(0, 0.4) - h(0, -0.4)) / 0.86));
    A1.o[0] += (a - A1.o[0]) * k(22);
    A1.o[1] += (b - A1.o[1]) * k(22);
    A1.sl += (sl - A1.sl) * k(12);
  } else {
    A1.o[0] *= 1 - k(20);
    A1.o[1] *= 1 - k(20);
    A1.sl *= 1 - k(20);
  }
  const low = Math.min(A1.o[0], A1.o[1], 0) * 0.85;
  J.py += low;
  J.sx += A1.sl * 0.3;
  const pel = HIP + J.py,
    foot = (l, sd, x, y, z, p, o) => {
      const t1 = p - A1.sl * 0.8 * (1 - Math.min(1, y * 5)),
        lift = Math.max(0, Math.sin(t1)) * 0.13;
      reach(l, sd * x - J.px, -(pel - ANK - y - o - lift), z - J.pz, t1 - J.pp * (A1.swim > 0.5 || s.roll !== undefined ? 0 : 1));
    };
  g.pel.position.set(J.px, pel, J.pz);
  g.pel.rotation.set(J.pp, J.pw, J.pr, 'YXZ');
  g.spine.rotation.set(J.sx, J.sy, J.sz - J.pr, 'YXZ');
  g.head.rotation.set(J.hx, J.hy, J.hz, 'YXZ');
  // a blink every few seconds, now and then two
  if (g.lid) {
    if ((A1.bl = (A1.bl ?? Math.random() * 4) - dt) < -0.16) A1.bl = Math.random() < 0.18 ? 0.12 : 1.6 + Math.random() * 4.2;
    g.lid.rotation.x = -0.8 + (A1.bl < 0 ? 1.55 * Math.sin((Math.PI * -A1.bl) / 0.16) : 0);
  }
  const [ra, la] = g.arms;
  ra.rotation.set(J.ax, J.ay, -J.az, 'XYZ');
  ra.elbow.rotation.set(J.ae, 0, -J.aw);
  la.rotation.set(J.bx, J.by, J.bz, 'XYZ');
  la.elbow.rotation.set(J.be, 0, J.bw);
  foot(g.legs[0], -1, J.fx, J.fy, J.fz, J.fp, A1.o[0]);
  foot(g.legs[1], 1, J.gx, J.gy, J.gz, J.gp, A1.o[1]);
  // cloth follows late
  const gale = Math.max(0, (s.wf || 0) - (s.seat ? 0 : 1.2)),
    flow = Math.min(1.3, A1.v * 0.105 + gale * (s.seat ? 0.05 : 0.075) + (A1.air > 0.3 ? Math.max(0, -A1.vy) * 0.12 : 0));
  A1.fr += (flow - A1.fr) * k(7);
  if (g.scarf) g.scarf.rotation.z += ((s.ws || 0) * 0.09 - g.scarf.rotation.z) * k(4);
  if (g.cape?.soft) g.cape.rotation.z += (Math.max(-0.5, Math.min(0.5, (s.ws || 0) * 0.045)) - g.cape.rotation.z) * k(4);
  if (g.scarf) g.scarf.rotation.x = -1.15 + A1.fr + Math.sin(T1 * (3 + A1.v)) * (0.05 + A1.v * 0.008) - J.sx;
  if (g.cape)
    g.cape.rotation.x =
      (g.cape.soft ? 0.03 + A1.fr * 0.72 + Math.sin(T1 * (2.4 + A1.v * 0.9)) * (0.015 + A1.v * 0.008) : 0) -
      (g.cape.soft && J.sx > 0 ? -J.sx * 0.4 : 0);
  // a foot has touched the ground
  if (s.step && on && A1.w > 0.5) {
    const [, du] = stride(A1.v);
    for (let i = 0; i < 2; i++) {
      const dn = A1.ph + i * 0.5 - Math.floor(A1.ph + i * 0.5) < du;
      if (dn && !A1.up[i]) s.step(i, i ? J.gz : J.fz);
      A1.up[i] = dn;
    }
  }
}
const RG = {};
/* the short way: ph is the place in the step, k how wide it is, sit folds the legs */
function pose(g, ph, k, sit) {
  RG.v = k * 2;
  RG.ph = ph / 6.2832;
  RG.seat = sit ? 2 : 0;
  rig(g, RG, 0);
}
/* the same legs for the people of the city, who are drawn all at once: [hip, knee, arm] */
const legOf = (u, v) => {
  const [L, du, r] = stride(v),
    [z, y] = footAt(u - Math.floor(u), L, du, r),
    yy = HIP - 0.02 - ANK - y,
    d = Math.min(TH + SHN - 0.004, Math.hypot(yy, z)),
    k = Math.acos(Math.max(-1, (TH * TH + SHN * SHN - d * d) / (2 * TH * SHN))),
    h = Math.acos(Math.min(1, (TH * TH + d * d - SHN * SHN) / (2 * TH * d)));
  return [-(Math.atan2(z, yy) + h), Math.PI - k];
};
/* what a figure can hold in its hand */
const TOOL = {};
const tool = k =>
  (TOOL[k] ??= (() => {
    const b = new Batch().of('boards');
    if (k === 'rod')
      b.of('leather')
        .limb([0, 0, -0.25], [0, 0.06, -0.02], 0.026, 0.024, '#3a2a1c', 10)
        .of('chrome')
        .add(new T.CylinderGeometry(0.045, 0.045, 0.04, 18), 0, -0.05, 0.06, '#c3c9cb', 0, 0, 0, Math.PI / 2)
        .limb([0.025, -0.05, 0.06], [0.055, -0.09, 0.06], 0.006, 0.006, '#c3c9cb', 6)
        .of('paint')
        .limb([0, 0.06, -0.02], [0, 0.35, 1.0], 0.02, 0.014, '#7a2c1c', 9)
        .limb([0, 0.35, 1.0], [0, 0.95, 2.2], 0.014, 0.006, '#7a2c1c', 8)
        .of('smooth')
        .limb([0, 0.95, 2.2], [0, -1.5, 3.0], 0.004, 0.004, '#e8ecec', 4)
        .ball(0, -1.5, 3.0, 0.05, '#e4573d', 0, 1)
        .ball(0, -1.525, 3.0, 0.046, '#f1efe8', 0, 1);
    else {
      // a handle that is a little thicker where the hands are
      b.limb([0, 0.004, -0.2], [0, 0, -0.05], 0.025, 0.02, '#9a7040', 10)
        .limb([0, 0, -0.05], [0, 0.006, 0.34], 0.02, 0.019, '#a57a48', 10)
        .limb([0, 0.006, 0.34], [0, 0, 0.63], 0.019, 0.021, '#9a7040', 10)
        .of('leather')
        .limb([0, 0.003, -0.13], [0, 0, 0.02], 0.0265, 0.0235, '#3a2a1c', 10)
        .of('chrome');
      if (k === 'axe') {
        const g = new T.ExtrudeGeometry(
          new T.Shape(
            [
              [0.05, 0.05],
              [0.05, -0.045],
              [-0.06, -0.05],
              [-0.13, -0.1],
              [-0.165, -0.115],
              [-0.182, -0.04],
              [-0.184, 0.04],
              [-0.165, 0.115],
              [-0.13, 0.095],
              [-0.06, 0.05],
            ].map(q => new T.Vector2(...q)),
          ),
          { depth: 0.012, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 3 },
        )
          .translate(0, 0, -0.006)
          .rotateY(-Math.PI / 2)
          .rotateX(-Math.PI / 2);
        b.add(g, 0, 0, 0.55, '#c9cfd1').rb(0, 0.0, 0.55, 0.052, 0.085, 0.1, 0.014, '#7d8588');
      }
      if (k === 'pick')
        b.limb([0, 0, 0.6], [0, -0.17, 0.585], 0.03, 0.022, '#b4babc', 10)
          .limb([0, -0.17, 0.585], [0, -0.32, 0.51], 0.022, 0.004, '#d3d8d9', 10)
          .limb([0, 0, 0.6], [0, 0.17, 0.585], 0.03, 0.024, '#b4babc', 10)
          .limb([0, 0.17, 0.585], [0, 0.3, 0.52], 0.024, 0.013, '#d3d8d9', 10)
          .rb(0, 0, 0.6, 0.06, 0.085, 0.08, 0.014, '#7d8588');
    }
    return b.mesh('free').geometry;
  })());
function hand(g, k) {
  if (g.held === k || !g.arms) return;
  g.held = k;
  g.tool?.removeFromParent();
  g.tool = null;
  if (!k) return;
  const m = (g.tool = new T.Mesh(tool(k), bodyM));
  m.castShadow = true;
  m.position.set(0, -0.3, 0.03);
  if (k === 'rod') m.rotation.x = 1.35;
  g.arms[0].elbow.add(m);
}
/* a crate carried in both arms */
function carry(g, k) {
  if (g.load === k || !g.spine) return;
  g.load = k;
  g.loadM?.removeFromParent();
  g.loadM = null;
  if (!k || !BI[k]) return;
  const m = (g.loadM = new T.Mesh(BI[k].geometry, bodyM)),
    s = k === 'crate' || k === 'barrel' ? 0.72 : 0.95;
  m.castShadow = true;
  m.scale.setScalar(s);
  m.position.set(0, 0.3, 0.22 + KINDS[k].r * s);
  g.spine.add(m);
}
/* the buttons for it */
const GESTK = ['hello', 'come', 'bow', 'help', 'dance', 'cheer', 'rest'], // keys 1 to 7
  MOVES1 = [
    ['Dance', 'dance'],
    ['Cheer', 'cheer'],
    ['Sit', 'rest'],
  ];
