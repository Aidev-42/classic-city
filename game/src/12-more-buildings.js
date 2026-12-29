/* ================= Buildings of the second row: what a real town also needs =================
   Everything that moves in the wind is written down in MOVING: flags, rotors and the heads that turn to the wind. */
const MOVING = [],
  /* cloth that flies: the wave runs from the pole to the end, and grows on the way */
  flagM = std({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }),
  flagU = { t: { value: 0 }, w: { value: 1 } };
flagM.onBeforeCompile = s => {
  s.uniforms.fT = flagU.t;
  s.uniforms.fW = flagU.w;
  s.vertexShader =
    'uniform float fT,fW;\n' +
    s.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\n{float a=position.x*2.7-fT*(3.+fW*1.6);objectNormal=normalize(vec3(-cos(a)*.42*min(1.,position.x*.8),0.,1.));}',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n{float a=position.x*2.7-fT*(3.+fW*1.6),k=min(1.,position.x*.6);transformed.z+=sin(a)*.17*k+sin(a*2.1+position.y*2.)*.05*k;float dr=max(0.,1.-fW*.55);transformed.y-=position.x*position.x*.16*dr;transformed.x*=1.-.14*dr-.03*k;}',
      );
};
flagM.customProgramCacheKey = () => 'flag';
/* The flag of the town for Solana Classic: ivory and dark green, a clock for Proof of History that stands at four in the
   morning, the hour it all started, and a pine on each side. It is our own drawing, not the logo of the project */
let classicT = null;
function classicCloth() {
  if (classicT) return classicT;
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    dark = '#14342b',
    W = (c.width = 1024),
    H = (c.height = 626);
  x.fillStyle = '#efe9da';
  x.fillRect(0, 0, W, H);
  x.fillStyle = dark;
  x.fillRect(0, 0, W, 62);
  x.fillRect(0, H - 150, W, 150);
  x.fillRect(0, 78, W, 7);
  x.fillRect(0, H - 173, W, 7);
  const pine = (cx, foot, h) => {
    x.fillRect(cx - h * 0.03, foot - h * 0.14, h * 0.06, h * 0.14);
    for (let i = 0; i < 4; i++) {
      const y = foot - h * (0.12 + i * 0.2),
        w = h * (0.3 - i * 0.058);
      x.beginPath();
      x.moveTo(cx - w, y);
      x.quadraticCurveTo(cx - w * 0.3, y - h * 0.08, cx, y - h * 0.34);
      x.quadraticCurveTo(cx + w * 0.3, y - h * 0.08, cx + w, y);
      x.quadraticCurveTo(cx, y - h * 0.05, cx - w, y);
      x.fill();
    }
  };
  for (const [d, h] of [
    [262, 300],
    [382, 220],
  ])
    for (const k of [-1, 1]) pine(W / 2 + k * d, H - 178, h);
  const cy = 270,
    r = 162;
  x.lineCap = 'round';
  x.strokeStyle = dark;
  x.beginPath();
  x.arc(W / 2, cy, r, 0, 7);
  x.fill();
  x.fillStyle = '#efe9da';
  x.beginPath();
  x.arc(W / 2, cy, r - 24, 0, 7);
  x.fill();
  const hand = (a, from, to, w) => {
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(W / 2 + Math.sin(a) * from, cy - Math.cos(a) * from);
    x.lineTo(W / 2 + Math.sin(a) * to, cy - Math.cos(a) * to);
    x.stroke();
  };
  for (let i = 0; i < 12; i++) hand((i * Math.PI) / 6, i % 3 ? 112 : 98, 122, i % 3 ? 7 : 13);
  hand((4 * Math.PI) / 6, -14, 64, 19);
  hand(0, -18, 92, 13);
  x.fillStyle = dark;
  x.beginPath();
  x.arc(W / 2, cy, 17, 0, 7);
  x.fill();
  x.fillStyle = '#efe9da';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = '700 92px Georgia, "Times New Roman", serif';
  x.fillText('SOLANA CLASSIC', W / 2, H - 72, W - 70);
  classicT = new T.CanvasTexture(c);
  classicT.colorSpace = T.SRGBColorSpace;
  classicT.anisotropy = 8;
  return classicT;
}
let classicM = null;
function classicFlag(g, w, h, y, x = 0, z = 0) {
  if (!classicM) {
    classicM = std({ map: classicCloth(), vertexColors: true, roughness: 0.85, side: T.DoubleSide });
    // from behind the picture is turned round, so the words can be read from both sides
    classicM.onBeforeCompile = s => {
      flagM.onBeforeCompile(s);
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor*=texture2D(map,vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x,vMapUv.y));totalEmissiveRadiance+=diffuseColor.rgb*.1;', // a little light comes through the cloth
      );
    };
    classicM.customProgramCacheKey = () => 'classic flag';
  }
  const m = flagOn(g, w, h, y, '#fff', x, z);
  m.material = classicM;
  return m;
}
/* x, y, z: where the pole holds it. draw paints the cloth: (corner x 0..1, y 0..1) gives a colour */
function flagOn(g, w, h, y, c, x = 0, z = 0, draw1) {
  const q = new T.PlaneGeometry(w, h, 22, 8).translate(w / 2 + 0.05, 0, 0),
    p = q.attributes.position,
    n = new Float32Array(p.count * 3),
    base = new T.Color(c),
    one = new T.Color();
  for (let i = 0; i < p.count; i++) {
    one.copy(base);
    draw1?.((p.getX(i) - 0.05) / w, p.getY(i) / h + 0.5, one);
    n.set([one.r, one.g, one.b], i * 3);
  }
  q.setAttribute('color', new T.BufferAttribute(n, 3));
  const m = new T.Mesh(q, flagM);
  m.position.set(x, y, z);
  m.castShadow = true;
  g.add(m);
  MOVING.push({ m, k: 'flag' });
  return m;
}
/* everything in the wind, once a frame. What was taken down is forgotten */
let movT = 0;
function drawMoving(dt) {
  flagU.t.value = t;
  flagU.w.value += (Math.min(2.4, WIND.v * 0.45) - flagU.w.value) * Math.min(1, dt * 1.5);
  if ((movT -= dt) < 0) {
    movT = 2;
    for (let i = MOVING.length - 1; i >= 0; i--) {
      let o = MOVING[i].m;
      while (o.parent) o = o.parent;
      if (o !== scene) MOVING.splice(i, 1);
    }
  }
  for (const q of MOVING) {
    if (q.k === 'flag') q.m.rotation.y = WIND.a - Math.PI / 2 + 0.12 * Math.sin(t * 0.9 + q.m.position.x);
    if (q.k === 'head') q.m.rotation.y += wrapA(WIND.a + Math.PI - q.m.rotation.y) * Math.min(1, dt * 0.35);
    if (q.k === 'rotor') q.m.rotation.z -= dt * (0.35 + WIND.v * 0.55) * (q.s || 1);
    if (q.k === 'swing') q.m.rotation.x = q.a * Math.sin(t * 1.9 + q.p) * Math.min(1.2, 0.35 + WIND.v * 0.12);
    if (q.k === 'round') q.m.rotation.y += dt * (0.12 + WIND.v * 0.06);
  }
}
const MORE = {
  turbine({ b, g, K, glow, v }) {
    K.pad('concrete', '#a7a297', '#c9cdb0');
    const h = 7.6 + v * 1.5,
      r = 2.5 + v * 0.45;
    b.of('concrete').cyl(0, 0.05, 0, 1.05, 1.2, 0.3, '#a39d91', 0, 32);
    b.of('smooth').add(
      new T.LatheGeometry(
        [
          [0.44, 0.3],
          [0.36, h * 0.35],
          [0.26, h * 0.75],
          [0.2, h],
        ].map(q => new T.Vector2(...q)),
        28,
      ),
      0,
      0,
      0,
      '#e9ebea',
    );
    b.of('metal').box(0, 0.35, 0.42, 0.5, 1.05, 0.08, '#5d6568');
    for (let i = 0; i < 12; i++)
      b.of('smooth').add(new T.CylinderGeometry(0.265, 0.268, 0.09, 28, 1, true), 0, h * 0.78 + (i % 2) * 0.32, 0, '#c8352b');
    K.crate(2.2, 0.05, 2.1, 0.7);
    b.of('metal').rb(-2.1, 0.55, 1.9, 1.1, 1, 0.8, 0.06, '#5f6f66');
    K.led('z', 2.31, -2.1, 0.85, 0.5, 0.05);
    // the head turns to the wind, the rotor turns with it
    const H1 = new T.Group(),
      hb = new Batch(),
      rb1 = new Batch();
    hb.of('smooth').rb(0, 0, -0.25, 0.52, 0.5, 1.5, 0.16, '#eef0ef').of('light').ball(0, 0.32, -0.7, 0.06, '#ff4030', 2.6, 0);
    for (let i = 0; i < 3; i++) {
      const q = new T.BoxGeometry(0.34, r, 0.07, 1, 12, 1),
        p = q.attributes.position;
      for (let n = 0; n < p.count; n++) {
        const u = Math.max(0, Math.min(1, p.getY(n) / r + 0.5)),
          w = (0.45 + 1.1 * Math.sin(Math.min(1, u * 3.2) * 1.5708) * (1 - u) + 0.12) * (1 - 0.1 * u),
          a = 0.5 * (1 - u) ** 1.4 + 0.05,
          x = p.getX(n) * w + 0.05 * (1 - u),
          z = p.getZ(n) * (1 - 0.75 * u);
        p.setXYZ(n, x * Math.cos(a) + z * Math.sin(a), u * r + 0.1, z * Math.cos(a) - x * Math.sin(a) + 0.12 * u * u);
      }
      q.computeVertexNormals();
      rb1.of('smooth').add(q, 0, 0, 0, '#f1f3f2', 0, 0, 0, i * 2.0944);
    }
    rb1.of('smooth').add(new T.SphereGeometry(0.25, 22, 14).scale(1, 1, 1.5), 0, 0, 0.03, '#dfe2e1');
    const R1 = rb1.mesh(0);
    R1.position.z = 0.66;
    H1.add(hb.mesh(0), R1);
    H1.position.y = h + 0.2;
    H1.rotation.y = WIND.a + Math.PI;
    g.add(H1);
    MOVING.push({ m: H1, k: 'head' }, { m: R1, k: 'rotor', s: 1.35 - v * 0.12 });
    lawnG(g, 40, 6, 6);
    glow(-2.1, 1.2, 2.6, 4, '#b8ffb0', 0.5);
  },
  green({ b, g, K, glow, v }) {
    K.pad('paving', '#b0a99c');
    const n = 2 + v,
      w = 5.6,
      dz = 5.6,
      h = 1.9;
    b.of('brick')
      .box(0, 0.05, 0, w, 0.55, dz, '#8f5f4a')
      .of('concrete')
      .box(0, 0.58, 0, w + 0.12, 0.08, dz + 0.12, '#c9c3b6');
    b.of('earth').box(0, 0.5, 0, w - 0.4, 0.12, dz - 0.4, '#5b4632');
    // rows of green under the glass
    const rows = 4;
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < 9; j++) {
        const x = -2 + (i * 4) / (rows - 1),
          z = -2.2 + j * 0.55,
          q = 0.24 + 0.08 * Math.sin(i * 5 + j * 3);
        b.of('grass').add(
          new T.IcosahedronGeometry(q, 1).scale(1, 1.25, 1),
          x,
          0.75 + q * 0.7,
          z,
          ['#5f9a3e', '#7fb04c', '#4a8236'][(i + j) % 3],
        );
        if ((i + j) % 2) b.of('smooth').ball(x + 0.15, 0.82 + q, z + 0.12, 0.075, i % 2 ? '#d63a26' : '#f0a028', 0, 1);
      }
    // ribs, walls of glass and a roof of glass
    const x1 = w / 2 - 0.08,
      z1 = dz / 2 - 0.08,
      top = h + 1.35;
    b.of('metal');
    for (let i = 0; i <= n + 2; i++) {
      const z = -z1 + (i * 2 * z1) / (n + 2);
      for (const s of [-1, 1])
        b.box(s * x1, 0.62, z, 0.07, h - 0.62, 0.07, '#e6e9e6').limb([s * x1, h, z], [0, top, z], 0.036, 0.036, '#e6e9e6', 6);
    }
    for (const s of [-1, 1]) b.box(s * x1, h, 0, 0.08, 0.08, dz, '#e6e9e6').box(s * x1, 1.25, 0, 0.05, 0.05, dz, '#e6e9e6');
    b.box(0, top - 0.03, 0, 0.12, 0.1, dz + 0.1, '#d8dcd8');
    for (const s of [-1, 1])
      b.box(-x1 / 2 - 0.3, 0.62, s * z1, 0.06, h + 0.2, 0.06, '#e6e9e6')
        .box(x1 / 2 + 0.3, 0.62, s * z1, 0.06, h + 0.2, 0.06, '#e6e9e6')
        .box(0, h, s * z1, w, 0.07, 0.07, '#e6e9e6');
    const G1 = new Batch(),
      sl = Math.hypot(x1, top - h),
      a = Math.atan2(top - h, x1);
    G1.of('glass');
    for (const s of [-1, 1]) {
      G1.add(new T.PlaneGeometry(dz - 0.1, h - 0.62), s * (x1 + 0.03), (h + 0.62) / 2, 0, '#dff2ee', 0, (s * Math.PI) / 2)
        .add(new T.PlaneGeometry(w - 0.1, h - 0.62), 0, (h + 0.62) / 2, s * (z1 + 0.03), '#dff2ee', 0, s > 0 ? 0 : Math.PI)
        .add(new T.PlaneGeometry(sl, dz).rotateX(-Math.PI / 2).rotateZ(-s * a), (s * x1) / 2, (h + top) / 2 + 0.03, 0, '#dff2ee');
      const t3 = new T.BufferGeometry();
      t3.setAttribute(
        'position',
        new T.Float32BufferAttribute(s > 0 ? [-x1, h, 0, x1, h, 0, 0, top, 0] : [x1, h, 0, -x1, h, 0, 0, top, 0], 3),
      );
      t3.computeVertexNormals();
      G1.add(t3, 0, 0, s * (z1 + 0.03), '#dff2ee');
    }
    const gm = G1.mesh(0);
    gm.material = greenM;
    gm.castShadow = false;
    gm.renderOrder = 3;
    g.add(gm);
    b.of('metal').cyl(2.4, 0.6, -3.0, 0.45, 0.45, 1.9 + v * 0.3, '#8a9a94', 0, 22);
    glow(0, 1.6, 0, 7, '#ffd9ff', 0.9);
  },
  snap({ b, g, K, S, glow, v }) {
    K.pad('concrete', '#8f8f8c');
    // a round house of concrete, half in the ground. Behind the glass stand the copies
    const h = 2.3 + v * 0.55;
    b.of('concrete').cyl(0, 0.05, -0.3, 2.75, 2.95, 0.5, '#8a867d', 0, 48).cyl(0, 0.5, -0.3, 2.55, 2.65, h, '#b9b4a8', 0, 48);
    b.of('metal').cyl(0, h + 0.45, -0.3, 2.72, 2.72, 0.16, '#5d6568', 0, 48);
    b.of('smooth').add(new T.SphereGeometry(2.55, 44, 12, 0, 6.3, 0, 1.571).scale(1, 0.34, 1), 0, h + 0.6, -0.3, '#dfe3e2');
    for (let i = 0; i < 16; i++) {
      const a = i * 0.3927;
      b.of('metal').box(Math.sin(a) * 2.62, 0.5, -0.3 + Math.cos(a) * 2.62, 0.16, h, 0.14, '#6b7478', 0, a);
      if (i % 2 === 0 || Math.cos(a) > 0.85) continue;
      b.of('smooth').add(
        new T.BoxGeometry(0.62, h - 0.7, 0.06),
        Math.sin(a) * 2.6,
        0.55 + h / 2,
        -0.3 + Math.cos(a) * 2.6,
        '#12171a',
        0,
        a,
      );
      for (let q = 0; q < h * 3; q++)
        b.of('light').add(
          new T.BoxGeometry(0.46, 0.035, 0.03),
          Math.sin(a) * 2.64,
          1.05 + q * 0.29,
          -0.3 + Math.cos(a) * 2.64,
          (q + i) % 4 ? '#35dcff' : LED,
          1.8,
          a,
        );
    }
    // the door of a camera: six blades that close
    b.of('metal')
      .add(new T.TorusGeometry(0.95, 0.13, 12, 40), 0, 1.45, 2.42, '#aeb5b8')
      .add(new T.CylinderGeometry(0.93, 0.93, 0.08, 40), 0, 1.45, 2.38, '#2b3236', 0, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++)
      b.of('metal').add(
        new T.BoxGeometry(0.5, 0.86, 0.03).translate(0.2, 0.42, 0).rotateZ(i * 1.0472),
        0,
        1.45,
        2.44 + (i % 2) * 0.012,
        i % 2 ? '#7b858a' : '#8f999e',
      );
    b.of('light').add(new T.CylinderGeometry(0.17, 0.17, 0.03, 6), 0, 1.45, 2.47, '#35dcff', 2.4, 0, Math.PI / 2);
    S('SNAPSHOT', 1.9, 0.36, '#fff', 0, h + 0.2, 2.5, '#1d2a30');
    K.lampPost(2.8, 2.8, 2.6);
    bushes(g, [
      [-2.5, 2.5, 0.6],
      [-2.9, -2.8, 0.6],
    ]);
    glow(0, 1.6, 3.1, 6, '#9fe8ff', 1);
  },
  hall({ b, g, K, S, glow, v }) {
    K.pad('paving', '#b5ad9f');
    const h = 2.9 + (v - 1) * 1.9;
    b.of('concrete').box(0, 0.05, -0.5, 6.1, 0.5, 5.1, '#a39d91');
    b.of('brick').box(0, 0.5, -0.5, 5.8, h, 4.8, '#9a5a44');
    for (const x of [-2.9, -1.05, 1.05, 2.9]) b.of('concrete').box(x, 0.5, 1.93, 0.3, h, 0.16, '#d5cfc0');
    b.of('concrete').box(0, h + 0.42, -0.5, 6.15, 0.24, 5.15, '#d5cfc0');
    for (let q = 0; q < v; q++) for (const x of [-2, 2]) K.win('z', 1.9, x, 1.15 + q * 1.9, 0.95, 1.35, { q: 0.9 });
    for (let q = 1; q < v; q++) K.win('z', 1.9, 0, 1.15 + q * 1.9, 1.1, 1.35, { q: 0.9 });
    K.rows('x', 2.9, -0.5, 4.6, 1.15, v, 1.9, 3, { w: 0.85, h: 1.35, q: 0.7 });
    // steps, a door for two, a balcony for speeches
    for (let i = 0; i < 3; i++) b.of('concrete').box(0, 0.05, 2.85 - i * 0.3, 2.7 - i * 0.2, 0.17 * (i + 1), 0.5, '#c4beb0');
    K.door('z', 1.92, 0, '#4a2f1e', 1.35, 2.05, 1);
    b.of('concrete').box(0, 2.72, 2.35, 2.3, 0.14, 0.95, '#d5cfc0');
    for (const s of [-1, 1]) b.of('concrete').cyl(s * 0.98, 0.5, 2.62, 0.11, 0.13, 2.24, '#e2dccd', 0, 18);
    K.rail(-1.1, 2.78, 1.1, 2.78, 2.86, 0.6, '#2f3538', 0.28);
    b.of('tiles').gable(0, h + 0.64, -0.5, 4.9, 1.25, 5.9, '#5a4038', 0.16, 1, ['brick', '#9a5a44']);
    // the tower with a clock on each side
    const y = h + 1.0,
      z = 0.9;
    b.of('concrete')
      .box(0, y - 0.2, z, 1.65, 0.2, 1.65, '#d5cfc0')
      .of('brick')
      .box(0, y, z, 1.45, 1.9, 1.45, '#9a5a44')
      .of('concrete')
      .box(0, y + 1.9, z, 1.75, 0.18, 1.75, '#d5cfc0');
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708,
        q = (r, u, y1) => [Math.sin(a) * r + Math.cos(a) * u, y + y1, z + Math.cos(a) * r - Math.sin(a) * u];
      b.of('gold').add(new T.TorusGeometry(0.47, 0.045, 10, 36), ...q(0.75, 0, 1.05), '#c9a24a', 0, a);
      b.of('light').add(new T.CircleGeometry(0.45, 32), ...q(0.745, 0, 1.05), '#fff3d6', 0.9, a);
      b.of('smooth')
        .add(new T.BoxGeometry(0.045, 0.34, 0.02).translate(0, 0.15, 0).rotateZ(-0.9), ...q(0.765, 0, 1.05), '#15181a', 0, a)
        .add(new T.BoxGeometry(0.055, 0.24, 0.02).translate(0, 0.1, 0).rotateZ(2.2), ...q(0.765, 0, 1.05), '#15181a', 0, a);
    }
    b.of('metal')
      .add(new T.ConeGeometry(1.2, 1.5, 4).toNonIndexed(), 0, y + 2.8, z, '#4f7a68', 0, Math.PI / 4)
      .of('gold')
      .ball(0, y + 3.6, z, 0.11, '#c9a24a', 0, 1);
    b.of('metal').cyl(0, y + 3.6, z, 0.022, 0.03, 1.5, '#c9cdce', 0, 8);
    // cream, green, cream: the colours of the town
    flagOn(g, 1.15, 0.66, y + 4.75, '#f1ead8', 0, z, (x1, y1, c) => y1 > 0.33 && y1 < 0.67 && c.set('#1f9a3a'));
    S('TOWN HALL', 1.75, 0.3, '#fff', 0, 2.5, 2.88, '#2a3a30');
    for (const x of [-2.9, 2.9]) K.lampPost(x, 2.95, 2.6);
    bushes(g, [
      [-2.1, 2.55, 0.65],
      [2.1, 2.55, 0.65],
    ]);
    glow(0, 2.3, 3.3, 7.5, '#ffd9a0', 1.2);
  },
  museum({ b, g, K, S, glow, v }) {
    K.pad('paving', '#bdb6a8');
    const h = 2.7 + v * 0.55;
    for (let i = 0; i < 4; i++) b.of('concrete').box(0, 0.05, 0.1 - i * 0.13, 6.5 - i * 0.3, 0.15 * (i + 1), 6.2 - i * 0.3, '#cfc8b9');
    b.of('plaster').box(0, 0.65, -0.9, 5.4, h, 3.7, '#dcd3bf');
    // six columns and the roof they carry
    for (let i = 0; i < 6; i++) {
      const x = -2.45 + i * 0.98;
      b.of('concrete')
        .cyl(x, 0.65, 1.75, 0.19, 0.23, h, '#e8e1d0', 0, 20)
        .box(x, 0.65, 1.75, 0.56, 0.12, 0.56, '#d9d2c1')
        .box(x, h + 0.52, 1.75, 0.54, 0.13, 0.54, '#d9d2c1');
      for (let q = 0; q < 10; q++)
        b.of('concrete').add(
          new T.CylinderGeometry(0.02, 0.022, h - 0.3, 6),
          x + Math.sin(q * 0.628) * 0.205,
          0.65 + h / 2,
          1.75 + Math.cos(q * 0.628) * 0.205,
          '#d5cdbb',
        );
    }
    b.of('concrete').box(0, h + 0.65, 0.05, 5.95, 0.5, 4.6, '#e2dac8');
    b.of('metal').gable(0, h + 1.15, 0.05, 4.5, 1.05, 5.85, '#6d8a80', 0.1, 1, ['concrete', '#e2dac8']);
    K.door('z', 0.98, 0, '#3a2a1e', 1.3, 2.15, 1);
    for (const x of [-1.8, 1.8]) K.win('z', 0.96, x, 1.35, 0.85, 1.5, { q: 1 });
    K.rows('x', 2.7, -0.9, 3.4, 1.35, 1, 2, 3, { w: 0.7, h: h - 1.4, q: 0.9 });
    S('MUSEUM', 2.5, 0.34, '#fff', 0, h + 1.08, 2.4, '#2f2a22');
    // in the gable: a coil of hashes, the shell of a snail
    const pts = Array.from({ length: 46 }, (_, i) =>
      V(Math.cos(i * 0.36) * (0.06 + i * 0.0062), h + 1.62 + Math.sin(i * 0.36) * (0.06 + i * 0.0062), 2.4),
    );
    b.of('gold').add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, 0.035, 8), 0, 0, 0, '#c9a24a');
    // two banners that tell what is inside
    for (const s of [-1, 1]) b.of('cloth').box(s * 2.45, 1.3, 2.02, 0.42, 1.7, 0.03, s > 0 ? '#1f7a38' : '#a5371f');
    for (const s of [-1, 1]) {
      b.of('concrete').box(s * 2.75, 0.05, 2.95, 0.6, 0.6, 0.6, '#c4beb0');
      const q = new Batch(),
        [m, c] = snailM();
      for (const [x, k] of [
        [m, '#b08a3c'],
        [c, '#c9a24a'],
      ]) {
        const o = new T.BufferGeometry();
        o.setAttribute('position', new T.Float32BufferAttribute(x.p, 3));
        o.setAttribute('normal', new T.Float32BufferAttribute(x.n, 3));
        o.setIndex([...x.ix]);
        q.of('gold').add(o.scale(0.42, 0.42, 0.42), 0, 0, 0, k);
      }
      b.into(q, new T.Matrix4().makeRotationY(0).setPosition(s * 2.75, 0.65, 2.95));
    }
    glow(0, 2.2, 2.6, 7.5, '#ffe0ae', 1.2);
  },
  surf({ b, g, K, S, glow, v }) {
    K.pad('concrete', '#a7a297');
    b.of('sand').box(0, 0.0, 0, 6.5, 0.13, 6.5, '#e8d6a8');
    // a wooden hut on short legs, open to the front
    b.of('boards').box(-0.6, 0.35, -1.2, 5, 0.14, 3.6, '#b98d5c');
    for (const x of [-2.9, -0.6, 1.7]) for (const z of [-2.8, 0.4]) b.of('boards').box(x, 0.05, z, 0.16, 0.35, 0.16, '#7d5a38');
    b.of('siding')
      .box(-0.6, 0.49, -2.7, 4.7, 2.3, 0.14, '#e9e1cf')
      .box(-2.88, 0.49, -1.5, 0.14, 2.3, 2.5, '#e9e1cf')
      .box(1.68, 0.49, -1.5, 0.14, 2.3, 2.5, '#e9e1cf');
    b.of('boards').box(-0.6, 0.49, -0.32, 3.1, 0.95, 0.34, '#2a9aa8').box(-0.6, 1.44, -0.3, 3.3, 0.08, 0.6, '#d9b27c');
    for (const x of [-2.85, 1.65]) b.of('boards').cyl(x, 0.45, 0.45, 0.075, 0.085, 2.4, '#8b6a48', 0, 12);
    // a roof of palm leaves, in layers
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1])
        b.of('cloth').add(
          new T.BoxGeometry(5.7 - i * 0.1, 0.09, 0.95),
          -0.6,
          2.95 + i * 0.3,
          -1.2 + s * (2.05 - i * 0.55),
          i % 2 ? '#c9a862' : '#b8954f',
          0,
          0,
          s * 0.52,
        );
    b.of('boards').limb([-3.5, 4.05, -1.2], [2.3, 4.05, -1.2], 0.07, 0.07, '#7d5a38', 10);
    // boards in a rack, one more for every level
    const col1 = ['#f1ead8', '#e4573d', '#2fae7c', '#f2b632', '#4a8fd0', '#ff8fb0'],
      st = ['#1f9a3a', '#f1ead8', '#f1ead8', '#a5371f', '#f1ead8', '#f1ead8'];
    for (let i = 0; i < 3 + v; i++) {
      const at1 = new T.Matrix4().makeRotationY(-0.6).setPosition(2.55 - i * 0.08, 1.4, 2.4 - i * 0.62),
        q = new Batch();
      q.of('paint')
        .add(new T.SphereGeometry(1, 26, 18).scale(0.27, 1.22, 0.05), 0, 0, 0, col1[i])
        .add(new T.SphereGeometry(1, 22, 14).scale(0.055, 1.2, 0.054), 0, 0, 0, st[i]);
      b.into(q, at1);
    }
    b.of('boards').limb([2.75, 0.95, 2.75], [2.2, 0.95, 0.2], 0.05, 0.05, '#7d5a38', 8);
    // two chairs, a parasol and a chair for the lifeguard
    const px = -1.5,
      pz = 1.9;
    b.of('metal').cyl(px, 0.1, pz, 0.035, 0.035, 2.1, '#e6e9e6', 0, 10);
    for (let i = 0; i < 8; i++)
      b.of('cloth')
        .add(new T.CylinderGeometry(0.03, 1.3, 0.5, 6, 1, true, i * 0.7854, 0.7854), px, 2.15, pz, i % 2 ? '#f1ead8' : '#e4573d')
        .add(
          new T.CylinderGeometry(0.03, 1.3, 0.5, 6, 1, true, i * 0.7854, 0.7854).scale(-1, 1, 1),
          px,
          2.14,
          pz,
          i % 2 ? '#e4dccb' : '#c9482f',
        );
    for (const s of [-1, 1])
      b.of('boards')
        .add(new T.BoxGeometry(0.55, 0.06, 1.15), px + s * 0.62, 0.38, pz + 0.35, '#d9b27c')
        .add(new T.BoxGeometry(0.55, 0.06, 0.75), px + s * 0.62, 0.62, pz - 0.48, '#d9b27c', 0, 0, 0.75)
        .box(px + s * 0.62, 0.1, pz + 0.75, 0.5, 0.28, 0.06, '#8b6a48')
        .box(px + s * 0.62, 0.1, pz - 0.1, 0.5, 0.28, 0.06, '#8b6a48');
    b.of('metal').cyl(-2.9, 0.1, 2.9, 0.045, 0.06, 4.4, '#e6e9e6', 0, 10);
    flagOn(g, 1.2, 0.72, 4.05, '#f2b632', -2.9, 2.9, (x, y, c) => y > 0.5 && c.set('#d8352a'));
    S('SURF CLUB', 2.1, 0.4, '#fff', -0.6, 2.62, 0.62, '#1f6f7a');
    glow(-0.6, 2, 0.6, 7, '#ffcf94', 1.1);
  },
  play({ b, g, K, glow }) {
    K.pad('concrete', '#a7a297', '#c9cdb0');
    b.of('sand').box(-1.3, 0.02, 1.3, 3.2, 0.13, 3.0, '#e8d6a8');
    for (const [x, z, w, d] of [
      [-1.3, -0.2, 3.4, 0.16],
      [-1.3, 2.85, 3.4, 0.16],
      [-2.95, 1.3, 0.16, 3.1],
      [0.35, 1.3, 0.16, 3.1],
    ])
      b.of('boards').box(x, 0.04, z, w, 0.24, d, '#a87a4c');
    // a tower with a slide
    for (const x of [-2.5, -1.3]) for (const z of [0.3, 1.5]) b.of('boards').cyl(x, 0.1, z, 0.07, 0.08, 2.6, '#8b6a48', 0, 12);
    b.of('boards').box(-1.9, 1.35, 0.9, 1.4, 0.09, 1.4, '#b98d5c');
    b.of('cloth').add(new T.ConeGeometry(1.15, 0.85, 4).toNonIndexed(), -1.9, 3.1, 0.9, '#e4573d', 0, Math.PI / 4);
    for (const s of [-1, 1]) b.of('smooth').limb([-1.2, 1.5, 0.9 + s * 0.3], [0.1, 0.3, 0.9 + s * 0.3], 0.05, 0.05, '#f2b632', 8);
    b.of('metal').add(new T.BoxGeometry(1.8, 0.04, 0.6), -0.55, 0.88, 0.9, '#dfe4e6', 0, 0, 0, -0.745);
    for (let i = 0; i < 5; i++) b.of('metal').limb([-2.62, 0.3 + i * 0.26, 0.6], [-2.62, 0.3 + i * 0.26, 1.2], 0.025, 0.025, '#c9cdce', 6);
    // swings that move with the wind
    for (const x of [0.4, 2.9])
      for (const s of [-1, 1]) b.of('metal').limb([x, 0.05, -1.7 + s * 0.85], [x, 2.5, -1.7], 0.05, 0.05, '#2f7fc0', 8);
    b.of('metal').limb([0.4, 2.5, -1.7], [2.9, 2.5, -1.7], 0.055, 0.055, '#2f7fc0', 10);
    for (const [x, p] of [
      [1.15, 0],
      [2.15, 1.4],
    ]) {
      const q = new Batch();
      for (const s of [-1, 1]) q.of('metal').limb([s * 0.2, 0, 0], [s * 0.2, -1.85, 0], 0.012, 0.012, '#8a9194', 5);
      q.of('rubber').rb(0, -1.87, 0, 0.5, 0.05, 0.22, 0.02, '#c8352b');
      const m = q.mesh(0);
      m.position.set(x, 2.48, -1.7);
      g.add(m);
      MOVING.push({ m, k: 'swing', a: 0.22, p });
    }
    // a roundabout, and a snail on a spring
    const r = new Batch();
    r.of('smooth').cyl(0, 0, 0, 0.85, 0.85, 0.09, '#2fae7c', 0, 36);
    for (let i = 0; i < 4; i++)
      r.of('metal').limb(
        [Math.sin(i * 1.571) * 0.7, 0.05, Math.cos(i * 1.571) * 0.7],
        [Math.sin(i * 1.571) * 0.35, 0.75, Math.cos(i * 1.571) * 0.35],
        0.028,
        0.028,
        '#f2b632',
        8,
      );
    r.of('metal')
      .cyl(0, 0.05, 0, 0.05, 0.05, 0.75, '#c9cdce', 0, 10)
      .add(new T.TorusGeometry(0.35, 0.028, 8, 28).rotateX(Math.PI / 2), 0, 0.76, 0, '#f2b632');
    const m2 = r.mesh(0);
    m2.position.set(2.1, 0.12, 1.9);
    g.add(m2);
    MOVING.push({ m: m2, k: 'round' });
    K.bench(-1.4, -2.6, Math.PI).lampPost(2.9, -2.9, 2.5);
    bushes(g, [
      [-2.8, -2.6, 0.7],
      [2.9, 0.1, 0.6],
    ]);
    lawnG(g, 40, 6, 6);
    glow(2.9, 2.4, -2.9, 6);
  },
  gate({ b, g, K, S, glow }) {
    K.pad('paving', '#b7afa1');
    // two pillars of slate and an arch of steel, with the name of the chain on both sides
    for (const s of [-1, 1]) {
      b.of('rock')
        .box(s * 2.55, 0.05, 0, 1.0, 0.5, 1.25, '#8f8b83')
        .box(s * 2.55, 0.55, 0, 0.78, 3.0, 0.95, '#b9b2a4');
      b.of('concrete').box(s * 2.55, 3.5, 0, 1.0, 0.18, 1.15, '#d5cfc0');
      b.of('light').ball(s * 2.55, 3.98, 0, 0.24, '#fff0c8', 2.2, 2);
      b.of('metal').cyl(s * 2.55, 3.66, 0, 0.1, 0.16, 0.14, '#2c3033', 0, 14);
    }
    const arc = (r, k, c, z) => b.of(k).add(new T.TorusGeometry(r, 0.055, 8, 44, 2.0).rotateZ(0.571), 0, 1.55, z, c);
    for (const z of [-0.2, 0.2]) {
      arc(2.6, 'metal', '#2f3a36', z);
      arc(3.35, 'metal', '#2f3a36', z);
    }
    for (let i = 0; i < 15; i++) {
      const a = 0.62 + i * 0.136;
      b.of('metal').limb(
        [Math.cos(a) * 2.6, 1.55 + Math.sin(a) * 2.6, 0],
        [Math.cos(a + 0.07) * 3.35, 1.55 + Math.sin(a + 0.07) * 3.35, 0],
        0.025,
        0.025,
        '#2f3a36',
        6,
      );
    }
    S('SOLANA CLASSIC', 3.1, 0.44, '#fff', 0, 4.4, 0.34, '#14251c');
    const m = sign('SOLANA CLASSIC', 3.97, 0.563, '#fff', 0, '#14251c');
    m.rotation.y = Math.PI;
    m.position.set(0, 4.4, 0.18);
    g.add(m);
    K.led('z', 0.36, 0, 4.02, 3.9, 0.04).led('z', 0.36, 0, 4.72, 3.9, 0.04);
    b.of('gold')
      .add(new T.TorusGeometry(0.3, 0.07, 12, 30), 0, 5.2, 0.05, '#c9a24a')
      .add(new T.TorusGeometry(0.15, 0.06, 10, 24), 0, 5.2, 0.05, '#c9a24a');
    glow(-2.55, 3.4, 0.6, 6);
    glow(2.55, 3.4, 0.6, 6);
  },
};
const greenM = std({ color: 0xcfe8e2, transparent: true, opacity: 0.24, roughness: 0.06, metalness: 0.1, depthWrite: false });
