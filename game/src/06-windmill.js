/* ================= The windmill: a stone foot, a white tower, a cap of shingles and four sails =================
   K is the kit for doors and windows. The sails are a mesh of their own, because they turn. */
function millBody(b, K) {
  // the foot: a ring of large stones on the ground, and courses that get smaller
  b.of('rock').cyl(0, -1.4, 0, 1.86, 2.32, 4.3, '#cbc4b6', 0, 40);
  for (let i = 0; i < 18; i++) {
    const a = i * 0.349,
      s = 0.9 + 0.25 * Math.sin(i * 7.3);
    b.rb(Math.sin(a) * 2.34, 0.06, Math.cos(a) * 2.34, 0.66 * s, 0.42 * s, 0.42, 0.12, ['#b9b2a4', '#d2cbbd', '#a9a396'][i % 3], 0, a);
  }
  b.of('concrete').cyl(0, 2.84, 0, 1.98, 1.92, 0.14, '#b8b1a3', 0, 40);
  // the tower swings in a little towards the top
  b.of('plaster').add(
    new T.LatheGeometry(
      [
        [1.76, 2.95],
        [1.66, 3.5],
        [1.52, 4.4],
        [1.42, 5.4],
        [1.38, 6.35],
        [1.44, 6.5],
      ].map(q => new T.Vector2(...q)),
      40,
    ),
    0,
    0,
    0,
    '#e2dac8',
  );
  b.of('boards');
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.39;
    b.limb([Math.sin(a) * 1.75, 2.98, Math.cos(a) * 1.75], [Math.sin(a) * 1.4, 6.4, Math.cos(a) * 1.4], 0.055, 0.045, '#6e5136', 7);
  }
  for (const [y, r] of [
    [4.35, 1.55],
    [6.38, 1.43],
  ])
    b.add(new T.TorusGeometry(r, 0.06, 8, 40).rotateX(Math.PI / 2), 0, y, 0, '#6e5136');
  // the gallery: planks, braces and a rail all around
  for (let i = 0; i < 24; i++) {
    const a = i * 0.2618;
    b.add(new T.BoxGeometry(0.52, 0.09, 0.78).translate(0, 0, 2.14), 0, 3.0, 0, ['#8b6a48', '#7d5c3c', '#997653'][i % 3], 0, a);
    if (i % 2) continue;
    const s = Math.sin(a),
      c = Math.cos(a);
    b.limb([s * 1.86, 2.35, c * 1.86], [s * 2.42, 2.94, c * 2.42], 0.05, 0.05, '#6e5136', 6).limb(
      [s * 2.44, 3.0, c * 2.44],
      [s * 2.44, 3.78, c * 2.44],
      0.045,
      0.04,
      '#6e5136',
      6,
    );
  }
  for (const y of [3.42, 3.8]) b.add(new T.TorusGeometry(2.44, y > 3.5 ? 0.05 : 0.03, 7, 48).rotateX(Math.PI / 2), 0, y, 0, '#7d5c3c');
  // the cap: rows of shingles over one another, a ball on top, a dormer where the shaft comes out
  for (let i = 0; i < 7; i++) {
    const r0 = 1.86 - i * 0.255,
      r1 = 1.86 - (i + 1) * 0.255 + 0.03;
    b.of('tiles').add(
      new T.CylinderGeometry(Math.max(0.05, r1), r0, 0.34, 32, 1, true),
      0,
      6.62 + i * 0.27,
      0,
      ['#8a4a38', '#7f4334', '#944f3c'][i % 3],
    );
  }
  b.of('boards').cyl(0, 6.42, 0, 1.7, 1.52, 0.1, '#5b4030', 0, 32);
  b.of('gold').ball(0, 8.55, 0, 0.13, '#c9a24a', 0, 2).cyl(0, 8.6, 0, 0.015, 0.03, 0.5, '#c9a24a', 0, 8);
  b.of('boards')
    .rb(0, 6.55, 1.15, 0.95, 0.85, 1.0, 0.05, '#7d5c3c')
    .of('tiles')
    .gable(0, 6.95, 1.2, 1.0, 0.42, 1.0, '#8a4a38', 0.12, 0, ['boards', '#7d5c3c'])
    .of('metal')
    .add(new T.CylinderGeometry(0.13, 0.15, 1.3, 16), 0, 6.55, 1.75, '#4d5558', 0, 0, Math.PI / 2);
  // behind it the long pole with which the miller turns the cap into the wind
  b.of('boards')
    .limb([0, 6.6, -1.3], [0, 3.35, -2.75], 0.08, 0.06, '#6e5136', 8)
    .limb([-0.55, 6.5, -1.2], [0, 3.6, -2.64], 0.05, 0.04, '#6e5136', 6)
    .limb([0.55, 6.5, -1.2], [0, 3.6, -2.64], 0.05, 0.04, '#6e5136', 6);
  // windows, a door with two steps, and what the miller left outside
  K.win('z', 1.6, 0, 4.45, 0.6, 0.85, { q: 1, sh: '#4a5d52' });
  K.win('x', 1.5, 0, 5.1, 0.5, 0.7, { q: 0.8, sh: '#4a5d52' });
  b.of('boards');
  K.slab('z', 2.06, 0, 0.1, 1.1, 2.05, 0.12, '#5b4030');
  b.of('rock').box(0, -0.2, 2.42, 1.5, 0.32, 0.55, '#bdb6a8').box(0, -0.2, 2.72, 1.8, 0.2, 0.5, '#aaa396');
  b.of('metal').add(new T.TorusGeometry(0.07, 0.014, 6, 16), 0.32, 1.1, 2.14, '#23282b');
  for (const [x, z, a, k] of [
    [1.25, 2.3, 0.3, '#c9b98f'],
    [1.62, 2.05, -0.5, '#b9a87c'],
    [1.42, 2.42, 1.2, '#d0c198'],
  ])
    b.of('cloth')
      .add(new T.SphereGeometry(0.27, 14, 10).scale(0.95, 1.25, 0.8), x, 0.3, z, k, 0, a)
      .cyl(x, 0.58, z, 0.05, 0.09, 0.14, k, 0, 8);
  b.of('rock')
    .add(new T.CylinderGeometry(0.62, 0.62, 0.2, 28), -1.5, 0.52, 2.12, '#b9b2a4', 0, -0.6, Math.PI / 2 - 0.25)
    .add(new T.TorusGeometry(0.13, 0.05, 8, 18), -1.44, 0.55, 2.23, '#5b4030', 0, -0.6, -0.25);
}
/* four sails of lattice and cloth. They are twisted a little, so the wind can push them */
function millSails() {
  const s = new Batch();
  for (let k = 0; k < 4; k++) {
    const z = (k * Math.PI) / 2,
      put1 = (g, c, m = 'boards') => s.of(m).add(g, 0, 0, 0, c, 0, 0, 0, z),
      tw = y => 0.34 - y * 0.062; // more at the hub, less at the tip
    put1(new T.CylinderGeometry(0.05, 0.095, 4.3, 8).translate(0, 2.15, 0), '#6e5136');
    for (let q = 0; q < 12; q++) {
      const y = 0.85 + q * 0.3;
      put1(new T.BoxGeometry(1.06, 0.035, 0.04).translate(0.36, 0, 0).rotateY(tw(y)).translate(0, y, 0.03), '#8b6f50');
    }
    for (const x of [-0.15, 0.36, 0.87])
      for (let q = 0; q < 4; q++) {
        const y = 0.85 + q * 0.83 + 0.41;
        put1(new T.BoxGeometry(0.035, 0.86, 0.035).translate(x, 0, 0).rotateY(tw(y)).translate(0, y, 0.03), '#7d5c3c');
      }
    // the cloth bulges between its ropes
    const g = new T.PlaneGeometry(0.98, 3.1, 8, 20),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 0.38,
        y = p.getY(i) + 2.45,
        a = tw(y),
        d = -0.03 - 0.07 * Math.cos((x - 0.38) * 3.1) * (0.6 + 0.4 * Math.abs(Math.sin(y * 3.8)));
      p.setXYZ(i, x * Math.cos(a) + d * Math.sin(a), y, d * Math.cos(a) - x * Math.sin(a));
    }
    g.computeVertexNormals();
    const back = g.clone();
    back.index.array.reverse();
    for (let i = 0; i < back.attributes.normal.array.length; i++) back.attributes.normal.array[i] *= -1;
    put1(g, k % 2 ? '#e4dac2' : '#dbcfb4', 'cloth');
    put1(back, '#c9bda2', 'cloth');
  }
  s.of('metal')
    .add(new T.CylinderGeometry(0.24, 0.3, 0.34, 20), 0, 0, 0, '#4d5558', 0, 0, Math.PI / 2)
    .add(new T.SphereGeometry(0.2, 18, 10, 0, 6.3, 0, 1.6), 0, 0, 0.16, '#5b6366', 0, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++)
    s.add(new T.BoxGeometry(0.22, 0.6, 0.12).translate(0, 0.32, 0), 0, 0, 0, '#4d5558', 0, 0, 0, (i * Math.PI) / 2);
  return s;
}
/* where the windmill stands on this block, for its sound and what the wind carries */
const MILL = { on: false, x: 0, y: 0, z: 0, a: 0 };
