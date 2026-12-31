/* ================= Particles: chips, leaves, stones, sparks, drops, dust and smoke in ONE draw call =================
   All of them live in flat arrays with a fixed size, so nothing is created while you play. The live ones are always
   the first PT.n of the array: when one dies, the last one takes its place. Only the live part goes to the graphics card.
   Low keeps very few of them, Medium some, High all. What happens far away makes none. */
const PTMAX = touch ? 420 : 900,
  BIT = { dust: 0, chip: 1, leaf: 2, stone: 3, spark: 4, drop: 5, blade: 6 },
  // for each kind: gravity, how much the air slows it, how much it bounces
  PTG = new Float32Array([0, 19, 3.2, 21, 7, 15, 13]),
  PTD = new Float32Array([0.9, 0.7, 2.2, 0.3, 1.6, 0.25, 1.6]),
  PTB = new Float32Array([0, 0.3, 0, 0.38, 0.45, 0, 0]);
const PT = (() => {
  const f = k => new Float32Array(PTMAX * k);
  return {
    n: 0,
    next: 0,
    amount: 1,
    max: PTMAX,
    p: f(3),
    v: f(3),
    c: f(4),
    k: f(4),
    life: f(1),
    all: f(1),
    a: f(1),
    s: f(1),
    up: f(1),
    fl: f(1),
    spin: f(1),
  };
})();
const ptM = (() => {
  const g = new T.BufferGeometry(),
    at = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(a, k).setUsage(T.DynamicDrawUsage));
  at('position', PT.p, 3);
  at('c', PT.c, 4);
  at('k', PT.k, 4); // size, turn, kind, a number of its own
  g.setDrawRange(0, 0);
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      uniforms: { ns: { value: nsT }, h: { value: 600 }, z: { value: 1 }, day: { value: 1 } },
      vertexShader: `attribute vec4 c,k;uniform float h,z;varying vec4 C;varying vec4 K;varying float S;
        void main(){C=c;K=k;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
        gl_PointSize=max(k.x*z*projectionMatrix[1][1]*h*.5/gl_Position.w,2.);S=gl_PointSize;
        // right in front of the camera a bit would cover half the picture
        C.a*=smoothstep(.6,2.2,gl_Position.w);}`,
      fragmentShader: `uniform sampler2D ns;uniform float day;varying vec4 C;varying vec4 K;varying float S;
        float ed(float d){return smoothstep(1.3/S,-1.3/S,d);} // an edge as wide as one pixel
        void main(){vec2 q=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y);float a=0.,add=0.;vec3 c=C.rgb;
        if(K.z<.5){ // soft dust and smoke
          float n=texture2D(ns,q*.05+K.w).r;a=smoothstep(1.,.15,length(q)*2.+(n-.5)*.7);c*=(.75+.4*q.y+.2*n)*day;
        }else if(K.z>3.5&&K.z<4.5){ // a spark: a bright point with a small star
          float d=length(q)*2.;a=smoothstep(1.,0.,d);a=a*a*a+.6*smoothstep(.16,.0,min(abs(q.x),abs(q.y))*2.)*smoothstep(1.,.1,d)*.7;c*=2.6;add=1.;
        }else if(K.z>4.5&&K.z<5.5){ // a drop of water with a light side
          float d=length(q*vec2(1.5,1.))*2.;a=smoothstep(1.,.7,d)*(.35+.65*smoothstep(.2,1.,d)+.9*smoothstep(.3,.0,length(q-vec2(-.1,.14))));a=min(a,1.);c*=day*(.8+q.y);
        }else{ // solid bits tumble: they turn, and they get thin when you see their edge
          float s=sin(K.y),e=cos(K.y),w=.25+.75*abs(cos(K.y*.73+K.w*6.));vec2 r=vec2(q.x*e+q.y*s,q.y*e-q.x*s);
          r.y/=w;float l=.62+.5*w;
          if(K.z<1.5)a=ed(abs(r.x)-.44)*ed(abs(r.y)-.17-.08*K.w);
          else if(K.z<2.5){a=ed(abs(r.y)-.3*(1.-pow(abs(r.x)*2.05,1.7)));l*=.80+.32*smoothstep(.0,.03+1./S,abs(r.y))-.10*step(.7,fract((abs(r.y)*.8+r.x)*9.));}
          else if(K.z<3.5){float t=atan(r.y,r.x),n=1.2566,o=floor(.5+t/n);a=ed(cos(o*n-t)*length(r)-.27-.1*fract(sin(o*7.+K.w*40.)*9.));l*=.7+.6*fract(o*.37+K.w)+.4*r.y;}
          else a=ed(abs(r.x)-.47)*ed(abs(r.y)-.085*(1.1-abs(r.x)*2.));
          c*=l*day;
        }
        a*=C.a;if(a<.01)discard;gl_FragColor=vec4(c*a,a*(1.-add));}`,
    }),
  );
  // the size of a point is in pixels, and the picture is drawn at several sizes
  m.onBeforeRender = r => {
    const u = m.material.uniforms;
    u.h.value = r.getRenderTarget()?.height || r.domElement.height;
    m.material.uniformsNeedUpdate = true;
  };
  m.frustumCulled = false;
  m.renderOrder = 4;
  scene.add(m);
  return m;
})();
/* colours are worked out once and then kept */
const HUES = new Map(),
  hue = k => {
    let h = HUES.get(k);
    if (!h) {
      const c = new T.Color(k);
      HUES.set(k, (h = [c.r, c.g, c.b]));
    }
    return h;
  };
/* one particle: kind, place, speed, size, colour, how dense, how long, a push of its own, the height of the ground under it */
function mote(k, x, y, z, vx, vy, vz, s, h, a, l, up = 0, fl = -99) {
  const c = hue(h);
  let i = PT.n;
  if (i >= PT.max) i = PT.next = (PT.next + 1) % PT.max;
  else PT.n++;
  const j = i * 3,
    q = i * 4;
  PT.p[j] = x;
  PT.p[j + 1] = y;
  PT.p[j + 2] = z;
  PT.v[j] = vx;
  PT.v[j + 1] = vy;
  PT.v[j + 2] = vz;
  PT.c[q] = c[0];
  PT.c[q + 1] = c[1];
  PT.c[q + 2] = c[2];
  PT.c[q + 3] = 0;
  PT.k[q] = s;
  PT.k[q + 1] = Math.random() * 6.28;
  PT.k[q + 2] = k;
  PT.k[q + 3] = Math.random();
  PT.life[i] = PT.all[i] = l;
  PT.a[i] = a;
  PT.s[i] = s;
  PT.up[i] = up;
  PT.fl[i] = fl;
  PT.spin[i] = (Math.random() - 0.5) * 18;
}
/* how many of n are made here: fewer on a light picture, none when it is far away */
const few = (n, x, z, far = 75) => {
  if (calm || Math.hypot(x - look.x, z - look.z) > far) return 0;
  const q = n * PT.amount;
  return Math.floor(q) + (Math.random() < q % 1 ? 1 : 0);
};
const floorAt = (x, z) => (IN ? 0 : Math.max(-0.98, ground(x, z)));
/* one soft puff: where, how it moves, size, colour, how dense, how long */
function puff(x, y, z, vx, vy, vz, s, k, a = 0.4, l = 1.4, up = 0) {
  if (few(1, x, z)) mote(BIT.dust, x, y, z, vx, vy, vz, s, k, a, l, up);
}
/* bits that fly in all directions. kind and size are for special ones */
function burst(p, n, ks, sp = 7, kind = BIT.chip, s = 0.24) {
  const m = few(n, p.x, p.z, 150),
    f = m ? floorAt(p.x, p.z) : 0;
  for (let i = 0; i < m; i++) {
    const a = Math.random() * 6.28,
      q = rand(0.3, 1) * sp;
    mote(
      kind,
      p.x,
      p.y,
      p.z,
      Math.cos(a) * q,
      rand(0.5, 1.3) * sp,
      Math.sin(a) * q,
      s * rand(0.8, 1.4),
      ks[(Math.random() * ks.length) | 0],
      1,
      rand(0.6, 1.2),
      0,
      f,
    );
  }
}
/* moves the live ones. Nothing is created in here */
function drawParticles(dt) {
  const { p, v, c, k } = PT;
  let i = 0;
  while (i < PT.n) {
    const l = (PT.life[i] -= dt);
    if (l <= 0) {
      // the last one moves into the free place
      const e = --PT.n;
      if (e !== i) {
        p.copyWithin(i * 3, e * 3, e * 3 + 3);
        v.copyWithin(i * 3, e * 3, e * 3 + 3);
        c.copyWithin(i * 4, e * 4, e * 4 + 4);
        k.copyWithin(i * 4, e * 4, e * 4 + 4);
        for (const n of PTONE) PT[n][i] = PT[n][e];
      }
      continue;
    }
    const j = i * 3,
      q = i * 4,
      d = k[q + 2],
      f = 1 - l / PT.all[i],
      up = PT.up[i],
      air = Math.max(0, 1 - PTD[d] * dt),
      wind = d === 0 ? (up ? 0.34 : 0.05) : d === 2 ? 0.8 : 0;
    v[j] = v[j] * air + wind * WIND.x * dt;
    v[j + 1] += (up - PTG[d]) * dt;
    if (d === 2 || d === 6) v[j + 1] *= air;
    v[j + 2] = v[j + 2] * air + wind * WIND.z * dt;
    p[j] += v[j] * dt;
    p[j + 1] += v[j + 1] * dt;
    p[j + 2] += v[j + 2] * dt;
    if (d === 0) {
      k[q] = PT.s[i] * (0.5 + 1.5 * f);
      c[q + 3] = PT.a[i] * Math.min(1, f * 7) * (1 - f) ** 1.3;
    } else {
      if (p[j + 1] < PT.fl[i] + 0.03) {
        p[j + 1] = PT.fl[i] + 0.03;
        if (d === 5) PT.life[i] = 0; // a drop is gone when it lands
        const b = PTB[d];
        v[j + 1] = -v[j + 1] * b > 0.7 ? -v[j + 1] * b : 0;
        v[j] *= 0.55;
        v[j + 2] *= 0.55;
        PT.spin[i] *= v[j + 1] ? 0.5 : 0;
      } else k[q + 1] += PT.spin[i] * dt;
      if (d === 2) v[j] += Math.sin(t * 5 + k[q + 3] * 20) * dt * 3;
      c[q + 3] = PT.a[i] * Math.min(1, l * 4);
      if (d === 4) k[q] = PT.s[i] * (0.55 + 0.45 * Math.sin(l * 34 + k[q + 3] * 9)) * Math.min(1, l * 3);
    }
    i++;
  }
  const g = ptM.geometry,
    n = PT.n;
  g.setDrawRange(0, n);
  ptM.visible = n > 0;
  if (!n) return;
  ptM.material.uniforms.day.value = 1 - 0.78 * mix;
  ptM.material.uniforms.z.value = 1 + 0.9 * ss(22, 70, camD); // from far above they are drawn larger, or you would not see them
  for (const w of PTAT) {
    const a = g.attributes[w];
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * a.itemSize);
    a.needsUpdate = true;
  }
}
const PTONE = ['life', 'all', 'a', 's', 'up', 'fl', 'spin'],
  PTAT = ['position', 'c', 'k'];

/* ================= What throws up what ================= */
const LEAFK = {
    Autumn: ['#d9822e', '#c4542a', '#e0b13c'],
    Blossom: ['#f3a7c8', '#fbd3e2', '#8fb56a'],
    Snowfield: ['#3f5c43', '#eef4f8', '#dfe9f0'],
    Desert: ['#7f9a4c', '#a7a25a'],
    Ashland: ['#5a4a3e', '#7a5a44'],
  },
  GREENS = ['#5d9a3e', '#79b04a', '#4a8236'],
  WOODS = ['#d9b27c', '#c4965c', '#8a623c'],
  STONES = ['#a9a49a', '#8b867c', '#c6c1b6'],
  GEMS = ['#c9a2ff', '#8fd0ff', '#ffffff'],
  METAL = ['#8f9aa0', '#5f6a70', '#3f8f5a'];
/* one blow of the tool at (x, y, z), and the direction back to the person who strikes. end is the last blow */
function hitFx(k, x, y, z, bx = 0, bz = 0, end = false) {
  const m = end ? 1.8 : 1,
    f = floorAt(x, z),
    out = k === 'wood' ? 0.45 : k === 'stone' ? 1.75 : 0.8, // where the surface is that gets hit
    go = (kind, n, ks, sp, s, l, h = y) => {
      for (let i = few(n * m, x, z); i-- > 0;) {
        const a = Math.random() * 6.28,
          q = rand(0.25, 1) * sp;
        mote(
          kind,
          x + bx * out,
          h,
          z + bz * out,
          Math.cos(a) * q + bx * sp * 0.55,
          rand(0.35, 1.05) * sp,
          Math.sin(a) * q + bz * sp * 0.55,
          s * rand(0.7, 1.4),
          ks[(Math.random() * ks.length) | 0],
          1,
          l * rand(0.7, 1.2),
          0,
          f,
        );
      }
    };
  if (k === 'wood') {
    go(BIT.chip, 13, WOODS, 4.4, 0.25, 1.1);
    // the blow shakes some leaves loose. They sail down
    const L = LEAFK[F.b.n] || GREENS;
    for (let i = few(end ? 22 : 7, x, z); i-- > 0;)
      mote(
        BIT.leaf,
        x + rand(-1.3, 1.3),
        y + rand(1.4, 3),
        z + rand(-1.3, 1.3),
        rand(-0.8, 0.8),
        rand(-0.6, 0.5),
        rand(-0.8, 0.8),
        rand(0.24, 0.38),
        L[(Math.random() * L.length) | 0],
        1,
        rand(1.5, 2.6),
        0,
        f,
      );
  } else if (k === 'stone') {
    go(BIT.stone, 12, STONES, 4.6, 0.24, 1);
    go(BIT.spark, 3, ['#ffd9a0'], 4.5, 0.22, 0.35);
    for (let i = 0; i < 3; i++)
      puff(x + bx * out, y - 0.2, z + bz * out, rand(-0.9, 0.9) + bx, 0.7, rand(-0.9, 0.9) + bz, 0.95, '#c9c4b8', 0.5, 0.9);
  } else if (k === 'crystal') {
    go(BIT.spark, 16, GEMS, 3.8, 0.34, 1);
    go(BIT.stone, 6, ['#a07be0', '#c9b2f2'], 4.2, 0.18, 0.9);
  } else {
    go(BIT.spark, 13, ['#ffb35a', '#ffe0a0'], 5.4, 0.24, 0.55);
    go(BIT.chip, 7, METAL, 4.2, 0.22, 1);
  }
}
/* feet that run: dust on sand and dirt, blades of grass on a meadow */
function stepFx(x, y, z, k, dir) {
  const n = F.b.n,
    g = n !== 'Snowfield' && n !== 'Desert' && n !== 'Ashland' && k === '#8a8a5a' && y > 0.2;
  puff(x, y + 0.1, z, rand(-0.5, 0.5), 0.5, rand(-0.5, 0.5), g ? 0.4 : 0.62, k, g ? 0.2 : 0.42, 0.7);
  if (g)
    for (let i = few(3, x, z, 45); i-- > 0;)
      mote(
        BIT.blade,
        x,
        y + 0.08,
        z,
        -Math.sin(dir) * 1.2 + rand(-0.8, 0.8),
        rand(1.2, 2.6),
        -Math.cos(dir) * 1.2 + rand(-0.8, 0.8),
        rand(0.2, 0.32),
        GREENS[(Math.random() * 3) | 0],
        1,
        0.6,
        0,
        y,
      );
}
/* drops thrown up from the water */
function dropFx(x, z, k, n, up = 3.4) {
  for (let i = few(n, x, z); i-- > 0;) {
    const a = Math.random() * 6.28,
      q = rand(0.4, 1.8) * k;
    mote(
      BIT.drop,
      x + Math.cos(a) * 0.3 * k,
      -0.95,
      z + Math.sin(a) * 0.3 * k,
      Math.cos(a) * q,
      rand(0.5, 1.25) * up * Math.min(1.5, k),
      Math.sin(a) * q,
      rand(0.06, 0.14) * (0.7 + 0.4 * k),
      '#eaf7fb',
      0.95,
      1.2,
      0,
      -0.98,
    );
  }
}
/* behind a car that boosts: hot light from the back, smoke that stays */
function boostFx(p, dir, v, dt) {
  const s = Math.sin(dir),
    c = Math.cos(dir);
  for (let i = few(dt * 140, p.x, p.z, 60); i-- > 0;) {
    const q = Math.random() < 0.5 ? -0.42 : 0.42,
      x = p.x - s * 1.25 + c * q,
      z = p.z - c * 1.25 - s * q,
      b = rand(2, 5);
    if (Math.random() < 0.72)
      mote(
        BIT.spark,
        x,
        p.y + 0.42,
        z,
        s * (v * 0.55 - b) + rand(-0.7, 0.7),
        rand(0.6, 2),
        c * (v * 0.55 - b) + rand(-0.7, 0.7),
        rand(0.32, 0.6),
        Math.random() < 0.6 ? '#7dffb0' : '#ffd27a',
        1,
        rand(0.2, 0.45),
        6,
        p.y,
      );
    else mote(BIT.dust, x, p.y + 0.35, z, s * v * 0.2, 0.5, c * v * 0.2, 0.8, '#d6dad8', 0.36, 0.8, 0.4);
  }
}
/* a site where they build: planks go down, dust comes up. At the end it sparkles */
function siteFx(x, y, z, r, done) {
  for (let i = few(done ? 12 : 8, x, z); i-- > 0;) {
    const a = Math.random() * 6.28;
    mote(BIT.dust, x + Math.cos(a) * r, y + 0.2, z + Math.sin(a) * r, Math.cos(a) * 1.7, 0.5, Math.sin(a) * 1.7, 1.1, '#c9bfa9', 0.34, 1.1);
  }
  if (!done) return burst(A.set(x, y + 0.8, z), 12, WOODS, 5);
  for (let i = few(34, x, z); i-- > 0;) {
    const a = Math.random() * 6.28,
      q = r * rand(0.6, 1.1);
    mote(
      BIT.spark,
      x + Math.cos(a) * q,
      y + rand(0.3, 5),
      z + Math.sin(a) * q,
      Math.cos(a) * 0.6,
      rand(1.4, 3),
      Math.sin(a) * 0.6,
      rand(0.32, 0.6),
      Math.random() < 0.6 ? '#9dffb0' : '#ffe49a',
      1,
      rand(0.7, 1.4),
      7,
    );
  }
}
/* what you gathered: a few sparks in its colour that rise around you */
let gotT = 0;
function gotFx(k) {
  if (t - gotT < 0.1 || IN) return;
  gotT = t;
  const c = k === 'solc' ? '#ffd76a' : RES[k].k;
  for (let i = few(k === 'crystal' ? 9 : 5, P.p.x, P.p.z); i-- > 0;) {
    const a = rand(0, 6.28);
    mote(
      BIT.spark,
      P.p.x + Math.cos(a) * 0.65,
      P.p.y + rand(0.7, 1.4),
      P.p.z + Math.sin(a) * 0.65,
      P.v.x * 0.6 - Math.cos(a) * 0.5,
      rand(1.3, 2.4),
      P.v.z * 0.6 - Math.sin(a) * 0.5,
      rand(0.2, 0.34),
      i % 3 ? c : '#ffffff',
      1,
      rand(0.35, 0.6),
      2,
    );
  }
}
/* a node that is starting again: sparks run up its walls, faster and faster. p goes from 0 to 1 */
let chT = 0;
function chargeFx(b, p, dt) {
  const h = b.top || 5;
  for (let i = few(dt * (14 + 46 * p), b.x, b.z); i-- > 0;) {
    const s = rand(-1.9, 1.9),
      q = Math.random() < 0.5 ? 1 : -1,
      w = Math.random() < 0.5;
    mote(
      BIT.spark,
      b.x + (w ? s : q * 2),
      b.y + rand(0.1, h * 0.35),
      b.z + (w ? q * 2 : s),
      0,
      3 + 7 * p,
      0,
      rand(0.26, 0.44),
      p > 0.6 ? '#b8ff8f' : '#ffd27a',
      1,
      rand(0.3, 0.6),
      3,
    );
  }
  if ((chT -= dt) > 0) return;
  chT = 0.3 - 0.17 * p;
  playSound('charge', b, 0.8, 0.8 + 0.9 * p);
}
/* something new in your hands */
function craftFx(p) {
  for (let i = few(26, p.x, p.z); i-- > 0;) {
    const a = i * 0.7;
    mote(
      BIT.spark,
      p.x + Math.cos(a) * 0.7,
      p.y + 0.3 + i * 0.08,
      p.z + Math.sin(a) * 0.7,
      -Math.sin(a) * 1.4,
      rand(0.6, 1.6),
      Math.cos(a) * 1.4,
      rand(0.3, 0.5),
      i % 3 ? '#ffe49a' : '#ffffff',
      1,
      rand(0.6, 1.1),
      7,
    );
  }
}
/* what the wind takes along from the windmill: flour dust, straw, a leaf now and then */
let millT = 0;
function millFx(dt) {
  if (!MILL.on || (millT -= dt) > 0) return;
  millT = 0.32 / Math.max(0.5, WX.wind);
  if (!few(1, MILL.x, MILL.z, 48)) return;
  const a = MILL.a + ((Math.random() * 4) | 0) * 1.5708,
    r = rand(2, 4.2),
    x = MILL.x - Math.sin(a) * r,
    y = MILL.y + Math.cos(a) * r;
  if (Math.random() < 0.5) mote(BIT.dust, x, y, MILL.z + 0.1, -Math.cos(a) * 1.2, 0, 0.5, 0.34, '#efe6d0', 0.2, 1.6, 0.05);
  else {
    const L = LEAFK[F.b.n] || GREENS;
    mote(
      BIT.leaf,
      x,
      y,
      MILL.z + 0.2,
      -Math.cos(a) * 1.8,
      -Math.sin(a) * 1.2,
      0.7,
      rand(0.12, 0.2),
      L[(Math.random() * L.length) | 0],
      1,
      3,
      0,
      floorAt(x, MILL.z),
    );
  }
}
