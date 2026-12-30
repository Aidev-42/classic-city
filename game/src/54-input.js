/* ================= Input ================= */
const MAP = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd' };
addEventListener('keydown', e => {
  if (!play || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (SK) {
    if (e.code === 'Space' || k === 'e' || k === 'enter') {
      e.preventDefault();
      if (!e.repeat) skHit();
    }
    return;
  }
  if (!$('art').hidden) return;
  if (PHOTO.on) return photoKey(e, k);
  if (e.code === 'Escape') {
    if (isBare()) return bare(false);
    if (!$('sealC').hidden) sealBye();
    place1 ? endPlace() : shutAll();
    return;
  }
  if (!e.repeat) {
    if (k === 'b') return menu('build');
    if (k === 'c' && has('workshop')) return menu('craft');
    if (k === 't' && has('amm')) return menu('trade');
    if (k === 'm') return bigMap();
    if (k === 'g') return social();
    if (k === 'l') return dress();
    if (k === 'j') return goalsSheet();
    if (k === 'i' && home()) return booksSheet();
    if (k === 'o') return settingsSheet();
    if (k === 'h') return bare(!isBare());
    if (k === 'n') {
      mute();
      return say(SET.x ? 'Sound off' : 'Sound on', 'Press N to change it.', 1.4);
    }
    if (k === 'enter' && !place1 && !paused) {
      e.preventDefault();
      sayOpen(true);
      $('ch').focus();
      return;
    }
  }
  if (paused) return;
  if (k === 'q' && !e.repeat) return void (turnTo = camA + Math.PI / 4);
  if (k === 'v' && !e.repeat) return nextView();
  if (k === 'p' && !e.repeat) return photoOn();
  const m = MAP[e.code];
  if (m) {
    keys[m] = 1;
    e.preventDefault();
  } else if (e.code === 'Space') {
    e.preventDefault();
    if (fly() && !place1) keys.burn = 1;
    if (!e.repeat) place1 ? doPlace() : dash();
  } else if (!e.repeat) {
    if (k === 'r') ride();
    else if (/^[1-7]$/.test(k)) gesture(GESTK[k - 1]);
    else if (k === 'e' || k === 'enter') place1 ? doPlace() : act();
  }
});
addEventListener('keyup', e => {
  const k = MAP[e.code];
  if (k) keys[k] = 0;
  if (e.code === 'Space') keys.burn = 0;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = 0;
  mv.x = mv.y = 0;
});
let pt = null;
const cv = $('c');
/* two fingers, or the right mouse button, turn and tilt the view */
const fingers = new Map();
let two = null,
  turnTo = null;
const grip = () => {
  const [a, b] = [...fingers.values()];
  return { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), y: (a.y + b.y) / 2 };
};
const swing1 = (dx, dy) => {
  camA = wrapA(camA - dx * 0.006);
  turnTo = null;
  if (PHOTO.on) PHOTO.e = Math.max(0.05, Math.min(1.35, PHOTO.e + dy * 0.004));
};
const zoomBy = k => {
  zoomU = Math.max(PHOTO.on ? 0.22 : 0.32, Math.min(1.55, zoomU * k));
};
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!play) return;
  if (e.pointerType === 'mouse' ? e.button === 2 || PHOTO.on : PHOTO.on && fingers.size === 1) {
    two = { drag: 1, x: e.clientX, y: e.clientY };
    cv.setPointerCapture(e.pointerId);
    return;
  }
  if (fingers.size === 2 && e.pointerType !== 'mouse') {
    pt = null;
    mv.x = mv.y = 0;
    $('stick').hidden = true;
    two = grip();
    return;
  }
  if (!play || paused) return;
  pt = { id: e.pointerId, x: e.clientX, y: e.clientY, m: e.pointerType === 'mouse', far: 0, t: performance.now() };
  cv.setPointerCapture(e.pointerId);
  if (place1 && pt.m) {
    place1.t = tileAt(e.clientX, e.clientY);
    doPlace();
    if (!place1 || TYPE[place1.id].g !== 'deco') pt = null;
    return;
  }
  if (!pt.m) {
    $('stick').hidden = false;
    $('stick').style.left = e.clientX + 'px';
    $('stick').style.top = e.clientY + 'px';
    $('stick').firstElementChild.style.transform = '';
  } else move(e);
});
function move(e) {
  const fg = fingers.get(e.pointerId);
  if (fg) {
    if (two?.drag) {
      swing1(e.clientX - fg.x, e.clientY - fg.y);
      fg.x = e.clientX;
      fg.y = e.clientY;
      return;
    }
    fg.x = e.clientX;
    fg.y = e.clientY;
    if (two && fingers.size > 1) {
      const g = grip();
      zoomBy(two.d / Math.max(20, g.d));
      swing1(-wrapA(g.a - two.a) * 166, g.y - two.y);
      two = g;
      return;
    }
  }
  if (place1 && e.pointerType === 'mouse') {
    const q = tileAt(e.clientX, e.clientY);
    if (pt && TYPE[place1.id].g === 'deco' && q && (!place1.t || q[0] !== place1.t[0] || q[1] !== place1.t[1])) {
      place1.t = q;
      if (!canAt(place1.id, ...q)) doPlace();
    } else place1.t = q;
    return;
  }
  if (!pt || e.pointerId !== pt.id) return;
  let ox = pt.x,
    oy = pt.y,
    r = 50;
  if (pt.m) {
    pj.copy(P.p)
      .setY(P.p.y + 1)
      .project(cam);
    ox = (pj.x * 0.5 + 0.5) * W;
    oy = (-pj.y * 0.5 + 0.5) * H;
    r = 70;
  }
  const dx = e.clientX - ox,
    dy = e.clientY - oy,
    q = Math.hypot(dx, dy),
    k = Math.min(1, q / r) / (q || 1);
  pt.far = Math.max(pt.far, q);
  // the stick follows a finger that goes too far, so turning back answers at once
  if (!pt.m && q > r * 1.5) {
    pt.x += dx * (1 - (r * 1.5) / q);
    pt.y += dy * (1 - (r * 1.5) / q);
    $('stick').style.left = pt.x + 'px';
    $('stick').style.top = pt.y + 'px';
  }
  mv.x = q < 8 ? 0 : dx * k;
  mv.y = q < 8 ? 0 : -dy * k;
  if (!pt.m) $('stick').firstElementChild.style.transform = `translate(${mv.x * 42}px,${-mv.y * 42}px)`;
}
cv.addEventListener('pointermove', move);
const up = e => {
  fingers.delete(e.pointerId);
  if (two && (two.drag || fingers.size < 2)) two = null;
  if (pt && e.pointerId === pt.id) {
    const tap = !place1 && performance.now() - pt.t < 260 && Math.hypot(e.clientX - pt.x, e.clientY - pt.y) < 9,
      bt1 = tap && pickB(e.clientX, e.clientY);
    if (bt1) setTimeout(() => inspect(bt1));
    if (place1 && !pt.m && pt.far < 10) place1.t = tileAt(e.clientX, e.clientY);
    else if (place1 && !pt.m) place1.t = null;
    pt = null;
    mv.x = mv.y = 0;
    $('stick').hidden = true;
  }
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener(
  'wheel',
  e => {
    zoomBy(1 + e.deltaY * 0.001);
  },
  { passive: true },
);
$('act').onclick = () => {
  act();
  document.activeElement?.blur();
};
$('skB').onpointerdown = e => {
  e.preventDefault();
  skHit();
};
$('skB').onclick = e => {
  if (e.detail === 0) skHit();
};
$('dash').onpointerdown = e => {
  e.preventDefault();
  if (fly()) keys.burn = 1;
  dash();
};
for (const n of ['pointerup', 'pointercancel', 'pointerleave'])
  $('dash').addEventListener(n, () => {
    keys.burn = 0;
  });
$('dash').onclick = e => {
  if (e.detail === 0) dash();
};
/* every page has a cross in the corner, and a click next to the page closes it too */
for (const [id, x] of Object.entries({ led: 'close', pan: 'panX', mapP: 'mapX', soc: 'socX', lk: 'lkX', ins: 'insX' })) {
  const b = el('button', { class: 'shutX', type: 'button', onclick: () => $(x).click() });
  b.setAttribute('aria-label', 'Close');
  $(id).firstElementChild.prepend(b);
  if (id === 'lk') continue; // there you look at yourself, next to the page
  let down = false;
  $(id).addEventListener('pointerdown', e => (down = e.target === $(id) && e.offsetX < $(id).clientWidth));
  $(id).addEventListener('click', e => {
    if (down && e.target === $(id)) $(x).click();
    down = false;
  });
}
