// Everybody else who is playing right now: the line to the live hill (server/worker.mjs), their skiers, their names, and running into them.
import {T,cam} from './core.js';import {M,snow,ground,surf,clamp,mix,sst,SIZE} from './data.js';import {Ride} from './ride.js';import {Figure} from './skier.js';import {Person,hold,yaw2,loaded} from './body.js';import * as fx from './fx.js';import * as place from './place.js';import * as rocks from './rocks.js';import * as folk from './folk.js';import * as audio from './audio.js';
const Q=new URLSearchParams(location.search),LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),HOST=LOCAL?'ws://localhost:8791':'wss://first-chair-hill.ethangoodhart.workers.dev',TEST=(Q.get('test')||'').replace(/[^a-z0-9]/g,'').slice(0,16);
export const SKI=0,DOWN=1,CHAIR=2,WALK=3,AWAY=4,OUT=5;const MAXHILL=8,DEATH=3.6; // m/s: a harder knock than this and you go down
export const people=new Map();export const L={id:0,on:false,name:'',look:0,safe:0};
let K=null,g=null,ws=null,hill=1,tries=0,box=null,clock=0,sent=0,last='',was=null;const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),pv=new T.Vector3();
// jackets one can tell apart from far off, dark trousers, helmets
const JACKET=[[.02,.13,.42],[.48,.30,.02],[.03,.26,.10],[.46,.09,.01],[.20,.04,.34],[.50,.50,.47],[.01,.27,.30],[.45,.05,.20],[.20,.36,.03],[.03,.03,.04],[.03,.35,.50],[.30,.17,.08]],PANTS=[[.022,.023,.026],[.10,.10,.105],[.020,.035,.075]],HELMET=[[.42,.42,.41],[.024,.024,.026]];
const kitOf=n=>Object.assign([JACKET[n%12],JACKET[(n*5+3)%12].map(v=>v*.6+.01),PANTS[n%3],HELMET[n%2]],{way:{seed:n*1.7+.4,arms:[.01,0,.01]}});
export const colour=n=>'rgb('+JACKET[n%12].map(v=>Math.round(255*Math.pow(Math.min(1,v*1.5+.03),1/2.2))).join()+')';
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
// ---------- the line
const say=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))};
function connect(){const s=ws=new WebSocket(`${HOST}/hill/${hill}${TEST?'?test='+TEST:''}`);
  s.onopen=()=>{say({t:'hi',name:L.name,look:L.look})};
  s.onmessage=e=>{if(s!==ws)return;let m;try{m=JSON.parse(e.data)}catch(_){return}heard(m)};
  s.onclose=e=>{if(s!==ws)return;ws=null;L.on=false;for(const id of[...people.keys()])drop(id);if(e.code===4001){hill=hill%MAXHILL+1;setTimeout(connect,hill===1?30000:200);return}setTimeout(connect,Math.min(30000,1000*2**tries++)*(.7+Math.random()*.6))}}
function heard(m){if(m.t==='you'){L.id=m.id;L.on=true;tries=0;last='';for(const p of m.all)join(p);return}
  if(m.t==='join')join(m);else if(m.t==='left')drop(m.id);else if(m.t==='name'){const q=people.get(m.id);if(q){q.name=m.name;q.tag.textContent=m.name}}
  else if(m.t==='s')for(const[id,s]of m.l){const q=people.get(id);if(q)news(q,s)}
  else if(m.t==='hit'){const q=people.get(m.from);if(q)struck(q,m)}}
function join(p){if(people.has(p.id))drop(p.id);const tag=document.createElement('span');tag.textContent=p.name;tag.hidden=true;box.append(tag);const q={id:p.id,name:p.name,look:p.look,dot:colour(p.look),tag,s:null,age:0,mode:OUT,r:new Ride(100,100,0),f:null,b:null,w:new fx.Wake(),hitT:0,fake:0,away:0,d:1e9,seen:false};q.r.quick=true;people.set(p.id,q);if(p.s)news(q,p.s)}
function drop(id){const q=people.get(id);if(!q)return;people.delete(id);q.tag.remove();for(const f of[q.f,q.b])if(f){f.show(false);for(const m of[f.mesh,f.sh]){m.removeFromParent();m.material.dispose()}}}
// what a message says: [x,y,z, vx,vy,vz, yaw, steer,tuck,skid,slip,g, flags, mode, tip]
function news(q,s){const old=q.s,m=s[13],from=q.mode;q.s=s;q.sled=Math.abs(s[6])>3.1417;q.age=0;q.mode=m;q.foot=m===DOWN&&(from===WALK||from===DOWN&&q.foot);if(m===DOWN&&from!==DOWN){if(g.t<(q.mine||0)){q.mine=0;K.pop('You took out '+q.name,'+150 points',2,3);K.score(150)}}
  if(!old||(from!==m&&(from>=CHAIR||m>=CHAIR))||Math.hypot(s[0]-q.r.p[0],s[2]-q.r.p[2])>30)jump(q)}
function jump(q){const s=q.s,r=q.r;r.reset(s[0],s[2],s[6]);r.p[1]=s[1];r.v=[s[3],s[4],s[5]];r.y=null;if(q.f){q.f.hy=null;q.f.R=null}q.w.l=[null,null]}
// ---------- what the others are told about me
// two things more than the message was made for, so that the hill's server and older versions of the game need not know. on the sled, the way
// he faces is sent a whole turn off. in a trick (in the air and yet 'about to jump') the turn's own numbers carry the trick: steer: skis crossed,
// its sign the hand that grabs, tuck: how small he makes himself, slip: how far round the flip is, g: how fast it goes
const TAU=2*Math.PI,facing=(y,sled)=>sled?y>0?y-TAU:y+TAU:y,n2=v=>Math.round(v*100)/100,n3=v=>Math.round(v*1000)/1000;
function mine(){const y=g.you,c=(v,m)=>clamp(v,-m,m);let mode=OUT;if(g.paused||document.hidden)mode=g.mode==='start'||g.mode==='load'?OUT:AWAY;else if(g.mode==='ride'||g.mode==='end')mode=y.down?DOWN:SKI;else if(g.mode==='arrive')mode=CHAIR;else if(g.mode==='walk')mode=K.fallen()?DOWN:WALK;else if(g.mode==='lift')mode=AWAY;
  const p=y.p,now=clock,k=mode===SKI&&y.air&&!y.sled&&y.trick||null;let v=[y.v[0],y.air?y.v[1]:y.vyS,y.v[2]],yaw=y.yaw,slip=y.slip;if(mode===CHAIR||mode===WALK){v=was&&was.mode===mode&&now>was.t?[0,1,2].map(i=>(p[i]-was.p[i])/(now-was.t)):[0,0,0];if(mode===CHAIR)slip=K.seat();else yaw=folk.me.yaw||0}
  was={mode,t:now,p:[...p]};const fl=(y.air?1:0)|(y.bk?2:0)|(y.grab&&y.air?4:0)|(y.charge>.1||k?8:0)|(y.brake>.3?16:0)|(clock<L.safe?32:0);
  return[n2(clamp(p[0],0,SIZE)),n2(clamp(p[1]+(mode===CHAIR?.4:0),0,5000)),n2(clamp(p[2],0,SIZE)),...v.map(a=>n2(c(a||0,60))),n3(facing(wrap(yaw),y.sled&&mode<WALK)),n2(k?clamp(k.cross,0,1)*(k.grip||1):c(y.steer,1)),n2(clamp(k?k.tuck:y.tuck,0,1)),n2(clamp(y.skid,0,1)),n2(c(k?k.pitch:slip||0,60)),n2(c(k?k.torque/4:y.g,3)),fl,mode,n2(c(y.tip,4))]}
function tell(){if(!L.on)return;const gap=clock-sent;if(gap<.078)return;const s=mine(),m=s[13],moving=m<AWAY&&Math.hypot(s[3],s[4],s[5])>.15,k=s.join();if(k===last?gap<20:!moving&&m===Number(last.split(',')[13])&&gap<.3)return;sent=clock;last=k;say({t:'s',s})}
// ---------- drawing them
function body(q){if(!q.f){q.f=new Figure(kitOf(q.look),1);q.f.show(false)}return q.f}
function walker(q){if(!q.b){const k=kitOf(q.look);q.b=new Person({c0:k[0],c1:k[1],c2:k[2],c3:k[3],skin:[.52,.355,.265],hair:[.075,.040,.020],stub:.2,size:1,seed:q.look*3+1,wear:['helmet','up','face','gaiter'],f:false})}return q.b}
const off=q=>{q.seen=false;q.f?.show(false);q.b?.show(false);q.tag.hidden=true};
function move(q,dt){let s=q.s;const r=q.r;q.age+=dt;const a=Math.min(.45,q.age+.07),air=s[12]&1,m=q.mode,e=1-Math.exp(-dt*9),f=1-Math.exp(-dt*14);const live=q.age<.6?1:0;
  for(const i of[0,1,2]){const to=s[i]+s[i+3]*a-(i===1&&air?4.9*a*a:0);r.p[i]+=s[i+3]*dt*live;r.p[i]+=(to-r.p[i])*e;r.v[i]=s[i+3]*live}
  r.yaw=wrap(r.yaw+wrap(s[6]-r.yaw)*f);const go=(k,v)=>{r[k]+=(v-r[k])*f};const trick=air&&s[12]&8&&!q.sled;if(trick){const k=r.trick||(r.trick={pitch:0,cross:0,tuck:0,grab:0,twist:0,roll:0,grip:1,left:1,course:Math.atan2(-s[3],-s[5])}),z=(n,v)=>{k[n]+=(v-k[n])*f};k.pitch+=s[11]*4*dt*live;z('pitch',s[10]+s[11]*4*a*live);z('cross',Math.abs(s[7]));z('tuck',s[8]);z('grab',s[12]&4?1:0);if(s[7])k.grip=Math.sign(s[7]);s=[...s];s[7]=s[8]=s[10]=s[11]=0}else r.trick=null;
  r.sled=q.sled;go('steer',s[7]);r.own=Math.min(1,Math.max(Math.abs(r.steer)/.25,(r.brake||0)*2));go('tuck',s[8]);go('skid',s[9]);go('slip',s[10]);go('g',s[11]);go('tip',s[14]);go('charge',s[12]&8&&!trick?1:0);go('brake',s[12]&16?1:0);r.bk=!!(s[12]&2);r.grab=!!(s[12]&4);r.t+=dt;
  r.airT=air?(r.air?r.airT+dt:0):0;r.air=!!air}
function ski(q,dt,d){const r=q.r,f=body(q);if(!f.P.pelvis){r.n=r.sl(r.p[0],r.p[2]);r.down=null;f.pose(r,dt)}
  if(q.mode===DOWN||q.fake>0){q.fake-=dt;if(!f.R){f.tumble(r,q.push||[0,1.2,0]);q.push=null;fx.burst(r.p,r.v,24,.8)}if(q.mode===DOWN&&q.age<.6)f.R.drift(r.p,dt);f.fall(dt);f.show(true);f.sh.visible=d<150;return}
  if(f.R){f.R=null;f.hy=null;jump(q);fx.burst(r.p,[0,0,0],20,.6)}
  const x=r.p[0],z=r.p[2];r.rocks=rocks.near(x,z,1.2,r.rocks||[]);const n=r.n=r.sl(x,z),h=yaw2(r.yaw),k=h[0]*n[0]+h[2]*n[2],l=Math.hypot(h[0]-n[0]*k,n[1]*k,h[2]-n[2]*k)||1;r.f=[(h[0]-n[0]*k)/l,-n[1]*k/l,(h[2]-n[2]*k)/l];const y=r.lie(x,z);if(!r.air||r.p[1]<y)r.p[1]=y;
  r.vyS+=(clamp(((r.p[1]-(r.y??r.p[1]))/dt),-40,40)-r.vyS)*(1-Math.exp(-dt*13));r.y=r.p[1];const o=1-sst(.25,.6,Math.max(surf(x,z,0),surf(x,z,1))),sp=r.speed;r.powder+=(o-r.powder)*(1-Math.exp(-dt*2));r.deep=o*(1-.65*sst(6,22,sp));r.cv=Math.abs(r.g)*(1-r.skid);
  f.pose(r,dt);if(d<110)q.w.run(r,f.P,dt,d<60?.45:0);f.show(true);f.sh.visible=d<150}
function sit(q,dt,d){const r=q.r,f=body(q);f.equip(q.sled?3:0);hold(f,{p:r.p,yaw:r.yaw,sit:.001,kind:'chair',skis:!q.sled,hands:['lap','lap'],tips:0,bend:.02,look:null},dt);f.R=null;f.hy=null;f.show(true);f.sh.visible=d<150}
function stroll(q,dt,d){if(!loaded())return;const r=q.r,b=walker(q),x=r.p[0],z=r.p[2],rm=place.roomAt(x,z),fl=(X,Z)=>place.floorAt(X,Z)??rocks.over(X,Z,r.p[1]);r.p[1]=fl(x,z);if(q.fake>0){q.fake-=dt;if(!b.R)b.tumble({v:[...r.v]},q.push||[0,.5,0],{floor:fl});b.fall(dt)}else{if(b.R){b.R=null;b.a={}}hold(b,{p:r.p,yaw:r.yaw,v:Math.hypot(r.v[0],r.v[2]),sit:0,hands:['down','down'],rest:'down',floor:fl},dt)}const u=b.u.room.value;u.x=rm?1:0;if(rm){u.y=folk.light(rm,r.p);u.z=.42}b.face(dt,0);b.lod(d);b.show(true)}
// is a hill in the way of seeing him?
const seen=p=>{const c=cam.position;for(let i=1;i<9;i++){const f=i/9;if(ground(clamp(mix(c.x,p[0],f),3,SIZE-3),clamp(mix(c.z,p[2],f),3,SIZE-3))>mix(c.y,p[1]+1.5,f)+.5)return false}return true};
function label(q,d){const h=q.mode===DOWN?1:2.15;pv.set(q.r.p[0],q.r.p[1]+h,q.r.p[2]).project(cam);const vis=q.seen&&d<320&&pv.z<1&&Math.abs(pv.x)<1.05&&Math.abs(pv.y)<1.05;q.look_=(q.look_||0)-1;if(vis&&q.look_<0){q.look_=12;q.clear=seen(q.r.p)}const on=vis&&q.clear;if(q.tag.hidden===on)q.tag.hidden=!on;if(on){q.tag.style.transform=`translate(-50%,-100%) translate(${((pv.x*.5+.5)*innerWidth).toFixed(1)}px,${((.5-pv.y*.5)*innerHeight).toFixed(1)}px)`;q.tag.style.opacity=clamp(1.25-d/320,.35,1).toFixed(2)}}
/** The chairs they sit on. Called once the frame's list of things to draw has been started. */
export function chairs(){for(const q of people.values())if(q.seen&&q.mode===CHAIR){const p=q.r.p,x=q.s[10],y=q.r.yaw-Math.PI,c=Math.cos(y),n=Math.sin(y);place.push('chair',p[0]-x*c+.05*n,p[1]+4.33,p[2]+x*n+.05*c,y,0)}}
// ---------- running into them
const near_=(q,R)=>{const p=g.you.p,o=q.r.p,d=Math.hypot(o[0]-p[0],o[2]-p[2]);return d<R&&Math.abs(o[1]-p[1])<1.8?d:0};
const hittable=q=>q.seen&&(q.mode===SKI||q.mode===WALK)&&!(q.fake>0)&&!(q.s[12]&32);
function send(q,x,z,v,push){q.hitT=clock+.8;say({t:'hit',to:q.id,x:n3(x),z:n3(z),v:n2(Math.min(60,v)),push:!!push});if(v>DEATH&&hittable(q)){q.fake=.7;q.push=[x*Math.min(9,v*.55),.4,z*Math.min(9,v*.55)];q.mine=g.t+1.6}}
function collide(){const y=g.you;if(g.mode!=='ride'||y.down||g.done||g.wait>0||clock<L.safe)return;for(const q of people.values()){if(!hittable(q))continue;const r=q.r,d=near_(q,1.1);if(!d)continue;const nx=(y.p[0]-r.p[0])/d,nz=(y.p[2]-r.p[2])/d,mineV=-(y.v[0]*nx+y.v[2]*nz),his=r.v[0]*nx+r.v[2]*nz,v=mineV+his;y.p[0]+=nx*(1.1-d)*.6;y.p[2]+=nz*(1.1-d)*.6;if(v<=0)continue;
    y.v[0]+=nx*v*.45;y.v[2]+=nz*v*.45;L.got=clock;y.hit=.5;if(v<1.2||clock<q.hitT)continue;audio.contact('person',v*.8);fx.burst(y.p,y.v,Math.round(6+v),.6);
    // whoever comes in faster knocks the other over; a real head-on takes both down
    if(mineV>=his)send(q,-nx,-nz,v);else q.hitT=clock+.8;if(v>15||his>mineV&&v>DEATH)fall(q,nx,nz,v)}}
// two people of the same weight, who hardly bounce: each leaves with some six tenths of the speed at which they met. part of it he may have had already
function fall(q,x,z,v){const k=Math.min(11,v*(clock-(L.got||-9)<.4?.18:.62));K.down('hit by '+q.name,[x*k,.4,z*k])}
function struck(q,m){if(g.paused||clock<L.safe||!['ride','walk'].includes(g.mode)||g.wait>0)return;q.hitT=clock+.8;audio.contact('person',m.v*.8);if(m.v>DEATH){fall(q,m.x,m.z,m.v);return}const y=g.you;y.v[0]+=m.x*m.v*.5;y.v[2]+=m.z*m.v*.5;y.hit=.5}
/** Somebody close enough to shove, as a choice for the player: [key, words, what it does]. */
export function shove(){if(clock<(L.arm||0)||clock<L.safe||g.wait>0)return null;let b=null,bd=2.6;for(const q of people.values()){if(!hittable(q))continue;const d=near_(q,2.6);if(d&&d<bd){bd=d;b=q}}return b&&['F','Shove '+b.name,()=>{const p=g.you.p,x=b.r.p[0]-p[0],z=b.r.p[2]-p[2],l=Math.hypot(x,z)||1;L.arm=clock+1.2;K.reach(x,z);audio.contact('person',5,'farmR');send(b,x/l,z/l,7,true)}]}
/** Nobody can knock you over for this many seconds. */
export const spare=s=>{L.safe=clock+s};
/** Who is out on the snow, nearest first. */
export const around=()=>[...people.values()].filter(q=>q.s&&q.mode<AWAY).map(q=>[Math.hypot(q.r.p[0]-g.you.p[0],q.r.p[2]-g.you.p[2]),q]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);
export const count=()=>{let n=0;for(const q of people.values())if(q.mode!==OUT)n++;return n};
// ---------- once a frame, also while the game is paused
export function frame(dt){if(!g)return;clock+=dt;if(!people.size){tell();return}const c=cam.position,L_=[];for(const q of people.values()){if(!q.s||q.mode===OUT){off(q);continue}q.away=q.mode===AWAY?q.away+dt:0;move(q,dt);q.d=Math.hypot(q.r.p[0]-c.x,q.r.p[2]-c.z);L_.push(q)}
  if(g.mode==='start'){for(const q of L_)off(q);tell();return}L_.sort((a,b)=>a.d-b.d);L_.forEach((q,i)=>{if(q.away>3||q.d>900||i>=16){off(q);return}q.seen=true;const m=q.mode===AWAY?SKI:q.foot?WALK:q.mode;if(q.foot)q.fake=Math.max(q.fake,.1);if(m===WALK)q.f?.show(false);else q.b?.show(false);if(m===WALK)stroll(q,dt,q.d);else if(m===CHAIR)sit(q,dt,q.d);else ski(q,dt,q.d);label(q,q.d)});
  if(!g.paused)collide();tell()}
export function setup(kit){K=kit;g=kit.g;box=document.querySelector('#tags');L.name=(store('first-chair-name')||'').slice(0,16)||'Skier '+(10+Math.random()*90|0);L.look=+(store('first-chair-look')??-1);if(!(L.look>=0&&L.look<12)){L.look=Math.random()*12|0;store('first-chair-look',L.look)}
  // the recorder that films the feed's clip should not turn up on other people's mountain
  if(navigator.webdriver&&!TEST)return;connect();const now=()=>{sent=-9;tell()};document.addEventListener('visibilitychange',now)}
export function rename(n){n=n.replace(/\s+/g,' ').trim().slice(0,16);if(!n||n===L.name)return L.name;L.name=n;store('first-chair-name',n);say({t:'name',name:n});return n}
