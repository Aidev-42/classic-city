/* ================= Sound ================= */
let ac,
  sound = true, // off when the volume is at zero
  gain;
const now = () => ac?.currentTime || 0;
function tone(f, d = 0.12, ty = 'triangle', v = 0.12, at = 0, to) {
  if (!sound || !ac) return;
  const o = ac.createOscillator(),
    g = ac.createGain(),
    s = now() + at;
  o.type = ty;
  o.frequency.setValueAtTime(f, s);
  if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(0.0001, s);
  g.gain.exponentialRampToValueAtTime(v, s + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(g).connect(bus || gain);
  o.start(s);
  o.stop(s + d + 0.03);
}
const sfx = {
  coin: n => tone(660 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][n % 8] / 12), 0.12, 'triangle', 0.09),
  build: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.07)),
  flip: e => {
    tone(e ? 220 : 660, 0.5, 'sawtooth', 0.05, 0, e ? 880 : 165);
    tone(110, 0.4, 'sine', 0.2, 0, 50);
  },
  dash: () => tone(500, 0.14, 'sawtooth', 0.05, 0, 1400),
  hit: () => {
    tone(190, 0.2, 'square', 0.09, 0, 60);
    tone(900, 0.09, 'triangle', 0.08);
  },
  ouch: () => tone(300, 0.35, 'square', 0.08, 0, 80),
  zap: () => tone(1500, 0.09, 'sawtooth', 0.03, 0, 400),
  slam: () => tone(90, 0.6, 'sine', 0.4, 0, 28),
};
let beat = 0,
  bt = 0;
const SONG = [
  [
    [0, 4, 7, 11],
    [9, 12, 16, 19],
    [5, 9, 12, 16],
    [7, 11, 14, 17],
  ],
  [
    [0, 3, 7, 10],
    [8, 12, 15, 19],
    [3, 7, 10, 14],
    [10, 14, 17, 21],
  ],
];
function music() {
  if (!ac || !sound || !play || document.hidden) return;
  if (bt < now()) bt = now() + 0.05;
  bus = musG;
  while (bt < now() + 0.25) {
    const c = SONG[night > 0.5 ? 1 : 0][(beat >> 4) % 4],
      at = bt - now(),
      b = beat % 16,
      r = night > 0.5 ? 196 : 262;
    if (b % 4 === 0)
      tone(c[0] < 0 ? r : (r / 4) * 2 ** (c[0] / 12), 0.22, night > 0.5 ? 'sawtooth' : 'triangle', night > 0.5 ? 0.05 : 0.11, at);
    if (b % 2 === 0)
      tone(r * 2 ** (c[(b >> 1) % 4] / 12) * (b > 8 ? 2 : 1), 0.16, night > 0.5 ? 'square' : 'triangle', night > 0.5 ? 0.013 : 0.03, at);
    if (night > 0.5 && b % 4 === 0) tone(110, 0.12, 'sine', 0.18, at, 42);
    if (b % 4 === 2) tone(6000, 0.03, 'square', 0.006, at);
    beat++;
    bt += night > 0.5 ? 0.128 : 0.15;
  }
  bus = null;
}

const PAL = ['#f4fff0', GR, PK, YE, '#3f8cff', '#12201a'],
  NAMES = ['White', 'Green', 'Pink', 'Yellow', 'Blue', 'Black'];
const FIRST = [...'1111111111333311135335311333333113533531113553111133331111111111'].map(Number);
let art = FIRST.slice(),
  ink = 2;
