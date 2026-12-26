// Where the run goes, on the mountain itself: faint arrows hovering just over the snow, tipped up so that you see them from behind, and marker poles with coloured tops along both edges.
import {T,U,scene,mat} from './core.js';import {M,snow,clamp,mix,sst,SIZE} from './data.js';
const STEP=16,NC=11,CV=24,POLE=34,NP=16,PV=24,TOP={easy:[.02,.36,.09],novice:[.02,.36,.09],intermediate:[.012,.13,.70],advanced:[.006,.006,.008],expert:[.006,.006,.008]};
let mesh,pos,col,ix=0,lost=0,t=0,run=null,half=12,hue=TOP.easy;const cache=new Map();
export function build(){const g=new T.BufferGeometry(),n=NC*CV+NP*PV,I=[];pos=new Float32Array(n*3);col=new Float32Array(n*4);
  for(let c=0;c<NC;c++)for(let a=0;a<2;a++)for(let k=0;k<5;k++){const b=c*CV+a*12+k*2;I.push(b,b+1,b+3,b,b+3,b+2)}
  for(let p=0;p<NP;p++)for(let part=0;part<3;part++)for(let k=0;k<4;k++){const b=NC*CV+p*PV+part*8,j=(k+1)%4;I.push(b+k,b+j,b+4+j,b+k,b+4+j,b+4+k)}
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('c',new T.BufferAttribute(col,4).setUsage(T.DynamicDrawUsage));g.setIndex(I);g.boundingSphere=new T.Sphere(new T.Vector3(),1e9);
  mesh=new T.Mesh(g,mat('in vec3 position;in vec4 c;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 camPos;out vec4 k;void main(){k=c;vec3 e=camPos-position;float d=length(e);gl_Position=projectionMatrix*viewMatrix*vec4(position+e/d*min(.7,d*.022),1.);}','in vec4 k;uniform vec3 wb;out vec4 o;void main(){if(k.a<.004)discard;o=vec4(k.rgb*.85/wb,k.a);}',{},{transparent:true,depthWrite:false,side:T.DoubleSide}));mesh.frustumCulled=false;mesh.renderOrder=20;mesh.visible=false;scene.add(mesh)}
export const show=v=>{if(mesh)mesh.visible=v};
/** How far to the side of the run's line (x,z) is: + is one side, - the other. */
export const sideOf=(c,s,x,z)=>{const a=c.at(s);return(x-a.x)*-a.dz+(z-a.z)*a.dx};
const ok=(x,z)=>x>4&&z>4&&x<SIZE-4&&z<SIZE-4;
// one arrow: two arms, its point higher than its tails. px,pz: its place, dx,dz: the way it points
function arrow(px,pz,dx,dz,out){let q=0;const y0=ok(px,pz)?snow(px,pz):0,ax=px+dx*2,az=pz+dz*2,up=ok(ax,az)?Math.max(-.6,(snow(ax,az)-y0)/2):0;for(const s of[-1,1])for(let k=0;k<6;k++){const f=k/5,ac=s*f*1.05,al=.8-f*.9;for(const w of[0,-.40]){const l=al+w;out[q++]=px+dx*l-dz*ac;out[q++]=y0+up*l+.42+(l+.75)*.62;out[q++]=pz+dz*l+dx*ac}}return out}
function pole(px,pz,out){const y=ok(px,pz)?snow(px,pz):0;let q=0;for(const[r,a,b]of[[.022,-.2,1.02],[.055,1.02,1.34],[.024,1.34,1.42]])for(const h of[a,b])for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){out[q++]=px+i*r;out[q++]=y+h;out[q++]=pz+j*r}return out}
export function update(you,g,dt){if(!mesh.visible)return;const c=g.course;t+=dt;if(c!==run){run=c;cache.clear();const r=M.map.runs.find(r=>r.n===c.name);half=clamp((r?.w||22)*.5,6,20);hue=TOP[c.c.d]||TOP.intermediate}
  const s=g.s,d=sideOf(c,s,you.p[0],you.p[2]),off=Math.abs(d);lost+=(sst(half*.8,half*.8+16,off)-lost)*(1-Math.exp(-dt*3));if(cache.size>240)cache.clear();
  // off the line the arrows start in front of you and curve back to it
  const lead=u=>d*Math.exp(-Math.max(0,u)/38)*lost,at=u=>{const a=c.at(clamp(s+u,0,c.len)),l=lead(u);return[a.x-a.dz*l,a.z+a.dx*l]},tmp=[];
  for(let i=0,k=Math.ceil((s+8)/STEP);i<NC;i++,k++){const S=k*STEP,u=S-s,b=i*CV;let P,al=0;if(S<c.len-4){if(lost<.03){P=cache.get(k);if(!P){const a=c.at(S);P=arrow(a.x,a.z,a.dx,a.dz,[]);cache.set(k,P)}}else{const p=at(u),e=at(u+3),l=Math.hypot(e[0]-p[0],e[1]-p[1])||1;P=arrow(p[0],p[1],(e[0]-p[0])/l,(e[1]-p[1])/l,tmp)}al=sst(7,15,u)*sst(NC*STEP-6,NC*STEP*.55,u)*mix(.34,.62,lost)*(.78+.22*Math.sin(t*4.2-u*.16));pos.set(P,b*3)}
    for(let v=0;v<CV;v++){const q=(b+v)*4;col[q]=.80;col[q+1]=.045;col[q+2]=.018;col[q+3]=al}}
  const L=U.sunDir.value.y*.4+.6;for(let i=0,k=Math.ceil((s-20)/POLE);i<NP;i++){const j=k+(i>>1),S=j*POLE,sd=i&1?1:-1,b=NC*CV+i*PV;let al=0;if(S>0&&S<c.len){const key='p'+j+sd;let P=cache.get(key);if(!P){const a=c.at(S);P=pole(a.x-a.dz*half*sd,a.z+a.dx*half*sd,[]);cache.set(key,P)}pos.set(P,b*3);al=sst(NP/2*POLE-30,NP/2*POLE-110,S-s)}
    for(let v=0;v<PV;v++){const q=(b+v)*4,m=v>=8&&v<16?hue:[.62,.62,.62],sh=v%4<2?1:.72;col[q]=m[0]*L*sh;col[q+1]=m[1]*L*sh;col[q+2]=m[2]*L*sh;col[q+3]=al}}
  mesh.geometry.attributes.position.needsUpdate=mesh.geometry.attributes.c.needsUpdate=true}
/** Which way the run lies from where you look, radians, 0 is straight ahead; and how far, m. */
export function back(you,g,look){const c=g.course,a=c.at(Math.min(c.len,g.s+22)),dx=a.x-you.p[0],dz=a.z-you.p[2];return{ang:Math.atan2(dx*-look.z+dz*look.x,dx*look.x+dz*look.z),off:Math.abs(sideOf(c,g.s,you.p[0],you.p[2])),half}}
