// What people say: when you hit them, nearly hit them, get back up, or stand about at the top of a lift. Clips and scripts: ../voices
import {bus,shelf} from './audio.js';import {small} from './data.js';import {cam} from './core.js';
const G={"close":["near_left","near_bro","near_scream","near_track","near_behind","near_dad","near_sprayed","near_impressed","near_nope","near_lesson","near_leftright","near_inches","near_dude","near_pair","near_friends","near_sorry","near_you_left","near_you_comin","near_you_phew"],"wren":["wren_pass","wren_down","wren_win","wren_lose","wren_collide"],"gondola":["g_burger","g_wedding","g_blackjack","g_boots","g_traffic","g_lesson","g_work","g_retired","g_airbnb","g_mitten"]};
const buf={},bag={},now=()=>performance.now()/1000;let live=[],lastNear=-9,queued=false;export const log=[];
const S=small?shelf(4,id=>`voice/${id}.mp3`):null;
const get=id=>S?S.get(id):buf[id]||(buf[id]=fetch(`voice/${id}.mp3`).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(b=>bus().A.decodeAudioData(b)).catch(()=>{delete buf[id];return null}));
// fetched one after the other once somebody is skiing, the short reactions first
export async function ready(){if(queued||!bus().A)return;queued=true;for(const k of['gondola','close','wren'])for(const id of G[k]||[])await(S?S.fetch(id):get(id))}
const pick=k=>{if(!bag[k]?.length)bag[k]=[...G[k]].sort(()=>Math.random()-.5);return bag[k].pop()};
export const busy=(rank=0)=>live.some(v=>v.rank>=rank);
export const hush=(below=9,t=.25)=>{const{A}=bus();for(const v of live)if(v.rank<below&&!v.end){v.end=true;v.g.gain.setTargetAtTime(0,A.currentTime,t/3);v.s.stop(A.currentTime+t)}};
// at: () => [x,y,z] of who is talking, or nothing if it is you. rank: who is heard when two would talk at once
export async function say(k,o={}){const{A,out}=bus(),id=G[k]?pick(k):k,rank=o.rank||1;if(!A||busy(rank))return false;log.push(id);const v={id,rank,at:o.at,vol:o.vol||1,s:{stop(){}},g:{gain:{setTargetAtTime(){}}}};hush(rank);live.push(v);const drop=()=>{live=live.filter(e=>e!==v)};const b=await get(id);if(!b||v.end){drop();return false}
  if(o.wait)await new Promise(r=>setTimeout(r,o.wait*1000));if(v.end){drop();return false}const s=v.s=A.createBufferSource(),g=v.g=A.createGain(),p=v.p=A.createStereoPanner(),f=v.f=A.createBiquadFilter();f.type='lowpass';s.buffer=b;s.connect(f);f.connect(g);g.connect(p);p.connect(out);g.gain.value=0;place(v,true);s.start();s.onended=()=>{drop();o.then?.()};return true}
function place(v,at){if(!v.g.connect||v.end)return;const{A}=bus();let gain=v.vol*1.5,pan=0,cut=12000;if(v.at){const a=v.at(),dx=a[0]-cam.position.x,dy=a[1]-cam.position.y,dz=a[2]-cam.position.z,d=Math.hypot(dx,dy,dz),e=cam.matrixWorld.elements;pan=Math.max(-.8,Math.min(.8,(dx*e[0]+dy*e[1]+dz*e[2])/(d+2)));gain*=Math.min(1,9/(d+1));if(d>70)gain=0;cut=Math.max(1800,12000-d*170)}const t=A.currentTime;if(at){v.g.gain.setValueAtTime(gain,t);v.p.pan.value=pan;v.f.frequency.value=cut}else{v.g.gain.setTargetAtTime(gain,t,.08);v.p.pan.setTargetAtTime(pan,t,.08);v.f.frequency.setTargetAtTime(cut,t,.1)}}
export const frame=()=>{for(const v of live)place(v)};
// ---------- what the game reports
const spot=r=>()=>r.p;
export function near(q,d,r,you){const t=now();if(d>4.6||r.down||you.down||you.speed<7||t-lastNear<5||t-(q.said||-99)<15)return;const rel=Math.hypot(you.v[0]-r.v[0],you.v[2]-r.v[2]);if(rel<3.2)return;lastNear=t;q.said=t;if(q.wren)say('wren_pass',{rank:2,at:spot(r)});else say('close',{rank:2,at:spot(r)})}
// Only Wren, if she is actually there when you get up. No canned crash
// conversations over the rider's voice or the next run.
export function recovered(why,wren,you){
  if(!wren||wren.down||busy()||Math.hypot(wren.p[0]-you.p[0],wren.p[2]-you.p[2])>22)return;
  say(why==='met Wren'?'wren_collide':'wren_down',{rank:2,at:spot(wren)});
}
export const finish=(won,at)=>say(won?'wren_lose':'wren_win',{rank:3,wait:1.6,at});
export const chat=at=>say('gondola',{rank:1,at,vol:1.15});
