/* ================= Rules ================= */
const keys = {},
  mv = { x: 0, y: 0 };
let wipe = 1,
  shake = 0,
  stop = 0,
  wait = 0,
  ch = 0,
  hitT = 0,
  saveT = 0,
  boost = 0,
  zoomU = 1,
  launchT = 0,
  night = 0,
  sT = 0,
  far = 0,
  safe = V(0, 0, 9),
  stand = '';
const trail = [],
  hot1 = new Set();
const say = (a, b = '', s = 3.4) => {
  const m = $('msg');
  m.replaceChildren();
  if (a) {
    const x = document.createElement('b');
    x.textContent = a;
    m.append(x);
  }
  m.append(b);
  m.className = '';
  void m.offsetWidth; // a new message moves again, even when the old one is still there
  m.className = 'on';
  wait = s;
};
/* a short glow on something that has just worked */
const yes = e => {
  e.classList.remove('yes');
  void e.offsetWidth;
  e.classList.add('yes');
};
/* the same line when something did not work: a red edge, a short shake, a low sound */
const nope = (a, b = '', s = 3) => {
  say(a, b, s);
  $('msg').classList.add('bad');
  playSound('error');
};
const pack = () => ({
    ...G,
    poh: { ...G.poh, h: w2h(ph) },
    x: P.p.x,
    z: P.p.z,
    b: G.b.map(b => ({
      id: b.id,
      i: b.i,
      j: b.j,
      lv: b.lv,
      t: +b.t.toFixed(1),
      st: +b.st.toFixed(1),
      ...(b.co ? { co: b.co } : {}),
      ...(b.pr ? { pr: b.pr } : {}),
      ...(b.bo > 0 ? { bo: +b.bo.toFixed(1) } : {}),
    })),
    at: HERE.k,
  }),
  save = () => {
    if (wiped) return;
    G.t = Date.now();
    try {
      localStorage.setItem(KEY, JSON.stringify(pack()));
    } catch {}
  };
const note = entry,
  chainOk = () => {
    const [L, h] = lastOf(6);
    return !L.length || !h || replay(L, h).ok;
  };
const onBridge = (x, z) => brOpen() && Math.abs(z) < 2.1 && x > 36.5 && x < 55.5,
  ground = (x, z) => Math.max(onBridge(x, z) ? Math.max(0.35, height(x, z)) : height(x, z), rampH(x, z));
const hover = () => !!RIDE[G.ride]?.water,
  fly = () => G.ride === 'ship';
function canGo(x, z, px, pz) {
  const e = Math.pow(x ** 6 + z ** 6, 1 / 6);
  if (e > 163) return false;
  if (fly()) return true;
  if (onBridge(x, z)) return true;
  const h = height(x, z);
  if (h < -0.75) return hover();
  const d = Math.hypot(x - px, z - pz) || 0.01,
    s = (h - Math.max(-0.75, height(px, pz))) / d;
  // what is too steep to climb is too steep to walk down, so nobody ends up at the foot of a cliff
  return Math.abs(s) < 1.5 && h < 11;
}
const inside = (x, z) => height(x, z) > -0.75 || onBridge(x, z);
const SOFT = new Set(['road', 'park', 'trees', 'garden', 'lamp', 'flag', 'farm', 'solar', 'play', 'gate', 'lot']);
function boxHit(x, z, r) {
  const i = Math.round(x / TS),
    j = Math.round(z / TS);
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++) {
      const q = at(i + a, j + b);
      if (!q || SOFT.has(q.id)) continue;
      if (Math.abs(x - q.x) < 2.35 + r && Math.abs(z - q.z) < 2.35 + r) return [q.x, q.z, 2.35];
    }
  for (const o of old) if (Math.abs(x - o.x) < 2.5 + r && Math.abs(z - o.z) < 2.5 + r) return [o.x, o.z, 2.5];
  for (const p of POI) if (p.k !== 'whale' && Math.abs(x - p.x) < 2.8 + r && Math.abs(z - p.z) < 2.8 + r) return [p.x, p.z, 2.8];
  if (HERE.k === 0 && Math.abs(x - TW.x) < 2.9 + r && Math.abs(z - TW.z) < 2.9 + r) return [TW.x, TW.z, 2.9];
  if (HERE.k === 0 && Math.abs(x - BULLP.x) < 1 + r && Math.abs(z - BULLP.z) < 1 + r) return [BULLP.x, BULLP.z, 1];
  if (HERE.k === 0 && SE.m && Math.abs(x - SEB.x) < 3.2 + r && Math.abs(z - SEB.z) < 0.3 + r) return [SEB.x, SEB.z, 0.3];
  if (HERE.k === 0 && LC.g && Math.hypot(x - LCP.x, z - LCP.z) < 4.6 + r) return [LCP.x, LCP.z, 2.6];
  if (HERE.k === 0 && window.__server && Math.abs(x - BOARD.x) < 2.6 + r && Math.abs(z - BOARD.z) < 0.3 + r) return [BOARD.x, BOARD.z, 0.3];
  const c = HERE.k ? 2.3 : 5;
  if (Math.abs(x) < c + r && Math.abs(z) < c + r) return [0, 0, c];
  return null;
}
const gain1 = (k, n, why) => {
  if (!G.b.length && k !== 'solc') n *= 2; // the very first house should not take long
  G.res[k] += n;
  logged(k, n, why);
  xp(k === 'solc' ? 0.12 * n : n);
  if (k === 'wood' || k === 'stone') tick(k, n);
  if (k === 'solc') {
    G.total += n;
    sfx.coin(ch++);
  }
  if (n > 0) {
    gotFx(k);
    if (k !== 'solc') playSound('collect', null, why === FROM[k] ? 0.45 : 1, { wood: 0.8, stone: 0.7, crystal: 1.5, chips: 1.2 }[k]);
  }
  bump(k);
  popUp(k, n);
};
function dash() {
  if (!play || paused || P.stun > 0 || IN) return;
  if (fly()) return; // there the same button is the burner
  if (!G.ride) return jump();
  if (P.cd > 0) return;
  boost = 0.55;
  P.cd = 1.3;
  playSound('boost', P.p);
}
function ride() {
  if (!play || paused || RC.on) return;
  if (IN) return say('Not in here.', 'Go outside first.', 2);
  SIT = null;
  const o = ['', ...Object.keys(RIDE).filter(k => G.tools[k])];
  if (o.length < 2) return nope('No vehicle yet.', 'Craft a kart in the workshop.');
  if (P.hold) letGo();
  P.roll = -1;
  P.act = '';
  if (fly() && BAL.up > 6) return nope('Too high to land.', 'Let the air cool down first.', 2);
  if (!inside(P.p.x, P.p.z) || (fly() && height(P.p.x, P.p.z) > 8)) return nope('Not here.', 'Move to flat land first.', 2);
  G.ride = o[(o.indexOf(G.ride) + 1) % o.length];
  letBurn();
  CAR.st = CAR.yr = 0;
  craftFx(P.p);
  tone(G.ride ? 330 : 220, 0.2, 'sawtooth', 0.05, 0, G.ride ? 660 : 110);
  say(G.ride ? CRAFT[G.ride].n : 'On foot', '', 1.2);
}
function craft(id) {
  const c = CRAFT[id];
  if (G.tools[id] || lack(c.c)) return;
  pay(c.c, `for the ${c.n}`);
  G.tools[id] = 1;
  xp(25);
  craftFx(P.p);
  playSound('craft', P.p);
  entry('craft ' + id);
  say(`${c.n} ready`, RIDE[id] ? `${c.d} Press R to ride.` : c.d, 4.5);
  if (RIDE[id]) G.ride = id;
  shutAll();
}
