/* ================= The wind =================
   One wind for everybody: it is worked out from the slot, so two players see the same clouds go the same way.
   It turns slowly, it comes in gusts, it is stronger in the rain and stronger high up.
   Leaves, smoke, flags, the windmill, the ball, capes and above all the balloon feel it. */
const WIND = { x: -2, z: 1, v: 2.3, a: 0, ox: 0, oy: 0, oz: 0 };
function blow(dt) {
  const s = wSlot() * 0.4, // seconds, the same for all
    turn = 0.46 + 0.5 * Math.sin(s * 0.013) + 0.28 * Math.sin(s * 0.037 + 2),
    gust = 0.72 + 0.3 * Math.sin(s * 0.21) * Math.sin(s * 0.057 + 1) + 0.28 * Math.max(0, Math.sin(s * 0.11 + 0.7)) ** 4,
    v = 2.6 * WX.wind * WX.wind * gust,
    q = Math.min(1, dt * 0.8);
  WIND.x += (-Math.cos(turn) * v - WIND.x) * q;
  WIND.z += (Math.sin(turn) * v - WIND.z) * q;
  WIND.v = Math.hypot(WIND.x, WIND.z);
  WIND.a = Math.atan2(WIND.x, WIND.z); // where it blows to
}
/* the wind as somebody feels it who moves with (vx, vz) and looks along dir: [from the front, from the left] */
const FEEL = [0, 0];
function feel(vx, vz, dir) {
  const x = WIND.x - vx,
    z = WIND.z - vz,
    s = Math.sin(dir),
    c = Math.cos(dir);
  FEEL[0] = -(x * s + z * c);
  FEEL[1] = x * c - z * s;
  return FEEL;
}

/* ================= The balloon: warm air lifts it, the wind carries it, and the basket hangs below like a pendulum ================= */
const BAL = { up: 0, vy: 0, burn: 0, hot: 0, sx: 0, sz: 0, wx: 0, wz: 0, ax: 0, az: 0 },
  CEIL = 24; // how far above its usual height it can climb
function balloon(dt, wx, wz, m, sp) {
  const B = BAL,
    x0 = P.v.x,
    z0 = P.v.z,
    high = 1 + B.up / 18;
  // the propellers push gently against a lot of air. Without them you drift with the wind
  const gale = 0.9 * high * Math.min(1, 9.5 / Math.max(1, WIND.v)), // in a storm it is hard work, but you still get home
    tx = wx * sp + WIND.x * gale,
    tz = wz * sp + WIND.z * gale,
    k = 1 - Math.exp(-dt * (m > 0.1 ? 1.25 : 0.55));
  P.v.x += (tx - P.v.x) * k;
  P.v.z += (tz - P.v.z) * k;
  if (m > 0.1) {
    const d = wrapA(Math.atan2(wx, wz) - P.dir);
    P.lean += (Math.max(-1, Math.min(1, d)) - P.lean) * Math.min(1, dt * 2);
    P.dir += d * Math.min(1, dt * 1.7);
  } else P.lean *= Math.exp(-dt * 1.5);
  // the burner heats the air, and warm air needs a moment before it lifts
  B.burn = keys.burn && play && !paused ? 1 : 0;
  B.hot += ((B.burn ? 1 : 0) - B.hot) * Math.min(1, dt * (B.burn ? 1.4 : 0.7));
  B.vy += ((B.hot * 8.5 - 2.1) * (B.up <= 0 && B.hot < 0.25 ? 0 : 1) - B.vy) * Math.min(1, dt * 1.1);
  B.up += B.vy * dt;
  if (B.up <= 0) {
    B.up = 0;
    B.vy = Math.max(0, B.vy);
  }
  if (B.up > CEIL) {
    B.up = CEIL;
    B.vy = Math.min(0, B.vy);
  }
  if (B.burn) burnFx(dt);
  // the pendulum: four metres of rope, and it never quite comes to rest
  const ax = (P.v.x - x0) / Math.max(dt, 1e-3),
    az = (P.v.z - z0) / Math.max(dt, 1e-3),
    s = Math.sin(P.dir),
    c = Math.cos(P.dir);
  B.ax += (Math.max(-9, Math.min(9, ax)) - B.ax) * Math.min(1, dt * 5);
  B.az += (Math.max(-9, Math.min(9, az)) - B.az) * Math.min(1, dt * 5);
  const f = B.ax * s + B.az * c + (WIND.v - 2) * 0.12 * Math.sin(t * 0.9),
    r = B.ax * c - B.az * s + (WIND.v - 2) * 0.1 * Math.sin(t * 0.7 + 1);
  B.wx += (f * 0.22 - B.sx * 3.1 - B.wx * 0.75) * dt;
  B.wz += (-r * 0.22 - B.sz * 3.1 - B.wz * 0.75) * dt;
  B.sx = Math.max(-0.3, Math.min(0.3, B.sx + B.wx * dt));
  B.sz = Math.max(-0.3, Math.min(0.3, B.sz + B.wz * dt));
}
/* fire in the mouth of the envelope */
function burnFx(dt) {
  for (let i = few(dt * 95, P.p.x, P.p.z); i-- > 0;)
    mote(
      BIT.spark,
      P.p.x + rand(-0.1, 0.1),
      P.p.y + 3.25,
      P.p.z + rand(-0.1, 0.1),
      P.v.x + rand(-0.4, 0.4),
      rand(3, 6) + BAL.vy,
      P.v.z + rand(-0.4, 0.4),
      rand(0.4, 0.75),
      Math.random() < 0.6 ? '#ffb050' : '#fff0b0',
      1,
      rand(0.16, 0.34),
      7,
    );
}
const letBurn = () => {
  Object.assign(BAL, { up: 0, vy: 0, burn: 0, hot: 0, sx: 0, sz: 0, wx: 0, wz: 0, ax: 0, az: 0 });
  keys.burn = 0;
};

/* ================= Driving: two axles, four tyres =================
   The front wheels steer and the back wheels push. A tyre holds on until it is asked for too much, and then it slides.
   You say where you want to go, and the driver turns the wheel for you. */
const CAR = { st: 0, yr: 0, brk: 0, spin: 0, g: 2.7, race: 6 }, // g: how well the tyres stick, race: the same with the soft tyres of the slot race
  // distance of the axles from the middle, weight in turns, how strong the engine is, how strong the brakes
  CARS = {
    kart: { a: 0.92, b: 0.98, iz: 1.15, go: 15, stop: 24, lock: 0.62 },
    truck: { a: 1.6, b: 1.5, iz: 2.9, go: 9.5, stop: 17, lock: 0.5 },
    hover: { a: 0.9, b: 0.9, iz: 1.3, go: 17, stop: 15, lock: 0.7 },
  };
/* what a tyre gives for a slip angle: first straight up, then flat, then a little less */
const tyre = a => {
  const q = Math.min(1.6, Math.abs(a) * 6.2);
  return Math.sign(a) * (q < 1 ? q * (1.5 - 0.5 * q * q) : 1 - 0.14 * (q - 1));
};
function drive(dt, wx, wz, m, sp) {
  const s = (P.on = surf(P.p.x, P.p.z)),
    C = CARS[G.ride] || CARS.kart,
    air = P.air > 0.08,
    bike = hover(),
    n = Math.max(1, Math.ceil(dt / 0.0085)), // small steps, or the tyres begin to shake
    h = dt / n;
  let fx = Math.sin(P.dir),
    fz = Math.cos(P.dir),
    f = P.v.x * fx + P.v.z * fz,
    q = P.v.x * fz - P.v.z * fx;
  const f0 = f,
    d = m > 0.1 ? wrapA(Math.atan2(wx, wz) - P.dir) : 0,
    ad = Math.abs(d),
    // rain makes roads slippery, not in a race: there the laps have to be comparable
    wet = RC.on ? 0 : U.uWt.value * (s.k ? 0.2 : 0.34),
    mu = (bike ? 5.5 : 4.2 + s.g * 1.35) * (1 - wet) * (boost > 0 && !RC.on ? 0.85 : 1),
    gr = RC.on ? CAR.race : CAR.g,
    back = m > 0.3 && ad > 2.3 && f > 5, // you want the other way: first the brakes
    // up a hill it gets slow, down a hill it runs
    hill1 = air || RC.on ? 0 : (ground(P.p.x + fx * 1.4, P.p.z + fz * 1.4) - ground(P.p.x - fx * 1.4, P.p.z - fz * 1.4)) / 2.8,
    top =
      m * sp * Math.max(0.3, Math.cos(Math.min(ad, 1.5) * 0.8)) * (RC.on ? 1.045 : 1) * (1 - Math.max(-0.12, Math.min(0.3, hill1 * 0.45)));
  CAR.brk = air ? 0 : back ? 1 : m < 0.1 && f > 1 ? 0.35 : top < f - 4 ? 0.6 : 0;
  CAR.spin = 0;
  for (let i = 0; i < n; i++) {
    const v = Math.abs(f),
      lock = C.lock / (1 + (v / 13) ** 2 * 1.1),
      w = m > 0.1 ? Math.max(-1, Math.min(1, d * 2.1 - CAR.yr * 0.16)) * lock : 0,
      side1 = Math.atan2(q, Math.max(4, v)); // when the back comes round, a good driver steers into the slide
    CAR.st += (Math.max(-0.7, Math.min(0.7, w + side1 * 0.85 * ss(5, 12, v))) - CAR.st) * Math.min(1, h * (v > 12 ? 9 : 14));
    if (air) {
      P.dir += CAR.yr * h * 0.6;
      continue;
    }
    // the engine is strong at the start and has nothing left at the top
    let a = back
      ? -C.stop * Math.min(1, v / 2)
      : f < top
        ? Math.min(C.go * (boost > 0 ? 2.6 : 1) * (RC.on ? 2.2 : 1), (top - f) * (boost > 0 ? 7 : 4.8))
        : Math.max(-C.stop * 0.55, (top - f) * (m > 0.1 ? 2.4 : 1.6));
    a -= hill1 * 9.5;
    const pull = Math.min(1, Math.abs(a) / (mu + 6)),
      // a tyre that pushes hard has less left to hold the side
      hold = Math.sqrt(Math.max(0.25, 1 - pull * pull * 0.6)),
      u = Math.max(3, v),
      sf = tyre(Math.atan2(q + CAR.yr * C.a, u) - CAR.st),
      sr = tyre(Math.atan2(q - CAR.yr * C.b, u)),
      load = Math.max(-0.16, Math.min(0.16, a * 0.008)), // braking puts the weight on the front wheels
      Ff = -mu * gr * sf * (0.5 - load),
      Fr = -mu * gr * sr * (0.5 + load) * hold;
    q += (Ff + Fr - f * CAR.yr) * h;
    const yd = CAR.yr + ((C.a * Ff - C.b * Fr) / C.iz) * h,
      // at a walking pace it simply rolls where the wheels point, and turns on the spot when it has to
      slow1 = (m > 0.1 ? Math.max(-1, Math.min(1, d * 4)) : 0) * (2.3 + 1.5 * Math.min(1, v / 5)),
      k = ss(5, 13, v);
    CAR.yr = (CAR.yr + (slow1 - CAR.yr) * Math.min(1, h * 12)) * (1 - k) + yd * k;
    CAR.yr = Math.max(-4.2, Math.min(4.2, CAR.yr));
    // nobody spins like a top: past a certain angle the tyres dig in
    const over = Math.max(0, Math.abs(side1) - 0.42);
    CAR.yr *= Math.exp(-h * over * 16);
    q *= Math.exp(-h * ((1 - k) * 9 + over * 7));
    f += (a + q * CAR.yr * 0.35) * h;
    CAR.spin = Math.max(CAR.spin, Math.abs(sr));
    const dd = CAR.yr * h;
    P.dir += dd;
  }
  fx = Math.sin(P.dir);
  fz = Math.cos(P.dir);
  P.v.set(fx * f + fz * q, 0, fz * f - fx * q);
  // a storm leans on the side of the car. Not in a race: there every lap has to be the same
  if (WX.storm > 0.05 && !RC.on && Math.abs(f) > 3) {
    const g = WX.storm * (bike ? 0.34 : G.ride === 'truck' ? 0.16 : 0.24) * dt;
    P.v.x += WIND.x * g;
    P.v.z += WIND.z * g;
  }
  P.turn += (Math.max(-1, Math.min(1, CAR.st / 0.36)) - P.turn) * Math.min(1, dt * 14);
  P.lean = P.turn * 0.6;
  P.acc = (f - f0) / Math.max(dt, 1e-3);
  P.slip = q;
  P.spin += ((boost > 0 && !air ? f * 1.25 : f) * dt) / 0.38;
  if (boost > 0 && !air) boostFx(P.p, P.dir, f, dt);
  // wheels that slide throw up what they stand on
  const v = Math.abs(f),
    slide = Math.min(1, Math.abs(q) / 5),
    hard = back && v > 5 ? 1 : 0;
  if (!air && s.k && v > 6 && Math.random() < dt * (touch ? 10 : 26) * (0.35 + slide + hard))
    puff(
      P.p.x - fx * 1.2 + rand(-0.5, 0.5),
      P.p.y + 0.25,
      P.p.z - fz * 1.2 + rand(-0.5, 0.5),
      -fx * 1.5,
      0.9,
      -fz * 1.5,
      0.8 + slide * 0.5,
      s.k,
      0.34,
      0.9,
      0.05,
    );
  // rubber smokes on a hard road
  if (!air && !s.k && !bike && v > 7 && (slide > 0.45 || hard) && Math.random() < dt * 22)
    puff(P.p.x - fx * 1.1 + rand(-0.5, 0.5), P.p.y + 0.15, P.p.z - fz * 1.1 + rand(-0.5, 0.5), 0, 0.5, 0, 0.75, '#d9dcdd', 0.26, 0.9, 0.2);
  if (!air && P.p.y < -0.9 && v > 4) {
    puff(P.p.x, -0.9, P.p.z, rand(-2, 2), 2.4, rand(-2, 2), 0.9, '#dff0f4', 0.4, 0.6);
    dropFx(P.p.x - fx, P.p.z - fz, 0.8, dt * 60, 3);
  }
  if (!air && (s.mark || slide > 0.5 || hard) && v > 3 && !bike)
    skid(P.p.x, P.p.z, P.dir, s.mark || '#1c1c1c', 0.16 + 0.3 * Math.max(slide, hard));
  else trackN = null;
}
