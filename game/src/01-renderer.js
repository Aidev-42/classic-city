/* ================= Renderer ================= */
/* Shadows that are sharp where they touch and soft far away. First a look around for what stands in the way, closest right
   here so that a thin thing is never missed, then twelve samples as wide as the distance asks for. A radius below 10 means the plain soft shadow, for simple devices. */
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment
  .replace(
    'bool frustumTest = inFrustum && shadowCoord.z <= 1.0;',
    `bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
#if defined( SHADOWMAP_TYPE_PCF_SOFT )
 if(frustumTest&&shadowRadius>=10.){vec2 tz=1./shadowMapSize;float w=(shadowRadius-10.)/76.,an=6.2832*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),bz=0.,bn=0.;
  for(int i=0;i<14;i++){float k=(float(i)+.3)/14.,a=an+float(i)*2.39996;k*=sqrt(k);float z=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*k*w*1.3));if(z<shadowCoord.z-.00013){bz+=z;bn+=1.;}}
  if(bn<.5)return shLerp(shadowMap,shadowMapSize,shadowCoord.xy,shadowCoord.z);float r=clamp((shadowCoord.z-bz/bn)*229.*.0229*w,tz.x*1.15,w*1.8),s=0.;
  for(int i=0;i<12;i++){float k=sqrt((float(i)+.5)/12.),a=an+float(i)*2.39996;s+=shLerp(shadowMap,shadowMapSize,shadowCoord.xy+vec2(cos(a),sin(a))*k*r,shadowCoord.z-r*.35);}
  // the picture of the shadows ends somewhere. There they fade, and are not cut off
  // right where a thing touches the wall the two answers would mix like sand. There the plain one counts
  s/=12.;float nr=smoothstep(.0013,.0004,shadowCoord.z-bz/bn);if(nr>0.)s=mix(s,min(s,shLerp(shadowMap,shadowMapSize,shadowCoord.xy,shadowCoord.z)),nr);
  vec2 ed=abs(shadowCoord.xy-.5);return mix(s,1.,smoothstep(.42,.495,max(ed.x,ed.y)));}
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
sun.shadow.bias = -0.00012;
sun.shadow.normalBias = 0.045;
sun.shadow.radius = touch ? 2.4 : 12.4; // from 10 on: soft with the distance
/* The picture of the shadows covers only a part of the land. Close to the ground it is small and sharp, from far above it is
   wide, and when you look along the street most of it lies in front of you. half: half its width, front: how far it moves on */
const SHB = { half: 38, front: 0 };
function shadowBox(near, low) {
  const s = SHB,
    h = near ? 27 : low ? 44 : 38;
  s.front += ((low ? (near ? 12 : 20) : 0) - s.front) * 0.12;
  if (s.half !== h) {
    s.half = h;
    Object.assign(sun.shadow.camera, { left: -h, right: h, top: h, bottom: -h }).updateProjectionMatrix();
  }
  // the softness is measured in parts of the picture, so it goes with its size
  if (sun.shadow.radius > 10) sun.shadow.radius = 10 + (2.4 * 38) / h;
}
scene.add(hemi, sun, sun.target);
scene.fog = new T.Fog(0xb9c7cf, 95, 215);
/* day and night: sun, colour of the sky light, haze, exposure */
const LOOK = [
  { sky: 0xc4d6ec, gnd: 0, hi: 0.62, sun: 0xffe2ba, si: 8.4, fog: 0xb9cbd8, ex: 0.95, bl: 0.16 },
  { sky: 0x5574aa, gnd: 0, hi: 0.58, sun: 0xb4caf4, si: 3.4, fog: 0x12233b, ex: 1.5, bl: 0.5 },
];
/* where the picture begins and ends, for every step that works with distances. The camera moves its near end when it comes close */
const NF = { value: new T.Vector2(4, 330) };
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
  `uniform sampler2D a;uniform vec2 d;uniform float th;vec3 g(vec2 q){vec3 c=min(texture2D(a,q).rgb,vec3(9.));float l=max(c.r,max(c.g,c.b)),k=clamp(l-th,0.,1.6);return c*max(k*k/3.2,l-th-.8)/max(l,.001);}
void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);vec3 c=g(u+o*d);float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,
  // th: from which brightness on something glows. By day it is high, so that a white wall in the sun stays a wall
  { a: { value: null }, d: { value: new T.Vector2() }, th: { value: 1.15 } },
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
  { a: { value: null }, d: { value: null }, nf: NF },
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
 if(cs>0.&&-p.z<120.&&dot(n,sd)>.05){float st=.018+.0024*-p.z+.07*smoothstep(3.,14.,-p.z);vec3 q=p+n*.03;float j=fract(a*.7);for(int i=0;i<9;i++){q+=sd*st;vec3 w=q+sd*st*j;vec2 k=(w.xy/(-w.z)/th)*.5+.5;float dz=-w.z-lz(k);if(dz>.03&&dz<.55+st*2.){c=1.-float(i)/11.;break;}}}
 gl_FragColor=vec4(1./(1.+o*.25+o*o*.012),1.-c*cs,1.,1.);}`,
  {
    d: { value: null },
    nf: NF,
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
  { a: { value: null }, d: { value: null }, nf: NF, px: { value: new T.Vector2() } },
);
/* light that you can see in the air. For every point of a small picture the look is followed through the lowest metres of
   air, and at each step the picture of the shadows says whether the sun gets there. So the rays come down between the
   houses and through the trees, from wherever you look. High and Ultra, and only when the air has something to show */
const mRay = sm(
  `uniform sampler2D d,sm;uniform vec2 nf,th;uniform mat4 cw,ms;uniform vec3 cp,sd,tc;uniform float n,hz,gg,top;
float sh(vec3 p){vec4 c=ms*vec4(p,1.);vec2 e=abs(c.xy-.5);float o=max(e.x,e.y);if(o>.495||c.z>1.)return .72;float z=dot(texture2D(sm,c.xy),(255./256.)/vec4(16777216.,65536.,256.,1.));return mix(step(c.z-.0016,z),.72,smoothstep(.40,.495,o));}
void main(){float z=texture2D(d,u).x;z=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));vec3 r=(cw*vec4((u*2.-1.)*th,-1.,0.)).xyz;float l=length(r),t1=min(z*l,150.),t0=nf.x*l;r/=l;
 // only the air below the roofs, where there is something that throws a shadow
 if(r.y<0.)t0=max(t0,(top-cp.y)/r.y);else if(cp.y<top)t1=min(t1,(top-cp.y)/max(r.y,.02));if(t1<=t0){gl_FragColor=vec4(0.,1.,0.,1.);return;}
 float g=dot(r,sd),ph=(1.-gg*gg)/pow(max(.02,1.+gg*gg-2.*gg*g),1.5)*.42+.07,j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),st=(t1-t0)/n,o=0.,all=0.;
 for(int i=0;i<18;i++){float f=float(i);if(f>=n)break;vec3 p=cp+r*(t0+st*(f+j));float k=exp(-max(0.,p.y)*hz);o+=sh(p)*k;all+=k;}
 // an even haze would only make the picture grey. What counts is the difference: where the light gets through, and where it does not
 float w=max(0.,o-all*.56)*st*2.3;gl_FragColor=vec4((1.-exp(-w*.05))*ph,1.,0.,1.);}`,
  {
    d: { value: null },
    sm: { value: null },
    nf: NF,
    th: { value: new T.Vector2() },
    cw: { value: null },
    ms: { value: null },
    cp: { value: null },
    sd: { value: V(0, 1, 0) },
    tc: { value: V() },
    n: { value: 10 },
    hz: { value: 0.11 },
    gg: { value: 0.62 },
    top: { value: 15 },
  },
);
/* the last touch on High and Ultra: FXAA. Four samples for each pixel smooth the edges of things, but not the glitter on
   metal, the thin twigs or a dark roof before a bright sky. This looks for steps in the finished picture and evens them out */
const mFx = sm(
  `uniform sampler2D a;uniform vec2 px;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 M=texture2D(a,u).rgb;float m=L(M),n=L(texture2D(a,u+vec2(0.,px.y)).rgb),s=L(texture2D(a,u-vec2(0.,px.y)).rgb),e=L(texture2D(a,u+vec2(px.x,0.)).rgb),w=L(texture2D(a,u-vec2(px.x,0.)).rgb);
 float hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),r=hi-lo;if(r<max(.035,hi*.11)){gl_FragColor=vec4(M,1.);return;}
 float ne=L(texture2D(a,u+px).rgb),sw=L(texture2D(a,u-px).rgb),nw=L(texture2D(a,u+vec2(-px.x,px.y)).rgb),se=L(texture2D(a,u+vec2(px.x,-px.y)).rgb);
 float eh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e),ev=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s);bool h=eh>=ev;
 float l1=h?s:w,l2=h?n:e,g1=abs(l1-m),g2=abs(l2-m),st=h?px.y:px.x,av;if(g1>=g2){st=-st;av=.5*(l1+m);}else av=.5*(l2+m);float gs=max(g1,g2)*.25;
 vec2 q=u,o=h?vec2(px.x,0.):vec2(0.,px.y);if(h)q.y+=st*.5;else q.x+=st*.5;vec2 p1=q-o,p2=q+o;float d1=L(texture2D(a,p1).rgb)-av,d2=L(texture2D(a,p2).rgb)-av;bool f1=abs(d1)>=gs,f2=abs(d2)>=gs;
 for(int i=0;i<8;i++){if(f1&&f2)break;float k=i<3?1.:i<6?2.:4.;if(!f1){p1-=o*k;d1=L(texture2D(a,p1).rgb)-av;f1=abs(d1)>=gs;}if(!f2){p2+=o*k;d2=L(texture2D(a,p2).rgb)-av;f2=abs(d2)>=gs;}}
 float a1=h?u.x-p1.x:u.y-p1.y,a2=h?p2.x-u.x:p2.y-u.y,dm=min(a1,a2),of=((a1<a2?d1:d2)<0.)!=(m-av<0.)?.5-dm/(a1+a2):0.;
 float sb=clamp(abs((2.*(n+s+e+w)+ne+nw+se+sw)/12.-m)/r,0.,1.);sb=sb*sb*(3.-2.*sb);of=max(of,sb*sb*.55);if(h)q=vec2(u.x,u.y+of*st);else q=vec2(u.x+of*st,u.y);gl_FragColor=vec4(texture2D(a,q).rgb,1.);}`,
  { a: { value: null }, px: { value: new T.Vector2() } },
);
/* the focus of a photo, only while the camera is open: what stands nearer or further away than the person gets soft.
   f: how far away the sharp place is, k: how soft the horizon gets, R: the widest circle in pixels */
const mDof = sm(
  `uniform sampler2D a,d;uniform vec2 nf,px;uniform float f,k,R;
float lz(vec2 q){float z=texture2D(d,q).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
float co(float z){float c=(1./f-1./z)*f;return c>0.?clamp((c-.06)*k,0.,1.):clamp((-c-.10)*k*.7,0.,.75);}
void main(){float z=lz(u),c=co(z)*R,an=6.2832*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),w=1.;vec3 s=texture2D(a,u).rgb,m=s;
 for(int i=0;i<44;i++){float r=sqrt((float(i)+.5)/44.)*R,t=an+float(i)*2.39996;vec2 q=u+vec2(cos(t),sin(t))*r*px;float y=lz(q),e=co(y)*R;
  // something sharp keeps its edge: what lies behind it may not run over it
  if(y>z)e=min(e,c*1.4);float g=smoothstep(r-1.2,r+.8,e);vec3 b=min(texture2D(a,q).rgb,vec3(8.));g*=1.+.25*min(3.,max(b.r,max(b.g,b.b)));s+=b*g;w+=g;}
 gl_FragColor=vec4(s/w,1.);}`,
  {
    a: { value: null },
    d: { value: null },
    nf: NF,
    px: { value: new T.Vector2() },
    f: { value: 20 },
    k: { value: 1 },
    R: { value: 8 },
  },
);
const mOut = sm(
  `uniform sampler2D a,b,ao,dz,ry;uniform vec3 rk;uniform vec2 nf;uniform float ex,k,fl,sh,nt,ak,gr,pl;uniform vec2 px;uniform vec4 fA;uniform vec3 fT;
// the shade has half the size of the picture. Along an edge only those points count that lie at the same distance
float zl(vec2 q){float z=texture2D(dz,q).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
vec2 aoAt(vec2 q){if(ak<.01)return vec2(1.);vec2 c=texture2D(ao,q).rg;float z=zl(q),e=fwidth(z);if(e<.05*z*.06+.12)return c;vec2 s=vec2(0.);float w=0.;
 for(int i=0;i<4;i++){vec2 k=q+(vec2(float(i&1),float(i>>1))*2.-1.)*px*1.4;float g=1./(.03+abs(zl(k)-z));s+=texture2D(ao,k).rg*g;w+=g;}return s/w;}
vec3 tm(vec2 q){vec3 s=texture2D(a,q).rgb;vec2 o=mix(vec2(1.),aoAt(q),ak*(1.-smoothstep(1.6,3.4,max(s.r,max(s.g,s.b)))));
 // shade is not grey: what is hidden from the sky keeps a little of its own colour
 vec3 c=s*mix(pow(vec3(o.x),vec3(1.05,1.,.94)),vec3(1.),0.)*mix(.55,1.,o.y)+texture2D(b,u).rgb*k;if(rk.r+rk.b>.001)c+=rk*texture2D(ry,q).r;c*=ex*pl;
 // ACES film curve (the fit by Stephen Hill), from linear sRGB to linear sRGB
 c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
 // colour grading: cool shade, warm light, a little contrast
 float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(vec3(1.),mix(vec3(.93,.98,1.10),vec3(1.035,1.,.955),smoothstep(.03,.55,l)),gr*(1.-nt*.6));{float mx=max(c.r,max(c.g,c.b)),sa=(mx-min(c.r,min(c.g,c.b)))/max(mx,.001);c=max(mix(vec3(l),c,1.04+.12*gr*(1.-sa)*(1.-sa)),0.);c=mix(c,c*c*(3.-2.*c),.10*gr);}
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
    ry: { value: null },
    rk: { value: V() },
    nf: NF,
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
  r1, // light in the air
  r2,
  dfT, // the photo with its focus
  fxT, // the finished picture, before its edges are smoothed
  rays = false,
  fxaa = false,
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
const aoPx = new T.Vector2();
const tgt = (w, h, o = {}) =>
  new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...o });
function targets() {
  [rt, ...gl, a1, a2, r1, r2, fxT, mrT, dfT].forEach(x => {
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
  r1 = rays ? tgt(w / 3, h / 3) : null;
  r2 = rays ? tgt(w / 3, h / 3) : null;
  fxT = fxaa ? tgt(ren.domElement.width, ren.domElement.height, { type: T.UnsignedByteType }) : null;
  if (fxaa) mFx.uniforms.px.value.set(1 / fxT.width, 1 / fxT.height);
  dfT = null; // made when a photo asks for it
  aoPx.set(2 / w, 2 / h);
  mAO.uniforms.d.value =
    mAB.uniforms.d.value =
    mCopy.uniforms.d.value =
    mOut.uniforms.dz.value =
    mRay.uniforms.d.value =
    mDof.uniforms.d.value =
      dt;
  mAO.uniforms.px.value.set(2 / w, 2 / h);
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
  NF.value.set(cam.near, cam.far);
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
    mAB.uniforms.px.value.copy(aoPx);
    pass(mAB, a2);
    if (more > 1) {
      // Ultra smooths it once more, a little wider
      mAB.uniforms.a.value = a2.texture;
      mAB.uniforms.px.value.multiplyScalar(1.7);
      pass(mAB, a1);
    }
  }
  const ray = r1 && !IN && sun.shadow.map ? rayPower() : 0;
  if (ray > 0.004) {
    const q = mRay.uniforms,
      k = Math.tan((cam.fov * Math.PI) / 360);
    q.sm.value = sun.shadow.map.texture;
    q.th.value.set(k * cam.aspect, k);
    q.cw.value = cam.matrixWorld;
    q.ms.value = sun.shadow.matrix;
    q.cp.value = cam.position;
    q.sd.value.copy(U.uSd.value);
    q.n.value = more > 1 ? 16 : 10;
    pass(mRay, r1);
    mAB.uniforms.a.value = r1.texture;
    mAB.uniforms.px.value.set(1 / r1.width, 1 / r1.height);
    pass(mAB, r2);
    o.ry.value = r2.texture;
    o.rk.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(ray);
  } else o.rk.value.set(0, 0, 0);
  if (bloom) {
    const go = (m, from, to) => {
      m.uniforms.a.value = from.texture;
      m.uniforms.d.value.set((m === mUp ? 0.5 : 1) / from.width, (m === mUp ? 0.5 : 1) / from.height);
      pass(m, to);
    };
    mBright.uniforms.th.value = IN ? 1.3 : 1.95 - 0.8 * Math.max(mix, DN.gold * 0.5);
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
  const fo = photoFocus();
  if (fo) {
    dfT ??= tgt(rt.width, rt.height);
    const q = mDof.uniforms;
    q.a.value = rt.texture;
    q.px.value.set(1 / rt.width, 1 / rt.height);
    q.R.value = Math.max(3, rt.height * 0.0125);
    [q.f.value, q.k.value] = fo;
    pass(mDof, dfT);
    o.a.value = dfT.texture;
  }
  o.b.value = gl[0]?.texture || null;
  o.ao.value = (more > 1 ? a1 : a2).texture;
  o.ak.value = aoOn ? (more > 1 ? 1 : 0.92) : 0;
  o.k.value = bloom ? LOOK[0].bl + (LOOK[1].bl - LOOK[0].bl) * mix : 0;
  if (bloom) o.k.value += 0.1 * DN.gold;
  o.nt.value = mix;
  if (fxT) {
    pass(mOut, fxT);
    mFx.uniforms.a.value = fxT.texture;
    pass(mFx, null);
  } else pass(mOut, null);
}
