/* ================= The view: turn it, tilt it, come closer =================
   The closer you look, the lower the camera goes, down to the street. Three things keep it calm there: it follows you on
   a soft spring, it looks for a free place before it moves, and it never comes closer than it can see you. */
let camA = 0, // the turn
  camE = 0.79, // the height, as an angle
  zoomS = 1, // the zoom you see. zoomU is the one you asked for
  camB = 60, // how far the camera is without the zoom: more in a kart than on foot
  tiltU = 0; // near the ground you may look up and down a little
const VIEW = { want: 1, race: true };
const wrapA = a => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;
const soft = (k, dt) => 1 - Math.exp(-dt * k); // the same on a fast and on a slow screen
const aimF = () => Math.PI / 4 + camA;
/* from the stick or the keys to a direction in the world */
const steerX = (ix, iy) => ix * Math.cos(aimF()) - iy * Math.sin(aimF()),
  steerZ = (ix, iy) => -ix * Math.sin(aimF()) - iy * Math.cos(aimF());
/* 0 from above, 1 right behind the walker. Karts, the balloon and the water keep their own feel */
const closeUp = () => (G.ride || RC.on || place1 || PHOTO.on || swims() ? 0 : ss(0.5, 0.24, zoomS));
/* how close you may come: on foot until you fill a third of the picture, the balloon needs more room */
const ZMAX = 1.55,
  zoomMin = () => (PHOTO.on ? 0.17 : G.ride === 'ship' ? 0.36 : G.ride ? 0.24 : swims() ? 0.28 : 0.19);
function aim(dt) {
  const chase = RC.on && VIEW.race && !place1;
  // in equal steps for the eye: from far and from near it takes the same time
  zoomS *= (Math.max(zoomMin(), zoomU) / zoomS) ** soft(calm ? 14 : 7, dt);
  if (turnTo !== null && !chase) {
    camA += wrapA(turnTo - camA) * soft(7, dt);
    if (Math.abs(wrapA(turnTo - camA)) < 0.01) turnTo = null;
  }
  if (chase) camA += wrapA(P.dir + Math.PI * 0.75 - camA) * soft(RC.cd > 0 ? 9 : 2.6, dt);
  const low = ss(0.95, 0.34, zoomS),
    e =
      place1 || dressing || !play || PHOTO.on === 1
        ? PHOTO.on
          ? PHOTO.e
          : 0.79
        : chase
          ? 0.36
          : 0.79 - 0.6 * low + tiltU * ss(0.6, 1, low);
  if (low < 0.5) tiltU *= 1 - soft(3, dt);
  camE += ((play && !PHOTO.on && !IN && swims() ? Math.max(e, 0.68) : e) - camE) * soft(5, dt);
  CD.set(...toCam(camE + liftU));
}
/* from the walker to the camera, for a height */
const toCam = e => [Math.sin(aimF()) * Math.cos(e), Math.sin(e), Math.cos(aimF()) * Math.cos(e)];

/* ---------- the walker in the picture ---------- */
const lookV = V();
/* a spring without swing: it starts gently, and it never runs past. Gives back the new place and the new speed */
function spring(at1, v, to, time, dt) {
  const w = 2 / time,
    x = w * dt,
    q = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x),
    d = at1 - to,
    u = (v + w * d) * dt;
  return [to + (d + u) * q, (v - w * u) * q];
}
const springL = (k, to, time, dt) => ([look[k], lookV[k]] = spring(look[k], lookV[k], to, time, dt));
function follow(dt) {
  const c = closeUp(),
    lead = G.ride ? 0.3 : 0.12 - 0.02 * c;
  A.copy(P.p).addScaledVector(P.v, lead);
  if (look.distanceToSquared(P.p) > 900) {
    look.copy(P.p); // a journey, not a step
    lookV.set(0, 0, 0);
  }
  const s = G.ride ? 0.3 : 0.25 - 0.09 * c;
  springL('x', A.x, s, dt);
  springL('z', A.z, s, dt);
  // stairs, crates and waves: up and down it takes its time, so the picture does not shake
  springL('y', P.p.y, G.ride ? 0.3 : 0.25 + 0.05 * c, dt);
}

/* ---------- a free place for the camera ---------- */
let camC = 200, // how far it can go before something stands in the way
  camV = 0,
  camW = 0, // it waits a moment before it goes back
  liftU = 0, // or it looks over what stands there
  liftV = 0,
  liftTo = 0,
  leafy = false, // only leaves are in the way
  liftT = 0,
  overU = false,
  gyU = 0,
  gyV = 0;
const SHOULD = 1.4; // it looks at the shoulders
/* how far the way is free from the walker to the camera */
function freeWay(dx, dy, dz, want) {
  leafy = false;
  const step1 = want > 30 ? 0.7 : 0.4,
    r = 0.4;
  for (let s = 0.5; s < want; s += step1) {
    const x = look.x + dx * s,
      z = look.z + dz * s,
      y = look.y + SHOULD + dy * s;
    if (y < height(x, z) + 0.35) return s - step1;
    const h = boxHit(x, z, r);
    if (!h) continue;
    const b = at(Math.round(h[0] / TS), Math.round(h[1] / TS)),
      top = b && Math.abs(b.x - h[0]) < 0.1 ? b.y + (b.top || 5) : height(h[0], h[1]) + (h[0] || h[1] ? 5 : 1);
    if (y < top + 0.3) return s - step1;
  }
  // a tree is in the way only where the camera itself would hang in the leaves
  let to = want;
  leafy = true;
  for (let i = 0; i < 3; i++) {
    const n = near(look.x + dx * to, look.z + dz * to, 2.3, n => n.kind === 'tree' && alive(n, 0));
    if (!n) break;
    const q = Math.hypot(look.x + dx * to - n.x, look.z + dz * to - n.z),
      y = look.y + SHOULD + dy * to - n.y,
      R1 = y < 1.2 * n.s ? 0.7 : y < 6.5 * n.s ? 1.9 * n.s : 0;
    if (q >= R1) break;
    // back along the way until it is out of the leaves
    const fx = look.x - n.x,
      fz = look.z - n.z,
      l = Math.hypot(dx, dz) || 1,
      m = -(fx * dx + fz * dz) / l,
      o = fx * fx + fz * fz - m * m,
      s = (m - Math.sqrt(Math.max(0, R1 * R1 - o))) / l - 0.2;
    if (s < 2) break; // you stand under it yourself: then the leaves make room
    to = s;
  }
  return to;
}
/* is this place outside of every house, or above its roof? */
function openAir(dx, dy, dz, s) {
  const x = look.x + dx * s,
    z = look.z + dz * s,
    y = look.y + SHOULD + dy * s,
    h = boxHit(x, z, 0.5);
  if (!h) return true;
  const b = at(Math.round(h[0] / TS), Math.round(h[1] / TS));
  return y > (b && Math.abs(b.x - h[0]) < 0.1 ? b.y + (b.top || 5) : height(h[0], h[1]) + 5) + 0.4;
}
const LIFTS = [0, 0.18, 0.36, 0.55, 0.75, 0.95];
/* looks for the lowest view that is free. Is there none, because you stand close to a wall, then it looks over the house,
   and the wall between you and the camera opens, as it does from above */
function findView(want) {
  const good = Math.min(want, G.ride ? 13 : 5) + (overU ? 1.2 : 0); // it does not change its mind at every step
  for (const l of LIFTS.slice(0, 4))
    if (freeWay(...toCam(camE + l), good) >= good - 0.5) {
      overU = false;
      return l;
    }
  const over = LIFTS.find(l => l > 0.3 && openAir(...toCam(camE + l), want));
  overU = over !== undefined;
  return over ?? 0.36; // between towers: as close as it gets, from a little above
}
/* how far the camera may stand: between the houses and the trees */
function clearWay(dt, want) {
  let to = 200;
  if (camE < 0.6 && !PHOTO.on) {
    if ((liftT -= dt) <= 0) {
      liftT = 0.12;
      liftTo = findView(want);
    }
    const s = overU ? 200 : freeWay(CD.x, CD.y, CD.z, want);
    if (s < want - 0.3) to = Math.max(G.ride ? 6.5 : 2.6, s);
  } else {
    liftTo = 0;
    overU = false;
  }
  [liftU, liftV] = spring(liftU, liftV, liftTo, liftTo > liftU ? (overU ? 0.26 : 0.4) : 0.9, dt);
  if (to < camC) {
    // from where it stands now, not from somewhere behind it
    if (camC > want) {
      camC = want;
      camV = 0;
    }
    [camC, camV] = spring(camC, camV, to, leafy ? 0.4 : 0.18, dt);
    camW = 0.35;
  } else if (camC < want && (camW -= dt) <= 0) [camC, camV] = spring(camC, camV, Math.min(to, want + 0.1), 0.7, dt);
  if (to > want && camC > want - 0.02) camC = 200; // free again: from here on only the zoom counts
  return Math.min(want, camC);
}
/* keeps the camera above the hills: softly, and only close to the ground at once */
function overGround(dt) {
  const y = cam.position.y,
    g = Math.max(-0.9, height(cam.position.x, cam.position.z)) + 1.7 - 0.8 * closeUp();
  [gyU, gyV] = spring(gyU, gyV, Math.max(0, g + 0.25 - y), g - y > gyU ? 0.12 : 0.6, dt);
  gyU = Math.max(gyU, g - 1 - y, 0);
  cam.position.y = y + gyU;
}
/* how close things may be before they are cut: less when the camera stands right behind you */
function nearCut() {
  const d = Math.max(0.35, Math.min(4, cam.position.distanceTo(look) * 0.2));
  if (Math.abs(d - cam.near) < 0.08) return;
  cam.near = d;
  cam.updateProjectionMatrix();
}
function nextView() {
  VIEW.want = (VIEW.want + 1) % 3;
  zoomU = [0.62, 1, 0.3][VIEW.want];
  tiltU = 0;
  say(
    ['Closer', 'From above', 'Street view'][VIEW.want],
    touch ? 'Two fingers turn and zoom.' : 'Q or the right mouse button turns, the wheel zooms.',
    2.4,
  );
}
$('eye').onclick = () => {
  nextView();
  document.activeElement?.blur();
};
