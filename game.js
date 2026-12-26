// A day on the hill: choosing a run, the race against Wren, points, falls, the chairlift, and the camera that follows.
import {readRace, clock, tenths, duration, difference, offerRace, playing} from './challenge.js';
import {T,U,R,cam,scene} from './core.js';import {M,snow,ground,normal,clamp,mix,sst,SIZE,surf,small} from './data.js';
import {Ride,Course,Pilot,guide} from './ride.js';import {Figure,KIT,someone} from './skier.js';import * as fx from './fx.js';import * as trees from './trees.js';import * as built from './built.js';import * as rocks from './rocks.js';import * as places from './place.js';import * as terrain from './terrain.js';import * as post from './post.js';import {setSky,sky} from './sky.js';import * as talk from './voices.js';import * as audio from './audio.js';import * as big from './bigmap.js';import * as guy from './guy.js';import * as ui from './ui.js';import * as town from './walk.js';import * as trail from './trail.js';import * as live from './live.js';import {ranked,NAMED,row} from './popular.js';import {icon,DIFF,COLOR,mini,build as buildMap} from './map.js';
const $=s=>document.querySelector(s),doc=document.documentElement,KEY='first-chair-1';export const g={mode:'load',courses:[],pick:0,paused:false,time:'auto',cam:0,t:0,clock:0,pts:0,mult:1};
let kept={};try{kept=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(kept))}catch(e){}};kept.b=kept.b||{};
const mph=v=>v*2.23694,ft=m=>Math.round(m*3.28084).toLocaleString('en-US'),tm=t=>clock(tenths(t)),mi=m=>(m/1609.34).toFixed(m<1609?2:1);
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);let you,fig,wake,wren,wfig,wwake,wp,crowd=[],cp=V(),ct=V(),fov=60,swoop=0,s0=V(),t0=V(),runGrid=null;
// ---------- skis or the sled. best times are kept apart
const best=c=>(you.sled?'sled/':'')+c.name,SLED="<kbd>←</kbd><kbd>→</kbd> steer <kbd>↑</kbd> push and tuck <kbd>↓</kbd> brake <kbd>space</kbd> hold and let go to jump <kbd>B</kbd> skis",DRAG='Drag on the left to steer. Hold Push to get going.';
export function gear(sled,first=false){if(!first){if(big.open||g.paused||!(g.mode==='start'||g.mode==='ride'&&g.solo&&!g.pend))return;if(g.mode==='ride'&&(you.air||you.down)){tip('Switch once you are back on the snow',2);return}if(!!you.sled===sled)return}
  you.sled=sled;you.sw=!sled;you.guided=false;you.pivot=0;you.charge=0;you.wasJump=false;if(you.bk&&sled){you.yaw+=Math.PI;you.bk=false}fig.equip(sled?2:0);wake.l=[null,null];wake.mid=null;if(!first){kept.sled=sled;keep()}
  doc.classList.toggle('sled',sled);$('#skis').setAttribute('aria-pressed',!sled);$('#sled').setAttribute('aria-pressed',sled);$('#free').textContent=sled?'Sled it alone':'Ski it alone';$('#switch span').textContent=sled?'Switch to skis':'Switch to sled';$('#hold [data-a=go]').firstChild.nodeValue=sled?'Keep sledding ':'Keep skiing ';
  $('#dock').setAttribute('aria-label',sled?'Drag the sled onto the mountain to start there':DOCK);$('#dock .say').innerHTML=sled?'Drag the sled<br>onto the mountain':SAY;if(first)return;if(g.mode==='start')choose(g.pick,true);else{fig.pose(you,1/60);if(sled)tip(small?DRAG:SLED,7);else tip('Skis on',1.6)}}
let DOCK='',SAY='';
let invite=null;
const targetFor = c => invite && invite.course === c && (!you || invite.sled === !!you.sled)
  ? invite.ticks : 0;
export function raceLabel(){
  const target=targetFor(g.course);
  return target?'Beat '+duration(target):'Race Wren';
}
// ---------- the start screen
const time=c=>{if(g.time!=='auto')return g.time;const n=c.n-1,dx=c.x[n]-c.x[0],dz=c.z[n]-c.z[0],l=Math.hypot(dx,dz);return(dx*-.83+dz*.56)/l>-.42?'golden':'morning'};
const NAMES={auto:'Best light',morning:'Morning',noon:'Midday',golden:'Late afternoon',sunset:'Sunset'};
const light=n=>{if(sky.now===n&&g.lit)return;g.lit=true;setSky(n);terrain.sunMap()};
// how fast a good skier takes each run on average, and whether there are bumps on it: worked out by skiing every line, kept in map.json (v, m)
const pace=c=>c.c.v+' mph',bumps=c=>c.c.m?'moguls':'no moguls';
// The names, difficulty and popularity are all available before the 3D
// terrain arrives. Keep the same list, scroll position, filters and pick.
export function showRuns(courses) {
  const popularity = c => NAMED[c.name] || 0;
  const L = g.list = courses.map(c => ({name: c.n, c})).sort((a, b) =>
    popularity(b) - popularity(a) || a.name.localeCompare(b.name));
  const n0 = L.filter(popularity).length;
  const b=(c,i)=>`<button type="button" data-i="${i}" data-d="${c.c.d}">${icon(c.c.d,14)}<span><b></b><small>${pace(c)} · ${bumps(c)}</small><small>${ranked(c.name)}</small></span>${row(c.name)}</button>`;$('#list').innerHTML='<h3>Most popular first</h3>'+L.slice(0,n0).map((c,i)=>b(c,i)).join('')+'<h3>The rest, A to Z</h3>'+L.slice(n0).map((c,i)=>b(c,i+n0)).join('');
  $('#sift').innerHTML=`<button type="button" data-d="" aria-pressed="true">All</button>`+[['easy','Green'],['intermediate','Blue'],['advanced','Black'],['expert','Double black']].map(([d,n])=>`<button type="button" data-d="${d}" aria-pressed="false" aria-label="${n} runs">${icon(d,15)}</button>`).join('');for(const s of $('#sift').children)s.onclick=()=>{for(const o of $('#sift').children)o.setAttribute('aria-pressed',o===s);const d=s.dataset.d;for(const e of document.querySelectorAll('#list button'))e.hidden=!!d&&e.dataset.d!==d&&!(d==='easy'&&e.dataset.d==='novice');for(const h of document.querySelectorAll('#list h3')){let n=h.nextElementSibling,any=false;while(n&&n.tagName!=='H3'){any=any||!n.hidden;n=n.nextElementSibling}h.hidden=!any}$('#list').scrollTop=0};
  document.querySelectorAll('#list button').forEach(e=>{e.children[1].firstChild.textContent=L[+e.dataset.i].name;e.onclick=()=>choose(+e.dataset.i)});
  invite = readRace(location.hash, L);
  $('#origin').hidden = window.parent !== window;
  $('#start').inert = false;
  $('#start').classList.add('picking');
  const i = invite ? L.indexOf(invite.course) : L.findIndex(c => c.name === kept.last);
  choose(Math.max(0, i), true);
  $('#list [aria-current=true]').scrollIntoView({block: 'nearest'});
}

export function setup() {
  buildMap();
  g.courses = M.map.courses.map(c => new Course(c));
  const byRun = new Map(g.courses.map(course => [course.c, course]));
  g.list = g.list.map(entry => byRun.get(entry.c));
  if (invite) invite.course = byRun.get(invite.course.c);
  you=new Ride(100,100,0);you.sw=true;you.quick=true;big.setup(teleport,()=>act.map(false));ui.setup();trail.build();guy.setup({lift(){audio.start();audio.ride(you,false);audio.pop();if(!big.open)act.map(true)},over:big.over,leave:big.leave,spot:big.spot,land(){audio.land(4)},go:([x,z])=>teleport(x,z),tap(key){if(!big.open)act.map(true);else if(key)guy.leap(innerWidth/2,innerHeight/2);else big.say('Hold on to him, carry him over the mountain and let go.')}});$('#mini').onclick=()=>act.map(true);fig=new Figure(KIT.you);wake=new fx.Wake();wren=new Ride(100,100,0);wfig=new Figure(KIT.rival);wwake=new fx.Wake();for(let i=0;i<8;i++)crowd.push({r:new Ride(100,100,0),f:new Figure(someone(i),1),w:new fx.Wake(),on:false});Object.assign(g,{you,fig,wren,wfig,crowd});
  runGrid=new Map();M.map.runs.forEach((r,i)=>{if(!r.n)return;for(let k=0;k<r.p.length;k+=2){const q=(r.p[k]>>5)+(r.p[k+1]>>5)*512;(runGrid.get(q)||runGrid.set(q,[]).get(q)).push([r.p[k],r.p[k+1],i])}});
  DOCK=$('#dock').getAttribute('aria-label')||'';SAY=$('#dock .say').innerHTML;gear(invite?.sled??!!kept.sled,true);for(const k of['skis','sled','switch'])$('#'+k).onclick=()=>{$('#'+k).blur();gear(k==='switch'?!you.sled:k==='sled')};
  choose(g.pick, true);
  // Offer a short, guided run before a first race. Leave the saved gear
  // preference alone and never divert someone following a challenge.
  const easy = g.list.findIndex(c => c.name === 'Easy Street');
  if (!invite && !kept.last && !kept.runs && easy >= 0) {
    $('#quickRace').hidden = false;
    $('#quickRace').onclick = () => {
      if ($('#race').disabled || g.mode !== 'start') return;
      gear(true, true);
      choose(easy, true);
      $('#list [aria-current=true]').scrollIntoView({block: 'nearest'});
      begin(false);
    };
  }
  g.mode='start';overview(1);
  live.setup({g,pop,score,seat:town.seat,fallen:town.fallen,down(why,push){if(g.mode==='walk'){town.knock(push);pop('Down',why[0].toUpperCase()+why.slice(1),2,4)}else you.crash(why,push)},reach(x,z){if(g.mode==='ride')fig.plant(x*-you.f[2]+z*you.f[0]>0)}});
  {const e=$('#me');e.value=live.L.name;e.onchange=()=>{e.value=live.rename(e.value)};e.onkeydown=k=>{k.stopPropagation();if(k.key==='Enter'||k.key==='Escape')e.blur()}}$('#lift').onclick=()=>{$('#lift').blur();act.lift()};g.cam=kept.cam===1?1:0;$('#view').onclick=()=>{$('#view').blur();act.view()};$('#join').onclick=()=>{$('#join').blur();act.join()}}
const SUN='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',sunny=()=>{const e=$('#sun');e.innerHTML=SUN+'<span></span>';e.lastChild.textContent=NAMES[g.time]};
const step=d=>{let i=g.pick;for(let k=0;k<g.list.length;k++){i=(i+d+g.list.length)%g.list.length;if(!$(`#list [data-i="${i}"]`).hidden)break}choose(i)};
export function choose(i,now){const n=g.list.length;g.pick=i=(i+n)%n;const c=g.course=g.list[i];document.querySelectorAll('#list button').forEach(e=>{const on=+e.dataset.i===i;e.setAttribute('aria-current',on);if(on&&!now)e.scrollIntoView({block:'nearest',behavior:'smooth'})});
  if(!$('#race').disabled)$('#race').textContent=raceLabel();
  const target = targetFor(c);
  $('#start').classList.toggle('challenged', !!target);
  const heading = $('#sel h2'), badge = $('#badge');
  heading.textContent = c.name;
  heading.classList.remove('in');
  if (!now) {
    void heading.offsetWidth;
    heading.classList.add('in');
  }
  badge.dataset.d = c.c.d;
  badge.innerHTML = icon(c.c.d, 14) + '<span></span>';
  const level = DIFF[c.c.d] || 'Run';
  if (target) {
    const gear = invite.sled ? 'Sled' : 'Skis';
    badge.lastChild.textContent = you ? 'Friend challenge · ' + gear + ' · ' + level : gear + ' · ' + raceLabel();
  } else {
    badge.lastChild.textContent = level + ' · ' + bumps(c);
    badge.insertAdjacentHTML('beforeend', row(c.name) + '<span class="rank">' + ranked(c.name) + '</span>');
  }
  $('#say').textContent = c.c.s || '';
  if (!you) return;
  let st=0;for(let k=4;k<c.n;k++)st=Math.max(st,(c.y[k-4]-c.y[k])/(c.s[k]-c.s[k-4]||1));const b=kept.b[best(c)];$('#sums').innerHTML=ui.profile(c)+`<div class="fig4"><div><b>${mi(c.len)} mi</b><span>long</span></div><div><b>${ft(c.drop)} ft</b><span>down</span></div><div><b>${Math.round(Math.atan(st)*57.3)}°</b><span>steepest</span></div><div><b>${pace(c)}</b><span>average</span></div>${b?.t?`<div><b>${tm(b.t)}</b><span>your best</span></div>`:''}</div>`;sunny();light(time(c));
  // start: poised at the top, so that the picture has somebody in it
  place(you,c,HEAD(c),0);fig.hy=null;g.ov0=g.ov?{p:cp.clone(),t:ct.clone()}:null;g.ov=frameOf(c);g.ovt=now?1:0}
function frameOf(c){const n=c.n-1,a=V(c.x[0],c.y[0],c.z[0]),b=V(c.x[n],c.y[n],c.z[n]),d=V(b.x-a.x,0,b.z-a.z);let L=d.length();let lo=1e9,hi=-1e9;d.normalize();const s=V(-d.z,0,d.x);for(let i=0;i<=n;i++){const q=(c.x[i]-a.x)*s.x+(c.z[i]-a.z)*s.z;lo=Math.min(lo,q);hi=Math.max(hi,q)}const mid=(lo+hi)/2,W=Math.max(L,(hi-lo)*1.2,520),C=V((a.x+b.x)/2,(a.y*.5+b.y*.5),(a.z+b.z)/2).addScaledVector(s,mid);const p=C.clone().addScaledVector(d,-W*.90-140);p.y=Math.max(C.y+W*.50+110,ground(clamp(p.x,20,SIZE-20),clamp(p.z,20,SIZE-20))+90);const t=C.clone().addScaledVector(d,W*.18);return{p,t,W,d}}
const ease=t=>t*t*t*(t*(t*6-15)+10);
function overview(dt){const o=g.ov;g.ovt=Math.min(1,g.ovt+dt/1.9);const a=Math.sin(g.t*.05)*.10,q=o.p.clone().sub(o.t).applyAxisAngle(V(0,1,0),a).add(o.t);if(g.ov0&&g.ovt<1){const e=ease(g.ovt);cp.lerpVectors(g.ov0.p,q,e);cp.y+=Math.sin(e*Math.PI)*260;ct.lerpVectors(g.ov0.t,o.t,e)}else{cp.copy(q);ct.copy(o.t)}cam.position.copy(cp);cam.up.set(0,1,0);cam.lookAt(ct);fov=46;if(cam.fov!==fov){cam.fov=fov}
  const w=innerWidth,h=innerHeight;cam.setViewOffset(w,h,w>760?w*.05:0,w>720?h*.13:h*.05,w,h)}
const lc=$('#lines'),lg=lc.getContext('2d'),pv=V();
export function lines(on){if(!big.open)big.strokes(on);if(!on){if(g.drawn){lg.clearRect(0,0,lc.width,lc.height);g.drawn=false}return}g.drawn=true;const k=Math.min(2,devicePixelRatio),w=Math.round(innerWidth*k),h=Math.round(innerHeight*k);if(lc.width!==w||lc.height!==h){lc.width=w;lc.height=h}lg.clearRect(0,0,w,h);lg.lineCap=lg.lineJoin='round';
  const draw=(c,main)=>{const P=[],st=main?1:2;for(let i=0;i<c.n;i+=st){pv.set(c.x[i],c.y[i]+3,c.z[i]);const D=pv.distanceTo(cam.position);let hid=false;if(main)for(let q=1;q<14;q++){const f=1-q/14*.92,x=mix(cam.position.x,c.x[i],f),z=mix(cam.position.z,c.z[i],f);if(x>4&&z>4&&x<SIZE-4&&z<SIZE-4&&ground(x,z)>mix(cam.position.y,c.y[i]+3,f)+3){hid=true;break}}pv.project(cam);if(pv.z>1){P.push(null);continue}P.push([(pv.x*.5+.5)*w,(.5-pv.y*.5)*h,hid,D])}
    const go=(lw,col,f)=>{lg.lineWidth=lw*k;lg.strokeStyle=col;lg.beginPath();let pen=false;for(const p of P){if(!p||!f(p)){pen=false;continue}lg[pen?'lineTo':'moveTo'](p[0],p[1]);pen=true}lg.stroke()};
    if(main){go(5,'#0d1a2b66',p=>!p[2]);go(2.6,'#fff',p=>!p[2]);lg.setLineDash([2*k,9*k]);go(2,'#ffffffa6',p=>p[2]);lg.setLineDash([]);const e=n=>{const p=P[n];if(!p)return;lg.fillStyle='#fff';lg.beginPath();lg.arc(p[0],p[1],6*k,0,7);lg.fill();lg.fillStyle=n?'#0d1a2b':'#ff6a4d';lg.beginPath();lg.arc(p[0],p[1],3.8*k,0,7);lg.fill()};e(0);e(P.length-1)}else{go(1.4,'#ffffff59',()=>true)}};
  draw(g.course,true)}
// the first metres lie under the lift's roof
const HEAD=c=>Math.min(26,c.len*.05);
// ---------- setting off
function place(r,c,s,side){const a=c.at(s),yaw=Math.atan2(-a.dx,-a.dz);r.reset(a.x-a.dz*side,a.z+a.dx*side,yaw)}
export function begin(solo,park=false){g.park=park;hadJump=false;blocked=heldAxis=0;TK.tap=TK.pop=false;const was=g.mode;if(g.pend&&was!=='start')solo=false;else g.pend=false;town.leave();audio.start();audio.resetImpacts();talk.hush();g.solo=!!solo;const c=g.course;kept.last=c.name;keep();doc.classList.remove('end');$('#end').hidden=true;place(you,c,HEAD(c),solo?0:-1.6);place(wren,c,HEAD(c),1.6);you.guided=!!you.sled&&!g.fly&&!park;const b=kept.b[best(c)]||{},pace=clamp(.52+.075*(b.w||0)-.05*Math.max(0,(b.l||0)-1),.42,1);wp=new Pilot(wren,c,{pace,max:9.5+15*pace,play:.45,wide:3.4,phase:1});g.pace=pace;
  playing();
  $('#quickRace').hidden = true;
  g.target=g.solo?0:targetFor(c);
  fig.hy=wfig.hy=null;fig.R=wfig.R=null;Object.assign(g,{clock:0,pts:0,mult:1,chain:0,s:HEAD(c),falls:0,air:0,passes:0,done:false,wt:0,wd:false,turn:0,trail:null,trailT:0,gone:false,down:0,roam:false,treeT:0,bestAir:0,slow:1});for(const q of crowd)q.on=false;fx.wipeAll();
  if(park){
    g.s=86;const a=c.at(g.s),b=c.at(132);
    you.reset(a.x,a.z,Math.atan2(a.x-b.x,a.z-b.z));g.roam=false;
    for(const q of crowd)q.f.show(false);
  }
  if(g.mode==='start'){swoop=1e-4;s0.copy(cp);t0.copy(ct);$('#start').classList.add('gone');setTimeout(()=>{if(g.mode!=='start')$('#start').hidden=true},700)}else{swoop=0;if(!g.fly)veil();chase(1,true)}
  live.spare(2);g.mode='ride';g.wait=swoop?2.7:.7;doc.classList.add('ride');cam.clearViewOffset();const n=(kept.runs=(kept.runs||0)+1);keep();if(you.sled)tip(small?DRAG:SLED,10);else if(!park&&!small&&n===1)tip('<kbd>←</kbd><kbd>→</kbd> turn <kbd>↑</kbd> tuck <kbd>↓</kbd> brake <kbd>space</kbd> hold and let go to jump <kbd>X</kbd> backwards <kbd>M</kbd> map <kbd>V</kbd> view <kbd>drag</kbd> look',10);if(!you.sled&&(park||small&&n===1||n>1&&n<=4))trickTip();trees.Q.far=2300;crowdFill(true);if(g.treat){g.treat=false;g.mult=1.25}if(!g.target&&!g.fly&&!park&&(!you.sled||g.board))town.arrive(was)}
const veil=()=>{const v=$('#veil');v.style.transition='none';v.classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>{v.style.transition='';v.classList.remove('on')}))};
export function toStart(){audio.resetImpacts();town.leave();g.pend=false;talk.hush();g.mode='start';g.paused=false;$('#hold').hidden=true;audio.pause(false);veil();doc.classList.remove('ride','end');$('#end').hidden=true;$('#start').hidden=false;$('#start').classList.remove('gone');swoop=0;g.ov=null;fig.show(true);fig.u.hide.value=0;choose(g.pick,true);g.ovt=1;trees.Q.far=3400;for(const q of crowd){q.on=false;q.f.show(false)}}
let tipT=0,popT=0,popW=0;export const tip=(h,t=6)=>{delete $('#tip').dataset.for;$('#tip').innerHTML=h.replace(/((?:<kbd>[^<]*<\/kbd>)+)([^<]*)/g,'<span>$1$2</span>');$('#tip').classList.add('on');tipT=t};
const pop=(a,b='',t=1.5,w=1)=>{if(popT>0&&w<popW)return;const e=$('#pop');e.children[0].textContent=a;e.children[1].textContent=b;e.classList.add('on');popT=t;popW=w};
const score=(n,a,b,w=1)=>{n=Math.round(n/5)*5;if(n<=0)return;g.chain=3.6;const got=Math.round(n*g.mult);g.pts+=got;g.mult=Math.min(5,g.mult+.25);if(a)pop(a,(b?b+'  ':'')+'+'+got.toLocaleString('en-US'),1.4,w)};
// ---------- everybody else on the hill
function crowdFill(first){if(g.park)return;const near=g.near=g.list.filter(c=>Math.abs(c.x[c.n>>1]-you.p[0])<2600&&Math.abs(c.z[c.n>>1]-you.p[2])<2600&&c.c.d!=='expert');for(const q of crowd){if(!q.on)spawn(q,first)}}
function spawn(q,first){if(!g.near?.length)return;for(let k=0;k<14;k++){const own=Math.random()<.55,c=own?g.course:g.near[Math.random()*g.near.length|0];let s=own?g.s+(first?35:130)+Math.random()*330:Math.random()*c.len;if(s>c.len-60||s<5)continue;const a=c.at(s),d=Math.hypot(a.x-you.p[0],a.z-you.p[2]);if(d<(first?30:110)||d>480)continue;const sd=(Math.random()-.5)*9;q.r.reset(a.x-a.dz*sd,a.z+a.dx*sd,Math.atan2(-a.dx,-a.dz));const v=5+Math.random()*4;q.r.v=[a.dx*v,0,a.dz*v];q.p=new Pilot(q.r,c,{pace:.25+Math.random()*.3,wide:4+Math.random()*6,play:1,max:7+Math.random()*8,lazy:true});q.on=true;q.f.hy=null;q.f.R=null;q.f.show(true);q.late=0;return}}
function others(dt){if(g.park)return;g.ct=(g.ct||0)-dt;if(g.ct<0){g.ct=.6;crowdFill(false)}for(const q of crowd){if(!q.on){q.f.show(false);continue}const r=q.r,dx=r.p[0]-you.p[0],dz=r.p[2]-you.p[2],d=Math.hypot(dx,dz);if(d>520||q.p.s>q.p.c.len-25||(d>70&&dx*you.f[0]+dz*you.f[2]<-55)){q.on=false;q.f.show(false);continue}
    const k=q.p.think(dt,d<16?you:null);r.step(k,dt);r.ev.length=0;meet(r,you,q);talk.near(q,d,r,you);if(r.down){if(!q.f.R)q.f.tumble(r,r.down.push,r.down);q.f.fall(dt);q.late+=dt;if(q.late>9)q.on=false}else{const z=small&&q.f.hy!==null?q.f.lag(r.p,dt,d<14?1:d<40?2:d<120?4:8):dt;if(z)q.f.pose(r,z);if(d<(small?50:110))q.w.run(r,q.f.P,dt,d<50?.35:0)}q.f.mesh.visible=true;q.f.sh.visible=d<(small?50:150)}}
function meet(a,b,q){if(a.down||b.down||a.air!==b.air&&Math.abs(a.p[1]-b.p[1])>1.6)return;const dx=a.p[0]-b.p[0],dz=a.p[2]-b.p[2],d=Math.hypot(dx,dz);if(d>1.05){if(d<2.1&&b===you&&you.speed>9&&(q.pass||0)<g.t-3&&g.mode==='ride'){q.pass=g.t;score(40+you.speed*3,q.wren?'Shoulder to shoulder':'Close pass')}return}const nx=dx/(d||1),nz=dz/(d||1),vn=(a.v[0]-b.v[0])*nx+(a.v[2]-b.v[2])*nz;const m=(1.05-d)/2;a.p[0]+=nx*m;a.p[2]+=nz*m;b.p[0]-=nx*m;b.p[2]-=nz*m;if(vn>=0)return;for(const[r,s]of[[a,1],[b,-1]]){r.v[0]-=nx*vn*.62*s;r.v[2]-=nz*vn*.62*s;r.hit=.5}audio.contact('person',-vn*.7);if(b===you)talk.hush(3,.06);if(-vn>9.5){a.crash('met you',[0,.3,0]);b.crash(q.wren?'met Wren':'met another skier',[0,.3,0])}else if(-vn>5.5)a.crash('was bumped',[0,.3,0])}
// ---------- keys, pad, touch
const K={},TK={x:0,y:0},I={steer:0,tuck:0,brake:0,jump:false,grab:false};const on=(...k)=>k.some(x=>K[x]);
export const act={
  // through his own eyes, or from behind; what was chosen last is kept for next time
  view(){if(g.mode==='load'||g.paused||big.open)return;g.cam=g.cam===1?0:1;kept.cam=g.cam;keep();whoT=0;tip(g.cam?'First person':'Third person',1.4)},
  start(){if(g.mode==='start')begin(false);else if(g.mode==='end')begin(g.solo);else if(g.mode==='lift')g.lift.s=Math.max(g.lift.s,g.lift.l.len-1)},map(v){if(g.mode==='load')return;v=v??!big.open;if(v===big.open)return;if(v){$('#hold').hidden=true;big.say(you.sled?'Drop the sled wherever you want to start. Drag to move the map, scroll or pinch to zoom.':matchMedia('(pointer:coarse)').matches?'Drop the skier wherever you want to start. Two fingers turn and zoom.':'Drop the skier wherever you want to start. Drag the map to move, right-drag to turn, scroll to zoom.')}g.paused=v;for(const k in K)K[k]=false;big.show(v,you,g.mode==='start');audio.pause(v)},
  hold(v){if(big.open||!['ride','lift','arrive','walk'].includes(g.mode))return;g.paused=v??!g.paused;$('#hold').hidden=!g.paused;audio.pause(g.paused)},
  time(){const k=Object.keys(NAMES);g.time=k[(k.indexOf(g.time)+1)%k.length];light(time(g.course));sunny();if(g.mode!=='start')tip(NAMES[g.time],1.6)},
  // onto the nearest lift from wherever you are. again while riding: the next nearest
  lift(){if(!['ride','end','walk','arrive','lift'].includes(g.mode)||g.paused)return;const again=(g.mode==='arrive'||g.mode==='lift')&&g.lifts;if(again)g.liftN=(g.liftN+1)%g.lifts.length;else{const d=l=>Math.hypot(l.bottom.x-you.p[0],l.bottom.z-you.p[2]);g.liftN=0;g.lifts=built.lifts.filter(l=>['chair_lift','gondola'].includes(l.kind)&&l.bottom.x>30&&l.bottom.z>30).sort((a,b)=>d(a)-d(b))}
    const b=g.lifts[g.liftN],f=b.kind==='chair_lift'&&town.S.ready&&places.P.ready&&places.P.ends.find(f=>f.up&&f.lift===b.src),up=`${ft(b.top.g-b.bottom.g)} ft up`;g.pend=false;
    if(f){const c=fromTop(b);g.course=c;g.pick=g.list.indexOf(c);g.board={f,l:b};begin(true);if(g.mode==='arrive'){pop(b.name,up,3,3);return}g.board=null}
    audio.resetImpacts();town.leave();veil();$('#end').hidden=true;doc.classList.remove('end');g.mode='lift';g.lift={l:b,s:3,v:0};fig.show(false);pop(b.name,up,3,3);tip('<kbd>space</kbd> skip to the top <kbd>L</kbd> another lift',5)},
  // to the nearest of the others. again: the one after him
  join(){if(g.mode==='load'||g.paused||big.open)return;const all=live.around(),l=all.filter(q=>q.mode!==live.CHAIR);if(!l.length){tip(all.length?all[0].name+' is on a lift right now.':'Nobody else is on the mountain right now.',3);return}const near=l.findIndex(q=>q.id===g.with),q=l.length>1&&near===0?l[1]:l[0];g.with=q.id;const r=q.r,v=Math.hypot(r.v[0],r.v[2]),n=normal(r.p[0],r.p[2],6),h=Math.hypot(n[0],n[2])||1,d=v>2?[r.v[0]/v,r.v[2]/v]:[n[0]/h,n[2]/h],o=v>2?2:0;
    // behind him if he is moving, else a little above him and pointed at him
    teleport(r.p[0]-d[0]*8+d[1]*o,r.p[2]-d[1]*8-d[0]*o,{v:r.v,to:r.p});pop('Skiing with '+q.name,'Run into them',2.4,3)}};
const fromTop=l=>{const x=l.top.x,z=l.top.z;let best=null,bd=1e9;for(const c of g.list){const q=c.near(x,z,null);if(c.len-q.s<350)continue;const d=Math.abs(q.d)+q.s*.08+(c.c.f?0:25);if(d<bd){bd=d;best=c}}return best};
// how many others are here, and the two buttons under the little map
let whoT=0;function who(dt){whoT-=dt;if(whoT>0)return;whoT=.4;const n=live.count(),out=live.around(),t=n?`${n} ${n===1?'other skier':'others'} here`:live.L.on?'Only you here right now':'';setT($('#who'),t);setT($('#whos'),n?`${n} ${n===1?'other skier is':'others are'} on the mountain now`:'');$('#join').hidden=!out.length;const near=out.filter(q=>q.mode!==live.CHAIR),q=near[0];setT($('#join span'),q&&near.length===1?'Join '+q.name:'Join someone');const riding=g.mode==='arrive'||g.mode==='lift';setT($('#lift span'),riding?'Another lift':'Ride a lift');setT($('#view span'),g.cam===1?'Third person':'First person');$('#view').hidden=g.mode==='walk'||g.mode==='lift';$('#switch').hidden=g.mode!=='ride'||!g.solo||!!g.pend}
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.target.tagName==='INPUT'||e.target.closest?.('#duel,#origin')&&(e.key===' '||e.key==='Enter'))return;const k=e.key.toLowerCase();if($('#race').disabled){
    if (g.list && (k === 'arrowup' || k === 'arrowdown')) {
      e.preventDefault();
      step(k === 'arrowup' ? -1 : 1);
    }
    return;
  }
  if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&!(e.target.closest?.('button')&&k===' '&&g.mode==='start'&&e.target.id!=='race'))e.preventDefault();if(e.repeat)return;padInUse=false;K[k]=true;if(k===' '&&g.mode==='ride'&&!g.paused&&!big.open&&!you.air&&!you.down&&g.wait<=0)TK.pop=true;if(k==='x'){K.xTap=true;if(you?.air)TK.tap=true}
  if(!g.paused&&!big.open&&town.key(k,e))return;if(k==='m'){act.map();return}if(big.open){if(k==='escape')act.map(false);return}
  if(g.paused){K[k]=false;if(k==='r'){act.hold(false);begin(g.solo,g.park)}else if(k==='n')toStart();else act.hold(false);return}
  if(g.mode==='start'){if(k===' '||k==='enter'){if(!e.target.closest?.('button')||e.target.closest('#picks'))act.start(),e.preventDefault()}else if(k==='arrowdown'||k==='arrowright')step(1);else if(k==='arrowup'||k==='arrowleft')step(-1);else if(k==='f')begin(true);else if(k==='b')gear(!you.sled);else if(k==='k')startPark();else if(k==='t')act.time();return}
  if(k===' '&&(g.mode==='end'&&g.endT>.8||g.mode==='lift'))act.start();if(k==='r')begin(g.solo,g.park);if(k==='n')toStart();if(k==='l')act.lift();if(k==='b')gear(!you.sled);if(k==='j')act.join();if(k==='p'||k==='escape'||k==='?')act.hold();if(k==='v')act.view();if(k==='t')act.time();if(k==='h')doc.classList.toggle('clean');if(k==='u')tip(audio.mute()?'Sound off':'Sound on',1.2)});
addEventListener('keyup',e=>{K[e.key.toLowerCase()]=false});addEventListener('blur',()=>{for(const k in K)K[k]=false;for(const k in TK)TK[k]=0;if(g.mode==='ride'&&!g.done&&!navigator.webdriver)act.hold(true)});
$('#park').onclick=startPark;$('#tricks').onclick=()=>{ $('#tricks').blur();act.hold(true) };
$('#quickCross').onpointerdown=e=>{e.preventDefault();TK.tap=true;TK.cross=true;e.currentTarget.setPointerCapture(e.pointerId)};
$('#quickCross').onpointerup=$('#quickCross').onpointercancel=$('#quickCross').onlostpointercapture=()=>TK.cross=false;
$('#race').onclick=()=>begin(false);$('#free').onclick=()=>begin(true);$('#sun').onclick=act.time;$('#hold').onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a==='go'||e.target.id==='hold')act.hold(false);else if(a==='again'){act.hold(false);begin(g.solo,g.park)}else if(a==='map')act.map(true);else if(a==='runs')toStart()};
{const st=$('#stick');let id=null,x0=0,y0=0;st.onpointerdown=e=>{id=e.pointerId;x0=e.clientX;y0=e.clientY;st.setPointerCapture(id);if(g.paused)act.hold(false);else if(g.mode==='end'&&g.endT>1||g.mode==='lift')act.start()};st.onpointermove=e=>{if(e.pointerId===id){TK.x=clamp((e.clientX-x0)/62,-1,1);TK.y=clamp((e.clientY-y0)/66,-1,1)}};st.onpointerup=st.onpointercancel=()=>{id=null;TK.x=TK.y=0};for(const b of document.querySelectorAll('#touch [data-k]')){b.onpointerdown=e=>{e.preventDefault();TK[b.dataset.k]=true;if(b.dataset.k==='cross')TK.tap=true;if(b.dataset.k==='jump'&&g.mode==='ride'&&!g.paused&&!you.air&&!you.down&&g.wait<=0)TK.pop=true;b.setPointerCapture(e.pointerId);if(g.mode==='end'&&g.endT>1)act.start()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{TK[b.dataset.k]=false}}$('#touch .map').onclick=()=>act.map(true);if(matchMedia('(pointer:coarse)').matches)$('#touch').hidden=false}
let padWas={},blocked=0,hadJump=false,heldAxis=0,padInUse=false,airJump=false,hasPad=false;
const readPad=()=>{try{return [...(navigator.getGamepads?.()||[])].find(Boolean)}catch{return null}};
addEventListener('gamepadconnected',()=>{hasPad=true});
addEventListener('gamepaddisconnected',()=>{hasPad=!!readPad();if(!hasPad){padInUse=false;padWas={}}});
function menuPad(){
  const pad=readPad();if(!pad)return;
  const tap=(i,cb)=>{const on=!!pad.buttons[i]?.pressed;if(on&&!padWas[i]){padInUse=true;cb()}padWas[i]=on};
  if(g.paused){tap(9,()=>act.hold(false));tap(0,()=>act.hold(false));return}
  if(g.mode==='start'){tap(12,()=>step(-1));tap(13,()=>step(1));tap(0,()=>act.start());tap(2,startPark);tap(9,()=>act.start())}
  else if(g.mode==='lift'||g.mode==='end')tap(0,()=>act.start());
}
function input(){
  let s=(on('arrowright','d')?1:0)-(on('arrowleft','a')?1:0)+TK.x;
  let t=on('arrowup','w')||TK.tuck?1:0,b=on('arrowdown','s')||TK.brake?1:0;
  let j=!!(on(' ')||TK.jump||TK.pop),gr=on('shift','g')||g.mode==='ride'&&on('q','e')||TK.grab,hand=on('q')?-1:1;
  let cross=!!(K.x||on('c')||TK.cross||TK.tap),reverse=!!K.xTap,pitch=b-t,rx=0;
  K.xTap=false;TK.tap=TK.pop=false;
  const p=readPad();
  if(p){
    const axis=k=>{const v=p.axes[k]||0;return Math.sign(v)*Math.max(0,(Math.abs(v)-.17)/.83)};
    const pressed=k=>!!p.buttons[k]?.pressed;
    s+=axis(0);rx=axis(2);
    pitch+=axis(3)||axis(1);
    t=Math.max(t,p.buttons[7]?.value||0);b=Math.max(b,p.buttons[6]?.value||0);
    j=j||pressed(0);cross=cross||you.air&&pressed(3);
    if(pressed(2)||pressed(4)||pressed(5)){gr=true;hand=pressed(4)?-1:1}
    if(p.buttons.some(b=>b.pressed)||Math.abs(s)>.2||Math.abs(pitch)>.2)padInUse=true;
    const q=(k,f)=>{const d=pressed(k);if(d&&!padWas[k])f();padWas[k]=d};
    q(9,()=>g.mode==='start'?begin():act.hold());
    q(8,()=>act.view());q(3,()=>{if(!you.air)act.view()});q(0,()=>g.mode!=='ride'&&act.start());
    q(1,()=>{if(g.mode==='end')toStart();else reverse=true});
  }
  if(you.sled){I.steer=clamp(s,-1,1);I.tuck=t;I.brake=b;I.jump=j;I.grab=!!gr;I.cross=I.flip=false;I.pitch=I.spinAxis=0;hadJump=j;return I}
  const skiing=g.mode==='ride',air=skiing&&you.air;
  // A tuck carried into a jump isn't a request to somersault. A new vertical
  // input while setting the jump or after takeoff always is.
  if(!j)airJump=false;
  if(air&&j)airJump=true;
  if(!air&&airJump)j=false;
  if(!air&&!hadJump&&!j)blocked=0;
  if(!air&&j&&!hadJump)blocked=heldAxis;
  if(air&&you.airT<=.051&&!you.leapt&&!hadJump&&!you.trick?.init){blocked=heldAxis;if(you.trick)you.trick.init=true}
  if(Math.sign(pitch)!==blocked)blocked=0;
  heldAxis=Math.sign(pitch);
  const setting=skiing&&(j||hadJump||you.wasJump)&&!air;
  const busy=air||setting;
  I.pitch=blocked?0:clamp(pitch+TK.y,-1,1);
  I.spinAxis=clamp(rx||s,-1,1);
  const recover=skiing&&you.recover>0;
  I.steer=setting?0:clamp(s,-1,1)*(recover?1-sst(0,.18,you.recover):1);
  I.brake=busy||recover?0:b;I.tuck=busy||recover?0:t;I.jump=j;
  I.grab=!!gr;I.cross=cross;I.hand=hand;
  I.flip=reverse&&!busy&&!recover;
  hadJump=j;
  return I;
}
// ---------- the ride, step by step
const stand={steer:0,tuck:0,brake:0,jump:false};
// ---------- people who got off the lift and are still standing there, talking
const folk=[];let folkAt=null,folkSaid=0;
function folks(dt){talk.ready();talk.frame();return;const x=you.p[0],z=you.p[2];if(folkAt&&Math.hypot(folkAt[0]-x,folkAt[2]-z)>130){folkAt=null;for(const q of folk)q.f.show(false)}
  if(!folkAt){let t=null;for(const l of built.lifts)if((l.kind==='chair_lift'||l.kind==='gondola')&&Math.hypot(l.top.x-x,l.top.z-z)<75){t=l;break}if(!t||you.speed>9)return;
    let best=null,bs=-1e9;for(let i=0;i<40;i++){const a=i*2.4,d=7+i*.28,px=x+you.f[0]*5+Math.cos(a)*d,pz=z+you.f[2]*5+Math.sin(a)*d;if(px<20||pz<20||px>SIZE-20||pz>SIZE-20)continue;let tree=9;trees.around(px,pz,6,(k,q)=>{tree=Math.min(tree,q)});if(tree<4)continue;const dx=px-x,dz=pz-z,ah=dx*you.f[0]+dz*you.f[2],sd=Math.abs(-dx*you.f[2]+dz*you.f[0]),n=normal(px,pz,1);const s=(ah>0?3:0)-Math.abs(sd-6)-(sd<4?20:0)-(1-n[1])*60;if(s>bs){bs=s;best=[px,pz]}}if(!best)return;
    if(!folk.length)for(let i=0;i<3;i++)folk.push({r:new Ride(0,0,0),f:new Figure(someone(i*4+11),1)});folkAt=[best[0],ground(...best)+1.5,best[1]];folkSaid=0;folk.forEach((q,i)=>{const a=i*2.09+.5;q.r.reset(best[0]+Math.cos(a)*1.75,best[1]+Math.sin(a)*1.75,Math.atan2(Math.cos(a),Math.sin(a))+.75);q.f.hy=null;q.f.R=null;q.f.show(true)})}
  const d=Math.hypot(folkAt[0]-x,folkAt[2]-z);folk.forEach((q,i)=>{const r=q.r;r.t+=dt;if(r.down){if(!q.f.R)q.f.tumble(r,r.down.push,r.down);q.f.fall(dt);return}meet(r,you,q);talk.near(q,Math.hypot(r.p[0]-x,r.p[2]-z),r,you);r.v=[0,0,0];r.n=r.sl(r.p[0],r.p[2]);r.p[1]=r.lie(r.p[0],r.p[2]);r.steer=Math.sin(g.t*.4+i*2)*.12;q.f.pose(r,dt)});
  if(d<28&&folkSaid<g.t&&folk.every(q=>!q.r.down)&&!talk.busy(1)){folkSaid=g.t+45;talk.chat(()=>folkAt)}}
// Snow spray follows the same contacts that drive the sound.
let puffs=0,puffT=0;const cloud=(p,v,n,k)=>{puffs=Math.min(26,puffs+(g.t-puffT)*130);puffT=g.t;n=Math.min(n,Math.floor(puffs));if(n>0){puffs-=n;fx.burst(p,v,n,k)}};
function spray(h){if(h.slide){if(Math.random()<Math.min(.7,h.v*.04))cloud(h.p,h.go,Math.min(4,1+Math.round(h.v*.18)),.3+Math.min(.45,h.v*.018));return}
  if(h.kind===4)return;
  if(h.p[1]-snow(h.p[0],h.p[2])<.35)cloud(h.p,h.go,Math.min(9,Math.round(h.v*(h.kind?.5:1))),.3+Math.min(.5,h.v*.04))}
function ride(dt){const c=g.course;if(g.wait>0){folks(dt);g.wait-=dt;fig.pose(you,dt);if(!g.solo)wfig.pose(wren,dt);if(g.wait<=0){pop(g.roam&&g.off>60?'Fresh tracks':g.park?'Groove Park':g.solo?c.name:'Go!',g.park?'Three jumps · Take off at the blue lines':g.solo?'':g.target?'Beat '+duration(g.target):'Beat Wren to the bottom',1.3,3);audio.chime(2);g.gone=true;for(const r of[you,wren]){const push=g.park?11.5:you.sled&&!g.roam&&!town.S.calm.on?5:3.2;r.v[0]=r.f[0]*push;r.v[2]=r.f[2]*push}}wfig.show(!g.solo);others(dt);return}
  const i=g.done?{...stand,brake:g.endT>.8?1:.4,steer:g.endSide||0}:town.ease_(g.bot?g.bot.think(dt):you.sled&&you.guided&&!g.roam&&!town.S.calm.on?guide(you,input(),c,g.s,g.off||0):input(),dt);if(!g.done)g.clock+=dt;{const n=Math.max(1,Math.ceil(dt*120-.05));for(let q=0;q<n;q++){you.step(i,dt/n);if(i.flip)i.flip=false}}
  for(const[k,o]of you.ev){if(k==='take'){if(o.up>2.2)audio.pop()}else if(k==='land'){audio.land(o.hard,you.powder,o.rock);fx.burst(you.p,you.v,Math.round(10+o.hard*7),.6+o.hard*.09);const result=o.result;
    if(o.t>.45||result?.text){
      g.air+=o.t;g.bestAir=Math.max(g.bestAir,o.t);
      const landed=result?.text,style=result?.style||0;
      if(landed&&$('#tip').dataset.for==='trick'){tipT=0;delete $('#tip').dataset.for}
      const line=landed?(result.rough?'Rough landing':you.bk?'Landed switch':'Clean landing')+' · ':'';
      score(o.t*110+style,landed||(o.t>1.6?'Huge air':'Air'),line+o.t.toFixed(1)+' s',landed?3:2)
    }}else if(k==='strike')audio.contact(o.material,o.v);
    else if(k==='rock'){audio.contact('rock',o.v,o.part||'skis');if(g.t>(g.rockT||0)||o.v>2.5){g.rockT=g.t+.09;fx.burst(o.p,you.v,Math.round(3+o.v*2),.35+o.v*.05)}}
    else if(k==='crash'){
      talk.hush(3,.06);
      if(o.landing!==undefined)audio.land(o.landing,you.powder,o.rock,true);
      g.falls++;(g.log=g.log||[]).push([you.down.why,Math.round(g.s)]);g.mult=1;g.chain=0;g.turn=0;pop('Down',you.down.why[0].toUpperCase()+you.down.why.slice(1),2.2,4)}}you.ev.length=0;
  const q=c.near(you.p[0],you.p[2],g.s,90);g.s=q.s;g.off=Math.abs(q.d);if(g.roam&&(g.off>45||q.s>=c.len-5)&&g.t>(g.rt||0)){g.rt=g.t+2;const n=pickCourse(you.p[0],you.p[2]);if(n[0]!==c){g.course=n[0];g.s=n[1]}}
  if(you.down){g.down+=dt;if(!fig.R||g.down<=dt*1.5){g.hurt=0;g.at=Math.max(you.speed,...[you.down.low||[0,0,0]].map(v=>Math.hypot(...v)));fig.tumble(you,you.down.push,you.down);fig.u.hide.value=0}fig.fall(dt,spray);audio.tumble(fig.R,cam);if(!g.hurt&&g.down>1.3){g.hurt=1;const w=you.down.why;pop(w[0].toUpperCase()+w.slice(1),`${Math.round(mph(g.at))} mph, ${Math.max(1,Math.round(fig.R.g))} g`,2.6,4)}const p=fig.P.pelvis;you.p=[p[0],p[1],p[2]];if(!fig.R.bad)you.v=[...fig.R.B.pelvis.v];if((g.down>1&&(on(' ','arrowleft','arrowright','arrowup')||TK.jump||TK.x))||fig.R.still>.6+Math.min(1.5,fig.R.g*.035)||g.down>9.5)rise()}
  else{fig.pose(you,dt);wake.run(you,fig.P,dt);
    if(!g.done){g.chain=Math.max(0,g.chain-dt);if(!g.chain&&g.mult>1)g.mult=Math.max(1,g.mult-dt*1.6);
      const v=you.speed;if(!you.air&&you.cv>.42&&v>8){g.turn+=(you.cv-.3)*v*dt*3.4;g.turnT=.3}else if(g.turn>0){g.turnT-=dt;if(g.turnT<=0){if(g.turn>34)score(g.turn,you.sled?g.turn>80?'Power slide':'Drift':you.bk?'Backwards carve':g.turn>95?'Railed it':g.turn>62?'Clean carve':'');g.turn=0}}
      if(you.near<1.5&&v>8.5&&g.t>g.treeT){g.treeT=g.t+1.1;g.passes++;score(30+v*4*(1.6-you.near),you.near<.5?'Threaded it':'Tree line')}if(you.brush>.2&&Math.random()<.4)fx.burst([you.p[0],you.p[1]+1.2,you.p[2]],you.v,2,.4);
      if(you.steer*(g.ls||0)<0&&Math.abs(you.steer)>.35&&v>5&&!you.air){fig.plant(you.steer>0);audio.click();g.ls=you.steer}if(Math.abs(you.steer)>.35)g.ls=you.steer}}
  // Wren
  if(!g.solo){if(!g.wd){const gap=wp.s-g.s,m=clamp(g.pace+(gap>55?-.22:gap>22?-.11:gap<-45?.10:0),.30,1);wp.o.pace=m;wp.o.max=8.5+16*m;if(wren.down){g.wdn=(g.wdn||0)+dt;if(!wfig.R)wfig.tumble(wren,wren.down.push,wren.down);wfig.fall(dt);if(g.wdn>3.2){g.wdn=0;wfig.R=null;wfig.hy=null;const a=c.at(wp.s+2);wren.reset(a.x,a.z,Math.atan2(-a.dx,-a.dz));wren.v=[a.dx*4,0,a.dz*4]}}else{const k=wp.think(dt,you);wren.step(k,dt/2);wren.step(k,dt/2);wren.ev.length=0;meet(wren,you,g.wq||(g.wq={wren:true}));wfig.pose(wren,dt);wwake.run(wren,wfig.P,dt,.7)}if(wp.s>=c.end){g.wd=true;g.wt=g.clock}}else if(!wren.down){wren.step({...stand,brake:1},dt/2);wren.step({...stand,brake:1},dt/2);wren.ev.length=0;wfig.pose(wren,dt);wwake.run(wren,wfig.P,dt,.7)}}wfig.show(!g.solo);
  others(dt);folks(dt);
  if(!g.done&&g.s>=c.end&&g.off<90){if(g.solo){if(!g.gone2&&!g.roam){g.gone2=true;pop('Bottom of '+c.name,'',2.4,3);tip('<kbd>L</kbd> ride the lift <kbd>R</kbd> again from the top <kbd>N</kbd> trail map',9)}}else finish()}else if(g.s<c.end-60)g.gone2=false;if(g.done){g.endT+=dt;if(g.endT>1.1&&g.mode!=='end'){g.mode='end';show()}}}
// ---------- anywhere on the mountain
const pickCourse=(x,z)=>{let b=null,bd=1e9;for(const c of g.list){const q=c.near(x,z,null);const d=Math.abs(q.d)+Math.max(0,200-(c.len-q.s))*.5+(c.c.f?0:8);if(d<bd){bd=d;b=[c,q.s]}}return b};
function teleport(x,z,by){if(Math.abs(ground(x,z)-1897.92)<.06){big.say('That is Lake Tahoe. Pick somewhere with snow.',true);return}const from=cam.position.clone();
  for(let k=0;k<8;k++){let m=null;trees.around(x,z,2,(i,d)=>{if(!m||d<m[1])m=[i,d]});if(!m)break;const t=M.T,dx=x-t.x[m[0]],dz=z-t.z[m[0]],l=Math.hypot(dx,dz)||1;x+=dx/l*1.6+.1;z+=dz/l*1.6}
  act.map(false);const[c,s]=pickCourse(x,z);if(g.mode==='start'){$('#start').classList.add('gone');$('#start').hidden=true}g.mode='ride';g.course=c;g.pick=g.list.indexOf(c);light(time(c));g.fly=true;begin(true);g.fly=false;const n=normal(x,z,6),a=c.at(s),flat=Math.hypot(n[0],n[2])<.05;you.reset(x,z,flat?Math.atan2(-a.dx,-a.dz):Math.atan2(-n[0],-n[2]));fig.show(true);fig.hy=null;g.s=s;g.off=Math.abs(c.near(x,z,null).d);g.roam=true;g.wait=2.5;for(const q of crowd)q.on=false;crowdFill(true);chase(1,true);swoop=1e-4;doc.classList.add('drop');setTimeout(()=>doc.classList.remove('drop'),3400);s0.copy(from);t0.set(x,ground(x,z),z);tip('<kbd>M</kbd> trail map <kbd>X</kbd> ski backwards <kbd>N</kbd> pick a race',6);
  // beside somebody who is on the move: at his pace, and at once
  if(by){swoop=0;doc.classList.remove('drop');veil();if(Math.hypot(by.v[0],by.v[2])>2){you.reset(x,z,Math.atan2(-by.v[0],-by.v[2]));you.v=[by.v[0],0,by.v[2]]}else you.reset(you.p[0],you.p[2],Math.atan2(you.p[0]-by.to[0],you.p[2]-by.to[2]));g.wait=0;g.gone=true;fig.hy=null;chase(1,true)}}
function rise(){talk.recovered(you.down.why,!g.solo&&wren,you);audio.recover();live.spare(1.8);const c=g.course,p=you.p;let x=p[0],z=p[2];for(let k=0;k<6;k++){let m=null;trees.around(x,z,1.7,(i,d)=>{if(!m||d<m[1])m=[i,d]});if(!m)break;const t=M.T,dx=x-t.x[m[0]],dz=z-t.z[m[0]],l=Math.hypot(dx,dz)||1;x+=dx/l*1.5+.1;z+=dz/l*1.5}let a=c.at(g.s+10),yaw=Math.atan2(-(a.x-x),-(a.z-z));if(g.roam){const n=normal(x,z,6);yaw=Math.atan2(-n[0],-n[2])}else if(g.off>120){a=c.at(g.s);x=a.x;z=a.z;yaw=Math.atan2(-a.dx,-a.dz)}const tp=you.top;you.reset(x,z,yaw);you.top=tp;you.v=[you.f[0]*2.5,0,you.f[2]*2.5];fig.R=null;fig.hy=null;g.down=0;fx.burst(you.p,[0,0,0],26,.6)}
function finish(){
  if (!g.solo && !g.target) talk.finish(!g.wd, () => wren.p);
  g.done=true;g.endT=0;g.endSide=Math.random()<.5?-.5:.5;const c=g.course,b=kept.b[best(c)]=kept.b[best(c)]||{};g.won=!g.wd;g.old=b.t;const par=c.len/11;g.bonus=Math.max(0,Math.round((par-g.clock)*40/5)*5);g.pts+=g.bonus;if(g.won)b.w=(b.w||0)+1,b.l=0;else b.l=(b.l||0)+1;g.rec=!b.t||g.clock<b.t;if(g.rec)b.t=g.clock;g.recP=!(b.p>=g.pts);if(g.recP)b.p=g.pts;keep();audio.chime(2);
  // Wren still has some way to go: how long it takes at this pace
  if(!g.wd)g.wt=g.clock+Math.max(.1,(c.end-wp.s)/Math.max(6,wren.speed))}
function show(){
  const e = $('#end'), title = e.querySelector('h2'), by = e.querySelector('.by');
  // A friend challenge compares the two finish times, independently of Wren.
  $('#podium').hidden = !!g.target;
  if (g.target) {
    const ticks = tenths(g.clock);
    title.textContent = difference(ticks, g.target);
    by.textContent = 'You ' + duration(ticks) + ' · Target ' + duration(g.target);
  } else {
    const d = Math.abs(g.wt - g.clock);
    title.textContent = g.won ? 'You beat Wren' : 'Wren got there first';
    ui.podium(g.won);
    by.textContent = d < .05 ? you.sled ? 'by a runner' : 'by a ski tip' : 'by ' + d.toFixed(1) + ' seconds';
  }
  const S=[[tm(g.clock),g.rec?(g.old?'Your best time yet':'Time'):`Time, best ${tm(kept.b[best(g.course)].t)}`],[g.pts.toLocaleString('en-US'),g.bonus?`Points, ${g.bonus} for time`:'Points'],[Math.round(mph(you.top))+' mph','Top speed'],[ft(g.course.drop)+' ft','Vertical'],[g.bestAir.toFixed(1)+' s','Longest air'],[String(g.falls),g.falls===1?'Fall':'Falls']];const l=e.querySelector('dl');l.replaceChildren(...S.map(([a,b])=>{const v=document.createElement('div'),x=document.createElement('dd'),y=document.createElement('dt');x.textContent=a;y.textContent=b;v.append(x,y);if(/^Your best/.test(b))v.className='best';return v}));const go=e.querySelector('.go');go.innerHTML='<button type="button">Race again <kbd>space</kbd></button><button type="button">Ride the lift <kbd>L</kbd></button><button type="button">New run <kbd>N</kbd></button>';[act.start,act.lift,toStart].forEach((f,i)=>go.children[i].onclick=()=>{go.children[i].blur();f()});
  offerRace(g.course, you.sled, g.clock, g.target);
  e.hidden = false;
  e.querySelector('.card').scrollTop = 0;
  doc.classList.add('end');
}
function lift(dt){const L=g.lift,l=L.l,far=l.len-6;L.v+=(clamp(Math.min(L.s*.5+3,(far-L.s)*.4+2),2,24)-L.v)*Math.min(1,dt*1.5);L.s+=L.v*dt;const at=s=>l.up>0?s:l.len-s,a=[0,0,0],b=[0,0,0];built.seat(l,at(L.s),a);built.seat(l,at(Math.min(far,L.s+70)),b);cam.position.set(a[0],a[1]-(l.kind==='gondola'?2.2:3.5),a[2]);const back=g.look2||0;ct.set(b[0]+Math.sin(g.t*.17)*26*1,b[1]-9,b[2]+Math.cos(g.t*.13)*26);cam.up.set(0,1,0);cam.lookAt(ct);cam.fov=66;cp.copy(cam.position);you.p=[a[0],ground(a[0],a[2]),a[2]];others(dt);
  if(L.s>=far-1){const x=l.top.x,z=l.top.z;let best=null,bd=1e9;for(const c of g.list){const q=c.near(x,z,null);if(c.len-q.s<350)continue;const d=Math.abs(q.d)+q.s*.08+(c.c.f?0:25);if(d<bd){bd=d;best=[c,q.s]}}g.course=best[0];g.pick=g.list.indexOf(best[0]);begin(true);g.wait=.4;const a=best[0].at(best[1]+6);you.reset(a.x,a.z,Math.atan2(-a.dx,-a.dz));g.s=best[1];fig.show(true);chase(1,true);tip(`Top of ${l.name}. <kbd>N</kbd> trail map`,4)}}
// ---------- the camera
// It never shakes. It keeps level, it glides over the smooth shape of the hill rather than over the bumps, and nothing that happens to him (a landing, a rock, a fall)
// reaches it except as a slow drift. Please keep it so: no hand-held sway, no rumble at speed, no tilt in the turns. Shaking pictures give people headaches.
const dn=V(),want=V(),wt_=V(),fp=V(),fv=V(),aim=V(),UP0=V(0,1,0);let op=null,ops=null,opw=null;
const wn=(t,s)=>Math.sin(t*1.7+s)*.5+Math.sin(t*2.9+s*2.1)*.3+Math.sin(t*5.3+s*.7)*.2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// something that comes to rest where it should be without a jerk and without swinging past
const spring=(o,to,w,dt)=>{const j=dt*w*w,z=1/(1+2*dt*w+dt*j);o.v=(o.v+j*(to-o.x))*z;o.x+=o.v*dt;return o.x},still=x=>({x,v:0});
// follows a moving point: goes along at its pace, and takes up any sudden change of pace or place over a moment
const track=(o,p,w,dt)=>{let v=(p-o.p)/dt;if(Math.abs(v-o.pv)*dt>.25)v=o.pv;const e={x:o.x-(p-v*dt),v:o.v-v};spring(e,0,w,dt);o.x=p+e.x;o.v=e.v+v;o.p=p;o.pv=v;return o.x},at0=(p,v)=>({x:p,v,p,pv:v});
// the hill without its bumps: the mean of the ground some way ahead, behind and to the sides
const WL=[[-1,.08],[-.66,.15],[-.33,.18],[0,.18],[.33,.18],[.66,.15],[1,.08]];
function lay(x,z,R){let s=0;for(const[k,w]of WL)for(let q=-1;q<2;q++)s+=w*(q?.25:.5)*ground(clamp(x+dn.x*k*R-dn.z*q*2,3,SIZE-3),clamp(z+dn.z*k*R+dn.x*q*2,3,SIZE-3));return s}
const snowAt=(x,z)=>snow(clamp(x,3,SIZE-3),clamp(z,3,SIZE-3));
// the way the camera faces. it swings in behind him by itself: hardly at all for the to and fro of short turns, faster once he really heads somewhere else, and a little ahead into the turn
const hd={y:0,v:0,lead:0};
function heading(dt,snap){const r=you,h=Math.hypot(r.v[0],r.v[2]),sp=sst(1,4,h);let dx=mix(r.f[0],r.v[0]/(h||1),sp),dz=mix(r.f[2],r.v[2]/(h||1),sp);if(r.air&&r.trick&&h<3){dx=-Math.sin(r.trick.course);dz=-Math.cos(r.trick.course)}else if(h<1&&r.bk){dx=-dx;dz=-dz}
  const c=g.course.at(g.s+8+r.speed*.8),b=g.course.at(Math.max(0,g.s-4)),ax=c.x-b.x,az=c.z-b.z,al=Math.hypot(ax,az)||1;let y=Math.atan2(dx,dz);if(!r.down){const d=wrap(Math.atan2(ax/al,az/al)-y);y+=d*.30*(1-sst(.7,1.4,Math.abs(d)))*(1-sst(20,32,g.off||0))}
  if(snap){hd.y=y;hd.v=0;hd.lead=0}else{if(r.down)y=hd.y;else hd.lead+=((r.air?0:clamp((r.g||0)*-.20,-.20,.20))-hd.lead)*(1-Math.exp(-dt*2));const e=wrap(y+(r.down?0:hd.lead)-hd.y),w=(r.down||r.air?1.6:mix(1.8,3.9,sst(.25,1,Math.abs(e))))*(h<2?.8:1),o={x:0,v:hd.v};spring(o,e,w,dt);hd.v=o.v;hd.y=wrap(hd.y+o.x)}
  dn.x=Math.sin(hd.y);dn.z=Math.cos(hd.y)}
// trunks and rises between the camera and him: how near it has to come to see past them
function clearWay(x,y,z,B,sx,sz){let n=B;const r=you;trees.around(r.p[0]-dn.x*B*.5,r.p[2]-dn.z*B*.5,B*.5+2,(i,d)=>{const t=M.T,tx=t.x[i]-r.p[0],tz=t.z[i]-r.p[2],L=Math.hypot(x-r.p[0],z-r.p[2])||1,ux=(x-r.p[0])/L,uz=(z-r.p[2])/L,al=tx*ux+tz*uz,ac=Math.abs(tx*uz-tz*ux),w=.42+Math.min(1.1,t.h[i]*.075);if(al>.9&&al<L+.7&&ac<w)n=Math.min(n,Math.max(2.5,al-1.1))});return n}
const rig={x:null};
function chase(dt,snap){dt=Math.max(dt,1e-4);const r=you,tall=innerHeight>innerWidth,filming=g.cam===0;if(!rig.x||Math.hypot(r.p[0]-rig.x.x,r.p[2]-rig.z.x)>30)snap=true;heading(dt,snap);
  if(op&&!filming)op.sh.visible=false;
  // his speed as the camera sees it changes gently, whatever he runs into
  if(snap)rig.sp=still(r.speed);else spring(rig.sp,r.speed,2.2,dt);const sp=Math.max(0,rig.sp.x),fast=sst(8,29,sp),R=4+sp*.42;
  const gx=g.cam===1&&!r.down&&!(r.air&&r.trick?.label),B0=(filming&&r.sled&&!r.down?mix(4.05,4.72,sst(5,26,sp))*(tall?1.21:1):filming?mix(4.7,5.9,sst(3,20,sp))*(tall?1.12:1):mix(4.1,5.6,sst(4,28,sp)))*(r.down?filming?1.1:1.35:1),side=(r.sled?1.26:.55)*Math.sign(g.camSide||1);
  // where he is, how far the hill's smooth shape he stands or flies, and how much room there is behind him
  const L=lay(r.p[0],r.p[2],R),gapT=r.p[1]-L+(r.down?.45:r.sled?.685:1.16);
  if(snap){rig.x=at0(r.p[0],r.v[0]);rig.z=at0(r.p[2],r.v[2]);rig.gap=still(gapT);rig.B=still(B0);rig.up=still(0);rig.top=null}
  else{const w=gx?9:r.down?2.8:4.2;track(rig.x,r.p[0],w,dt);track(rig.z,r.p[2],w,dt);spring(rig.gap,gapT,2+3*sst(.8,2.4,Math.abs(gapT-rig.gap.x)),dt)}
  const X=rig.x.x,Z=rig.z.x,nr=clearWay(X-dn.x*B0-dn.z*side,0,Z-dn.z*B0+dn.x*side,B0);if(snap)rig.B.x=nr;else spring(rig.B,nr,nr<rig.B.x?4:1.5,dt);
  const ox=fp.x,oz=fp.z;fp.x=clamp(X-dn.x*rig.B.x-dn.z*side,14,SIZE-14);fp.z=clamp(Z-dn.z*rig.B.x+dn.x*side,14,SIZE-14);if(snap)fv.set(r.v[0],0,r.v[2]);else if(dt>1e-4){const k=1-Math.exp(-dt*10);fv.x+=((fp.x-ox)/dt-fv.x)*k;fv.z+=((fp.z-oz)/dt-fv.z)*k}
  // its height: so much over the smooth hill, and in good time a little more where a rise would hide him or the snow comes close
  const LX=lay(X,Z,R),hB=lay(fp.x,fp.z,R)+(filming?r.sled?1.78-fast*.27:1.60-fast*.30:mix(1.9,2.2,sst(4,28,sp))),y1=LX+rig.gap.x;let need=(ground((fp.x+X)/2,(fp.z+Z)/2)+.75-(hB+y1-.4)/2)*2;for(const q of[0,.25,.5])need=Math.max(need,snowAt(fp.x+fv.x*q,fp.z+fv.z*q)+.95-hB);need=clamp(need,0,9);if(snap)rig.up.x=need;else spring(rig.up,need,need>rig.up.x?5:1.4,dt);
  const ey=Math.max(hB+rig.up.x,snowAt(fp.x,fp.z)+.4),ah=filming?1+sp*.05:3.4+sp*.16;
  cp.set(fp.x,ey,fp.z);const floating=r.air&&r.trick?sst(.0,.22,r.airT)*sst(0,.30,r.trick.left):0;
  aim.set(X+dn.x*ah,filming?mix(y1,r.p[1]+.95,floating*.75):mix(y1,lay(X+dn.x*ah,Z+dn.z*ah,R)+rig.gap.x,.35),Z+dn.z*ah);ct.copy(aim);
  const fovT=filming?tall?mix(62,80,fast):mix(49,73,fast):58+20*sst(6,36,sp);if(snap)fov=fovT;else fov+=(fovT-fov)*(1-Math.exp(-dt*1.6));post.Q.fast=filming?r.sled?.67+1.3*fast:1+2.2*fast:1;
  cam.position.copy(cp);cam.up.copy(UP0);cam.lookAt(aim);cam.fov=fov;if(filming)cam.rotateX(r.sled?.034:.050);
  // through the goggles: his place, but not the nodding of his head. a fall takes the picture gently out behind him, and back again once he is up
  if(g.cam!==1||snap||swoop){rig.top=null;rig.in=still(gx&&!swoop?1:0)}else spring(rig.in,gx?1:0,gx?3.2:4.5,dt);const inn=rig.in.x;fig.u.hide.value=0;
  if(g.cam===1&&!swoop&&inn>.002){const P=fig.P.top,f=r.f,bk=(fig.a.bk||0)>.3,yT=bk?hd.y:Math.atan2(mix(f[0],dn.x,.45),mix(f[2],dn.z,.45)),near=P&&!r.down&&Math.hypot(P[0]-r.p[0],P[1]-r.p[1],P[2]-r.p[2])<2.5,q=rig.top||(rig.top={y:hd.y,v:0,h:still(r.sled?1.17:1.72),f:still(.05),t:null});
    if(!r.down){const o={x:0,v:q.v};spring(o,wrap(yT-q.y),5,dt);q.v=o.v;q.y=wrap(q.y+o.x)}const sx=Math.sin(q.y),sz=Math.cos(q.y),D=10+sp*.5,tT=(lay(X+sx*D,Z+sz*D,R)-LX)/D;if(!q.t)q.t=still(tT);else spring(q.t,tT,2.5,dt);spring(q.h,near?P[1]-r.p[1]:r.sled?1.17:1.72,2.5,dt);spring(q.f,near?(P[0]-r.p[0])*sx+(P[2]-r.p[2])*sz:.05,2.5,dt);
    const x=X+sx*(q.f.x-.09),z=Z+sz*(q.f.x-.09),y=Math.max(LX+rig.gap.x-(r.sled?.685:1.16)+q.h.x-.10,snowAt(x,z)+.5),k=inn>.998?1:clamp(inn,0,1),q0=cam.quaternion.clone();if(k>.93)fig.u.hide.value=r.sled?1.25:Math.abs(lk.x)>.35?2:1;
    want.set(x,y,z);wt_.set(x+sx*10,y-5.3+q.t.x*8,z+sz*10);cam.position.copy(want);cam.lookAt(wt_);cam.quaternion.slerpQuaternions(q0,cam.quaternion.clone(),k);cam.position.lerpVectors(cp,want,k);cam.position.y=Math.max(cam.position.y,snowAt(cam.position.x,cam.position.z)+.4);cam.fov=mix(fov,86+8*Math.min(1,sp/30),k)}
  if(filming){if(!op){op=new Figure(KIT.you,1);op.mesh.visible=false;opw=new fx.Wake();ops=new Ride(0,0,0);ops.phone=true}const t=g.t;ops.f=[dn.x,0,dn.z];const gy=ops.lie(fp.x,fp.z);Object.assign(ops,{p:[fp.x,gy,fp.z],v:[fv.x,0,fv.z],n:ops.sl(fp.x,fp.z),steer:wn(t*.5,2)*.3,tuck:0,skid:0,slip:0,g:wn(t*.5,2)*.25,air:false,t,vyS:0});op.sh.visible=true;op.pose(ops,dt);opw.run(ops,op.P,dt,0)}
  // Rounding just before landing can push ease above 1. A negative base
  // raised to 1.35 makes the camera position, then the next frame, invalid.
  if(swoop){swoop=Math.min(1,swoop+dt/2.6);const e2=Math.min(1,ease(swoop)),q1=cam.quaternion.clone(),o=cam.position.clone();cam.position.lerpVectors(s0,o,1-Math.pow(1-e2,1.35));cam.position.y=Math.max(cam.position.y,ground(clamp(cam.position.x,3,SIZE-3),clamp(cam.position.z,3,SIZE-3))+mix(26,1.2,e2));wt_.lerpVectors(t0,aim,ease(Math.min(1,swoop*1.35)));cam.lookAt(wt_);cam.quaternion.slerp(q1,Math.pow(e2,6));if(!filming)cam.fov=mix(46,fov,e2);if(swoop>=1)swoop=0}}
// ---------- looking around: hold the mouse button and drag. riding it swings about the skier, through the goggles and on the lift it turns the head
const lk={x:0,y:0,tx:0,ty:0,id:null,px:0,py:0,rest:9},lq=new T.Quaternion(),la=V(),lp=V(),UP=V(0,1,0);g.lk=lk;
addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button>2||g.mode==='load'||g.paused||e.target.closest?.('button,nav,a,input,#end'))return;lk.id=e.pointerId;lk.px=e.clientX;lk.py=e.clientY;doc.classList.add('look')});
addEventListener('pointermove',e=>{if(e.pointerId!==lk.id)return;if(!e.buttons){lookEnd();return}lk.tx-=(e.clientX-lk.px)*.0052;lk.ty=clamp(lk.ty-(e.clientY-lk.py)*.0036,-.75,.95);lk.px=e.clientX;lk.py=e.clientY;lk.rest=0});
const lookEnd=()=>{lk.id=null;doc.classList.remove('look');lk.tx=Math.atan2(Math.sin(lk.tx),Math.cos(lk.tx));lk.x=lk.tx+Math.atan2(Math.sin(lk.x-lk.tx),Math.cos(lk.x-lk.tx))};addEventListener('pointerup',e=>{if(e.pointerId===lk.id)lookEnd()});addEventListener('pointercancel',()=>lookEnd());addEventListener('blur',()=>lookEnd());addEventListener('contextmenu',e=>{if(!e.target.closest?.('a,input'))e.preventDefault()});
function look(dt){if(lk.id===null){lk.rest+=dt;const go=g.mode==='ride'&&you.speed>3,own=go&&Math.abs(you.steer)>.3;if(lk.rest>(own?.12:go?.45:1.6)){const k=Math.exp(-dt*(go?3.6:2.2));lk.tx*=k;lk.ty*=k}}const e=1-Math.exp(-dt*16);lk.x+=(lk.tx-lk.x)*e;lk.y+=(lk.ty-lk.y)*e;if(swoop||Math.abs(lk.x)+Math.abs(lk.y)<5e-4)return;
  const head=g.mode==='lift'||g.mode==='ride'&&g.cam===1&&!you.down;la.set(1,0,0).applyQuaternion(cam.quaternion);la.y=0;la.normalize();lq.setFromAxisAngle(la,lk.y);cam.quaternion.premultiply(lq);if(!head){if(g.mode==='start')lp.copy(ct);else lp.set(you.p[0],you.p[1]+(you.sled?.69:1.05),you.p[2]);cam.position.sub(lp).applyQuaternion(lq)}
  lq.setFromAxisAngle(UP,lk.x);cam.quaternion.premultiply(lq);if(!head){cam.position.applyQuaternion(lq).add(lp);const x=clamp(cam.position.x,3,SIZE-3),z=clamp(cam.position.z,3,SIZE-3);cam.position.y=Math.max(cam.position.y,snow(x,z)+(g.mode==='start'?25:.35))}cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert()}
// ---------- what is written on the picture
function airHud(){
  const skiing=g.mode==='ride'&&!you.down&&!g.done;
  const trick=skiing&&you.air&&you.trick;
  const charging=skiing&&!trick&&you.charge>0;
  const jumping=trick&&(trick.label||you.leapt||trick.left+you.airT>.51);
  $('#hud').classList.toggle('jumping',charging||!!jumping);
  $('#tricks').hidden=!skiing||!!you.sled;
  $('#quickCross').hidden=!trick||small;
  $('#touch').classList.toggle('airborne',!!trick);
  $('#touch').classList.toggle('set',charging);
}
function trickTip(){
  const touch='Hold Jump, then release. Swipe sideways to spin or vertically to flip.';
  const pad='Hold A / ✕ and release to jump. Stick to rotate, bumpers to grab, ✕ in the air to cross.';
  const keys='<kbd>Space</kbd> hold, then release to jump <kbd>←</kbd><kbd>→</kbd> spin <kbd>↑</kbd><kbd>↓</kbd> flip <kbd>X</kbd> cross skis <kbd>G</kbd> grab';
  tip(padInUse?pad:small?touch:keys,g.park?13:10);$('#tip').dataset.for='trick';
}
function startPark(){
  const n=g.list.findIndex(c=>c.name==='Groove Park');choose(n,true);
  $('#park').blur();g.pend=false;begin(true,true);
}

const mc=$('#mini');let hudT=0;const setT=(e,t)=>{if(e.textContent!==t)e.textContent=t};
function hud(dt){airHud();tipT-=dt;if(tipT<0)$('#tip').classList.remove('on');popT-=dt;if(popT<0)$('#pop').classList.remove('on');hudT-=dt;if(hudT>0)return;hudT=1/30;const c=g.course;if(small)setT($('#touch [data-k=tuck] span'),you.sled&&you.speed<5?'Push':'Tuck');setT($('#speed b'),String(Math.round(mph(you.speed))));ui.gauge(mph(you.speed));ui.track(!g.roam&&g.mode==='ride',clamp(g.s/c.end,0,1),g.solo?null:clamp((g.wd?c.end:wp?.s||0)/c.end,0,1));$('#pts em').style.setProperty('--chain',clamp((g.chain||0)/3.6,0,1));setT($('#alt'),`${ft(you.p[1])} ft`);setT($('#pts b'),g.pts.toLocaleString('en-US'));setT($('#pts em'),g.mult>1.01?`×${(Math.round(g.mult*4)/4)}`:'');const ck=$('#clock');ck.hidden=false;ck.classList.toggle('solo',!!g.solo);const lost=g.roam&&g.off>60;setT(ck.children[0],lost?'Off the runs':g.solo?c.name:tm(g.clock));if(g.solo)setT(ck.children[1],lost?`${c.name} is ${mi(Math.max(161,g.off))} mi away`:`${mi(Math.max(0,c.len-g.s))} mi to go`);else{const d=(g.s-(g.wd?c.end:wp?.s||0))*3.28084;ck.children[1].className=d>=0?'up':'';setT(ck.children[1],g.target?'Target '+duration(g.target):g.wd&&!g.done?'Wren is down':Math.abs(d)<8?'Level with Wren':`${Math.abs(Math.round(d/5)*5)} ft ${d>0?'ahead of':'behind'} Wren`)}
  mini(mc,you,c,g.solo?null:wren,g.s,live.around());
  let b=null,bd=1e9;const X=you.p[0],Z=you.p[2];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of runGrid.get(((X>>5)+i)+((Z>>5)+j)*512)||[]){const d=Math.hypot(q[0]-X,q[1]-Z);const r=M.map.runs[q[2]];if(d<Math.max(9,r.w*.6)&&d<bd){bd=d;b=r}}const mine=g.off<14&&M.map.runs.find(r=>r.n===c.name);if(mine)b=mine;const nm=b?.n||null;if(g.solo&&nm&&nm!==c.name&&g.off>20&&nm===g.trail){const k=g.list.find(k=>k.name===nm);if(k){const q=k.near(X,Z,null);if(Math.abs(q.d)<g.off){g.course=k;g.s=q.s;g.off=Math.abs(q.d);g.roam=true}}}
  {const L=cam.getWorldDirection(pv),w=trail.back(you,g,L),far=w.off>w.half+10;ui.lost(far&&!g.done&&!you.down&&g.mode==='ride'&&!swoop&&w.off<600,w.ang,`${g.course.name}, ${Math.max(10,Math.round(w.off*3.28084/10)*10)} ft`)}if(nm!==g.trail){if(nm!==g.tn){g.tn=nm;g.tt=g.t}else if(g.t-g.tt>(nm?.45:1.2)){g.trail=nm;const e=$('#trail');if(nm){e.innerHTML=icon(b.d,15)+'<span></span>';e.lastChild.textContent=nm;e.classList.add('on')}else e.classList.remove('on')}}}
export function frame(dt){if(hasPad&&!big.open&&(g.paused||g.mode!=='ride'))menuPad();live.frame(dt);who(dt);trail.show(g.mode==='ride'&&!g.done&&!big.open);if(big.open){lines(false);big.frame(dt);return 0}if(g.paused)return 0;g.t+=dt;
  if(g.mode==='start'){fig.pose(you,dt);wfig.show(false);overview(dt);look(dt);cam.updateProjectionMatrix();lines(true);audio.ride(you,false);return dt}lines(false);
  if(town.frame(dt)){if(g.mode==='walk'||g.mode==='arrive'){if(g.mode==='arrive')look(dt)}hud(dt);audio.ride(you,false);cam.updateProjectionMatrix();return dt}town.others(dt);if(g.mode!=='ride')town.idle();
  if(g.mode==='lift'){lift(dt);hud(dt);audio.ride(you,false)}else{const e=g.done?Math.max(.45,1-g.endT*.4):1;ride(dt*e);chase(dt*e,false);town.riding(dt*e);trail.update(you,g,dt);hud(dt);audio.ride(you,true)}look(dt);cam.updateProjectionMatrix();return dt}
// ---------- what the walking part needs from here
export const kit={g,fig:()=>fig,wfig:()=>wfig,swoop:v=>{swoop=v},veil,chase,tip,pop,input,map:()=>act.map(true),clearFolk(){for(const q of crowd){q.on=false;q.f.show(false)}},toRun(){const c=g.course;veil();place(you,c,HEAD(c),g.solo?0:-1.6);place(wren,c,HEAD(c),1.6);fig.hy=wfig.hy=null;g.s=HEAD(c);g.wait=.9;g.clock=0;chase(1,true)}};
town.setup(kit).catch(e=>console.error(e));
