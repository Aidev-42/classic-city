/* ================= You, the snail, coins and signs in the world ================= */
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
const ONE = new T.Color(1, 1, 1);
let hero = new T.Group();
hero.legs = [];
scene.add(hero);
/* the snail: a house that turns around itself, and a wet foot. w makes it smaller, for a hat */
const SNAILF = (x, y, z) => {
    let d = smn(sdE(x, y - 0.1, z + 0.02, 0.17, 0.105, 0.56), sdC(x, y, z, 0, 0.12, 0.42, 0, 0.36, 0.62, 0.115, 0.082), 0.12);
    d = smn(d, sdE(x, y - 0.03, z, 0.21 + 0.014 * Math.sin(z * 24), 0.035, 0.6), 0.06);
    for (const s of [-1, 1]) {
      d = smn(d, sdC(x, y, z, s * 0.045, 0.4, 0.64, s * 0.1, 0.62, 0.73, 0.021, 0.014), 0.03);
      d = smn(d, sdC(x, y, z, s * 0.035, 0.31, 0.7, s * 0.055, 0.26, 0.79, 0.016, 0.01), 0.02);
      d = smn(d, Math.hypot(x - s * 0.1, y - 0.635, z - 0.735) - 0.03, 0.012);
    }
    return Math.max(d - 0.006 * (noise(x * 30, z * 26 + y * 20) - 0.5), -y);
  },
  SHELLF = (x, y, z) => {
    // a tube that winds outwards in the flat of the shell
    const q = y - 0.46,
      w = z + 0.12,
      a = Math.atan2(q, -w),
      r = Math.hypot(q, w);
    let d = 9;
    for (let i = 0; i < 3; i++) {
      const u = (a + 6.2832 * i + 3.1416) / 18.85,
        R1 = 0.052 + 0.245 * u ** 1.15,
        k = 0.036 + 0.098 * u ** 1.1;
      d = smn(d, Math.hypot(r - R1, Math.abs(x) * 0.82) - k * (0.965 + 0.035 * Math.sin(a * 22)), 0.02);
    }
    return d * 0.9;
  },
  snailM = () => [
    mold('snail', SNAILF, [-0.3, -0.04, -0.68], [0.3, 0.72, 0.88], 0.0205),
    mold('shell', SHELLF, [-0.24, 0.02, -0.62], [0.24, 0.92, 0.36], 0.0185),
  ],
  snailF = f => {
    const [a, h] = snailM();
    f.add(a, 'wet', ['#9c8560', (x, y, z, c) => c.multiplyScalar(0.8 + 0.5 * ss(0.02, 0.2, y))]);
    f.add(h, 'paint', [
      '#b07a3e',
      (x, y, z, c) => c.multiplyScalar(0.62 + 0.75 * (0.5 + 0.5 * Math.sin(Math.hypot(y - 0.46, z + 0.12) * 46))),
    ]);
    for (const s of [-1, 1]) f.batch(new Batch().of('eye').ball(s * 0.102, 0.645, 0.752, 0.02, '#0d0a08', 0, 1));
    return f;
  };
let pet = null;
const petNow = () => {
  if (!pet) {
    pet = snailF(new Flesh()).mesh();
    scene.add(pet);
  }
  return pet;
};
/* coins and confetti */
const cg = new T.CylinderGeometry(0.3, 0.3, 0.07, 28).rotateX(Math.PI / 2),
  coinI = new T.InstancedMesh(
    cg,
    std({ color: 0xe8b13a, metalness: 1, roughness: 0.28, emissive: 0xff9a10, emissiveIntensity: 0.35 }),
    260,
  );
coinI.frustumCulled = false;
coinI.castShadow = true;
scene.add(coinI);
const coins = [],
  FX = 240,
  fxI = new T.InstancedMesh(new T.BoxGeometry(0.15, 0.035, 0.08), std({ roughness: 0.8 }), FX),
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
      vertexShader:
        'varying float y,n;void main(){y=uv.y;n=smoothstep(9.,26.,distance((modelMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float y,n;uniform vec3 k;void main(){gl_FragColor=vec4(k*pow(max(0.,1.-y),2.6)*.32*n,1.);}',
    }),
  );
  c.position.y = 4.6;
  mark.add(c);
  const r = new T.Mesh(
    new T.RingGeometry(1.7, 2, 40).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: new T.Color(0.5, 2.4, 0.3) }),
  );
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
