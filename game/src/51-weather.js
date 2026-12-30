/* ================= Weather =================
   Nobody sends the weather. It is worked out from the slot and the number of the block, so everybody who stands on the same
   block sees the same clouds, the same shower and the same lightning at the same moment.
   It comes in fronts of eight parts: first clouds, then drizzle, then rain, and after that the sky clears again. */
const SEG = 360, // slots in one part, a little more than two minutes
  FRONT = 8,
  SKIES = {
    // rain, clouds, how thick the air is, wind, how angry the sky is
    clear: { n: 'Clear', rain: 0, cloud: 0.12, fog: 0, wind: 1, storm: 0 },
    cloudy: { n: 'Cloudy', rain: 0, cloud: 0.75, fog: 0.05, wind: 1.28, storm: 0 },
    drizzle: { n: 'Light rain', rain: 0.38, cloud: 0.88, fog: 0.2, wind: 1.35, storm: 0 },
    rain: { n: 'Heavy rain', rain: 1, cloud: 1, fog: 0.48, wind: 1.65, storm: 0 },
    storm: { n: 'Storm', rain: 1, cloud: 1.1, fog: 0.56, wind: 2.15, storm: 1 },
    mist: { n: 'Mist', rain: 0, cloud: 0.55, fog: 0.75, wind: 0.75, storm: 0 },
    fog: { n: 'Fog', rain: 0, cloud: 0.7, fog: 1.45, wind: 0.5, storm: 0 },
  },
  // how often in a hundred, and the eight parts
  FRONTS = [
    [44, 'clear clear cloudy clear clear clear cloudy clear'],
    [28, 'clear cloudy drizzle rain drizzle cloudy clear clear'],
    [14, 'cloudy drizzle rain storm storm drizzle cloudy clear'],
    [14, 'clear mist fog fog mist clear clear cloudy'],
  ].map(([n, l]) => [n, l.split(' ')]),
  WXN = ['rain', 'cloud', 'fog', 'wind', 'storm'];
const WX = { k: 'clear', rain: 0, cloud: 0.2, fog: 0, wind: 1, storm: 0, force: '', new: 1, snow: 0, flash: 0 };
/* the sky in part s of the time, over block k */
function wxAt(s, k = HERE.k) {
  const f = Math.floor(s / FRONT);
  let v = hash2(f * 1.37 + 11, k * 7.7 + 3) * 100;
  for (const [n, l] of FRONTS) if ((v -= n) < 0) return l[((s % FRONT) + FRONT) % FRONT];
  return 'clear';
}
const wxDry = () => F?.b.n === 'Desert' || F?.b.n === 'Ashland',
  wxSnow = () => F?.b.n === 'Snowfield';
/* in the desert nothing falls from the sky, but the wind and the lightning come all the same */
const wxOne = (q, n) => (n === 'rain' && wxDry() ? 0 : n === 'fog' && wxDry() ? q.fog * 0.6 : q[n]);
function weather(dt) {
  const f = slotF() / SEG,
    s = Math.floor(f),
    // the first house is built in the sun
    calm1 = !WX.force && G.step < 8 && home(),
    k = WX.force || (calm1 ? 'clear' : wxAt(s)),
    k2 = WX.force || (calm1 ? 'clear' : wxAt(s + 1)),
    // the last third of a part already turns into the next one
    u = ss(0.66, 1, f - s),
    a = SKIES[k] || SKIES.clear,
    b = SKIES[k2] || SKIES.clear;
  WX.k = u < 0.5 ? k : k2;
  WX.next = k2 !== k ? k2 : wxAt(s + 2);
  WX.left = ((k2 !== k ? 1 : 2) - (f - s)) * SEG * 0.4;
  // another block has another sky, and its streets do not know about the rain you come from
  if (WX.at !== HERE.k) {
    WX.at = HERE.k;
    WX.new = 1;
  }
  const fresh = WX.new && dt > 0,
    q = fresh ? 1 : Math.min(1, dt * (WX.force ? 0.35 : 0.8));
  if (dt > 0) WX.new = 0;
  for (const n of WXN) WX[n] += (wxOne(a, n) * (1 - u) + wxOne(b, n) * u - WX[n]) * q;
  U.uCl.value = Math.min(1, WX.cloud);
  // a street is wet after a few seconds, and it needs minutes to dry
  const wet = wxSnow() ? 0 : Math.min(1, WX.rain * 1.25);
  U.uWt.value += (wet - U.uWt.value) * Math.min(1, dt * (wet > U.uWt.value ? 0.25 : 0.03));
  // new snow lies on the roofs, and it melts slowly
  const sn = wxSnow() ? WX.rain : 0;
  WX.snow += (sn - WX.snow) * Math.min(1, dt * (sn > WX.snow ? 0.06 : 0.01));
  if (fresh) {
    U.uWt.value = wet;
    WX.snow = sn * 0.6;
  }
  U.uSn.value = WX.snow;
  U.uRa.value = wxSnow() ? 0 : WX.rain;
  blow(dt);
  U.uWi.value = 0.45 + WIND.v * 0.26;
  U.uWd.value.set(WIND.x, WIND.z, WIND.v);
  lightning(dt);
}

/* ---------- lightning and thunder. The place and the moment come from the slot too ---------- */
const BOLTS = 14, // a storm gets a chance for one every 14 slots
  BL = { n: -1, t: 9, k: 0, far: 0, x: 0, z: 0, wait: [] };
function lightning(dt) {
  const n = Math.floor(wSlot() / BOLTS);
  if (WX.storm > 0.55 && n !== BL.n && play) {
    if (BL.n >= 0 && !wxSnow() && hash2(n * 3.1 + 5, HERE.k + 0.7) < 0.42) strike(hash2(n, HERE.k + 4.4), hash2(n + 0.5, HERE.k + 9.1));
    BL.n = n;
  } else if (WX.storm <= 0.55) BL.n = n;
  BL.t += dt;
  // two short flashes, and then it fades. With less motion there is only the thunder
  const u = BL.t,
    f =
      u < 0.07
        ? u / 0.07
        : u < 0.16
          ? 1 - (u - 0.07) * 8
          : u < 0.22
            ? 0.28 + (u - 0.16) * 11
            : Math.max(0, 0.94 * Math.exp(-(u - 0.22) * 5) - 0.01);
  WX.flash = calm || u > 1.4 ? 0 : f * BL.k;
  boltM.visible = WX.flash > 0.05 && dome.visible && u < 0.34;
  if (boltM.visible) boltM.material.opacity = Math.min(1, WX.flash * 1.6);
  for (let i = BL.wait.length - 1; i >= 0; i--) {
    const w = BL.wait[i];
    if ((w[0] -= dt) > 0) continue;
    BL.wait.splice(i, 1);
    // close by it cracks, far away it only rolls
    if (!IN || w[1] < 0.6) playSound(w[1] < 0.35 ? 'crack' : 'thunder', null, (1.15 - 0.75 * w[1]) * (IN ? 0.45 : 1), 1.08 - 0.34 * w[1]);
  }
}
function strike(a, d) {
  const w = a * 6.283,
    far = d; // 0 is 150 metres away, 1 is more than a kilometre
  Object.assign(BL, { t: 0, k: 1 - 0.62 * far, far, x: Math.sin(w), z: Math.cos(w) });
  BL.wait.push([0.35 + far * 3.2, far]);
  if (far < 0.35 && !calm) shake = Math.max(shake, 0.1);
  // a new crooked line for the sky
  const p = boltM.geometry.attributes.position,
    r = seed(((a * 1e6) | 0) + 1);
  let x = 0,
    i = 0;
  const nx = BL.z,
    nz = -BL.x,
    at1 = (x1, y, k) => {
      p.setXYZ(i++, BL.x * 230 + nx * (x1 - k), y, BL.z * 230 + nz * (x1 - k));
      p.setXYZ(i++, BL.x * 230 + nx * (x1 + k), y, BL.z * 230 + nz * (x1 + k));
    };
  for (let j = 0; j < BOLTN; j++) {
    const y = 118 - (j / (BOLTN - 1)) * 122;
    at1(x, y, 0.95 - 0.7 * (j / BOLTN));
    x += (r() - 0.5) * 15;
  }
  p.needsUpdate = true;
}
const BOLTN = 15,
  boltM = (() => {
    const g = new T.BufferGeometry(),
      ix = [];
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(BOLTN * 6), 3));
    for (let i = 0; i < BOLTN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(ix);
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        color: new T.Color(3.2, 3.6, 5),
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        fog: false,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = -4;
    m.visible = false;
    scene.add(m);
    return m;
  })();

/* what the weather does to the light, after day and night have been mixed */
function skyLight() {
  const c = Math.max(0, WX.cloud - 0.2),
    fl = WX.flash;
  if (mix < 0.5) scene.fog.color.lerp(col.set('#a9c4dc'), 0.45 * ss(0.7, 0.35, camE) * (1 - Math.min(1, c)));
  sun.intensity *= 1 - Math.min(0.8, 0.55 * c + 0.16 * WX.storm);
  U.uE.value.multiplyScalar(1 - 0.12 * c - 0.14 * WX.storm);
  scene.fog.color.lerp(col.set(mix > 0.5 ? '#141c28' : WX.storm > 0.5 ? '#7d8790' : '#a4adb4'), Math.min(0.9, c * 0.6 + WX.fog * 0.2));
  // for a moment everything is lit from the sky, blue and flat
  if (fl > 0.01) {
    U.uE.value.r += fl * 0.75;
    U.uE.value.g += fl * 0.86;
    U.uE.value.b += fl * 1.15;
    scene.fog.color.lerp(col.set('#c9d6f2'), fl * 0.5);
  }
  U.uFl2.value = fl;
  U.uFg.value = Math.min(1.5, WX.fog);
  const low = ss(0.7, 0.3, camE), // looking along the ground: see further on a computer, not so far on a phone
    // the camera from above stands far away itself, so there the fog may not begin before the city
    thick = 1 - Math.min(0.62, 0.4 * WX.fog) * (0.55 + 0.45 * low),
    far = (touch ? 215 - 60 * low : 215 + 55 * low) * thick;
  scene.fog.near = Math.max(0, far * (0.44 - 0.24 * Math.min(1.2, WX.fog) - 0.1 * low));
  scene.fog.far = far;
  dome.position.copy(cam.position);
  boltM.position.set(cam.position.x, 0, cam.position.z);
}

/* ---------- rain that lands: small crowns on the ground, worked out by the graphics card ---------- */
const DRIPN = touch ? 130 : 420,
  drips = (() => {
    const g = new T.InstancedBufferGeometry(),
      s = new Float32Array(DRIPN * 4);
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < s.length; i++) s[i] = Math.random();
    g.setAttribute('seed', new T.InstancedBufferAttribute(s, 4));
    g.instanceCount = 0;
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uDe: U.uDe, t: { value: 0 }, c: { value: V() }, w: { value: 50 }, k: { value: new T.Color() }, a: { value: 0 } },
        // every drop lives for a third of a second and then falls somewhere else. The heights are the ones the water uses
        vertexShader: `attribute vec4 seed;uniform sampler2D uDe;uniform float t,w;uniform vec3 c;varying vec2 q;varying float l;
void main(){float u=t*(2.6+seed.w)+seed.z*7.,n=floor(u);l=u-n;vec2 r=fract(seed.xy+vec2(n*.61803,n*.41421)+seed.w),e=c.xz-w*.5,p=mod(r*w-e,w)+e;
 float h=texture2D(uDe,(p+${(HALF + 1.5).toFixed(1)})/${GW.toFixed(1)}).r;h=h<-1.?-.93:h+.05;q=vec2(position.x*2.,position.y);
 vec3 x=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);float s=(.2+.26*l)*(.7+.6*seed.z);gl_Position=projectionMatrix*viewMatrix*vec4(vec3(p.x,h,p.y)+x*position.x*s+vec3(0.,position.y*s*.8,0.),1.);}`,
        fragmentShader: `uniform vec3 k;uniform float a;varying vec2 q;varying float l;
void main(){float h=.18+.62*l*(1.-l)*4.*.62,o=smoothstep(.16,.03,abs(q.y-h*(1.-.55*(1.-q.x*q.x))))*step(.12,fract(abs(q.x)*3.1+.2))*smoothstep(1.,.7,abs(q.x));
 o+=smoothstep(.10,.02,length(vec2(abs(q.x)-.55,(q.y-h-.12)*1.)))*.9;o*=(1.-l)*a;if(o<.02)discard;gl_FragColor=vec4(k,o);}`,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 4;
    m.visible = false;
    scene.add(m);
    return m;
  })();
function drawDrips() {
  const r = U.uRa.value,
    n = Math.round(DRIPN * PT.amount * Math.min(1, r * 1.1) * (camD < 95 ? 1 : 0.4));
  drips.visible = n > 0 && !calm && !!U.uDe.value && !IN;
  if (!drips.visible) return;
  const u = drips.material.uniforms;
  drips.geometry.instanceCount = n;
  u.t.value = t;
  u.c.value.copy(look);
  u.w.value = 26 + Math.min(46, camD * 0.62);
  u.k.value.set('#dbe8f2').multiplyScalar(1 - 0.6 * mix + WX.flash);
  u.a.value = 0.42 + 0.2 * r;
}
/* a strong wind takes leaves with it */
let leafT1 = 0;
function windLeaves(dt) {
  if (WIND.v < 6 || F?.b.n === 'Snowfield' || (leafT1 -= dt) > 0) return;
  leafT1 = 0.9 / WIND.v;
  const a = Math.random() * 6.28,
    d = rand(4, 26),
    x = look.x + Math.cos(a) * d,
    z = look.z + Math.sin(a) * d;
  if (!few(1, x, z)) return;
  const k = wxDry() ? '#c9a873' : F?.b.n === 'Autumn' ? '#c8742c' : '#7f9440';
  mote(
    BIT.leaf,
    x,
    floorAt(x, z) + rand(0.4, 4),
    z,
    WIND.x * 1.1,
    rand(0.2, 1.8),
    WIND.z * 1.1,
    rand(0.13, 0.22),
    k,
    1,
    rand(1.4, 2.6),
    1.6,
  );
}
/* a line for the map: what the sky does now, and what comes next */
const wxLine = () => {
  const n = k => {
      const r = SKIES[k].rain;
      if (r && wxSnow()) return { drizzle: 'Light snow', rain: 'Snow', storm: 'Snowstorm' }[k];
      if (r && wxDry()) return k === 'storm' ? 'Dry storm' : 'Clouds and wind';
      return SKIES[k].n;
    },
    m = Math.max(1, Math.round((WX.left || 0) / 60));
  return `Weather here: ${n(WX.k)}. ${WX.next && WX.next !== WX.k ? `In about ${m} ${m === 1 ? 'minute' : 'minutes'}: ${n(WX.next)}.` : 'It stays like this for a while.'}`;
};
/* whoever flies hears about a storm before it is there */
let wxTold = '';
function wxWarn() {
  if (!play || paused || RC.on || WX.next !== 'storm' || WX.k === 'storm' || !WX.left || WX.left > 70) return;
  const id = HERE.k + ':' + Math.floor(slotF() / SEG / FRONT);
  if (wxTold === id || G.step < 12) return;
  wxTold = id;
  say(
    'A storm is coming',
    G.ride === 'ship' ? 'The wind will push your balloon. Fly low, or land.' : 'A strong wind for a few minutes.',
    4,
  );
}
/* ---------- the air around a lamp: a soft ball of light, small on a clear night and large in fog or rain. High and Ultra ---------- */
const HALN = 72,
  halI = (() => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(HALN * 3), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('c', new T.BufferAttribute(new Float32Array(HALN * 3), 3).setUsage(T.DynamicDrawUsage));
    const m = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { h: { value: 600 }, s: { value: 3 }, a: { value: 0 } },
        vertexShader:
          'attribute vec3 c;uniform float h,s;varying vec3 C;varying float f;void main(){C=c;vec4 p=viewMatrix*vec4(position,1.);f=smoothstep(4.,12.,-p.z)*smoothstep(150.,70.,-p.z);p.xyz*=1.-.9/max(1.,length(p.xyz));gl_Position=projectionMatrix*p;gl_PointSize=s*projectionMatrix[1][1]*h*.5/gl_Position.w;}',
        fragmentShader:
          'uniform float a;varying vec3 C;varying float f;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float k=1.-d;gl_FragColor=vec4(C*(k*k*k*.8+pow(k,9.)*1.4)*a*f,1.);}',
      }),
    );
    m.onBeforeRender = r => {
      m.material.uniforms.h.value = r.getRenderTarget()?.height || r.domElement.height;
      m.material.uniformsNeedUpdate = true;
    };
    m.frustumCulled = false;
    m.renderOrder = 4;
    m.visible = false;
    scene.add(m);
    return m;
  })();
let halK = '';
function drawHalos() {
  halI.visible = bloom && mix > 0.25 && !IN && LTS.length > 0;
  if (!halI.visible) return;
  const u = halI.material.uniforms,
    thick = Math.min(1.2, WX.fog) + 0.3 * WX.rain;
  u.s.value = 2.6 + 3.2 * thick;
  u.a.value = ss(0.25, 0.6, mix) * (0.2 + 0.42 * thick);
  if (halK === lmKey) return; // the lamps are the same as before
  halK = lmKey;
  const p = halI.geometry.attributes.position,
    c = halI.geometry.attributes.c;
  let n = 0;
  for (const [, x, y, z, l] of LTS) {
    if (n >= HALN) break;
    if (l[3] < 7 || l[5] < 0.9) continue; // only lamps, not the light of windows
    p.setXYZ(n, x, y + 0.15, z);
    col.set(l[4]);
    c.setXYZ(n++, col.r, col.g, col.b);
  }
  halI.geometry.setDrawRange(0, n);
  p.needsUpdate = c.needsUpdate = true;
}
