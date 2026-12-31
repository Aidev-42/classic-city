/* ================= Photos: a clean picture of your city, with its name on it =================
   Looks and light are three numbers in the last step of the picture, so you see them while you turn the camera.
   A large photo is not blown up: the world is drawn once more, with more pixels. */
const PHOTO = { dof: 0, on: 0, e: 0.42, ph: null, was: null, blob: null, look: 0, big: 0, words: 1 };
/* name, colour, contrast, how pale the dark is, tint */
const FILMS = [
    ['None', 1, 0, 0, [1, 1, 1]],
    ['Vivid', 1.32, 0.34, 0, [1, 1, 1]],
    ['Warm', 1.06, 0.1, 0, [1.07, 1, 0.88]],
    ['Cool', 0.96, 0.12, 0, [0.92, 1, 1.1]],
    ['Soft', 0.82, -0.12, 0.07, [1.02, 1, 0.98]],
    ['Old film', 0.42, 0.2, 0.08, [1.08, 0.99, 0.82]],
    ['Black and white', 0, 0.42, 0, [1, 1, 1]],
  ],
  TIMES = [
    ['Now', null],
    ['Morning', 0.02],
    ['Noon', 0.3],
    ['Sunset', 0.57],
    ['Night', 0.8],
  ],
  // the long side in pixels. A phone stops at the second one
  SIZES = [
    ['Normal', 0],
    ['Large', 2560],
    ['4K', 3840],
  ].slice(0, touch ? 2 : 3);
function film(i, light = 1) {
  const u = mOut.uniforms,
    [, a, b, c, k] = FILMS[i];
  PHOTO.look = i;
  u.fA.value.set(a, b, c, i ? 1 : 0);
  u.fT.value.set(...k);
  u.pl.value = light;
}
/* what is sharp: you, or the middle of the picture when the camera does not see you. Only High and Ultra can do it */
const FOCUS = [
  ['All sharp', 0],
  ['Soft', 0.62],
  ['Softer', 1.25],
];
function photoFocus() {
  if (!PHOTO.on || !PHOTO.dof || U.uQ.value < 2) return null;
  A.set(P.p.x, P.p.y + 1.2, P.p.z).project(cam);
  const seen = Math.abs(A.x) < 0.95 && Math.abs(A.y) < 0.95 && A.z < 1;
  A.set(seen ? P.p.x : look.x, seen ? P.p.y + 1.2 : look.y + 1, seen ? P.p.z : look.z).applyMatrix4(cam.matrixWorldInverse);
  return [Math.max(2, -A.z), FOCUS[PHOTO.dof][1]];
}
/* everything away, and back with the same key or a tap */
function bare(on) {
  document.body.classList.toggle('bare', on);
  if (!on) return;
  document.activeElement?.blur();
  const e = $('bareN');
  put(
    e,
    touch ? 'Tap to bring the buttons back' : PHOTO.on ? 'Press H or click to bring the buttons back' : 'Press H to bring the buttons back',
  );
  e.className = '';
  void e.offsetWidth;
  e.className = 'on';
}
const isBare = () => document.body.classList.contains('bare');
{
  let q = null;
  $('c').addEventListener('pointerdown', e => {
    q = isBare() && (PHOTO.on || e.pointerType !== 'mouse') ? [e.clientX, e.clientY] : null;
  });
  $('c').addEventListener('pointerup', e => {
    if (q && Math.hypot(e.clientX - q[0], e.clientY - q[1]) < 8) bare(false);
    q = null;
  });
}
function photoMenu() {
  const at = [...document.querySelectorAll('#phoO .sw')].map(e => e.scrollLeft); // on a phone the rows can be moved
  const row = (n, L, is, f) => [
    el('span', {}, n),
    el(
      'div',
      { class: 'sw', role: 'group', 'aria-label': n },
      ...L.map(([x], i) =>
        el(
          'button',
          {
            class: is(i) ? 'on' : '',
            'aria-pressed': String(is(i)),
            onclick: () => {
              f(i);
              photoMenu();
            },
          },
          x,
        ),
      ),
    ),
  ];
  const l = el('input', {
    type: 'range',
    min: 60,
    max: 160,
    step: 5,
    value: Math.round(mOut.uniforms.pl.value * 100),
    'aria-label': 'Light',
  });
  l.oninput = () => film(PHOTO.look, +l.value / 100);
  l.onchange = () => l.blur();
  $('phoO').replaceChildren(
    ...row(
      'Look',
      FILMS,
      i => i === PHOTO.look,
      i => film(i, mOut.uniforms.pl.value),
    ),
    ...row(
      'Time',
      TIMES,
      i => TIMES[i][1] === PHOTO.ph,
      i => (PHOTO.ph = TIMES[i][1]),
    ),
    el('span', {}, 'Light'),
    l,
    ...(U.uQ.value > 1
      ? row(
          'Focus',
          FOCUS,
          i => i === PHOTO.dof,
          i => (PHOTO.dof = i),
        )
      : []),
    ...row(
      'Photo',
      [...SIZES, ['City name']],
      i => (i < SIZES.length ? i === PHOTO.big : !!PHOTO.words),
      i => (i < SIZES.length ? (PHOTO.big = i) : (PHOTO.words = PHOTO.words ? 0 : 1)),
    ),
  );
  document.querySelectorAll('#phoO .sw').forEach((e, i) => (e.scrollLeft = at[i] || 0));
}
function photoOn() {
  if (!play || RC.on) return;
  if (IN) closeRoom();
  if (place1) endPlace();
  shutAll();
  halt();
  bare(false);
  if (!$('sealC').hidden) sealBye();
  SIT = null;
  Object.assign(PHOTO, { on: 1, e: Math.min(0.5, camE), ph: null, was: [zoomU, camA, ql, aoOn, bloom] });
  zoomU = Math.min(zoomU, 0.9);
  liftU = 0;
  ql = 0;
  aoOn = bloom = U.uQ.value > 1; // Low and Medium stay light, in a photo too
  targets();
  U.uD.value = V(0, 0, 0); // walls stay whole in a photo
  film(PHOTO.look);
  photoMenu();
  $('pho').hidden = false;
}
function photoOff() {
  if (!PHOTO.on) return;
  const l = PHOTO.look;
  [zoomU, camA, ql, aoOn, bloom] = PHOTO.was;
  PHOTO.on = 0;
  PHOTO.ph = null;
  film(0);
  PHOTO.look = l; // it is there again the next time
  bare(false);
  U.uD.value = CD;
  targets();
  $('pho').hidden = true;
  $('shot').hidden = true;
  paused = false;
}
/* draws the world into c. A large one gets its own, larger targets for a moment */
function photoDraw(c, w, h, own) {
  const s = ren.domElement,
    x = c.getContext('2d'),
    was = [W, H, more, edges];
  x.imageSmoothingQuality = 'high';
  mark.visible = arrow.visible = false; // the way to the goal is for the player, not for the picture
  if (w <= s.width && !own) {
    render();
    x.drawImage(s, 0, 0, w, h);
    return x;
  }
  try {
    W = w;
    H = h;
    more = 1 / QL[ql];
    if (w * h > 5e6) edges = Math.min(edges, 2); // so many pixels need less help along the edges, and it saves memory
    ren.setPixelRatio(1);
    ren.setSize(w, h, false);
    targets();
    render(); // the first one fills the mirror of the water
    render();
    x.drawImage(s, 0, 0, w, h);
  } finally {
    [W, H, more, edges] = was;
    ren.setPixelRatio(FULL);
    ren.setSize(W, H, false);
    targets();
    render();
  }
  return x;
}
async function photoTake() {
  if (PHOTO.busy) return;
  PHOTO.busy = true;
  try {
    await fonts;
    drawParticles(0);
    const s = ren.domElement,
      c = document.createElement('canvas'),
      long = Math.max(s.width, s.height),
      want = SIZES[PHOTO.big][1],
      k = want ? Math.max(1, want / long) : Math.min(2, Math.max(1, 1600 / s.width)),
      w = (c.width = Math.round(s.width * k)),
      h = (c.height = Math.round(s.height * k)),
      x = photoDraw(c, w, h),
      u = Math.min(w, h) / 100,
      o = home() ? { n: G.name, k: G.k, p: city.pop } : guest ? { n: guest.n, k: HERE.k, p: guest.pop } : { n: '', k: HERE.k, p: 0 };
    if (PHOTO.words) {
      const g = x.createLinearGradient(0, h - 24 * u, 0, h);
      g.addColorStop(0, 'rgba(4,14,10,0)');
      g.addColorStop(1, 'rgba(4,14,10,.78)');
      x.fillStyle = g;
      x.fillRect(0, h - 24 * u, w, 24 * u);
      x.fillStyle = '#fff';
      x.textBaseline = 'alphabetic';
      x.font = `900 ${9 * u}px "Big Shoulders Display",Impact,sans-serif`;
      x.fillText('CLASSIC CITY', 4 * u, h - 8.4 * u);
      x.font = `600 ${3.3 * u}px Barlow,sans-serif`;
      const seal1 = o.n ? sealLine() : '';
      x.fillText(o.n ? `${o.n}'s city, block ${o.k}, ${o.p} people` : o.k ? `Block ${o.k}` : 'Genesis', 4.2 * u, h - (seal1 ? 4.6 : 4) * u);
      if (seal1) {
        // the proof goes on the picture too, small
        x.font = `600 ${2.1 * u}px Barlow,sans-serif`;
        x.fillStyle = '#c6d6cb';
        x.fillText(seal1, 4.2 * u, h - 1.7 * u);
        x.font = `600 ${3.3 * u}px Barlow,sans-serif`;
      }
      x.textAlign = 'right';
      x.fillStyle = '#9dff7a';
      if (window.__server) x.fillText(location.host, w - 4 * u, h - 4 * u);
    }
    PHOTO.blob = await new Promise(y => c.toBlob(y, 'image/jpeg', 0.94));
    if (!PHOTO.blob) return nope('No photo this time', 'Try a smaller size.');
    URL.revokeObjectURL($('shotI').src);
    $('shotI').src = URL.createObjectURL(PHOTO.blob);
    put($('shotN'), `${w} by ${h} pixels, ${(PHOTO.blob.size / 1e6).toFixed(1)} MB`);
    bare(false);
    $('shot').hidden = false;
    $('shotB').replaceChildren(
      shareRow({
        c,
        blob: PHOTO.blob,
        name: `classic-city-block-${HERE.k}.jpg`,
        text: o.n
          ? `${home() ? 'My' : o.n + "'s"} city in Classic City, block ${o.k}`
          : o.k
            ? `Block ${o.k} in Classic City`
            : 'Genesis, the center of Classic City',
        url: homeUrl(HERE.k),
      }),
    );
    oneMore('photo');
    tone(1200, 0.05, 'square', 0.05);
    tone(700, 0.07, 'square', 0.04, 0.06);
  } finally {
    PHOTO.busy = false;
  }
}
/* the keys while the camera is open */
function photoKey(e, k) {
  if (e.repeat) return;
  if (e.code === 'Escape') !$('shot').hidden ? ($('shot').hidden = true) : isBare() ? bare(false) : photoOff();
  else if (k === 'h') bare(!isBare());
  else if (k === 'p') photoOff();
  else if (e.code === 'Space' || k === 'enter') {
    if (e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    if ($('shot').hidden) photoTake();
  }
}
$('phoT').onclick = photoTake;
$('phoH').onclick = () => bare(true);
$('phoX').onclick = photoOff;
$('shotX').onclick = () => ($('shot').hidden = true);

/* ================= Is Solana Classic up? The server asks it all the time and keeps the record ================= */
const ST = { up: null, since: 0, pct: null, why: '' };
let statusG = null;
const statusIn = m => {
  const was = ST.up;
  Object.assign(ST, { up: m.up, since: num(m.since, 0, 9e15), pct: m.pct === null ? null : num(m.pct, 0, 100), why: str(m.why, 60) });
  if (was !== ST.up && HERE.k === 0 && land[0]) statusBoard();
  if (was !== null && was !== ST.up && play)
    say(
      ST.up ? 'Solana Classic is back' : 'Solana Classic stopped answering',
      ST.up ? 'The city follows its blocks again.' : 'The city keeps counting by itself.',
      5,
    );
};
addEventListener('classic-status', e => statusIn(e.detail));
if (window.__status) statusIn(window.__status);
const howLong = t => {
  const m = Math.max(0, (Date.now() - t) / 60000);
  return m < 1.5
    ? 'a minute'
    : m < 90
      ? `${Math.round(m)} minutes`
      : m < 2880
        ? `${Math.round(m / 60)} hours`
        : `${Math.round(m / 1440)} days`;
};
const statusLine = () =>
  ST.up === null
    ? 'Nobody has asked the chain yet.'
    : `Solana Classic ${ST.up ? 'answers' : 'does not answer'}, for ${howLong(ST.since)}${ST.pct === null ? '' : `. It was up ${ST.pct.toFixed(1)}% of the time that this server has watched`}.`;
function statusBoard() {
  if (HERE.k !== 0 || !land[0] || !window.__status) return;
  if (statusG) {
    statusG.parent?.remove(statusG);
    statusG.traverse(o => o.geometry?.dispose());
  }
  const g = new T.Group(),
    b = new Batch(),
    { x, z } = BOARD,
    up = ST.up;
  b.of('metal')
    .box(x - 2.3, -0.3, z, 0.16, 4.2, 0.16, '#39413f')
    .box(x + 2.3, -0.3, z, 0.16, 4.2, 0.16, '#39413f')
    .box(x, 1.5, z, 4.9, 2.3, 0.14, '#1c2422')
    .of('light')
    .ball(x - 1.9, 3.35, z + 0.1, 0.13, up ? '#9dff7a' : up === null ? '#8a9194' : '#ff5a4a', 2.6, 1);
  const s = sign('SOLANA CLASSIC', 3.6, 0.62, 0, 0, '#12251d'),
    q = sign(
      up ? 'ONLINE' : up === null ? 'NO NEWS YET' : 'NO ANSWER',
      4.4,
      1.1,
      0,
      0,
      up ? '#1c5a1a' : up === null ? '#2b3a33' : '#6a1f1a',
    );
  s.position.set(x + 0.2, 3.35, z + 0.085);
  q.position.set(x, 2.3, z + 0.085);
  g.add(b.mesh(0), s, q);
  land[0].add(g);
  statusG = g;
}
const BOARD = { x: -15.5, z: -8 };
