/* ================= Water: clear at the shore, deep further out, with moving ripples ================= */
const sea = new T.Mesh(
  new T.PlaneGeometry(1100, 1100),
  new T.ShaderMaterial({
    transparent: true,
    uniforms: { ...U, t: { value: 0 }, m: { value: 0 }, fc: { value: new T.Color() } },
    vertexShader: 'varying vec3 vW;void main(){vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:
      HEAD +
      MIRF +
      `uniform vec3 fc;uniform float t,m;uniform vec2 uRv,uLk;uniform float uCl;vec2 rip(vec2 p){float e=.12;float a=vnp(p),b=vnp(p+vec2(e,0.)),c=vnp(p+vec2(0.,e));return vec2(a-b,a-c)/e;}
 void main(){vec2 p=vW.xz;float wb=(vn(p*.7)-.5)*.5,rx=46.+(sin(p.y*.03+uRv.x)-sin(uRv.x))*uRv.y,h=-3.4*smoothstep(8.,4.3,abs(p.x-rx)+wb);h=min(h,-3.6*smoothstep(27.,20.,distance(p,uLk)+wb));vec2 ap=abs(p)/170.;h=min(h,-9.*smoothstep(152.,167.,170.*pow(pow(ap.x,6.)+pow(ap.y,6.),1./6.)+wb*2.));float dp=max(0.,-1.-h);
 vec2 w=rip(p*.55+vec2(t*.22,t*.13))*.10+rip(p*1.35-vec2(t*.3,-t*.19))*.075+rip(p*3.4+vec2(-t*.4,t*.5))*.04;w*=mix(1.,.35,smoothstep(20.,110.,distance(cameraPosition,vW)));vec3 n=normalize(vec3(w.x,1.,w.y)),v=normalize(cameraPosition-vW),r=reflect(-v,n);r.y=abs(r.y);
 vec3 sky=mix(vec3(1.15,1.15,1.12),vec3(.36,.56,.95),pow(r.y,.5))*uE;{vec2 cq=r.xz/(r.y+.2);float cn=vn(cq*4.+uT*.02)*.6+vn(cq*9.+uT*.03)*.4;sky=mix(sky,vec3(1.1)*uE,smoothstep(.45,.75,cn+uCl*.25)*.5*(1.-uN*.6));}{vec3 rf=reflect(-v,normalize(vec3(w.x*.4,1.,w.y*.4)));rf=normalize(vec3(rf.x,max(abs(rf.y),.04),rf.z));vec4 mr=mir(vW,rf);sky=mix(sky,mr.rgb,mr.a);}float fr=.02+.98*pow(1.-max(0.,dot(n,v)),5.);
 vec3 deep=mix(vec3(.12,.24,.21),vec3(.016,.075,.10),smoothstep(.2,3.2,dp));float dl=max(0.,uSd.y);vec3 c=deep*(uSc*.32*dl+uE*.55)*cloud();c=mix(c,sky,clamp(fr*1.5+.05,0.,1.));c+=uSc*pow(max(0.,dot(r,uSd)),240.)*2.2*(.4+.6*cloud());c+=vec3(.10,.17,.15)*lamps(n)*2.;if(uWt>.02){vec2 rp=p*1.7;vec2 ri=floor(rp),rf=fract(rp)-.5;float rh=hs1(ri),ra=fract(t*1.4+rh);c+=sky*smoothstep(.06,0.,abs(length(rf)-ra*.45))*(1.-ra)*uWt*.35;}
 float f=vn(p*2.1+t*.2)*.6+vn(p*5.-t*.3)*.4;float fo=smoothstep(.62,.95,f*.8+smoothstep(.5,.0,dp)*.5*(.7+.3*sin(t*.9+p.x*.3+p.y*.2)))*smoothstep(.6,.05,dp);c=mix(c,vec3(.7)*(uSc*.28*dl+uE*.6),fo*.6);
 float a=mix(smoothstep(0.,.10,dp)*.45,.97,smoothstep(.05,1.7,dp));a=max(a,fo*.8);gl_FragColor=vec4(mix(c,fc,smoothstep(95.,215.,distance(cameraPosition,vW))),a);}`,
  }),
);
sea.rotation.x = -Math.PI / 2;
sea.position.y = -1;
sea.renderOrder = 2;
scene.add(sea);
