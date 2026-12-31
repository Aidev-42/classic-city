/* ================= Ground: one map says where road, trail, rock and sand lie ================= */
const CW = touch ? 320 : 512,
  cover = (x, z, h) => {
    const r = Math.hypot(x, z);
    let main = 9;
    for (let i = 0; i < 3; i++) {
      const d = toSeg(x, z, ROADS[i]);
      if (d < main) main = d;
    }
    let tr = 9;
    for (let i = 3; i < ROADS.length; i++) {
      const d = toSeg(x, z, ROADS[i]);
      if (d < tr) tr = d;
    }
    return [
      ss(2.3, 1.2, tr) + ss(13.5, 11, r) * 0.55 + ss(4.3, 3.1, main) * 0.55,
      Math.max(ss(27, 19, D2(x, z, F.QUARRY)), ss(30, 21, D2(x, z, F.CRATER)) * 0.85, ss(4.5, 8, h)),
      Math.max(
        r > 30
          ? Math.max(
              ss(10.6, 8.6, Math.abs(x - riverX(z))),
              ss(31, 28, D2(x, z, F.LAKE)),
              ss(148, 153, Math.pow(x ** 6 + z ** 6, 1 / 6)),
              ss(-0.4, -0.8, h),
            )
          : 0,
        ss(33, 24, D2(x, z, F.SCRAP)) * 0.55,
      ),
      Math.max(ss(3.05, 2.75, main), ss(10.2, 9.9, r)),
    ];
  };
U.uW = { value: null };
U.uBT = { value: new T.Color(1, 1, 1) };
U.uWD = { value: V() };
const GROUND = {
  Meadow: [0, '#ffffff'],
  Autumn: [0, '#ffcf7a'],
  Snowfield: [13, '#ffffff'],
  Desert: [3, '#f2dcb8'],
  Blossom: [0, '#f4ffd8'],
  Ashland: [1, '#b0a8a2'],
};
const groundM = (() => {
  const m = new T.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uWv: { value: waveT } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW,vQ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=normal;')
      .replace('#include <project_vertex>', WPOS);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vQ;uniform mediump sampler2DArray uA,uX;uniform sampler2D uW,uWv;uniform vec3 uBT,uWD;\n' +
          HEAD +
          MIRF +
          `
vec3 gC=vec3(1.),gN=vec3(.5,.5,.8);float pud=0.,gF=0.;
float ring(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=hs1(i),a=fract(uT*1.3+h),d=length(f-(vec2(h,fract(h*7.))-.5)*.5);return smoothstep(.05,0.,abs(d-a*.45))*(1.-a);}void lay(float i,float k,vec3 t,float w){if(w<.004)return;vec2 q=vW.xz*k;vec3 a=texture(uA,vec3(q,i)).rgb,b=texture(uA,vec3(q.yx*.31+.37,i)).rgb,n=texture(uX,vec3(q,i)).rgb;const vec3 LU=vec3(.3,.6,.1);
 // the edge between two grounds follows the blades and the crumbs. Far away the large pattern takes over, so nothing repeats in rows
 if(uQ>.5){float e=dot(a,LU)/max(dot(b,LU),.02)-1.;w=clamp(w+e*1.7*w*(1.-w),0.,1.);}a=mix(mix(a,sqrt(a*b),.45),b,gF*.6);gC=mix(gC,a*t,w);gN=mix(gN,n,w);}`,
      )
      .replace('#include <envmap_physical_pars_fragment>', ENVF)
      .replace(
        '#include <color_fragment>',
        `vec4 cw=texture2D(uW,(vW.xz+170.)/340.);float n1=vn(vW.xz*.9)*.5+vn(vW.xz*2.7)*.3+vn(vW.xz*8.)*.2,big=vn(vW.xz*.045)*.6+vn(vW.xz*.16)*.4,sl=1.-normalize(vQ).y;gF=smoothstep(26.,95.,distance(cameraPosition,vW));
  lay(uB,uB==13.?.1:.19,uBT*(.74+.5*big)*mix(vec3(.92,.86,.86),vec3(1.22,1.,.74),smoothstep(.3,.8,vn(vW.xz*.07+9.)*.7+n1*.3)),1.);
  gC=mix(vec3(dot(gC,vec3(.3,.6,.1))),gC,vec3(.74,.76,.86));
  float lit=smoothstep(uWD.z,uWD.z*.35,distance(vW.xz,uWD.xy))*(uB==0.?1.:.4);lay(1.,.17,vec3(1.05,1.,.8),smoothstep(.42,.62,lit*.75+(n1-.5)*.7));
  lay(3.,.15,vec3(.86,.83,.78),smoothstep(.4,.6,cw.b+(n1-.5)*.6));lay(2.,.13,vec3(1.1),smoothstep(.4,.6,max(cw.g,smoothstep(.12,.3,sl))+(n1-.5)*.7));lay(1.,.2,vec3(1.35,1.25,1.12),smoothstep(.38,.62,cw.r+(n1-.5)*.75));
  if(vW.y>11.)lay(13.,.1,vec3(1.),smoothstep(12.,15.,vW.y+n1*3.)*step(sl,.4));
  float rr=length(vW.xz),pv=max(rr<12.?0.:smoothstep(.42,.58,cw.a+(n1-.5)*.10),smoothstep(10.2,10.12,rr));if(rr<12.&&rr>10.)pv=max(pv,smoothstep(2.95,2.88,abs(vW.z)));if(pv>0.){if(rr<10.2){lay(14.,.36,vec3(1.75,1.66,1.5),pv);gC*=1.-pv*.35*smoothstep(.1,.02,abs(rr-9.6));}else{lay(10.,.14,vec3(1.35),pv);gC*=1.-.22*pv*smoothstep(1.3,.2,abs(abs(vW.z)-1.2));float ln=smoothstep(.09,.05,abs(vW.z))*step(fract(vW.x*.2),.5)*step(.35,n1+.1);gC=mix(gC,vec3(.62),ln*.8*pv);}}
  float wet=smoothstep(-.35,-.95,vW.y);gC*=1.-.55*wet;gC*=1.-.34*uWt;
  pud=uWt*smoothstep(.60,.70,vn(vW.xz*.23+4.)*.75+n1*.25+cw.a*.05+cw.r*.03)*smoothstep(.05,.012,sl)*step(vW.y,6.)*(uB==13.?0.:1.);gC*=1.-.5*pud;gC=weekly(gC,.5*smoothstep(.02,.10,gC.g-gC.b)*(1.-wet));diffuseColor.rgb=gC*1.12*cloud();`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '{vec2 bn=(gN.xy*2.-1.)*1.15;vec3 o=normalize(vQ);bn*=1.-pud;normal=normalize(normalMatrix*normalize(o+vec3(bn.x,0.,bn.y)));}'.replace(
          /normalMatrix/,
          'mat3(viewMatrix)',
        ),
      )

      // sunlight that the waves bend into a net, on everything that lies under water. It moves along the rays of the sun, and shade stays dark
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
  if(uQ>1.5&&vW.y<-1.02){float d=-1.-vW.y;vec2 q=vW.xz+uSd.xz/max(.35,uSd.y)*d*.7;float a=texture2D(uWv,q*.15+uT*vec2(.021,.012)).w,b=texture2D(uWv,q.yx*.19-uT*vec2(.015,.022)).w,k=pow(1.-min(a,b*1.15+.02),7.);
   reflectedLight.directDiffuse*=1.+(k*4.2-.22)*smoothstep(.02,.4,d)*exp(-d*.42)*smoothstep(110.,60.,distance(cameraPosition,vW))*(1.-uN*.75);}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        SKYL +
          LAMPS +
          `if(pud>.01){vec3 v=normalize(cameraPosition-vW),n=normalize(vec3((vn(vW.xz*3.+uT*.6)-.5)*.05+(ring(vW.xz*2.2)+ring(vW.xz*3.1+5.))*.16*uWt,1.,(vn(vW.zx*3.-uT*.5)-.5)*.05)),r=reflect(-v,n);float fr=.06+.94*pow(1.-max(0.,dot(n,v)),4.);
   vec3 pk=mix(vec3(1.0,1.12,1.28),vec3(.08,.11,.19),uN)*uE;if(uQ>1.5){vec4 mr=mir(vW,r);pk=mix(pk,mr.rgb,mr.a);}totalEmissiveRadiance+=pud*(pk*fr*1.25+uSc*pow(max(0.,dot(r,uSd)),120.)*.8+lamps(n)*.12*(.3+fr));}`,
      );
  };
  return m;
})();
