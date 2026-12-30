/* ================= The chain: every block is an island ================= */
const HALF = 170,
  TS = 7,
  GATE = 143,
  CELLS = 34,
  hash2 = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  },
  ss = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v),
    l = (p, q, k) => p + (q - p) * k;
  return l(l(hash2(i, j), hash2(i + 1, j), a), l(hash2(i, j + 1), hash2(i + 1, j + 1), a), b);
};
const GR = '#4AE220',
  PK = '#ff4f9a',
  CY = '#35dcff',
  YE = '#ffd24a',
  NE = [GR, PK, CY, YE];
const BIOME = [
  { n: 'Meadow', a: '#6db257', b: '#8fc766', f: '#3f8446', t: [1, 1, 1], l: [0.04, 0.7, 0.24], c: '#8fd06a' },
  { n: 'Autumn', a: '#b6a14f', b: '#d6b764', f: '#a06f3a', t: [2.3, 0.72, 0.42], l: [0.8, 0.32, 0.05], c: '#e2923c' },
  { n: 'Snowfield', a: '#dfe8ee', b: '#f6fbff', f: '#c3d5e0', t: [1.5, 1.25, 2.2], l: [0.2, 0.5, 1], c: '#cfe6f5' },
  { n: 'Desert', a: '#e3bf7e', b: '#f0d59c', f: '#cda963', t: [1.7, 1.02, 0.8], l: [0.8, 0.6, 0.08], c: '#efcf8a' },
  { n: 'Blossom', a: '#9cc979', b: '#c9de95', f: '#dba9bd', t: [2.9, 0.82, 2.5], l: [0.9, 0.12, 0.5], c: '#f5a8c6' },
  { n: 'Ashland', a: '#6d6661', b: '#8a7f75', f: '#4d4846', t: [1.05, 0.62, 0.8], l: [0.95, 0.12, 0.06], c: '#8d5a50' },
];
let rs = seed(1),
  F = null,
  POI = [],
  ROADS = [],
  nodes = [],
  old = [],
  cell = new Map(),
  INS = {},
  HG = null,
  base = null;
/* the race course on Genesis, from gate to gate. The server knows the same one: server/race.js */
// prettier-ignore
const TRACK = [[-10, -34], [-45, -48], [-85, -46], [-120, -34], [-128, -10], [-112, 8], [-84, -2], [-66, -26], [-44, -14], [-38, 9], [-28, 21], [0, 33], [29, 22], [31, -6], [22, -30]];
/* the Projects District on Genesis: one lot for every project in game/projects.json, and at least six.
   The lots are places on the same grid as the houses of a city. The first ones are closest to the square */
// prettier-ignore
const LOTS = [[-1, 7], [1, 7], [3, 7], [-1, 9], [1, 9], [3, 9], [-3, 7], [-3, 9], [-1, 11], [1, 11], [3, 11], [-3, 11]]
    .slice(0, Math.max(6, PROJECTS.length)),
  DIS = {
    x0: Math.min(...LOTS.map(l => l[0])) * TS - 5,
    x1: Math.max(...LOTS.map(l => l[0])) * TS + 5,
    z0: 38,
    z1: Math.max(...LOTS.map(l => l[1])) * TS + 8,
    gate: V(0, 0, 43),
  },
  // how far it is to the district, 0 inside
  disD = (x, z) => Math.hypot(Math.max(DIS.x0 - x, 0, x - DIS.x1), Math.max(DIS.z0 - z, 0, z - DIS.z1));
const GW = HALF * 2 + 3;
const RSEED = i => (parseInt(sha('yesterday block ' + i).slice(0, 7), 16) % 2147483640) + 1;
const biomeOf = i => {
  if (i < 2) return 0;
  const r = seed(RSEED(i));
  r();
  return (r() * 6) | 0;
};
const riverX = z => 46 + (Math.sin(z * 0.03 + F.ph) - Math.sin(F.ph)) * F.amp,
  D2 = (x, z, c) => Math.hypot(x - c[0], z - c[1]);
function setup(i) {
  rs = seed(RSEED(i));
  rs();
  const b = biomeOf(i);
  rs();
  const j = () => (rs() - 0.5) * 18,
    m = rs() < 0.5 ? 1 : -1,
    w = rs() < 0.5,
    q = rs() < 0.5 ? 1 : -1;
  F = { i, b: BIOME[b], mz: -m, amp: 4 + rs() * 8, ph: rs() * 6 };
  const S1 = [-92 + j(), -18 * m, 25],
    S2 = [-34 + j(), 78 * -m + j() * 0.5, 25],
    S3 = [-70 + j(), 76 * m + j() * 0.4, 25];
  F.LAKE = w ? S2 : S3;
  const rest = w ? S3 : S2;
  F.WOOD = rs() < 0.6 ? S1 : rest;
  F.QUARRY = F.WOOD === S1 ? rest : S1;
  F.CRATER = [112, -60 * q, 25];
  F.SCRAP = [112, 62 * q, 30];
  ROADS = [
    [8, 0, 38, 0],
    [54, 0, GATE, 0],
    [-8, 0, -GATE, 0],
    [60, 0, F.CRATER[0] - 14, F.CRATER[1] * 0.75],
    [60, 0, F.SCRAP[0] - 14, F.SCRAP[1] * 0.75],
    [-5, 5, S3[0] * 0.6, S3[1] * 0.6],
    [-4, -5, S2[0] * 0.7, S2[1] * 0.6],
  ];
  if (!i) TRACK.forEach((p, k) => ROADS.push([...p, ...TRACK[(k + 1) % TRACK.length]]));
  const P = (k, x, z, ns) => ({ k, x, z, n: ns[(rs() * ns.length) | 0] }),
    L = F.LAKE;
  POI = [
    P('whale', L[0], L[1] - 28 * Math.sign(L[1]), ['Whale Lake', 'Deep Water', 'The Quiet Lake']),
    P('geode', F.CRATER[0], F.CRATER[1], ['Crystal Crater', 'The Violet Heart', 'Fallen Star']),
    P('servers', F.SCRAP[0], F.SCRAP[1], ['Dead Servers', 'The Old Farm', 'Silent Racks']),
    P('snail', -130, 118 * m, ['The Big Snail', 'Slow Titan', 'Saint Snail']),
    P('rocket', 88, 134 * m, ['First Rocket', 'The One That Stayed', 'Pad Zero']),
    P('mill', 4, 92 * -m, ['Windmill Hill', 'The Turning House', 'Miller Rise']),
    P('tower', -124, -84 * m, ['Watchtower', 'Lookout Nine', 'The Long View']),
    P('light', 140, -24 * q, ['Lighthouse', 'Last Light', 'The Red Lamp']),
  ];
}
function rawH(x, z) {
  const r = Math.hypot(x, z);
  let h = ((noise(x * 0.045 + F.i * 7, z * 0.045) - 0.45) * 6 + (noise(x * 0.14 + 9, z * 0.14 + F.i) - 0.5) * 1.3) * ss(38, 66, r);
  h = Math.max(h, -0.2);
  if (!F.i) h *= ss(1, 11, disD(x, z)); // the district stands on level ground
  const m = z * -F.mz * -1;
  h += ss(106, 150, m) * (10 + noise(x * 0.07, z * 0.09) * 15);
  for (const [c, a, b] of [
    [F.QUARRY, 28, 16],
    [F.SCRAP, 35, 22],
  ]) {
    const k = ss(a, b, D2(x, z, c));
    h *= 1 - k * (c === F.QUARRY ? 1 : 0.85);
  }
  const c = D2(x, z, F.CRATER),
    a = Math.atan2(z - F.CRATER[1], x - F.CRATER[0]),
    g = Math.abs(Math.atan2(Math.sin(a - Math.atan2(-F.CRATER[1], -60)), Math.cos(a - Math.atan2(-F.CRATER[1], -60))));
  h = h * (1 - ss(30, 20, c)) + Math.exp(-(((c - 26) / 4.6) ** 2)) * 7 * ss(0.35, 0.8, g);
  if (Math.abs(x) > 10) h *= ss(4, 15, Math.abs(z));
  h = h + (-3.4 - h) * ss(8, 4.3, Math.abs(x - riverX(z))) * (m > 128 ? 0 : 1);
  h = h + (-3.6 - h) * ss(27, 20, D2(x, z, F.LAKE));
  const e = Math.pow(x ** 6 + z ** 6, 1 / 6);
  return h - ss(152, 167, e) * (9 + Math.max(0, h));
}
const height = (x, z) => {
  x += HALF + 1;
  z += HALF + 1;
  const i = Math.floor(x),
    j = Math.floor(z);
  if (i < 0 || j < 0 || i >= GW - 1 || j >= GW - 1) return -9;
  const u = x - i,
    v = z - j,
    a = HG[j * GW + i],
    b = HG[j * GW + i + 1],
    c = HG[(j + 1) * GW + i],
    d = HG[(j + 1) * GW + i + 1];
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
};
const toSeg = (x, z, [a, b, c, d]) => {
  const k = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
  return Math.hypot(x - a - (c - a) * k, z - b - (d - b) * k);
};
const roadD = (x, z) => {
  let m = 9;
  for (const r of ROADS) {
    const d = toSeg(x, z, r);
    if (d < m) m = d;
  }
  return m + (noise(x * 0.3, z * 0.3) - 0.5) * 1.2;
};
const C1 = new T.Color(),
  C2 = new T.Color(),
  mixC = (k, a) => {
    if (a > 0) C1.lerp(C2.set(k), Math.min(1, a));
  };
function tint(x, z, h, e) {
  const n = noise(x * 0.09 + 3, z * 0.09),
    b = F.b;
  C1.set(e ? '#1a2b30' : b.a);
  mixC(e ? '#1c3436' : b.b, n * 0.8);
  mixC(e ? '#123329' : b.f, ss(46, 28, D2(x, z, F.WOOD)) * 0.9);
  mixC(e ? '#2f313c' : '#c4b08e', ss(29, 20, D2(x, z, F.QUARRY)));
  mixC(e ? '#35265c' : '#b3a3d2', ss(31, 22, D2(x, z, F.CRATER)));
  mixC(e ? '#3a2f28' : '#cbb16a', ss(34, 22, D2(x, z, F.SCRAP)) * 0.85);
  mixC(e ? '#2a3346' : '#a39c92', ss(3.8, 7, h));
  if (!e) mixC('#fff', ss(13, 17, h));
  mixC(e ? '#1d5a58' : '#efdca4', ss(0.0, -0.5, h) * (Math.hypot(x, z) > 30 ? 1 : 0));
  mixC(e ? '#33454d' : '#dcbf8c', ss(2.8, 1.8, roadD(x, z)));
  const r = Math.hypot(x, z);
  mixC(e ? '#2f444c' : '#d3ac72', ss(10, 9, r));
  mixC(e ? '#1c2c32' : '#ead5a6', ss(7.6, 7, r));
  return C1;
}
