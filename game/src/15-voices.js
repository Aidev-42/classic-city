/* ================= Settings of this device, the sound mixer, and the sounds of the world ================= */
const SETK = 'classic-city-settings',
  SET = { v: 0.8, m: 0.5, a: 0.6, f: 1, x: 0, q: 'auto' }; // all, music, nature, effects, muted, picture
try {
  const s = JSON.parse(localStorage.getItem(SETK)) || {};
  for (const k of ['v', 'm', 'a', 'f']) if (s[k] >= 0 && s[k] <= 1) SET[k] = s[k];
  SET.x = s.x ? 1 : 0;
  // see 45-ease.js
  if ([0, 1, 2].includes(s.t)) SET.t = s.t;
  for (const k of ['hc', 'cb', 'lm', 'fx']) if (s[k] === 0 || s[k] === 1) SET[k] = s[k];
  if (['auto', 'low', 'medium', 'high', 'ultra'].includes(s.q)) SET.q = s.q;
} catch {}
let master = null,
  musG = null,
  ambG = null,
  bus = null; // where the next tone goes, when it is not an effect
function mixer() {
  if (!master) {
    master = ac.createGain();
    gain = ac.createGain();
    musG = ac.createGain();
    ambG = ac.createGain();
    for (const g of [gain, musG, ambG]) g.connect(master);
    master.connect(ac.destination);
  }
  sound = SET.v > 0 && !SET.x;
  master.gain.value = SET.x ? 0 : SET.v;
  gain.gain.value = SET.f;
  musG.gain.value = SET.m * 1.4;
  ambG.gain.value = SET.a * 1.6;
}
const saveSet = () => {
  try {
    localStorage.setItem(SETK, JSON.stringify(SET));
  } catch {}
  if (ac) mixer();
};
/* ---------- effects ---------- */
Object.assign(sfx, {
  // one blow with the tool: wood is dull, stone is bright, crystal rings, scrap clanks
  blow: k => {
    const d = rand(0.94, 1.07);
    if (k === 'wood') {
      rustle(850 * d, 0.13, 0.07, 1.1);
      tone(165 * d, 0.09, 'triangle', 0.13, 0, 82);
    } else if (k === 'stone') {
      rustle(2500 * d, 0.1, 0.05, 2.4);
      tone(610 * d, 0.05, 'square', 0.022, 0, 340);
      tone(120 * d, 0.07, 'triangle', 0.08, 0, 70);
    } else if (k === 'crystal') {
      tone(1760 * d, 0.32, 'sine', 0.05);
      tone(2637 * d, 0.24, 'sine', 0.025, 0.01);
      rustle(3800, 0.04, 0.05, 2);
    } else {
      tone(310 * d, 0.16, 'square', 0.03, 0, 250);
      tone(742 * d, 0.12, 'square', 0.014);
      rustle(1800, 0.06, 0.08, 1.4);
    }
  },
  fall: () => {
    rustle(420, 0.16, 0.5, 0.5);
    tone(70, 0.4, 'sine', 0.16, 0.05, 38);
  },
  // the first plank goes down, then two hammer blows
  place: () => {
    tone(120, 0.16, 'triangle', 0.16, 0, 60);
    rustle(500, 0.12, 0.14, 0.7);
    for (const s of [0.16, 0.3]) {
      tone(780, 0.04, 'square', 0.03, s, 520);
      tone(210, 0.06, 'triangle', 0.09, s, 130);
    }
  },
  // a machine that starts: a low hum climbs, then two clear notes
  boot: () => {
    tone(70, 0.7, 'sawtooth', 0.05, 0, 280);
    tone(140, 0.7, 'triangle', 0.07, 0, 560);
    rustle(900, 0.05, 0.5, 0.6);
    tone(784, 0.18, 'triangle', 0.1, 0.62);
    tone(1175, 0.4, 'triangle', 0.1, 0.76);
  },
  gate: n => {
    tone(700 + n * 28, 0.1, 'triangle', 0.09);
    tone((700 + n * 28) * 1.5, 0.14, 'triangle', 0.06, 0.05);
  },
});
addEventListener('click', e => e.target.closest?.('button') && playSound('ui_click'));
/* ---------- a sound that goes on: noise or a motor, with its own loudness ---------- */
const HUM = {};
function hum(k, make, v, f) {
  if (!ac || !master) return;
  let h = HUM[k];
  if (!h) {
    if (v < 0.001) return;
    h = HUM[k] = make();
    h.g.gain.value = 0;
  }
  h.g.gain.setTargetAtTime(sound && !document.hidden ? v : 0, now(), 0.12);
  if (f) h.f.setTargetAtTime(f, now(), 0.08);
}
const noiseHum = (type, freq, q, to) => () => {
    rustle(1, 0.0021, 0.01); // makes the noise, if there is none yet
    const s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = noiseB;
    s.loop = true;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    s.connect(f).connect(g).connect(to());
    s.start();
    return { g, f: f.frequency };
  },
  motor = to => {
    const o = ac.createOscillator(),
      o2 = ac.createOscillator(),
      f = ac.createBiquadFilter(),
      g = ac.createGain(),
      x = ac.createGain();
    o.type = 'sawtooth';
    o2.type = 'square';
    x.gain.value = 0.5;
    o2.detune.value = -1207;
    f.type = 'lowpass';
    f.frequency.value = 620;
    o.connect(f);
    o2.connect(x).connect(f);
    f.connect(g).connect(to || gain);
    o.start();
    o2.start();
    // both turn together
    return {
      g,
      f: {
        setTargetAtTime: (v, a, b) => {
          o.frequency.setTargetAtTime(v, a, b);
          o2.frequency.setTargetAtTime(v, a, b);
          f.frequency.setTargetAtTime(260 + v * 5, a, b);
        },
      },
    };
  };
/* mute without losing the volume you chose */
function mute() {
  SET.x = SET.x ? 0 : 1;
  if (!SET.x && !SET.v) SET.v = 0.8;
  saveSet();
  muteSign();
}
/* ---------- nature: birds by day, crickets at night, wind and water all the time ---------- */
let birdT = 2,
  crickT = 0,
  frogT = 4,
  owlT = 15,
  treeT = 0;
const TREES = []; // the trees you could hear, the closest first
function nature(dt) {
  if (!ac || !master) return;
  const out = play && !IN,
    v = Math.hypot(P.v.x, P.v.z),
    R = out && !paused ? G.ride : '',
    b = F?.b.n;
  // the motor of what you drive
  hum(
    'motor',
    motor,
    R === 'kart' || R === 'truck' ? 0.022 + Math.min(0.03, v * 0.0014) + (boost > 0 ? 0.012 : 0) : 0,
    (R === 'truck' ? 34 : 52) + v * (R === 'truck' ? 2.6 : 5.4),
  );
  hum(
    'air',
    noiseHum('bandpass', 700, 0.6, () => gain),
    R === 'ship' ? 0.03 : R === 'hover' ? 0.03 + v * 0.001 : 0,
    R === 'ship' ? 260 : 500 + v * 30,
  );
  hum(
    'skid',
    noiseHum('bandpass', 1500, 1.2, () => gain),
    R && R !== 'ship' && P.air < 0.05 ? Math.min(0.07, Math.max(0, Math.abs(P.slip) - 3) * 0.012) : 0,
  );
  /* ---------- the air: wind, rain, water. Indoors you hear it through the walls ---------- */
  const w = play ? WIND.v * (1 + 0.5 * ss(3, 14, P.p.y)) : 2,
    gust = 0.75 + 0.2 * Math.sin(t * 0.31) + 0.22 * Math.sin(t * 0.77) + 0.1 * Math.sin(t * 1.9),
    deaf = out ? 1 : 0.22,
    rain = b === 'Snowfield' ? 0 : WX.rain;
  hum(
    'wind',
    noiseHum('lowpass', 420, 0.3, () => ambG),
    ((b === 'Snowfield' || b === 'Desert' ? 0.03 : 0.012) + 0.0052 * Math.min(14, w) + 0.0007 * Math.min(14, w) ** 2) * gust * deaf,
    (240 + 42 * Math.min(12, w)) * (out ? 1 : 0.5) + 90 * Math.sin(t * 0.23),
  );
  // around corners and through ropes a strong wind whistles
  hum(
    'whistle',
    noiseHum('bandpass', 900, 14, () => ambG),
    out ? 0.075 * ss(4.5, 12, w) * Math.max(0, gust - 0.55) : 0,
    620 + 55 * Math.min(12, w) + 170 * Math.sin(t * 0.63) + 60 * Math.sin(t * 2.1),
  );
  // rain has three voices: the hiss far away, the drumming close by, and single drops
  hum(
    'rain1',
    noiseHum('bandpass', 2400, 0.35, () => ambG),
    out ? 0.05 * rain ** 0.8 : 0,
    2900 - 900 * rain,
  );
  hum(
    'rain2',
    noiseHum('lowpass', 700, 0.4, () => ambG),
    (out ? 0.075 : 0.055) * rain * rain * (0.9 + 0.1 * Math.sin(t * 0.9)),
    out ? 560 + 260 * rain : 420,
  );
  if (rain > 0.04 && sound && !document.hidden && Math.random() < dt * (4 + 9 * rain) && SET.a > 0)
    playSound('drip', A.set(EAR.x + rand(-7, 7), EAR.y - 1, EAR.z + rand(-7, 7)), rand(0.12, 0.4) * (out ? 1 : 0.35), rand(0.7, 1.5));
  if (!out) {
    for (const k of ['water', 'leaves'])
      hum(
        k,
        noiseHum('bandpass', 620, 0.5, () => ambG),
        0,
      );
    return;
  }
  const wd = Math.min(Math.abs(P.p.x - riverX(P.p.z)) - 7, Math.hypot(P.p.x - F.LAKE[0], P.p.z - F.LAKE[1]) - 22);
  hum(
    'water',
    noiseHum('bandpass', 620, 0.5, () => ambG),
    0.05 * ss(26, 1, wd),
    560 + 90 * Math.sin(t * 0.9),
  );
  // the closest trees: leaves rustle where they stand, and most of the birds sit there
  if ((treeT -= dt) <= 0) {
    treeT = 0.7;
    TREES.length = 0;
    for (const n of nodes) {
      if (n.kind !== 'tree' || n.dead) continue;
      const d = Math.hypot(n.x - EAR.x, n.z - EAR.z);
      if (d < 46) TREES.push([d, n]);
    }
    TREES.sort((p, q) => p[0] - q[0]);
  }
  const tr = TREES[0],
    leafy = b !== 'Ashland' && b !== 'Desert';
  hum(
    'leaves',
    noiseHum('bandpass', 3100, 0.5, () => ambG),
    tr && leafy ? 0.004 * Math.min(11, w) * gust * ss(26, 3, tr[0]) * Math.min(1, 0.4 + TREES.filter(q => q[0] < 22).length * 0.12) : 0,
    2500 + 120 * Math.min(12, w) + 350 * Math.sin(t * 0.9),
  );
  if (!sound || document.hidden || SET.a <= 0) return;
  const spot = (r0, r1, y) => {
      const n = TREES.length && y > 2 ? TREES[(Math.random() * Math.min(12, TREES.length)) | 0][1] : null,
        a = Math.random() * 6.28,
        d = rand(r0, r1);
      return n ? A.set(n.x, n.y + 3.5, n.z) : A.set(EAR.x + Math.sin(a) * d, EAR.y - 1.6 + y, EAR.z + Math.cos(a) * d);
    },
    still = WX.rain < 0.12 && WX.storm < 0.1 && w < 7;
  // birds: many in the morning, a few at noon, one or two in the drizzle
  if (mix < 0.45 && leafy && b !== 'Snowfield' && WX.rain < 0.5 && WX.storm < 0.1 && (birdT -= dt) <= 0) {
    const p = dayAt(),
      dawn = 1 - ss(0.06, 0.2, p);
    birdT = rand(1.2, 5.2) * (1 - 0.55 * dawn) * (still ? 1 : 2.6) * (w > 7 ? 2 : 1);
    const q = Math.random();
    playSound(q < 0.5 ? 'bird1' : q < 0.72 ? 'bird2' : q < 0.9 ? 'bird3' : 'dove', spot(9, 30, 4), rand(0.5, 1), rand(0.86, 1.14));
  }
  // at night: crickets all around, frogs at the water and after the rain, and now and then an owl
  if (mix > 0.6 && b !== 'Snowfield' && still) {
    if ((crickT -= dt) <= 0) {
      crickT = rand(0.16, 0.5);
      playSound('cricket', spot(6, 26, 0.2), rand(0.35, 0.8), rand(0.93, 1.07));
    }
    if ((frogT -= dt) <= 0) {
      frogT = rand(2.5, 8) * (U.uWt.value > 0.3 ? 0.4 : 1);
      if (wd < 30 || U.uWt.value > 0.3) {
        const z = P.p.z + rand(-18, 18);
        playSound(
          'frog',
          wd < 30 ? A.set(riverX(z) + (P.p.x > riverX(z) ? 6 : -6), -0.6, z) : spot(8, 24, 0.1),
          rand(0.4, 0.9),
          rand(0.8, 1.2),
        );
      }
    }
    if (leafy && (owlT -= dt) <= 0) {
      owlT = rand(22, 60);
      playSound('owl', spot(16, 40, 5), 0.8, rand(0.92, 1.06));
    }
  }
}
