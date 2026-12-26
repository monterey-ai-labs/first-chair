import {T} from './core.js';
import {palm} from './palm.js';

const source=new Blob([Uint8Array.from(atob(palm),c=>c.charCodeAt(0))]);
const data=await new Response(source.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
const [vertices,length]=new Uint16Array(data,0,2);
const index=new Uint16Array(data,4,length);
const pos=new Int16Array(data,4+2*length,3*vertices);
const digit=new Uint8Array(data,4+2*length+6*vertices);
const hand=new T.BufferGeometry();
hand.setAttribute('position',new T.BufferAttribute(Float32Array.from(pos,v=>v/10000),3));
hand.setIndex(new T.BufferAttribute(index,1));
hand.computeVertexNormals();
// Changing to thumb / fingers / palm axes reverses the source winding.
hand.attributes.normal.array.forEach((v,i,a)=>a[i]=-v);

// Insert both hands into the existing draw, using the same wrists and
// shadows as the sleeves. The distant mesh keeps its simpler mittens.
export function addHands(g){
  const first=g.P.length/3;
  for(const b of [6,9]){
    const offset=g.P.length/3;
    for(const i of index)g.I.push(i+offset);
    g.P.push(...hand.attributes.position.array);
    g.N.push(...hand.attributes.normal.array);
    for(let i=0;i<vertices;i++){
      g.C.push(27);
      g.BO.push(b);
      g.AO.push(.87+.13*hand.attributes.normal.getZ(i));
    }
  }
  // A shaped knit cuff overlaps both the sleeve and wrist. It follows
  // the forearm at the wide end, the hand at the narrow end.
  const ids=[...digit,...digit];
  for(const b of [6,9]){
    const rings=[[-.42,.358],[-.30,.412],[-.18,.451],[.062,.442],[.121,.407],[.116,.29],[.065,.20]];
    const start=g.P.length/3;
    for(const [j,[y,r]] of rings.entries())for(let i=0;i<20;i++){
      const angle=i*Math.PI/10,x=Math.cos(angle),z=Math.sin(angle),l=g.P.length/3;
      g.P.push(x*r,y,z*r*.95);
      g.N.push(x,j>=4?1:0,z);
      g.BO.push(b);g.AO.push(j>4?.45:.91);g.C.push(27);ids.push(5);
      const n=i===19?l-19:l+1;
      if(l>=start+20)g.I.push(l-20,n-20,l,n-20,n,l);
    }
  }
  return {first,digit:ids};
}

export function gesture(u,i,name,dt){
  if(!u.fingers)return;
  const q=u.fingers.value;
  const target=({point:1,wave:0,shove:0,talk:.13,down:.29,crossed:.24,lap:.30,
    ear:.52,screen:.43,shot:.57,selfie:.61,tray:.06,table:.14,poles:1,
    sip:.75,cup:.75,shovel:1,rub:.09,boot:.67,bite:.59})[name]??.26;
  const k=1-Math.exp(-dt*16);
  q.setComponent(i,q.getComponent(i)+(target-q.getComponent(i))*k);
  q.setComponent(2+i,q.getComponent(2+i)+((name==='point'?1:0)-q.getComponent(2+i))*k);
}

export const HANDS=`
uniform vec4 fingers;
uniform float bare;
void bend(inout vec2 p,inout vec2 n,vec2 pivot,float angle){
  float c=cos(angle),s=sin(angle);
  mat2 r=mat2(c,s,-s,c);
  p=pivot+r*(p-pivot);
  n=r*n;
}
void fingersAtWrist(inout vec3 q,inout vec3 n,int bone,int digit){
  float side=bone==6?1.:-1.;
  float grip=bone==6?fingers.x:fingers.y;
  float point=bone==6?fingers.z:fingers.w;
  float amount=grip;
  // Work from the tips inward. Shared skin across each knuckle eases
  // into the next joint, even during a change from holding to pointing.
  float t=q.y;
  if(digit==0){
    float a=grip*smoothstep(.33,.81,t);
    bend(q.xz,n.xz,vec2(.35,.13),a*.85);
    bend(q.xy,n.xy,vec2(.41,.37),a*.44);
  }else if(digit<5){
    if(digit==1)amount*=1.-point;
    float l=digit==4?.77:digit==3?.94:digit==1?.93:1.;
    float k=digit==4?.992:digit==3?1.079:digit==1?1.114:1.13;
    float d=(t-k)/l;
    bend(q.yz,n.yz,vec2(k+.62*l,.21),amount*.73*smoothstep(.52,.71,d));
    bend(q.yz,n.yz,vec2(k+.34*l,.093),amount*1.08*smoothstep(.21,.44,d));
    bend(q.yz,n.yz,vec2(k,0.),(amount*1.12-.20)*smoothstep(-.15,.13,d));
    q.x-=.17*amount*smoothstep(-.09,.46,d)*(q.x-.03);
  }
  q*=mix(.103,.096,bare);
  if(bare<.5&&digit<5)q+=n*.0041;
  vec3 dir=normalize(vec3(-side*.006,-.022,-.110));
  vec3 thumb=normalize(vec3(0.,.110,-.022));
  mat3 local=mat3(thumb,dir,side*cross(thumb,dir));
  n=local*n;
  q=vec3(side*.268,1.012,-.515)+local*q;
}`;
