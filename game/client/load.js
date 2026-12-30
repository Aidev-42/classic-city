/* The first thing a visitor sees, while the rest of the page is still on its way: a small city at night. Its windows light up
   one after the other as the game gets ready. This file is loaded before all others, so it is short and needs nothing. */
(() => {
  const V = document.getElementById('veil'),
    B = document.getElementById('ldI'),
    M = document.getElementById('ldM'),
    P = document.getElementById('ldP');
  if (!V || !B) return;
  const TIPS = [
    'Everybody who stands on the same block sees the same weather.',
    'Stand next to a tree to chop it. An axe makes it faster.',
    'Press P for the camera. It has filters and large pictures.',
    'Press H to hide all buttons.',
    'A Validator needs power. A dark node waits for somebody to restart it.',
    'The Long Clock on Genesis counts one hash after the other, day and night.',
    'Your city goes on while you are away, but slowly.',
    'Every day there is one chest hidden on your block.',
    'Everything you do gets its own hash. Look at your Proof of History.',
    'The Tower of Days grows by one floor when enough people help.',
    'In a storm the wind pushes your balloon.',
    'Climb the Watchtower, and the land around it is on your map.',
    'A seal writes the fingerprint of your city on Solana Classic.',
  ];
  // houses from left to right: where, how wide, how high. The one with a point is the clock tower
  const H = [
      [0, 44, 74],
      [40, 34, 118],
      [78, 52, 90],
      [126, 30, 156],
      [160, 46, 128],
      [210, 38, 96],
      [244, 34, 188, 1],
      [282, 50, 142],
      [336, 32, 108],
      [370, 44, 168],
      [418, 56, 98],
      [470, 34, 134],
      [508, 48, 82],
      [552, 40, 120],
      [596, 44, 70],
    ],
    N = 'http://www.w3.org/2000/svg',
    s = document.createElementNS(N, 'svg'),
    W = [];
  let d = '',
    seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  s.setAttribute('viewBox', '0 0 640 220');
  s.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  for (const [x, w, h, clock] of H) {
    d += `M${x} 220V${220 - h}${clock ? `L${x + w / 2} ${190 - h}L${x + w} ${220 - h}` : `H${x + w}`}V220Z`;
    for (let y = 220 - h + (clock ? 34 : 9); y < 206; y += 13) for (let i = x + 6; i < x + w - 8; i += 10) if (r() < 0.62) W.push([i, y]);
  }
  const path = (a, k) => {
    const e = document.createElementNS(N, a);
    for (const q in k) e.setAttribute(q, k[q]);
    s.append(e);
    return e;
  };
  path('path', {
    d: 'M0 220V150H36V122H84V168H118V104H158V146H204V88H238V152H290V116H330V172H362V110H412V140H462V92H504V156H546V126H590V150H640V220Z',
    fill: '#16342a',
  });
  path('path', { d, fill: '#071711' });
  path('circle', { cx: 261, cy: 48, r: 10, fill: '#ffe9b8' });
  // in a mixed order, so that it does not look like a bar
  const win = W.map(q => [r(), q])
    .sort((a, b) => a[0] - b[0])
    .map(([, [x, y]]) => path('rect', { x, y, width: 5, height: 7, rx: 0.6, fill: r() < 0.16 ? '#9cc8ff' : '#ffc46b', class: 'w' }));
  V.append(s);
  let at = 0,
    lit = 0;
  const light = p => {
    for (; lit < Math.round(win.length * p); lit++) win[lit].classList.add('on');
  };
  /* p: how far it is, from 0 to 1. The bar moves by itself in between, also while the page is busy and cannot answer */
  window.__load = (p, text) => {
    if (p <= at) return;
    at = p;
    B.style.transitionDuration = p < 0.6 ? '6s' : '0.5s';
    B.style.transform = `scaleX(${p})`;
    if (text) M.textContent = text;
    light(p);
  };
  // without a keyboard there is no key to press
  const T = matchMedia('(pointer: coarse)').matches ? TIPS.filter(t => !t.startsWith('Press')) : TIPS;
  let i = (Date.now() / 1000) | 0;
  const tip = () => (P.textContent = T[i++ % T.length]);
  tip();
  const t = setInterval(tip, 5200);
  window.__loaded = () => {
    if (!V.isConnected) return;
    clearInterval(t);
    light(1);
    V.classList.add('off');
    document.getElementById('ld').classList.add('off');
    setTimeout(() => V.remove(), 1400);
  };
  requestAnimationFrame(() => window.__load(0.55, 'Bringing the bricks'));
})();
