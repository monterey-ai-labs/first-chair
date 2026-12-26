// The little skier you pick up: the game's own body, posed by hand, lit by the same sun, and drawn into small see-through pictures.
import {T,U,R,scene,shade,pass,target,blit} from './core.js';import {clamp,mix} from './data.js';import {Figure,add,sub,mul,dot,cross,nrm,lerp} from './skier.js';
const RAD=Math.PI/180,D=2.08,AT=[-3000,2600,-3000];   // D: from the hand he hangs by to his skis, m. AT: far from every shadow
export const RED=[[.36,.042,.022],[.05,.05,.055],[.030,.032,.038],[.66,.66,.64]],BLUE=[[.030,.13,.36],[.10,.10,.10],[.030,.032,.038],[.030,.032,.036]];
export const HANG=D;
// ---------- the body from a handful of numbers. x: his right, y: up, he looks along -z. the hand he hangs by is at 0,0,0
const dir=(a,b)=>nrm([Math.sin(a),-Math.cos(a)*Math.cos(b),-Math.sin(b)]);
function body(f,q){const P={},bone=[],raw=[],B=(n,a,b,s)=>bone.push([n,a,b,s]),put=(i,o,x,y,z)=>raw.push([i,o,x,y,z]);const hang=q.pose==='hang',g=-D,t=q.t||0,cr_=q.crouch||0;
  const bend=hang?.10+(q.curl||0)*.35:q.pose==='tuck'?1.18:.30+cr_*.55,roll=hang?.13:q.sway||0,u=nrm([Math.sin(roll),Math.cos(bend)*Math.cos(roll),-Math.sin(bend)]),cr=nrm(cross([0,0,-1],u)),bk=nrm(cross(cr,u));
  const hipY=q.pose==='tuck'?.62:.90-cr_*.30+Math.sin(t*1.7)*.006;
  const pelvis=hang?sub([-.15,-.60,0],mul(u,.536)):[(q.sway||0)*.25,g+hipY,q.pose==='tuck'?.24:.10+cr_*.10];
  const spine=add(pelvis,u,.14),chest=add(spine,u,.18),neck=add(chest,u,.216);
  const gz=nrm([q.lx||0,(q.ly||0)-(q.pose==='tuck'?.05:.02),-1]),hu=nrm(add([Math.sin(roll*.4),1,0],gz,-gz[1])),top=add(add(neck,hu,.325),gz,.022);
  B('pelvis',pelvis,spine,bk);B('spine',spine,chest,bk);B('chest',chest,neck,bk);B('head',neck,top,mul(gz,-1));
  [1,-1].forEach((sd,i)=>{const s='RL'[i],hp=add(add(pelvis,cr,sd*.095),u,-.03);let an,kn,F,UU;
    if(hang){const l=q.legs[i],th=dir(l.a+sd*.06,l.b+l.k*.75),sh=dir(l.a+sd*.03,l.b-l.k*.55);kn=add(hp,th,.42);an=add(kn,sh,.407);const w=nrm([sd*.16+l.a*.5,0,-1]);F=nrm(sub(w,mul(sh,dot(w,sh))));const r=nrm(cross(F,mul(sh,-1)));F=nrm(add(mul(F,Math.cos(.30)),sh,Math.sin(.30)));UU=cross(r,F)}
    else{const wd=q.pose==='tuck'?0:.20;F=nrm([-sd*wd,0,-1]);UU=[0,1,0];const c=[sd*(q.pose==='tuck'?.12:.185),g,.05];an=add(add(c,UU,.178),F,-.012);kn=f.ik(hp,an,.42,.407,nrm([sd*.18,.1,-1]))}
    const Rr=nrm(cross(F,UU)),c=add(add(an,UU,-.178),F,.012),b=mul(F,-1);
    B('thigh'+s,hp,kn,b);B('shin'+s,kn,an,b);B('foot'+s,an,add(add(an,F,.182),UU,-.075),UU);put(16+i,c,mul(Rr,1),UU,mul(b,.80));
    const sh=add(add(neck,cr,sd*.185),u,-.065+(hang&&!i?.07:0));let h,pole,pd;const wv=q.wave||0;
    if(hang){h=i?add(sh,[-.40+Math.sin(t*7)*.05*(q.kick||0),-.06+Math.sin(t*9)*.16*(q.kick||0),-.20]):[0,-.09,0];pole=i?[-1,-.5,.4]:[1,-.1,.35]}
    else if(q.pose==='tuck'){h=add(sh,[sd*-.09,-.17,-.38]);pole=[sd*.4,-1,.2]}
    else if(q.pose==='cheer'){h=add(sh,[sd*(.27+Math.sin(t*6+i)*.02),.42+Math.sin(t*6+i*2)*.03,-.10]);pole=[sd,-.2,.2]}
    else{h=[pelvis[0]+sd*(.37+cr_*.12),g+1.06-cr_*.14,pelvis[2]-.42];pole=[sd,-.7,.4];if(!i&&wv){h=lerp(h,add(sh,[.30+Math.sin(t*9)*.10,.44,-.14]),wv);pole=[1,-.7+wv*.4,.2]}}
    const d0=sub(h,sh),L=Math.hypot(...d0);if(L>.578)h=add(sh,d0,.578/L);const el=f.ik(sh,h,.305,.281,nrm(pole)),hd=nrm(sub(h,el));
    B('uarm'+s,sh,el,[0,-.2,1]);B('farm'+s,el,h,[0,-.35,1]);const fg=hang&&!i?[0,0,-1]:nrm(add([0,0,-1],hd,.4));B('hand'+s,h,add(h,hd,.1),mul(fg,-1));
    const hold=add(add(h,hd,.075),[0,0,-1],.03);
    pd=hang?nrm([-.35+(q.legs[1].a)*1.2,-1,.25+Math.sin(t*5)*.1*(q.kick||0)]):q.pose==='tuck'?nrm([sd*.05,.10,1]):q.pose==='cheer'?nrm([sd*.55,-.8,.35]):nrm(lerp([sd*.16,-1,.14],[.5,-.9,.3],i?0:wv));P['h'+i]={hold,pd}});
  // both poles are in the free hand while he hangs
  for(const i of[0,1]){const{hold,pd}=hang?{hold:add(P.h1.hold,[.045,0,.02],i?0:1),pd:nrm(add(P.h1.pd,[.10,0,.06],i?0:1))}:P['h'+i];const y=mul(pd,-1),x=nrm(cross(y,[0,0,1])),z=cross(x,y);put(18+i,hold,x,y,z)}
  return{bone,raw}}
// ---------- into the world: turned about himself, swung from the hand, and so that the sun comes over your left shoulder
let mOut,A=0;const cam=new T.PerspectiveCamera(16,1,1,60),stage=new T.Scene(),was=new T.Vector3(),wasF=new T.Vector3(),cc=new T.Color(),mid=new T.Vector3();
const NAMES=['pelvis','spine','chest','head','uarmR','farmR','handR','uarmL','farmL','handL','thighR','shinR','footR','thighL','shinL','footL'];
function dress(f,q){if(q.sled){f.pose({sled:true,p:add(AT,[0,-D+.018,0]),yaw:A+(q.yaw||0)-.92,n:[0,1,0],t:q.t||0,steer:.1*Math.sin((q.t||0)*2),tuck:.02,speed:0},1/30);return}f.equip(0);const{bone,raw}=body(f,q),cy=Math.cos(q.yaw||0),sy=Math.sin(q.yaw||0),cp=Math.cos(q.ph||0),sp=Math.sin(q.ph||0),ct=Math.cos(q.th||0),st=Math.sin(q.th||0),ca=Math.cos(A),sa=Math.sin(A);
  const v=([x,y,z])=>{[x,z]=[x*cy+z*sy,z*cy-x*sy];[y,z]=[y*cp-z*sp,y*sp+z*cp];[x,y]=[x*ct-y*st,x*st+y*ct];return[x*ca+z*sa,y,z*ca-x*sa]},p=a=>add(AT,v(a));
  for(const[n,a,b,s]of bone)f.bone(n,p(a),p(b),v(s));for(const[i,o,x,y,z]of raw)f.put(i,p(o),[v(x),v(y),v(z)]);
  // a slightly larger head reads better at this size
  const k=(NAMES.indexOf('head'))*16,m=f.m,o=p(bone[3][1]),z=q.head||1.22;for(let e=0;e<3;e++){for(const c of[0,4,8])m[k+c+e]*=z;m[k+12+e]=o[e]+(m[k+12+e]-o[e])*z}}
const views=new Map();
function view(cv,w,h){let e=views.get(cv);const k=Math.min(2,devicePixelRatio||1),W=Math.round(w*k),H=Math.round(h*k);if(!e||e.W!==W||e.H!==H){e?.a.dispose();e?.b.dispose();e={W,H,busy:false,a:target(W,H,{samples:4,depthBuffer:true}),b:new T.WebGLRenderTarget(W,H,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),px:new Uint8Array(W*H*4)};e.b.texture.colorSpace=T.NoColorSpace;cv.width=W;cv.height=H;e.x=cv.getContext('2d');views.set(cv,e)}return e}
export const figure=kit=>{const f=new Figure(kit,0);scene.remove(f.mesh);shade.remove(f.sh);f.u.dust.value=.12;return f};
/** Draws figure f in pose q on canvas cv, w by h css pixels. s: css pixels a metre. at: the point (his own x, y) in the middle. up: how far the camera looks down on him. */
export function draw(cv,f,q,{w,h,s,at=[0,-1.1],up=.12,wait=false}){const e=view(cv,w,h);if(e.busy)return false;if(!mOut)mOut=pass('uniform sampler2D t;uniform vec3 wb;in vec2 uv;out vec4 o;void main(){vec4 c=texture(t,vec2(uv.x,1.-uv.y));vec3 a=c.rgb/max(c.a,1e-3)*wb*1.18;a=1.-exp(-pow(1.55*a,vec3(1.22)));float L=dot(a,vec3(.2126,.7152,.0722));a=max(mix(vec3(L),a,1.10),0.);o=vec4(pow(clamp(a,0.,1.),vec3(1./2.2)),c.a);}',{t:{value:null}});
  const S=U.sunDir.value;A=Math.atan2(S.x,S.z)-Math.atan2(.62,-.78);dress(f,q);
  const dist=h/s/2/Math.tan(cam.fov*RAD/2),ca=Math.cos(A),sa=Math.sin(A),put=(x,y,z)=>[AT[0]+x*ca+z*sa,AT[1]+y,AT[2]+z*ca-x*sa];mid.set(...put(at[0],at[1],0));cam.position.set(...put(at[0],at[1]+Math.sin(up)*dist,-Math.cos(up)*dist));cam.up.set(0,1,0);cam.lookAt(mid);cam.aspect=w/h;cam.near=Math.max(.2,dist-4);cam.far=dist+4;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  was.copy(U.camPos.value);wasF.copy(U.camFwd.value);U.camPos.value.copy(cam.position);cam.getWorldDirection(U.camFwd.value);
  const rt=R.getRenderTarget(),al=R.getClearAlpha(),ac=R.autoClear;R.getClearColor(cc);R.autoClear=false;stage.add(f.mesh);f.mesh.visible=true;R.setRenderTarget(e.a);R.setClearColor(0,0);R.clear(true,true,false);R.render(stage,cam);stage.remove(f.mesh);mOut.uniforms.t.value=e.a.texture;blit(mOut,e.b);
  const show=()=>{e.x.putImageData(new ImageData(new Uint8ClampedArray(e.px.buffer),e.W,e.H),0,0)};
  if(wait){R.readRenderTargetPixels(e.b,0,0,e.W,e.H,e.px);show()}else{e.busy=true;R.readRenderTargetPixelsAsync(e.b,0,0,e.W,e.H,e.px).then(show,()=>{}).finally(()=>{e.busy=false})}
  R.setClearColor(cc,al);R.autoClear=ac;R.setRenderTarget(rt);U.camPos.value.copy(was);U.camFwd.value.copy(wasF);return true}
/** One still picture. */
export function still(kit,q,o){const c=document.createElement('canvas'),f=figure(kit);draw(c,f,q,{...o,wait:true});c.style.width=o.w+'px';c.style.height=o.h+'px';const e=views.get(c);e.a.dispose();e.b.dispose();views.delete(c);f.mesh.material.dispose();f.sh.material.dispose();return c}
