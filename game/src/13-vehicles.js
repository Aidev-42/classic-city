/* ================= Vehicles ================= */
const RIDE = {
    kart: { sp: 20, r: 0.85 },
    truck: { sp: 15, r: 1.1 },
    hover: { sp: 26, r: 0.85, water: 1 },
    ship: { sp: 25, r: 1.4, fly: 9 },
  },
  veh = {};
{
  const WH = [],
    wheel = (x, z, r, w) => WH.push([x, z, r, w]),
    wheelG = (r, w) => {
      const b = new Batch(),
        x = 0,
        z = 0,
        y = 0;
      b.of('smooth')
        .add(new T.TorusGeometry(r * 0.76, r * 0.27, 12, 26).rotateY(Math.PI / 2).scale(w / (r * 0.54), 1, 1), x, y, z, '#1a1c1d')
        .of('metal')
        .add(new T.CylinderGeometry(r * 0.55, r * 0.55, w * 0.72, 22), x, y, z, '#a9b0b2', 0, 0, 0, Math.PI / 2)
        .of('smooth')
        .add(new T.CylinderGeometry(r * 0.16, r * 0.16, w * 0.82, 14), x, y, z, '#33383a', 0, 0, 0, Math.PI / 2);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        b.of('metal').add(new T.BoxGeometry(w * 0.78, r * 0.5, r * 0.13).translate(0, r * 0.3, 0), 0, 0, 0, '#6d7578', 0, 0, a);
      }
      return b.mesh('free');
    },
    mk = id => {
      const b = new Batch();
      if (id === 'kart') {
        b.of('smooth')
          .rb(0, 0.42, -0.05, 1.05, 0.22, 2.5, 0.09, '#23282b')
          .rb(0, 0.6, 0.95, 0.95, 0.34, 0.85, 0.16, '#a3281f')
          .rb(0, 0.5, 1.4, 1.45, 0.14, 0.3, 0.06, '#23282b')
          .rb(-0.62, 0.55, -0.1, 0.24, 0.34, 1.2, 0.1, '#a3281f')
          .rb(0.62, 0.55, -0.1, 0.24, 0.34, 1.2, 0.1, '#a3281f')
          .rb(0, 0.62, -1.05, 0.95, 0.4, 0.55, 0.12, '#23282b')
          .rb(0, 0.86, -0.55, 0.6, 0.7, 0.14, 0.06, '#1d1f21', 0, 0, -0.2)
          .rb(0, 0.52, -0.25, 0.56, 0.12, 0.55, 0.05, '#1d1f21');
        b.of('metal')
          .limb([0, 0.75, 0.55], [0, 1, 0.3], 0.03, 0.03, '#8a9194', 8)
          .of('smooth')
          .add(new T.TorusGeometry(0.19, 0.03, 8, 22), 0, 1.02, 0.28, '#1a1c1d', 0, 0, -0.9)
          .of('metal')
          .rb(-0.3, 1.02, -1.15, 0.05, 0.4, 0.1, 0.02, '#8a9194')
          .rb(0.3, 1.02, -1.15, 0.05, 0.4, 0.1, 0.02, '#8a9194')
          .of('smooth')
          .rb(0, 1.22, -1.18, 1.3, 0.05, 0.36, 0.02, '#a3281f');
        b.of('light')
          .ball(-0.36, 0.64, 1.37, 0.09, '#fff2d8', 3, 1)
          .ball(0.36, 0.64, 1.37, 0.09, '#fff2d8', 3, 1)
          .box(-0.35, 0.62, -1.34, 0.2, 0.07, 0.03, '#ff3020', 2.4)
          .box(0.35, 0.62, -1.34, 0.2, 0.07, 0.03, '#ff3020', 2.4);
        for (const x of [-0.74, 0.74]) for (const z of [-0.85, 0.92]) wheel(x, z, 0.38, 0.3);
      }
      if (id === 'truck') {
        b.of('metal').rb(0, 0.78, -0.1, 1.4, 0.2, 4.4, 0.04, '#33383a');
        b.of('smooth')
          .rb(0, 1.35, 1.62, 2.05, 1, 1.35, 0.16, '#c9a23a')
          .rb(0, 2.05, 1.42, 1.92, 0.85, 0.95, 0.16, '#c9a23a')
          .rb(0, 1.05, 2.25, 1.95, 0.6, 0.4, 0.1, '#c9a23a');
        b.of('glass')
          .add(new T.PlaneGeometry(1.6, 0.6), 0, 2.08, 1.915, '#fff', 0, 0, -0.06)
          .add(new T.PlaneGeometry(0.7, 0.52), 0.972, 2.08, 1.42, '#fff', 0, Math.PI / 2)
          .add(new T.PlaneGeometry(0.7, 0.52), -0.972, 2.08, 1.42, '#fff', 0, -Math.PI / 2);
        b.of('smooth').box(0, 0.9, 2.44, 1.2, 0.34, 0.04, '#1d1f21').rb(0, 0.66, 2.45, 2.05, 0.22, 0.2, 0.05, '#8a9194');
        b.of('boards')
          .box(0, 0.95, -0.95, 2.15, 0.12, 2.9, '#8b6a48')
          .box(-1.05, 1.05, -0.95, 0.07, 0.62, 2.9, '#9c7a54')
          .box(1.05, 1.05, -0.95, 0.07, 0.62, 2.9, '#9c7a54')
          .box(0, 1.05, -2.38, 2.1, 0.62, 0.07, '#9c7a54')
          .box(0, 1.05, 0.48, 2.1, 0.9, 0.07, '#9c7a54');
        b.of('bark');
        for (let i = 0; i < 4; i++) b.limb([-0.65 + i * 0.42, 1.25, -2.1], [-0.65 + i * 0.42, 1.25, 0.2], 0.19, 0.18, '#a58b6d', 10);
        b.of('light')
          .ball(-0.78, 1.02, 2.46, 0.13, '#fff2d8', 3, 1)
          .ball(0.78, 1.02, 2.46, 0.13, '#fff2d8', 3, 1)
          .box(-0.85, 0.85, -2.44, 0.24, 0.1, 0.03, '#ff3020', 2.4)
          .box(0.85, 0.85, -2.44, 0.24, 0.1, 0.03, '#ff3020', 2.4);
        for (const x of [-0.98, 0.98]) for (const z of [-1.5, 1.6]) wheel(x, z, 0.52, 0.36);
      }
      if (id === 'hover') {
        b.of('smooth')
          .rb(0, 0.7, 0.1, 0.5, 0.36, 2.7, 0.16, '#23282b')
          .rb(0, 0.86, 0.75, 0.56, 0.36, 1.1, 0.17, '#d9d9d4')
          .rb(0, 0.96, -0.35, 0.42, 0.14, 1, 0.07, '#1a1c1d')
          .rb(0, 0.95, -1.05, 0.36, 0.3, 0.5, 0.12, '#d9d9d4', 0, 0, 0.25);
        b.of('metal')
          .limb([-0.42, 1.22, 0.75], [0.42, 1.22, 0.75], 0.03, 0.03, '#8a9194', 8)
          .limb([0, 1, 0.95], [0, 1.22, 0.75], 0.04, 0.04, '#8a9194', 8);
        for (const z of [-1.35, 1.45]) {
          b.of('metal')
            .add(new T.TorusGeometry(0.46, 0.09, 12, 30).rotateX(Math.PI / 2), 0, 0.5, z, '#5d6568')
            .limb([0, 0.52, z], [0, 0.7, z * 0.6], 0.07, 0.07, '#5d6568', 8);
          b.of('smooth').add(new T.CylinderGeometry(0.42, 0.42, 0.04, 24), 0, 0.5, z, '#15191b');
          b.of('light').add(new T.TorusGeometry(0.36, 0.025, 8, 28).rotateX(Math.PI / 2), 0, 0.43, z, '#bfe4ff', 2);
        }
        b.of('light').box(0, 0.86, 1.32, 0.3, 0.08, 0.04, '#fff2d8', 3).box(0, 0.95, -1.32, 0.24, 0.06, 0.03, '#ff3020', 2.4);
      }
      if (id === 'ship') {
        const pr = [
          [0.02, -3],
          [0.42, -2.95],
          [0.75, -2.4],
          [1.45, -1.35],
          [2.15, -0.2],
          [2.45, 0.85],
          [2.2, 1.85],
          [1.45, 2.65],
          [0.6, 3],
          [0.02, 3.05],
        ].map(q => new T.Vector2(...q));
        const c = ['#a3281f', '#e0dccf'];
        for (let i = 0; i < 16; i++) b.of('cloth').add(new T.LatheGeometry(pr, 3, i * 0.3927, 0.3927), 0, 6.4, 0, c[i % 2]);
        b.of('boards').rb(0, 0.5, 0, 1.35, 0.95, 1.35, 0.08, '#9c7448').of('smooth').rb(0, 1, 0, 1.5, 0.12, 1.5, 0.05, '#5b3f28');
        b.of('metal').cyl(0, 2.4, 0, 0.16, 0.2, 0.3, '#8a9194', 0, 14);
        b.of('light').cyl(0, 2.7, 0, 0.02, 0.11, 0.5, '#ffb050', 3.5, 10);
        b.of('smooth');
        for (const x of [-0.62, 0.62])
          for (const z of [-0.62, 0.62]) b.limb([x, 1, z], [x * 0.62, 3.6, z * 0.62], 0.018, 0.018, '#4a3f30', 5);
      }
      const m = b.mesh('free');
      for (const [x, z, r, w] of WH.splice(0)) {
        const q = wheelG(r, w);
        q.name = (z > 0 ? 'wf' : 'wb') + (x > 0 ? 1 : 0);
        q.position.set(x, r, z);
        m.add(q);
      }
      m.visible = false;
      scene.add(m);
      return m;
    };
  for (const id in RIDE) veh[id] = mk(id);
}
const label = w =>
  w === 'clock' ? 'checkpoint' : /^block /.test(w) ? 'Solana Classic block ' + (+w.split(' ')[1]).toLocaleString('en') : w;
function hang() {
  const mu = home() ? G.mural : guest?.m;
  if (!muralM || !mu) return;
  const m = tex(8, 8, c =>
    mu.forEach((k, i) => {
      c.fillStyle = PAL[k];
      c.fillRect(i % 8, i >> 3, 1, 1);
    }),
  );
  m.magFilter = T.NearestFilter;
  m.generateMipmaps = false;
  m.minFilter = T.NearestFilter;
  muralM.material.map = m;
  muralM.material.emissiveMap = m;
  muralM.material.color.set('#fff');
  muralM.material.emissive.set('#fff');
  muralM.material.emissiveIntensity = 0.12;
  muralM.material.needsUpdate = true;
}
