import {HANDS,addHands,gesture} from './hands.js';
import {FIT,TAILOR,tailoring,addCollar} from './clothing.js';
// Bodies that stand, walk, sit, talk and hold things. The clothes are the skier's; heads, hats and hair come in kinds that can be put on and taken off.
import {attachFace} from './faces.js';
import {small,lite} from './data.js';import {T,U,mat,scene,shade} from './core.js';import {NOISE,LIGHT} from './glsl.js';import {snow,clamp,mix,sst} from './data.js';
import {Figure,sleeve,add,sub,mul,dot,cross,len,nrm,lerp,turn,gear,REST,frame,B} from './skier.js';
const NB=20,geo=[];export const ON={helmet:1,goggles:2,up:3,face:4,buff:5,beanie:6,pom:7,short:8,long:9,shades:10,pack:11,skis:12,poles:13,gaiter:14};
const inflate=async u=>{const d=new DataView(u.buffer,u.byteOffset),parts=[];let p=8,W=0,H=0;while(p<u.length){const n=d.getUint32(p),t=d.getUint32(p+4);if(t===0x49484452){W=d.getUint32(p+8);H=d.getUint32(p+12)}else if(t===0x49444154)parts.push(u.subarray(p+8,p+8+n));p+=12+n}const r=new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),o=new Uint8Array(W*H);for(let j=0;j<H;j++)o.set(r.subarray(j*(W+1)+1,(j+1)*(W+1)),j*W);const n=new DataView(o.buffer).getUint32(0,true);return o.slice(4,4+n)};
export async function load(){const r=await fetch('data/people.png');if(!r.ok)throw new Error('people '+r.status);const u=await inflate(new Uint8Array(await r.arrayBuffer())),dv=new DataView(u.buffer);let o=0;const close=gear(),far=gear();
  addCollar(close);addCollar(far);const hands=addHands(close);
  for(let l=0;l<3;l++){const g=l===2?far:close;const n=dv.getUint32(o,true),f=dv.getUint32(o+4,true);o+=8;const s=k=>{const q=u.slice(o,o+k);o+=k;return q};const p=new Int16Array(s(n*6).buffer),nn=new Int8Array(s(n*3).buffer),X0=s(n*4),b0=s(n*4),w0=s(n*4),ix=new Uint32Array(s(f*12).buffer),k=n+g.P.length/3,A=new Float32Array(k*3),N=new Float32Array(k*3),X=new Uint8Array(k*4),BI=new Uint8Array(k*4),W=new Uint8Array(k*4);
    for(let i=0;i<n*3;i++){A[i]=p[i]/16000;N[i]=nn[i]/127}X.set(X0);BI.set(b0);W.set(w0);A.set(g.P,n*3);N.set(g.N,n*3);for(let i=n;i<k;i++){const b=g.BO[i-n];X[i*4]=g.C[i-n];X[i*4+1]=g.AO[i-n]*255;BI[i*4]=b;if(b===3)BI[i*4+3]=ON.gaiter;
      else if(b<16)X[i*4+2]=hands.digit[i-n-hands.first];
      else BI[i*4+3]=b<18?ON.skis:ON.poles;W[i*4]=255}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(A,3));G.setAttribute('normal',new T.BufferAttribute(N,3));G.setAttribute('info',new T.BufferAttribute(X,4));G.setAttribute('bi',new T.BufferAttribute(BI,4));G.setAttribute('bw',new T.BufferAttribute(W,4,true));const I=new Uint32Array(ix.length+g.I.length);let end=0;
    for(let i=0;i<ix.length;i+=3){
      if(BI[ix[i]*4+3]===ON.gaiter||(l<2&&X[ix[i]*4]===4))continue;
      I[end++]=ix[i];I[end++]=ix[i+1];I[end++]=ix[i+2];
    }
    for(const i of g.I)I[end++]=i+n;
    G.setIndex(new T.BufferAttribute(I.subarray(0,end),1));G.boundingSphere=new T.Sphere(new T.Vector3(),1e6);geo.push(G)}}
export const loaded=()=>geo.length===3;
const DOWN='vec3(0.,-.99474,.10244)',FWD='vec3(0.,-.10244,-.99474)',JP='vec3(0.,1.54346,-.13305)';
const VS=FIT+HANDS+`in vec3 position,normal;in vec4 info,bw,bi;uniform mat4 projectionMatrix,viewMatrix;uniform mat4 bones[${NB}];uniform int on;uniform float detailed;out vec3 wp,nn,rp,rn,hp;flat out float mt;out vec3 ex;
mat4 mixArm(int hand,float y){
  float t=smoothstep(-.43,.25,y);
  return bones[hand-1]*(1.-t)+bones[hand]*t;
}
void main(){int gr=int(bi.w+.5);if(((on>>gr)&1)==0 || (gr==4 && detailed>.5)){gl_Position=vec4(2.,2.,2.,1.);return;}ivec3 b=ivec3(bi.xyz+.5);mat4 m=bones[b.x]*bw.x+bones[b.y]*bw.y+bones[b.z]*bw.z;vec3 q=fitGear(position,info.x);hp=q-${JP};hp=vec3(hp.x,-dot(hp,${DOWN}),dot(hp,${FWD}));
  if(gr==8||gr==9){
    float top=smoothstep(.018,.145,hp.y);
    q.y-=top*(gr==8?.026:.017);
    q.x*=1.-top*.065;
    q.z-=top*.006;
    float part=hp.x+build.z*.031;
    q.y-=.016*smoothstep(.123,.195,hp.y);
    if(gr==9&&(on&64)!=0){
      q.x*=1.-.10*smoothstep(.0,.074,hp.y);
      q.z+=.01*smoothstep(.05,.112,hp.z);
    }
    if(gr==8){
      q.y+=.019*smoothstep(.04,.102,hp.z)*(1.-top);
      q.x+=top*build.z*.012;
      q.z+=smoothstep(.058,.104,hp.z)*(.009+.004*build.z);
      q.x*=.968;
      q.y+=.012*smoothstep(.0,.061,hp.y)*(1.-smoothstep(.061,.095,hp.y));
    }else{
      q.y-=.008*exp(-abs(part)*160.)*top;
      q.x+=.005*build.z*top;
    }
    if(gr==9){
      float fall=1.-smoothstep(-.145,.074,hp.y);
      q.x+=.005*sin(hp.y*53.+hp.x*49.)*fall;
      q.z+=.009*fall*sin(hp.y*43.+hp.x*64.);
    }
  }
  if(gr==6||gr==7){q.x*=.954;q.y-=.013*smoothstep(.052,.135,hp.y);}
  if(gr==14)m=collarPose(bones[2],bones[3],q.y);
  vec3 norm=normal;
  if(gr==2||gr==3)q=goggles(position,norm,gr==3,gr==3);
  if(info.x==27.){
    fingersAtWrist(q,norm,b.x,int(info.z+.5));
    m=mixArm(b.x,position.y);
  }
  wp=(m*vec4(q,1.)).xyz;nn=mat3(m)*norm;rp=position;rn=normal;mt=info.x;ex=vec3(mix(1.,info.y/255.,.85),info.zw/255.);EYE}`;const VE=VS.replace('EYE','gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-camPos),1.);').replace('uniform int on;','uniform int on;uniform vec3 camPos;'),VD=VS.replace('EYE','gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);');
const FS=NOISE+LIGHT+TAILOR+`uniform vec3 c0,c1,c2,c3,skin,hair;uniform float bare,apron;uniform vec4 room;in vec3 wp,nn,rp,rn,hp;flat in float mt;in vec3 ex;out vec4 o;
void main(){float k=floor(mt+.5);vec3 n=normalize(nn),v=normalize(camPos-wp),a=c0;float ro=.74,f0=.035,wr=.12,d=distance(wp,camPos),ao=ex.x,sss=0.;float fine=1.-smoothstep(3.,9.,d);
  if(k==0.){
    shell(a,ro,rp,rn,c1,fine,step(.5,fract(c1.g*37.)));
    if(apron>.5&&rn.z<-.05&&abs(rp.x)<.17&&rp.y<1.24&&rp.y>.5){a=c1;ro=.9;}
  }
  else if(k==2.){a=c2;ro=.82;f0=.03;pants(a,rp,rn,fine);if(apron>.5&&rn.z<.2&&rp.y>.62&&rp.y<.95)a=c1*.96;}
  else if(k==3.){a=mix(vec3(.028),vec3(.055),step(.17,rp.y));if(rp.y>.10&&rp.y<.30&&fract(rp.y*17.)<.28)a=vec3(.20);ro=.42;f0=.05;wr=0.;}
  else if(k==4.){a=vec3(.024,.023,.022);ro=.7;}
  else if(k==5.){a=c3;ro=.44;f0=.045;wr=0.;}
  else if(k==6.){a=vec3(.02);ro=.6;}
  else if(k==7.||k==25.){ro=.06;f0=.30;a=vec3(.02,.014,.01);wr=0.;}
  else if(k==8.){a=c1;ro=.92;a*=.85+.15*sin(rp.y*900.)*fine;}
  else if(k==10.){float z=rp.z;a=mix(vec3(.03),c1*.8+.02,smoothstep(.0,.01,sin(z*9.+rp.x*22.)-.72));if(abs(z)>.62)a=mix(a,c0*.7,.7);ro=.30;f0=.045;wr=0.;}
  else if(k==11.){a=vec3(.05);ro=.3;f0=.3;wr=0.;}else if(k==12.){a=vec3(.06);ro=.35;f0=.06;wr=0.;}else if(k==13.){a=vec3(.08);ro=.25;f0=.2;wr=0.;if(rp.y>-.35&&rp.y<-.12)a=c3*.8;}else if(k==14.||k==15.){a=vec3(.03);ro=.7;}
  // The distant model has only a few pixels across the entire face.
  else if(k==20.||k==21.){a=skin*mix(1.,.21,max(ex.z,step(20.5,k)));ro=.62;wr=.28;}
  else if(k==22.){
    float crown=smoothstep(.01,.134,hp.y);
    float arc=atan(hp.x,hp.z+.008)+crown*.37+.041*sin(36.*hp.y+hp.x*35.)+.007*vn3(hp*92.);
    vec2 uv=vec2(arc*63.,hp.y*23.);
    float lock=vnoise(uv*.43),strand=vnoise(uv*2.85+lock*.72);
    float glint=pow(max(0.,.92-abs(hp.y-.106)*6.),3.);
    a=hair*(.26+.49*lock+.55*strand)*(.71+.32*glint);
    a*=.72+.28*smoothstep(.018,.085,hp.y);
    n=normalize(n+vec3(strand-.5,0.,lock-.5)*.34*fine);
    ro=.66;f0=.014;wr=.24;
  }
  else if(k==23.){float an=atan(hp.x,hp.z);float kn=sin(an*92.)*sin(rp.y*620.);a=c1*(.80+.26*kn*fine);if(hp.y>.068&&hp.y<.082)a=mix(a,c0*.8+.05,.8);ro=.95;}
  else if(k==24.){a=c1*(.6+.7*vn3(rp*260.));ro=.98;wr=.3;}
  else if(k==26.){a=mix(vec3(.035,.037,.04),c3*.6+.01,step(.255,rp.z));ro=.8;a*=1.-.5*smoothstep(.004,.002,abs(rp.y-1.12));}
  else if(k==27.){
    if(ex.y*255.>4.5){
      a=vec3(.019,.021,.025)*(.9+.19*cos(atan(rp.x,rp.z)*52.));
      ro=.86;
    }else if(bare>.5){
      a=skin*vec3(.82,.77,.73);
      a*=1.+.11*(vn3(rp*22.)-.5);
      a*=mix(vec3(1.),vec3(1.18,.84,.76),smoothstep(1.35,1.9,rp.y));
      ro=.58;wr=.30;sss=1.;
    }else{
      a=mix(vec3(.018,.020,.024),vec3(.052,.049,.046),smoothstep(.03,.32,rp.z));
      a*=1.-.46*band(rp.y,.49,.025);
      a+=vec3(.065)*band(rp.y,.39,.011);
      ro=.61;
    }
  }
  if(k>=4.&&k<=8.)trimGear(a,ro,k,rp,rn,c3,fine);
  if(k<5.||k==8.||k==26.){vec3 q=rp*900.;float w=sin(q.x+q.y*.4)*sin(q.y-q.z*.4)*fine*(1.-smoothstep(1.4,3.4,d));a*=1.+.10*w;vec3 g=vec3(vn3(rp*46.)-.5,vn3(rp*46.+9.)-.5,vn3(rp*46.+21.)-.5);n=normalize(n+g*.072*fine);}
  if(room.x<.5&&(k<4.||k==10.)){float dg=vn3(rp*83.)*.49+vn3(rp*21.)*.51,sn=k==10.?smoothstep(.62,.82,vn3(rp*vec3(40.,1.,9.))*.8+vn3(rp*70.)*.2+.05):smoothstep(.81,.99,dg+max(.40-rp.y,0.)*.29)*(.06+.31*(1.-smoothstep(.25,.62,rp.y)));a=mix(a,vec3(.85,.89,.93),sn);ro=mix(ro,.9,sn);}
  float s=shadow(wp,n,wp.y-3.);vec3 c=lit(a,n,v,ro,f0,s,ao*mix(1.,room.z,room.x),wr);
  if(room.x>.5)c+=a*(vec3(1.,.70,.42)*room.y*(.55+.45*n.y)+vec3(1.,.72,.46)*room.y*.35)*ao+f0*vec3(1.,.72,.45)*room.y*pow(max(0.,dot(reflect(-v,n),normalize(vec3(.3,1.,.2)))),mix(60.,6.,ro))*3.;
  if(sss>.5){float nl=dot(n,sunDir);c+=sunCol*s*skin*vec3(.16,.05,.03)*smoothstep(-.35,.10,nl)*smoothstep(.45,.05,nl)*.35;}
  if(k==7.||k==25.){vec3 r=reflect(-v,n);float F=.30+.7*pow(1.-max(dot(n,v),0.),4.);vec3 e=r.y<.02?mix(amb(vec3(0.,-1.,0.)),skyAt(r,2.),smoothstep(-.1,.05,r.y)):skyAt(r,2.);e*=mix(1.,.25,room.x);c=mix(vec3(.02),e*(k==25.?vec3(.5):mix(vec3(1.25,.62,.22),vec3(.35,.7,1.2),clamp(n.y*1.2+.45+n.x*.3,0.,1.))),F)+sunCol*s*pow(max(dot(r,sunDir),0.),260.)*3.;}
  if(k<5.||k==8.||k==23.||k==24.||k==22.){float rim=pow(1.-max(dot(n,v),0.),3.);c+=a*rim*ao*(amb(n)*.5*mix(1.,.3,room.x)+sunCol*s*.06*max(0.,dot(-v,sunDir)));}
  o=vec4(air(c,wp),1.);}`;
const SKIN=[[.56,.385,.30],[.49,.32,.235],[.60,.43,.35],[.34,.205,.14],[.19,.108,.072],[.43,.28,.195],[.52,.355,.265],[.115,.066,.047]],HAIR=[[.030,.018,.012],[.075,.040,.020],[.012,.010,.010],[.22,.13,.055],[.34,.31,.28],[.14,.050,.020],[.050,.028,.016]];
const JK=[[.34,.045,.030],[.022,.095,.20],[.42,.30,.045],[.028,.029,.033],[.045,.14,.10],[.36,.10,.17],[.50,.49,.46],[.085,.050,.13],[.50,.17,.035],[.06,.20,.23],[.11,.105,.085],[.028,.05,.095],[.30,.42,.10],[.16,.028,.045]],PT=[[.022,.023,.026],[.040,.042,.048],[.15,.12,.085],[.024,.045,.095],[.36,.36,.35],[.085,.090,.060],[.24,.085,.028],[.020,.021,.023]],HM=[[.024,.024,.026],[.42,.42,.41],[.06,.07,.08],[.20,.035,.03],[.03,.10,.15],[.024,.024,.026]];
// somebody of his own: k is any number. o.sex, o.age, o.staff
export function look(k,o={}){const r=n=>{const x=Math.sin(k*127.1+n*311.7)*43758.5453;return x-Math.floor(x)},pick=(a,n)=>a[Math.floor(r(n)*a.length)];const f=(o.sex||(r(1)<.45?'f':'m'))==='f',old=o.old;const kit={f,old,indoor:o.indoor,skin:pick(SKIN,2),hair:old?[.40,.385,.36]:pick(HAIR,3),c0:pick(JK,4),c1:pick(JK,5).map(v=>v*.7+.01),c2:pick(PT,6),c3:pick(HM,7),size:(f?.93:1)+(r(8)-.5)*.07,stub:f?0:r(9)<.45?.25+r(10)*.75:.05,wide:(f?.924:1.02)+(r(11)-.5)*.09,seed:r(12)*50};if(kit.skin[0]<.4&&!old)kit.hair=HAIR[2];
  const h=r(13);kit.wear=o.indoor?(h<.30?['beanie']:h<.42?['helmet','up']:[]):h<.60?['helmet',r(14)<.55?'goggles':'up']:h<.88?['beanie']:['helmet','up'];if(kit.wear.includes('beanie')&&r(15)<.5)kit.wear.push('pom');const gog=kit.wear.includes('goggles');kit.wear.push('face');if(!gog&&r(16)<(o.indoor?.06:.55))kit.wear.push('shades');if(f?r(17)<.75:r(17)<.1)kit.wear.push('long');else if(!kit.wear.includes('beanie')&&!kit.wear.includes('helmet')&&r(18)>(old?.64:.45))kit.wear.push('short');kit.wear.push('gaiter');if(!o.indoor&&r(19)<.22)kit.wear.push('pack');return kit}
export const bitsOf=w=>w.reduce((a,b)=>a|1<<ON[b],1);
export class Person{constructor(kit){this.kit=kit;this.m=new Float32Array(NB*16);const v=c=>({value:new T.Vector3(...c)}),u=this.u={build:{value:tailoring(kit)},bones:{value:this.m},c0:v(kit.c0),c1:v(kit.c1),c2:v(kit.c2),c3:v(kit.c3),skin:v(kit.skin),hair:v(kit.hair),on:{value:1},fingers:{value:new T.Vector4(.22,.22,0,0)},bare:{value:kit.indoor||kit.apron?1:0},detailed:{value:kit.wear.includes("face")?1:0},talk:{value:0},blink:{value:0},stub:{value:kit.stub||0},apron:{value:kit.apron?1:0},gaze:{value:new T.Vector2()},room:{value:new T.Vector4(0,1,.3,0)},dust:{value:.2}};
    this.mesh=new T.Mesh(geo[small?2:1],mat(VE,FS,u,{side:T.DoubleSide}));this.sh=new T.Mesh(geo[2],mat(VD,'out vec4 o;void main(){o=vec4(1.);}',{...u,detailed:{value:0}},{side:T.DoubleSide}));for(const m of[this.mesh,this.sh])m.frustumCulled=false;this.sh.layers.set(1);this.sh.layers.enable(2);scene.add(this.mesh);shade.add(this.sh);this.P={};this.a={};
    if(kit.wear.includes('face'))this.portrait=attachFace(this,kit);
    this.wear(kit.wear);this.bt=2+Math.random()*3}
  wear(w){
    this.base=bitsOf(w);
    if(this.portrait)this.portrait.visible=this.l!==2&&w.includes('face');
    this.gear(!!this.sk,!!this.sk);
  }
  show(v){this.mesh.visible=v;this.sh.visible=v&&this.near!==false}
  gear(skis,poles){this.u.on.value=this.base|(skis?1<<ON.skis:0)|(poles?1<<ON.poles:0)}
  lod(d){const l=small?d<(lite?3.2:6.5)?1:2:d<6.5?0:d<19?1:2;if(this.l!==l){this.l=l;
    if(this.portrait){
      this.u.detailed.value=l===2?0:1;
      this.portrait.visible=l!==2&&!!(this.base&(1<<ON.face));
    }
    this.mesh.geometry=geo[l];this.sh.geometry=geo[small?2:Math.max(l,1)]}this.near=d<(small?30:90)}
  tumble(s,p,how){this.gear(this.sk,this.sk);Figure.prototype.tumble.call(this,s,p,how)}fall(dt,h){Figure.prototype.fall.call(this,dt,h)}
  face(dt,o){this.bt-=dt;if(this.bt<0)this.bt=2+Math.random()*4;const b=this.bt<.19?sst(0,.125,this.bt)*(1-sst(.125,.19,this.bt)):0;this.u.blink.value=b;this.u.talk.value+=((o||0)-this.u.talk.value)*Math.min(1,dt*22);const a=this.a;a.gt=(a.gt||0)-dt;if(a.gt<0){a.gt=.4+Math.random()*1.8;a.gx=(Math.random()-.5)*.004;a.gy=(Math.random()-.5)*.0016}const g=this.u.gaze.value;g.x+=((a.gx||0)-g.x)*Math.min(1,dt*18);g.y+=((a.gy||0)-g.y)*Math.min(1,dt*18)}
}
for(const n of['put','mx','bone','ik','lag'])Person.prototype[n]=Figure.prototype[n];
// ---------- the bones from a few things one can think about: where the hips are, which way the chest leans, where hands and feet go
// H: {hip, pu, pb, cu, cb, gaze, feet:[{c,F,U,a}], hands:[{p,h,out}], poles:[dir|null]}
export function rig(f,H,size=1){const P=f.P,pr=nrm(cross(H.pu,H.pb)),cr=nrm(cross(H.cu,H.cb));const pR=mul(pr,1),cR=mul(cr,1),su=nrm(lerp(H.pu,H.cu,.5));P.pelvis=H.hip;P.spine=add(H.hip,H.pu,.14);P.chest=add(P.spine,su,.18);P.neck=add(P.chest,H.cu,.216);
  const gz=nrm(H.gaze),h0=nrm(add(lerp(H.cu,[0,1,0],.8),H.tiltv||[0,0,0])),hr=nrm(cross(gz,h0)),hu=nrm(cross(hr,gz));P.top=add(add(P.neck,hu,.325),gz,.022);f.bone('pelvis',P.pelvis,P.spine,H.pb);f.bone('spine',P.spine,P.chest,nrm(lerp(H.pb,H.cb,.5)));f.bone('chest',P.chest,P.neck,H.cb);f.put(B.head,P.neck,frame(sub(P.top,P.neck),mul(gz,-1)),REST.head);
  H.feet.forEach((q,i)=>{const s='RL'[i],sd=i?-1:1,U_=q.U,F=q.F,R=nrm(cross(F,U_)),an=add(add(q.c,U_,q.a??.125),F,-.012),hp=add(add(H.hip,pR,sd*.095),H.pu,-.03),kn=f.ik(hp,an,.42,.407,nrm(q.kn||add(add(F,U_,.12),R,sd*.10)));P['hip'+s]=hp;P['knee'+s]=kn;P['ankle'+s]=an;const bk=mul(F,-1);f.bone('thigh'+s,hp,kn,bk);f.bone('shin'+s,kn,an,bk);f.bone('foot'+s,an,add(an,add(mul(F,.182),U_,-.075)),U_);f.put(16+i,q.c,[R,U_,bk]);P['ski'+s]={c:q.c,F,U:U_,R,sd}});
  H.hands.forEach((q,i)=>{const s='RL'[i],sd=i?-1:1,sh=add(add(P.neck,cR,sd*.185),H.cu,-.065);let h=q.p;
    // The skis swing independently on the lift. Rest each glove on its
    // own knee even when the rider leans forward before getting off.
    if(q.lap){
      const clearance=.088-.11*q.h[1];
      h[1]=Math.max(h[1],P['knee'+s][1]+clearance);
    }
    const d=sub(h,sh),D=len(d);if(D>.565)h=add(sh,d,.565/D);const el=f.ik(sh,h,.305,.281,nrm(q.el||add(add(mul(cR,sd*.8),H.cu,-.75),H.cb,.45)));P['sh'+s]=sh;P['el'+s]=el;P['wr'+s]=h;const bf=mul(H.cb,-1),hd=sleeve(f,s,sh,el,h,nrm(q.h||sub(h,el)),q.palm);const ph=add(add(h,hd,.075),bf,.03);P['hand'+s]=ph;P['hd'+s]=hd;const pd=nrm(H.poles?.[i]||[0,-1,0]),px=nrm(cross(pd,Math.abs(pd[1])>.95?cR:[0,1,0])),up=mul(pd,-1),pz=nrm(cross(px,up));f.put(18+i,ph,[px,up,pz])});
  if(size!==1){const m=f.m,o=H.root||H.hip;for(let b=0;b<NB;b++){const e=b*16;for(let c=0;c<3;c++){for(const r of[0,4,8])m[e+r+c]*=size;m[e+12+c]=o[c]+(m[e+12+c]-o[c])*size}}}return P}
const Y=[0,1,0],yaw2=a=>[-Math.sin(a),0,-Math.cos(a)],right=a=>[Math.cos(a),0,-Math.sin(a)];
const ez=(o,k,v,w,dt)=>{const d='_'+k,x=o[k]??v,q=o[d]||0,f=1+2*dt*w,h=dt*w*w,z=1/(f+dt*h);o[k]=(f*x+dt*q+dt*h*v)*z;o[d]=(q+h*(v-x))*z;return o[k]};
// ---------- how he holds himself. s: {p:[x,y,z] floor under him, yaw, v: how fast he walks, sit: height of the seat or 0, skis, hands: what they do, look: a spot he looks at, say 0..1, seated kinds, floor(x,z)}
export function hold(f,s,dt){const a=f.a,K=f.kit||{},sd0=K.seed||0,t=(a.t=(a.t||sd0)+dt),F=yaw2(s.yaw),Rr=right(s.yaw),v=s.v||0,sit=s.sit||0,say=s.say||0;ez(a,'sv',v,9,dt);const w=clamp(a.sv/.5,0,1),sz=(K.size||1);const fl=s.floor||((x,z)=>s.p[1]);
  if(f.u.chair){
    f.u.chair.value=s.kind==='chair'?1:0;
    const cycle=(t+(f.Y.seed||0))%4.3;
    f.u.blink.value=sst(0,.06,cycle)*(1-sst(.06,.18,cycle));
  }
  // weight wanders from one leg to the other
  a.wt=(a.wt??0)-dt;if(a.wt<0){a.wt=3+Math.random()*7;a.side=(Math.random()-.5)*2}ez(a,'sh',(1-w)*(a.side||0),1.6,dt);const br=Math.sin(t*1.45)*.5+.5;
  const T_=1.06-.10*Math.min(2.5,a.sv)*.6;a.ph=((a.ph||0)+dt*(a.sv>.05?1/Math.max(.62,T_):0))%1;const st=.60,S=a.sv*Math.max(.62,T_)*st*.5,run=clamp((a.sv-2)/1.4,0,1);
  const wd=s.skis?.115:.10+.02*(1-w);const an=s.skis?.178:.125;let feet;
  const P0=s.p,hipSit=sit?sit+.115:0;
  if(sit&&s.kind==='chair'){ // on the lift: skis hang below
    const sw=Math.sin(t*.9)*.05;feet=[1,-1].map((sd,i)=>{const o=i?-.03+sw*.6:.03-sw,k=add(add(add(P0,Rr,sd*.13),F,.42+o),Y,-.30+.02*sd);const Fd=nrm(add(F,Y,.10+o*1.4+(s.tips||0)));return{c:k,F:Fd,U:nrm(cross(nrm(cross(Fd,Y)),Fd)),a:.178,kn:add(F,Y,1.2)}})}
  else if(sit&&s.kind==='snow'){feet=[1,-1].map((sd,i)=>({c:(q=>[q[0],fl(q[0],q[2])+.01,q[2]])(add(add(P0,Rr,sd*.24),F,.62)),F:nrm(add(mul(Rr,.75),F,.35)),U:Y,a:.125,kn:add(Y,F,.3)}))}
  else if(sit)feet=[1,-1].map((sd,i)=>{const o=.36+(i?.06:0)*Math.sin(sd0)+.0,c=add(add(P0,Rr,sd*(.13+.03*Math.sin(sd0*3))),F,o);return{c:[c[0],fl(c[0],c[2]),c[2]],F:nrm(add(F,Rr,sd*.14)),U:Y,kn:add(F,Y,.9)}});
  else feet=[1,-1].map((sd,i)=>{const c=(a.ph+i*.5)%1;let x,y=0,p=0;if(c<st){const u=c/st;x=mix(S,-S,u);p=u<.18?(.18-u)*1.5*w:u>.72?-(u-.72)*1.6*w:0}else{const u=(c-st)/(1-st);x=mix(-S,S,u*u*(3-2*u));y=Math.sin(u*Math.PI)*(.075+.10*run)*w;p=mix(-.45,.27,u)*w}
    const sp=(1-w)*(i?.045:-.02)*(s.skis?0:1);let q=add(add(P0,F,x*w+sp),Rr,sd*(wd+(1-w)*(s.skis?0:.035)));const Fd=nrm(add(F,Rr,sd*(s.skis?0:.20)));const n0=fl(q[0]+Fd[0]*.12,q[2]+Fd[2]*.12),n1=fl(q[0]-Fd[0]*.12,q[2]-Fd[2]*.12),yy=fl(q[0],q[2]);let G=nrm([Fd[0],(n0-n1)/.24+p,Fd[2]]);const rt=nrm(cross(G,Y));q=[q[0],yy+y+Math.abs(p)*.05,q[2]];return{c:q,F:G,U:nrm(cross(rt,G)),a:an}});
  const lean=sit?(s.kind==='chair'?-.10:s.kind==='snow'?-.16:(s.hunch??.06)):.03+a.sv*.045+run*.12;
  // hips
  const lo=Math.min(feet[0].c[1],feet[1].c[1]);let hip;if(sit)hip=add(add([P0[0],P0[1],P0[2]],Y,hipSit),F,s.kind==='chair'?-.02:.02);else{const bob=w*(.018*Math.cos(a.ph*12.566+.9)-.012-.03*run);hip=add(add([P0[0],Math.max(lo,P0[1]-.12),P0[2]],Y,(s.skis?1.012:.962)-(1-w)*.006-w*.022-Math.abs(a.sh)*.012+bob+(s.dip||0)),Rr,a.sh*.030+Math.sin(a.ph*6.283)*-.018*w)}
  const tw=w*Math.sin(a.ph*6.283)*.10;ez(a,'say',say,10,dt);ez(a,'tw',(s.turn||0),4,dt);
  const pF=nrm(turn(F,Y,-tw)),pu=nrm(turn(turn(Y,Rr,-lean*(sit?1:.5)),F,sit?0:a.sh*.045)),cy=tw*1.2+a.tw+Math.sin(t*.7)*.02+a.say*Math.sin(t*2.7)*.05,cF=nrm(turn(F,Y,cy)),cRt=nrm(cross(cF,Y)),bend=lean+(s.bend||0)+a.say*.035*Math.sin(t*3.9)+br*.008,cu=nrm(turn(turn(Y,cRt,-bend),cF,-(sit?0:a.sh*.03)));
  const pb=mul(nrm(cross(nrm(cross(pF,pu)),pu)),-1),pbk=nrm(sub(mul(pF,-1),mul(pu,-dot(pF,pu)))),cbk=nrm(sub(mul(cF,-1),mul(cu,-dot(cF,cu))));
  // the head turns towards what he looks at, the eyes a little sooner
  const neck=add(add(hip,pu,.30),cu,.236);let gy=0,gp=-.04;if(s.look){const d=sub(s.look,add(neck,Y,.12)),h=Math.hypot(d[0],d[2]);let e=Math.atan2(-d[0],-d[2])-(s.yaw+cy);e=Math.atan2(Math.sin(e),Math.cos(e));gy=clamp(e,-1.15,1.15);gp=clamp(Math.atan2(d[1],h),-.75,.5)}else{a.lt=(a.lt||0)-dt;if(a.lt<0){a.lt=1.5+Math.random()*4;a.ly=(Math.random()-.5)*1.1*(w>.4?.4:1);a.lp=-.05-Math.random()*.14}gy=a.ly||0;gp=a.lp||0}
  if(s.head){gy=s.head[0];gp=s.head[1]}ez(a,'gy',gy,6.5,dt);ez(a,'gp',gp,7,dt);const nod=(s.nod||0)*Math.sin(t*7.5)*.07+a.say*(Math.sin(t*5.1)*.030+Math.sin(t*8.3)*.018),gz0=turn(cF,Y,a.gy),gr=nrm(cross(gz0,Y)),gaze=turn(gz0,gr,a.gp+nod);const tilt=mul(gr,a.say*Math.sin(t*1.9)*.05+(s.tilt||0));
  // hands. x out to his own side, y up from the shoulder, z ahead
  const cfr=nrm(cross(cF,cu)),ahead=mul(cbk,-1),spot=(sd,x,y,z)=>add(add(add(add(add(neck,cfr,sd*.185),cu,-.065),cfr,sd*x),cu,y),ahead,z);const swg=Math.sin(a.ph*6.283)*(.13+.10*run)*w;
  const G1=a.say*(.5+.5*Math.sin(t*4.3+Math.sin(t*1.7)*2)),G2=a.say*(.5+.5*Math.sin(t*3.6+2+Math.sin(t*2.1)*2)),J=Math.sin(t*9.)*a.say*.012;
  const WAY={down:sd=>({x:.059+.012*w,y:-.552+.12*run+.02*w,z:.064+sd*swg+(run?.12*run:0),el:add(add(mul(cfr,sd*.35),cbk,.9),cu,-.2)}),talk:sd=>({x:.03-.02*(sd>0?G1:G2),y:-.40+.22*(sd>0?G1:G2)+J,z:.19+.13*(sd>0?G1:G2)}),hips:sd=>({x:.10,y:-.455,z:-.01,el:add(add(mul(cfr,sd*1),cbk,.55),cu,-.1),h:nrm(add(add(mul(cfr,-sd),ahead,.5),cu,-.5))}),pocket:sd=>({x:-.01,y:-.475,z:.095,el:add(add(mul(cfr,sd*.8),cbk,.8),cu,-.3),h:nrm(add(add(mul(cfr,-sd*.6),ahead,.35),cu,-.7))}),crossed:sd=>({x:-.225,y:-.276+(sd>0?.067:-.054),z:.23+(sd>0?.032:.0),el:add(add(mul(cfr,sd*1),cu,-.7),ahead,.25),h:nrm(add(mul(cfr,-sd),cu,.12))}),poles:sd=>({x:.06,y:-.32+.012*Math.sin(t*.8+sd),z:.25,h:nrm(add(ahead,cu,-.15))}),lap:sd=>({x:-.035,y:-.276+.014*sd,z:.290,h:nrm(add(add(ahead,cfr,-sd*.29),cu,-.125)),palm:mul(cu,-1),el:add(add(mul(cfr,sd*.45),cbk,.87),cu,-.55)}),table:sd=>({x:-.02,y:-.30,z:.33,h:nrm(add(add(ahead,cfr,-sd*.5),cu,-.1))}),bar:sd=>({x:.02,y:-.21,z:.32,h:nrm(add(ahead,cu,.3))}),
    ear:sd=>({x:-.085,y:.170,z:.075,el:add(add(mul(cfr,sd*.75),cu,-.8),ahead,.55),h:nrm(add(add(cu,mul(cfr,-sd),.35),cbk,.12)),palm:mul(cfr,-sd)}),screen:sd=>({x:-.13,y:-.17,z:.27,h:nrm(add(add(ahead,cu,.65),cfr,-sd*.35))}),selfie:sd=>({x:.05,y:.13,z:.52,h:nrm(add(ahead,cu,.5))}),shot:sd=>({x:-.10,y:.055,z:.40,h:nrm(add(add(ahead,cu,.8),cfr,-sd*.3))}),cup:sd=>({x:-.05,y:-.25,z:.26,h:nrm(add(add(ahead,cfr,-sd*.6),cu,.1))}),sip:sd=>({x:-.165,y:.085,z:.215,el:add(add(mul(cfr,sd),cu,-.5),ahead,.3),h:nrm(add(add(cbk,cfr,-sd*.5),cu,.4))}),bite:sd=>({x:-.165,y:.045,z:.225,el:add(add(mul(cfr,sd),cu,-.5),ahead,.3),h:nrm(add(add(cbk,cfr,-sd*.6),cu,.5))}),tray:sd=>({x:.01,y:-.29,z:.34,h:nrm(add(ahead,cu,.12)),palm:cu}),point:sd=>({x:.10,y:-.02,z:.52,h:nrm(add(ahead,cfr,sd*.2))}),wave:sd=>({x:.20,y:.243,z:.22,h:nrm(add(cu,cfr,sd*.45*Math.sin(t*9))),palm:ahead}),shove:sd=>({x:-.04,y:-.07,z:.50,h:nrm(add(ahead,cu,.8)),palm:ahead}),warm:sd=>({x:-.01+.01*Math.sin(t*3),y:-.20,z:.42+.012*Math.sin(t*2.2+sd),h:nrm(add(ahead,cu,.55)),palm:ahead}),rub:sd=>({x:-.155,y:-.25,z:.30+sd*.035*Math.sin(t*11),h:nrm(add(ahead,cfr,-sd*.25))}),boot:sd=>({x:-.05,y:-.52,z:.36+.02*Math.sin(t*5+sd),h:nrm(add(ahead,cu,-.6))}),shovel:sd=>({x:sd>0?-.02:-.12,y:sd>0?-.30:-.42,z:.24,h:nrm(add(ahead,cu,-.2))})};
  const hs=s.hands||['down','down'];const hands=[1,-1].map((sd,i)=>{let n=hs[i];if(n==='talk'&&a.say<.08&&!sit)n=s.rest||'down';else if(n==='talk'&&a.say<.08)n='lap';gesture(f.u,i,n,dt);const q=(WAY[n]||WAY.down)(sd),k='h'+i;let p=spot(sd,q.x,q.y,q.z);const l=sub(p,neck),e=f.a[k]||(f.a[k]={x:q.x,y:q.y,z:q.z,h:q.h||null});const r=1-Math.exp(-dt*(n==='sip'||n==='bite'?6:n==='shove'?16:8));e.x+=(q.x-e.x)*r;e.y+=(q.y-e.y)*r;e.z+=(q.z-e.z)*r;p=spot(sd,e.x,e.y,e.z);const o={p,el:q.el,palm:q.palm,lap:n==='lap'&&s.kind==='chair'};if(q.h){const pr=e.hd?nrm(lerp(add(add(mul(cfr,e.hd[0]),cu,e.hd[1]),ahead,e.hd[2]),q.h,r)):q.h;e.hd=[dot(pr,cfr),dot(pr,cu),dot(pr,ahead)];o.h=pr}else if(e.hd){e.hd=null}return o});
  const poles=s.skis||hs[0]==='poles'?[1,-1].map(sd=>nrm(add([0,-1,0],add(mul(Rr,sd*.16),F,.12)))):null;f.sk=!!s.skis;if(f.gear)f.gear(!!s.skis,!!s.skis&&s.kind!=='chair');
  rig(f,{hip,pu,pb:pbk,cu,cb:cbk,gaze,tiltv:tilt,feet,hands,poles,root:sit?add(P0,Y,sit):P0},f.kit?sz:1);return f.P}
export {add,sub,mul,nrm,lerp,turn,cross,dot,len,yaw2,right};
