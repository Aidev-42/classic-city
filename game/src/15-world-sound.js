/* ================= Sounds with a place in the world =================
   playSound('chop', { x, y, z }) is heard from there: quieter far away, left or right of you.
   playSound('ui_click') has no place. Every sound is made by the game itself, there is no sound file:
   each recipe is played once into memory while the page loads, in a few versions, so that no two blows are the same. */
const SOUNDS = {
  chop: () => sfx.blow('wood'),
  mine: () => sfx.blow('stone'),
  crystal: () => sfx.blow('crystal'),
  clank: () => sfx.blow('chips'),
  fall: () => {
    // a trunk cracks, and then it lies on the ground
    for (let i = 0; i < 4; i++) rustle(1700 - i * 200, 0.09, 0.03, 1.5);
    sfx.fall();
    tone(95, 0.3, 'sine', 0.2, 0.42, 40);
  },
  crumble: () => {
    rustle(1300, 0.16, 0.35, 0.6);
    rustle(500, 0.14, 0.5, 0.6);
    for (let i = 0; i < 6; i++) tone(rand(260, 520), 0.05, 'triangle', 0.05, 0.05 + i * 0.06, 140);
  },
  splash: () => {
    rustle(900, 0.16, 0.45, 0.5);
    rustle(2600, 0.07, 0.25, 0.7);
    tone(260, 0.14, 'sine', 0.06, 0.02, 620);
  },
  shark: () => {
    rustle(520, 0.16, 0.6, 0.5);
    tone(120, 0.5, 'sine', 0.1, 0.05, 52);
    tone(210, 0.18, 'sine', 0.05, 0.14, 480);
  },
  // a deep laugh through the nose
  bull: () => {
    for (let i = 0; i < 5; i++) {
      tone(118 - i * 6, 0.17, 'sawtooth', 0.05, i * 0.23, 84 - i * 4);
      tone(236 - i * 12, 0.15, 'triangle', 0.045, i * 0.23, 160);
    }
    rustle(420, 0.14, 0.5, 0.6);
  },
  boost: () => {
    rustle(900, 0.14, 0.5, 0.5);
    tone(140, 0.45, 'sawtooth', 0.055, 0, 620);
    tone(520, 0.3, 'triangle', 0.04, 0, 1500);
  },
  step: () => rustle(rand(700, 1300), 0.05, 0.08, 0.7),
  place: () => sfx.place(),
  done: () => sfx.build(),
  boot: () => sfx.boot(),
  off: () => {
    tone(260, 0.5, 'sawtooth', 0.06, 0, 90);
    tone(130, 0.6, 'triangle', 0.1, 0.06, 48);
  },
  page: () => {
    for (let i = 0; i < 3; i++) rustle(3200 + i * 500, 0.05, 0.07, 0.8);
    tone(1040, 0.4, 'sine', 0.04, 0.05);
    tone(1560, 0.5, 'sine', 0.03, 0.16);
  },
  coin1: () => sfx.coin(3),
  // something goes into your bag
  collect: () => {
    tone(620, 0.07, 'triangle', 0.07, 0, 930);
    tone(1240, 0.1, 'sine', 0.035, 0.045, 1400);
  },
  // one step of a node that starts again
  charge: () => {
    tone(300, 0.09, 'triangle', 0.08, 0, 390);
    rustle(3000, 0.03, 0.05, 2);
  },
  // a node without power
  crackle: () => {
    for (let i = 0; i < 4; i++) rustle(rand(2600, 4200), 0.07, 0.025, 3);
    tone(rand(900, 1400), 0.05, 'sawtooth', 0.02, 0, 300);
  },
  // somebody says something
  talk: () => {
    tone(620, 0.07, 'sine', 0.07, 0, 760);
    tone(880, 0.1, 'sine', 0.06, 0.08);
  },
  craft: () => {
    tone(780, 0.05, 'square', 0.03, 0, 520);
    tone(780, 0.05, 'square', 0.03, 0.13, 520);
    for (const [i, f] of [523, 784, 1047].entries()) tone(f, 0.3, 'triangle', 0.1, 0.26 + i * 0.07);
  },
  creak: () => {
    tone(rand(300, 380), 0.28, 'sawtooth', 0.012, 0, rand(230, 290));
    tone(rand(520, 620), 0.2, 'triangle', 0.014, 0.05, 430);
  },
  // without a place
  ui_click: () => tone(1150, 0.025, 'triangle', 0.025),
  menu_open: () => {
    tone(420, 0.07, 'triangle', 0.04, 0, 560);
    tone(700, 0.08, 'sine', 0.03, 0.04);
  },
  menu_close: () => tone(560, 0.08, 'triangle', 0.035, 0, 380),
  error: () => {
    tone(196, 0.11, 'triangle', 0.11);
    tone(147, 0.18, 'triangle', 0.11, 0.1);
  },
  goal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, i * 0.08)),
  tower: () => {
    [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, i * 0.09));
    tone(98, 0.9, 'sine', 0.16, 0, 131);
  },
  /* ---------- nature. Each of them is played from a tree, from the grass or from the shore ---------- */
  bird1: () => {
    const f = rand(2500, 3700),
      up = Math.random() < 0.5 ? 1.22 : 0.8;
    for (let i = 0, n = 2 + ((Math.random() * 4) | 0); i < n; i++)
      tone(f * rand(0.96, 1.05), rand(0.06, 0.12), 'sine', 0.11, i * 0.14, f * up);
  },
  bird2: () => {
    // two notes, again and again
    for (let i = 0; i < 3; i++) {
      tone(3950, 0.09, 'sine', 0.09, i * 0.26, 3800);
      tone(3050, 0.11, 'sine', 0.1, 0.11 + i * 0.26, 2950);
    }
  },
  bird3: () => {
    // a long trill that falls
    for (let i = 0; i < 12; i++) tone(4300 - i * 110, 0.045, 'sine', 0.075, i * 0.055, 3900 - i * 110);
  },
  dove: () => {
    tone(430, 0.24, 'sine', 0.12, 0, 470);
    tone(520, 0.36, 'sine', 0.15, 0.27, 440);
    tone(425, 0.28, 'sine', 0.11, 0.7, 405);
  },
  cricket: () => {
    const f = rand(4100, 4700);
    for (let i = 0; i < 4; i++) tone(f, 0.032, 'sine', 0.07, i * 0.045, f * 0.99);
  },
  owl: () => {
    tone(370, 0.3, 'sine', 0.15, 0, 350);
    tone(375, 0.14, 'sine', 0.1, 0.5, 365);
    tone(380, 0.5, 'sine', 0.16, 0.7, 330);
  },
  frog: () => {
    for (let i = 0; i < 7; i++) tone(210 + i * 5, 0.03, 'square', 0.045, i * 0.034, 160);
  },
  drip: () => tone(rand(900, 1700), 0.05, 'sine', 0.06, 0, rand(1800, 2600)),
  /* thunder: many short pieces of noise behind each other, first loud, then further and further away */
  thunder: () => {
    for (let i = 0; i < 26; i++)
      boom(i * 0.115 * rand(0.8, 1.2), rand(0.25, 0.6), 250 * Math.exp(-i * 0.05) + 60, 1.9 * Math.exp(-i * 0.09) * rand(0.45, 1.1));
  },
  crack: () => {
    boom(0, 0.09, 2600, 0.6);
    boom(0.05, 0.16, 1100, 0.75);
    for (let i = 0; i < 22; i++)
      boom(0.1 + i * 0.1 * rand(0.8, 1.2), rand(0.25, 0.55), 330 * Math.exp(-i * 0.07) + 60, 1.8 * Math.exp(-i * 0.1) * rand(0.5, 1.1));
  },
};
/* one piece of thunder: noise through a low filter, at a moment of its own */
function boom(at, d, f, v) {
  const n = Math.ceil(ac.sampleRate * d),
    b = ac.createBuffer(1, n, ac.sampleRate),
    a = b.getChannelData(0),
    s = ac.createBufferSource(),
    q = ac.createBiquadFilter(),
    g = ac.createGain(),
    t0 = now() + at;
  for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
  s.buffer = b;
  q.type = 'lowpass';
  q.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(v, t0 + d * 0.18);
  g.gain.linearRampToValueAtTime(0.0001, t0 + d);
  s.connect(q)
    .connect(g)
    .connect(bus || gain);
  s.start(t0);
}
/* these belong to nature: they follow the Nature volume and not the one for effects */
const NATURE = new Set(['bird1', 'bird2', 'bird3', 'dove', 'cricket', 'owl', 'frog', 'drip', 'thunder', 'crack']);
const FLAT = new Set(['ui_click', 'menu_open', 'menu_close', 'error', 'goal', 'tower']), // always the same, one version
  LONG1 = {
    done: 0.9,
    off: 0.8,
    boot: 1.4,
    craft: 0.9,
    tower: 1.1,
    fall: 0.9,
    goal: 0.7,
    crumble: 0.7,
    shark: 0.8,
    bull: 1.4,
    thunder: 3.8,
    crack: 3.2,
    owl: 1.3,
    dove: 1.1,
    bird2: 0.9,
    bird3: 0.8,
  },
  BANK = {};
/* plays the recipe into a buffer. The recipes write to ac and gain, so for a moment those are the recorder */
async function bake() {
  const Rec = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Rec) return;
  for (const n in SOUNDS)
    for (let i = 0; i < (FLAT.has(n) ? 1 : 3); i++) {
      const r = new Rec(1, Math.ceil(44100 * (LONG1[n] || 0.6)), 44100),
        was = [ac, gain, bus, sound];
      [ac, gain, bus, sound] = [r, r.destination, null, true];
      try {
        SOUNDS[n]();
      } finally {
        [ac, gain, bus, sound] = was;
      }
      (BANK[n] ??= []).push(await r.startRendering());
    }
}
setTimeout(() => bake().catch(() => {}), 1200);

/* ---------- voices: a fixed number of places from which something can be heard at the same time ---------- */
const VOX = touch ? 10 : 22,
  FAR = 80,
  voices = [],
  lastAt = {},
  // seconds until the same sound may come again. Everything else: 0.045
  GAP = {
    error: 0.4,
    collect: 0.16,
    splash: 0.09,
    boost: 0.12,
    goal: 0.35,
    tower: 0.6,
    craft: 0.2,
    talk: 0.12,
    crackle: 0.1,
    cricket: 0.02,
  };
const seat3 = (p, x, y, z) => {
  if (p.positionX) {
    p.positionX.value = x;
    p.positionY.value = y;
    p.positionZ.value = z;
  } else p.setPosition(x, y, z);
};
function panner(to) {
  const p = ac.createPanner();
  p.panningModel = 'equalpower';
  p.distanceModel = 'inverse';
  p.refDistance = 9;
  p.maxDistance = FAR;
  p.rolloffFactor = 1.4;
  p.connect(to);
  return p;
}
/* name, a place (or nothing), how loud, how fast. Returns true when it is heard */
function playSound(name, at = null, vol = 1, rate = 1) {
  if (!sound || !ac || !gain || ac.state !== 'running' || document.hidden) return false;
  const n = now(),
    far = at ? Math.hypot(at.x - EAR.x, at.z - EAR.z) : 0;
  if (far > FAR || n - (lastAt[name] ?? -1) < (GAP[name] || 0.045)) return false; // the same sound twice in one moment is only louder
  const b = BANK[name];
  if (!b?.length) {
    if (far < 20) SOUNDS[name]?.();
    lastAt[name] = n;
    return true;
  }
  const nat = NATURE.has(name);
  let v = null,
    same = 0,
    all = 0;
  for (const q of voices) {
    if (q.nat === nat) all++;
    if (q.end < n) {
      if (!v && q.flat === !at && q.nat === nat) v = q;
    } else if (q.name === name) same++;
  }
  if (same > 3) return false;
  if (!v) {
    if (all >= (nat ? (touch ? 5 : 9) : VOX) + (at ? 0 : 4)) return false; // nature never takes the place of an effect
    v = { g: ac.createGain(), p: null, end: 0, name: '', flat: !at, nat };
    if (at) v.g.connect((v.p = panner(nat ? ambG : gain)));
    else v.g.connect(nat ? ambG : gain);
    voices.push(v);
  }
  if (at) seat3(v.p, at.x, (at.y || 0) + 1, at.z);
  const s = ac.createBufferSource();
  s.buffer = b[(Math.random() * b.length) | 0];
  s.playbackRate.value = rate * (FLAT.has(name) ? 1 : rand(0.95, 1.06));
  v.g.gain.value = vol;
  s.connect(v.g);
  s.start();
  v.end = n + s.buffer.duration / s.playbackRate.value;
  v.name = name;
  lastAt[name] = n;
  return true;
}
/* ---------- the ears: where you stand, turned the way the camera looks ---------- */
const EAR = V();
function listen() {
  if (!ac || !master) return;
  const l = ac.listener;
  EAR.copy(play ? P.p : look);
  EAR.y += 1.6;
  cam.getWorldDirection(A).setY(0).normalize();
  // a little behind you, so that nothing is ever in one ear only
  const x = EAR.x - A.x * 5,
    z = EAR.z - A.z * 5;
  if (l.positionX) {
    l.positionX.value = x;
    l.positionY.value = EAR.y;
    l.positionZ.value = z;
    l.forwardX.value = A.x;
    l.forwardY.value = 0;
    l.forwardZ.value = A.z;
    l.upX.value = l.upZ.value = 0;
    l.upY.value = 1;
  } else {
    l.setPosition(x, EAR.y, z);
    l.setOrientation(A.x, 0, A.z, 0, 1, 0);
  }
}
/* a sound that goes on at one place */
const PANS = {};
function humAt(k, make, x, y, z, v, f) {
  if (!ac || !master || (v < 0.001 && !HUM[k])) return;
  const p = (PANS[k] ??= panner(gain));
  if (v > 0.001) seat3(p, x, y, z);
  hum(k, () => make(p), v, f);
}
const cars3 = [null, null, null]; // the engines of the three closest players who drive
let creakT = 3,
  wasOpen = false;
const SHEETS = ['pan', 'led', 'mapP', 'soc', 'lk', 'ins'];
function worldSound(dt) {
  if (!ac || !master) return;
  listen();
  const out = play && !IN;
  // the sails: a soft breath each time one comes down, and old wood that creaks
  const m = out && MILL.on && Math.hypot(MILL.x - EAR.x, MILL.z - EAR.z) < 60;
  humAt(
    'mill',
    p => noiseHum('bandpass', 360, 0.7, () => p)(),
    MILL.x,
    MILL.y - 2,
    MILL.z,
    m ? 0.12 * (0.3 + 0.7 * Math.max(0, Math.cos(MILL.a * 4)) ** 2) * Math.min(1.3, WX.wind) : 0,
    330 + 90 * Math.cos(MILL.a * 4),
  );
  if (m && (creakT -= dt) <= 0) {
    creakT = rand(2.5, 6);
    playSound('creak', MILL);
  }
  // the fin that cuts the water
  const s = out && shark?.visible && SHK.y > -1.85 && Math.hypot(SHK.x - EAR.x, SHK.z - EAR.z) < 45;
  humAt('fin', p => noiseHum('bandpass', 820, 0.6, () => p)(), SHK.x, -1, SHK.z, s ? 0.07 : 0, 760 + 120 * Math.sin(t * 5));
  // other players who drive
  for (let i = 0; i < 3; i++) {
    let a = cars3[i];
    if (a && (!out || !a.g.parent || !(a.r === 'kart' || a.r === 'truck') || Math.hypot(a.p.x - EAR.x, a.p.z - EAR.z) > 60))
      a = cars3[i] = null;
    if (!a && out)
      for (const q of AV.values())
        if ((q.r === 'kart' || q.r === 'truck') && !cars3.includes(q) && Math.hypot(q.p.x - EAR.x, q.p.z - EAR.z) < 50) {
          a = cars3[i] = q;
          break;
        }
    const v = a?.sp || 0,
      k = a?.r === 'truck';
    humAt('car' + i, motor, a?.p.x, a?.p.y, a?.p.z, a ? 0.03 + Math.min(0.03, v * 0.0014) : 0, (k ? 34 : 52) + v * (k ? 2.6 : 5.4));
  }
  // one place for all menus: a sound when the first one opens and when the last one closes
  const open = play && SHEETS.some(i => !$(i).hidden);
  if (open !== wasOpen) playSound((wasOpen = open) ? 'menu_open' : 'menu_close');
}
/* browsers keep a page silent until you touch it, and phones stop the sound when a call comes in */
function wakeSound() {
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    mixer();
    if (ac.state !== 'running') ac.resume();
  } catch {}
}
for (const e of ['pointerdown', 'keydown', 'touchend'])
  addEventListener(e, () => ac?.state !== 'running' && wakeSound(), { passive: true, capture: true });
