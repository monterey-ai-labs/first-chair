// From light to picture: shade in the corners, blur of speed, glow, shafts of sun, film.
import {small,lite} from './data.js';import {T,U,R,pass,blit,target,cam} from './core.js';
import {NOISE} from './glsl.js';
import {sky} from './sky.js';
let W=0,H=0,rt,half,ao,ao2,bl=[],ray,ray2,mb;export const Q={samples:lite?0:small?2:4,ao:!lite,blur:1,fast:1};
const D=`uniform highp sampler2D tDepth;uniform mat4 invP,invV;uniform vec3 camPos;vec3 vpos(vec2 u){float z=texture(tDepth,u).r;vec4 p=invP*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}`;
const u={tDepth:{value:null},invP:{value:new T.Matrix4()},invV:{value:new T.Matrix4()},P:{value:new T.Matrix4()},prev:{value:new T.Matrix4()},t:{value:null},tB:{value:null},tA:{value:null},tR:{value:null},px:{value:new T.Vector2()},dir:{value:new T.Vector2()},sunUV:{value:new T.Vector3()},exposure:{value:1},me:{value:new T.Vector3()},amt:{value:1},frame:{value:0},fade:{value:0},dof:{value:0},flash:{value:0},grade:{value:0},wb:U.wb,lens:{value:.10},tM:{value:null}};
export const P=u;
const mAO=pass(D+`uniform mat4 P;uniform float frame;in vec2 uv;out vec4 o;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec3 p=vpos(uv);float z=-p.z;if(z>400.){o=vec4(1.);return;}vec3 n=normalize(cross(dFdx(p),dFdy(p)));float R=mix(.55,2.6,smoothstep(2.,60.,z)),s=0.,a=ign(gl_FragCoord.xy+frame*5.588)*6.2831;
  for(int i=0;i<12;i++){float r=(float(i)+.5)/12.;float b=a+float(i)*2.39996;float rr=sqrt(r)*R;vec2 q=uv+vec2(cos(b)*P[0][0],sin(b)*P[1][1])*rr/z*.5;vec3 w=vpos(q)-p;float l=length(w);s+=max(0.,dot(w,n)/l-.12-z*.0006)*smoothstep(R*1.6,R*.4,l);}o=vec4(clamp(1.-s/12.*2.1,0.,1.),z,0.,1.);}`,u);
const mAB=pass(`uniform sampler2D t;uniform vec2 dir;in vec2 uv;out vec4 o;void main(){vec2 c=texture(t,uv).rg;float s=c.r,w=1.;for(int i=-3;i<=3;i++)if(i!=0){vec2 q=texture(t,uv+dir*float(i)).rg;float k=exp(-abs(q.g-c.g)/(c.g*.03+.05));s+=q.r*k;w+=k;}o=vec4(s/w,c.g,0.,1.);}`,u);
const mMB=pass(D+`uniform sampler2D t,tA;uniform mat4 prev;uniform vec3 me;uniform float amt,frame;in vec2 uv;out vec4 o;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float z=texture(tDepth,uv).r;vec4 a=invP*vec4(vec3(uv,z)*2.-1.,1.);vec3 w=(invV*vec4(a.xyz/a.w,1.)).xyz;vec4 b=prev*vec4(w,1.);vec2 v=(uv-(b.xy/b.w*.5+.5))*amt;vec3 rel=w-me;float self=smoothstep(1.7,1.15,length(rel*vec3(1.,.85,1.)));v*=1.-self;float l=length(v);v*=min(1.,.020/max(l,1e-6));
  vec3 c=texture(t,uv).rgb;float occ=texture(tA,uv).r;if(l>.0008){vec3 s=min(c,vec3(40.));float n=1.,j=ign(gl_FragCoord.xy+frame*7.1)-.5;for(int i=-4;i<=4;i++)if(i!=0){vec2 q=uv+v*(float(i)+j)/9.;vec4 aa=invP*vec4(vec3(q,texture(tDepth,q).r)*2.-1.,1.);vec3 ww=(invV*vec4(aa.xyz/aa.w,1.)).xyz-me;float k=smoothstep(1.15,1.7,length(ww*vec3(1.,.85,1.)));s+=min(texture(t,q).rgb,vec3(40.))*k;n+=k;}c=s/n;}
  o=vec4(c*occ,1.);}`,u);
const mDn=pass(`uniform sampler2D t;uniform vec2 px;uniform float amt;in vec2 uv;out vec4 o;vec3 s(vec2 a){return min(texture(t,uv+a*px).rgb,vec3(60.));}void main(){vec3 c=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625+s(vec2(0))*.25;o=vec4(c,1.);}`,u);
const mUp=pass(`uniform sampler2D t,tB;uniform vec2 px;in vec2 uv;out vec4 o;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(t,uv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(mix(texture(tB,uv).rgb,c/16.,.62),1.);}`,u);
const mR0=pass(D+`uniform sampler2D t;uniform vec3 sunUV;uniform vec2 px;in vec2 uv;out vec4 o;void main(){float z=texture(tDepth,uv).r;vec2 d=(uv-sunUV.xy)*vec2(px.y/px.x,1.);o=vec4(min(texture(t,uv).rgb,vec3(14.))*step(1.,z+1e-7)*exp(-dot(d,d)*7.),1.);}`,u);
const mR1=pass(`uniform sampler2D t;uniform vec3 sunUV;uniform float amt;in vec2 uv;out vec4 o;void main(){vec2 d=(sunUV.xy-uv)*amt/16.;vec3 s=vec3(0.);float w=0.,k=1.;vec2 q=uv;for(int i=0;i<16;i++){s+=texture(t,q).rgb*k;w+=k;k*=.955;q+=d;}o=vec4(s/w,1.);}`,u);
const mOut=pass(NOISE+`uniform sampler2D t,tB,tR;uniform vec2 px;uniform vec3 sunUV;uniform float exposure,frame,fade,flash,grade;in vec2 uv;out vec4 o;
vec3 agx(vec3 c){const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);c=A*c;c=clamp(log2(max(c,1e-10)),-12.47393,4.026069);c=(c+12.47393)/16.5;vec3 x=c*c,y=x*x;return 15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;}
vec3 agxInv(vec3 c){const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return B*c;}
uniform vec3 wb;uniform float lens;uniform sampler2D tM;
void main(){vec2 q=uv-.5;float asp=px.y/px.x,r=dot(q*vec2(asp,1.),q*vec2(asp,1.));vec2 k=.5+q*(1.+lens*(r-.25*(asp*asp+1.)));   // the lens bends straight lines a little
  vec3 c=max(texture(t,k).rgb,0.);vec3 b1=(texture(t,k+vec2(px.x,0.)*1.2).rgb+texture(t,k-vec2(px.x,0.)*1.2).rgb+texture(t,k+vec2(0.,px.y)*1.2).rgb+texture(t,k-vec2(0.,px.y)*1.2).rgb)*.25;
  float l0=dot(c,vec3(.3,.59,.11)),l1=dot(b1,vec3(.3,.59,.11));c*=clamp((l0+(l0-l1)*.55)/max(l0,1e-4),.6,1.5);                 // sharpened in the camera, as they all do
  vec3 glow=texture(tB,k).rgb;c=mix(c,glow,.022);c+=texture(tR,k).rgb*sunUV.z*.45;float me=0.;for(int i=0;i<12;i++){vec3 m=texture(tM,vec2(.14+.24*float(i%4),.12+.23*float(i/4))).rgb*wb;me+=min(dot(m,vec3(.3,.59,.11)),1.6);}me/=12.;float ae=clamp(pow(.50/max(me,.02),.62),.72,1.9);vec3 W=wb*ae;c*=W*exposure*(1.-r*.30);
  float lg=dot(glow*W*exposure,vec3(.3,.59,.11));c*=mix(1.,clamp(pow(.42/max(lg,.02),.16),.9,1.35),.8);                          // and dark parts lifted a little against bright ones
  c=1.-exp(-pow(1.55*c,vec3(1.35)));float L=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(L),c,.98),0.);c=c*.995+.0022;
  c=pow(clamp(c,0.,1.),vec3(1./2.2));float g=vnoise(gl_FragCoord.xy*.8+frame*31.)+hash1(ivec2(gl_FragCoord.xy)+int(frame)*17)-1.;c+=g*.013*(1.-L*.5);
  c=mix(c,vec3(.97,.985,1.),flash);c*=1.-fade;o=vec4(c,1.);}`,u);
export const sunOcc={v:0};
export function size(w,h){if(w===W&&h===H)return;W=w;H=h;[rt,ao,ao2,ray,ray2,mb,...bl].forEach(x=>x&&x.dispose());bl=[];
  const dt=new T.DepthTexture(w,h,T.FloatType);rt=target(w,h,{samples:Q.samples,depthBuffer:true,depthTexture:dt});const a=w>>1,b=h>>1;ao=target(a,b,{format:T.RGFormat});ao2=target(a,b,{format:T.RGFormat});mb=target(w,h);ray=target(w>>2,h>>2);ray2=target(w>>2,h>>2);for(let k=0,x=a,y=b;k<6;k++,x>>=1,y>>=1)bl.push([target(Math.max(2,x),Math.max(2,y)),target(Math.max(2,x),Math.max(2,y))]);bl=bl.flat()}
export const hdr=()=>rt;const vp=new T.Matrix4(),v=new T.Vector3(),f=new T.Vector3();let first=true;
export function finish(dt,out){
  u.tDepth.value=rt.depthTexture;u.invP.value.copy(cam.projectionMatrixInverse);u.invV.value.copy(cam.matrixWorld);u.P.value.copy(cam.projectionMatrix);u.frame.value=(u.frame.value+1)%64;vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);if(first){u.prev.value.copy(vp);first=false}
  const bi=k=>bl[k*2],bj=k=>bl[k*2+1];
  if(Q.ao){blit(mAO,ao);u.t.value=ao.texture;u.dir.value.set(2/W,0);blit(mAB,ao2);u.t.value=ao2.texture;u.dir.value.set(0,2/H);blit(mAB,ao)}else{R.setRenderTarget(ao);R.setClearColor(0xffffff,1);R.clear(true)}
  u.t.value=rt.texture;u.tA.value=ao.texture;u.amt.value=Q.blur*Math.min(1,Q.fast*(1/420)/Math.max(dt,.004));blit(mMB,mb);u.prev.value.copy(vp);
  let s=mb;for(let k=0;k<6;k++){u.t.value=s.texture;u.px.value.set(1/s.width,1/s.height);blit(mDn,bi(k));s=bi(k)}
  let up=bi(5);for(let k=4;k>=0;k--){u.t.value=up.texture;u.tB.value=bi(k).texture;u.px.value.set(1/up.width,1/up.height);blit(mUp,bj(k));up=bj(k)}
  cam.getWorldDirection(f);v.copy(U.sunDir.value).multiplyScalar(5000).add(cam.position).project(cam);const front=f.dot(U.sunDir.value);u.sunUV.value.set(v.x*.5+.5,v.y*.5+.5,front>0?.24*Math.min(1,front*2)*Math.max(0,1-Math.max(0,Math.max(Math.abs(v.x),Math.abs(v.y))-1.0)*1.6):0);
  u.px.value.set(1/W,1/H);if(u.sunUV.value.z>0){u.t.value=rt.texture;blit(mR0,ray);u.t.value=ray.texture;u.amt.value=.9;blit(mR1,ray2);u.t.value=ray2.texture;u.amt.value=.9/16*1.6;blit(mR1,ray)}
  u.t.value=mb.texture;u.tM.value=bi(5).texture;u.tB.value=up.texture;u.tR.value=ray.texture;u.exposure.value=sky.exposure;blit(mOut,out||null)}
