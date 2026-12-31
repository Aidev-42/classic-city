/* ================= What you can do on foot: jump, roll, swim, carry, throw, kick, dance ================= */
Object.assign(P, {
  gy: 0,
  land: 0,
  roll: -1,
  mom: 0,
  stag: 0,
  act: '',
  aT: 0,
  an: 0,
  hold: null,
  tw: null,
  late: 0,
  look: 0,
  tn: 0,
  wade: 0,
  vh: 0,
  fall: 0,
});
const JUMP = 7.9,
  DIVE = 1.7, // how long you stay under water
  ROLL = 0.46,
  SWIMY = -1.95; // how deep your feet hang while you swim
/* ---------- sounds of the body: short noise through a filter ---------- */
let noiseB = null;
function rustle(f, v, d = 0.09, q = 0.8) {
  if (!sound || !ac || !gain || v < 0.002) return;
  if (!noiseB) {
    noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const a = noiseB.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource(),
    b = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = noiseB;
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  g.gain.setValueAtTime(v, now());
  g.gain.exponentialRampToValueAtTime(0.0001, now() + d);
  s.connect(b).connect(g).connect(gain);
  s.start(now(), Math.random() * 0.8, d + 0.02);
}

/* ---------- rings on the water ---------- */
const RGN = 48,
  rings = [],
  ringI = new T.InstancedMesh(
    new T.RingGeometry(0.86, 1, 44).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
    RGN,
  );
ringI.frustumCulled = false;
ringI.renderOrder = 3;
ringI.count = 0;
for (let i = 0; i < RGN; i++) ringI.setColorAt(i, col.set('#000'));
scene.add(ringI);
let ringN = 0;
const ripple = (x, z, r = 1.6, a = 1, y = -0.94) => {
  rings[ringN++ % RGN] = { x, y, z, r, a, l: 1 };
};
function drawRings(dt) {
  let n = 0;
  for (const o of rings) {
    if (!o || o.l <= 0) continue;
    o.l -= dt / (0.7 + o.r * 0.35);
    if (o.l <= 0) continue;
    const s = o.r * (1 - o.l * o.l * 0.88),
      c = o.l * o.a * 0.2 * (1 - 0.65 * mix);
    M.compose(A.set(o.x, o.y, o.z), Q.identity(), V(s, 1, s));
    ringI.setMatrixAt(n, M);
    ringI.setColorAt(n++, col.setRGB(c * 0.85, c, c * 1.05));
  }
  ringI.count = n;
  if (n) ringI.instanceMatrix.needsUpdate = ringI.instanceColor.needsUpdate = true;
}
/* ---------- a soft shadow right under everybody: it tells how high you are when you jump ---------- */
const BLN = 160,
  blobM = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.MultiplyBlending,
    premultipliedAlpha: true,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    // the second column of the matrix is free, because the plane is flat: how dark, and round (0) or like the floor of a car (1)
    vertexShader:
      'varying vec2 u;varying vec2 k;void main(){u=uv-.5;k=vec2(length(instanceMatrix[1].yz),instanceMatrix[1].x);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position.x,0.,position.z,1.);}',
    fragmentShader:
      'varying vec2 u;varying vec2 k;void main(){vec2 q=max(abs(u)-vec2(.27,.33),0.);float a=mix(smoothstep(.5,.06,length(u)),smoothstep(.2,.0,length(q)),step(.001,k.y));gl_FragColor=vec4(1.-min(.86,pow(a,1.35)*k.x*.80)*vec3(1.,.985,.95),1.);}',
  }),
  blobG = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  blobI = new T.InstancedMesh(blobG, blobM, BLN);
blobI.frustumCulled = false;
blobI.renderOrder = 1;
blobI.count = 0;
scene.add(blobI);
let blobN = 0;
const blob = (x, y, z, r, hard = 1) => {
  if (blobN >= BLN) return;
  const g = Math.max(ground(x, z), topAt(x, z, y)),
    h = Math.max(0, y - g);
  if (g < -1.02 || h > 6) return;
  const s = r * (1 + h * 0.25);
  M.compose(A.set(x, g + 0.035, z), Q.identity(), V(s, Math.max(0.01, hard * (1 - h / 6) ** 2), s));
  blobI.setMatrixAt(blobN++, M);
};
/* the same with a direction: long and narrow, for feet and for cars. w and l are the sizes, dir the way it looks */
const blobL = (x, y, z, dir, w, l, hard, box) => {
  if (blobN >= BLN) return;
  const g = Math.max(ground(x, z), topAt(x, z, y)),
    h = Math.max(0, y - g);
  if (g < -1.02 || h > 3) return;
  M.compose(A.set(x, g + 0.036, z), Q.setFromEuler(E.set(0, dir, 0)), V(w, Math.max(0.01, hard * (1 - h / 3) ** 2), l));
  if (box) M.elements[4] = 0.01;
  blobI.setMatrixAt(blobN++, M);
};
/* on High every foot has its own small shadow. It gets lighter when the foot is in the air */
function footShade(g, dir) {
  if (!g.legs || U.uQ.value < 2) return;
  for (const l of g.legs) {
    const e = l.foot.matrixWorld.elements,
      s = Math.sin(dir) * 0.06,
      c = Math.cos(dir) * 0.06;
    blobL(e[12] + s, Math.max(0, e[13] - 0.15), e[14] + c, dir, 0.4, 0.62, 1.15);
  }
}
/* ---------- trees, rocks and crystals stand in the ground and not on it: High and Ultra ---------- */
const RTN = 150,
  rootI = new T.InstancedMesh(blobG, blobM, RTN),
  ROOTR = { tree: 2.3, rock: 3.7, gem: 3.3, scrap: 4.2 };
rootI.frustumCulled = false;
rootI.renderOrder = 1;
rootI.count = 0;
scene.add(rootI);
const UP0 = V(0, 1, 0),
  N0 = V();
/* only when the camera has moved on, together with the trees: see gather */
function rootShade() {
  let n = 0;
  if (U.uQ.value > 1)
    for (const q of nodes) {
      if (n >= RTN) break;
      if (Math.abs(q.x - nsX) > 44 || Math.abs(q.z - nsZ) > 44 || q.dead || !alive(q, 0) || q.y < -0.9) continue;
      const s = ROOTR[q.kind] * q.s;
      // on a slope the shade lies on the slope
      N0.set(height(q.x - 1, q.z) - height(q.x + 1, q.z), 2, height(q.x, q.z - 1) - height(q.x, q.z + 1)).normalize();
      M.compose(A.set(q.x, height(q.x, q.z) + 0.05, q.z), Q.setFromUnitVectors(UP0, N0), V(s, 1, s));
      M.elements[4] = M.elements[6] = 0;
      M.elements[5] = q.kind === 'tree' ? 0.8 : 0.62;
      rootI.setMatrixAt(n++, M);
    }
  rootI.count = n;
  rootI.instanceMatrix.needsUpdate = true;
}
/* a car is dark underneath, most of all where the tyres stand */
function carShade(m, r) {
  if (r !== 'kart' && r !== 'truck') return;
  if (U.uQ.value > 1)
    blobL(m.position.x, m.position.y, m.position.z, m.rotation.y, r === 'truck' ? 3.6 : 2.5, r === 'truck' ? 6.4 : 3.9, 1.05, 1);
  else blob(m.position.x, m.position.y, m.position.z, r === 'truck' ? 4.4 : 2.7, 0.75);
  for (const w of m.children)
    if (w.name[0] === 'w') {
      A.copy(w.position).applyQuaternion(m.quaternion).add(m.position);
      blob(A.x, A.y - w.position.y, A.z, r === 'truck' ? 1.15 : 0.85, 0.95);
    }
}
function drawBlobs() {
  if (play && G.ride) carShade(veh[G.ride], G.ride);
  for (const a of AV.values()) if (a.v && a.r) carShade(a.v[0], a.r);
  if (play && !SIT && !G.ride) {
    blob(P.p.x, P.p.y, P.p.z, 1.15, U.uQ.value > 1 ? 0.8 : 1);
    footShade(hero, P.dir);
  }
  for (const a of AV.values())
    if (a.g.visible && !a.r) {
      blob(a.p.x, a.p.y, a.p.z, 1.15);
      if (Math.hypot(a.p.x - look.x, a.p.z - look.z) < 24) footShade(a.g, a.dir);
    }
  for (let i = 0; i < crowdN; i++) blob(folk[i].p.x, Math.max(0, height(folk[i].p.x, folk[i].p.z)), folk[i].p.z, 1.05);
  // the snail, and the bull with his four hooves
  if (play && pet?.visible) blobL(pet.position.x, pet.position.y, pet.position.z, pet.rotation.y, 0.62, 1.35, 1.05);
  if (bull?.visible && !HERE.k) bullShade();
  for (const b of bodies) if (!b.held) blob(b.p.x, b.p.y - b.K.r, b.p.z, b.K.r * (b.K.round ? 2.3 : 3.1), 0.9);
  blobI.count = blobN;
  blobI.instanceMatrix.needsUpdate = true;
  blobN = 0;
}
/* drops thrown up by something that hits the water */
function splash(x, z, k = 1) {
  for (let i = 0; i < 4; i++) ripple(x + rand(-0.4, 0.4) * k, z + rand(-0.4, 0.4) * k, (1.2 + i * 0.9) * k, 1);
  dropFx(x, z, k, 30 * k, 4);
  for (let i = 0; i < 4; i++)
    puff(
      x + rand(-0.4, 0.4) * k,
      -0.85,
      z + rand(-0.4, 0.4) * k,
      rand(-1, 1) * k,
      1.4 * k,
      rand(-1, 1) * k,
      0.7 * k,
      '#e4f2f5',
      0.32,
      0.6,
      -3,
    );
  playSound('splash', A.set(x, 0, z), Math.min(1.3, 0.4 + 0.6 * k), k > 1.3 ? 0.8 : 1.05);
}

/* ---------- footprints: they need no work once they are made, the shader lets them fade ---------- */
const PRN = touch ? 90 : 260;
let printN = 0;
const prints = (() => {
  const g = new T.InstancedBufferGeometry(),
    p = new T.PlaneGeometry(0.38, 0.56).rotateX(-Math.PI / 2);
  g.index = p.index;
  g.attributes.position = p.attributes.position;
  g.attributes.uv = p.attributes.uv;
  const o = new T.InstancedBufferAttribute(new Float32Array(PRN * 4), 4),
    k = new T.InstancedBufferAttribute(new Float32Array(PRN * 4), 4);
  o.setUsage(T.DynamicDrawUsage);
  k.setUsage(T.DynamicDrawUsage);
  g.setAttribute('o', o);
  g.setAttribute('k', k);
  g.instanceCount = PRN;
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.MultiplyBlending,
      premultipliedAlpha: true,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms: { uT: U.uT },
      vertexShader:
        'attribute vec4 o,k;uniform float uT;varying vec2 u;varying float f;varying vec3 c;void main(){u=uv;float a=uT-k.w;f=k.w>0.?max(0.,1.-a/26.):0.;c=k.xyz;float s=sin(o.w),e=cos(o.w);vec3 p=position;vec3 q=vec3(o.x+p.x*e+p.z*s,o.y+.03,o.z-p.x*s+p.z*e);gl_Position=f>0.?projectionMatrix*viewMatrix*vec4(q,1.):vec4(2.,2.,2.,1.);}',
      fragmentShader:
        'varying vec2 u;varying float f;varying vec3 c;void main(){vec2 p=u-.5;float a=smoothstep(.5,.32,length((p-vec2(0.,-.13))*vec2(2.7,1.55))),b=smoothstep(.5,.30,length((p-vec2(0.,.27))*vec2(3.3,2.5)));gl_FragColor=vec4(mix(vec3(1.),c,max(a,b)*f),1.);}',
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  scene.add(m);
  return m;
})();
function print1(x, z, dir, s) {
  const n = printN++ % PRN,
    { o, k } = prints.geometry.attributes,
    sn = F.b.n === 'Snowfield',
    q = 1 - s;
  o.setXYZW(n, x, ground(x, z), z, dir);
  sn ? k.setXYZW(n, q * 0.86, q * 0.95, Math.min(1, q * 1.1), t) : k.setXYZW(n, q, q * 0.97, q * 0.92, t);
  o.needsUpdate = k.needsUpdate = true;
}
const wipePrints = () => {
  prints.geometry.attributes.k.array.fill(0);
  prints.geometry.attributes.k.needsUpdate = true;
  rings.length = 0;
};
/* one step on the ground: what it leaves behind and how it sounds */
function footfall(x, z, dir, side, f, v, me) {
  const px = x + Math.sin(dir) * f + Math.cos(dir) * side,
    pz = z + Math.cos(dir) * f - Math.sin(dir) * side,
    h = height(px, pz),
    s = surf(px, pz),
    n = F.b.n,
    vol = (me ? 1 : 0.35) * Math.min(1, 0.35 + v * 0.07);
  if (h < -0.98) {
    ripple(px, pz, 1.1, 0.9);
    if (v > 3) dropFx(px, pz, 0.6, 4, 2.4);
    if (me) rustle(1100, 0.05 * vol, 0.16, 0.5);
    else playSound('splash', A.set(px, 0, pz), 0.16, 1.5);
    return;
  }
  const soft = s.mark
    ? n === 'Snowfield'
      ? 0.34
      : h < -0.3 || n === 'Desert'
        ? 0.3
        : n === 'Ashland'
          ? 0.3
          : roadD(px, pz) < 2.6
            ? 0.2
            : 0.08 + U.uWt.value * 0.16
    : 0;
  if (soft > 0.05) print1(px, pz, dir, soft);
  if (U.uWt.value > 0.35 && s.mark && Math.random() < 0.5) ripple(px, pz, 0.6, 0.5, Math.max(0, h) + 0.03);
  if (s.k && v > 6.5 && U.uWt.value < 0.3) stepFx(px, Math.max(h, -0.9), pz, s.k, dir);
  if (!me) playSound('step', A.set(px, h, pz), 0.5 * vol + 0.15);
  if (me) {
    if (!s.k) rustle(420, 0.05 * vol, 0.05, 1.6);
    else rustle(n === 'Snowfield' ? 2600 : soft > 0.18 ? 700 : 1500, 0.034 * vol, n === 'Snowfield' ? 0.13 : 0.08, 0.7);
  }
}

/* what others do is seen and heard from where they stand: blows on trees and rocks, a boost, a jump into the water */
const BLOW = { wood: 'chop', stone: 'mine', crystal: 'crystal', chips: 'clank' };
function peerFx(a, d, dt) {
  const far = Math.hypot(a.p.x - EAR.x, a.p.z - EAR.z);
  if (far > 70) return;
  if (a.r) {
    const fast = a.r !== 'ship' && a.sp > RIDE[a.r].sp * 1.34;
    if (fast && !a.fast) playSound('boost', a.p);
    a.fast = fast;
    if (fast) boostFx(a.p, a.dir, a.sp, dt);
    return;
  }
  const wet = a.p.y < SWIMY + 0.6 && height(a.p.x, a.p.z) < SWIMY + 0.2;
  if (wet && a.wet === false) splash(a.p.x, a.p.z, 1);
  a.wet = wet;
  if (!(Array.isArray(d.a) && d.a[1] === 'chop')) return void (a.hitT = 0.1);
  if ((a.hitT = (a.hitT ?? 0.1) - dt) > 0) return;
  a.hitT = 0.32;
  const n = near(
    a.p.x,
    a.p.z,
    3.2,
    n => n.kind !== undefined && (d.a[2] !== 'axe' || n.kind === 'tree') && (d.a[2] !== 'pick' || n.kind !== 'tree'),
  );
  if (!n) return;
  const k = KIND[n.kind],
    l = Math.hypot(a.p.x - n.x, a.p.z - n.z) || 1;
  hitFx(k, n.x, n.y + 1.1, n.z, (a.p.x - n.x) / l, (a.p.z - n.z) / l);
  playSound(BLOW[k], n, 0.8);
}

/* ---------- getting around ---------- */
const swims = () => !G.ride && !IN && P.p.y < SWIMY + 0.35 && height(P.p.x, P.p.z) < SWIMY + 0.2;
/* On foot you can go into the water. Without a bridge the river is too strong to cross */
let curT = 0;
function canSwim(x, z, px, pz) {
  if (G.ride || RC.on) return false;
  const h = height(x, z);
  if (h >= -0.75 || Math.pow(x ** 6 + z ** 6, 1 / 6) > 160) return false;
  if (height(px, pz) > 1.2) return false; // nobody jumps off a cliff
  if (!brOpen() && (x - riverX(z)) * (px - riverX(pz)) <= 0) {
    if (Date.now() > curT) {
      curT = Date.now() + 6000;
      nope('The current is too strong here', 'Build the bridge to get to the other side.', 3);
    }
    return false;
  }
  return true;
}
const topAt = (x, z, y) => {
  let m = -99;
  for (const b of bodies)
    if (b.sleep && b.k === 'crate' && !b.held && Math.abs(b.p.x - x) < 0.62 && Math.abs(b.p.z - z) < 0.62) {
      const q = b.p.y + 0.44;
      if (q > m && q < y + 0.32) m = q;
    }
  return m;
};
/* one button: jump, roll out of the air, or a strong stroke in the water */
function jump() {
  if (P.stun > 0 || P.roll >= 0) return;
  SIT = null;
  gesture('');
  if (swims()) {
    if (P.cd > 0) return;
    // head down and under: you glide a long way, and then you need air
    P.cd = 2.3;
    P.dive = DIVE;
    P.v.x += Math.sin(P.dir) * 3.4;
    P.v.z += Math.cos(P.dir) * 3.4;
    return splash(P.p.x, P.p.z, 0.8);
  }
  if (P.air < 0.1 || P.fall < 0.1) {
    P.vy = JUMP;
    P.air = 0.11;
    P.fall = 1;
    P.p.y += 0.02;
    rustle(500, 0.05, 0.12);
    tone(190, 0.12, 'sine', 0.05, 0, 330);
    const s = surf(P.p.x, P.p.z);
    if (s.k) for (let i = 0; i < 4; i++) puff(P.p.x, P.p.y + 0.1, P.p.z, rand(-1.3, 1.3), 0.4, rand(-1.3, 1.3), 0.5, s.k, 0.28, 0.6);
    return;
  }
  if (P.hold || P.cd > 0) return;
  // in the air: dive forward
  P.cd = 0.5;
  P.roll = 0;
  P.vy = Math.max(P.vy, 1.5);
  sfx.dash();
}
/* walking, with weight: you gain speed over a second and lean into it */
function walk(dt, wx, wz, m, sp) {
  const v0 = Math.hypot(P.v.x, P.v.z),
    sw = swims(),
    h = height(P.p.x, P.p.z);
  P.stag = Math.max(0, P.stag - dt);
  if (P.roll >= 0) {
    P.roll += dt / ROLL;
    const q = 12.8 * (1 - 0.35 * P.roll);
    P.v.set(Math.sin(P.dir) * q, 0, Math.cos(P.dir) * q);
    if (P.roll >= 1) P.roll = -1;
    P.lean = 0;
    return;
  }
  if (m > 0.2 && P.act && P.act !== 'chop' && ACTS[P.act]?.[0] > 90) gesture('');
  if ((P.act === 'grab' || P.act === 'boot') && P.air < 0.05) m *= 0.25;
  if (P.stag > 0) m *= 0.4;
  const along = v0 > 0.5 ? (P.v.x * wx + P.v.z * wz) / v0 : 0;
  P.mom = m > 0.7 && along > 0.5 && !sw ? Math.min(1, P.mom + dt / 1.1) : Math.max(0, P.mom - dt * 3);
  P.wade = Math.max(0, Math.min(1, (-0.95 - h) / 1));
  if (sw) return paddle(dt, wx, wz, m);
  P.dive = 0;
  // right behind you every step looks larger: slower there, with more grip, and a stop is a stop
  const c = closeUp(),
    to = sp * (0.86 + 0.24 * P.mom) * (P.hold ? 0.78 : 1) * (1 - 0.45 * P.wade) * (1 - 0.36 * c),
    back = along < -0.2 ? 5 * c : 0, // turning round
    grip1 = P.air > 0.05 ? 2.4 : m > 0.1 ? 9 + 4 * c + back : 12 + 7 * c;
  P.v.x += (wx * to * Math.min(1, m * 1.15) - P.v.x) * soft(grip1, dt);
  P.v.z += (wz * to * Math.min(1, m * 1.15) - P.v.z) * soft(grip1, dt);
  if (P.air > 0.15) {
    // in the air the wind has a hand on you
    P.v.x += WIND.x * dt * 0.22;
    P.v.z += WIND.z * dt * 0.22;
  }
  let turn = 0;
  if (m > 0.1) {
    turn = wrapA(Math.atan2(wx, wz) - P.dir);
    P.dir += turn * soft(P.air > 0.05 ? 5 : 13 + 3 * c, dt);
  } else if (P.act === 'chop' && P.tn) P.dir += wrapA(P.tn[0] - P.dir) * Math.min(1, dt * 12);
  P.lean += (turn - P.lean) * Math.min(1, dt * 12);
  P.acc = (Math.hypot(P.v.x, P.v.z) - v0) / Math.max(dt, 1e-3);
}
/* swimming: every pull of an arm pushes you, and between two pulls the water slows you down */
function paddle(dt, wx, wz, m) {
  const [cx, cz] = current(P.p.x, P.p.z);
  let x = P.v.x - cx, // the speed through the water, not over the ground
    z = P.v.z - cz;
  const v = Math.hypot(x, z),
    ph = (hero.A?.ph || 0) * 12.566,
    pull = Math.max(0, Math.sin(ph + 0.5)) ** 0.7,
    under = P.dive > 0;
  let turn = 0;
  if (m > 0.1) {
    turn = wrapA(Math.atan2(wx, wz) - P.dir);
    P.dir += turn * Math.min(1, dt * (under ? 2 : 2.9));
  }
  P.lean += (turn - P.lean) * Math.min(1, dt * 7);
  if (under) {
    P.dive -= dt;
    const u = 5.2 + 1.4 * Math.sin(t * 9);
    x += Math.sin(P.dir) * u * dt;
    z += Math.cos(P.dir) * u * dt;
    if (Math.random() < dt * 14)
      mote(
        BIT.drop,
        P.p.x + rand(-0.2, 0.2),
        P.p.y + 0.7,
        P.p.z + rand(-0.2, 0.2),
        rand(-0.3, 0.3),
        0.6,
        rand(-0.3, 0.3),
        rand(0.05, 0.12),
        '#eaf7fb',
        0.8,
        0.7,
        18,
      );
    if (P.dive <= 0) splash(P.p.x + Math.sin(P.dir) * 0.8, P.p.z + Math.cos(P.dir) * 0.8, 0.6);
  } else if (m > 0.1) {
    const k = (3.6 + 13 * pull) * m * Math.max(0.25, Math.cos(Math.min(1.5, Math.abs(turn))));
    x += Math.sin(P.dir) * k * dt;
    z += Math.cos(P.dir) * k * dt;
  }
  // water pushes back with the square of the speed, and more when you lie across
  const q = Math.exp(-dt * (0.5 + v * (under ? 0.2 : 0.42)));
  P.v.x = x * q + cx;
  P.v.z = z * q + cz;
  P.acc = 0;
  P.wetT = 2.4;
}
/* a hand goes into the water, a leg kicks it up. k tells which */
function strokeFx(x, z, dir, k, v) {
  const s = Math.sin(dir),
    c = Math.cos(dir),
    o = k === 2 ? 0 : k ? 0.26 : -0.26,
    f = k === 2 ? -0.75 : 1.05,
    X = x + s * f + c * o,
    Z = z + c * f - s * o;
  dropFx(X, Z, 0.45, k === 2 ? 3 : 6, 2.2);
  if (k !== 2) ripple(X, Z, 1.1, 0.7);
  else if (Math.random() < 0.5) puff(X, -0.93, Z, -s * 0.6, 0.5, -c * 0.6, 0.4, '#eef7f9', 0.3, 0.45);
}
/* up and down on foot */
function climb(dt, g0) {
  const h = height(P.p.x, P.p.z),
    wet = h < SWIMY && !onBridge(P.p.x, P.p.z),
    v = Math.hypot(P.v.x, P.v.z),
    g = Math.max(
      wet
        ? P.dive > 0
          ? Math.max(h + 0.3, SWIMY - 1.15 * Math.sin(Math.PI * Math.min(1, (P.dive / DIVE) * 1.08)) ** 0.6)
          : SWIMY - (v > 0.8 ? 0.16 : 0.5) + 0.055 * Math.sin(t * 1.9 + P.p.x * 0.4) + 0.03 * Math.sin(t * 3.1)
        : g0,
      topAt(P.p.x, P.p.z, P.p.y),
    );
  P.land = 0;
  if (Math.abs(g - P.gy) > 4) P.p.y = g; // a journey
  if (P.air > 0 || P.gy - g > (wet ? 1.2 : 0.42)) {
    if (!P.air) {
      P.vy = 0;
      P.fall = P.gy - g > 0.42 ? 0 : 1;
      P.late = 0.1;
    }
    P.air += dt;
    P.vy -= GRAV * (P.vy < 0 ? FALL : 1) * dt;
    P.vy *= Math.exp(-dt * 0.0016 * P.vy * P.vy); // air: nobody falls faster than about 25 metres a second
    P.p.y += P.vy * dt;
    if (P.p.y <= g + (wet ? 0.7 : 0) && P.vy <= 0) {
      if (wet || h < -1) {
        splash(P.p.x, P.p.z, Math.min(1.8, 0.5 - P.vy * 0.12));
        P.vy *= 0.2;
      } else {
        P.p.y = g;
        P.land = -P.vy;
        rustle(300, Math.min(0.12, -P.vy * 0.011), 0.12);
        const s = surf(P.p.x, P.p.z);
        if (s.k && P.vy < -5)
          for (let i = 0; i < 6; i++) {
            const a = i * 1.05;
            puff(
              P.p.x + Math.cos(a) * 0.3,
              g + 0.1,
              P.p.z + Math.sin(a) * 0.3,
              Math.cos(a) * 2,
              0.35,
              Math.sin(a) * 2,
              0.55,
              s.k,
              0.32,
              0.65,
            );
          }
      }
      P.air = 0;
      P.fall = 0;
      P.vy = 0;
    }
  } else P.p.y += (g - P.p.y) * Math.min(1, dt * (wet ? 5 : g > P.gy + 0.3 ? 12 : 22));
  P.gy = g;
  if (wet && P.air === 0) {
    P.rp = (P.rp || 0) - dt * (0.8 + v * 0.45);
    if (P.rp <= 0) {
      P.rp = 1;
      ripple(P.p.x + Math.sin(P.dir) * 0.6, P.p.z + Math.cos(P.dir) * 0.6, 1.5 + v * 0.22, 0.8);
      if (v > 2) rustle(800, 0.03, 0.25, 0.5);
    }
  }
}

/* ---------- gestures ---------- */
function gesture(k, chop) {
  if (k && (G.ride || (IN && !chop) || SIT || (swims() && k !== 'hello' && k !== 'help'))) return;
  if (P.act === k && ACTS[k]?.[0] > 90) k = ''; // the same button ends it
  if (!k && !P.act) return;
  P.act = k;
  P.aT = 0;
  P.an = (P.an + 1) % 1000;
  if (k && k !== 'chop') wave(true);
}
const actTick = dt => {
  if (!P.act) return;
  P.aT += dt;
  if (P.aT > ACTS[P.act][0]) P.act = '';
};

/* ---------- carry, throw and kick ---------- */
const nearB = (r, f) => {
  let m = null,
    q = r;
  for (const b of bodies) {
    if (b.held || !f(b)) continue;
    const d = Math.hypot(b.p.x - P.p.x, b.p.z - P.p.z);
    if (d < q && Math.abs(b.p.y - P.p.y - 0.4) < 1.3) ((q = d), (m = b));
  }
  // out of a pile, the one on top comes first
  if (m && !m.K.round)
    for (const b of bodies)
      if (!b.held && f(b) && Math.hypot(b.p.x - m.p.x, b.p.z - m.p.z) < 0.5 && b.p.y > m.p.y && b.p.y < P.p.y + 2.1) m = b;
  return m;
};
function grab(b) {
  if (P.hold || G.ride) return;
  P.dir = Math.atan2(b.p.x - P.p.x, b.p.z - P.p.z);
  gesture('grab');
  P.hold = b;
  b.held = true;
  b.sleep = true;
  b.v.set(0, 0, 0);
  bodyD = true;
  wake(b.p.x, b.p.z, 1.4);
  rustle(600, 0.06, 0.12);
}
function letGo(f = 0) {
  const b = P.hold;
  if (!b) return;
  P.hold = null;
  b.held = false;
  b.sleep = false;
  b.still = 0;
  const s = Math.sin(P.dir),
    c = Math.cos(P.dir);
  b.p.set(P.p.x + s * 0.95, P.p.y + (f ? 1.75 : 0.9), P.p.z + c * 0.95);
  b.q.setFromEuler(E.set(0, P.dir, 0));
  b.v.set(P.v.x + s * f, f ? 3.6 + f * 0.16 : 0, P.v.z + c * f);
  if (f) b.w.set(c * 5, rand(-1, 1), -s * 5);
  b.mine = t;
  bodyD = true;
  if (!f) return;
  gesture('toss');
  sfx.dash();
  P.tn2 = (P.tn2 || 0) + 1;
  P.tw = [P.tn2, b.k, ...[b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z].map(v => +v.toFixed(2))];
  wave(true);
}
function shoot(b) {
  const a = Math.atan2(b.p.x - P.p.x, b.p.z - P.p.z);
  P.dir += wrapA(a - P.dir) * 0.6;
  gesture('boot');
  const f = 13 + Math.hypot(P.v.x, P.v.z) * 0.6;
  setTimeout(() => {
    if (!bodies.includes(b) || Math.hypot(b.p.x - P.p.x, b.p.z - P.p.z) > 2.6) return;
    kick(b, Math.sin(P.dir), 0.42, Math.cos(P.dir), f);
    tone(150, 0.12, 'sine', 0.16, 0, 70);
    rustle(400, 0.09, 0.08);
    if (b.shared) {
      BALL.n++;
      BALL.by = 1;
      wave(true);
    }
  }, 170);
}
/* what others throw flies through your world too, and is gone after a while */
function thrown(a, d) {
  if (a.tw === undefined) return void (a.tw = Array.isArray(d) ? num(d[0], 0, 1e6) : 0); // what flew before you came is over
  if (!Array.isArray(d) || d.length !== 8 || !Object.hasOwn(KINDS, d[1]) || d[1] === 'chip') return;
  const n = num(d[0], 0, 1e6);
  if (a.tw === n) return;
  a.tw = n;
  const K1 = d[1];
  if (bodies.filter(b => b.k === K1).length >= KINDS[K1].n) return;
  const b = body(K1, num(d[2], -HALF, HALF), num(d[4], -HALF, HALF), num(d[3], -3, 40), { life: 9 });
  b.sleep = false;
  b.v.set(num(d[5], -25, 25), num(d[6], -25, 25), num(d[7], -25, 25));
  b.w.set(rand(-4, 4), rand(-2, 2), rand(-4, 4));
}
/* something heavy hits you: you lose your balance for a moment, nothing else */
function struck(b, v) {
  if (v < 5.5 || P.stag > 0 || G.ride || t - (b.mine ?? -9) < 0.6 || P.roll >= 0) return;
  P.stag = Math.min(0.7, 0.2 + v * 0.03 * b.K.m);
  if (P.hold) letGo();
  tone(140, 0.12, 'square', 0.06, 0, 60);
}
/* how you look right now */
const HS = {};
function drawHero(dt) {
  const R = G.ride,
    v = Math.hypot(P.v.x, P.v.z),
    sw = swims(),
    seat = seatOf(R);
  HS.v = v;
  HS.seat = seat && seat[2] ? 1 : SIT ? 2 : 0;
  HS.turn = P.turn;
  HS.bike = R === 'hover';
  HS.air = !R && P.air > 0.03 && !sw ? P.vy : undefined;
  HS.gap = P.p.y - P.gy;
  HS.land = R ? 0 : P.land;
  P.land = 0;
  HS.swim = sw;
  HS.dive = sw && P.dive > 0 ? 1 : 0;
  HS.fly = R === 'ship';
  if (HS.fly) HS.v = 0;
  HS.burn = BAL.burn;
  HS.stroke = meStroke;
  if (R && R !== 'ship') feel(P.v.x, P.v.z, P.dir);
  else feel(R ? P.v.x : 0, R ? P.v.z : 0, P.dir);
  HS.wf = FEEL[0];
  HS.ws = FEEL[1];
  // whoever comes out of the water drips for a while
  if (!sw && P.wetT > 0 && !R) {
    P.wetT -= dt;
    if (Math.random() < dt * 9 * P.wetT)
      mote(
        BIT.drop,
        P.p.x + rand(-0.25, 0.25),
        P.p.y + rand(0.4, 1.4),
        P.p.z + rand(-0.25, 0.25),
        0,
        -0.5,
        0,
        0.08,
        '#eaf7fb',
        0.9,
        0.6,
        0,
        P.p.y,
      );
  }
  HS.lean = P.lean;
  HS.acc = Math.max(-14, Math.min(14, P.acc || 0));
  HS.roll = P.roll >= 0 && !R ? P.roll : undefined;
  HS.hold = !!P.hold;
  HS.stag = P.stag;
  HS.act = SK?.fish ? 'fish' : P.act;
  HS.T = SK?.fish ? 1 : P.aT;
  HS.x = R ? undefined : P.p.x; // in the basket of the balloon the feet do not look for the ground
  HS.y = P.p.y;
  HS.z = P.p.z;
  HS.dir = P.dir;
  HS.gr = P.air > 0 ? undefined : footG;
  HS.look = undefined;
  if (v < 1.5 && !R) {
    // the eyes go to whoever or whatever is close
    let q = null,
      m = 6;
    for (const a of AV.values()) {
      const d = Math.hypot(a.p.x - P.p.x, a.p.z - P.p.z);
      if (d < m) ((m = d), (q = a.p));
    }
    if (!q && bodies[0]?.K.round && Math.hypot(bodies[0].p.x - P.p.x, bodies[0].p.z - P.p.z) < 5) q = bodies[0].p;
    if (q) {
      const w = wrapA(Math.atan2(q.x - P.p.x, q.z - P.p.z) - P.dir);
      if (Math.abs(w) < 1.7) HS.look = Math.max(-1.15, Math.min(1.15, w));
    }
  }
  HS.step = meStep;
  hand(hero, SK?.fish ? 'rod' : P.act === 'chop' && P.tn ? P.tn[1] : '');
  carry(hero, P.hold ? P.hold.k : '');
  rig(hero, HS, dt);
}
const footG = (x, z) => Math.max(ground(x, z), topAt(x, z, P.p.y)),
  meStroke = k => strokeFx(P.p.x, P.p.z, P.dir, k, HS.v),
  meStep = (i, f) => footfall(P.p.x, P.p.z, P.dir, i ? 0.09 : -0.09, f, HS.v, true);
/* the others: what they do comes with their place, how they do it is worked out here */
function peerRig(a, d, v, seat, rd, u, dt) {
  const s = (a.s ??= {
      step: (i, f) => Math.hypot(a.p.x - P.p.x, a.p.z - P.p.z) < 30 && footfall(a.p.x, a.p.z, a.dir, i ? 0.09 : -0.09, f, s.v, false),
      stroke: k => Math.hypot(a.p.x - P.p.x, a.p.z - P.p.z) < 40 && strokeFx(a.p.x, a.p.z, a.dir, k, s.v),
    }),
    g = ground(a.p.x, a.p.z),
    vy = (a.p.y - (a.y0 ?? a.p.y)) / Math.max(dt, 0.004);
  a.y0 = a.p.y;
  a.vy = (a.vy || 0) + (vy - (a.vy || 0)) * Math.min(1, dt * 14);
  s.fly = rd === 'ship';
  s.v = s.fly ? 0 : v;
  feel(rd ? Math.sin(a.dir) * v : 0, rd ? Math.cos(a.dir) * v : 0, a.dir);
  s.wf = FEEL[0];
  s.ws = FEEL[1];
  s.seat = seat && seat[2] ? 1 : 0;
  s.bike = rd === 'hover';
  s.turn = Math.max(-1, Math.min(1, u * 3));
  s.lean = u;
  s.swim = !rd && a.p.y < SWIMY + 0.35 && height(a.p.x, a.p.z) < SWIMY + 0.2;
  s.dive = s.swim && a.p.y < SWIMY - 0.6 ? 1 : 0;
  const up = !rd && !s.swim && a.p.y > g + 0.3 && Math.abs(a.vy) > 0.8;
  s.land = !up && s.air !== undefined && s.air < -2 ? -s.air : 0;
  s.air = up ? a.vy : undefined;
  s.gap = a.p.y - g;
  if (d.q && !a.rolls) a.roll = 0;
  a.rolls = !!d.q;
  if (a.roll !== undefined && (a.roll += dt / ROLL) >= 1) a.roll = undefined;
  s.roll = rd ? undefined : a.roll;
  const k = Array.isArray(d.a) && Object.hasOwn(ACTS, d.a[1]) && !rd ? d.a[1] : '';
  if (k !== a.act || (k && k !== 'chop' && d.a[0] !== a.an)) {
    a.act = k;
    a.an = k && d.a[0];
    a.aT = 0;
  }
  a.aT = (a.aT || 0) + dt;
  if (k === 'chop') a.aT %= 0.32;
  s.act = k && a.aT < ACTS[k][0] ? k : '';
  s.T = a.aT;
  s.hold = Object.hasOwn(KINDS, d.h) && !rd;
  s.x = rd ? undefined : a.p.x;
  s.y = a.p.y;
  s.z = a.p.z;
  s.dir = a.dir;
  hand(a.g, k === 'chop' && (d.a[2] === 'axe' || d.a[2] === 'pick') ? d.a[2] : '');
  carry(a.g, s.hold ? d.h : '');
  rig(a.g, s, dt);
  if (s.swim && Math.random() < dt * (0.8 + v * 0.4)) ripple(a.p.x, a.p.z, 1.6 + v * 0.2, 0.8);
}
