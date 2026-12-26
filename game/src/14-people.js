/* ================= People: real proportions, arms and knees that bend ================= */
Batch.prototype.into = function (s, m) {
  const v = V(),
    n = new T.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < s.p.length; i += 3) {
    v.set(s.p[i], s.p[i + 1], s.p[i + 2]).applyMatrix4(m);
    this.p.push(v.x, v.y, v.z);
    v.set(s.n[i], s.n[i + 1], s.n[i + 2])
      .applyMatrix3(n)
      .normalize();
    this.n.push(v.x, v.y, v.z);
  }
  for (const k of ['c', 'g', 's']) for (const x of s[k]) this[k].push(x);
  return this;
};
const HIP = 1.0,
  SHO = 1.575,
  HEADY = 1.915;
/* a skin stretched over rings: [height, half width, half depth, how far forward], a and w open it at the front */
const loft = (b, R, c, n = 22, a = 0, w = 6.2832) => {
  const p = [],
    ix = [],
    m = n + 1;
  for (const [y, x, z, o = 0] of R)
    for (let i = 0; i < m; i++) {
      const q = a + (w * i) / n,
        sn = Math.sin(q),
        cs = Math.cos(q),
        e = 0.82;
      p.push(Math.sign(sn) * Math.abs(sn) ** e * x, y, Math.sign(cs) * Math.abs(cs) ** e * z + o);
    }
  for (let r = 0; r < R.length - 1; r++)
    for (let i = 0; i < n; i++) {
      const k = r * m + i;
      ix.push(k, k + 1, k + m, k + 1, k + m + 1, k + m);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  if (w > 6.28) {
    const N = g.attributes.normal,
      v = V();
    for (let r = 0; r < R.length; r++) {
      v.fromBufferAttribute(N, r * m)
        .add(V().fromBufferAttribute(N, r * m + n))
        .normalize();
      N.setXYZ(r * m, v.x, v.y, v.z);
      N.setXYZ(r * m + n, v.x, v.y, v.z);
    }
  }
  return b.add(g, 0, 0, 0, c);
};
const CHEST = [
  [1.08, 0.158, 0.108],
  [1.13, 0.153, 0.106],
  [1.24, 0.15, 0.102],
  [1.38, 0.176, 0.116, 0.006],
  [1.5, 0.197, 0.122, 0.008],
  [1.575, 0.2, 0.112, 0.002],
  [1.625, 0.17, 0.096, -0.004],
  [1.665, 0.105, 0.078, -0.004],
  [1.7, 0.066, 0.062, 0],
];
const torso = (b, c, o = {}) => {
  b.of('cloth');
  loft(
    b,
    [
      [0.88, 0.02, 0.02],
      [0.9, 0.09, 0.08],
      [0.96, 0.148, 0.105],
      [1.03, 0.163, 0.114],
      [1.1, 0.158, 0.108],
      [1.14, 0.13, 0.09],
    ],
    o.b || c,
  );
  b.of(o.m || 'cloth');
  return loft(b, CHEST, c);
};
const thigh = (k, s = 1) =>
    new Batch()
      .of('cloth')
      .limb([0, 0, 0], [0, -0.2, 0], 0.092 * s, 0.088 * s, k, 12)
      .limb([0, -0.2, 0], [0, -0.46, 0.01], 0.088 * s, 0.066 * s, k, 12),
  shin = (k, sh = '#2a2420', s = 1) =>
    new Batch()
      .of('cloth')
      .limb([0, 0, 0], [0, -0.42, 0], 0.074 * s, 0.052 * s, k, 10)
      .of('smooth')
      .rb(0, -0.5, 0.055, 0.13, 0.13, 0.3, 0.05, sh);
const upperArm = (k, m = 'cloth') =>
    new Batch().of(m).limb([0, 0, 0], [0, -0.14, 0], 0.074, 0.066, k, 12).limb([0, -0.14, 0], [0, -0.29, 0], 0.066, 0.05, k, 12),
  foreArm = (k, sk, m = 'cloth') =>
    new Batch()
      .of(m)
      .limb([0, 0, 0], [0, -0.21, 0.01], 0.055, 0.043, k, 10)
      .of('skin')
      .add(new T.SphereGeometry(0.052, 10, 7).scale(0.8, 1.25, 1), 0, -0.29, 0.015, sk);
/* hips, knees, shoulders and elbows as four small chains */
function limbs(g, t, arm, sk, m) {
  const part = (b, p, x, y, z) => {
    const q = b.mesh('free');
    q.position.set(x, y, z);
    p.add(q);
    return q;
  };
  g.legs = [-1, 1].map(s => {
    const l = part(thigh(t), g, s * 0.082, HIP, 0);
    l.knee = part(shin(t), l, 0, -0.46, 0.01);
    return l;
  });
  g.arms = [-1, 1].map(s => {
    const a = part(upperArm(arm, m), g, s * 0.205, SHO, 0);
    a.rotation.z = s * 0.13;
    a.elbow = part(foreArm(arm, sk, m), a, 0, -0.29, 0);
    a.s = s;
    return a;
  });
  return g;
}
/* one step of a walk; k is how wide the stride is, sit folds the legs */
function pose(g, ph, k, sit) {
  for (let i = 0; i < 2; i++) {
    const w = ph + i * Math.PI,
      l = g.legs[i],
      a = g.arms?.[i];
    if (!l) continue;
    l.rotation.x = sit ? -1.35 : -Math.sin(w) * k * 0.62;
    if (l.knee) l.knee.rotation.x = sit ? 0.42 : Math.max(0, Math.sin(w + 1.9)) * k * 1.05 + 0.03;
    if (a) {
      a.rotation.x = sit ? -0.85 : Math.sin(w) * k * 0.55;
      a.elbow.rotation.x = sit ? -0.5 : -0.16 - k * 0.42;
    }
  }
}
const folkM = solidN,
  ONE = new T.Color(1, 1, 1);
let hero = new T.Group();
hero.legs = [];
scene.add(hero);
const pet = (() => {
  const b = new Batch();
  b.of('smooth')
    .add(new T.SphereGeometry(1, 18, 10).scale(0.2, 0.12, 0.62), 0, 0.13, 0.02, '#8f7a58')
    .add(new T.SphereGeometry(0.36, 22, 14).scale(0.72, 1, 1), 0, 0.48, -0.12, '#9a6a35');
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1])
      b.add(
        new T.TorusGeometry(0.29 - i * 0.085, 0.045, 8, 24).rotateY(Math.PI / 2),
        s * (0.18 + i * 0.045),
        0.48,
        -0.12,
        i % 2 ? '#7a4f26' : '#b58348',
      );
  b.limb([0, 0.15, 0.5], [0, 0.36, 0.66], 0.12, 0.09, '#8f7a58', 12)
    .limb([-0.05, 0.42, 0.68], [-0.1, 0.62, 0.76], 0.022, 0.016, '#8f7a58', 6)
    .limb([0.05, 0.42, 0.68], [0.1, 0.62, 0.76], 0.022, 0.016, '#8f7a58', 6)
    .ball(-0.1, 0.64, 0.77, 0.035, '#1a1410', 0, 0)
    .ball(0.1, 0.64, 0.77, 0.035, '#1a1410', 0, 0);
  const m = b.mesh('free');
  m.visible = false;
  scene.add(m);
  return m;
})();
/* coins and confetti */
const cg = new T.CylinderGeometry(0.3, 0.3, 0.07, 28).rotateX(Math.PI / 2),
  coinI = new T.InstancedMesh(cg, std({ color: 0xe8b13a, metalness: 1, roughness: 0.28, emissive: 0xff9a10, emissiveIntensity: 0.35 }), 260);
coinI.frustumCulled = false;
coinI.castShadow = true;
scene.add(coinI);
const coins = [],
  FX = 240,
  fxI = new T.InstancedMesh(new T.BoxGeometry(0.15, 0.15, 0.15), std({ roughness: 0.8 }), FX),
  fx = [];
fxI.frustumCulled = false;
scene.add(fxI);
for (let i = 0; i < FX; i++) fxI.setColorAt(i, col.set('#fff'));
let fxN = 0;
function burst(p, n, ks, sp = 7) {
  for (let i = 0; i < n; i++) {
    const j = fxN++ % FX,
      a = rand(0, 6.28);
    fx[j] = {
      p: p.clone(),
      v: V(Math.cos(a) * rand(0.3, 1) * sp, rand(0.5, 1.3) * sp, Math.sin(a) * rand(0.3, 1) * sp),
      l: rand(0.5, 1.1),
      r: rand(0, 6),
    };
    fxI.setColorAt(j, col.set(ks[i % ks.length]));
  }
  fxI.instanceColor.needsUpdate = true;
}
/* where to go */
const mark = new T.Group();
{
  const c = new T.Mesh(
    new T.CylinderGeometry(1.9, 1.9, 9, 28, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { k: { value: new T.Color(0.25, 1.5, 0.15) } },
      vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float y;uniform vec3 k;void main(){gl_FragColor=vec4(k*pow(max(0.,1.-y),2.6)*.32,1.);}',
    }),
  );
  c.position.y = 4.6;
  mark.add(c);
  const r = new T.Mesh(new T.RingGeometry(1.7, 2, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(0.5, 2.4, 0.3) }));
  r.position.y = 0.16;
  mark.add(r);
  mark.fill = new T.Mesh(
    new T.CircleGeometry(1.7, 36).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: new T.Color(0.3, 1.4, 0.2), transparent: true, opacity: 0.55 }),
  );
  mark.fill.position.y = 0.13;
  mark.add(mark.fill);
  scene.add(mark);
}
const arrow = new T.Mesh(
  new T.ShapeGeometry(
    new T.Shape(
      [
        [0, 1.1],
        [0.75, 0],
        [0.3, 0],
        [0.3, -0.8],
        [-0.3, -0.8],
        [-0.3, 0],
        [-0.75, 0],
      ].map(a => new T.Vector2(...a)),
    ),
  )
    .rotateX(-Math.PI / 2)
    .rotateY(Math.PI),
  new T.MeshBasicMaterial({ color: new T.Color(0.02, 0.62, 0.03), depthTest: false, transparent: true }),
);
arrow.renderOrder = 5;
scene.add(arrow);
