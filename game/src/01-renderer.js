/* ================= Renderer ================= */
/* Shadows that are sharp where they touch and soft far away. First a look around for what stands in the way, closest right
   here so that a thin thing is never missed, then twelve samples as wide as the distance asks for. A radius below 10 means the plain soft shadow, for simple devices. */
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment
  .replace(
    'bool frustumTest = inFrustum && shadowCoord.z <= 1.0;',
    `bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
#if defined( SHADOWMAP_TYPE_PCF_SOFT )
 if(frustumTest&&shadowRadius>=10.){vec2 tz=1./shadowMapSize;float w=(shadowRadius-10.)/76.,an=6.2832*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),bz=0.,bn=0.;
  for(int i=0;i<14;i++){float k=(float(i)+.3)/14.,a=an+float(i)*2.39996;k*=sqrt(k);float z=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*k*w*1.3));if(z<shadowCoord.z-.0003){bz+=z;bn+=1.;}}
  if(bn<.5)return 1.;float r=clamp((shadowCoord.z-bz/bn)*229.*.055/76.,tz.x*1.15,w*1.8),s=0.;
  for(int i=0;i<12;i++){float k=sqrt((float(i)+.5)/12.),a=an+float(i)*2.39996;s+=shLerp(shadowMap,shadowMapSize,shadowCoord.xy+vec2(cos(a),sin(a))*k*r,shadowCoord.z-r*.35);}
  return s/12.;}
#endif`,
  )
  .replace(
    'float getShadow(',
    `float shLerp(sampler2D m,vec2 sz,vec2 uv,float z){vec2 c=uv*sz-.5,f=fract(c),b=(floor(c)+.5)/sz,e=1./sz;return mix(mix(texture2DCompare(m,b,z),texture2DCompare(m,b+vec2(e.x,0.),z),f.x),mix(texture2DCompare(m,b+vec2(0.,e.y),z),texture2DCompare(m,b+e,z),f.x),f.y);}
float getShadow(`,
  );
const ren = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(30, 1, 4, 330),
  CD0 = V(1, 1.42, 1).normalize(), // from where the camera looks, inside a room
  CD = CD0.clone(); // and outside, where it turns and tilts
const hemi = new T.HemisphereLight(0xffffff, 0x888888, 0),
  sun = new T.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 230 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.045;
sun.shadow.radius = touch ? 2.4 : 12.4; // from 10 on: soft with the distance
scene.add(hemi, sun, sun.target);
scene.fog = new T.Fog(0xb9c7cf, 95, 215);
/* day and night: sun, colour of the sky light, haze, exposure */
const LOOK = [
  { sky: 0xc4d6ec, gnd: 0, hi: 0.62, sun: 0xffe2ba, si: 8.4, fog: 0xb9cbd8, ex: 0.95, bl: 0.16 },
  { sky: 0x5574aa, gnd: 0, hi: 0.58, sun: 0xb4caf4, si: 3.4, fog: 0x12233b, ex: 1.5, bl: 0.5 },
];
const q2 = new T.PlaneGeometry(2, 2),
  oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  qs = new T.Scene(),
  qm = new T.Mesh(q2);
qs.add(qm);
qm.frustumCulled = false;
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const sm = (f, un) =>
  new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false });
/* The glow, only with High and Ultra. The bright parts of the picture get smaller step by step and then wide again, each step
   added to the next: a wide, soft light for little work. Single bright dots count less, or they would flicker */
const mBright = sm(
  `uniform sampler2D a;uniform vec2 d;vec3 g(vec2 q){vec3 c=min(texture2D(a,q).rgb,vec3(9.));float l=max(c.r,max(c.g,c.b)),k=clamp(l-1.15,0.,1.6);return c*max(k*k/3.2,l-1.95)/max(l,.001);}
void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);vec3 c=g(u+o*d);float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,
  { a: { value: null }, d: { value: new T.Vector2() } },
);
const mDown = sm(
  'uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*4.;c+=texture2D(a,u-d).rgb+texture2D(a,u+d).rgb+texture2D(a,u+vec2(d.x,-d.y)).rgb+texture2D(a,u-vec2(d.x,-d.y)).rgb;gl_FragColor=vec4(c*.125,1.);}',
  { a: { value: null }, d: { value: new T.Vector2() } },
);
const mUp = sm(
  `uniform sampler2D a;uniform vec2 d;uniform float k;void main(){vec3 c=texture2D(a,u+vec2(-d.x*2.,0.)).rgb+texture2D(a,u+vec2(d.x*2.,0.)).rgb+texture2D(a,u+vec2(0.,d.y*2.)).rgb+texture2D(a,u-vec2(0.,d.y*2.)).rgb;
c+=(texture2D(a,u+d).rgb+texture2D(a,u-d).rgb+texture2D(a,u+vec2(d.x,-d.y)).rgb+texture2D(a,u-vec2(d.x,-d.y)).rgb)*2.;gl_FragColor=vec4(c*k/12.,1.);}`,
  { a: { value: null }, d: { value: new T.Vector2() }, k: { value: 1 } },
);
mUp.blending = T.CustomBlending;
mUp.blendSrc = mUp.blendDst = T.OneFactor;
mUp.transparent = true;
/* the picture of the last frame at half size, with the distance in the fourth channel: water and puddles mirror it */
const mCopy = sm(
  'uniform sampler2D a,d;uniform vec2 nf;void main(){float z=texture2D(d,u).x;gl_FragColor=vec4(min(texture2D(a,u).rgb,vec3(6.)),nf.x*nf.y/(nf.y-z*(nf.y-nf.x)));}',
  { a: { value: null }, d: { value: null }, nf: { value: new T.Vector2(4, 330) } },
);
/* contact shade: how much of the sky each spot can see, from the depth picture. The second channel is the small shadow
   right behind an edge, which no shadow map is fine enough for: a short walk towards the sun */
const mAO = sm(
  `uniform sampler2D d;uniform vec2 nf,th,px;uniform vec3 sd;uniform float cs,sn;float lz(vec2 q){float z=texture2D(d,q).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}vec3 vp(vec2 q){float z=lz(q);return vec3((q*2.-1.)*th*z,-z);}
void main(){vec3 p=vp(u);if(-p.z>200.){gl_FragColor=vec4(1.);return;}vec3 r=vp(u+vec2(px.x,0.))-p,l=p-vp(u-vec2(px.x,0.)),t=vp(u+vec2(0.,px.y))-p,b=p-vp(u-vec2(0.,px.y));vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(t.z)<abs(b.z)?t:b;vec3 n=normalize(cross(dx,dy));
 // two sizes at once: narrow gaps are found close by, large hollows further out. What stands far in front does not count
 float a=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832,o=0.,o2=0.,z1=min(1.,14./(-p.z)+.35);
 for(int i=0;i<20;i++){float fi=float(i);if(fi>=sn)break;float k=(fi+.5)/sn,w=a+fi*2.39996,R=2.3*k*k+.10;vec2 q=u+vec2(cos(w),sin(w))*R/(-p.z)/th*.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;
  vec3 v=vp(q)-p;float m=dot(v,v),h=max(0.,dot(v,n)-.03-.0011*-p.z)/(sqrt(m)+.05);o+=h*max(0.,1.-m/7.);o2+=h*max(0.,1.-m/.55);}
 o=(o*.85+o2*.75*z1)*11./sn;float c=0.;
 if(cs>0.&&-p.z<120.&&dot(n,sd)>.05){float st=.09+.0022*-p.z;vec3 q=p+n*.03;float j=fract(a*.7);for(int i=0;i<9;i++){q+=sd*st;vec3 w=q+sd*st*j;vec2 k=(w.xy/(-w.z)/th)*.5+.5;float dz=-w.z-lz(k);if(dz>.03&&dz<.55+st*2.){c=1.-float(i)/11.;break;}}}
 gl_FragColor=vec4(1./(1.+o*.25+o*o*.012),1.-c*cs,1.,1.);}`,
  {
    d: { value: null },
    nf: { value: new T.Vector2(4, 330) },
    th: { value: new T.Vector2() },
    px: { value: new T.Vector2() },
    sd: { value: V(0, 1, 0) },
    cs: { value: 0 },
    sn: { value: 13 }, // how many places are asked
  },
);
/* smooths the grain, but not across an edge */
const mAB = sm(
  'uniform sampler2D a,d;uniform vec2 px,nf;float lz(vec2 q){float z=texture2D(d,q).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}void main(){vec2 s=vec2(0.);float w=0.,z=lz(u);for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=u+(vec2(float(i),float(j))-1.5)*px;float k=1./(.02*z+abs(lz(q)-z)*3.);s+=texture2D(a,q).rg*k;w+=k;}gl_FragColor=vec4(s/w,1.,1.);}',
  { a: { value: null }, d: { value: null }, nf: { value: new T.Vector2(4, 330) }, px: { value: new T.Vector2() } },
);
const mOut = sm(
  `uniform sampler2D a,b,ao,dz;uniform vec2 nf;uniform float ex,k,fl,sh,nt,ak,gr,pl;uniform vec2 px;uniform vec4 fA;uniform vec3 fT;
// the shade has half the size of the picture. Along an edge only those points count that lie at the same distance
float zl(vec2 q){float z=texture2D(dz,q).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
vec2 aoAt(vec2 q){if(ak<.01)return vec2(1.);vec2 c=texture2D(ao,q).rg;float z=zl(q),e=fwidth(z);if(e<.05*z*.06+.12)return c;vec2 s=vec2(0.);float w=0.;
 for(int i=0;i<4;i++){vec2 k=q+(vec2(float(i&1),float(i>>1))*2.-1.)*px*1.4;float g=1./(.03+abs(zl(k)-z));s+=texture2D(ao,k).rg*g;w+=g;}return s/w;}
vec3 tm(vec2 q){vec3 s=texture2D(a,q).rgb;vec2 o=mix(vec2(1.),aoAt(q),ak*(1.-smoothstep(1.6,3.4,max(s.r,max(s.g,s.b)))));
 // shade is not grey: what is hidden from the sky keeps a little of its own colour
 vec3 c=s*mix(pow(vec3(o.x),vec3(1.05,1.,.94)),vec3(1.),0.)*mix(.55,1.,o.y)+texture2D(b,u).rgb*k;c*=ex*pl;
 // ACES film curve (the fit by Stephen Hill), from linear sRGB to linear sRGB
 c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
 // colour grading: cool shade, warm light, a little contrast
 float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(vec3(1.),mix(vec3(.93,.98,1.10),vec3(1.035,1.,.955),smoothstep(.03,.55,l)),gr*(1.-nt*.6));c=mix(vec3(l),c,1.05);
 // from light to the numbers a screen expects (sRGB)
 return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(.41666))-.055,step(.0031308,c));}
void main(){vec3 c=tm(u);if(sh>0.){vec3 n=tm(u+vec2(px.x,0.))+tm(u-vec2(px.x,0.))+tm(u+vec2(0.,px.y))+tm(u-vec2(0.,px.y));c=clamp(c+(c-n*.25)*sh,0.,1.);}
 // the look of a photo: colour, contrast, how pale the dark is, tint
 if(fA.w>.5){float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,fA.x);c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),fA.y);c=clamp(c*fT,0.,1.);c=c*(1.-fA.z)+fA.z;}
 c=mix(c,vec3(1.),fl);vec2 q=u-.5;c*=1.-dot(q,q)*.36;
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`,
  {
    a: { value: null },
    b: { value: null },
    ao: { value: null },
    dz: { value: null },
    nf: { value: new T.Vector2(4, 330) },
    ak: { value: 0.9 },
    ex: { value: 1 },
    k: { value: 1 },
    fl: { value: 0 },
    sh: { value: 0 },
    nt: { value: 0 },
    gr: { value: 1 },
    pl: { value: 1 },
    fA: { value: new T.Vector4(1, 0, 0, 0) },
    fT: { value: V(1, 1, 1) },
    px: { value: new T.Vector2() },
  },
);
let rt,
  gl = [], // the glow, from large to small
  a1,
  a2,
  mrT,
  mirror = !touch, // water and puddles show what stands behind them
  bloom = true,
  aoOn = !touch, // on a phone it comes on later, when there is room for it
  W = 1,
  H = 1,
  zoom = 1;
const FULL = Math.min(touch ? 1.75 : 2, devicePixelRatio || 1),
  QL = [...new Set([1.5, 1.25, 1, 0.85, 0.7, 0.55].map(v => Math.min(v, FULL)))];
let ql = Math.min(QL.length - 1, touch ? 2 : QL.length > 2 ? 1 : 0),
  shEvery = 1,
  more = 1, // draws larger than the screen, for the smoothest edges
  edges = touch ? 2 : 4, // samples for each pixel along an edge
  grassF = touch ? 0.6 : 1; // how much of the grass is drawn
const tgt = (w, h, o = {}) =>
  new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...o });
function targets() {
  [rt, ...gl, a1, a2, mrT].forEach(x => {
    x?.depthTexture?.dispose();
    x?.dispose();
  });
  const w = Math.max(1, (W * QL[ql] * more) | 0),
    h = Math.max(1, (H * QL[ql] * more) | 0),
    dt = new T.DepthTexture(w, h, T.UnsignedIntType);
  rt = tgt(w, h, { depthBuffer: true, samples: edges, depthTexture: dt });
  gl = Array.from({ length: more > 1 ? 6 : 5 }, (_, i) => tgt(w / 4 / 2 ** i, h / 4 / 2 ** i));
  a1 = tgt(w / 2, h / 2, { type: T.UnsignedByteType });
  a2 = tgt(w / 2, h / 2, { type: T.UnsignedByteType });
  mrT = tgt(w / 2, h / 2);
  mAO.uniforms.d.value = mAB.uniforms.d.value = mCopy.uniforms.d.value = mOut.uniforms.dz.value = dt;
  mAO.uniforms.px.value.set(2 / w, 2 / h);
  mAB.uniforms.px.value.set(2 / w, 2 / h);
  mOut.uniforms.px.value.set(1 / w, 1 / h);
  mOut.uniforms.sh.value = QL[ql] < FULL - 0.05 ? 0.4 : 0.22;
}
function size() {
  W = innerWidth;
  H = innerHeight;
  ren.setPixelRatio(FULL);
  ren.setSize(W, H, false);
  targets();
  cam.aspect = W / H;
  zoom = W / H < 0.8 ? 1.32 : W / H < 1.2 ? 1.14 : 1;
  cam.updateProjectionMatrix();
}
const pass = (m, o) => {
  qm.material = m;
  ren.setRenderTarget(o);
  ren.render(qs, oc);
};
function render() {
  ren.setRenderTarget(rt);
  ren.render(IN ? scI : scene, cam);
  const o = mOut.uniforms;
  if (aoOn) {
    const k = Math.tan((cam.fov * Math.PI) / 360);
    mAO.uniforms.th.value.set(k * cam.aspect, k);
    mAO.uniforms.sn.value = more > 1 ? 20 : 13;
    mAO.uniforms.sd.value.copy(U.uSd.value).transformDirection(cam.matrixWorldInverse);
    mAO.uniforms.cs.value = IN || !sun.castShadow ? 0 : 0.42 * (1 - mix * 0.6) * (1 - WX.cloud * 0.6) * DN.k;
    pass(mAO, a1);
    mAB.uniforms.a.value = a1.texture;
    pass(mAB, a2);
  }
  if (bloom) {
    const go = (m, from, to) => {
      m.uniforms.a.value = from.texture;
      m.uniforms.d.value.set((m === mUp ? 0.5 : 1) / from.width, (m === mUp ? 0.5 : 1) / from.height);
      pass(m, to);
    };
    go(mBright, rt, gl[0]);
    for (let i = 1; i < gl.length; i++) go(mDown, gl[i - 1], gl[i]);
    ren.autoClear = false; // the way back adds to what is there
    for (let i = gl.length - 1; i > 0; i--) go(mUp, gl[i], gl[i - 1]);
    ren.autoClear = true;
  }
  if (mirror && !IN) {
    mCopy.uniforms.a.value = rt.texture;
    pass(mCopy, mrT);
    U.uRc.value = mrT.texture;
    U.uPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    U.uMi.value = 1;
  } else U.uMi.value = 0;
  o.a.value = rt.texture;
  o.b.value = gl[0]?.texture || null;
  o.ao.value = a2.texture;
  o.ak.value = aoOn ? (more > 1 ? 1 : 0.92) : 0;
  o.k.value = bloom ? LOOK[0].bl + (LOOK[1].bl - LOOK[0].bl) * mix : 0;
  if (bloom) o.k.value += 0.1 * DN.gold;
  o.nt.value = mix;
  pass(mOut, null);
}
