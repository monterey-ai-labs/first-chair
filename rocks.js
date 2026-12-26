// Granite under the trees and along the edges of the runs, with what is left of the snow on top. Solid: what you see is what you hit.
import {T,U,mat,scene,shade,cam} from './core.js';import {NOISE,LIGHT} from './glsl.js';import {M,hash2,snow,surf,clamp,mix,sst,small} from './data.js';
const KN=5,MAX=700,R0=small?50:95;let sets=[],at=[1e9,1e9];const h3=(a,b,c)=>{const q=hash2(a*7919+c*104729,b*6151+c*7);return q};
// how far the stone of kind s reaches in the direction (x,y,z): the drawing and the collisions both ask this
const shapes=[];function shape(s){const P=[];for(let i=0;i<9;i++){const a=h3(i,s,1),b=h3(i,s,2);const z=b[0]*1.5-.5,r=Math.sqrt(Math.max(0,1-Math.min(1,z*z)));P.push([Math.cos(a[0]*6.283)*r,z,Math.sin(a[0]*6.283)*r,.60+b[1]*.30])}
  const f=(x,y,z)=>{let s_=0,a=.5,q=1.7;for(let k=0;k<4;k++){s_+=a*(Math.sin(x*q*2.1+s*3+k)*Math.sin(y*q*1.9+k*2.3+s)*Math.sin(z*q*2.3+k*1.7));q*=2.03;a*=.5}return s_};
  return{sx:1+.35*h3(1,s,5)[0],r:(x,y,z)=>{let r=1.08;for(const c of P){const d=x*c[0]+y*c[1]+z*c[2];if(d>.05)r=Math.min(r,mix(r,c[3]/d,.92))}return r*(1+f(x,y,z)*.16)}}}
const kindOf=k=>shapes[k]||(shapes[k]=shape(k+3));
function boulder(k){const g=new T.IcosahedronGeometry(1,small?3:5),p=g.attributes.position,n=p.count,v=new T.Vector3(),q0=kindOf(k);
  for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).normalize();v.multiplyScalar(q0.r(v.x,v.y,v.z));p.setXYZ(i,v.x*q0.sx,v.y*.72,v.z)}
  g.deleteAttribute('uv');g.computeVertexNormals();const q=new T.InstancedBufferGeometry();q.setAttribute('position',g.attributes.position);q.setAttribute('normal',g.attributes.normal);if(g.index)q.setIndex(g.index);q.boundingSphere=new T.Sphere(new T.Vector3(),1e6);return q}
// ---------- where they lie: a few by every tenth tree, never on a groomed run. worked out once for each 64 m square
const cells=new Map();function cell(c){let L=cells.get(c);if(L)return L;L=[];const t=M.T;for(let k=t.at[c];k<t.at[c+1];k++){const X=Math.floor(t.x[k]*4),Z=Math.floor(t.z[k]*4),r=h3(X,Z,3);if(r[0]>.10)continue;const N=1+Math.floor(r[1]*r[1]*6);for(let i=0;i<N;i++){const a=h3(X+i*13,Z,4),b=h3(X,Z+i*17,5),rr=.7+a[1]*4.6,x=t.x[k]+Math.cos(a[0]*6.283)*rr,z=t.z[k]+Math.sin(a[0]*6.283)*rr;if(Math.max(surf(x,z,0),surf(x,z,1))>.30)continue;const w=.16+b[1]*b[1]*b[1]*1.25,e=.6+b[0]*.6,q=(b[0]*KN*7|0)%KN,yaw=a[1]*40%6.283;L.push({x,y:snow(x,z)-w*.18,z,w,yaw,e,m:b[1],n:r[1],k:q,c:Math.cos(yaw),s:Math.sin(yaw),R:w*1.5,tx:t.x[k],tz:t.z[k]})}}cells.set(c,L);return L}
const each=(x,z,R,f)=>{const i0=Math.max(0,(x-R)/64|0),i1=Math.min(111,(x+R)/64|0),j0=Math.max(0,(z-R)/64|0),j1=Math.min(111,(z+R)/64|0);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)for(const q of cell(j*112+i))f(q)};
/** The stones within R metres, for whoever moves there. */
export function near(x,z,R,out=[]){out.length=0;each(x,z,R+7,q=>{const dx=q.x-x,dz=q.z-z,m=R+q.R;if(dx*dx+dz*dz<m*m)out.push(q)});return out}
// under 0 inside the stone, 0 on its face. in metres, near enough
const face=(q,x,y,z)=>{const g=kindOf(q.k),dx=x-q.x,dz=z-q.z,a=(q.c*dx-q.s*dz)/(q.w*g.sx),b=(y-q.y)/(q.w*q.e*.72),c=(q.s*dx+q.c*dz)/q.w,l=Math.hypot(a,b,c)||1e-6;return l-g.r(a/l,b/l,c/l)};
/** A ball of radius r at (x,y,z) against stone q: null, or how deep it is in and which way the stone's face looks there. */
export function touch(q,x,y,z,r){const dx=x-q.x,dy=y-q.y,dz=z-q.z,m=q.R+r;if(dx*dx+dy*dy+dz*dz>m*m)return null;const e=.02,f=face(q,x,y,z);if(f*q.w*.5>r)return null;const gx=(face(q,x+e,y,z)-face(q,x-e,y,z))/(2*e),gy=(face(q,x,y+e,z)-face(q,x,y-e,z))/(2*e),gz=(face(q,x,y,z+e)-face(q,x,y,z-e))/(2*e),l=Math.hypot(gx,gy,gz)||1,d=f/l;return d<r?{deep:Math.min(r-d,.6),n:[gx/l,gy/l,gz/l]}:null}
const tl=[];/** The top of a stone one can stand or slide on at (x,z), no more than a step above y: {y, n} or null. */
export function top(x,z,y,L){let b=null;for(const q of L||near(x,z,.05,tl)){const dx=x-q.x,dz=z-q.z;if(dx*dx+dz*dz>q.R*q.R)continue;let lo=q.y,hi=q.y+q.w*q.e*.95;if(face(q,x,lo,z)>0||hi<(b?b.y:-1e9))continue;for(let i=0;i<9;i++){const m=(lo+hi)/2;face(q,x,m,z)<0?lo=m:hi=m}if(lo>y+.32||b&&lo<b.y)continue;const t=touch(q,x,lo,z,.05);if(t&&t.n[1]>.5)b={y:lo,n:t.n,q}}return b}
/** The height of what a foot at (x,z) stands on, snow or stone. */
export const over=(x,z,y)=>{const s=snow(x,z),t=top(x,z,y);return t&&t.y>s?t.y:s};
/** Where it is too steep for snow the granite shows (as in terrain.js): 0 snow, 1 bare rock. */
export const bare=ny=>1-sst(.70,.755,ny);
const VS=`in vec3 position,normal;in vec4 inst,ex;uniform mat4 projectionMatrix,viewMatrix;out vec3 wp,nn,lp;flat out vec2 sd;void main(){float c=cos(ex.x),s=sin(ex.x);mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 S=vec3(1.,ex.y,1.)*inst.w;wp=inst.xyz+m*(position*S);nn=m*(normal/vec3(1.,ex.y,1.));lp=position*inst.w;sd=ex.zw;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
export function build(){const m=mat(VS,NOISE+LIGHT+`in vec3 wp,nn,lp;flat in vec2 sd;out vec4 o;void main(){vec3 n=normalize(nn),v=normalize(camPos-wp);float d=distance(wp,camPos);vec3 q=lp+sd.x*37.;float a=vn3(q*3.1),b=vn3(q*11.),c=vn3(q*46.),k=vn3(q*150.);n=normalize(n+(vec3(vn3(q*9.),vn3(q*9.+7.),vn3(q*9.+13.))-.5)*.65+(vec3(c,vn3(q*46.+5.),k)-.5)*.35);
   vec3 al=mix(vec3(.21,.195,.18),vec3(.40,.375,.345),a*.6+b*.4)*(.72+.5*c);al=mix(al,vec3(.07),smoothstep(.62,.72,k)*.6);al=mix(al,vec3(.10,.105,.06),smoothstep(.58,.78,vn3(q*2.1+9.))*.55*sd.y);float cap=smoothstep(.72,.86,n.y*.75+a*.34+b*.12-.10)*.92;float s=shadow(wp,normalize(nn),wp.y);float ao=mix(.35,1.,smoothstep(-.1,.5,lp.y/max(.3,length(lp))+.25));
   vec3 r=lit(al,n,v,.9,.03,s,ao,0.);vec3 sn=lit(vec3(.87,.88,.9),normalize(nn+vec3(0.,1.,0.)),v,.95,.02,s,ao,.1);o=vec4(air(mix(r,sn,cap),wp),1.);}`),ms=mat(VS,'out vec4 o;void main(){o=vec4(1.);}');
  for(let k=0;k<KN;k++){const g=boulder(k),a=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4),b=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);a.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage);g.setAttribute('inst',a);g.setAttribute('ex',b);g.instanceCount=0;const e=new T.Mesh(g,m);e.frustumCulled=false;e.renderOrder=1;scene.add(e);const q=new T.Mesh(g,ms);q.frustumCulled=false;q.layers.set(1);q.layers.enable(2);shade.add(q);sets.push({g,a,b,n:0})}}
export function update(){const c=cam.position;if(Math.hypot(c.x-at[0],c.z-at[1])<9)return;at=[c.x,c.z];for(const s of sets)s.n=0;const R=R0+20;
  each(c.x,c.z,R,q=>{if(Math.hypot(q.tx-c.x,q.tz-c.z)>=R)return;const s=sets[q.k];if(s.n>=MAX)return;const n=s.n++;s.a.array.set([q.x,q.y,q.z,q.w],n*4);s.b.array.set([q.yaw,q.e,q.m,q.n],n*4)});
  for(const s of sets){s.g.instanceCount=s.n;s.a.needsUpdate=s.b.needsUpdate=true}}
