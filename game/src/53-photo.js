/* ================= Photos: a clean picture of your city, with its name on it ================= */
const PHOTO = { on: 0, e: 0.42, n: null, was: null, blob: null };
function photoOn() {
  if (!play || RC.on) return;
  if (IN) closeRoom();
  if (place1) endPlace();
  shutAll();
  halt();
  SIT = null;
  Object.assign(PHOTO, { on: 1, e: Math.min(0.5, camE), n: null, was: [zoomU, camA, ql, aoOn, bloom] });
  zoomU = Math.min(zoomU, 0.9);
  ql = 0;
  aoOn = bloom = true;
  targets();
  U.uD.value = V(0, 0, 0); // walls stay whole in a photo
  $('pho').hidden = false;
}
function photoOff() {
  if (!PHOTO.on) return;
  [zoomU, camA, ql, aoOn, bloom] = PHOTO.was;
  PHOTO.on = 0;
  PHOTO.n = null;
  U.uD.value = CD;
  targets();
  $('pho').hidden = true;
  $('shot').hidden = true;
  paused = false;
}
async function photoTake() {
  await fonts;
  drawParticles(0);
  render();
  const s = ren.domElement,
    c = document.createElement('canvas'),
    k = Math.min(2, Math.max(1, 1600 / s.width)),
    w = (c.width = Math.round(s.width * k)),
    h = (c.height = Math.round(s.height * k)),
    x = c.getContext('2d'),
    u = Math.min(w, h) / 100,
    o = home() ? { n: G.name, k: G.k, p: city.pop } : guest ? { n: guest.n, k: HERE.k, p: guest.pop } : { n: '', k: HERE.k, p: 0 };
  x.imageSmoothingQuality = 'high';
  x.drawImage(s, 0, 0, w, h);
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
  x.fillText(o.n ? `${o.n}'s city, block ${o.k}, ${o.p} people` : o.k ? `Block ${o.k}` : 'Genesis', 4.2 * u, h - 4 * u);
  x.textAlign = 'right';
  x.fillStyle = '#9dff7a';
  if (window.__server) x.fillText(location.host, w - 4 * u, h - 4 * u);
  PHOTO.blob = await new Promise(y => c.toBlob(y, 'image/jpeg', 0.93));
  if (!PHOTO.blob) return;
  URL.revokeObjectURL($('shotI').src);
  $('shotI').src = URL.createObjectURL(PHOTO.blob);
  $('shot').hidden = false;
  $('shotS').hidden = !navigator.canShare?.({ files: [new window.File([PHOTO.blob], 'classic-city.jpg', { type: 'image/jpeg' })] });
  tone(1200, 0.05, 'square', 0.05);
  tone(700, 0.07, 'square', 0.04, 0.06);
}
$('phoT').onclick = photoTake;
$('phoN').onclick = () => {
  PHOTO.n = nightNow() > 0.5 ? 0 : 1;
};
$('phoX').onclick = photoOff;
$('shotX').onclick = () => ($('shot').hidden = true);
$('shotD').onclick = () => {
  const a = el('a', { href: $('shotI').src, download: `classic-city-block-${HERE.k}.jpg` });
  document.body.append(a);
  a.click();
  a.remove();
};
$('shotS').onclick = async () => {
  try {
    await navigator.share({
      files: [new window.File([PHOTO.blob], 'classic-city.jpg', { type: 'image/jpeg' })],
      text: window.__server ? `My city on block ${G.k}. ${location.origin}/?visit=${G.k}` : 'Classic City',
    });
  } catch {}
};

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
