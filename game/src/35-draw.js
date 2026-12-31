/* ================= Draw ================= */
const S1 = V(1, 1, 1),
  SF1 = V(1, 1, 1),
  SL = V(),
  look = V(0, 0, 8),
  pj = V();
let crowdN = 0,
  mix = 0,
  camD = 60,
  camZ = 1,
  signMix = -1,
  ltT = 0,
  lmKey = '';
const LTS = [];
const ln2 = (k, i) => LOOK[0][k][i] + (LOOK[1][k][i] - LOOK[0][k][i]) * mix;
const seatOf = r => ({ kart: [-0.42, -0.28, 1], hover: [0.02, -0.3, 1], truck: [0.35, 1.35, 1, 1], ship: [0.12, 0, 0] })[r];
const FOLK = touch ? 40 : 64;
/* The people in the street. Seven kinds of body, each drawn all at once. Every person brings its own four colours
   (skin, hair, top, trousers) and the angles of its joints, and the graphics card bends the arms and legs. */
const CROWD = [],
  CWK = [
    ['shirt', 0, 0],
    ['hoodie', 4, 1],
    ['coat', 2, 0],
    ['vest', 3, 0],
    ['shirt', 5, 0],
    ['hoodie', 0, 2],
    ['coat', 0, 3],
  ],
  CWN = CWK.length;
/* everybody has three bodies: a good one for close by, a light one, and a very light one for when the camera is far away */
const NEARC = 24,
  FARC = 58;
for (let i = 0; i < CWN * 3; i++)
  whenIdle(() => {
    const [top, hair, more] = CWK[i % CWN],
      far = i < CWN,
      [lh, lr, l, la, ls] = i >= CWN * 2 ? [5.6, 4.6, 4.7, 4.8, 5] : far ? [3.3, 2.7, 2.5, 2.7, 2.8] : [1.6, 1.6, 1.5, 1.5, 1.6];
    const f = new Flesh();
    f.slot = 1;
    face(f, '#ffffff', '#ffffff', i, lh);
    handsOn(f, '#ffffff', la);
    // eyes and brows were added with the face: eyes keep their own colour, brows take the hair's
    for (let q = 0; q < f.s.length; q++) f.g[q] = f.s[q] === SF.eye ? 0 : f.s[q] === SF.hair ? 2 : 1;
    f.slot = 2;
    if (more === 1) f.add(mold('hat-cap' + lr, HATS.cap, ...HBOX, 0.0092 * lr), 'cotton', '#d8d2c4', BN.head, { at: headAt });
    else hairOn(f, hair, '#ffffff', lr);
    if (more === 3)
      f.add(mold('beard' + lr, BEARDS.beard, [-0.15, -0.23, -0.06], [0.15, 0.03, 0.16], 0.0075 * lr), 'hair', '#ffffff', BN.head, {
        at: headAt,
      });
    f.slot = 3;
    if (top === 'vest') {
      f.slot = 0;
      topOn(f, 'shirt', '#cfc9ba', 0, l, TOPS.vest[0]);
      f.slot = 3;
    }
    if (top === 'coat') {
      f.slot = 0;
      topOn(f, 'shirt', '#d8d2c4', 0, l, TOPS.coat[0]);
      f.slot = 3;
    }
    topOn(f, top, '#ffffff', 0, l);
    f.slot = 4;
    legsOn(f, '#ffffff', l);
    f.slot = 0;
    shoesOn(f, top === 'coat', ['#d9d4c8', '#3a2a1e', '#23272a', '#6b4a30'][(i % CWN) % 4], '#e4dfd2', ls);
    const g = f.geo(),
      n = f.k,
      jt = new Float32Array(n * 4);
    for (let q = 0; q < n; q++) {
      const w = new Float32Array(14);
      for (let k = 0; k < 4; k++) w[f.j[q * 4 + k]] += f.w[q * 4 + k];
      for (const s of [0, 1]) {
        const a = w[BN.leg + s],
          b = w[BN.knee + s],
          c = w[BN.foot + s],
          d = w[BN.arm + s],
          e = w[BN.elb + s];
        if (a + b + c > Math.max(0.01, jt[q * 4] ? jt[q * 4 + 1] : 0)) jt.set([1 + s, a + b + c, b + c, c], q * 4);
        else if (d + e > 0.01) jt.set([3 + s, d + e, e, 0], q * 4);
      }
    }
    g.setAttribute('jt', new T.BufferAttribute(jt, 4));
    for (const k of ['pa', 'pb', 'pk'])
      g.setAttribute(
        k,
        new T.InstancedBufferAttribute(new Float32Array(FOLK * 4), 4).setUsage(k === 'pk' ? T.StaticDrawUsage : T.DynamicDrawUsage),
      );
    const m = new T.InstancedMesh(g, crowdM, FOLK);
    m.customDepthMaterial = crowdD;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    CROWD[i] = m;
  });
const folk = Array.from({ length: FOLK }, (_, i) => {
  const k = ['#d9a884', '#7d5238', '#b98260', '#e6bd9c', '#5a3826'][(i * 3) % 5],
    hr = ['#2b1b14', '#a3804a', '#5a4a42', '#16181c', '#7a3a22', '#9a958c'][(i * 5 + (i >> 2)) % 6],
    tp = ['#a83f36', '#3f7394', '#c8a45a', '#6b4f86', '#5c8a3c', '#b85a72', '#dedace', '#2f8079', '#34496b', '#a8702c'][(i * 7) % 10],
    tr = ['#2f3f5c', '#3a352e', '#5d666b', '#7a6547', '#22272c'][i % 5];
  // where they are now is where they go on next time, so the colours stay with the person
  return {
    p: V(rand(-6, 6), 0, rand(4, 8)),
    a: rand(0, 6),
    t: null,
    w: 0,
    sp: rand(1.25, 1.9),
    h: rand(0.94, 1.06),
    ck: [k, hr, tp, tr].map(c => parseInt(c.slice(1), 16)),
  };
});
const scafM = std({ color: 0x8a8f91, metalness: 0.6, roughness: 0.5 }),
  SCAF = Array.from({ length: 8 }, () => {
    const g = new T.Group();
    for (const x of [-3, 3])
      for (const z of [-3, 3]) {
        const m = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1, 8).translate(0, 0.5, 0), scafM);
        m.position.set(x, 0, z);
        g.add(m);
      }
    for (let k = 0; k < 3; k++)
      for (const [x, z, w, d] of [
        [0, -3, 6, 0.12],
        [0, 3, 6, 0.12],
        [-3, 0, 0.12, 6],
        [3, 0, 0.12, 6],
      ]) {
        const m = new T.Mesh(new T.BoxGeometry(w, 0.12, d), scafM);
        m.position.set(x, (k + 1) / 3, z);
        m.scale.y = 0.12;
        g.add(m);
      }
    g.visible = false;
    scene.add(g);
    return g;
  });
/* the colour that the ground throws back at the houses */
const GROUNDK = { Snowfield: '#c9d2dd', Desert: '#b08a5a', Ashland: '#4c4744', Autumn: '#7d6a3a', Blossom: '#7a7a55' };
const greet = { i: -1, t: 0 };
const SD = V(0, 1, 0),
  WARMW = new Set(['house', 'rows', 'tower', 'shop', 'cafe', 'school', 'clinic', 'gallery', 'hall', 'museum', 'surf', 'store', 'docs']);
function draw(dt) {
  mix += (night - mix) * Math.min(1, dt * 2.5);
  U.uN.value = mix;
  U.uT.value = t;
  weather(dt);
  seasonColors(dt);
  const a = LOOK[0],
    b = LOOK[1],
    lc = (h, k) => h.set(a[k]).lerp(col.set(b[k]), mix),
    ln = k => a[k] + (b[k] - a[k]) * mix,
    dusk = Math.max(0, 1 - Math.abs(mix - 0.45) * 2.6) * 0.75;
  dayNight(SD);
  dayLamp(sun);
  lc(scene.fog.color, 'fog');
  scene.fog.color.lerp(col.set('#d8a27c'), Math.max(dusk * 0.5, DN.gold * 0.42));
  lc(U.uE.value, 'sky')
    .lerp(col.set('#d8b09c'), Math.max(dusk * 0.5, DN.gold * 0.16))
    .multiplyScalar(ln('hi'));
  envI.v = U.uE.value.r * 0.3 + U.uE.value.g * 0.6 + U.uE.value.b * 0.1;
  mOut.uniforms.ex.value = ln('ex') * (1 + 0.1 * DN.gold);
  clockM.emissiveIntensity = 0.8 * mix;
  U.uSc.value.copy(sun.color).multiplyScalar(sun.intensity);
  skyLight();
  U.uSc.value.copy(sun.color).multiplyScalar(sun.intensity);
  skyEnv(mix, WX.cloud, Math.max(dusk, DN.gold * 0.45), GROUNDK[F?.b.n] || '#5f6b3f');
  sea.material.uniforms.fc.value.copy(scene.fog.color);
  seaTick();
  if (signMs.length && Math.abs(mix - signMix) > 0.02) {
    signMix = mix;
    for (let i = signMs.length - 1; i >= 0; i--) {
      const m = signMs[i].deref();
      if (m) m.emissiveIntensity = 0.06 + mix * 0.8;
      else signMs.splice(i, 1);
    }
  }
  if (IN) {
    drawIn(dt);
    return;
  }
  aim(dt);
  if (play) {
    follow(dt);
    const own = place1 || (RC.on && VIEW.race), // here the zoom does not count
      z = own ? 1 : zoomS;
    if (z !== camZ) camB *= camZ / z;
    camZ = z;
    camB += ((place1 ? 68 : own ? 21 / zoom : G.ride === 'ship' ? 86 : G.ride ? 68 : 54) - camB) * soft(2.5, dt);
    camD = camB * z;
  } else {
    const q = t * 0.05;
    look.set(Math.sin(q) * 30, 0, Math.cos(q) * 24 - 6);
    camD = camB = 92;
    camZ = 1;
  }
  $('hud').hidden = dressing || !play || PHOTO.on > 0;
  if (dressing) {
    if (pet) pet.visible = false;
    look.copy(P.p);
    camD = camB += ((W > 900 ? 6.6 : 8) - camB) * soft(7, dt);
    camZ = 1;
    P.dir = Math.PI * 0.25 + Math.sin(t * 0.7) * 0.7;
  }
  cam.position.copy(look).addScaledVector(CD, dressing ? camD : clearWay(dt, camD * zoom));
  if (shake > 0) {
    shake -= dt;
    if (!calm) {
      const k = 0.7 * Math.max(0.2, Math.min(1, camD / 54)); // the same in the picture, near and far
      cam.position.x += Math.sin(t * 91) * shake * k;
      cam.position.y += Math.cos(t * 77) * shake * k;
    }
  }
  {
    // speed opens the view a little
    const w = 30 + (play && G.ride && !calm && !PHOTO.on ? 5 * ss(12, 28, Math.hypot(P.v.x, P.v.z)) + (boost > 0 ? 2.5 : 0) : 0);
    if (Math.abs(w - cam.fov) > 0.02) {
      cam.fov += (w - cam.fov) * Math.min(1, dt * 3);
      cam.updateProjectionMatrix();
    }
  }
  overGround(dt);
  nearCut();
  cam.lookAt(look.x, look.y + 1 + (1.6 - 1 * closeUp()) * ss(0.6, 0.2, camE), look.z);
  if (dressing) W > 900 ? cam.setViewOffset(W, H, W * 0.2, 0, W, H) : cam.setViewOffset(W, H, 0, H * 0.25, W, H);
  else if (!play && W > 900) cam.setViewOffset(W, H, -W * 0.17, 0, W, H);
  else cam.clearViewOffset();
  cam.updateMatrixWorld();
  {
    const d = camD * zoom;
    shadowBox(!dressing && d < (SHB.half < 30 ? 27 : 24), play && camE < (SHB.front > 1 ? 0.42 : 0.36));
    const g = ((SHB.half * 2) / sun.shadow.mapSize.x) * 8,
      k = SHB.front / Math.max(0.2, Math.hypot(CD.x, CD.z));
    SL.set(Math.round((look.x - CD.x * k) / g) * g, look.y, Math.round((look.z - CD.z * k) / g) * g);
  }
  sun.target.position.copy(SL);
  sun.position.copy(SL).addScaledVector(SD, DNS);
  drawHalos();
  gather(
    dressing
      ? 16
      : Math.max(ss(0.68, 0.4, camE) * (touch ? 72 : 150), Math.min(120, camD * zoom * (W / H > 1 ? 0.72 : 0.62) + (touch ? 6 : 12))),
  );
  nearGround();
  U.uSd.value.copy(sun.position).sub(sun.target.position).normalize();
  /* the street lamps and lit doors closest to the camera give real light */
  if ((ltT -= dt) <= 0) {
    ltT = 0.35;
    LTS.length = 0;
    const add = (x, y, z, l) => {
      const d = Math.hypot(x - look.x, z - look.z);
      if (d < 78) LTS.push([d - l[3] * 1.2, x, y, z, l]);
    };
    if (mix > 0.02) {
      for (const l of LT0) add(l[0], l[1], l[2], l);
      for (const b of cur)
        if (b.g?.[0] && !(b.t > 0) && !(b.off > 0)) {
          for (const l of b.g[0].userData.L || []) add(b.x + l[0], b.y + l[1], b.z + l[2], l);
          // the windows throw their light on the street in front of them, less of it when people go to bed
          if (WARMW.has(b.id)) {
            const k = 0.82 * (1 - 0.55 * DN.late);
            add(b.x, b.y + 1.4, b.z + 4.4, [0, 0, 0, 6, '#ff9a42', k]);
            if (TYPE[b.id].pop) {
              add(b.x + 4.4, b.y + 1.4, b.z, [0, 0, 0, 4.4, '#ff9a42', k * 0.7]);
              add(b.x - 4.4, b.y + 1.4, b.z, [0, 0, 0, 4.4, '#ff9a42', k * 0.7]);
            }
          }
        }
      LTS.sort((p, q) => p[0] - q[0]);
    }
    const ox = Math.round((look.x - 80) / 8) * 8,
      oz = Math.round((look.z - 80) / 8) * 8,
      key = ox + ',' + oz + ',' + LTS.length + ',' + (LTS[0]?.[0] | 0);
    if (key !== lmKey) {
      lmKey = key;
      U.uLo.value.set(ox, oz, 1 / 160);
      const c = LMX;
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.fillStyle = '#000';
      c.fillRect(0, 0, 256, 256);
      c.globalCompositeOperation = 'lighter';
      for (const [, x, , z, l] of LTS) {
        const X = (x - ox) * 1.6,
          Z = (z - oz) * 1.6,
          R1 = l[3] * 1.6,
          g = c.createRadialGradient(X, Z, 0, X, Z, R1),
          h = '#' + col.set(l[4]).getHexString();
        for (const [p, a] of [
          [0, 'ff'],
          [0.12, 'e6'],
          [0.3, 'a8'],
          [0.5, '69'],
          [0.7, '36'],
          [0.86, '14'],
          [1, '00'],
        ])
          g.addColorStop(p, h + a);
        c.globalAlpha = Math.min(1, Math.sqrt(l[5] / 2.6));
        c.fillStyle = g;
        c.fillRect(X - R1, Z - R1, R1 * 2, R1 * 2);
      }
      lmT.needsUpdate = true;
    }
  }
  const mvg = Math.hypot(P.v.x, P.v.z);
  hero.visible = play && G.ride !== 'truck';
  if (G.ride) veh[G.ride];
  for (const id in veh1) {
    const m = veh1[id];
    m.visible = play && G.ride === id;
    if (m.visible) {
      paintJob(m, id, G.look[11] || 0);
      m.position.set(
        P.p.x,
        P.p.y + (id === 'hover' ? 0.25 + Math.sin(t * 4) * 0.1 : id === 'ship' ? Math.sin(t * 1.5) * 0.3 * Math.min(1, BAL.up / 2) : 0),
        P.p.z,
      ); // on the ground the basket stands still
      if (id === 'ship') {
        // it swings around its middle, so the basket goes out and the top stays
        m.rotation.set(BAL.sx, P.dir, BAL.sz - (P.lean || 0) * 0.1, 'YXZ');
        A.set(0, 5.4, 0).applyQuaternion(m.quaternion);
        m.position.x -= A.x;
        m.position.y += 5.4 - A.y;
        m.position.z -= A.z;
      } else {
        m.position.y += P.hy;
        m.rotation.set(P.pt, P.dir, P.rl - (id === 'hover' ? P.turn * 0.22 : 0), 'YXZ');
        rolling(m, id === 'truck' ? P.spin * 0.73 : P.spin, P.turn, dt);
      }
    }
  }
  const seat = seatOf(G.ride);
  hero.position.set(P.p.x, P.p.y + (seat ? seat[0] + (G.ride === 'hover' ? 0.25 : 0) : 0), P.p.z);
  if (seat) {
    hero.position.x += Math.sin(P.dir) * seat[1];
    hero.position.z += Math.cos(P.dir) * seat[1];
  }
  if (seat) {
    // whoever sits in it moves with it
    const m = veh[G.ride];
    hero.position.set(0, seat[0], seat[1]).applyQuaternion(m.quaternion).add(m.position);
    hero.quaternion.copy(m.quaternion);
  } else hero.rotation.set(0, P.dir, P.stun > 0 ? Math.sin(t * 40) * 0.3 : 0, 'YXZ');
  if (SIT) {
    hero.position.set(SIT[0], height(SIT[0], SIT[1]) - 0.44, SIT[1]);
    hero.rotation.set(0, SIT[2], 0);
  }
  drawHero(dt);
  const crowd = (crowdN = play && cur.length ? Math.min(mix > 0.6 ? FOLK >> 1 : FOLK, 2 + Math.floor((home() ? city : vc).pop / 2.2)) : 0);
  // whoever is closest to you stops for a moment and says hello with a hand
  {
    let q = -1,
      m = 1.9;
    if (!G.ride && Math.hypot(P.v.x, P.v.z) < 2)
      for (let i = 0; i < crowd; i++) {
        const d = Math.hypot(P.p.x - folk[i].p.x, P.p.z - folk[i].p.z);
        if (d < m && !(folk[i].met > t)) ((m = d), (q = i));
      }
    if (q >= 0 && q !== greet.i) Object.assign(greet, { i: q, t: t + 7 });
    if (q < 0) greet.i = -1;
    else if (t > greet.t) folk[q].met = t + 40;
  }
  for (const m of CROWD) if (m) m.n = 0;
  for (let i = 0; i < crowd; i++) {
    const f = folk[i];
    f.w -= dt;
    if (!f.t || f.w < 0 || Math.hypot(f.t.x - f.p.x, f.t.z - f.p.z) < 0.6) {
      const q = cur[(Math.random() * cur.length) | 0];
      f.t =
        q && Math.random() < 0.8
          ? V(q.x + (Math.random() < 0.5 ? -3.5 : 3.5), 0, q.z + (Math.random() < 0.5 ? -3.5 : 3.5))
          : V(rand(-6, 6), 0, rand(-6, 6));
      f.w = rand(8, 18);
    }
    // now and then somebody stops to look around, or has a word with whoever comes by
    if ((f.st = (f.st ?? rand(2, 20)) - dt) < 0) f.st = f.go ? ((f.go = 0), rand(9, 26)) : ((f.go = 1), rand(2, 6));
    f.k = (f.k ?? 1) + ((f.go ? 0 : 1) - (f.k ?? 1)) * Math.min(1, dt * 5);
    const near2 = i === greet.i;
    if (near2) ((f.go = 1), (f.st = Math.max(f.st, 0.4)));
    const dx = f.t.x - f.p.x,
      dz = f.t.z - f.p.z,
      l = Math.hypot(dx, dz) || 1,
      v = dt * f.sp * f.k;
    let x = f.p.x + (dx / l) * v,
      z = f.p.z + (dz / l) * v;
    const h = boxHit(x, z, 0.35);
    if (h) {
      if (Math.abs(x - h[0]) > Math.abs(z - h[1])) {
        x = f.p.x;
        z += Math.sign(z - h[1] || 1) * v;
      } else {
        z = f.p.z;
        x += Math.sign(x - h[0] || 1) * v;
      }
    }
    const mx = x - f.p.x,
      mz = z - f.p.z;
    f.p.x = x;
    f.p.z = z;
    const w = near2 && f.k < 0.4 ? Math.atan2(P.p.x - x, P.p.z - z) : f.k < 0.1 ? f.a : Math.atan2(mx, mz);
    f.a += (((w - f.a + 9.4248 * 3) % 6.2832) - 3.1416) * Math.min(1, dt * 7);
    f.ph = (f.ph ?? i * 0.37) + v / stride(f.sp)[0];
    const h1 = f.h,
      mid = Math.cos((f.ph - 0.3) * 12.566) * 0.014 * f.k,
      y = Math.max(0, height(x, z)) + mid,
      br = Math.sin(t * 1.5 + i * 1.7),
      c1 = Math.cos(f.ph * 6.2832) * f.k;
    SF1.set(h1, h1, h1);
    const tk0 = near2 && f.k < 0.5 ? 1 : 0;
    f.tk = (f.tk || 0) + (tk0 - (f.tk || 0)) * Math.min(1, dt * 6);
    Q.setFromEuler(
      E.set(
        (0.02 + 0.012 * br) * (1 - f.k) + 0.035 * f.k,
        f.a - c1 * 0.09,
        0.022 * Math.sin(t * 0.5 + i) * (1 - f.k) + 0.018 * Math.sin(f.ph * 6.2832) * f.k,
        'YXZ',
      ),
    );
    M.compose(A.set(x, y, z), Q, SF1);
    const cd = Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z) * (cam.fov / 30) * (U.uQ.value > 1 ? 1 : 1.4),
      cm = (cd < NEARC ? CROWD[(i % CWN) + CWN] : cd > FARC ? CROWD[(i % CWN) + CWN * 2] : null) || CROWD[i % CWN];
    if (!cm) continue;
    const n1 = cm.n++,
      ga = cm.geometry.attributes,
      [h0, k0] = legOf(f.ph, f.sp),
      [h2, k2] = legOf(f.ph + 0.5, f.sp),
      st = 1 - f.k;
    cm.setMatrixAt(n1, M);
    ga.pa.setXYZW(n1, h0 * f.k - 0.05 * st, k0 * f.k + 0.07 * st, h2 * f.k + 0.02 * st, k2 * f.k + 0.05 * st);
    // arms swing against the legs, one of them moves while they talk
    ga.pb.setXYZW(
      n1,
      -c1 * 0.42 - f.tk * (0.55 + 0.18 * Math.sin(t * 5)),
      c1 * 0.42,
      -0.22 - Math.max(0, c1) * 0.35 - f.tk * (1.15 + 0.35 * Math.sin(t * 5 + 1)),
      -0.22 - Math.max(0, -c1) * 0.35,
    );
    ga.pk.setXYZW(n1, ...f.ck);
  }
  E.order = 'XYZ';
  CROWD.forEach((m, i) => {
    m.count = m.n;
    m.visible = m.count > 0;
    m.castShadow = crowdPic.q > 0 && (i < CWN * 2 || crowdPic.q > 1);
    if (!m.visible) return;
    m.instanceMatrix.needsUpdate = true;
    for (const q of ['pa', 'pb', 'pk']) m.geometry.attributes[q].needsUpdate = true;
  });
  let n = 0;
  const co = (x, y, z, r) => {
    if (n >= 260) return;
    M.compose(A.set(x, y, z), Q.setFromEuler(E.set(0, r, 0)), S1);
    coinI.setMatrixAt(n++, M);
  };
  for (const c of coins) co(c.p.x, c.p.y, c.p.z, t * 3 + c.p.z);
  if (home())
    for (const b of G.b) {
      const q = Math.min(6, Math.ceil((b.st - 0.9) / 5));
      for (let k = 0; k < q; k++) co(b.x - 1.4 + k * 0.56, b.y + 1.1 + Math.sin(t * 3 + k * 0.6) * 0.14, b.z + 3.9, t * 2.5 + k * 0.4);
    }
  coinI.count = n;
  coinI.instanceMatrix.needsUpdate = true;
  // building sites grow with the clock
  let sc = 0;
  for (const b of cur) {
    if (!b.g?.[0]) continue;
    if (b.t > 0) {
      const k = 1 - b.t / b.t0;
      b.g[0].scale.y = (b.lv > 1 ? 0.55 + 0.45 * k : 0.06 + 0.94 * k) * (b.sy || 1);
      if (sc < 8) {
        const s = SCAF[sc++];
        s.visible = true;
        s.position.set(b.x, b.y, b.z);
        s.scale.set(1, Math.max(2.2, k * 7 + 1.5), 1);
      }
      if (Math.random() < dt * 3 && home()) burst(V(b.x + rand(-2, 2), b.y + 1, b.z + rand(-2, 2)), 1, ['#d8b984'], 2.5);
    }
  }
  for (; sc < 8; sc++) SCAF[sc].visible = false;
  if (has('launch') && play && !dressing) {
    petNow().visible = !G.ride;
    pet.position.lerp(A.set(P.p.x - Math.sin(P.dir) * 2.2, pet.position.y, P.p.z - Math.cos(P.dir) * 2.2), Math.min(1, dt * 5));
    // it slides over the ground, floats on water and hops a little when it has to hurry
    const h =
      Math.max(-1.12, ground(pet.position.x, pet.position.z)) + Math.abs(Math.sin(t * 9)) * 0.22 * ss(2, 8, Math.hypot(P.v.x, P.v.z));
    pet.position.y += (h - pet.position.y) * Math.min(1, dt * 14);
    pet.scale.z = 1 + 0.07 * Math.sin(t * 3.4);
    pet.rotation.y = Math.atan2(P.p.x - pet.position.x, P.p.z - pet.position.z);
  }
  for (const [r, s, k] of spin) {
    r.rotation.z += dt * s * (r.mill ? 0.3 + 0.4 * WIND.v : 1);
    if (r.mill) MILL.a = r.rotation.z;
    if (!k) r.position.y = 8 + Math.sin(t * 0.8 + r.id) * 3;
  }
  for (let i = grow.length - 1; i >= 0; i--) {
    const x = grow[i];
    if (!x.parent || x.userData.grow === undefined) {
      grow.splice(i, 1);
      continue;
    }
    const k = (x.userData.grow = Math.min(1, x.userData.grow + dt * 1.8)),
      q = 1 + Math.sin(k * Math.PI * 3) * 0.2 * (1 - k);
    x.scale.y = q * (x.userData.sy ??= x.scale.y);
    if (k >= 1) grow.splice(i, 1);
  }
  {
    const a1 = (wSlot() * Math.PI) / 30,
      a2 = phase() * Math.PI * 2;
    for (const [h] of hands) {
      h[0].rotation.z = -a1;
      h[1].rotation.z = -a2;
    }
  }
  if (rocket) {
    const L = cur.find(b => b.id === 'launch'),
      k = Math.max(0, launchT - 69);
    rocket.position.y = 0.2 + Math.pow(k, 3) * 0.4;
    if (L && k > 0 && k < 5 && Math.random() < 0.7) burst(V(L.x, rocket.position.y + L.y, L.z), 2, [YE, PK, '#fff'], 4);
  }
  if (chart) {
    if (!chart.b)
      chart.b = pool.c.map((_, i) => {
        const m = new T.Mesh(new T.BoxGeometry(0.3, 1, 0.3), new T.MeshBasicMaterial());
        m.position.x = (i - 6) * 0.42;
        chart.add(m);
        return m;
      });
    pool.c.forEach((c, i) => {
      const m = chart.b[i];
      if (!m) return;
      const l = i === pool.c.length - 1,
        cl = l ? price() : c.c,
        o = l ? pool.o : c.o;
      m.scale.y = Math.max(0.1, Math.abs(cl - o) * 6);
      m.position.y = 1 + Math.min(3, (o + cl) / 2) * 2.2;
      m.material.color.setRGB(...(cl >= o ? [0.4, 2.2, 0.2] : [2.2, 0.35, 0.9]));
    });
  }
  drawWhale(dt);
  drawBodies();
  drawRings(dt);
  drawSky(dt);
  drawNet(dt);
  drawPlace();
  drawPeers(dt);
  drawBlobs();
  drawRace();
  drawRun(dt);
  drawHunt(dt);
  drawAlerts(dt);
  drawPops(dt);
  drawNear(dt);
  if (!play || dressing || PHOTO.on) {
    mark.visible = arrow.visible = false;
    if (!play) $('key').hidden = true;
    return;
  }
  hud(dt);
  if (isBare()) mark.visible = arrow.visible = false; // nothing but the world
}
