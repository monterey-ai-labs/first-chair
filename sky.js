// The air over the Sierra: scattered sunlight, high clouds, and from both the light that falls into the shade.
import {small} from './data.js';import {T,U,R,pass,blit,target} from './core.js';
import {NOISE} from './glsl.js';
const ATM=NOISE+`uniform vec3 sd;uniform float cloud,haz;uniform vec2 seed;in vec2 uv;out vec4 o;const float PI=3.14159265;
const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6),OZ=vec3(.65e-6,1.88e-6,.085e-6);const float RE=6371000.,RA=6451000.;
vec2 hit(vec3 p,vec3 d,float r){float b=dot(p,d),c=dot(p,p)-r*r,q=b*b-c;if(q<0.)return vec2(-1.);q=sqrt(q);return vec2(-b-q,-b+q);}
vec3 dens(float h){return vec3(exp(-h/8000.),exp(-h/1250.),max(0.,1.-abs(h-25000.)/15000.));}
vec3 ext(vec3 d){return BR*d.x+vec3(haz*1.11)*d.y+OZ*d.z;}
vec3 sunT(vec3 p){float t=hit(p,sd,RA).y,s=t/8.;vec3 a=vec3(0.);for(int i=0;i<8;i++)a+=dens(length(p+sd*s*(float(i)+.5))-RE);vec3 q=p+sd*max(0.,-dot(p,sd));float h=length(q)-RE;return exp(-ext(a*s))*(dot(p,sd)<0.?smoothstep(-2000.,2000.,h):1.);}
vec3 scatter(vec3 d,float alt){vec3 p=vec3(0.,RE+alt,0.);float t=hit(p,d,RA).y;vec2 g=hit(p,d,RE);if(g.x>0.)t=g.x;vec3 L=vec3(0.),a=vec3(0.);float mu=dot(d,sd),pr=.0597*(1.+mu*mu),k=.78,pm=.1194*(1.-k*k)*(1.+mu*mu)/((2.+k*k)*pow(1.+k*k-2.*k*mu,1.5));float x0=0.;
  for(int i=0;i<28;i++){float x1=t*pow(float(i+1)/28.,2.2),s=x1-x0;vec3 q=p+d*(x0+s*.5);x0=x1;vec3 e=dens(length(q)-RE);a+=e*s*.5;vec3 T=exp(-ext(a));a+=e*s*.5;vec3 S=sunT(q);L+=T*s*(S*(BR*e.x*pr+vec3(haz)*e.y*pm)+S*(BR*e.x+vec3(haz)*e.y)*.045+vec3(.0025,.004,.0065)*BR*e.x*8.);}return L*22.;}
`;
const SKY=ATM+`
vec4 clouds(vec3 d,vec3 L){if(d.y<.015||cloud<=0.)return vec4(0.);float k=1./(d.y+.055);vec2 p=d.xz*k;
  float ci=fbm(p*vec2(.55,1.9)+seed+fbm(p*.9)*1.1),c=smoothstep(.56,.95,ci+.12*fbm(p*7.))*.5*cloud;
  vec2 q=p*1.15+seed.yx;float cu=fbm(q)+.28*fbm(q*4.2)-.14,cv=smoothstep(.72-.16*cloud,.98-.1*cloud,cu);float cu2=fbm(q+sd.xz*.16)+.28*fbm((q+sd.xz*.16)*4.2)-.14;float sh=exp(-max(0.,cu2-.52)*4.);
  float mu=max(dot(d,sd),0.);vec3 S=sunT(vec3(0.,RE+7000.,0.))*22.;vec3 cc=S*(.052+.16*pow(mu,14.)+.05*pow(mu,3.))+L*.55;vec3 kc=S*(.020+.075*sh+.22*sh*pow(mu,10.)*(1.-cv*.7))+L*.6;
  float far=smoothstep(.015,.13,d.y);float A=1.-(1.-c)*(1.-cv*.9);vec3 C=(cc*c*(1.-cv*.9)+kc*cv*.9)/max(A,1e-4);return vec4(C,A*far);}
void main(){float th=uv.y*PI,ph=(uv.x-.5)*2.*PI;vec3 d=vec3(cos(ph)*sin(th),cos(th),sin(ph)*sin(th));vec3 e=d;e.y=max(e.y,.004);vec3 L=scatter(normalize(e),2600.);vec4 c=clouds(d,L);L=mix(L,c.rgb,c.a);
  float m=dot(d,sd);L+=sunT(vec3(0.,RE+2600.,0.))*22.*(pow(max(m,0.),1800.)*.9+pow(max(m,0.),160.)*.05)*(1.-c.a*.8);o=vec4(min(L,vec3(300.)),1.);}`;
const AIR=ATM+`void main(){float th=uv.y*PI,ph=(uv.x-.5)*2.*PI;vec3 d=vec3(cos(ph)*sin(th),max(cos(th),.012),sin(ph)*sin(th));o=vec4(scatter(normalize(d),2300.),1.);}`;
const u={sd:{value:new T.Vector3()},cloud:{value:.6},haz:{value:4e-6},seed:{value:new T.Vector2(3,8)}};let mS,mA,rtS,rtA,rtP;
export const TIMES={morning:{az:148,el:27,cloud:.62,haze:2.2e-6},noon:{az:186,el:30,cloud:.55,haze:2.2e-6},golden:{az:216,el:26,cloud:.7,haze:2.4e-6},sunset:{az:240,el:7,cloud:.8,haze:4e-6}};
export const sky={exposure:1,now:'golden',bad:false};let seen=null;
export function setSky(name){const t=TIMES[name];sky.now=name;const a=t.az*Math.PI/180,e=t.el*Math.PI/180;
  if(!mS){mS=pass(SKY,u);mA=pass(AIR,u);rtS=target(small?1024:2048,small?512:1024,{wrapS:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});rtA=target(256,128,{wrapS:T.RepeatWrapping});rtP=target(32,16,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})}
  U.sunDir.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));u.sd.value.copy(U.sunDir.value);u.cloud.value=t.cloud;u.haz.value=U.haze.value=t.haze;
  blit(mS,rtS);blit(mA,rtA);blit(mA,rtP);U.tSky.value=rtS.texture;U.tAir.value=rtA.texture;
  // sunlight that is left after the way through the air
  const RE=6371e3,RA=6451e3,p=[0,RE+2600],B=[5.8e-6,13.5e-6,33.1e-6],O=[.65e-6,1.88e-6,.085e-6],s=Math.sin(e),b=p[1]*s,L=(-b+Math.sqrt(b*b-p[1]*p[1]+RA*RA))/60;let r=0,m=0,o=0;for(let i=0;i<60;i++){const q=(i+.5)*L,h=Math.hypot(q*Math.cos(e),p[1]+q*s)-RE;r+=Math.exp(-h/8000)*L;m+=Math.exp(-h/1250)*L;o+=Math.max(0,1-Math.abs(h-25000)/15000)*L}
  const S=[0,1,2].map(i=>20*Math.exp(-(B[i]*r+t.haze*1.11*m+O[i]*o)));U.sunCol.value.set(...S);
  // what the sky and the lit snow give to every direction, as nine numbers a colour
  let px=new Float32Array(32*16*4);const read=()=>{R.readRenderTargetPixels(rtP,0,0,32,16,px);let q=0;for(let i=0;i<1024;i++)q+=px[i];return q>1e-3};
  // now and then the graphics card hands back nothing, and every shadow would be black: ask again, else keep the last good sky
  let ok=read();for(let k=0;k<3&&!ok;k++){blit(mA,rtP);ok=read()}if(ok)seen=px;else if(seen)px=seen;sky.bad=!ok;const c=Array.from({length:9},()=>[0,0,0]);const snow=S.map((v,i)=>.88*v*Math.max(.12,s)*.72/Math.PI);let up=[0,0,0];
  for(let j=0;j<8;j++)for(let i=0;i<32;i++){const th=(j+.5)/16*Math.PI,w=Math.sin(th)*Math.cos(th)*(Math.PI/16)*(Math.PI/16);for(let k=0;k<3;k++)up[k]+=px[(j*32+i)*4+k]*w}
  for(let j=0;j<16;j++)for(let i=0;i<32;i++){const th=(j+.5)/16*Math.PI,ph=((i+.5)/32-.5)*2*Math.PI,w=Math.sin(th)*(Math.PI/16)*(Math.PI/16),x=Math.cos(ph)*Math.sin(th),y=Math.cos(th),z=Math.sin(ph)*Math.sin(th);
    const bs=[.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];
    for(let k=0;k<3;k++){const v=(y>0?px[(j*32+i)*4+k]*[.50,.455,.42][k]+t.cloud*S[k]*.0012:snow[k]*.27+up[k]*.4/Math.PI)*w;for(let q=0;q<9;q++)c[q][k]+=v*bs[q]}}
  const A=[Math.PI,2*Math.PI/3,Math.PI/4],K=[.282095*A[0],.488603*A[1],.488603*A[1],.488603*A[1],1.092548*A[2],1.092548*A[2],.315392*A[2],1.092548*A[2],.546274*A[2]];
  for(let q=0;q<9;q++)U.sh.value[q].set(...c[q].map(v=>v*K[q]/Math.PI));const v=U.sh.value,up_=v[0].clone().add(v[1]).sub(v[6]).sub(v[8]),flat=[0,1,2].map(k=>.88*(S[k]*Math.max(.2,s)*.92/Math.PI+up_.getComponent(k))),l=.3*flat[0]+.59*flat[1]+.11*flat[2],W=name==='sunset'?.62:1;U.wb.value.set(...flat.map(f=>.60/(l*Math.pow(f/l,W))));sky.exposure=1}
