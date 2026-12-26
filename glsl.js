// What every shader shares: noise that equals the one in data.js, the snow surface, sun, shadows and air.
import {small,HK,HB,OK,OB} from './data.js';
const two=(t,k,b)=>small?`dot(${t}.rg,vec2(255.,65280.))*${k.toFixed(3)}+${b.toFixed(1)}`:`${t}.r`;
export const hOf=t=>two(t,HK,HB),oOf=t=>two(t,OK,OB);
export const NOISE=`
uint hu(ivec2 p){uint x=uint(p.x)*1597334677u^uint(p.y)*3812015801u;x=(x^(x>>16u))*0x45d9f3bu;return x^(x>>16u);}
vec2 hash2(ivec2 p){uint x=hu(p);return vec2(float(x&0xffffu),float(x>>16u))/65536.;}
float hash1(ivec2 p){return float(hu(p)&0xffffu)/65536.;}
float vnoise(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i);f=f*f*(3.-2.*f);return mix(mix(hash1(i),hash1(i+ivec2(1,0)),f.x),mix(hash1(i+ivec2(0,1)),hash1(i+ivec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float fbm3(vec2 p){float s=0.,a=.55;for(int i=0;i<3;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.45;}return s;}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
export const GROUND=`
uniform highp sampler2D tH,tO,tD;uniform sampler2D tS;uniform vec2 outerAt;
const float SIZE=7168.;
float hAt(ivec2 p){return ${hOf('texelFetch(tH,clamp(p,ivec2(0),ivec2(3583)),0)')};}
vec4 w4(float t){float s=1.-t;return vec4(s*s*s,3.*t*t*t-6.*t*t+4.,3.*s*s*s-6.*s*s+4.,t*t*t)/6.;}
float ground(vec2 p){vec2 u=clamp(p*.5-.5,1.,3580.99);ivec2 i=ivec2(floor(u));vec2 f=u-vec2(i);vec4 x=w4(f.x),y=w4(f.y);float s=0.;for(int b=0;b<4;b++){int j=i.y+b-1;s+=y[b]*dot(x,vec4(hAt(ivec2(i.x-1,j)),hAt(ivec2(i.x,j)),hAt(ivec2(i.x+1,j)),hAt(ivec2(i.x+2,j))));}return s;}
float groundLin(vec2 p){vec2 u=clamp(p*.5-.5,0.,3582.99);ivec2 i=ivec2(u);vec2 f=u-vec2(i);return mix(mix(hAt(i),hAt(i+ivec2(1,0)),f.x),mix(hAt(i+ivec2(0,1)),hAt(i+1),f.x),f.y);}
float oAt(ivec2 p){return ${oOf('texelFetch(tO,clamp(p,ivec2(0),ivec2(2047)),0)')};}
float outer(vec2 p){vec2 u=clamp((p-outerAt)/32.-.5,1.,2044.99);ivec2 i=ivec2(floor(u));vec2 f=u-vec2(i);vec4 x=w4(f.x),y=w4(f.y);float s=0.;for(int b=0;b<4;b++){int j=i.y+b-1;s+=y[b]*dot(x,vec4(oAt(ivec2(i.x-1,j)),oAt(ivec2(i.x,j)),oAt(ivec2(i.x+1,j)),oAt(ivec2(i.x+2,j))));}return s;}
float inside(vec2 p){vec2 d=min(p,SIZE-p);return smoothstep(10.,130.,min(d.x,d.y));}
float side(vec2 p){vec2 u=clamp(p*.25-.5,0.,1790.99);ivec2 i=ivec2(u);vec2 f=u-vec2(i);return mix(mix(texelFetch(tD,i,0).r,texelFetch(tD,i+ivec2(1,0),0).r,f.x),mix(texelFetch(tD,i+ivec2(0,1),0).r,texelFetch(tD,i+1,0).r,f.x),f.y);}
float moguls(vec2 q){vec2 X=q/vec2(4.1);ivec2 i=ivec2(floor(X));float s=0.;for(int k=0;k<9;k++){ivec2 c=i+ivec2(k%3-1,k/3-1);vec2 h=hash2(c),d=vec2(c)+.5+(h-.5)*.7-X;s+=exp(-9.*dot(d,d));}return (1.+log(s+1e-5)/9.*1.45-.38)/.66;}
float micro(vec2 p,vec4 S){float g=S.x,m=S.y,off=1.-smoothstep(.25,.6,max(g,m)),y=0.;if(m>.02)y+=smoothstep(.05,.7,m)*(moguls(p)*.62-.3);if(off>.01)y+=off*((vnoise(p/7.)-.5)*.42+(vnoise(p/2.3+vec2(31.,0.))-.5)*.13);y+=(1.-off)*(vnoise(p/11.)-.5)*.16;return y;}
vec4 surfAt(vec2 p){return textureLod(tS,p/SIZE,0.);}
`;
export const LIGHT=`
uniform vec3 sunDir,sunCol,camPos,camFwd;uniform vec3 sh[9];uniform sampler2D tSky,tAir;uniform sampler2D tSun;
uniform highp sampler2DShadow sh0,sh1,sh2;uniform mat4 shM[3];uniform float shR[3];uniform float haze;
const float PI=3.14159265;
vec2 sphUV(vec3 d){return vec2(atan(d.z,d.x)/6.2831853+.5,acos(clamp(d.y,-1.,1.))/PI);}
vec3 skyAt(vec3 d,float l){return textureLod(tSky,sphUV(d),l).rgb;}
vec3 amb(vec3 n){return max(vec3(0.),sh[0]+sh[1]*n.y+sh[2]*n.z+sh[3]*n.x+sh[4]*(n.x*n.y)+sh[5]*(n.y*n.z)+sh[6]*(3.*n.z*n.z-1.)+sh[7]*(n.x*n.z)+sh[8]*(n.x*n.x-n.y*n.y));}
const vec2 PD[8]=vec2[8](vec2(-.33,-.4),vec2(.42,-.24),vec2(-.1,.52),vec2(.73,.36),vec2(-.78,.12),vec2(.1,-.86),vec2(-.52,.76),vec2(.28,.12));
float pcf(highp sampler2DShadow t,vec3 p,float r,mat2 R){float s=0.;for(int i=0;i<8;i++)s+=texture(t,vec3(p.xy+R*PD[i]*r,p.z));return s*.125;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// the shadow the ridges (r) and the forest (g) throw over the whole mountain, kept as how high above the ground one stands in the light
float farShadow(vec3 p,float gy,float forest){if(any(lessThan(p.xz,vec2(8.)))||any(greaterThan(p.xz,vec2(7160.))))return 1.;vec2 t=texture(tSun,p.xz/7168.).rg;float h=mix(t.r,t.g,forest);vec2 e=min(p.xz,7168.-p.xz);return mix(1.,smoothstep(-1.5,1.5,p.y-gy-h),smoothstep(20.,700.,min(e.x,e.y)));}
float shadow(vec3 p,vec3 n,float gy){
  vec3 q=p+n*.03;float d=distance(p,camPos);mat2 R;{float a=ign(gl_FragCoord.xy)*6.2831;R=mat2(cos(a),sin(a),-sin(a),cos(a));}
  vec3 c0=(shM[0]*vec4(q,1.)).xyz,c1=(shM[1]*vec4(p+n*.09,1.)).xyz,c2=(shM[2]*vec4(p+n*.4,1.)).xyz;float s=1.;
  float e0=max(abs(c0.x-.5),abs(c0.y-.5)),e1=max(abs(c1.x-.5),abs(c1.y-.5)),e2=max(abs(c2.x-.5),abs(c2.y-.5));
  float w2=1.-smoothstep(.4,.49,e2),w1=1.-smoothstep(.42,.49,e1),w0=1.-smoothstep(.42,.49,e0);
  s=farShadow(p,gy,1.-w2);
  if(s>.001){float k=1.;if(w2>0.&&w1<1.)k=mix(k,pcf(sh2,c2-vec3(0,0,.0009),.0019,R),w2);if(w1>0.&&w0<1.)k=mix(k,pcf(sh1,c1-vec3(0,0,.0004),.0012,R),w1);if(w0>0.)k=mix(k,pcf(sh0,c0-vec3(0,0,.0005),.0011,R),w0);s*=k;}
  return s;}
const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);
vec3 air(vec3 c,vec3 p){vec3 v=p-camPos;float d=length(v);v/=d;float h0=camPos.y,k=v.y*d,H=8000.,Hm=1300.;
  float fr=exp(-h0/H)*(abs(k)>1.?(1.-exp(-k/H))*H/k:1.)*d,fm=exp(-(h0-1500.)/Hm)*(abs(k)>1.?(1.-exp(-k/Hm))*Hm/k:1.)*d;
  vec3 od=BR*fr+vec3(haze)*fm;vec3 T=exp(-od);vec3 a=v;a.y=max(a.y,0.)*.6+.03;return c*T+textureLod(tAir,sphUV(normalize(a)),0.).rgb*(1.-T);}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
vec3 hemi(vec3 n,float ao){return amb(n)*ao;}
// anything that isn't snow: cloth, wood, metal. rough 0..1
vec3 lit(vec3 alb,vec3 n,vec3 v,float rough,float f0,float sha,float ao,float wrap){float nl=dot(n,sunDir),l=clamp((nl+wrap)/(1.+wrap),0.,1.);vec3 h=normalize(sunDir+v);float nh=max(dot(n,h),0.),nv=max(dot(n,v),.02),a=max(rough*rough,.03),F=f0+(1.-f0)*pow(1.-max(dot(h,v),0.),5.);
  float vis=.25/mix(max(nl,.0)*nv+.02,1.,a);vec3 sp=vec3(F*ggx(nh,a)*vis*max(nl,0.));vec3 r=reflect(-v,n);float Fa=f0+(max(1.-rough,f0)-f0)*pow(1.-nv,5.);
  vec3 env=skyAt(r,rough*6.);env=mix(env,amb(vec3(0,-1,0)),smoothstep(.12,-.2,r.y));
  return sunCol*sha*(alb/PI*l+min(sp,vec3(30.)))+(alb*amb(n)+env*Fa*mix(ao,1.,.3))*ao;}
`;
export const SNOW=`
vec3 snowLit(vec3 p,vec3 n,vec3 ng,vec3 v,float sha,float ao,float d,float packed,float churn){
  float nl=max(dot(n,sunDir),0.);vec3 alb=mix(vec3(.90,.91,.925),vec3(.84,.85,.865),packed)*(1.-churn*.07);
  float soft=max(dot(normalize(n+ng*1.4),sunDir),0.);float dif=mix(nl,soft,.16);                 // a little of the light wanders on inside the snow
  float back=pow(clamp(dot(-v,normalize(sunDir*vec3(1.,.35,1.))),0.,1.),4.);
  vec3 h=normalize(sunDir+v);float nh=max(dot(n,h),0.),nv=max(dot(n,v),.05),F=.02+.98*pow(1.-max(dot(h,v),0.),5.),a=.30,sp=F*ggx(nh,a)*.25/max(.4*(nv+nl),.15)*nl;
  vec3 c=sunCol*sha*(alb/PI*dif*(1.+back*.28)+min(sp,1.2)*.35);
  vec3 sky=amb(n);sky=mix(sky,vec3(dot(sky,vec3(.3,.59,.11))),.45*sha);vec3 bounce=(sunCol*max(sunDir.y,0.)*.26+amb(vec3(0,1,0)))*alb*.9;                    // hollows see less sky and more lit snow
  c+=alb*mix(bounce*.55,sky,ao)*mix(.62,1.,ao);return c;}
`;
export const FULL=`in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
export const HEAD='precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n';
