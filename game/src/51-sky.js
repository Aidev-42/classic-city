/* ================= The view: turn it, tilt it, come closer =================
   The closer you look, the lower the camera goes, down to the street. */
let camA = 0,
  camE = 0.79;
const VIEW = { want: 1, race: true };
const wrapA = a => ((((a + Math.PI) % 6.28319) + 6.28319) % 6.28319) - Math.PI;
const aimF = () => Math.PI / 4 + camA;
/* from the stick or the keys to a direction in the world */
const steerX = (ix, iy) => ix * Math.cos(aimF()) - iy * Math.sin(aimF()),
  steerZ = (ix, iy) => -ix * Math.sin(aimF()) - iy * Math.cos(aimF());
function aim(dt) {
  const chase = RC.on && VIEW.race && !place1;
  if (turnTo !== null && !chase) {
    camA += wrapA(turnTo - camA) * Math.min(1, dt * 7);
    if (Math.abs(wrapA(turnTo - camA)) < 0.01) turnTo = null;
  }
  if (chase) camA += wrapA(P.dir + Math.PI * 0.75 - camA) * (1 - Math.exp(-dt * (RC.cd > 0 ? 9 : 2.6)));
  const e = place1 || dressing || !play || PHOTO.on === 1 ? (PHOTO.on ? PHOTO.e : 0.79) : chase ? 0.36 : 0.79 - 0.6 * ss(0.95, 0.34, zoomU);
  camE += ((play && !PHOTO.on && !IN && swims() ? Math.max(e, 0.68) : e) - camE) * Math.min(1, dt * 4);
  const c = Math.cos(camE);
  CD.set(Math.sin(aimF()) * c, Math.sin(camE), Math.cos(aimF()) * c);
}
/* in the street the camera stays on this side of the houses */
let camC = 200;
function clearWay(dt, want) {
  let to = 200;
  if (camE < 0.6 && !PHOTO.on)
    for (let s = 3; s < want; s += 0.8) {
      const x = look.x + CD.x * s,
        z = look.z + CD.z * s,
        y = look.y + 1.4 + CD.y * s,
        h = boxHit(x, z, 0.35);
      if (!h) continue;
      const b = at(Math.round(h[0] / TS), Math.round(h[1] / TS)),
        top = b && Math.abs(b.x - h[0]) < 0.1 ? b.y + (b.top || 5) : height(h[0], h[1]) + (h[0] || h[1] ? 5 : 1);
      if (y > top + 0.3) continue;
      to = Math.max(6.5, s - 0.9);
      break;
    }
  camC += (to - camC) * Math.min(1, dt * (to < camC ? 9 : 2));
  return Math.min(want, camC);
}
/* keeps the camera above the hills */
function overGround() {
  const y = Math.max(-0.9, height(cam.position.x, cam.position.z)) + 1.7;
  if (cam.position.y < y) cam.position.y = y;
}
function nextView() {
  VIEW.want = (VIEW.want + 1) % 3;
  zoomU = [0.62, 1, 0.36][VIEW.want];
  say(
    ['Closer', 'From above', 'Street view'][VIEW.want],
    touch ? 'Two fingers turn and zoom.' : 'Q or the right mouse button turns, the wheel zooms.',
    2.4,
  );
}
$('eye').onclick = () => {
  nextView();
  document.activeElement?.blur();
};

/* ================= Sky ================= */
const SKYF = `
float cfb(vec2 p){float a=vn(p)*.5+vn(p*2.1+3.7)*.27+vn(p*4.3+9.1)*.15+vn(p*9.1)*.08;return a;}
vec3 skyC(vec3 d){float y=max(0.,d.y);vec3 zen=mix(vec3(.10,.30,.98),vec3(.006,.013,.04),uN),hor=mix(vec3(.80,.95,1.16),vec3(.028,.05,.09),uN);
 vec3 c=mix(hor,zen,pow(y,.40));float dusk=max(0.,1.-abs(uN-.45)*2.6);c=mix(c,mix(vec3(1.25,.52,.22),vec3(.42,.28,.52),smoothstep(0.,.45,y)),dusk*.75*smoothstep(.75,.0,y));
 float s=max(0.,dot(d,uSd));c+=uSc*(pow(s,900.)*mix(9.,2.2,uN)+pow(s,14.)*.035*(1.-uN*.6));
 if(y>.015){vec2 q=d.xz/(d.y+.16);float n=cfb(q*2.6+uT*vec2(.010,.006)),k=smoothstep(mix(.55,.30,uCl),mix(.76,.55,uCl),n)*smoothstep(.015,.2,y);float sh=cfb(q*2.6+uT*vec2(.010,.006)+uSd.xz*.12);
  vec3 lit=mix(mix(vec3(1.5),vec3(.62,.66,.72),uCl),vec3(.05,.07,.11),uN)+vec3(1.,.42,.16)*dusk*.5;c=mix(c,lit*mix(1.05,.62,smoothstep(.45,.8,sh)),k*.92);
  if(uN>.3){vec2 sg=d.xz/(d.y+.35)*62.,g=floor(sg);float h=hs1(g);sg=fract(sg)-.5-(vec2(fract(h*91.),fract(h*37.))-.5)*.6;c+=vec3(1.3,1.45,1.8)*step(.955,h)*smoothstep(.02+.11*fract(h*13.),0.,length(sg))*(.5+.5*sin(uT*2.+h*900.))*(1.-k)*smoothstep(.3,.9,uN)*.9;}}
 return c;}`;
const dome = new T.Mesh(
  new T.SphereGeometry(300, 40, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { ...U, fc: { value: scene.fog.color } },
    vertexShader:
      'varying vec3 vD;varying vec3 vW;void main(){vD=position;vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      HEAD +
      SKYF.replace(/^/, 'uniform float uCl;uniform vec3 fc;varying vec3 vD;') +
      'void main(){vec3 d=normalize(vD);vec3 c=skyC(d);gl_FragColor=vec4(mix(fc,c,smoothstep(-.03,.09,d.y)),1.);}',
  }),
);
dome.frustumCulled = false;
dome.renderOrder = -5;
scene.add(dome);

/* ================= Weather =================
   It follows the slots, so everybody has the same weather at the same time. */
const WX = { k: 'clear', rain: 0, cloud: 0.2, fog: 0, wind: 1, force: '' },
  SEG = 360;
const wxAt = s => {
  const v = hash2(s * 1.37 + 11, HERE.k * 7.7 + 3);
  return v < 0.6 ? 'clear' : v < 0.76 ? 'cloudy' : v < 0.92 ? 'rain' : 'mist';
};
function weather(dt) {
  const s = Math.floor(wSlot() / SEG),
    dry = F?.b.n === 'Desert' || F?.b.n === 'Ashland';
  let k = WX.force || (G.step < 8 && home() ? 'clear' : wxAt(s));
  if (k === 'rain' && dry) k = 'cloudy';
  WX.k = k;
  const q = Math.min(1, dt * 0.22),
    to = (n, v) => (WX[n] += (v - WX[n]) * q);
  to('rain', k === 'rain' ? 1 : 0);
  to('cloud', k === 'clear' ? 0.12 : k === 'cloudy' ? 0.75 : k === 'rain' ? 1 : 0.6);
  to('fog', k === 'mist' ? 1 : k === 'rain' ? 0.35 : 0);
  to('wind', k === 'rain' ? 1.7 : k === 'cloudy' ? 1.3 : 1);
  U.uCl.value = WX.cloud;
  U.uWt.value += ((F?.b.n === 'Snowfield' ? 0 : WX.rain) - U.uWt.value) * Math.min(1, dt * (WX.rain > U.uWt.value ? 0.25 : 0.05));
  U.uWi.value = WX.wind;
}
/* what the weather does to the light, after day and night have been mixed */
function skyLight() {
  const c = Math.max(0, WX.cloud - 0.2);
  if (mix < 0.5) scene.fog.color.lerp(col.set('#a9c4dc'), 0.45 * ss(0.7, 0.35, camE) * (1 - c));
  sun.intensity *= 1 - 0.55 * c;
  U.uE.value.multiplyScalar(1 - 0.12 * c);
  scene.fog.color.lerp(col.set(mix > 0.5 ? '#141c28' : '#a4adb4'), c * 0.6);
  const low = ss(0.7, 0.3, camE), // looking along the ground: see further on a computer, not so far on a phone
    far = (touch ? 215 - 60 * low : 215 + 55 * low) * (1 - 0.4 * WX.fog);
  scene.fog.near = far * (0.44 - 0.2 * WX.fog - 0.1 * low);
  scene.fog.far = far;
  dome.position.copy(cam.position);
}

/* ================= Things in the air: rain, snow, leaves, petals, ash, fireflies =================
   The card moves them all by itself. The page only says what they are. */
const AIRN = touch ? 220 : 900,
  air = (() => {
    const g = new T.InstancedBufferGeometry(),
      s = new Float32Array(AIRN * 4);
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < s.length; i++) s[i] = Math.random();
    g.setAttribute('seed', new T.InstancedBufferAttribute(s, 4));
    g.instanceCount = AIRN;
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: {
          t: { value: 0 },
          c: { value: V() },
          box: { value: V(56, 26, 56) },
          v: { value: V() }, // how it falls and drifts
          s: { value: new T.Vector2(0.1, 0.1) },
          k: { value: new T.Color() },
          a: { value: 0 },
          y: { value: 0 }, // 0 streak, 1 flake, 2 leaf, 3 firefly
        },
        vertexShader: `attribute vec4 seed;uniform float t,y;uniform vec3 c,box,v;uniform vec2 s;varying vec2 q;varying float f;
void main(){q=position.xy;f=1.;float sp=.75+.5*seed.w;vec3 p=seed.xyz*box+v*t*sp;if(y>.5){float w=t*(.6+seed.w)+seed.x*40.;p.x+=sin(w)*(y>2.5?1.8:.7);p.z+=cos(w*.8)*(y>2.5?1.8:.6);if(y>2.5)p.y=seed.y*3.6+.4+sin(w*.7)*.5;}
 vec3 o=c-box*.5;p=mod(p-o,box)+o;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 if(y<.5){u=normalize(v);r=normalize(cross(u,cameraPosition-p));}else if(y>1.5&&y<2.5){float a=t*(1.5+seed.w*2.)+seed.x*30.,b=t*1.3+seed.y*20.;vec3 r2=r*cos(a)+u*sin(a);u=(u*cos(a)-r*sin(a))*(.35+.65*abs(sin(b)));r=r2;}
 if(y>2.5)f=pow(.5+.5*sin(t*2.4+seed.x*60.),3.);p+=(r*position.x*s.x+u*position.y*s.y)*(.7+.6*seed.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform vec3 k;uniform float a,y;varying vec2 q;varying float f;
void main(){float d=length(q)*2.,o;if(y<.5)o=(1.-abs(q.x)*2.)*(1.-abs(q.y)*1.6);else if(y<1.5)o=smoothstep(1.,.35,d);else if(y<2.5)o=step(length(q*vec2(1.9,1.)),.5);else o=pow(max(0.,1.-d),2.)*f;
 if(o<.02)discard;gl_FragColor=vec4(k,o*a);}`,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 6;
    m.visible = false;
    scene.add(m);
    return m;
  })();
const AIRS = {
  Autumn: ['#d9772e', 0.2],
  Blossom: ['#ffc4dc', 0.15],
  Ashland: ['#6f6a66', 0.09],
};
let airF = 1;
function drawAir() {
  const u = air.material.uniforms,
    n = F?.b.n;
  let y = -1,
    a = 0;
  const set = (ty, v, sx, sy, k, al, m = 1) => {
    y = ty;
    a = al;
    u.v.value.set(...v);
    u.s.value.set(sx, sy);
    u.k.value.set(k).multiplyScalar(m);
  };
  if (n === 'Snowfield') set(1, [-0.9 * WX.wind, -1.7 - WX.rain * 1.6, 0.5], 0.13, 0.13, '#f4f8ff', 0.35 + 0.6 * WX.rain, 1.1 - 0.7 * mix);
  else if (WX.rain > 0.08) set(0, [-3.2, -25, 1.6], 0.022, 1.25, '#c3d4e4', 0.34 * WX.rain, 0.95 - 0.5 * mix);
  else if (AIRS[n]) set(2, [-0.8 * WX.wind, -0.9, 0.45], AIRS[n][1], AIRS[n][1] * 1.5, AIRS[n][0], 0.95, 1 - 0.75 * mix);
  else if (mix > 0.6 && n === 'Meadow') set(3, [0, 0, 0], 0.3, 0.3, '#c8ff5a', (mix - 0.6) * 2.2, 2.6);
  air.visible = y >= 0 && a > 0.01;
  if (!air.visible) return;
  u.t.value = t;
  u.y.value = y;
  u.a.value = a;
  const near = Math.min(1, camD / 60);
  u.box.value.set(40 + 24 * near, y > 2.5 ? 60 : 24 + 10 * near, 40 + 24 * near);
  u.c.value
    .copy(look)
    .addScaledVector(CD, camD * 0.24)
    .setY(Math.max(0, look.y) + u.box.value.y * (y > 2.5 ? 0.5 : 0.42));
  air.geometry.instanceCount = Math.round(AIRN * airF * (y === 0 ? 1 : y === 1 ? 0.6 : y === 2 ? 0.16 : 0.08));
}

/* ================= Soft puffs: smoke, steam, dust, spray ================= */
const PFN = touch ? 60 : 150,
  puffs = [],
  puffM = (() => {
    const g = new T.InstancedBufferGeometry(),
      at = (n, k) => {
        const a = new T.InstancedBufferAttribute(new Float32Array(PFN * k), k);
        a.setUsage(T.DynamicDrawUsage);
        g.setAttribute(n, a);
      };
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    at('o', 4);
    at('k', 4);
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ns: { value: nsT } },
        vertexShader:
          'attribute vec4 o,k;varying vec4 K;varying vec2 q;varying float h;void main(){K=k;q=position.xy;h=o.x*.37+o.z*.71;vec4 p=viewMatrix*vec4(o.xyz,1.);p.xy+=position.xy*o.w;gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'uniform sampler2D ns;varying vec4 K;varying vec2 q;varying float h;void main(){float d=length(q)*2.,n=texture2D(ns,q*.05+h).r;float a=smoothstep(1.,.15,d+(n-.5)*.7)*K.a;if(a<.01)discard;gl_FragColor=vec4(K.rgb*(.75+.4*q.y+.2*n),a);}',
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 4;
    scene.add(m);
    return m;
  })();
let pfN = 0;
/* one puff: where, how it moves, size, colour, how dense, how long */
function puff(x, y, z, vx, vy, vz, s, k, a = 0.4, l = 1.4, up = 0) {
  if (calm) return;
  col.set(k);
  puffs[pfN++ % PFN] = { x, y, z, vx, vy, vz, s, r: col.r, g: col.g, b: col.b, a, l, m: l, up };
}
function drawPuffs(dt) {
  const o = puffM.geometry.attributes.o,
    k = puffM.geometry.attributes.k,
    L = 1 - 0.78 * mix;
  let n = 0;
  for (const p of puffs) {
    if (!p || (p.l -= dt) <= 0) continue;
    const f = 1 - p.l / p.m;
    p.vy += p.up * dt;
    p.vx += (-0.5 * WX.wind * (p.up ? 1 : 0) - p.vx) * dt * 0.9;
    p.vz -= p.vz * dt * 0.9;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    o.setXYZW(n, p.x, p.y, p.z, p.s * (0.5 + 1.5 * f));
    k.setXYZW(n++, p.r * L, p.g * L, p.b * L, p.a * Math.min(1, f * 7) * (1 - f) ** 1.3);
  }
  puffM.geometry.instanceCount = n;
  puffM.visible = n > 0;
  if (n) o.needsUpdate = k.needsUpdate = true;
}
/* chimneys smoke, cafes steam, factories work */
const SMOKE = { house: [-1.3, 5.6, -0.7], workshop: [1.4, 5.2, -1.2], engine: [0, 7, 0], fab: [1.5, 6, 1], cafe: [0.6, 3.6, 0.6] };
let smT = 0;
function chimneys(dt) {
  if ((smT -= dt) > 0) return;
  smT = touch ? 0.5 : 0.2;
  const L = cur.filter(b => SMOKE[b.id] && !(b.t > 0) && Math.hypot(b.x - look.x, b.z - look.z) < 40),
    H1 = old.filter(o => Math.hypot(o.x - look.x, o.z - look.z) < 40),
    i = (Math.random() * (L.length + H1.length)) | 0;
  if (i < L.length) {
    const b = L[i],
      [x, y, z] = SMOKE[b.id];
    puff(
      b.x + x,
      b.y + Math.min(y, (b.top || 5) + 0.3),
      b.z + z,
      0,
      0.8,
      0,
      0.9,
      b.id === 'engine' ? '#6d6f70' : '#d9dcdc',
      0.3,
      3.4,
      0.12,
    );
  } else if (H1[i - L.length]) {
    const o = H1[i - L.length];
    puff(o.x - 1.3, o.y + 5.1, o.z - 0.7, 0, 0.7, 0, 0.8, '#dcdedd', 0.3, 3.2, 0.12);
  }
}

/* ================= Birds: they circle by day and sleep at night ================= */
const birds = (() => {
  const n = 11,
    g = new T.InstancedBufferGeometry(),
    s = new Float32Array(n * 4);
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, 0.35, -0.9, 0, -0.1, 0, 0, -0.2, 0, 0, 0.35, 0, 0, -0.2, 0.9, 0, -0.1, 0, 0, 0.45, -0.08, 0, -0.2, 0.08, 0, -0.5],
      3,
    ),
  );
  for (let i = 0; i < s.length; i++) s[i] = Math.random();
  g.setAttribute('seed', new T.InstancedBufferAttribute(s, 4));
  g.instanceCount = n;
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { t: { value: 0 }, c: { value: V() }, k: { value: new T.Color('#2b2f33') } },
      vertexShader:
        'attribute vec4 seed;uniform float t;uniform vec3 c;void main(){float a=t*.17+seed.x*.9,R=26.+seed.y*9.;vec3 p=position*(.55+.25*seed.z);p.y+=abs(position.x)*sin(t*(7.+seed.w*3.)+seed.x*30.)*.5*(.4+.6*smoothstep(-.3,.6,sin(t*.7+seed.y*20.)));float s=sin(-a),q=cos(-a);p=vec3(p.x*q+p.z*s,p.y,-p.x*s+p.z*q);p+=c+vec3(cos(a)*R,14.+seed.w*5.+sin(t*.5+seed.x*9.)*1.5,sin(a)*R*.8);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform vec3 k;void main(){gl_FragColor=vec4(k,1.);}',
    }),
  );
  m.frustumCulled = false;
  scene.add(m);
  return m;
})();
function drawSky(dt) {
  dome.visible = camE < 0.62 || PHOTO.on > 0;
  birds.visible = mix < 0.5 && WX.rain < 0.3 && F?.b.n !== 'Ashland';
  birds.material.uniforms.t.value = t;
  birds.material.uniforms.c.value.set(Math.sin(t * 0.03) * 30, 0, Math.cos(t * 0.024) * 30);
  if (play) chimneys(dt);
  drawAir();
  drawPuffs(dt);
  rainSound();
}
/* rain on the roofs: soft noise, no sound file */
let rainN = null;
function rainSound() {
  if (!ac || !gain) return;
  const v = sound && play && !document.hidden && F?.b.n !== 'Snowfield' ? WX.rain * (IN ? 0.012 : 0.035) : 0;
  if (!rainN) {
    if (v < 0.002) return;
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
      d = b.getChannelData(0),
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter();
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    s.buffer = b;
    s.loop = true;
    f.type = 'bandpass';
    f.frequency.value = 1900;
    f.Q.value = 0.4;
    rainN = ac.createGain();
    rainN.gain.value = 0;
    s.connect(f).connect(rainN).connect(gain);
    s.start();
  }
  rainN.gain.value += (v - rainN.gain.value) * 0.05;
}
