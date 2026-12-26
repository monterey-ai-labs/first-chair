// A single head topology for riders and pedestrians. Local units are decimetres,
// +Z looks forward, Y=0 passes through both eyeballs. Keep details in this
// frame until the last step: world coordinates on the mountain are kilometres.
import {T,mat} from './core.js';
import {NOISE,LIGHT} from './glsl.js';
import {shapeData,complexions} from './portraits.js';

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const source=new Blob([bytes(shapeData)]).stream().pipeThrough(new DecompressionStream('deflate'));
const data=await new Response(source).arrayBuffer();
let offset=0;
function read(type,n){
  const a=new type(data,offset,n);
  offset+=a.byteLength;
  return a;
}
const [count,length]=read(Uint16Array,2),index=read(Uint16Array,length);
const rest=read(Int16Array,count*3),uv=read(Int16Array,count*2),occlusion=read(Uint8Array,count);
const [female,full,flat,age,blink,speech,smile]=Array.from({length:7},()=>read(Int8Array,count*3));
const textures=await Promise.all(complexions.map(async s=>{
  const img=await createImageBitmap(new Blob([bytes(s)],{type:'image/webp'}),{colorSpaceConversion:'none'});
  const t=new T.Texture(img);
  t.flipY=false;
  t.needsUpdate=true;
  return t;
}));
const profiles=new Map();
const attr=(g,name,a,n=3)=>g.setAttribute(name,new T.BufferAttribute(a,n));
function head(f,old,form){
  const key=form+8*(+f+2*(+old));
  if(profiles.has(key))return profiles.get(key);
  const g=new T.BufferGeometry(),socket=new T.SphereGeometry(1,24,16);
  const ns=socket.attributes.position.count,size=count+2*ns;
  const P=new Float32Array(size*3),map=new Float32Array(size*3);
  const expression=new Float32Array(size*3),grin=new Float32Array(size*3);
  const A=[.02,.12,.06,.18,.32,.52,.72,.86][form];
  const B=[.05,.28,.68,.46,.18,.07,.11,.04][form];
  const ratio=f?.94:.04,years=old?.73:0;
  for(let i=0;i<count;i++){
    const j=3*i;
    for(let k=j;k<j+3;k++){
      P[k]=rest[k]*.0001+(female[k]*ratio+full[k]*A+flat[k]*B+age[k]*years)*.004;
      // The two expression fields occupy disjoint parts of the face.
      expression[k]=(blink[k]||speech[k])*.002;
      grin[k]=smile[k]*.002;
    }
    map[j]=uv[2*i]*.0001;
    map[j+1]=uv[2*i+1]*.0001;
    map[j+2]=occlusion[i]/255;
    // Tuck the nape down into the collar, including at full head rotation.
    const neck=map[j]===-.5;
    const nape=T.MathUtils.smoothstep(-P[j+1],.54,1.33)*T.MathUtils.smoothstep(-P[j+2],.03,.64);
    P[j]*=1-.19*nape;
    P[j+2]+=(-.59-P[j+2])*.73*nape;
    // Leave both copies of the split UV seam in the same place.
    // Only the rows below it should extend down inside the neck warmer.
    if(neck){
      const hem=T.MathUtils.smoothstep(-rest[j+1]*.0001,1.22,1.30);
      P[j+1]+=(-1.84-P[j+1])*hem;
      P[j]*=1-.21*hem;
      P[j+2]+=(-.57-P[j+2])*.58*hem;
    }
    if(map[j]<-2){
      if(expression[j+1]>-.02)expression[j+1]=-.048;
      else expression[j+2]-=.026;
    }else if(P[j+2]>.15 && P[j+1]<-.4 && P[j+1]>-.74 && expression[j+1]>-.04){
      expression[j+1]+=.023*(1-T.MathUtils.smoothstep(Math.abs(P[j]),.08,.28));
    }
  }
  const indices=new Uint16Array(length+socket.index.count*2);
  indices.set(index);
  for(let side=0;side<2;side++){
    const first=count+side*ns;
    for(let i=0;i<ns;i++){
      const j=3*(first+i),s=socket.attributes.position.array;
      for(let k=0;k<3;k++)P[j+k]=s[3*i+k]*.153;
      P[j]+=(side?1:-1)*(f?.288:.293);
      map[j]=-3.5;
      map[j+2]=1;
    }
    for(let i=0;i<socket.index.count;i++)indices[length+side*socket.index.count+i]=first+socket.index.array[i];
  }
  socket.dispose();
  g.setIndex(new T.BufferAttribute(indices,1));
  attr(g,'position',P);attr(g,'detail',map);attr(g,'expression',expression);attr(g,'grin',grin);
  g.computeVertexNormals();
  // Blend shading normals too, so the lid crease does not stay on the cornea.
  const pose=P.slice();
  for(let i=0;i<pose.length;i++)pose[i]+=expression[i];
  const other=new T.BufferGeometry();
  other.setIndex(g.index);attr(other,'position',pose);other.computeVertexNormals();
  g.setAttribute('flexNormal',other.attributes.normal);
  profiles.set(key,g);
  return g;
}

const VS=`
in vec3 position,normal,flexNormal,detail,expression,grin;
uniform mat4 projectionMatrix,viewMatrix,bones[20];
uniform vec3 camPos;
uniform float blink,talk;
uniform vec4 shape;
out vec3 wp,nn,h,texel;
void main(){
  vec3 q=position;
  float mouth=smoothstep(.19,.35,abs(q.y));
  float closeEye=clamp(.08+.92*blink+.05*talk,0.,1.);
  float flex=mix(closeEye,min(talk,1.),mouth);
  q+=expression*flex+grin*(shape.w+.25*talk);
  float jaw=1.-smoothstep(-.91,-.18,q.y);
  q.x*=shape.x+shape.y*jaw;
  q.y*=1.+shape.z*jaw;
  h=position;texel=detail;
  mat3 basis=mat3(-1.,0.,0.,0.,.99474,-.10244,0.,-.10244,-.99474);
  mat4 m=bones[3];
  vec3 offset=vec3(0.,1.54346,-.13305)+basis*(vec3(0.,.030,.076)+q*.104);
  vec3 local=mat3(m)*offset;
  wp=local+m[3].xyz;
  nn=mat3(m)*basis*mix(normal,flexNormal,flex);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*((m[3].xyz-camPos)+local),1.);
}`;
const FS=NOISE+LIGHT+`
uniform sampler2D complexion;
uniform vec3 tint,hair,iris,skin;
uniform vec2 gaze;
uniform vec4 room;
uniform float stub,brow,hide,helmet;
in vec3 wp,nn,h,texel;
out vec4 o;
float spot(vec2 p,vec2 r){vec2 v=p/r;return exp(-dot(v,v));}
void main(){
  if(hide>.5)discard;
  vec3 v=normalize(camPos-wp),n=normalize(nn),a=tint;
  float ao=texel.z,rough=.57,spec=.024,wrap=.32;
  vec3 p=vec3(abs(h.x),h.yz);
  float x=p.x,y=p.y,front=smoothstep(-.25,.09,h.z);
  float near=1.-smoothstep(2.,6.,distance(camPos,wp));
  vec3 albedo=texture(complexion,texel.xy).rgb;
  bool eye=texel.x< -3.;
  if(eye){
    vec2 e=vec2(x-brow,y+.021)-gaze*vec2(sign(h.x),1.)*9.5;
    float r=length(e),u=atan(e.y,e.x+.00001);
    float grain=vnoise(vec2(u*20.,r*110.));
    vec3 ring=iris*(.39+.66*grain)*(.8+.28*sin(r*91.));
    ring*=1.-.84*smoothstep(.045,.062,r);
    a=mix(mix(vec3(.002),ring,smoothstep(.023,.032,r)),vec3(.30,.26,.24),smoothstep(.058,.066,r));
    ao=.90-.36*smoothstep(-.046,.018,y)-.23*smoothstep(.048,.116,r);
    rough=.26;spec=.012;wrap=.10;
  }else if(texel.x< -2.){
    a=vec3(.67,.56,.43)*(.72+.28*smoothstep(.0,.16,abs(fract(h.x*12.)-.5)));
    ao=.54;rough=.54;
  }else if(texel.x< -1.){
    a=vec3(.055,.009,.006);ao=.3;spec=.004;
  }else{
    if(texel.x>=0.)a=pow(albedo,vec3(2.2))*tint;
    else a=skin*.48;
    float neck=smoothstep(.74,1.1,-y)*smoothstep(.05,.34,-h.z);
    a=mix(a,skin*.48,neck);
    float cheeks=spot(p.xy-vec2(.45,-.26),vec2(.21,.21));
    float nose=spot(p.xy-vec2(.0,-.42),vec2(.17,.105));
    a*=1.+vec3(.035,-.19,-.14)*(cheeks+nose)*front;
    // Short strokes fan out along a tapered arch. Shadows stay on the skin.
    float t=clamp((x-.092)/.46,0.,1.);
    float arc=.151+.057*sin(t*3.65)+.007*(brow-.29)*260.;
    float grain=vnoise(vec2(x*258.-y*110.,y*62.+x*23.));
    float b=(1.-smoothstep(.016,.067,abs(y-arc)+.034*t+.029*(grain-.5)))*
       smoothstep(.063,.149,x)*(1.-smoothstep(.43,.557,x))*front;
    a=mix(a,min(a*.18,hair*.44+.004),b*(1.-.17*grain));
    float philtrum=spot(p.xy-vec2(.116,-.55),vec2(.105,.052));
    float beard=(1.-smoothstep(-.47,-.19,y+.37*x-.14*sin(5.*x)))*
      smoothstep(.12,.38,x)+smoothstep(.0,.14,-y-.70)+.86*philtrum;
    float stubble=vn3(h*131.+vec3(0.,0.,17.));
    a=mix(a,min(a*.42,hair*.45+.008),clamp(beard,0.,1.)*stub*front*(.32+.68*stubble));
    float crease=spot(vec2(x-brow,(y-.031)+1.666*(x-brow)*(x-brow)),vec2(.121,.014))*front;
    a*=1.-.53*crease;
    // Taper the hairline above the nape and follow the temples below
    // a hat. Leave the helix of each ear uncovered.
    float roots=.68*vn3(h*155.)+.32*vn3(h*43.);
    float nape=smoothstep(.86,1.25,-h.z)*smoothstep(-.72,-.48,y+roots*.11);
    float temple=smoothstep(.55,.67,x)*smoothstep(-.13,.05,-h.z)
      *(1.-smoothstep(.72,.84,x))*smoothstep(-.06,.13,y+roots*.09);
    float fringe=smoothstep(.417,.57,y+roots*.089-.14*x);
    float scalp=max(nape,max(temple,fringe))*(.73+.23*roots);
    a=mix(a,hair*(.34+.93*roots),scalp);
    float lip=spot(p.xy-vec2(.0,-.628),vec2(.24,.081))*front;
    rough-=.14*lip+.09*nose;
    if(near>0.){
      vec3 g=vec3(vn3(h*106.),vn3(h*103.+9.),vn3(h*108.+21.))-.5;
      n=normalize(n+g*.075*near);
      a*=1.+near*(.075*(vn3(h*49.)-.5)+.11*(vn3(h*12.)-.5));
    }
  }
  float s=shadow(wp,n,wp.y-3.);
  if(eye)s*=ao*ao*.62;
  if(texel.x< -2.&&!eye)s*=.14;
  float cover=helmet*smoothstep(-.61,.43,y);
  ao*=1.-.43*cover;
  s*=1.-.83*cover;
  float inside=room.x;
  vec3 c=lit(a,n,v,rough,spec,s*(1.-inside*.94),ao*mix(1.,room.z,inside),wrap);
  vec3 warm=vec3(1.,.72,.49);
  c+=a*warm*room.y*inside*ao*(.87+.35*n.y);
  // Snow bounce under the helmet, strongest out of direct sun.
  float bounce=1.-s*max(0.,dot(n,sunDir));
  c+=a*ao*amb(vec3(0.,-1.,0.))*bounce*(1.-inside)*.53;
  if(eye){
    vec3 r=reflect(-v,n);
    float gleam=pow(max(dot(r,normalize(vec3(-.45,.56,.19)+v)),0.),310.);
    c=c*(.34+.80*ao)+vec3(1.25,1.38,1.51)*gleam;
    vec2 shine=vec2(h.x-sign(h.x)*brow+.020,y+.006)-gaze*9.5;
    c+=.94*spot(shine,vec2(.008,.007))+.16*spot(shine+.012,vec2(.016,.004));
    c+=.042*skyAt(r,2.)*smoothstep(.06,.58,r.y);
  }else{
    float diffuse=dot(sunDir,n);
    c+=a*sunCol*vec3(.041,.011,.006)*s*(1.-inside)*ao*(1.-smoothstep(.0,.47,abs(diffuse)));
    c*=mix(.34,1.,smoothstep(.0,.8,ao));
  }
  o=vec4(air(c,wp),1.);
}`;

// Share shape buffers and texture storage across the resort. Uniforms remain
// per actor, including the same hand-off from outdoor to indoor lighting.
export function attachFace(actor,kit){
  const u=actor.u,seed=kit.seed??2,f=!!kit.f,old=!!kit.old;
  const rand=n=>{const x=Math.sin((seed+n)*93.741)*43758.5;return x-Math.floor(x)};
  const skin=kit.skin,dark=skin[0]<.29;
  const form=dark?5+Math.floor(rand(6)*3):Math.floor(rand(6)*6);
  const tex=old?3:dark?2:f?1:0;
  const base=[[.72,.445,.31],[.78,.525,.42],[.121,.060,.034],[.72,.465,.31]][tex];
  const irises=[[.127,.063,.027],[.059,.031,.017],[.069,.114,.139],[.105,.114,.067]];
  const range=(n,r)=>(rand(n)-.5)*r;
  const uniforms={
    bones:u.bones,talk:u.talk,blink:u.blink,room:u.room,gaze:u.gaze,hide:u.hide||{value:0},
    complexion:{value:textures[tex]},tint:{value:new T.Vector3(...skin.map((v,i)=>v/base[i]*.81))},
    skin:{value:new T.Vector3(...skin)},stub:{value:kit.stub||0},hair:{value:new T.Vector3(...kit.hair)},brow:{value:f?.288:.293},
    iris:{value:new T.Vector3(...irises[Math.floor(rand(7)*(dark?2:4))])},
    shape:{value:new T.Vector4(1+range(1,.075),range(2,.135),range(3,.107),.12+.47*rand(4))},
    helmet:{value:kit.wear.includes('helmet')?1:0}
  };
  const face=new T.Mesh(head(f,old,form),mat(VS,FS,uniforms));
  face.frustumCulled=false;
  actor.mesh.add(face);
  actor.mesh.material.addEventListener('dispose',()=>face.material.dispose());
  return face;
}

// The same ski outfit keeps its identity on the hill and on foot.
export function riderLook(kit){
  if(kit.way?.rival)return {seed:4.1,skin:[.52,.355,.265],hair:[.075,.040,.020],
    f:true,stub:0,wear:['helmet','up','face','long','gaiter']};
  const i=kit.way?.seed||0;
  const skin=[[.52,.355,.265],[.21,.11,.078],[.43,.266,.172],[.34,.204,.145],[.59,.392,.29]];
  const f=i>0&&Math.sin(i*53.5)<0;
  return {seed:i||2,skin:skin[Math.round(i*17)%skin.length],hair:[.075,.04,.02],
          f,stub:f?0:i===0?.35:.12+.34*Math.abs(Math.sin(i)),wear:['helmet','up','face','gaiter']};
}
