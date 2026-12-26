// Picking the little skier up, dangling him over the mountain and letting go.
import * as mini from './mini.js';import {clamp,mix} from './data.js';
const $=s=>document.querySelector(s);
// his picture is W by H css pixels, S pixels a metre; the hand he hangs by sits at PX, PY
const S=60,W=276,H=196,PX=W/2,PY=30,AT=[0,(PY-H/2)/S],DROP=mini.HANG*S;
let el,dock,him,here,fig,idle,hooks,mode='home',pid=null,touch=false,px=0,py=0,x=0,y=0,x0=0,y0=0,far=0,flight=null,last=0,n=0,wave=0,look=0;
const q={pose:'stand',t:0,th:0,ph:0,yaw:0,kick:0,curl:0,crouch:0,legs:[{a:0,b:0,k:.5},{a:0,b:0,k:.5}]},v={x:0,y:0,th:0,ph:0,yaw:0,l:[{a:0,b:0},{a:0,b:0}]};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
export const held=()=>mode==='held';
const feet=()=>[x,y+DROP];
const set=m=>{mode=m;document.documentElement.classList.toggle('holding',m==='held');dock.classList.toggle('out',m!=='home');el.hidden=m==='home'};
const calmDown=()=>{Object.assign(q,{th:0,ph:0,yaw:0,kick:0,curl:0,crouch:0});for(const l of q.legs)Object.assign(l,{a:0,b:0,k:.5});Object.assign(v,{x:0,y:0,th:0,ph:0,yaw:0,l:[{a:0,b:0},{a:0,b:0}]})};
const spot0=()=>{const r=dock.getBoundingClientRect();return[r.left+r.width/2,r.bottom-DROP-14]};
const home=()=>{const X=x,Y=y;hooks.leave();q.pose='hang';flight={t:0,d:.42,f:(k,dt)=>{const e=1-(1-k)**3,[a,b]=spot0();move(mix(X,a,e),mix(Y,b,e)-Math.sin(k*Math.PI)*70,dt)},end:()=>set('home')};set('fly')};
// he lets go: drops, takes it in the knees, throws up some snow, and is off
const settle=spot=>{const Y=y,th=q.th;q.pose='stand';hooks.land();flight={t:0,d:calm?.15:.62,f:k=>{const a=.5,h=k<a?Math.sin(k/a*Math.PI)*30:0;y=Y-h;q.th=th*(1-Math.min(1,k/a));q.ph=0;q.yaw=mix(q.yaw,.35,.15);q.crouch=k<a?.15:Math.sin(Math.min(1,(k-a)/(1-a)*1.15)*Math.PI)*.95;if(k>=a&&!flight.p){flight.p=1;puff(x,Y+DROP)}},end:()=>{set('home');hooks.go(spot)}};set('fly')};
export function puff(a,b){if(calm)return;const w=document.createElement('div');w.className='puff';w.style.transform=`translate(${a}px,${b}px)`;w.innerHTML=Array.from({length:16},(_,i)=>{const o=Math.PI*(1+i/15),r=22+Math.random()*34;return`<i style="--x:${Math.cos(o)*r}px;--y:${Math.sin(o)*r*.55}px;--s:${.4+Math.random()*.9}"></i>`}).join('');document.body.append(w);setTimeout(()=>w.remove(),700)}
// a man on a rope. the hand goes where the pointer goes; the body, and after it each leg, follow by their own weight
function move(X,Y,dt){const vx=(X-x)/dt/S,vy=(Y-y)/dt/S,cap=60,ax=clamp((vx-v.x)/dt,-cap,cap),ay=clamp((vy-v.y)/dt,-cap,cap);x=X;y=Y;v.x+=(vx-v.x)*.4;v.y+=(vy-v.y)*.4;const n=4,h=dt/n;
  for(let i=0;i<n;i++){v.th+=(-20*Math.sin(q.th)+ax*.62-v.th*2.6)*h;q.th+=v.th*h;v.ph+=(-20*Math.sin(q.ph)-ay*.34-v.ph*2.8)*h;q.ph+=v.ph*h;v.yaw+=((clamp(v.x*.10,-.7,.7)+Math.sin(q.t*1.3)*.22-q.yaw)*9-v.yaw*2.4)*h;q.yaw+=v.yaw*h;
    q.legs.forEach((l,j)=>{const w=v.l[j];w.a+=((-v.th*.16-l.a)*46-w.a*(5+j))*h;l.a+=w.a*h;w.b+=((-v.ph*.16+(j?.16:-.10)+Math.sin(q.t*(8.5+j)+j*2.6)*.55*q.kick-l.b)*60-w.b*7)*h;l.b+=w.b*h;l.k=.42+.50*q.kick*(1+Math.sin(q.t*(8.5+j)+j*2.6+1.2))*.6+Math.abs(l.a)*.3})}
  q.th=clamp(q.th,-1.15,1.15);q.ph=clamp(q.ph,-.8,.8);const wild=clamp(Math.abs(v.th)*.22+Math.hypot(v.x,v.y)*.035,0,1);q.kick+=(Math.max(.10,wild)-q.kick)*(1-Math.exp(-dt*5));q.lx=clamp(-q.th*.5+Math.sin(q.t*.9)*.18,-.6,.6);q.ly=-.28}
function tick(now){requestAnimationFrame(tick);const dt=clamp((now-last)/1000,.004,.033);last=now;n++;q.t+=dt;
  if(mode==='held'){move(px,touch?py-DROP-30:py,dt);hooks.over(...feet(),dt)}else if(flight){const f=flight;f.t+=dt;const k=Math.min(1,f.t/f.d);f.f(k,dt);if(k>=1){flight=null;f.end()}}
  if(mode!=='home'){q.sled=document.documentElement.classList.contains('sled');mini.draw(el,fig,q,{w:W,h:H,s:S,at:AT});el.style.transform=`translate(${x-PX}px,${y-PY}px)`;return}
  // standing in his corner: he breathes, looks about, and waves when you come near
  const sled=q.sled=document.documentElement.classList.contains('sled'),early=!!$('#load');if(n%2&&!early||!early&&!dock.getClientRects().length)return;const t=q.t,near=dock.matches(':hover,:focus-visible');wave+=((near||t%11<1.7&&t>3?1:0)-wave)*.12;look+=((near?0:Math.sin(t*.43)*.5+Math.sin(t*.19)*.3)-look)*.05;
  if(mini.draw(him,idle,{sled,pose:'stand',t,yaw:.42,wave,lx:look+.35,ly:.03,sway:Math.sin(t*.8)*.05,crouch:.12+.10*Math.sin(t*1.7)*(near?1.6:.3)},{w:124,h:140,s:sled?74:62,at:[0,sled?-1.4:-1.17],up:sled?.27:.20,wait:early})&&!here.hidden)twin()}
const twin=()=>{if(here.width!==him.width){here.width=him.width;here.height=him.height}const c=here.getContext('2d');c.clearRect(0,0,here.width,here.height);c.drawImage(him,0,0)};
export function pick(e){if(mode!=='home'||e.button)return;e.preventDefault();e.stopPropagation();pid=e.pointerId;touch=e.pointerType==='touch';px=x0=e.clientX;py=y0=e.clientY;x=px;y=touch?py-DROP-30:py;far=0;calmDown();q.pose='hang';q.kick=1;v.th=1.2;set('held');hooks.lift()}
/** He jumps from his corner to a place you clicked. */
export function leap(a,b){if(mode!=='home')return;const spot=hooks.spot(a,b);if(!spot)return;const[X,Y]=spot0(),E=b-DROP,up=Math.min(180,60+Math.hypot(a-X,E-Y)*.2);calmDown();q.pose='hang';x=X;y=Y;flight={t:0,d:calm?.1:.6,f:(k,dt)=>move(mix(X,a,k),mix(Y,E,k)-Math.sin(k*Math.PI)*up,dt),end:()=>{x=a;y=E;settle(spot)}};set('fly')}
const release=()=>{if(mode!=='held')return;const r=dock.getBoundingClientRect(),[a,b]=feet();if(far<8){home();hooks.tap();return}if(px>r.left-10&&px<r.right+10&&py>r.top-10&&py<r.bottom+10){home();return}const s=hooks.spot(a,b);s?settle(s):home()};
export function setup(h){hooks=h;el=$('#guy');dock=$('#dock');him=$('#him3d');here=$('#here canvas');fig=mini.figure(mini.RED);idle=mini.figure(mini.RED);el.style.width=W+'px';el.style.height=H+'px';dock.addEventListener('pointerdown',pick);$('#here').addEventListener('pointerdown',pick);
  dock.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();h.tap(true)}});
  addEventListener('pointermove',e=>{if(mode!=='held'||e.pointerId!==pid)return;px=e.clientX;py=e.clientY;far=Math.max(far,Math.hypot(px-x0,py-y0))});
  addEventListener('pointerup',e=>e.pointerId===pid&&release());addEventListener('pointercancel',e=>e.pointerId===pid&&mode==='held'&&home());addEventListener('blur',()=>mode==='held'&&home());
  addEventListener('keydown',e=>{if(e.key==='Escape'&&mode==='held'){e.stopImmediatePropagation();home()}},true);requestAnimationFrame(t=>{last=t;tick(t)})}
