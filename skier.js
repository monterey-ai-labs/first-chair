// The body on the skis. Boots are fixed to skis, skis lie on the snow; hips, knees, back and arms find their places from there.
import {T,U,mat,scene,shade} from './core.js';import {NOISE,LIGHT} from './glsl.js';import {M,snow,clamp,mix,sst,small} from './data.js';import {J,BONES} from './skeleton.js';import * as rocks from './rocks.js';import {Tumble} from './tumble.js';
export const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const turn=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a),d=dot(v,k)*(1-c),x=cross(k,v);return[v[0]*c+x[0]*s+k[0]*d,v[1]*c+x[1]*s+k[1]*d,v[2]*c+x[2]*s+k[2]*d]};
const NB=20;export const B=Object.fromEntries(BONES.map((b,i)=>[b,i]));let geo=[];
// a frame from the way a bone points (y) and which way its front looks (z)
export const frame=(d,s)=>{const y=nrm(d),x=nrm(cross(y,s)),z=cross(x,y);return[x,y,z]};
const ENDS={pelvis:['pelvis','spine',[0,0,1]],spine:['spine','chest',[0,0,1]],chest:['chest','neck',[0,0,1]],head:['neck','top',[0,0,1]]};for(const s of'RL'){Object.assign(ENDS,{['uarm'+s]:['sh'+s,'el'+s,[0,-.25,1]],['farm'+s]:['el'+s,'wr'+s,[0,-.25,1]],['hand'+s]:['wr'+s,'hand'+s,[0,-.25,1]],['thigh'+s]:['hip'+s,'knee'+s,[0,0,1]],['shin'+s]:['knee'+s,'ankle'+s,[0,0,1]],['foot'+s]:['ankle'+s,'toe'+s,[0,1,0]]})}
export const REST={};for(const b in ENDS){const[a,c,s]=ENDS[b];REST[b]={o:J[a],f:frame(sub(J[c],J[a]),s)}}
export function gear(){ // skis and poles, each in its own place: bones 16..19
  const P=[],N=[],C=[],AO=[],BO=[],I=[];const vert=(p,n,m,b,ao=1)=>{P.push(...p);N.push(...n);C.push(m);AO.push(ao);BO.push(b);return P.length/3-1},quad=(a,b,c,d)=>I.push(a,b,c,a,c,d);
  const box=(b,m,x0,x1,y0,y1,z0,z1)=>{const f=(a,c,d,e)=>{const n=nrm(cross(sub(c,a),sub(e,a)));const i=[a,c,d,e].map(p=>vert(p,n,m,b,.9));quad(...i)};f([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);f([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);f([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);f([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);f([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0])};
  const tube=(b,m,a,c,r0,r1,k=10)=>{const f=frame(sub(c,a),[0,0,1]);let q=-1;for(let i=0;i<=k;i++){const t=i/k*6.28318,n=add(mul(f[0],Math.cos(t)),mul(f[2],Math.sin(t)));const e=vert(add(a,n,r0),n,m,b);vert(add(c,n,r1),n,m,b);if(i)quad(q,q+1,e+1,e);q=e}};
  for(const b of[16,17]){const n=44,S=[];for(let i=0;i<=n;i++){const f=i/n,z=mix(-.96,.80,f),t=(z+.02)/.88,w=(z<0?mix(.043,.0635,Math.pow(Math.min(1,-t/.86),2)):mix(.043,.0565,t*t))*Math.sqrt(clamp((z+.968)/.085,0,1))*Math.sqrt(clamp((.808-z)/.04,0,1)),tip=Math.pow(clamp((-z-.70)/.26,0,1),2)*.075+Math.pow(clamp((z-.70)/.1,0,1),2)*.012,th=mix(.006,.017,Math.exp(-Math.pow(z/.42,2)));S.push([z,w,tip,th])}
    let l=null;for(const[z,w,y,h]of S){const e=[vert([-w*.94,y+h,z],[0,1,0],10,b),vert([w*.94,y+h,z],[0,1,0],10,b),vert([w,y,z],[1,.2,0],11,b),vert([w*.94,y+h,z],[1,.2,0],11,b),vert([-w,y,z],[-1,.2,0],11,b),vert([-w*.94,y+h,z],[-1,.2,0],11,b),vert([-w,y,z],[0,-1,0],11,b),vert([w,y,z],[0,-1,0],11,b)];if(l){quad(l[0],l[1],e[1],e[0]);quad(l[2],e[2],e[3],l[3]);quad(e[4],l[4],l[5],e[5]);quad(l[7],l[6],e[6],e[7])}l=e}
    box(b,12,-.036,.036,.015,.052,-.19,-.085);box(b,12,-.030,.030,.05,.080,-.200,-.150);box(b,12,-.036,.036,.015,.052,.075,.205);box(b,12,-.028,.028,.05,.115,.130,.190);box(b,12,-.04,.04,.012,.03,-.21,.22)}
  for(const b of[18,19]){tube(b,14,[0,.055,0],[0,-.075,0],.0165,.0150);tube(b,14,[0,.075,0],[0,.055,0],.010,.0195);tube(b,13,[0,-.07,0],[0,-1.02,0],.0085,.0052,8);tube(b,15,[0,-.955,0],[0,-.965,0],.010,.030,12);tube(b,15,[0,-.965,0],[0,-.972,0],.030,.010,12);tube(b,12,[0,-1.02,0],[0,-1.06,0],.0052,.002,6)}
  return{P,N,C,AO,BO,I}}
// the same body with far fewer triangles, for phones: what lies in one small cube, on one bone, of one stuff and facing one way becomes one point. the gear (from vertex n on) stays as it is
function coarse(A,N,X,BI,W,I,n,nf,cell){const id=new Map(),to=new Uint32Array(A.length/3),c=[];let k=0;for(let i=0;i<to.length;i++){let q=-1;if(i<n){const a=N[i*3],b=N[i*3+1],d=N[i*3+2],e=Math.abs(a)>Math.abs(b)&&Math.abs(a)>Math.abs(d)?(a>0?0:1):Math.abs(b)>Math.abs(d)?(b>0?2:3):d>0?4:5,key=[Math.round(A[i*3]/cell),Math.round(A[i*3+1]/cell),Math.round(A[i*3+2]/cell),X[i*4],BI[i*4],e].join();q=id.get(key)??-1;if(q<0)id.set(key,k)}if(q<0){q=k++;c.push([i,0,0,0,0,0,0,0])}to[i]=q;const o=c[q];for(let j=0;j<3;j++){o[1+j]+=A[i*3+j];o[4+j]+=N[i*3+j]}o[7]++}
  const a=new Float32Array(k*3),m=new Float32Array(k*3),x=new Uint8Array(k*4),bi=new Uint8Array(k*4),w=new Uint8Array(k*4),out=[];c.forEach((o,q)=>{const l=Math.hypot(o[4],o[5],o[6])||1;for(let j=0;j<3;j++){a[q*3+j]=o[1+j]/o[7];m[q*3+j]=o[4+j]/l}for(let j=0;j<4;j++){x[q*4+j]=X[o[0]*4+j];bi[q*4+j]=BI[o[0]*4+j];w[q*4+j]=W[o[0]*4+j]}});
  const seen=new Set();for(let i=0;i<I.length;i+=3){const p=to[I[i]],q=to[I[i+1]],r=to[I[i+2]];if(p===q||q===r||r===p)continue;if(i<nf){const key=[p,q,r].sort((a,b)=>a-b).join();if(seen.has(key))continue;seen.add(key)}out.push(p,q,r)}return[a,m,x,bi,w,new Uint32Array(out)]}
export function build(){const u=M.skier,dv=new DataView(u.buffer,u.byteOffset);let o=0;const g=gear();for(let l=0;l<2;l++){const n=dv.getUint32(o,true),f=dv.getUint32(o+4,true);o+=8;if(small&&!l){o+=n*17+f*12;continue}const s=k=>{const r=u.slice(o,o+k);o+=k;return r};const p=new Int16Array(s(n*6).buffer),nn=new Int8Array(s(n*3).buffer),m=s(n),ao=s(n),bi=s(n*3),w=s(n*3),ix=new Uint32Array(s(f*12).buffer),k=n+g.P.length/3;
    const A=new Float32Array(k*3),N=new Float32Array(k*3),X=new Uint8Array(k*4),BI=new Uint8Array(k*4),W=new Uint8Array(k*4);for(let i=0;i<n*3;i++){A[i]=p[i]/16000;N[i]=nn[i]/127}for(let i=0;i<n;i++){X[i*4]=m[i];X[i*4+1]=ao[i];for(let e=0;e<3;e++){BI[i*4+e]=bi[i*3+e];W[i*4+e]=w[i*3+e]}}A.set(g.P,n*3);N.set(g.N,n*3);for(let i=n;i<k;i++){X[i*4]=g.C[i-n];X[i*4+1]=g.AO[i-n]*255;BI[i*4]=g.BO[i-n];W[i*4]=255}
    const I=new Uint32Array(ix.length+g.I.length);I.set(ix);for(let i=0;i<g.I.length;i++)I[ix.length+i]=g.I[i]+n;const put=(A,N,X,BI,W,I)=>{const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(A,3));G.setAttribute('normal',new T.BufferAttribute(N,3));G.setAttribute('info',new T.BufferAttribute(X,4));G.setAttribute('bi',new T.BufferAttribute(BI,4));G.setAttribute('bw',new T.BufferAttribute(W,4,true));G.setIndex(new T.BufferAttribute(I,1));G.boundingSphere=new T.Sphere(new T.Vector3(),1e6);geo.push(G)};put(A,N,X,BI,W,I);if(small)put(...coarse(A,N,X,BI,W,I,n,ix.length,.03))}M.skier=null}
const VS=`in vec3 position,normal;in vec4 info,bw,bi;uniform mat4 projectionMatrix,viewMatrix;uniform mat4 bones[${NB}];uniform vec2 flap;out vec3 wp,nn,rp,rn;flat out float mt;out float ao;void main(){ivec3 b=ivec3(bi.xyz+.5);mat4 m=bones[b.x]*bw.x+bones[b.y]*bw.y+bones[b.z]*bw.z;vec3 q=position;if(info.x<.5||info.x>1.5&&info.x<2.5){float y=q.y*31.+q.x*17.,s=sin(y-flap.x)+.6*sin(y*1.9+q.z*23.-flap.x*1.37+1.);q+=normal*s*flap.y*smoothstep(-.12,.10,normal.z)*(info.x<.5?smoothstep(1.42,1.02,q.y)+.5*smoothstep(.22,.40,abs(q.x)):.8*smoothstep(.95,.45,q.y));}wp=(m*vec4(q,1.)).xyz;nn=mat3(m)*normal;rp=position;rn=normal;mt=info.x;ao=mix(1.,info.y/255.,.8);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
const FS=NOISE+LIGHT+`uniform vec3 c0,c1,c2,c3;uniform float dust,hide;in vec3 wp,nn,rp,rn;flat in float mt;in float ao;out vec4 o;
void main(){float k=floor(mt+.5);if(hide>.5&&k!=4.&&k<10.&&!(k==0.&&rp.z<-.30&&hide<1.5))discard;vec3 n=normalize(nn),v=normalize(camPos-wp),a=c0;float ro=.72,f0=.04,wr=.12,d=distance(wp,camPos);float fine=1.-smoothstep(3.,9.,d);
  if(k==0.){float zip=step(rn.z,-.2)*step(abs(rp.x),.24);a=c0;a*=1.-.55*smoothstep(.0045,.002,abs(abs(rp.x)-.0))*zip;float yo=1.262+.10*abs(rp.x)+.35*max(0.,-rp.z-.05);a*=1.-.22*smoothstep(.0035,.0015,abs(rp.y-yo))*step(abs(rp.x),.2);if(rp.z<-.47)a=c0*.55;ro=.74;f0=.035;}
  else if(k==2.){a=c2;ro=.82;f0=.03;a*=1.-.25*smoothstep(.003,.001,abs(abs(rp.x)-.205));}
  else if(k==3.){a=mix(vec3(.028),vec3(.055),step(.17,rp.y));if(rp.y>.10&&rp.y<.30&&fract(rp.y*17.)<.28)a=vec3(.20);ro=.42;f0=.05;wr=0.;}
  else if(k==4.){a=vec3(.024,.023,.022);ro=.7;}
  else if(k==5.){a=c3;ro=.46;f0=.045;wr=0.;}
  else if(k==6.){a=vec3(.02);ro=.6;}
  else if(k==7.){ro=.06;f0=.30;a=vec3(.02,.014,.01);wr=0.;}
  else if(k==8.){a=c1;ro=.92;}
  else if(k==10.){float z=rp.z;a=mix(vec3(.03),c1*.8+.02,smoothstep(.0,.01,sin(z*9.+rp.x*22.)-.72));if(abs(z)>.62)a=mix(a,c0*.7,.7);ro=.30;f0=.045;wr=0.;}
  else if(k==11.){a=vec3(.05);ro=.3;f0=.3;wr=0.;} else if(k==12.){a=vec3(.06);ro=.35;f0=.06;wr=0.;} else if(k==13.){a=vec3(.08);ro=.25;f0=.2;wr=0.;if(rp.y>-.35&&rp.y<-.12)a=c3*.8;} else if(k==14.){a=vec3(.03);ro=.6;} else if(k==15.){a=vec3(.03);ro=.8;}
  if(k<5.||k==8.){vec3 q=rp*900.;float w=sin(q.x+q.y*.4)*sin(q.y-q.z*.4)*fine*(1.-smoothstep(1.4,3.4,d));a*=1.+.10*w;vec3 g=vec3(vn3(rp*46.)-.5,vn3(rp*46.+9.)-.5,vn3(rp*46.+21.)-.5);n=normalize(n+g*.13*fine);}
  float dg=vn3(rp*70.)*.55+vn3(rp*19.)*.45,sn=k<10.?smoothstep(.70,.92,dg+(.50-rp.y)*.75*step(rp.y,.62)*(.55+.9*dust)+max(0.,dust-.55)*.34*(.5+.5*rn.y))*(rp.y<.62?.8:.55):0.;if(k==10.)sn=smoothstep(.60,.80,vn3(rp*vec3(40.,1.,9.))*.8+vn3(rp*70.)*.2+.22*dust);
  if(k!=7.){a=mix(a,vec3(.85,.89,.93),sn);ro=mix(ro,.9,sn);}
  float s=shadow(wp,n,wp.y-3.);vec3 c=lit(a,n,v,ro,f0,s,ao,wr);
  if(k==7.){vec3 r=reflect(-v,n);float F=.30+.7*pow(1.-max(dot(n,v),0.),4.);vec3 e=r.y<.02?mix(amb(vec3(0.,-1.,0.)),skyAt(r,2.),smoothstep(-.1,.05,r.y)):skyAt(r,2.);c=mix(vec3(.02),e*mix(vec3(1.25,.62,.22),vec3(.35,.7,1.2),clamp(n.y*1.2+.45+n.x*.3,0.,1.)),F)+sunCol*s*pow(max(dot(r,sunDir),0.),260.)*3.;}
  if(k<5.||k==8.){float rim=pow(1.-max(dot(n,v),0.),3.);c+=a*rim*ao*(amb(n)*.5+sunCol*s*.06*max(0.,dot(-v,sunDir)));}
  o=vec4(air(c,wp),1.);}`;
export const KIT={you:[[.21,.036,.022],[.03,.032,.036],[.021,.022,.025],[.42,.42,.41]],rival:[[.030,.082,.150],[.10,.10,.10],[.030,.030,.033],[.024,.025,.027]]};
const COL=[[.028,.029,.033],[.022,.040,.075],[.16,.15,.135],[.055,.062,.036],[.19,.035,.030],[.34,.33,.31],[.045,.10,.105],[.24,.15,.045],[.075,.045,.085],[.42,.25,.24]],PAN=[[.020,.021,.023],[.035,.036,.040],[.11,.092,.068],[.020,.021,.023],[.05,.055,.062]],HEL=[[.024,.024,.026],[.36,.36,.35],[.05,.055,.065],[.024,.024,.026],[.15,.03,.03]];
// how somebody skis. wide: feet, deep: how far he sinks, lean: how far he lies in, ang: hip into the hill, quiet: chest kept down the hill, wedge: a beginner's plough
const Y0={wide:1,deep:1,tall:0,lean:.90,ang:1,quiet:1,fold:0,arms:[0,0,0],pole:0,beat:1,gawk:0,wedge:0,size:1,seed:0};
const WAYS=[{},{wide:1.35,deep:.45,tall:.012,lean:.62,ang:.4,quiet:.55,fold:-.06,arms:[.05,.05,.0],beat:.85,gawk:1.6,size:.97},{wide:.82,deep:1.15,lean:.94,ang:1.3,arms:[.02,.02,.03],beat:1.1,size:1.02},{wide:1.6,deep:.25,tall:.0,lean:.45,ang:.2,quiet:.3,fold:.10,arms:[.09,.09,.04],beat:.8,gawk:1.2,wedge:1,size:.94},{wide:1.2,deep:1.3,tall:-.03,lean:.96,ang:1.15,fold:.08,arms:[-.02,-.03,.02],beat:1.05,size:1.05},{wide:1.05,deep:.7,tall:.018,lean:.74,ang:.7,quiet:.8,fold:-.10,arms:[-.04,-.08,-.06],pole:.35,beat:.9,gawk:1,size:1.03},{wide:1.5,deep:.5,tall:-.02,lean:.55,ang:.3,quiet:.4,fold:.16,arms:[.06,.0,.06],beat:.9,gawk:.6,wedge:.7,size:.93},{wide:.95,deep:.9,lean:.82,ang:.9,arms:[.03,-.02,0],beat:1,gawk:.5,size:.99}];
const kitted=(k,y)=>Object.assign(k,{way:y});kitted(KIT.you,{});kitted(KIT.rival,{wide:.92,deep:1.12,lean:.95,ang:1.2,arms:[.015,.015,.02],beat:1.08,size:.965,seed:4.1});
export const someone=i=>kitted([COL[i*7%10],COL[(i*3+6)%10].map(v=>v*.5+.015),PAN[i*3%5],HEL[i*2%5]],{...WAYS[(i*3+1)%8],seed:i*2.7});
export class Figure{
  constructor(kit,lod=0){this.Y={...Y0,...kit.way};this.m=new Float32Array(NB*16);const v=c=>({value:new T.Vector3(...c)}),u={bones:{value:this.m},c0:v(kit[0]),c1:v(kit[1]),c2:v(kit[2]),c3:v(kit[3]),dust:{value:.25},hide:{value:0},flap:{value:new T.Vector2()}};this.u=u;this.mesh=new T.Mesh(geo[lod],mat(VS,FS,u,{side:T.DoubleSide}));this.sh=new T.Mesh(geo[1],mat(VS,'out vec4 o;void main(){o=vec4(1.);}',u,{side:T.DoubleSide}));for(const m of[this.mesh,this.sh])m.frustumCulled=false;this.sh.layers.set(1);this.sh.layers.enable(2);this.mesh.renderOrder=0;scene.add(this.mesh);shade.add(this.sh);
    this.hy=null;this.a={flex:.4,lean:0,edge:0,yaw:0,bend:.45,tuck:0,air:0,wide:0,plant:[0,0],swing:0,back:0};this.P={}}
  show(v){this.mesh.visible=this.sh.visible=v}
  // twenty bones, two dozen people, sixty times a second: nothing here may leave anything behind to be cleared away
  put(i,o,f,r){const[x,y,z]=f;this.mx(i,o,x[0],x[1],x[2],y[0],y[1],y[2],z[0],z[1],z[2],r)}
  mx(i,o,a,b,c,d,e,f,g,h,l,r){const m=this.m,k=i*16;let ox=o[0],oy=o[1],oz=o[2];if(r){const[X,Y,Z]=r.f,q=r.o,x0=a*X[0]+d*Y[0]+g*Z[0],x1=b*X[0]+e*Y[0]+h*Z[0],x2=c*X[0]+f*Y[0]+l*Z[0],y0=a*X[1]+d*Y[1]+g*Z[1],y1=b*X[1]+e*Y[1]+h*Z[1],y2=c*X[1]+f*Y[1]+l*Z[1],z0=a*X[2]+d*Y[2]+g*Z[2],z1=b*X[2]+e*Y[2]+h*Z[2],z2=c*X[2]+f*Y[2]+l*Z[2];a=x0;b=x1;c=x2;d=y0;e=y1;f=y2;g=z0;h=z1;l=z2;ox-=a*q[0]+d*q[1]+g*q[2];oy-=b*q[0]+e*q[1]+h*q[2];oz-=c*q[0]+f*q[1]+l*q[2]}
    m[k]=a;m[k+1]=b;m[k+2]=c;m[k+4]=d;m[k+5]=e;m[k+6]=f;m[k+8]=g;m[k+9]=h;m[k+10]=l;m[k+12]=ox;m[k+13]=oy;m[k+14]=oz;m[k+15]=1}
  bone(n,a,b,s){let d=b[0]-a[0],e=b[1]-a[1],f=b[2]-a[2],q=Math.sqrt(d*d+e*e+f*f)||1;d/=q;e/=q;f/=q;let x=e*s[2]-f*s[1],y=f*s[0]-d*s[2],z=d*s[1]-e*s[0];q=Math.sqrt(x*x+y*y+z*z)||1;x/=q;y/=q;z/=q;this.mx(B[n],a,x,y,z,d,e,f,y*f-z*e,z*d-x*f,x*e-y*d,REST[n])}
  // somebody far off need not be worked out anew for every picture: only every n-th time (then this gives the time that went by), and is moved along in between (0)
  lag(p,dt,n){this.owe=(this.owe||0)+dt;const a=this.at;this.nth=(this.nth??(Math.random()*8|0))+1;if(a&&n>1&&this.nth%n){const m=this.m,x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2];for(let k=12;k<m.length;k+=16){m[k]+=x;m[k+1]+=y;m[k+2]+=z}a[0]=p[0];a[1]=p[1];a[2]=p[2];return 0}if(a){a[0]=p[0];a[1]=p[1];a[2]=p[2]}else this.at=[p[0],p[1],p[2]];const q=this.owe;this.owe=0;return q}
  // s: what the ride says. dt: seconds
  pose(s,dt){if(!(this.m[0]+this.m[12]+(this.hy||0)+(this.vy||0)+this.a.lean+(this.a.gaze||0)<1e9)){this.hy=null;this.way=this.up=null;this.a={lean:0,tuck:0,air:0,plant:[0,0]};this.m.fill(0)}
    const a=this.a,Y=this.Y,k=r=>1-Math.exp(-dt*r),go=(n,v,r)=>{a[n]=(a[n]||0)+(v-(a[n]||0))*k(r)},P=this.P;
    // a pull towards v that never jerks: speeds up, slows down, no kink. w: how quick
    const ease=(n,v,w)=>{const d='_'+n,x=a[n]||0,q=a[d]||0,f=1+2*dt*w,h=dt*w*w,z=1/(f+dt*h);a[n]=(f*x+dt*q+dt*h*v)*z;a[d]=(q+h*(v-x))*z};
    const spd=len(s.v),G=clamp(s.g||0,-1.6,1.6),t=(s.t||0)*Y.beat+Y.seed,air=s.air?1:0,first=this.hy===null||s.jumpTo;
    const tk=s.tuck*(1-Math.min(1,Math.abs(s.steer)*.5));
    ease('tuck',air?s.tuck*.3:tk,9);ease('air',air,air?15:20);ease('lean',air?0:clamp(Math.atan(G)*Y.lean,-.86,.86),s.quick?20:19);ease('crouch',s.charge||0,13);ease('skid',s.skid,13);ease('hit',s.hit||0,20);
    const L=a.lean,A=Math.abs(L);ease('edge',air?0:clamp(L*1.10+a.skid*.55*Math.sign(s.slip||0),-1.12,1.12),24);
    // the beat of a turn. stand tall over flat skis while they change edges, sink as the turn loads up, longest just past the middle
    ease('load',air?.12:Math.min(1,A/.62),7.5);const quick=Math.min(1,Math.abs(a._lean||0)/2.6);ease('rise',air?0:quick*(1-Math.min(1,A/.34)),14);
    // where the chest looks: the way he is going on the whole, not where the skis point this moment
    const vh=Math.hypot(s.v[0],s.v[2]),fl0=nrm([s.f[0],0,s.f[2]]),go0=vh>1.5?[s.v[0]/vh,0,s.v[2]/vh]:fl0;if(first||!this.way)this.way=go0;const wk=k(air?.4:.95);this.way=nrm(lerp(this.way,go0,wk));
    // the snow under him, without its grain
    if(first||!this.up)this.up=s.n;this.up=nrm(lerp(this.up,s.n,k(air?2:16)));
    const up=this.up,rt=nrm(cross(s.f,up)),fw=cross(up,rt),fh=fl0,rh=nrm(cross(fh,[0,1,0])),aw=clamp(a.air,0,1);
    const st=(mix(.128,.112,a.tuck)+a.skid*.022+a.load*.012+aw*.01)*Y.wide+Y.wedge*.135*(1-sst(8,13,spd)),wd=Y.wedge*.21*(1-sst(8,13,spd))*(1-aw);
    const Lr=rocks.near(s.p[0],s.p[2],1.1,this.Lr||(this.Lr=[])),fl=Lr.length?(x,z)=>{const y=snow(x,z),t=rocks.top(x,z,s.p[1],Lr);return t&&t.y>y?t.y:y}:snow;
    const steer2=clamp(a.skid*.5-.02,0,.16)*Math.sign(L);
    const feet=[1,-1].map((sd,i)=>{const lead=sd*clamp(L*.17,-.10,.10)*(1-aw),ax=rt,b0=turn(fw,up,sd*wd-steer2);let c=add(add(s.p,ax,sd*st),fw,lead);
      const h1=fl(c[0]+b0[0]*.55,c[2]+b0[2]*.55),h0=fl(c[0]-b0[0]*.5,c[2]-b0[2]*.5),y0=fl(c[0],c[2]),ws=Math.min(1,aw*1.6);
      // on the snow: along it. off it: where he holds them. one runs into the other
      const pg=(h1-h0)/1.05,pit=this.pit||(this.pit=[pg,pg]);pit[i]+=(pg-pit[i])*(first?1:k(22));
      let F=nrm([b0[0],mix(b0[1],pit[i]*Math.hypot(b0[0],b0[2]),.8),b0[2]]);if(aw>.001)F=nrm(lerp(F,turn(fh,rh,s.tip||0),ws));const ref=nrm(lerp([0,1,0],up,.5)),r0=nrm(cross(F,ref));let n=nrm(cross(r0,F));n=nrm(lerp(n,up,.35*(1-ws)));
      const yg=Math.max(y0,(h1+h0)/2-.02)-(s.deep||0)*.10+.004,ya=s.p[1]+dot(sub(c,s.p),[0,1,0])*0+.02;c=[c[0],air?Math.max(yg,mix(yg,ya,ws)):mix(yg,Math.max(yg,ya),ws),c[2]];
      const ed=a.edge+sd*wd*-.35,e=turn(n,F,ed),r=nrm(cross(F,e));return{c:add(c,e,Math.abs(Math.sin(ed))*.045),F,U:cross(r,F),R:r,sd}});
    const mid=mul(add(feet[0].c,feet[1].c),.5);
    // hips: carried by legs that give, so that bumps go into the knees and not into the head
    const tall=mix(mix(.865,.845,Math.min(1,spd/16))+Y.tall-a.load*.150*Y.deep+a.rise*.045-a.skid*.045,.60,a.tuck)-a.crouch*.20-a.hit*.10;
    // on a side slope, going straight, he stands plumb: only a turn he asked for takes him to one side
    ease('plumb',s.quick?1-(s.own||0):0,12);const plumb=v=>add(v,rh,-dot(v,rh)*clamp(a.plumb,0,1));
    const Bal=nrm(turn(plumb(lerp(up,[0,1,0],mix(.28,.6,aw))),fw,L*1.06)),wy=mid[1];
    if(first){this.hy=wy;this.vy=s.v[1];this.gv=s.v[1]}
    this.gv+=((air?s.v[1]:s.vyS??s.v[1])-this.gv)*k(26);{const w=air?9:17,z=.9,n=Math.max(1,Math.ceil(dt/.009)),h=dt/n,y0=this.wy??wy;for(let q=1;q<=n;q++){const y=first?wy:mix(y0,wy,q/n);this.vy+=((y-this.hy)*w*w-2*z*w*(this.vy-this.gv))*h;this.hy+=this.vy*h}}this.wy=wy;
    const raw=this.hy-wy,lo=.44-tall,hi=.895-tall;let off=raw<0?-Math.abs(lo)*Math.tanh(-raw/Math.max(.05,Math.abs(lo))):Math.max(.03,hi)*Math.tanh(raw/Math.max(.03,hi));if(raw<lo*1.6||raw>hi*2.5+.1){this.hy=wy+clamp(raw,lo*1.6,hi*2.5+.1);this.vy+=(this.gv-this.vy)*k(20)}
    const hy=clamp(tall+off,.42,.90)-aw*.10*(1-Math.cos(Math.min(3.1,(s.airT||0)*3)))*.5;
    let hip=add(add(mid,Bal,hy+.13),fw,mix(-.045,-.20,a.tuck)-(0.9-hy)*.22);hip=add(hip,rt,L*.075*Y.ang);
    let look=nrm(lerp(fh,this.way,mix(.72,.88,a.skid)*Y.quiet*(1-aw*.5)));{const c=sst(.80,-.10,dot(look,fh));if(c>0)look=nrm(lerp(look,fh,c*.72))}
    ease('bk',s.bk&&!s.air?1:0,10);if(a.bk>.01)look=nrm(lerp(look,turn(fh,[0,1,0],.62),clamp(a.bk,0,1)));   // backwards: chest half open, eyes over the shoulder
    // the legs swing out under him; from the hips up he stays nearly upright, a little towards the outer ski
    const lev=nrm(plumb(lerp(up,[0,1,0],.62))),ln=L*mix(.34,.80,a.tuck),bodyUp=nrm(turn(lev,fw,ln)),chestUp=nrm(turn(lev,fw,ln*.45-L*.10*Y.ang));
    const bend=mix(mix(.50,.40,sst(4,0,spd))+Y.fold+a.load*.13-a.rise*.10,1.22,a.tuck)+a.crouch*.30+(.86-hy)*.55*(1-a.tuck)-aw*.05+Math.sin(t*1.3)*.012;
    const pf=nrm(lerp(fw,look,.42)),pr=nrm(cross(pf,bodyUp)),cr=nrm(cross(look,chestUp)),pu=turn(bodyUp,pr,-bend*.60),cu=turn(chestUp,cr,-bend),su=nrm(lerp(pu,cu,.5));
    const pb=nrm(cross(pr,pu)),cb=nrm(cross(cr,cu));
    P.pelvis=hip;P.spine=add(hip,pu,.14);P.chest=add(P.spine,su,.18);P.neck=add(P.chest,cu,.216);
    // eyes: level, down the hill, into the turn that comes
    ease('gaze',clamp((s.steer||0)*-.30,-.4,.4)+Math.sin(t*.61)*.05+Math.sin(t*.23+2)*.07*Y.gawk,6);
    const gaze=nrm(add(a.bk>.01?turn(look,[0,1,0],1.2*a.bk):turn(nrm(lerp(look,s.look||look,.6)),[0,1,0],a.gaze),[0,-.12+clamp(this.gv/(spd+3),-1,.4)*.5,0])),hu0=nrm(lerp(cu,[0,1,0],.88)),hr=nrm(cross(gaze,hu0)),hu=nrm(cross(hr,gaze));P.top=add(add(P.neck,hu,.325),gaze,.022);
    this.bone('pelvis',P.pelvis,P.spine,pb);this.bone('spine',P.spine,P.chest,nrm(lerp(pb,cb,.5)));this.bone('chest',P.chest,P.neck,cb);this.put(B.head,P.neck,frame(sub(P.top,P.neck),mul(gaze,-1)),REST.head);
    feet.forEach((q,i)=>{const s_='RL'[i],an=add(add(q.c,q.U,.178),q.F,-.012),hp=add(add(hip,pr,q.sd*.095),pu,-.03);const kn=this.ik(hp,an,.42,.407,nrm(add(add(q.F,q.U,.12),rt,q.sd*(.07-Y.wedge*.10)+L*.24)));const toe=add(add(q.c,q.U,.105),q.F,.17);P['hip'+s_]=hp;P['knee'+s_]=kn;P['ankle'+s_]=an;
      const back=mul(q.F,-1);this.bone('thigh'+s_,hp,kn,back);this.bone('shin'+s_,kn,an,back);this.bone('foot'+s_,an,add(an,add(mul(q.F,.182),q.U,-.075)),q.U);this.put(16+i,q.c,[q.R,q.U,mul(q.F,-1)]);P['ski'+s_]=q});
    // a pole goes in where one turn ends and the next begins, on the side he is about to turn to
    if(!s.phone&&!air&&spd>3.5&&a.tuck<.4&&!s.bk){const w=s.steer||0;if(Math.abs(w)>.2){if(a.way0&&w*a.way0<0)this.plant(w>0);a.way0=Math.sign(w)}}
    // arms: ahead and apart, elbows soft; folded under the chin in the tuck; out wide in the air
    ease('bob',clamp((this.vy-this.gv)*-.035,-.07,.07),13);
    const lv=nrm(cross(cr,[0,1,0])),bf=nrm(lerp(mul(cb,-1),mul(lv,-1),.72)),bu=nrm(cross(cr,bf));
    for(const[i,sd]of[[0,1],[1,-1]]){const s_='RL'[i],sh=add(add(P.neck,cr,sd*.185),cu,-.065);let u=a.plant[i];if(u>0){u=a.plant[i]=Math.max(0,u-dt*Y.beat/.66)}
      const q0=u>0?1-u:0,reach=sst(0,.38,q0)*sst(.72,.42,q0),dab=sst(.24,.42,q0)*sst(.62,.46,q0),trail=sst(.48,.70,q0)*sst(1,.74,q0),outer=clamp(-sd*L/.5,0,1),inner=clamp(sd*L/.5,0,1);
      const rx=[sd*(.235+Y.arms[0]+.115*outer+.02*inner+.07*a.skid-.035*reach+.018*Math.sin(t*1.7+i*2.2)),-.275+Y.arms[1]+.05*inner-.035*outer+.06*a.skid+.035*reach-.10*dab+a.bob+.016*Math.sin(t*2.3+i*2.6),.270+Y.arms[2]-.03*outer+.02*inner+.185*reach-.07*trail+.014*Math.sin(t*1.9+i*3)],tx=[sd*-.075,-.13,.40],ax=[sd*(.36+.06*Math.sin((s.airT||0)*3+i)),-.06+.07*Math.sin((s.airT||0)*4+i*2),.24];
      let q=(s.phone?[sd*(.05+.02*sd),-.02,.33]:rx).map((v,e)=>mix(v,tx[e],clamp(a.tuck,0,1)));q=q.map((v,e)=>mix(v,ax[e],aw));ease('grab',s.grab?1:0,9);let h=add(add(add(sh,cr,q[0]),bu,q[1]),bf,q[2]);
      if(a.grab>.02&&i===0){const g=feet[0];h=lerp(h,add(add(g.c,g.F,.10),g.U,.20),clamp(a.grab*aw*1.1,0,1))}
      const d0=sub(h,sh),D=len(d0),mx=.548,sf=.50;if(D>sf)h=add(sh,d0,(sf+(mx-sf)*Math.tanh((D-sf)/(mx-sf)))/D);                      // never quite straight
      const el=this.ik(sh,h,.305,.281,nrm(add(add(mul(cr,sd*mix(.95,.35,a.tuck)),bu,-.70),bf,-.40)));P['sh'+s_]=sh;P['el'+s_]=el;P['wr'+s_]=h;
      const hd=nrm(sub(h,el));this.bone('uarm'+s_,sh,el,nrm(add(mul(bf,-1),bu,-.2)));this.bone('farm'+s_,el,h,nrm(add(mul(bf,-1),bu,-.35)));
      // the pole hangs from the fist: back in the tuck, back and out while he turns, tip swung forward to the snow for the plant
      let pd=nrm(add(add(mul(bf,-mix(.98+.16*outer+Y.pole,2.6,a.tuck)+1.16*reach+.25*dab-.45*trail),[0,-1,0],mix(.92,.34,a.tuck)),cr,sd*(.20+.26*outer+aw*.30+a.skid*.12-a.tuck*.14-.08*reach)));const ph=add(add(h,hd,.075),bf,.03);
      const rch=snow(ph[0]+pd[0],ph[2]+pd[2]),gap=ph[1]-rch;if(gap>-.5){const lim=gap/1.05,lift=clamp(-pd[1]-lim,0,1);if(lift>0){const y=-clamp(lim,.05,.98),m=Math.sqrt((1-y*y)/Math.max(1e-4,pd[0]*pd[0]+pd[2]*pd[2]));pd=[pd[0]*m,y,pd[2]*m]}}
      const fing=nrm(add(mul(bf,1),hd,.4));this.bone('hand'+s_,h,add(h,hd,.1),nrm(mul(fing,-1)));const px=nrm(cross(pd,cr)),pz=cross(cross(mul(pd,-1),px),mul(pd,-1));this.put(18+i,ph,[nrm(cross(mul(pd,-1),pz)),mul(pd,-1),nrm(pz)]);P['hand'+s_]=ph;P['pole'+s_]=pd}
    if(Y.size!==1){const m=this.m,z=Y.size,o=mid;for(let b=0;b<NB;b++){const e=b*16;for(let c=0;c<3;c++){for(const r of[0,4,8])m[e+r+c]*=z;m[e+12+c]=o[c]+(m[e+12+c]-o[c])*z}}}
    {const q=this.u.flap.value,w=Math.min(1.3,spd/22)*(1-.35*clamp(a.tuck,0,1));q.x+=dt*(9+spd*2.3);if(q.x>6283.18)q.x-=6283.18;q.y=.0052*w*w}
    this.u.dust.value+=((s.powder||0)-this.u.dust.value)*k(.6)}
  plant(right){const p=this.a.plant,i=right?0:1;if(p[i]<=0)p[i]=1}
  ik(a,b,l1,l2,pole){let d=sub(b,a),D=len(d);const m=(l1+l2)*.9985;if(D>m)D=m;d=nrm(d);const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x));let p=sub(pole,mul(d,dot(pole,d)));p=nrm(p);return add(add(a,d,x),p,h)}
  // ---------- a fall (tumble.js). s: how he was moving. push: what hit him. how: {low: how fast his feet still go, floor: what he falls on indoors}
  tumble(s,push,how={}){this.R=new Tumble(this.m,this.Y?.size||1,this.sk!==false,{v:s.v,low:how.low,push},how.floor)}
  fall(dt,onHit){const R=this.R;if(R.run(dt))R.put(this.m,this.P);if(onHit){for(const h of R.hits)onHit(h);if(R.slide&&R.slide[3]>2.5)onHit({p:R.slide,v:R.slide[3],go:R.B.pelvis.v,slide:true})}this.u.dust.value+=(1.1-this.u.dust.value)*Math.min(1,dt*1.5)}
}
