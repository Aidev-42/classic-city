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
let pt = null,
  look1 = null; // on a phone: one thumb walks, the other one turns the view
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
  else if (zoomS < 0.5) tiltU = Math.max(-0.11, Math.min(0.55, tiltU + dy * 0.003));
};
const zoomBy = k => {
  // from where it is now, so the way back answers at once
  zoomU = Math.max(zoomMin(), Math.min(ZMAX, Math.max(zoomMin(), zoomU) * k));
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
  if (fingers.size === 2 && pt && !pt.m && pt.far > 12 && !place1) {
    look1 = { id: e.pointerId, x: e.clientX, y: e.clientY };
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
    $('stickG').hidden = true;
  } else move(e);
});
function move(e) {
  const fg = fingers.get(e.pointerId);
  if (look1?.id === e.pointerId) {
    swing1((e.clientX - look1.x) * 1.25, e.clientY - look1.y);
    look1.x = e.clientX;
    look1.y = e.clientY;
    return;
  }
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
    r = 54;
  if (pt.m) {
    pj.copy(P.p)
      .setY(P.p.y + 1)
      .project(cam);
    ox = (pj.x * 0.5 + 0.5) * W;
    oy = (-pj.y * 0.5 + 0.5) * H;
    r = 70 + 70 * closeUp(); // near you are larger on the screen, and so is the way to a full run
  }
  const dx = e.clientX - ox,
    dy = e.clientY - oy,
    q = Math.hypot(dx, dy),
    // nothing for the first few pixels, then slowly, then fast: a small push is a slow walk
    d0 = pt.m ? 8 : 6,
    u = Math.max(0, Math.min(1, (q - d0) / (r - d0))),
    k = (pt.m ? u : u ** 1.2) / (q || 1);
  pt.far = Math.max(pt.far, q);
  // the stick follows a finger that goes too far, so turning back answers at once
  if (!pt.m && q > r * 1.25) {
    pt.x += dx * (1 - (r * 1.25) / q);
    pt.y += dy * (1 - (r * 1.25) / q);
    $('stick').style.left = pt.x + 'px';
    $('stick').style.top = pt.y + 'px';
  }
  mv.x = dx * k;
  mv.y = -dy * k;
  if (!pt.m) {
    const s = $('stick'),
      a = Math.min(1, q / r) / (q || 1);
    s.firstElementChild.style.transform = `translate(${dx * a * 42}px,${dy * a * 42}px)`;
    s.classList.toggle('full', u >= 1);
  }
}
cv.addEventListener('pointermove', move);
/* on a phone a faint ring shows where the thumb goes, until you have used it a few times. A mouse never brings it up */
let stickN = 0;
$('stickG').hidden = !touch;
const up = e => {
  fingers.delete(e.pointerId);
  if (look1?.id === e.pointerId) return void (look1 = null);
  if (two && (two.drag || fingers.size < 2)) two = null;
  if (pt && e.pointerId === pt.id) {
    const tap = !place1 && performance.now() - pt.t < 260 && Math.hypot(e.clientX - pt.x, e.clientY - pt.y) < 9,
      bt1 = tap && pickB(e.clientX, e.clientY);
    if (bt1) setTimeout(() => inspect(bt1));
    if (place1 && !pt.m && pt.far < 10) place1.t = tileAt(e.clientX, e.clientY);
    else if (place1 && !pt.m) place1.t = null;
    const finger = !pt.m;
    pt = null;
    mv.x = mv.y = 0;
    look1 = null;
    $('stick').hidden = true;
    if (touch && finger && ++stickN < 4) $('stickG').hidden = false;
  }
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener(
  'wheel',
  e => {
    // some mice count in lines, and some send a whole page at once
    const d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 300 : 1);
    zoomBy(Math.exp(Math.max(-160, Math.min(160, d)) * 0.0011));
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
/* a phone answers with a short tick when you press something that acts in the world */
for (const n of ['act', 'dash', 'dayB'])
  $(n).addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' && !calm) navigator.vibrate?.(9);
  });
