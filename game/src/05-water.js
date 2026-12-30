/* ================= Water: waves, clear shallows, foam that runs up the shore =================
   Where the ground lies below the water comes from the same heights the feet use, so foam and colour follow every bank.
   Low draws a calm surface with one layer of ripples. Medium adds waves and foam. High mirrors what stands around, and the sun draws its net of light on the ground below. */
const SEAY = -1;
U.uDe = { value: null }; // height of the ground, one number for each metre
U.uFl = { value: 1 }; // which way the river flows
/* ripples and a net of foam, made once so that it repeats without a seam. x, y: slope, z: height, w: how far from the nearest line of the net */
const waveT = (() => {
  const N = touch ? 128 : 256,
    r = seed(90210),
    h = new Float32Array(N * N),
    sx = new Float32Array(N * N),
    sz = new Float32Array(N * N),
    d = new Uint8Array(N * N * 4),
    TAU = Math.PI * 2;
  for (let w = 0; w < 30; w++) {
    // whole waves only, or the edges would not fit
    const a = r() * TAU,
      f = 2 + 15 * (w / 30) ** 1.4,
      kx = Math.round(Math.cos(a) * f),
      kz = Math.round(Math.sin(a) * f),
      l = Math.hypot(kx, kz) || 1,
      am = 1 / (1 + l * l * 0.09),
      ph = r() * TAU,
      cx = [],
      sn = [];
    for (let i = 0; i < N; i++) {
      cx.push(Math.cos((i / N) * TAU * kx + ph));
      sn.push(Math.sin((i / N) * TAU * kx + ph));
    }
    for (let j = 0; j < N; j++) {
      const c = Math.cos((j / N) * TAU * kz),
        s = Math.sin((j / N) * TAU * kz);
      for (let i = 0; i < N; i++) {
        const q = j * N + i,
          C = (cx[i] * c - sn[i] * s) * am;
        h[q] += (sn[i] * c + cx[i] * s) * am;
        sx[q] += C * kx;
        sz[q] += C * kz;
      }
    }
  }
  const G = 9,
    P = Array.from({ length: G * G }, () => [r(), r()]),
    top = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0),
    mh = top(h),
    ms = Math.max(top(sx), top(sz));
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const q = j * N + i,
        // the net is bent by the ripples, or its threads would be straight
        x = (i / N) * G + (sx[q] / ms) * 0.55 + G,
        y = (j / N) * G + (sz[q] / ms) * 0.55 + G,
        a = x | 0,
        b = y | 0;
      let d1 = 9,
        d2 = 9;
      for (let v = -1; v < 2; v++)
        for (let u = -1; u < 2; u++) {
          const p = P[((b + v) % G) * G + ((a + u) % G)],
            e = Math.hypot(a + u + p[0] - x, b + v + p[1] - y);
          if (e < d1) ((d2 = d1), (d1 = e));
          else if (e < d2) d2 = e;
        }
      d[q * 4] = 127.5 + (127 * sx[q]) / ms;
      d[q * 4 + 1] = 127.5 + (127 * sz[q]) / ms;
      d[q * 4 + 2] = 127.5 + (127 * h[q]) / mh;
      d[q * 4 + 3] = 255 * Math.min(1, d2 - d1);
    }
  const t = new T.DataTexture(d, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = touch ? 1 : 4;
  t.needsUpdate = true;
  return t;
})();
/* the heights of a new block, for the water */
function seaBed() {
  const d = new Uint16Array(GW * GW);
  for (let i = 0; i < d.length; i++) d[i] = T.DataUtils.toHalfFloat(HG[i]);
  U.uDe.value?.dispose();
  const t = new T.DataTexture(d, GW, GW, T.RedFormat, T.HalfFloatType);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  U.uDe.value = t;
  U.uFl.value = -F.mz;
}
/* five waves that run with the wind, smaller on the river and the lake than out at sea. w: height and slope */
const WAVEF = `uniform highp sampler2D uDe;uniform float uFl;
float bed(vec2 p){return texture2D(uDe,(p+${(HALF + 1.5).toFixed(1)})/${GW.toFixed(1)}).r;}
vec3 waves(vec2 p,float k,float far){vec3 o=vec3(0.);
 #define WV(dx,dz,f,sp,am){float q=dot(p,vec2(dx,dz))*f+uT*sp,a=am*k*smoothstep(1.6/f*46.,1.6/f*22.,far);o+=vec3(sin(q)*a,cos(q)*a*f*vec2(dx,dz));}
 WV(.83,-.56,.42,1.05,.085)WV(.99,-.12,.71,1.5,.058)WV(.45,-.89,1.13,1.95,.036)WV(.96,.28,1.9,2.6,.019)WV(-.2,-.98,2.7,3.2,.011)
 return o;}
float open(vec2 p){vec2 q=abs(p)/170.;return smoothstep(150.,166.,170.*pow(pow(q.x,6.)+pow(q.y,6.),1./6.));}`;
/* a net of squares, fine where you look and coarse towards the horizon */
const SEAN = touch ? 56 : 104,
  seaG = (() => {
    const g = new T.PlaneGeometry(2, 2, SEAN, SEAN).rotateX(-Math.PI / 2),
      p = g.attributes.position,
      f = v => Math.sign(v) * (Math.abs(v) * SEAN * 0.42 + Math.abs(v) ** 6 * (560 - SEAN * 0.42));
    for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)), 0, f(p.getZ(i)));
    g.deleteAttribute('normal');
    g.deleteAttribute('uv');
    return g;
  })();
const sea = new T.Mesh(
  seaG,
  new T.ShaderMaterial({
    transparent: true,
    uniforms: Object.assign({ ...U }, { fc: { value: new T.Color() }, uWv: { value: waveT } }),
    vertexShader: `uniform float uT,uQ,uWi;varying vec3 vW;varying float vH;${WAVEF}
 void main(){vec4 q=modelMatrix*vec4(position,1.);vH=0.;
  if(uQ>.5){float d=max(0.,-1.-bed(q.xz));vH=waves(q.xz,mix(.42,1.25,open(q.xz))*mix(.8,1.25,clamp(uWi-1.,0.,1.))*mix(.3,1.,smoothstep(0.,1.6,d)),distance(cameraPosition,q.xyz)).x;q.y+=vH;}
  vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:
      HEAD +
      MIRF +
      WAVEF +
      `uniform vec3 fc;uniform sampler2D uWv;uniform vec2 uRv;uniform float uCl,uWi;varying float vH;
 vec2 slp(vec2 u){return texture2D(uWv,u).xy*2.-1.;}
 void main(){vec2 p=vW.xz;float far=distance(cameraPosition,vW),dl=max(0.,uSd.y),dp=max(0.,-1.-bed(p)+vH);vec3 v=(cameraPosition-vW)/far;
  float hz=smoothstep(95.,215.,far);
  // Low: one layer of ripples, the colour of the sky, a white edge
  if(uQ<.5){vec2 w=slp(p*.085+uT*vec2(.021,.013))*.16;vec3 n=normalize(vec3(w.x,1.,w.y));float fr=.04+.9*pow(1.-max(0.,dot(n,v)),4.);
   vec3 c=mix(vec3(.05,.17,.17),vec3(.014,.07,.10),smoothstep(.2,3.,dp))*(uSc*.30*dl+uE*.6);c=mix(c,mix(vec3(.95,1.,1.05),vec3(.42,.6,.92),max(0.,reflect(-v,n).y))*uE,fr);
   c+=uSc*pow(max(0.,dot(reflect(-v,n),uSd)),90.)*.7;float ed=smoothstep(.16,.05,dp);c=mix(c,vec3(.6)*(uSc*.25*dl+uE*.6),ed*.5);
   gl_FragColor=vec4(mix(c,fc,hz),mix(.35,.96,smoothstep(.03,1.4,dp)));return;}
  float op=open(p),rx=46.+(sin(p.y*.03+uRv.x)-sin(uRv.x))*uRv.y,rv=smoothstep(9.,6.,abs(p.x-rx))*(1.-op),calm=mix(.3,1.,smoothstep(0.,1.6,dp));
  // big waves, then two layers of ripples. On the river they go with the stream
  vec3 g=waves(p,mix(.42,1.25,op)*mix(.8,1.25,clamp(uWi-1.,0.,1.))*calm,far*.6);
  vec2 fl=vec2(0.,-uT*uFl*rv*1.5),q=p+fl;float ne=smoothstep(130.,12.,far);
  vec2 w=g.yz+slp(q*.071+uT*vec2(.014,.009))*mix(.13,.17,op)+slp(q.yx*.193-uT*vec2(.031,-.022))*.14*mix(.35,1.,ne),wm=w;w+=slp(q*.53+uT*vec2(-.05,.06))*.085*ne*ne;
  vec3 n=normalize(vec3(-w.x,1.,-w.y)),r=reflect(-v,n);r.y=abs(r.y);
  // what it mirrors: the sky with its clouds, and on High the city
  vec3 sky=mix(vec3(1.12,1.13,1.12),vec3(.34,.55,.96),pow(r.y,.5))*uE;
  {vec2 cq=r.xz/(r.y+.2);float cn=vn(cq*4.+uT*.02)*.6+vn(cq*9.+uT*.03)*.4;sky=mix(sky,vec3(1.1)*uE,smoothstep(.45,.8,cn+uCl*.25)*.34*(1.-uN*.6));}
  float mk=0.;if(uQ>1.5){vec3 rf=reflect(-v,normalize(vec3(-wm.x*.3,1.,-wm.y*.3)));rf=normalize(vec3(rf.x,max(abs(rf.y),.04),rf.z));vec4 mr=mirW(vW,rf);sky=mix(sky,mr.rgb,mr.a);mk=mr.a;}
  float nv=max(0.,dot(n,v)),fr=.02+.98*pow(1.-nv,5.),cl=cloud();
  // light goes in, and what comes back is green where it is shallow and nearly black where it is deep
  float way=dp/max(.35,v.y);vec3 deep=mix(vec3(.085,.30,.27),vec3(.010,.062,.092),1.-exp(-way*.55));
  vec3 sun=uSc*dl*cl,c=deep*(sun*.32*clamp(1.+dot(n.xz,uSd.xz)*2.6,.35,2.)+uE*.55*(1.-(w.x+w.y)*.5));
  // a wave with the sun behind it is lit from inside
  c+=vec3(.03,.16,.13)*uSc*cl*smoothstep(-.02,.16,vH+g.x*.5)*pow(max(0.,dot(v,-normalize(vec3(uSd.x,-.12,uSd.z)))),3.)*.55;
  c=mix(c,sky,clamp(fr*1.35+.03+mk*.17*(1.-fr),0.,1.));
  float sp=mix(420.,70.,smoothstep(8.,120.,far));c+=uSc*cl*pow(max(0.,dot(r,uSd)),sp)*(sp*.0075+.4)*mix(1.,.09,uN);c+=vec3(.10,.17,.15)*lamps(n)*2.;
  if(uWt>.02){vec2 rp=p*1.7,ri=floor(rp),rf=fract(rp)-.5;float rh=hs1(ri),ra=fract(uT*1.4+rh);c+=sky*smoothstep(.06,0.,abs(length(rf)-ra*.45))*(1.-ra)*uWt*.35;}
  // foam: a net that opens and closes, at the edge, on the lines that run up the shore, and on the crests out at sea
  float n1=vn(p*.55+uT*.05),n2=vn(p*1.9-uT*.12),lace=1.-min(texture2D(uWv,q*.115+uT*vec2(.006,.004)+w*.08).w,texture2D(uWv,q*.21-uT*vec2(.007,.009)).w*1.25),
   str=mix(.55,1.,op),run=dp*mix(5.2,2.6,op)+uT*mix(.75,1.15,op)+n1*4.5,ln=pow(.5+.5*sin(run),5.)*smoothstep(mix(.62,1.5,op),.04,dp),
   lap=.5+.5*sin(uT*.8+n1*9.+p.x*.11-p.y*.09),ed=smoothstep(.05+.17*lap*mix(.7,1.3,op),.0,dp)*mix(.62,.95,n2),cr=op*smoothstep(.13,.27,vH+(n1-.5)*.16)*smoothstep(1.05,1.9,uWi+.35)*ne,
   am=clamp(max(ed*.86,max(ln*str,cr*.7)),0.,1.),fo=smoothstep(1.02-am*.62,1.22-am*.5,lace+n2*.16)*smoothstep(0.,.12,am)*mix(.55,1.,ne);
  vec3 white=vec3(.80,.84,.85)*(sun*.30+uE*.62);c=mix(c,white,fo*.88);
  // the net of light on the bottom, only where you can see down. High draws it on the ground itself, in 04-ground.js
  float a=mix(smoothstep(0.,.07,dp)*.30,.975,1.-exp(-max(0.,way-.05)*1.05));
  if(uQ<1.5){float ca=min(texture2D(uWv,p*.19+uT*vec2(.03,.017)).w,texture2D(uWv,p.yx*.23-uT*vec2(.021,.03)).w);c+=uSc*vec3(.75,1.,.85)*dl*cl*pow(1.-ca,9.)*.085*smoothstep(.05,.35,dp)*exp(-way*1.3)*(1.-fr)*ne;}
  a=max(max(a,fo*.92),fr*.9*smoothstep(0.,.05,dp));gl_FragColor=vec4(mix(c,fc,hz),a);}`,
  }),
);
sea.position.y = SEAY;
sea.renderOrder = 2;
sea.frustumCulled = false;
scene.add(sea);
/* the fine part of the net stays where you look. It moves in whole steps, so the waves do not swim */
function seaTick() {
  sea.position.x = Math.round(look.x / 2) * 2;
  sea.position.z = Math.round(look.z / 2) * 2;
}
