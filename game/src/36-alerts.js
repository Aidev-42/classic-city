/* ================= Trouble you can see: nodes that went dark =================
   A dark node gets a red sign over its roof, a ring on the ground and an arrow at your feet.
   The big message on top goes away after a few seconds. The signs stay until the node is back. */
const ALERT = { s: 9, until: 0 }; // how long the message on top stays, and until when a tap keeps it open
/* everything that is dark right here: [x, z, roof, reach, how far the restart is, name] */
const darkNodes = () => {
  if (home() && !IN)
    return G.b
      .filter(b => b.off > 0)
      .map(b => ({ b, x: b.x, z: b.z, y: b.y + (b.top || 5), g: b.y, r: 8, p: (b.fx || 0) / 2.4, n: nameOf(b), t: 90 - b.off }));
  if (HERE.k === 0 && wb.id) {
    const m = wbMask();
    return PYL.map((p, i) => ({
      i,
      x: p.x,
      z: p.z,
      y: Math.max(0, height(p.x, p.z)) + 6.6,
      g: Math.max(0, height(p.x, p.z)),
      r: 4.2,
      p: wb.at === i ? wb.k / 2.2 : 0,
      n: 'Node ' + (i + 1),
      t: t - wb.t0,
    })).filter(q => !((m >> q.i) & 1));
  }
  return [];
};
const closest = L => {
  let m = null,
    d = 1e9;
  for (const q of L) {
    const k = Math.hypot(q.x - P.p.x, q.z - P.p.z);
    if (k < d) ((d = k), (m = q));
  }
  if (m) m.d = d;
  return m;
};
/* the message on top: only at the start, when you are close, or when you ask for it */
const loud = q => q && (q.t < ALERT.s || q.d < q.r + 3 || t < ALERT.until);
function nodeGoal() {
  const q = closest(darkNodes());
  if (!loud(q)) return null;
  const all = HERE.k === 0;
  return {
    s: all ? `The cluster stopped. ${bits(wbMask())} of 4 nodes are back` : `${q.n} is off`,
    d:
      q.d < q.r
        ? 'Stay inside the red ring. It starts again in two seconds.'
        : all
          ? 'Everybody here can help. Follow the red arrow.'
          : `${NW.on < 2 / 3 - 1e-9 ? 'Nothing gets final now, and' : 'People get unhappy, and'} the mood drops slowly. Follow the red arrow.`,
    at: all ? V(q.x, 0, q.z) : route(q.b),
    near: 1,
    warn: 1,
  };
}
/* ---------- rings and frames on the ground ---------- */
const zoneG = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
  zone = (order = 2) => {
    const m = new T.Mesh(
      zoneG,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -6,
        polygonOffsetUnits: -6,
        uniforms: { c: { value: new T.Color() }, a: { value: 1 }, p: { value: 0 }, w: { value: 0.1 }, sq: { value: 0 }, f: { value: 0.1 } },
        vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        // a circle, or the four corners of a square. p fills it like a clock
        fragmentShader: `varying vec2 u;uniform vec3 c;uniform float a,p,w,sq,f;void main(){vec2 q=abs(u);float d=mix(length(u),max(q.x,q.y),sq);if(d>1.)discard;
 float e=smoothstep(1.-w,1.-w*.7,d)*smoothstep(1.,1.-w*.3,d);e*=mix(1.,step(.62,min(q.x,q.y)),sq);
 float g=atan(u.x,-u.y)/6.2832+.5,k=step(g,p)*step(.001,p);gl_FragColor=vec4(c,a*max(e,max(f*(1.-sq),k*.5)*smoothstep(1.,.96,d)));}`,
      }),
    );
    m.renderOrder = order;
    m.visible = false;
    scene.add(m);
    return m;
  },
  setZone = (m, x, y, z, r, c, a, o = {}) => {
    const q = m.material.uniforms;
    m.visible = true;
    m.position.set(x, y, z);
    m.scale.set(r, 1, r);
    q.c.value.set(c);
    q.a.value = a;
    q.p.value = o.p || 0;
    q.w.value = o.w || 0.1;
    q.sq.value = o.sq ? 1 : 0;
    q.f.value = o.f ?? 0.1;
  };
/* ---------- the red sign: a warning triangle and a big arrow, seen through walls ---------- */
const warnT = tex(128, 128, (c, w) => {
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(w / 2, 14);
    c.lineTo(w - 12, w - 18);
    c.lineTo(12, w - 18);
    c.closePath();
    c.lineWidth = 16;
    c.strokeStyle = '#fff';
    c.stroke();
    c.fillStyle = '#e3172f';
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = '#e3172f';
    c.stroke();
    c.fillStyle = '#fff';
    c.fillRect(w / 2 - 7, 44, 14, 36);
    c.fillRect(w / 2 - 7, 87, 14, 13);
  }),
  ALM = Array.from({ length: 5 }, () => {
    const g = new T.Group(),
      s = new T.Sprite(new T.SpriteMaterial({ map: warnT, depthTest: false, transparent: true, fog: false, toneMapped: false })),
      a = new T.Mesh(
        new T.ConeGeometry(0.95, 1.7, 4).rotateX(Math.PI),
        new T.MeshBasicMaterial({ color: new T.Color(0.95, 0.008, 0.02), depthTest: false, transparent: true, fog: false }),
      );
    s.scale.setScalar(3.2);
    s.position.y = 3.1;
    s.renderOrder = 7;
    a.renderOrder = 6;
    g.add(s, a);
    g.zone = zone();
    g.visible = false;
    scene.add(g);
    return g;
  });
/* your own red arrow points at the closest dark node, next to the green one */
const arrowR = new T.Mesh(
  arrow.geometry,
  new T.MeshBasicMaterial({ color: new T.Color(0.95, 0.008, 0.02), depthTest: false, transparent: true }),
);
arrowR.renderOrder = 6;
arrowR.visible = false;
scene.add(arrowR);
/* ---------- a node wakes up: a ring runs over the ground and light shoots up ---------- */
const PLS = Array.from({ length: 5 }, () => {
  const b = new T.Mesh(
    new T.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { a: { value: 0 } },
      vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float y;uniform float a;void main(){gl_FragColor=vec4(vec3(.35,1.9,.3)*pow(1.-y,1.6)*a,1.);}',
    }),
  );
  b.visible = false;
  scene.add(b);
  return { b, z: zone(3), z2: zone(3), l: 0, r: 9 };
});
let plN = 0;
function wakeUp(x, y, z, r = 11) {
  const o = PLS[plN++ % PLS.length];
  Object.assign(o, { l: 1, r });
  o.b.position.set(x, y, z);
  o.z.position.set(x, y + 0.16, z);
  if (!calm) shake = Math.max(shake, 0.14);
  tone(130, 0.5, 'sine', 0.16, 0, 420);
  tone(520, 0.35, 'triangle', 0.07, 0.12, 1040);
}
function drawAlerts(dt) {
  const L = play && !dressing && !PHOTO.on && !IN ? darkNodes() : [],
    q0 = closest(L),
    bob = Math.abs(Math.sin(t * 3.4));
  ALM.forEach((g, i) => {
    const q = L[i];
    g.visible = !!q;
    g.zone.visible = false;
    if (!q) return;
    const k = Math.max(0.8, Math.min(2, cam.position.distanceTo(A.set(q.x, q.y, q.z)) / 46));
    g.position.set(q.x, q.y + 2 + bob * 1.1, q.z);
    g.scale.setScalar(k * (q === q0 ? 1.12 : 0.85));
    g.rotation.y = t * 1.6;
    setZone(g.zone, q.x, q.g + 0.14, q.z, q.r, '#ff2742', 0.55 + 0.3 * bob, { p: q.p, w: 0.07, f: 0.08 });
  });
  arrowR.visible = !!q0 && q0.d > q0.r * 0.9;
  if (arrowR.visible) {
    const to = q0.b ? route(q0.b) : q0,
      h = Math.atan2(to.x - P.p.x, to.z - P.p.z),
      o = (G.ride ? 4.4 : 3) + bob * 0.35;
    arrowR.position.set(P.p.x + Math.sin(h) * o, P.p.y + 0.4, P.p.z + Math.cos(h) * o);
    arrowR.rotation.y = h;
    arrowR.scale.setScalar(G.ride ? 2 : 1.5);
  }
  for (const o of PLS) {
    if (o.l <= 0) {
      if (o.b.visible) o.b.visible = o.z.visible = o.z2.visible = false;
      continue;
    }
    o.l -= dt / 1.5;
    const k = 1 - Math.max(0, o.l),
      e = 1 - (1 - k) ** 3,
      p = o.b.position;
    o.b.visible = true;
    o.b.scale.set(1.6 + e * 1.2, 26 * Math.min(1, k * 5), 1.6 + e * 1.2);
    o.b.material.uniforms.a.value = (1 - k) ** 1.4;
    setZone(o.z, p.x, p.y + 0.16, p.z, 0.5 + o.r * e, '#6dff4a', (1 - k) * 0.9, { w: 0.16, f: 0.04 });
    const k2 = Math.max(0, k - 0.18) / 0.82;
    setZone(o.z2, p.x, p.y + 0.15, p.z, 0.5 + o.r * 0.8 * (1 - (1 - k2) ** 3), '#d9ffce', (1 - k2) * 0.6 * (k2 > 0 ? 1 : 0), {
      w: 0.1,
      f: 0,
    });
  }
}
