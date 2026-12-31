/* ================= Surfaces: photographed materials in one stack ================= */
const SF = {
    grass: 0,
    earth: 1,
    rock: 2,
    sand: 3,
    plaster: 4,
    brick: 5,
    concrete: 6,
    siding: 7,
    tiles: 8,
    metal: 9,
    asphalt: 10,
    bark: 11,
    boards: 12,
    snow: 13,
    paving: 14,
    cloth: 15,
    glass: 16,
    light: 17,
    smooth: 18,
    gold: 19,
    skin: 20,
    // from here on: people, animals and cars, see 03-bodies.js
    hair: 21,
    knit: 22,
    denim: 23,
    cotton: 24,
    leather: 25,
    paint: 26,
    rubber: 27,
    wet: 28,
    chrome: 29,
    eye: 30,
    gem: 31,
    fur: 32,
    horn: 33,
    tooth: 34,
    lens: 35, // sunglasses
  },
  SN = 512;
const TXA = new T.DataArrayTexture(new Uint8Array(4 * 16).fill(128), 1, 1, 16),
  TXN = new T.DataArrayTexture(new Uint8Array(4 * 16).fill(128), 1, 1, 16),
  leafT = new T.Texture();
for (const x of [TXA, TXN]) {
  x.format = T.RGBAFormat;
  x.type = T.UnsignedByteType;
  x.needsUpdate = true;
}
/* one material sheet of 4 by 4 becomes 16 layers */
async function stack(b64) {
  const bin = atob(b64),
    u = new Uint8Array(bin.length);
  for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
  return createImageBitmap(new Blob([u], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
async function loadTex() {
  const S = window.__tx;
  if (!S) return;
  // files next to the page, or everything inside the page (single-file build)
  let got = 0;
  const one = v => load(v).then(r => (window.__load?.(0.62 + ++got * 0.07, 'Painting the walls'), r));
  const load = async v => {
    if (!S.url) return stack(v);
    const r = await fetch(v);
    if (!r.ok) throw new Error(`${v}: ${r.status}`);
    return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  };
  const N = touch ? 256 : SN,
    put1 = (t, im, srgb) => {
      const c = document.createElement('canvas');
      c.width = c.height = N;
      const x = c.getContext('2d', { willReadFrequently: true }),
        d = new Uint8Array(N * N * 64);
      x.imageSmoothingQuality = 'high';
      const s = im.width / 4;
      for (let i = 0; i < 16; i++) {
        x.drawImage(im, (i % 4) * s, (i >> 2) * s, s, s, 0, 0, N, N);
        d.set(x.getImageData(0, 0, N, N).data, i * N * N * 4);
      }
      t.image = { data: d, width: N, height: N, depth: 16 };
      t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.magFilter = T.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = touch ? 2 : 6;
      t.dispose();
      t.needsUpdate = true;
    };
  const [a, n, l, h] = await Promise.all([S.a, S.n, S.l, S.h].map(one));
  hdrT.image = h;
  hdrT.needsUpdate = true;
  SKYE.key = ''; // from now on the light comes from a photographed sky
  put1(TXA, a, true);
  put1(TXN, n, false);
  leafT.image = l;
  leafT.colorSpace = T.SRGBColorSpace;
  leafT.flipY = false;
  leafT.premultiplyAlpha = false;
  leafT.anisotropy = touch ? 2 : 4;
  leafT.needsUpdate = true;
  window.__tx = null;
}
/* ---------- the light that comes from the whole sky ----------
   Two photographed skies (HDRI, CC0, see CREDITS.md), one by day and one by night. h.webp keeps their brightness as a logarithm:
   13 steps of light in 8 bits, in 23 KB. They are mixed with the weather and the ground, and every surface reflects the result. */
const hdrT = new T.Texture();
hdrT.flipY = false;
hdrT.generateMipmaps = false;
hdrT.minFilter = hdrT.magFilter = T.LinearFilter;
hdrT.colorSpace = T.NoColorSpace;
hdrT.wrapS = T.RepeatWrapping;
const SKYE = { key: '', rt: null, pm: null, m: null, s: null };
function skyEnv(n, cl, dusk, gk) {
  // eight steps between day and night are enough, nobody sees them change
  const has = !!hdrT.image,
    k = [has, Math.round(n * 8), Math.round(cl * 4), Math.round(dusk * 6), gk].join();
  if (k === SKYE.key) return;
  SKYE.key = k;
  if (!SKYE.m) {
    SKYE.pm = new T.PMREMGenerator(ren);
    SKYE.s = new T.Scene();
    SKYE.m = new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: {
        h: { value: hdrT },
        has: { value: 0 },
        n: { value: 0 },
        cl: { value: 0 },
        du: { value: 0 },
        gk: { value: new T.Color() },
      },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform sampler2D h;uniform float has,n,cl,du;uniform vec3 gk;
vec3 pic(vec3 q,float o){vec2 u=vec2(atan(q.z,q.x)*.15915+.5,clamp(acos(clamp(q.y,-1.,1.))*.31831,.004,.496)*.5+o);return exp2(textureLod(h,u,0.).rgb*13.-7.);}
void main(){vec3 q=normalize(d);float y=q.y;vec3 day=mix(vec3(1.15,1.2,1.25),vec3(.5,.75,1.25),pow(max(0.,y),.5)),nig=mix(vec3(1.2,1.1,1.),vec3(.6,.7,1.),max(0.,y));
 if(has>.5){day=pic(q,0.);nig=pic(q,.5);}
 day=mix(day,vec3(dot(day,vec3(.33)))*.5+.55,cl*.8);day=mix(day,day*vec3(1.5,.95,.7)+vec3(1.1,.4,.1)*pow(1.-abs(y),6.),du);
 vec3 c=mix(day,nig,n);c=mix(c,gk*mix(.95,.6,n),smoothstep(.02,-.06,y));gl_FragColor=vec4(c,1.);}`,
    });
    SKYE.s.add(new T.Mesh(new T.SphereGeometry(50, 48, 24), SKYE.m));
  }
  const u = SKYE.m.uniforms;
  u.has.value = has ? 1 : 0;
  u.n.value = Math.round(n * 8) / 8;
  u.cl.value = cl;
  u.du.value = dusk;
  u.gk.value.set(gk);
  const old = SKYE.rt;
  SKYE.rt = SKYE.pm.fromScene(SKYE.s, 0.01, 1, 100);
  scene.environment = SKYE.rt.texture;
  if (typeof scI !== 'undefined') scI.environment = SKYE.rt.texture;
  old?.dispose();
}
const LMC = document.createElement('canvas');
LMC.width = LMC.height = 256;
const LMX = LMC.getContext('2d'),
  lmT = new T.CanvasTexture(LMC);
lmT.flipY = false;
lmT.generateMipmaps = false;
lmT.minFilter = T.LinearFilter;
lmT.colorSpace = T.NoColorSpace;
/* soft noise, drawn once and read everywhere */
const nsT = (() => {
  const N = 256,
    C = 64,
    h = [],
    r = seed(4711),
    d = new Uint8Array(N * N * 4);
  for (let i = 0; i < C * C; i++) h.push(r());
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i / 4,
        y = j / 4,
        a = x | 0,
        b = y | 0,
        u = x - a,
        v = y - b,
        p = u * u * (3 - 2 * u),
        q = v * v * (3 - 2 * v),
        g = (m, n) => h[(n % C) * C + (m % C)];
      d[(j * N + i) * 4] = 255 * ((g(a, b) * (1 - p) + g(a + 1, b) * p) * (1 - q) + (g(a, b + 1) * (1 - p) + g(a + 1, b + 1) * p) * q);
      d[(j * N + i) * 4 + 3] = 255;
    }
  const t = new T.DataTexture(d, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
})();
const U = {
  uNs: { value: nsT },
  uP: { value: P.p },
  uD: { value: CD },
  uN: { value: 0.3 },
  uT: { value: 0 },
  uA: { value: TXA },
  uX: { value: TXN },
  uE: { value: new T.Color(1, 1, 1) },
  uSd: { value: V(0, 1, 0) },
  uSc: { value: new T.Color(1, 1, 1) },
  uLm: { value: lmT },
  uLo: { value: V(0, 0, 1 / 160) },
  uB: { value: 0 },
  uRv: { value: new T.Vector2() },
  uLk: { value: new T.Vector2() },
  uL: { value: new T.Color() },
  uK: { value: new T.Vector2() },
  uRc: { value: null }, // the last picture, see mCopy
  uPV: { value: new T.Matrix4() },
  uMi: { value: 0 },
  uQ: { value: 1 }, // 0 on the lowest picture setting: no rooms behind windows, no fine shading
  uCl: { value: 0.2 }, // clouds, wet ground, wind: 51-sky.js
  uWt: { value: 0 },
  uWi: { value: 1 },
  uWd: { value: V(-2, 1, 2.3) }, // where the wind goes, and how strong it is
  uSe: { value: new T.Vector4(1, 1, 1, 0) }, // the colours of the week: 51-seasons.js
  uSn: { value: 0 }, // fresh snow on the roofs
  uRa: { value: 0 }, // rain that falls right now
  uFg: { value: 0 }, // how thick the air is
  uFl2: { value: 0 }, // a flash of lightning
  // what you can use or gather right now shines a little: x, z, how far it reaches, how strong. See drawNear
  uNr: { value: new T.Vector4(0, 0, 14, 0) }, // where the short grass grows: x, z, how far, how high
  uHi: { value: [new T.Vector4(), new T.Vector4()] },
  uHc: { value: [new T.Color(), new T.Color()] },
};
const HIGHF = `uniform vec4 uHi[2];uniform vec3 uHc[2];
vec3 shine(vec3 n,vec3 v,float k){vec3 o=vec3(0.);for(int i=0;i<2;i++){vec4 h=uHi[i];if(h.w>0.){vec2 q=abs(vW.xz-h.xy);o+=uHc[i]*h.w*smoothstep(h.z*1.04,h.z,max(q.x,q.y))*(k+pow(1.-abs(dot(n,v)),2.5)*.8);}}return o;}
`;
const ENVF = T.ShaderChunk.envmap_physical_pars_fragment.replace(/\* envMapIntensity/g, '* envMapIntensity * uE');
const HEAD = `uniform vec3 uP,uD,uE,uSd,uSc;uniform float uN,uT,uB,uWt,uQ,uLa,uSn,uFl2;uniform vec4 uSe;uniform sampler2D uLm,uNs;uniform vec3 uLo;varying vec3 vW;
float hs1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){return texture2D(uNs,p*.015625).r;}
float vnp(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs1(i),hs1(i+vec2(1.,0.)),f.x),mix(hs1(i+vec2(0.,1.)),hs1(i+vec2(1.,1.)),f.x),f.y);}
vec3 lamps(vec3 n){vec2 q=(vW.xz-uLo.xy)*uLo.z;if(uN<.01||q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec3(0.);vec3 c=texture2D(uLm,q).rgb;if(c.r+c.g+c.b<.01)return vec3(0.);float e=1.1*uLo.z;const vec3 L=vec3(.4,.4,.2);vec2 g=vec2(dot(texture2D(uLm,q+vec2(e,0.)).rgb-texture2D(uLm,q-vec2(e,0.)).rgb,L),dot(texture2D(uLm,q+vec2(0.,e)).rgb-texture2D(uLm,q-vec2(0.,e)).rgb,L))*9.;float y=vW.y-max(0.,uP.y*.0);vec3 d=normalize(vec3(g.x,.55,g.y));
 float up=smoothstep(.3,.7,n.y)*smoothstep(2.,3.1,y);return c*c*5.7*smoothstep(.2,.5,uN)*(.16+.84*max(0.,dot(n,d)))*exp(-max(0.,y-2.6)*.42)*(1.-up);}
// leaves and grass in the colours of the week, some more and some less
vec3 weekly(vec3 c,float k){if(uSe.w<.01)return c;float l=dot(c,vec3(.3,.6,.1));return mix(c,l*uSe.rgb,uSe.w*k*(.3+.7*smoothstep(.3,.68,vn(vW.xz*.12+7.))));}
float cloud(){float c=vn(vW.xz*.017+uT*vec2(.021,.013))*.65+vn(vW.xz*.05+uT*vec2(.03,-.01))*.35;return 1.-.30*smoothstep(.46,.66,c)*(1.-uN);}`;
/* Rooms behind the windows. There is nothing behind the glass: for every pixel the shader works out where your look would
   hit a wall, the floor or the ceiling of a small room, and paints that. Every room has its own colours, curtains and lamp.
   From close by there is more: shelves with books, a lamp that hangs down, a table, a plant, somebody who is at home.
   They stand on a flat sheet in the middle of the room, so they move against the wall behind them when you walk past.
   Far away a room is only its light. */
const ROOMF = `float bx(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return max(q.x,q.y);}
vec3 roomAt(vec3 wp,vec3 N,out float lamp){vec3 V=wp-cameraPosition;float ds=length(V);V/=ds;vec3 X=vec3(N.z,0.,-N.x);
 vec3 S=vec3(2.3,2.55,2.6),r=vec3(dot(V,X),V.y,-dot(V,N)),q=vec3(dot(wp,X)+.4,wp.y-.25,0.);vec2 id=floor(q.xy/S.xy);vec3 p=vec3(q.xy-id*S.xy,0.);
 float h=hs1(id+floor(dot(wp,N)*.25+.5)*7.),h2=fract(h*57.3),h3=fract(h*131.7),h4=fract(h*419.2),near=smoothstep(66.,40.,ds);
 // people come home one after the other, and later one light after the other goes out. Some watch television
 lamp=step(.3,h)*smoothstep(-.03,.03,uN-.26-.5*h3)*step(uLa*.5,fract(h*211.3));float tv=step(.88,fract(h*293.1));vec3 glow=mix(mix(vec3(1.34,.74,.30),vec3(1.28,.88,.50),h2),vec3(.35,.62,1.15)*(.55+.6*hs1(vec2(floor(uT*3.+h*9.),h))),tv);
 vec3 amb=mix(vec3(.30,.33,.36)*uE,vec3(.02,.025,.04),uN)*(1.+uFl2);
 vec3 k;if(ds>105.)k=vec3(.42,.38,.32)*(amb*.7+glow*lamp*1.7);else{
 r.z=max(r.z,.02);vec3 t=(mix(vec3(0.),S,step(0.,r))-p)/(r+vec3(equal(r,vec3(0.)))*1e-4);float m=min(t.x,min(t.y,t.z));vec3 e=p+r*m;
 vec3 wall=mix(mix(vec3(.62,.55,.45),vec3(.42,.52,.55),h2),vec3(.68,.66,.62),h3),c=wall;float sh=1.;
 if(m==t.y){c=r.y<0.?mix(vec3(.30,.19,.11),vec3(.26,.25,.24),step(.6,h3))*(.8+.2*step(.5,fract(e.x*2.))):vec3(.72);if(r.y<0.&&near>0.&&length((e.xz-vec2(S.x*.5,1.5))*vec2(1.,1.3))<.8)c=mix(c,mix(vec3(.42,.16,.14),vec3(.16,.26,.36),h4),.8*near);}
 else if(m==t.z){vec2 w=abs(e.xy-vec2(S.x*(.3+.4*h2),1.35))-vec2(.38,.28);if(max(w.x,w.y)<0.)c=mix(vec3(.2,.3,.34),vec3(.55,.33,.2),h3)*(max(w.x,w.y)>-.05?.35:1.);if(e.y<.95&&abs(e.x-S.x*(.7-.4*h2))<.62)c=vec3(.23,.15,.10)*(e.y>.88?1.5:1.);sh=.85;
  if(near>0.&&h2>.42){vec2 b=e.xy-vec2(S.x*(h3>.5?.24:.76),1.62);if(max(abs(b.x)-.42,abs(b.y)-.5)<0.){float ry=fract((b.y+.5)*3.),bi=floor(b.x*15.),bh=hs1(vec2(bi,floor((b.y+.5)*3.)+h*50.));c=mix(c,ry<.1?vec3(.24,.15,.09):ry<.55+.3*bh&&bh>.12?mix(vec3(.55,.16,.12),mix(vec3(.12,.28,.36),vec3(.66,.56,.34),fract(bh*7.)),fract(bh*13.))*(.7+.3*step(.12,fract(b.x*15.))):vec3(.10,.07,.05),near);}}
  if(near>0.&&tv>.5&&bx(e.xy,vec2(S.x*.5,1.25),vec2(.55,.32))<0.)c=mix(c,vec3(.03)+glow*lamp*2.2,near);}
 float dl=length(e-vec3(S.x*.5,S.y-.35,S.z*.55));k=c*(amb*(1.-.22*e.z)*sh+glow*lamp*(2.5/(1.+dl*dl*1.1)));
 if(near>0.){float zc=1.05+.7*h3,tc=zc/r.z;if(tc<m){vec2 f=p.xy+r.xy*tc;float a=0.,gl=0.;vec3 o=vec3(.2);float cx=S.x*(.28+.44*h2);
   if(h4<.34){float sw=sin(uT*.7+h*40.)*.03,hd=length((f-vec2(cx+sw*1.4,1.60))*vec2(1.12,1.))-.125,bd=max(bx(f,vec2(cx+sw,1.10),vec2(.21-.10*smoothstep(1.2,1.46,f.y),.36)),-9.),lg=bx(f,vec2(cx+sw*.5,.38),vec2(.15,.38));a=1.-smoothstep(-.01,.02,min(hd,min(bd,lg)));
    o=hd<.01?(f.y>1.64?mix(vec3(.09,.06,.05),vec3(.42,.30,.16),h2):mix(vec3(.75,.52,.40),vec3(.34,.21,.15),h3)):f.y>.76?mix(vec3(.55,.18,.16),mix(vec3(.16,.34,.46),vec3(.68,.62,.5),h2),h3):vec3(.10,.12,.17);a*=max(lamp,(1.-uN)*step(.5,h2));}
   else if(h4<.58){float pt=bx(f,vec2(cx,.17),vec2(.15-.04*(.34-f.y),.17)),lf=length((f-vec2(cx,.86))*vec2(1.35,1.))-.46-.09*sin(atan(f.x-cx,f.y-.6)*9.);a=1.-smoothstep(-.01,.03,min(pt,lf));o=pt<.0?vec3(.52,.27,.17):mix(vec3(.07,.17,.06),vec3(.20,.36,.13),vn(f*14.+h*30.));}
   else if(h4<.78){float ps=bx(f,vec2(cx,.75),vec2(.018,.72)),sd1=bx(f,vec2(cx,1.55),vec2(.2-.28*(f.y-1.55),.14)),bs=bx(f,vec2(cx,.03),vec2(.15,.025));a=1.-smoothstep(-.005,.015,min(ps,min(sd1,bs)));o=sd1<.01?vec3(.75,.68,.52):vec3(.10);gl=sd1<.01?1.:0.;}
   else{float tp=bx(f,vec2(S.x*.5,.76),vec2(.62,.028)),l1=min(bx(f,vec2(S.x*.5-.52,.37),vec2(.03,.37)),bx(f,vec2(S.x*.5+.52,.37),vec2(.03,.37))),vs=min(bx(f,vec2(cx,.89),vec2(.055,.10)),length(f-vec2(cx,1.08))-.12);a=1.-smoothstep(-.005,.015,min(tp,min(l1,vs)));o=vs<.01?(f.y>.99?mix(vec3(.75,.30,.32),vec3(.85,.72,.30),h3):vec3(.32,.42,.48)):vec3(.34,.21,.12);}
   float cb=min(bx(f,vec2(S.x*.5,S.y-.2),vec2(.012,.22)),bx(f,vec2(S.x*.5,S.y-.5),vec2(.2+.30*(S.y-.5-f.y),.09)));if(tv<.5&&cb<.01&&a<.5){a=1.;o=vec3(.16,.17,.18);gl=step(f.y,S.y-.54);}
   float d2=length(vec3(f,zc)-vec3(S.x*.5,S.y-.35,S.z*.55));k=mix(k,o*(amb*(1.-.15*zc)+glow*lamp*(2.5/(1.+d2*d2*1.1)))+glow*lamp*gl*1.5,a*near);}}
 }
 float cw=.16+.62*h2*step(.45,h3),cu=step(p.x,cw*S.x*.5)+step(S.x*(1.-cw*.5),p.x);if(cu>.5)k=mix(vec3(.75,.72,.66),vec3(.5,.34,.28),step(.7,h2))*(.72+.28*sin(p.x*42.))*(uE*.34*(1.-uN)+glow*lamp*.3+.02);
 return k;}`;
const OCC =
  '{vec3 oq=vW-uP;float al=dot(oq,uD);if(al>1.8&&vW.y-uP.y>mix(.25,1.5,smoothstep(.35,.62,uD.y))){float pr=length(oq-uD*al)*mix(1.9,1.,smoothstep(.35,.62,uD.y));if(pr<2.1||(pr<3.4&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<1.))discard;}}';
const WPOS =
  '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;';
/* what a mirror sees, as far as it is in the picture: walks along the look and stops where something stands in the way */
const MIRF = `uniform sampler2D uRc;uniform mat4 uPV;uniform float uMi;
// the place in the picture, how sure it is, and how far away it stands
vec4 mirP(vec3 p,vec3 r){if(uMi<.5)return vec4(0.);float s=.3,l=0.,j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));s*=.9+.2*j;vec4 o=vec4(0.);
 for(int i=0;i<28;i++){vec4 c=uPV*vec4(p+r*s,1.);vec2 q=c.xy/c.w*.5+.5;if(c.w<4.||q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float z=texture2D(uRc,q).a,d=c.w-z;
  if(d>.02&&d<(s-l)*1.5+.9){float a=l,b=s;for(int k=0;k<5;k++){float m=(a+b)*.5;vec4 e=uPV*vec4(p+r*m,1.);if(e.w>texture2D(uRc,e.xy/e.w*.5+.5).a)b=m;else a=m;}
   c=uPV*vec4(p+r*b,1.);q=c.xy/c.w*.5+.5;vec2 g=smoothstep(vec2(0.),vec2(.09,.05),q)*smoothstep(vec2(0.),vec2(.09,.07),1.-q);o=vec4(q,g.x*g.y*smoothstep(70.,38.,b),b);break;}
  l=s;s*=1.21;}return o;}
vec4 mir(vec3 p,vec3 r){vec4 m=mirP(p,r);return m.z>0.?vec4(texture2D(uRc,m.xy).rgb,m.z):vec4(0.);}
// on moving water a mirrored thing is sharp where it touches the water and soft higher up
vec4 mirW(vec3 p,vec3 r){vec4 m=mirP(p,r);if(m.z<=0.)return vec4(0.);vec2 e=vec2(.0012,.0034)*clamp(m.w*.45,.35,3.5);vec3 c=texture2D(uRc,m.xy).rgb*.3;
 c+=(texture2D(uRc,m.xy+vec2(e.x,e.y)).rgb+texture2D(uRc,m.xy+vec2(-e.x,e.y)).rgb+texture2D(uRc,m.xy+vec2(e.x,-e.y)).rgb+texture2D(uRc,m.xy-vec2(e.x,e.y)).rgb)*.175;return vec4(c,m.z);}`;
const SKYL =
  '{vec3 un=inverseTransformDirection(normal,viewMatrix);totalEmissiveRadiance+=diffuseColor.rgb*uE*mix(vec3(.40,.36,.29),vec3(.80,.90,1.10),un.y*.5+.5);}';
const LAMPS = 'totalEmissiveRadiance+=diffuseColor.rgb*lamps(inverseTransformDirection(normal,viewMatrix));';
/* People, animals and cars: fine detail from three sides, so there are no seams. What each surface does:
   layer of detail, how often it repeats, how deep it is, roughness, metal, clear coat, sheen, how much light goes through */
const BODF = `else if(si<36){int q=si-20;const float DL[16]=float[16](0.,5.,1.,2.,3.,4.,7.,4.,6.,7.,-1.,7.,8.,9.,-1.,-1.),DS[16]=float[16](5.5,3.2,6.5,9.,2.6,6.,16.,4.,.34,8.,1.,3.,1.5,2.4,1.,1.),DD[16]=float[16](.16,.85,1.,.5,.62,.6,.10,.35,.45,.03,0.,.05,1.15,.34,0.,0.),
  RO[16]=float[16](.52,.50,.88,.84,.86,.5,.34,.82,.30,.27,.10,.10,.74,.44,.24,.05),ME[16]=float[16](0.,0.,0.,0.,0.,0.,.42,0.,0.,1.,0.,.25,0.,0.,0.,.55),CC[16]=float[16](.10,.0,.0,.0,.0,.10,1.,.0,.85,.0,1.,1.,.0,.35,.9,1.),SH[16]=float[16](0.,.25,1.,.45,.8,.0,.0,.0,.0,.0,.0,.0,.55,.0,.0,.0);
  if(q==0)diffuseColor.rgb*=mix(vec3(1.),vec3(.96,.86,.79),smoothstep(.08,.55,diffuseColor.g));if(q==10)diffuseColor.rgb*=.75;if(q==9)diffuseColor.rgb*=vec3(1.22,1.1,.93);rf=RO[q];mf=ME[q];ccK=CC[q];shK=SH[q];skK=q==0?1.:0.;
  if(uQ>.5&&DL[q]>=0.){float L=DL[q],s=DS[q],fd=1.;vec3 w=pow(aN,vec3(5.));w/=w.x+w.y+w.z;vec4 a,b,c;vec3 dn;
   if(q==1){vec2 h=vO.xz-vec2(0.,-.02);float an=atan(h.x,h.y);vec2 u2=vec2(an*1.1,vO.y*1.3+length(h)*.8);a=textureGrad(uDt,vec3(u2,L),dFdx(vO.xz)*2.5,dFdy(vO.xz)*2.5);dn=normalize(vec3(oN.z,0.,-oN.x)+1e-4)*(a.x*2.-1.)*DD[q];c=a;}
   else{a=texture(uDt,vec3(vO.zy*s,L));b=texture(uDt,vec3(vO.xz*s,L));c=texture(uDt,vec3(vO.xy*s,L));dn=(vec3(0.,a.y*2.-1.,a.x*2.-1.)*w.x+vec3(b.x*2.-1.,0.,b.y*2.-1.)*w.y+vec3(c.x*2.-1.,c.y*2.-1.,0.)*w.z)*DD[q];c=a*w.x+b*w.y+c*w.z;}
   oN=normalize(oN+dn);bdN=1.;float hi=c.z-.5;diffuseColor.rgb*=1.+hi*(q==1?.9:q==0?.12:q==8?.45:q==12?1.5:q==13?.32:q>5&&q!=7?.0:.5);rf=clamp(rf+(c.w-.72)*(q==0?.35:q==6?.0:.3),.04,1.);
   if(q==6){float fl=step(.93,fract(dot(c.xy,vec2(37.,91.))))*.35;diffuseColor.rgb*=1.+fl;}}
  if(q==15){float nv=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);diffuseColor.rgb=mix(vec3(.045,.06,.09),vec3(.6,.64,.7),pow(1.-nv,3.))+diffuseColor.rgb*.5;}
  if(q==11){float nv=abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.rgb*=mix(2.3,.75,nv);}}`;
/* the leg and arm joints of the people of the city, worked out for each corner: jt = [which limb, upper, lower, end], in 14-people.js */
const CROWDV = `attribute vec4 jt,pa,pb,pk;vec3 ofK(float f){vec3 c=vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.;return c*c*(c*.3+.7);}
mat3 rX(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 rZ(float a){float s=sin(a),c=cos(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
void joint(inout vec3 p,inout vec3 n,mat3 m,vec3 o){p=m*(p-o)+o;n=m*n;}
void bend(inout vec3 p,inout vec3 n){float k=jt.x;if(k<.5)return;float s=mod(k,2.)<.5?1.:-1.;
 if(k<2.5){float a=s<0.?pa.x:pa.z,b=s<0.?pa.y:pa.w;vec3 h=vec3(.082*s,1.,0.);joint(p,n,rX(-(a+b)*jt.w*.85),h-vec3(0.,.88,0.));joint(p,n,rX(b*jt.z),h-vec3(0.,.46,0.));joint(p,n,rX(a*jt.y),h);}
 else{float a=s<0.?pb.x:pb.y,b=s<0.?pb.z:pb.w;vec3 h=vec3(.205*s,1.6,0.);joint(p,n,rZ(-s*.62*jt.y),h);joint(p,n,rX(b*jt.z),h-vec3(0.,.29,0.));joint(p,n,rX(a*jt.y),h);}}`;
/* Plants in the wind. The whole tree leans where the wind goes, long waves of gusts run over the land, and every tree swings
   in its own time. b is the world turned into the space of the plant, because every plant is turned another way */
const WINDF = `uniform vec3 uWd;
vec2 gustAt(vec3 q){float v=uWd.z;vec2 d=uWd.xy/max(v,.1);float s=dot(q.xz,d);return uWd.xy*(.62+.38*sin(s*.13-uT*(.9+v*.11))+.22*sin(s*.31+dot(q.xz,vec2(-d.y,d.x))*.21-uT*1.7));}
// no two trees are equally stiff
float ownK(vec3 q){return .66+.68*fract(sin(q.x*3.7+q.z*9.1)*91.7);}
vec3 bendIn(vec3 p,mat4 m,float k){vec3 q=m[3].xyz;k*=ownK(q);vec2 g=gustAt(q);float v=length(g),h=max(0.,p.y-.35),a=min(1.5,h*h*.0052*k),f=q.x*.37+q.z*.23;
 vec2 o=g*a+vec2(sin(uT*1.35+f),cos(uT*1.12+f*1.3))*h*(.014+.0038*v)*k;float l=length(o);if(l>1.7)o*=1.7/l;vec3 w=vec3(o.x,-dot(o,o)*.16,o.y);return w*mat3(m)/dot(m[0].xyz,m[0].xyz);}
`;
/* every object: the surface number of each corner chooses the photographed material */
function solid(o = {}, wind = 0, occ = 1, bod = 0) {
  const m = new (bod ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)({
    vertexColors: true,
    roughness: 1,
    metalness: 1,
    // the side in the light throws the shadow, so it begins right under a ledge and not a hand further down
    // Round bodies keep the far side, or their own shadow would draw dots on them
    shadowSide: bod ? T.BackSide : T.FrontSide,
    ...o,
  });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float glow,sid;varying float vG,vS;varying vec3 vW,vO,vQ;varying mat3 vM;uniform float uT,uWi;' +
          (wind ? WINDF : '') +
          (bod > 1 ? CROWDV : ''),
      )
      .replace(
        '#include <beginnormal_vertex>',
        bod > 1 ? 'vec3 cwP=position,cwN=normal;bend(cwP,cwN);vec3 objectNormal=cwN;' : '#include <beginnormal_vertex>',
      )
      .replace(
        '#include <begin_vertex>',
        (bod > 1 ? 'vec3 transformed=cwP;' : '#include <begin_vertex>') +
          '\nvG=glow;vS=sid;vQ=normal;vO=position;vM=normalMatrix;\n#ifdef USE_INSTANCING\nvM=normalMatrix*mat3(instanceMatrix);' +
          (occ ? 'vO+=instanceMatrix[3].xyz*.31;' : '') +
          '\n#endif\n' +
          (bod ? '#ifdef USE_SKINNING\nvM=normalMatrix*mat3(skinMatrix);\n#endif\n' : '') +
          (bod > 1 ? 'vG=0.;if(glow>.5)vColor.rgb*=ofK(glow<1.5?pk.x:glow<2.5?pk.y:glow<3.5?pk.z:pk.w);\n' : '') +
          (wind ? 'transformed+=bendIn(position,instanceMatrix,1.);' : ''),
      )
      .replace('#include <project_vertex>', WPOS);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vG,vS;varying vec3 vO,vQ;varying mat3 vM;uniform mediump sampler2DArray uA,uX;const float SC[16]=float[16](.17,.17,.16,.15,.22,.34,.2,.36,.4,.42,.16,.55,.3,.12,.3,2.1);\n' +
          (bod ? 'uniform mediump sampler2DArray uDt;float ccK=0.,shK=0.,skK=0.,bdN=0.;\n' : '') +
          HEAD +
          (occ && !bod ? HIGHF : '') +
          (occ ? ROOMF : 'vec3 roomAt(vec3 a,vec3 b,out float c){c=0.;return a;}'),
      )
      .replace('#include <envmap_physical_pars_fragment>', ENVF)
      .replace('#include <clipping_planes_fragment>', occ ? OCC : '')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  int si=int(vS+.5);vec3 rmC=vec3(0.);float rmA=0.;vec3 oN=normalize(vQ),aN=abs(oN),tT=vec3(1.,0.,0.),tB=vec3(0.,0.,1.),tx=vec3(.5,.5,.6);float rf=.55,mf=0.;
  if(si<16){vec2 tu;if((si==8||si==9)&&aN.y>.12&&aN.y<.985){tT=normalize(vec3(-oN.z,0.,oN.x));tB=cross(tT,oN);if(tB.y>0.)tB=-tB;}else if(aN.y<.7){tB=vec3(0.,-1.,0.);if(aN.x>aN.z)tT=vec3(0.,0.,1.);}
   tu=vec2(dot(vO,tT),dot(vO,tB))*SC[si];vec3 ta=texture(uA,vec3(tu,float(si))).rgb;tx=texture(uX,vec3(tu,float(si))).rgb;bool nat=si<4||si==11||si==13||si==10;diffuseColor.rgb*=nat?ta*1.6:ta*4.6;
   float big=vn((vO.xz+vO.yy)*.55);diffuseColor.rgb*=.88+.24*big;rf=tx.b;if(uQ>1.5){float lu=dot(ta,vec3(.3,.6,.1)),av=dot(textureLod(uA,vec3(tu,float(si)),5.).rgb,vec3(.3,.6,.1));float cav=clamp((lu/max(av,.01)-.45)*1.7,0.,1.);diffuseColor.rgb*=mix(.62,1.,cav);rf=clamp(rf+(.5-cav)*.18,.05,1.);}if(uQ>.5&&!nat&&aN.y<.6){float rk=dot(vO,tT),sn=vn(vec2(rk*2.3,vW.y*.26))*.6+vn(vec2(rk*8.7+3.,vW.y*.55))*.4,sa=si==5||si==12||si==15?.35:si==7?.6:1.;diffuseColor.rgb*=mix(1.,.76+.44*sn,sa)*mix(vec3(1.04,1.,.94),vec3(.95,1.,1.05),vn(vW.xz*.11+vW.y*.07+3.));rf=clamp(rf+(sn-.5)*.22*sa,.05,1.);}
   if(si==9){mf=.35;rf=mix(rf,.75,big*.5);}}
  else if(si==16){vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix);float lmp;if(uQ>.5&&abs(wn.y)<.2&&${occ ? 'true' : 'false'}){rmC=roomAt(vW,normalize(vec3(wn.x,0.,wn.z)),lmp);rmA=1.;rf=.04;mf=0.;diffuseColor.rgb=vec3(.02);}else{rf=.07;mf=.82;diffuseColor.rgb=mix(vec3(.62,.74,.84),vec3(.3,.36,.4),uN)*mix(vec3(1.),diffuseColor.rgb,abs(wn.y)<.2?.35:1.);}}else if(si==17){rf=.5;}else if(si==19){rf=.3;mf=.85;diffuseColor.rgb*=1.35;}${bod ? BODF : 'else if(si==20)rf=.62;else if(si==29){rf=.27;mf=1.;}else if(si==31){float nv=abs(dot(normalize(vNormal),normalize(vViewPosition)));rf=.09;mf=.1;diffuseColor.rgb*=mix(2.6,.65,nv)*(.7+.75*vn(vO.xz*6.+vO.yy*vec2(1.5,2.5)))*(1.+.9*smoothstep(.55,.62,vn(vO.xy*9.+vO.zz*7.)));}else if(si>21&&si<26)rf=.85;'}else rf=.42;
  ${occ ? 'if(uB==13.&&si<14){float sw=smoothstep(.5,.8,inverseTransformDirection(normalize(vNormal),viewMatrix).y+(vn(vW.xz*1.3)-.5)*.35+uSn*.24);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.82,.88),sw*.92);}' : ''}
  {float up=smoothstep(.2,.8,inverseTransformDirection(normalize(vNormal),viewMatrix).y);diffuseColor.rgb*=1.-.3*uWt*(.4+.6*up);rf=mix(rf,rf*.35+.05,uWt*(.35+.65*up));}
  diffuseColor.rgb*=cloud();${occ ? 'diffuseColor.rgb*=mix(.72,1.,smoothstep(-.1,1.3,vO.y));' : ''}`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rf;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mf;')
      .replace(
        '#include <normal_fragment_maps>',
        'if(si<16){vec2 bn=(tx.xy*2.-1.)*1.05;normal=normalize(vM*normalize(oN+tT*bn.x+tB*bn.y));}' +
          (bod ? 'else if(bdN>.5)normal=normalize(vM*oN)*(gl_FrontFacing?1.:-1.);' : ''),
      )
      .replace(
        '#include <emissivemap_fragment>',
        `if(rmA>.5){float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);totalEmissiveRadiance+=rmC*(1.-.85*fr);}else if(si==16)totalEmissiveRadiance+=vec3(1.06,.58,.24)*vG*smoothstep(.25,.7,uN)*mix(.12,1.15,step(.36,hs1(floor(vec2(vW.x+vW.z,vW.y)*.42))));else totalEmissiveRadiance+=vColor.rgb*vG*(si==17?mix(.35,1.,uN):uN);` +
          LAMPS +
          (occ && !bod ? 'totalEmissiveRadiance+=shine(normal,normalize(vViewPosition),.018)*.7;' : '') +
          // a thin bright edge from the sky, so that people stand out from what is behind them
          (bod
            ? 'if(si>19&&uQ>.5){float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.),rm=pow(1.-nv,3.);totalEmissiveRadiance+=(diffuseColor.rgb*.75+.03)*uE*rm*(si==26||si>27?.25:.75);if(si==20)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.09,.025,.012)*uE*(.4+.6*rm);' +
              // light from behind draws a line around you: the sun by day, the moon by night
              'vec3 vd=normalize(vViewPosition),sv=normalize((viewMatrix*vec4(uSd,0.)).xyz);float r4=pow(1.-nv,4.);totalEmissiveRadiance+=(diffuseColor.rgb*.6+.05)*(uSc*.16*r4*smoothstep(-.1,.6,dot(normal,sv))*(.35+.65*smoothstep(.2,-.6,dot(vd,sv)))+vec3(.30,.42,.70)*uN*rm*.55);' +
              // the light that sits in an eye, on teeth and on dark glasses
              'if(si==30||si>33){vec3 rl=reflect(-vd,normal);float gl0=smoothstep(.945,.975,dot(rl,vec3(-.42,.61,.672)))+.3*smoothstep(.975,.99,dot(rl,vec3(.5,.28,.82)));totalEmissiveRadiance+=vec3(.9,.95,1.)*gl0*(si==34?.12:.9)*mix(1.,.10,uN);if(si==35)totalEmissiveRadiance+=mix(vec3(.10,.12,.08),vec3(.55,.72,1.),smoothstep(-.10,.22,inverseTransformDirection(rl,viewMatrix).y))*uE*(.05+.5*r4);}}'
            : ''),
      );
    if (bod)
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <lights_physical_pars_fragment>',
          // skin: light goes in, turns red and comes out a little further on
          T.ShaderChunk.lights_physical_pars_fragment
            .replace(
              'vec3 irradiance = dotNL * directLight.color;',
              'float dq=dot(geometryNormal,directLight.direction);vec3 irradiance=mix(vec3(dotNL),clamp((vec3(dq)+vec3(.20,.07,.045))/vec3(1.20,1.07,1.045),0.,1.),skK)*directLight.color;',
            )
            .replace(
              'reflectedLight.directSpecular += irradiance * BRDF_GGX(',
              // the shine is only for the side in the light
              'reflectedLight.directSpecular += dotNL * directLight.color * BRDF_GGX(',
            ),
        )
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=ccK;if(si==20||si==25||si==33)material.clearcoatRoughness=.38;if(si==28||si==34)material.clearcoatRoughness=.16;if(si==30||si==35)material.clearcoatRoughness=.03;\n#endif\n#ifdef USE_SHEEN\nmaterial.sheenColor=diffuseColor.rgb*shK*.55;\n#endif',
        );
  };
  m.customProgramCacheKey = () => 'solid' + wind + occ + bod;
  return m;
}
const solidM = solid(),
  solidN = solid({}, 0, 0),
  trunkM = solid({}, 1),
  mats = [
    [solidN, solidM],
    [solidN, solidM],
  ],
  free = solidN;
const patch = m => m; // signs and screens light themselves
/* plain standard materials follow the light of the sky too */
const envI = { v: 1 },
  std = o => {
    const m = new T.MeshStandardMaterial(o);
    Object.defineProperty(m, 'envMapIntensity', { get: () => envI.v });
    return m;
  };
/* orange and pink crowns: the photographed green becomes grey first */
const DYEF =
  'float dy=smoothstep(1.12,1.4,vColor.r/max(vColor.g,.01));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),dy);';
/* a card that turns to you: it stands upright, and leans back a little when you look from above. Every second one is a mirror image */
const CARDUV = '#include <uv_vertex>\nvCq=uv;if(fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71)>.5)vMapUv.x=1.-vMapUv.x;',
  CARDV = `vec3 transformed;{vec3 iq=instanceMatrix[3].xyz;float sc=max(length(instanceMatrix[1].xyz),.001);vec3 f=normalize(cameraPosition-iq-vec3(0.,3.*sc,0.)),rt=normalize(vec3(f.z,0.,-f.x)),up=normalize(mix(vec3(0.,1.,0.),cross(f,rt),.6));
 vec2 g=gustAt(iq);vec3 w=rt*position.x+up*position.y;w.xz+=g*position.y*position.y*.0045;transformed=w*mat3(instanceMatrix)/sc;}`;
/* leaves: photographed twigs on cards, lit as one round crown, with sun shining through */
/* imp: the same material for a whole tree on one card, which always turns to you. See 07-far-trees.js */
function leafMat(imp = 0) {
  const m = new T.MeshLambertMaterial({
    map: imp ? null : leafT,
    alphaTest: imp ? 0.3 : 0.36,
    side: T.DoubleSide,
    vertexColors: true,
    alphaToCoverage: true,
  });
  if (imp) m.map = imp;
  m.customProgramCacheKey = () => 'leaf' + !!imp;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uT,uWi;\n' + (imp ? 'varying vec2 vCq;' : '') + WINDF)
      .replace('#include <uv_vertex>', imp ? CARDUV : '#include <uv_vertex>')
      .replace('#include <begin_vertex>', imp ? CARDV : '#include <begin_vertex>')
      .replace(
        '#include <begin_vertex>',
        // twigs tremble on top of the bending, faster in a strong wind. Some crowns are thinner: a few of their twigs are not drawn
        `#include <begin_vertex>
{vec3 iq=instanceMatrix[3].xyz;float v=uWd.z,am=.022+.0075*min(v,9.),f=3.+min(v,10.)*.42;am*=ownK(iq)*(.75+.5*sin(uT*.61+iq.x*.09+iq.z*.13));transformed+=bendIn(position,instanceMatrix,1.);
 transformed.x+=sin(uT*f+position.y*3.+position.z*4.+iq.x)*am;transformed.z+=cos(uT*f*.87+position.x*4.+iq.z)*am*.85;transformed.y+=sin(uT*f*1.13+position.x*5.+iq.z)*am*.5;
 {float tr=fract(sin(iq.x*12.9+iq.z*78.2)*437.5),cd=fract(sin(floor(float(gl_VertexID)*.25)*12.9898+iq.x)*43758.5);if(cd<.24*tr*tr)transformed=vec3(0.,1.,0.);}}`,
      )
      .replace('#include <project_vertex>', WPOS);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + (imp ? 'varying vec2 vCq;' : '') + HEAD + HIGHF)
      .replace('#include <envmap_physical_pars_fragment>', ENVF)
      .replace('#include <clipping_planes_fragment>', OCC)
      .replace(
        '#include <color_fragment>',
        // a twig seen from the side would be a long smear: it fades out, except on firs, where the branches lie flat
        (imp
          ? ''
          : 'if(vMapUv.x>.5||vMapUv.y<.5)diffuseColor.a*=smoothstep(.10,.36,abs(dot(normalize(cross(dFdx(vW),dFdy(vW))),normalize(cameraPosition-vW))));' +
            DYEF) +
          '\n#include <color_fragment>\nif(uB==13.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),smoothstep(.45,.95,inverseTransformDirection(normalize(vNormal),viewMatrix).y+(vn(vW.xz*2.+vW.y)-.5)*.7+uSn*.3)*.8);\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.82)*1.22*cloud()*(1.-.2*uWt);diffuseColor.rgb=weekly(diffuseColor.rgb,1.);',
      )
      .replace(
        '#include <normal_fragment_begin>',
        (imp ? 'vec2 cq=vCq*2.-1.;vec3 normal=normalize(vec3(cq.x*.95,cq.y*.45+.42,.62));' : 'vec3 normal=normalize(vNormal);') +
          'vec3 nonPerturbedNormal=normal;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '{vec3 wn=inverseTransformDirection(normal,viewMatrix);totalEmissiveRadiance+=diffuseColor.rgb*diffuseColor.rgb*uSc*vec3(1.3,1.25,.5)*max(0.,.35-dot(wn,uSd))*.5*(1.-uN*.8);}' +
          SKYL +
          LAMPS +
          'totalEmissiveRadiance+=shine(normal,normalize(cameraPosition-vW),.03)*.22;',
      );
  };
  return m;
}
const leafM = leafMat();
/* kind 0: the tall tufts. 1: the short grass right around you, which fades out with the distance. 2: flowers, whose petals take the
   colour of the place and whose stems stay green */
const plantMat = kind => {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: kind === 2 });
  m.customProgramCacheKey = () => 'plant' + kind;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vW;varying float vY;uniform float uT,uWi;uniform vec3 uP;\n' +
          (kind === 1 ? 'uniform vec4 uNr;' : '') +
          WINDF,
      )
      .replace('#include <color_vertex>', kind === 2 ? 'vColor=color;if(color.b>.5)vColor*=instanceColor;' : '#include <color_vertex>')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvY=position.y;{vec3 iq=instanceMatrix[3].xyz;vec2 gu=gustAt(iq);float gv=length(gu),wa=position.y*(.16+.05*min(gv,8.));vec3 gw=vec3(gu.x*.055*position.y+(sin(uT*1.9+iq.x*.31+iq.z*.17)+.4*sin(uT*(4.3+gv*.5)+iq.z))*wa,0.,gu.y*.055*position.y+cos(uT*1.5+iq.z*.29)*wa*.7);float gl1=length(gw.xz);gw*=min(1.,position.y*.95/max(gl1,.001));gw.y=-gl1*gl1*.35;transformed+=gw*mat3(instanceMatrix)/max(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),1e-4);vec2 aw=iq.xz-uP.xz;float ad=length(aw),pu=smoothstep(1.5,.15,ad)*step(abs(iq.y-uP.y),1.2);transformed.xz+=aw/max(ad,.05)*pu*position.y*1.1;transformed.y*=1.-.62*pu;}' +
          (kind === 1 ? 'transformed*=uNr.w*smoothstep(uNr.z,uNr.z*.62,distance(instanceMatrix[3].xz,uNr.xy));' : ''),
      )
      .replace('#include <project_vertex>', WPOS);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vY;\n' + HEAD)
      .replace('#include <envmap_physical_pars_fragment>', ENVF)
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,vec3(.72,.74,.8))*cloud()*(1.-.16*uWt)*' +
          ['mix(.42,1.16,smoothstep(0.,.42,vY))', 'mix(.30,1.25,smoothstep(0.,.2,vY))', '1.'][kind] +
          ';' +
          (kind < 2 ? 'diffuseColor.rgb=weekly(diffuseColor.rgb,.45);' : ''),
      )
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <emissivemap_fragment>', SKYL + LAMPS);
  };
  return m;
};
const grassM = plantMat(0),
  nearM = plantMat(1),
  flowerM = plantMat(2);

const col = new T.Color(),
  HSL = {};
/* old bright toy colours become paint you could really buy */
const realK = (k, f) => {
  col.set(k);
  if (f) return col;
  col.getHSL(HSL);
  return col.setHSL(HSL.h, HSL.s * (HSL.l > 0.8 ? 0.7 : 0.62), HSL.l * (HSL.l > 0.8 ? 0.93 : 0.9));
};
/* how fine the parts are made: 1 for what you walk past, less for the copies that are only drawn far away */
let DET = 1;
const detN = s => (DET < 1 ? Math.max(4, Math.round(s * DET)) : s);
class Batch {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.g = [];
    this.s = [];
    this.m = null;
    this.t = false;
  }
  /* the surface for what follows, and whether its colours are already true */
  of(m, t = true) {
    this.m = m;
    this.t = t;
    return this;
  }
  sid(k, gl) {
    if (this.m !== null) return gl > 0.6 && this.m !== 'glass' ? SF.light : SF[this.m];
    if (gl > 0.9) return SF.light;
    col.set(k).getHSL(HSL);
    if (HSL.h > 0.03 && HSL.h < 0.13 && HSL.s > 0.2 && HSL.l < 0.55) return SF.boards;
    if (HSL.s < 0.16 && HSL.l < 0.62) return SF.metal;
    if (HSL.s < 0.35 && HSL.l < 0.8) return SF.concrete;
    return SF.plaster;
  }
  add(geo, x, y, z, k, gl = 0, ry = 0, rx = 0, rz = 0) {
    const s = this.sid(k, gl),
      g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z));
    const P1 = g.attributes.position.array,
      N1 = g.attributes.normal.array;
    for (let i = 0; i < P1.length; i++) {
      this.p.push(P1[i]);
      this.n.push(N1[i]);
    }
    realK(k, this.t || gl > 0.6);
    for (let i = 0; i < P1.length / 3; i++) {
      this.c.push(col.r, col.g, col.b);
      this.g.push(gl);
      this.s.push(s);
    }
    g.dispose();
    return this;
  }
  box(x, y, z, w, h, d, k, gl, ry) {
    return this.add(new T.BoxGeometry(w, h, d), x, y + h / 2, z, k, gl, ry);
  }
  cyl(x, y, z, a, b, h, k, gl, s = 10, rx, rz) {
    return this.add(new T.CylinderGeometry(a, b, h, detN(s >= 8 ? Math.max(14, s) : s)), x, y + h / 2, z, k, gl, 0, rx, rz);
  }
  ball(x, y, z, r, k, gl, d = 1) {
    return this.add(new T.SphereGeometry(r, detN(d > 1 ? 20 : 12), detN(d > 1 ? 14 : 9)), x, y, z, k, gl);
  }
  roof(x, y, z, w, h, k) {
    return this.add(new T.ConeGeometry(w * 0.707, h, 4).toNonIndexed(), x, y + h / 2, z, k, 0, Math.PI / 4);
  }
  /* a box with soft edges, a limb between two points, a gabled roof */
  rb(x, y, z, w, h, d, r, k, gl, ry, rx, rz, sg = 4) {
    if (DET < 1) return Math.max(w, h, d) < 0.35 ? this : this.add(new T.BoxGeometry(w, h, d), x, y, z, k, gl, ry, rx, rz);
    const g = new T.BoxGeometry(w, h, d, sg, sg, sg),
      p = g.attributes.position,
      n = g.attributes.normal,
      a = [w / 2 - r, h / 2 - r, d / 2 - r],
      v = V();
    for (let i = 0; i < p.count; i++) {
      const q = [p.getX(i), p.getY(i), p.getZ(i)],
        c = q.map((t, j) => Math.max(-a[j], Math.min(a[j], t)));
      v.set(q[0] - c[0], q[1] - c[1], q[2] - c[2]);
      if (v.lengthSq() < 1e-9) v.set(n.getX(i), n.getY(i), n.getZ(i));
      v.normalize();
      p.setXYZ(i, c[0] + v.x * r, c[1] + v.y * r, c[2] + v.z * r);
      n.setXYZ(i, v.x, v.y, v.z);
    }
    return this.add(g, x, y, z, k, gl, ry, rx, rz);
  }
  limb(a, b, r1, r2, k, s = 10) {
    const A1 = V(...a),
      B1 = V(...b),
      d = B1.clone().sub(A1),
      l = d.length(),
      g = new T.CylinderGeometry(r2, r1, l, detN(s), 1, true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    const c = A1.add(B1).multiplyScalar(0.5);
    this.add(g, c.x, c.y, c.z, k);
    if (DET < 1) return this;
    return this.add(new T.SphereGeometry(r1, s, 7), ...a, k).add(new T.SphereGeometry(r2, s, 7), ...b, k);
  }
  gable(x, y, z, w, h, d, k, o = 0.35, ax = 0, wall) {
    const hw = w / 2,
      L = Math.hypot(hw, h),
      an = Math.atan2(h, hw),
      mk = s => {
        const g = new T.BoxGeometry(L + o, 0.16, d + o * 2);
        g.translate((L + o) / 2, 0, 0);
        g.rotateZ(-an);
        if (s < 0) g.rotateY(Math.PI);
        g.translate(0, h + 0.06, 0);
        if (ax) g.rotateY(Math.PI / 2);
        return g;
      };
    this.add(mk(1), x, y, z, k).add(mk(-1), x, y, z, k);
    if (wall) {
      const m = this.m;
      this.m = wall[0];
      const s = new T.Shape([new T.Vector2(-hw, 0), new T.Vector2(hw, 0), new T.Vector2(0, h)]),
        g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
      if (ax) g.rotateY(Math.PI / 2);
      this.add(g, x, y, z, wall[1]);
      this.m = m;
    }
    return this;
  }
  mesh(e, occ = 1, sh = true) {
    const g = new T.BufferGeometry();
    for (const [k, a, n] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['color', this.c, 3],
      ['glow', this.g, 1],
      ['sid', this.s, 1],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, n));
    const m = new T.Mesh(g, e === 'body' ? bodyM : e === 'free' || !occ ? solidN : solidM);
    m.castShadow = sh;
    m.receiveShadow = true;
    return m;
  }
}
const W0 = new T.Group();
scene.add(W0);
function tex(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const x = new T.CanvasTexture(c);
  x.colorSpace = T.SRGBColorSpace;
  x.anisotropy = 4;
  return x;
}
/* a sign: painted board by day, lit letters at night */
const signMs = [];
function sign(s, w, h, k, e, bg) {
  const m = std({
    roughness: 0.55,
    metalness: 0.1,
    emissive: 0xffffff,
    map: tex(512, ((512 * h) / w) | 0, (c, W, H) => {
      realK(bg || '#20262b');
      c.fillStyle = '#' + col.getHexString();
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#f3f1ea';
      let z = H * 0.72;
      const f = '"Big Shoulders Display","Arial Narrow",Arial,sans-serif';
      c.font = `800 ${z}px ${f}`;
      z *= Math.min(1, (W * 0.86) / c.measureText(s).width);
      c.font = `800 ${z}px ${f}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(s, W / 2, H * 0.54);
    }),
  });
  m.emissiveMap = m.map;
  m.emissiveIntensity = 0.06 + mix * 0.9;
  signMs.push(new WeakRef(m));
  return new T.Mesh(new T.PlaneGeometry(w, h), m);
}
