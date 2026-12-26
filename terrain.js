import {dye} from './park.js';
// The mountain and everything around it, 65 km across, as one surface: squares that halve toward the eye, down to 12 cm of snow.
import {T,U,R,mat,tex,pass,blit,target,scene,cam} from './core.js';
import {NOISE,GROUND,LIGHT,SNOW,hOf,oOf} from './glsl.js';
import {M,HN,SN,ON,SIZE,snow,ground,small,OK,OB} from './data.js';
const CELLS=small?32:48,MAX=1400,ROOT=65536;export const Q={K:small?2.6:3.1,treeFar:2500};
const VS=NOISE+GROUND+`
in vec2 position;in vec4 inst;uniform vec3 camPos,lodCam;uniform float camGround,lodK;out vec3 wp;out float gy;
float height(vec2 p,float cell,out float g){float i=inside(p);float h=0.;if(i>0.)h=cell<3.?ground(p):groundLin(p);g=h;if(i>0.&&cell<1.1)h+=micro(p,surfAt(p))*(1.-smoothstep(.6,1.1,cell));if(i<1.){float o=outer(p);h=mix(o,h,i);g=mix(o,g,i);}return h;}
void main(){vec2 g=position;float s=inst.z,cell=s/${CELLS}.;vec2 p=inst.xy+g*s;
  float d=length(vec3(p.x-lodCam.x,lodCam.y,p.y-lodCam.z));float m=smoothstep(1.62,1.94,d/(s*lodK));
  vec2 k=g*${CELLS}.;vec2 odd=fract(k*.5)*2.;p-=odd*cell*m;
  float a;float h=height(p,cell*(1.+m),a);gy=a;float D=distance(p,camPos.xz);h-=D*D*6.8e-8;wp=vec3(p.x,h,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`.replace('uniform vec3 camPos,lodCam','uniform mat4 projectionMatrix,viewMatrix;uniform vec3 camPos,lodCam');
export const TRACKS=`uniform sampler2D tT0,tT1;uniform vec2 trackAt;
vec2 trk(vec2 p,out float w0){vec2 a=abs(p-trackAt);float m=max(a.x,a.y);w0=1.-smoothstep(24.,30.,m);float w1=(1.-smoothstep(105.,121.,m))*(1.-w0);vec2 r=vec2(0.);if(w0>0.)r+=texture(tT0,p/61.44).rg*w0;if(w1>0.)r+=texture(tT1,p/245.76).rg*w1;return r;}`;
const FS=NOISE+GROUND+LIGHT.replace('uniform vec3 sunDir,sunCol,camPos,camFwd','uniform vec3 sunDir,sunCol,camPos,camFwd')+SNOW+TRACKS+`
uniform sampler2D tG,tOG,tPic,tN;uniform float treeFar;in vec3 wp;in float gy;out vec4 o;
void main(){vec3 v=camPos-wp;float d=length(v);v/=d;vec2 p=wp.xz;float in_=inside(p);
  vec2 g=vec2(0.);if(in_>0.)g+=texture(tG,p/SIZE).rg*in_;vec2 q=(p-outerAt)/65536.;if(in_<1.)g+=texture(tOG,q).rg*(1.-in_);
  vec3 ng=normalize(vec3(-g.x,1.,-g.y)),n=ng;vec4 S=in_>0.?texture(tS,p/SIZE)*in_:vec4(0.);
  float ao=1.,packed=smoothstep(.3,.7,max(S.x,S.y*.7)),churn=0.;vec3 col;
  float lakeH=abs(gy-1897.9);
  if(lakeH<.42&&in_<.5||lakeH<.1&&length(g)<.008){   // Tahoe
    float t=0.;vec2 w=vec2(0.);float a=1./(1.+d*.0016);w+=(vec2(vnoise(p*.35),vnoise(p*.35+9.))-.5)*.10*a;w+=(vec2(vnoise(p*.021),vnoise(p*.021+5.))-.5)*.05/(1.+d*.00005);float pat=fbm3(p*.0011);n=normalize(vec3(w.x,1.,w.y));
    float nv=max(dot(n,v),.02),F=.02+.98*pow(1.-nv,5.)*.72;vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;vec3 h=normalize(sunDir+v);float ru=mix(.13,.2,pat);float sp=ggx(max(dot(vec3(0,1,0),h),0.),ru)*.25;
    float sf=shadow(wp,n,gy);vec3 deep=mix(vec3(.004,.020,.062),vec3(.006,.030,.080),pat);col=deep*(amb(vec3(0,1,0))+sunCol*max(sunDir.y,0.)*.32)*(1.-F)+textureLod(tAir,sphUV(normalize(r)),0.).rgb*F*.8+sunCol*min(sp*(F+.02)*(.75+.5*pat),6.);col=mix(col,vec3(dot(col,vec3(.3,.59,.11))),.30)*vec3(.40,.42,.47);
  }else{
    float near=1.-smoothstep(90.,150.,d);
    if(in_>.99&&near>0.){float e=max(.045,d*.0016);float a=micro(p,S),b=micro(p+vec2(e,0.),S),c=micro(p+vec2(0.,e),S);vec2 mg=vec2(b-a,c-a)/e*near;g+=mg;
      if(S.y>.05)ao*=mix(1.,.62+.38*smoothstep(-.3,.25,a),smoothstep(.05,.6,S.y)*near);}
    // what the day has done to the snow
    float hs=0.,selfs=1.;if(d<900.&&in_>.5){float gr=smoothstep(.25,.6,S.x),mo=smoothstep(.1,.5,S.y),wear=max(gr,mo*.72);float offp=1.-wear;float cr=vnoise(p*.045)*.5+vnoise(p*.23)*.5;float amt=wear*(.16+1.15*smoothstep(.30,.74,cr))+offp*(.16+.40*smoothstep(.45,.8,cr));
      vec2 lg=textureLod(tG,p/SIZE,${small?4:5}.).rg;float th=atan(-lg.y,-lg.x)/6.28318*12.;float k0=floor(th),fr=smoothstep(.35,.65,th-k0);vec2 gs=vec2(0.);float w1=smoothstep(.42,.58,vnoise(p*.075+11.));mat2 Rb=mat2(1.);vec2 ub=vec2(0.);float wb_=-1.,sc=1.;
      for(int i=0;i<4;i++){float w=((i&1)==0?1.-fr:fr)*((i&2)==0?1.-w1:w1);if(w<.01)continue;float an=(k0+float(i&1))/12.*6.28318;vec2 dn=vec2(cos(an),sin(an));mat2 Rm=mat2(dn.y,dn.x,-dn.x,dn.y);vec2 hh=hash2(ivec2(int(mod(k0+float(i&1),12.))*7+3,i&2));float z=(i&2)==0?1.:1.27;vec2 uv=(Rm*p)/(24.576*z)+hh;vec4 t=textureGrad(tN,uv,Rm*dFdx(p)/(24.576*z),Rm*dFdy(p)/(24.576*z));gs+=(t.xy*Rm)*w;hs+=t.z*w;if(w>wb_){wb_=w;Rb=Rm;ub=uv;sc=24.576*z;}}
      {vec2 dn=normalize(lg+1e-5);vec2 q=vec2(dot(p,vec2(-dn.y,dn.x)),dot(p,dn));float st=vnoise(q*vec2(1.9,.10)+vnoise(p*.11)*3.)*.6+vnoise(q*vec2(5.,.22)+7.)*.4;churn-=wear*(st-.5)*3.2*smoothstep(3.,14.,d);}
      g+=gs*amt;hs*=amt;ao*=clamp(1.+hs*9.,.55,1.12);
      // crumbs and ridges throw small shadows when the sun is low
      float sf=(1.-smoothstep(14.,30.,d))*amt;if(sf>.02){vec3 N0=normalize(vec3(-g.x+gs.x*amt,1.,-g.y+gs.y*amt));float te=max(dot(sunDir,N0),.02);vec3 tl=sunDir-N0*te;te/=length(tl);vec2 sd=Rb*normalize(tl.xz)/sc;float h0=textureLod(tN,ub,0.).z,m=0.;for(int i=1;i<=9;i++){float t=.011*float(i)*(1.+float(i)*.22);m=max(m,textureLod(tN,ub+sd*t,0.).z-h0-t*te/amt);}selfs=1.-clamp(m*95.,0.,1.)*min(1.,sf*1.3);}}
    if(in_>.5&&d<60.){float f=1.-smoothstep(4.,60.,d),off=1.-packed;g+=(vec2(vnoise(p*vec2(5.,1.7)),vnoise(p*vec2(5.,1.7)+31.))-.5)*.14*off*f;}
    if(d<11.){float f=1.-smoothstep(3.,11.,d);g+=(vec2(vnoise(p*83.),vnoise(p*83.+77.))-.5)*.20*f+(vec2(hash1(ivec2(floor(p*230.))),hash1(ivec2(floor(p*230.))+77))-.5)*.10*(1.-smoothstep(1.5,5.,d));}
    float w0;vec2 tk=in_>.99?trk(p,w0):vec2(0.);if(in_>.99&&d<150.){float e=mix(.125,.032,w0),w;vec2 a=trk(p+vec2(e,0.),w),b=trk(p+vec2(0.,e),w);float rag=.35+.6*vnoise(p*9.)+.5*vnoise(p*2.6);float dep=mix(.085,.030,packed)*rag;vec2 tg=-vec2(a.r-tk.r,b.r-tk.r)/e*dep;g+=tg/(1.+length(tg)*.85);float cn=tk.g*.8+tk.r*.25;g+=(vec2(vnoise(p*21.),vnoise(p*21.+9.))-.5)*1.1*cn*(1.-smoothstep(10.,45.,d));ao*=1.-tk.r*.16;}
    n=normalize(vec3(-g.x,1.,-g.y));
    float sha=shadow(wp,n,gy)*selfs;
    float can=S.z,far=smoothstep(treeFar*.62,treeFar,d);ao*=1.-.42*can*(1.-far*.5);
    // where it is too steep for snow the granite shows
    float sl=ng.y+(fbm3(p*.12)-.5)*.16+(vnoise(p*.9)-.5)*.05;float rock=smoothstep(.755,.70,sl)*step(gy,9999.);
    float snowy=1.;vec3 bare=vec3(.2);vec3 pic=pow(texture(tPic,q).rgb,vec3(2.2));float lum=dot(pic,vec3(.3,.55,.15)),fo=smoothstep(.105,.050,lum+(vnoise(p*.021)*.5+vnoise(p*.067)*.5-.5)*.075)*smoothstep(3050.,2850.,gy);float forest=max(fo*.80*(1.-smoothstep(.1,.5,max(S.x,S.y))),min(can*1.6,1.))*smoothstep(treeFar*.35,treeFar*1.1,d);
    if(in_<1.){float hn=fbm3(p*.0012);snowy=smoothstep(1480.,2020.,gy+hn*380.-190.);forest=mix(fo*.86,forest,in_);bare=pic*1.5;rock=mix(smoothstep(.80,.66,ng.y+(fbm3(p*.004)-.5)*.25),rock,in_);}
    col=snowLit(wp,n,ng,v,sha,ao,d,packed,churn);
    if(rock>.003){float r1=fbm3(p*1.3+wp.y*.7),r2=fbm(vec2(p.x+p.y,wp.y*1.4)*.55);vec3 al=mix(vec3(.30,.285,.27),vec3(.13,.125,.12),r2)*(.65+.7*r1);vec3 rn=normalize(ng+(vec3(vnoise(p*1.9+wp.y),.5,vnoise(p*1.9+wp.y+9.))-.5)*1.1);float ledge=smoothstep(.62,.8,rn.y+r1*.25-.1);vec3 rc=lit(al,rn,v,.85,.04,sha,.75,0.);col=mix(col,rc,rock*(1.-ledge*.8));}
    if(snowy<1.)col=mix(lit(bare,ng,v,.95,.03,sha,1.,0.)+col*.0,col,snowy);
    if(forest>.003){float t=mix(vnoise(p*.19)*.45+vnoise(p*.052)*.55,vnoise(p*.031)*.5+vnoise(p*.085)*.5,smoothstep(3500.,8000.,d));vec3 fn=normalize(vec3(ng.x+(t-.5)*1.,ng.y*.9,ng.z+(vnoise(p*.31+3.)-.5)*1.));vec3 fa=mix(vec3(.010,.019,.013),vec3(.030,.044,.028),t);vec3 fc=fa/PI*sunCol*sha*clamp(dot(fn,sunDir)*.7+.3,0.,1.)*1.2+fa*amb(vec3(0,1,0));fc=mix(fc,col,.04+.10*t);col=mix(col,fc,clamp(forest*1.15,0.,.95)*smoothstep(.28,.78,forest+(t-.3)*.75));}
  }
  ${dye}
  o=vec4(air(col,wp),1.);}`;
let mesh,inst,buf,uK={value:Q.K},uF={value:Q.treeFar},rtSun,mSun,uSun;
// The first overview can draw with a flat detail map while the fine
// ridges arrive. Swap it once without rebuilding the rest of the terrain.
export function finishSnow(detail) {
  const n = 2048;
  const size = small ? n / 2 : n;
  const r = target(size, size, {
    type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter,
    wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping,
  });
  r.texture.anisotropy = 16;
  const t = tex(detail, n, n, T.RedFormat, T.FloatType);
  const m = pass(`uniform sampler2D t;in vec2 uv;out vec4 o;float a(ivec2 p){return texelFetch(t,p&2047,0).r*.01;}void main(){ivec2 p=ivec2(gl_FragCoord.xy)*${small?2:1};o=vec4((a(p+ivec2(1,0))-a(p-ivec2(1,0)))/.024,(a(p+ivec2(0,1))-a(p-ivec2(0,1)))/.024,a(p),1.);}`, {t: {value: t}});
  const previous = R.getRenderTarget();
  try {
    blit(m, r);
    U.tN.value.dispose();
    U.tN.value = r.texture;
  } finally {
    R.setRenderTarget(previous);
    m.dispose();
    t.dispose();
  }
}

export function build(){
  const two=(a,n)=>small?tex(new Uint8Array(a.buffer),n,n,T.RGFormat,T.UnsignedByteType):tex(a,n,n,T.RedFormat,T.FloatType);U.tH.value=two(M.H,HN);U.tO.value=two(M.O,ON);if(M.D)U.tD.value=tex(M.D,SN,SN,T.RedFormat,T.FloatType);
  U.tS.value=tex(M.S,SN,SN,T.RGBAFormat,T.UnsignedByteType,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,anisotropy:8});
  const pic=new T.Texture(M.outerImg);pic.colorSpace=T.NoColorSpace;pic.flipY=false;pic.generateMipmaps=true;pic.minFilter=T.LinearMipmapLinearFilter;pic.anisotropy=8;pic.needsUpdate=true;U.tPic.value=pic;
  // the graphics card has its own copy from here on
  if(small){const im=M.outerImg;pic.onUpdate=()=>{pic.onUpdate=null;im.close()};M.outerImg=null}
  U.outerAt.value.set(M.ox,M.oz);
  // slopes with mip levels, so that far hills keep their mean tilt
  const G=n=>{const r=target(n,n,{format:T.RGFormat,type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.ClampToEdgeWrapping,wrapT:T.ClampToEdgeWrapping});r.texture.anisotropy=8;return r};
  const mk=(n,c,t,q,of)=>{const r=G(n/q),m=pass(`uniform sampler2D t;in vec2 uv;out vec4 o;float a(ivec2 p){return ${of(`texelFetch(t,clamp(p,ivec2(0),ivec2(${n-1})),0)`)};}void main(){${q>1?`ivec2 p=ivec2(gl_FragCoord.xy)*2;vec2 s=vec2(0.);for(int i=0;i<4;i++){ivec2 e=p+ivec2(i&1,i>>1);s+=vec2(a(e+ivec2(1,0))-a(e-ivec2(1,0)),a(e+ivec2(0,1))-a(e-ivec2(0,1)));}o=vec4(s/${(8*c).toFixed(1)},0.,1.);`:`ivec2 p=ivec2(gl_FragCoord.xy);o=vec4((a(p+ivec2(1,0))-a(p-ivec2(1,0)))/${(2*c).toFixed(1)},(a(p+ivec2(0,1))-a(p-ivec2(0,1)))/${(2*c).toFixed(1)},0.,1.);`}}`,{t:{value:t}});blit(m,r);m.dispose();return r.texture};
  U.tN.value = tex(new Float32Array(1), 1, 1, T.RedFormat, T.FloatType);
  U.tG.value=mk(HN,2,U.tH.value,small?2:1,hOf);U.tOG.value=mk(ON,32,U.tO.value,small?2:1,oOf);
  const g=new T.InstancedBufferGeometry(),N=CELLS+1,P=new Float32Array(N*N*2),I=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){P[(j*N+i)*2]=i/CELLS;P[(j*N+i)*2+1]=j/CELLS}
  for(let j=0;j<CELLS;j++)for(let i=0;i<CELLS;i++){const a=j*N+i;(i+j)&1?I.push(a,a+N,a+1,a+1,a+N,a+N+1):I.push(a,a+N,a+N+1,a,a+N+1,a+1)}
  g.setAttribute('position',new T.BufferAttribute(P,2));g.setIndex(I);buf=new Float32Array(MAX*4);inst=new T.InstancedBufferAttribute(buf,4);inst.setUsage(T.DynamicDrawUsage);g.setAttribute('inst',inst);g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);
  mesh=new T.Mesh(g,mat(VS,FS,{lodK:uK,treeFar:uF}));mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh);
  // least and greatest height of every square, for the choice and the culling
  const L=[];let n=2048,a=M.O,b=M.O,K=OK,B=OB;L.push([n,a,b]);
  while(n>1){const m=n>>1,c=new Float32Array(m*m),d=new Float32Array(m*m);for(let j=0;j<m;j++)for(let i=0;i<m;i++){const k=j*2*n+i*2;c[j*m+i]=Math.min(a[k],a[k+1],a[k+n],a[k+n+1])*K+B;d[j*m+i]=Math.max(b[k],b[k+1],b[k+n],b[k+n+1])*K+B}n=m;a=c;b=d;K=1;B=0;L.push([n,a,b])}
  mm=L;
  // sun over the ridges
  rtSun=target(small?SN/2:SN,small?SN/2:SN,{format:T.RGFormat,type:T.HalfFloatType});U.tSun.value=rtSun.texture;
  mSun=pass(NOISE+GROUND+`uniform vec3 sunDir;in vec2 uv;out vec4 o;void main(){vec2 p=uv*SIZE;float h=groundLin(p),e=sunDir.y/length(sunDir.xz);vec2 d=normalize(sunDir.xz);float a=-60.,b=-60.,t=5.;for(int i=0;i<104;i++){vec2 q=p+d*t;float i_=inside(q),y=i_>.5?groundLin(q):outer(q);a=max(a,y-t*e-h);if(i_>.5&&t<900.){vec4 s=textureLod(tS,q/SIZE,0.);b=max(b,y+s.w*32.*smoothstep(.10,.5,s.z)*.8-t*e-h);}t*=1.074;}b=max(a,b);o=vec4(a,b,0.,1.);}`,{});
}
export const sunMap=()=>blit(mSun,rtSun);
let mm;const fr=new T.Frustum(),pm=new T.Matrix4(),box=new T.Box3();export const stat={n:0};
export function update(){
  const c=cam.position,hg=c.y-(c.x>0&&c.z>0&&c.x<SIZE&&c.z<SIZE?snow(c.x,c.z):1900);U.lodCam.value.set(c.x,Math.max(0,hg),c.z);uK.value=Q.K;uF.value=Q.treeFar;
  pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm);let n=0;const y=Math.max(0,hg);
  const go=(x,z,s)=>{const dx=Math.max(x-c.x,0,c.x-x-s),dz=Math.max(z-c.z,0,c.z-z-s),d=Math.hypot(dx,y,dz);
    const l=Math.min(11,Math.max(0,Math.round(Math.log2(s/32)))),l_=l,[w,lo,hi]=mm[l],cs=65536/w,i=Math.min(w-1,Math.max(0,Math.floor((x-M.ox+.01)/cs))),j=Math.min(w-1,Math.max(0,Math.floor((z-M.oz+.01)/cs)));
    let a=lo[j*w+i],b=hi[j*w+i];if(!l_){a=a*OK+OB;b=b*OK+OB}if(s<=256){const m=ground2(x+s/2,z+s/2),r=Math.max(s*.9,3);a=Math.min(m-r,a);b=Math.max(m+r,b);if(s<=64){a=m-r;b=m+r}}
    const D=d*d*6.8e-8;box.min.set(x,a-45-D-s*.02,z);box.max.set(x+s,b+45,z+s);if(s<=64){box.min.y=a-3;box.max.y=b+3}
    if(!fr.intersectsBox(box))return;
    if(s>6.1&&d<s*Q.K){const h=s/2;go(x,z,h);go(x+h,z,h);go(x,z+h,h);go(x+h,z+h,h);return}
    if(n<MAX){buf[n*4]=x;buf[n*4+1]=z;buf[n*4+2]=s;n++}};
  const ground2=(x,z)=>x>8&&z>8&&x<SIZE-8&&z<SIZE-8?ground(x,z):M.O[Math.min(2047,Math.max(0,(z-M.oz)/32|0))*2048+Math.min(2047,Math.max(0,(x-M.ox)/32|0))]*OK+OB;
  go(M.ox,M.oz,ROOT);inst.needsUpdate=true;inst.clearUpdateRanges();inst.addUpdateRange(0,n*4);mesh.geometry.instanceCount=n;stat.n=n}
