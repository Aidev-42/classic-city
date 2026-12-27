/* ================= Settings of this device, the sound mixer, and the sounds of the world ================= */
const SETK = 'classic-city-settings',
  SET = { v: 0.8, m: 0.5, a: 0.6, f: 1, x: 0, q: 'auto' }; // all, music, nature, effects, muted, picture
try {
  const s = JSON.parse(localStorage.getItem(SETK)) || {};
  for (const k of ['v', 'm', 'a', 'f']) if (s[k] >= 0 && s[k] <= 1) SET[k] = s[k];
  SET.x = s.x ? 1 : 0;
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
  crickT = 0;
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
  if (!out) {
    hum(
      'wind',
      noiseHum('lowpass', 420, 0.3, () => ambG),
      0,
    );
    hum(
      'water',
      noiseHum('bandpass', 620, 0.5, () => ambG),
      0,
    );
    return;
  }
  const windy =
    (b === 'Snowfield' || b === 'Desert' ? 0.05 : 0.026) *
    (0.7 + 0.3 * Math.sin(t * 0.31) + 0.25 * Math.sin(t * 0.77)) *
    (1 + 0.8 * ss(3, 14, P.p.y));
  hum(
    'wind',
    noiseHum('lowpass', 420, 0.3, () => ambG),
    windy,
    330 + 130 * Math.sin(t * 0.23),
  );
  const wd = Math.min(Math.abs(P.p.x - riverX(P.p.z)) - 7, Math.hypot(P.p.x - F.LAKE[0], P.p.z - F.LAKE[1]) - 22);
  hum(
    'water',
    noiseHum('bandpass', 620, 0.5, () => ambG),
    0.05 * ss(26, 1, wd),
    560 + 90 * Math.sin(t * 0.9),
  );
  if (!sound || document.hidden || SET.a <= 0) return;
  bus = ambG;
  if (mix < 0.45 && b !== 'Snowfield' && b !== 'Ashland' && WX.rain < 0.3 && (birdT -= dt) <= 0) {
    birdT = rand(1.6, 5.5);
    const f0 = rand(2300, 3900),
      n = 2 + ((Math.random() * 4) | 0),
      up = Math.random() < 0.5 ? 1.22 : 0.8,
      l = rand(0.006, 0.02);
    for (let i = 0; i < n; i++) tone(f0 * rand(0.96, 1.05), rand(0.06, 0.12), 'sine', l, i * rand(0.11, 0.17), f0 * up);
  }
  if (mix > 0.6 && b !== 'Snowfield' && WX.rain < 0.3 && (crickT -= dt) <= 0) {
    crickT = rand(0.75, 1.3);
    for (let i = 0; i < 4; i++) tone(4350, 0.03, 'sine', 0.009, i * 0.045);
  }
  bus = null;
}
