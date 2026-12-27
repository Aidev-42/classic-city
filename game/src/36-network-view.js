/* ================= The network you can see: cables, status lights, blocks on their way ================= */
let wire = null,
  wireKey = '';
const wireM = new T.ShaderMaterial({
  transparent: true,
  side: T.DoubleSide,
  depthWrite: false,
  uniforms: { t: U.uT, uN: U.uN, f: { value: 1 } },
  vertexShader:
    'attribute float d;attribute vec3 k;varying float D;varying vec3 C;varying float S;void main(){D=d;C=k;S=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:
    'varying float D,S;varying vec3 C;uniform float t,uN,f;void main(){float e=1.-abs(S-.5)*2.;float p=fract(D/8.-t*.95*f);float q=smoothstep(.72,.96,p)*(1.-smoothstep(.96,1.,p));float core=smoothstep(.55,.75,e);vec3 b=mix(vec3(.10,.105,.11),vec3(.012,.015,.018),uN)*(.7+.3*step(.06,fract(D*.5)));vec3 c=C*(.10+.10*uN)+(C+.15)*q*(.9+1.5*uN);gl_FragColor=vec4(mix(b,c,core),smoothstep(0.,.12,e));}',
});
const corner = b => [b.i, b.j],
  cPos = (i, j) => {
    const x = i * TS + 3.5,
      z = j * TS + 3.5;
    return V(x, Math.max(0.02, height(x, z)) + 0.2, z);
  };
function latt(a, b) {
  const o = [a.slice()];
  let [i, j] = a;
  while (i !== b[0]) {
    i += Math.sign(b[0] - i);
    o.push([i, j]);
  }
  while (j !== b[1]) {
    j += Math.sign(b[1] - j);
    o.push([i, j]);
  }
  return o;
}
function wires() {
  const ck = cur.find(b => b.id === 'clock' && up1(b)),
    key =
      HERE.k +
      '|' +
      (ck
        ? cur
            .filter(b => up1(b) && TYPE[b.id].g !== 'deco')
            .map(b => b.id + b.i + ',' + b.j)
            .join()
        : '');
  if (key === wireKey) return;
  wireKey = key;
  if (wire) {
    W0.remove(wire);
    wire.geometry.dispose();
    wire = null;
  }
  if (!ck) return;
  const rp = cur.filter(b => b.id === 'rpc' && up1(b)),
    vs = cur.filter(b => b.id === 'val' && up1(b)),
    segs = new Map(),
    near = (b, L) =>
      L.reduce((a, q) => (Math.abs(q.i - b.i) + Math.abs(q.j - b.j) < Math.abs(a.i - b.i) + Math.abs(a.j - b.j) ? q : a), L[0]);
  const run = (a, b, k) => {
    const p = latt(corner(a), corner(b));
    for (let n = 1; n < p.length; n++) {
      const u = p[n - 1],
        v = p[n],
        id = u[0] + v[0] + ',' + (u[1] + v[1]);
      if (!segs.has(id)) segs.set(id, [u, v, k]);
    }
  };
  for (const v of vs) {
    run(v, ck, YE);
    for (const r of rp) run(r, v, GR);
  }
  if (!vs.length) for (const r of rp) run(r, ck, GR);
  for (const b of cur) {
    if (!up1(b)) continue;
    const g = TYPE[b.id];
    if (b.id === 'val' || b.id === 'rpc' || b === ck) continue;
    if (g.g === 'net') run(b, ck, CY);
    else if (g.pop || b.id === 'shop' || b.id === 'cafe' || b.id === 'arena') {
      const h = rp.length ? near(b, rp) : ck;
      if (Math.abs(h.i - b.i) + Math.abs(h.j - b.j) < 9) run(b, h, GR);
    }
  }
  const p = [],
    d = [],
    k = [],
    uv = [],
    quad = (A1, B1, c, d0) => {
      const dx = B1.x - A1.x,
        dz = B1.z - A1.z,
        l = Math.hypot(dx, dz) || 1,
        ox = (-dz / l) * 0.2,
        oz = (dx / l) * 0.2,
        q = [
          [A1, 1, 0],
          [A1, -1, 0],
          [B1, 1, l],
          [B1, 1, l],
          [A1, -1, 0],
          [B1, -1, l],
        ];
      col.set(c);
      for (const [P1, s, e] of q) {
        p.push(P1.x + ox * s, P1.y, P1.z + oz * s);
        d.push(d0 + e);
        uv.push(0, s > 0 ? 1 : 0);
        k.push(col.r, col.g, col.b);
      }
    };
  for (const [u, v, c] of segs.values()) {
    const a = cPos(...u),
      b = cPos(...v),
      m = a.clone().lerp(b, 0.5);
    m.y = Math.max(m.y, Math.max(0, height(m.x, m.z)) + 0.2);
    const s = v[0] - u[0] || v[1] - u[1],
      d0 = s > 0 ? (u[0] + u[1]) * TS : -(u[0] + u[1]) * TS;
    quad(a, m, c, d0);
    quad(m, b, c, d0 + TS / 2);
  }
  for (const b of cur)
    if (up1(b) && (TYPE[b.id].g === 'net' || TYPE[b.id].pop)) {
      const c = cPos(b.i, b.j);
      if (!segs.size) break;
      quad(V(b.x + 2.4, b.y + 0.2, b.z + 2.4), c, TYPE[b.id].g === 'net' ? CY : GR, 0);
    }
  if (!p.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('d', new T.Float32BufferAttribute(d, 1));
  g.setAttribute('k', new T.Float32BufferAttribute(k, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  wire = new T.Mesh(g, wireM);
  wire.frustumCulled = false;
  wire.renderOrder = 1;
  W0.add(wire);
}
const lampI = new T.InstancedMesh(new T.SphereGeometry(0.17, 14, 10), new T.MeshBasicMaterial(), 40),
  orbI = new T.InstancedMesh(new T.SphereGeometry(0.2, 14, 10), new T.MeshBasicMaterial(), 40);
for (const m of [lampI, orbI]) {
  m.frustumCulled = false;
  m.count = 0;
  m.setColorAt(0, col.set('#fff'));
  scene.add(m);
}
const ray = new T.Mesh(
  new T.CylinderGeometry(0.5, 1.5, 26, 20, 1, true).translate(0, 13, 0),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { a: { value: 1 } },
    vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float y;uniform float a;void main(){gl_FragColor=vec4(vec3(1.3,1.,.25)*pow(1.-y,1.8)*a,1.);}',
  }),
);
ray.visible = false;
scene.add(ray);
const orbs = [];
function orbit(L, big) {
  if (!home() || !play || !L || orbs.length > 30) return;
  const ck = G.b.find(b => b.id === 'clock');
  if (!ck || Math.hypot(L.x - P.p.x, L.z - P.p.z) > 75) return;
  const p = [
    V(L.x, L.y + 1.5, L.z),
    ...latt(corner(L), corner(ck)).map(q => cPos(...q).setY(Math.max(0.7, cPos(...q).y + 0.5))),
    V(ck.x, ck.y + 6, ck.z),
  ];
  orbs.push({ p, i: 0, k: 0, c: big ? YE : GR, s: big ? 1.5 : 0.9 });
}
const pylM = [
    new T.MeshBasicMaterial({ color: new T.Color(2.4, 0.25, 0.4) }),
    new T.MeshBasicMaterial({ color: new T.Color(0.4, 2.6, 0.3) }),
  ],
  pyl = PYL.map(p => {
    const g = new T.Group(),
      b = new Batch();
    b.of('concrete')
      .cyl(0, -0.6, 0, 2.2, 2.5, 1, '#a39d91', 0, 36)
      .of('metal')
      .box(0, 0.4, 0, 2.2, 5, 2.2, '#33393c')
      .box(0, 5.4, 0, 2.5, 0.22, 2.5, '#4d5558');
    g.add(b.mesh(0));
    g.l = new T.Mesh(new T.BoxGeometry(2.24, 0.07, 2.24), pylM[0]);
    const o = [];
    for (let i = 0; i < 5; i++) {
      const m = i ? g.l.clone() : g.l;
      m.position.y = 1 + i * 0.95;
      g.add(m);
      o.push(m);
    }
    g.o = o;
    g.visible = false;
    scene.add(g);
    return g;
  });
function drawNet(dt) {
  U.uT.value = t;
  wires();
  wireM.uniforms.f.value += ((home() && NW.on < 2 / 3 - 1e-9 ? 0.12 : 0.75 + 0.25 * NW.h) - wireM.uniforms.f.value) * Math.min(1, dt * 3);
  let n = 0;
  const mark1 = (x, y, z, s, c, k) => {
    if (n >= 40) return;
    M.compose(A.set(x, y, z), Q.identity(), S1.clone().multiplyScalar(s));
    lampI.setMatrixAt(n, M);
    lampI.setColorAt(n++, col.set(c).multiplyScalar(k));
  };
  if (home())
    for (const q of G.rq) {
      const b = at(q.i, q.j);
      if (b?.g?.[0]) mark1(b.x, b.y + (b.top || 5) + 0.9 + Math.sin(t * 3) * 0.15, b.z, 1.7, YE, 2.4);
    }
  const lead = home() && NW.vals.length ? NW.lead : null;
  for (const b of cur) {
    if (!INFRA[b.id] || !up1(b)) continue;
    const off = b.off > 0,
      y = b.y + (b.top || 5) + 1,
      bl = off ? 0.5 + 0.5 * Math.sin(t * 9) : 1;
    mark1(
      b.x,
      y + Math.sin(t * 2 + b.k) * 0.12,
      b.z,
      off ? 1.5 : b === lead ? 1.5 : 1,
      off ? '#ff2f55' : b === lead ? YE : GR,
      off ? 1 + 3 * bl : 2.2,
    );
    if (off && (NW.smoke -= dt) <= 0) {
      NW.smoke = 0.12;
      const x = b.x + rand(-1, 1),
        y1 = b.y + Math.max(1.6, (b.top || 4) - 0.6),
        z = b.z + rand(-1, 1);
      puff(x, y1, z, 0, 1, 0, 1, '#3a3f44', 0.42, 2.6, 0.14);
      if (Math.random() < 0.35) {
        burst(A.set(x, y1, z), 5, ['#ffb35a', '#ff7a3a'], 3.5, BIT.spark, 0.26);
        playSound('crackle', b);
      }
    }
  }
  lampI.count = n;
  lampI.instanceMatrix.needsUpdate = true;
  if (lampI.instanceColor) lampI.instanceColor.needsUpdate = true;
  ray.visible = !!lead && live(lead) && play;
  if (ray.visible) {
    ray.position.x += (lead.x - ray.position.x) * Math.min(1, dt * 9);
    ray.position.z += (lead.z - ray.position.z) * Math.min(1, dt * 9);
    ray.position.y = lead.y;
    ray.material.uniforms.a.value = 0.28 + 0.5 * mix;
  }
  let q = 0;
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i];
    let mv1 = dt * 34;
    while (mv1 > 0 && o.i < o.p.length - 1) {
      const l = o.p[o.i].distanceTo(o.p[o.i + 1]),
        r = l - o.k;
      if (mv1 < r) {
        o.k += mv1;
        mv1 = 0;
      } else {
        mv1 -= r;
        o.i++;
        o.k = 0;
      }
    }
    if (o.i >= o.p.length - 1) {
      orbs.splice(i, 1);
      continue;
    }
    const a = o.p[o.i],
      b = o.p[o.i + 1];
    A.copy(a).lerp(b, o.k / (a.distanceTo(b) || 1));
    M.compose(A, Q.identity(), S1.clone().multiplyScalar(o.s));
    if (q < 40) {
      orbI.setMatrixAt(q, M);
      orbI.setColorAt(q++, col.set(o.c).multiplyScalar(2.4));
    }
  }
  orbI.count = q;
  orbI.instanceMatrix.needsUpdate = true;
  if (orbI.instanceColor) orbI.instanceColor.needsUpdate = true;
  const g0 = HERE.k === 0,
    m = wb.id ? wbMask() : 31;
  pyl.forEach((g, i) => {
    g.visible = g0;
    if (!g0) return;
    const p = PYL[i];
    if (!g.y0 || g.y0 !== F.i + 1) {
      g.y0 = F.i + 1;
      g.position.set(p.x, Math.max(0, height(p.x, p.z)), p.z);
    }
    const on = (m >> i) & 1,
      k = wb.at === i ? Math.min(5, (wb.k / 2.2) * 5) : 0;
    g.o.forEach((o, q) => {
      o.material = pylM[on || q < k ? 1 : 0];
      o.scale.setScalar(on || q < k ? 1 : 0.5 + 0.5 * Math.abs(Math.sin(t * 3 + q)));
    });
  });
}
