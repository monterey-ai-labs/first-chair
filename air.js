// Rotation is separate from the path through the air. A turn never steers the flight.
import {snow,clamp,mix,sst} from './data.js';
const PI=Math.PI, TAU=2*PI, abs=Math.abs;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const approach=(x,y,t)=>x+clamp(y-x,-t,t);
export const flight=(r)=>({
  launch:r.yaw,back:r.bk, course:Math.hypot(r.v[0],r.v[2])>1?Math.atan2(-r.v[0],-r.v[2]):r.yaw,
  power:r.charge, left:0, check:0, twist:0, pitch:0, roll:0, torque:0,
  spinGoal:0, flipGoal:0, spinStart:0, flipStart:0, spinSign:0, flipSign:0,
  cross:0, grab:0, crossed:0, held:0, grip:1, tuck:0, 
  crossUntil:0, grabUntil:0, label:''
});
// Find the first intersection with the actual snow ahead. Only used to plan how
// far to turn and when to extend. Actual impact comes from the collision solver.
function remaining(r,gravity){
  let [x,y,z]=r.p,[u,v,w]=r.v;
  let prev=Math.max(0,y-snow(x,z)),h=.05;
  for(let t=h;t<4;t+=h){
    const drag=1-.0024*Math.hypot(u,v,w)*h;
    u*=drag;w*=drag;v=v*drag-gravity*h;
    x+=u*h;z+=w*h;y+=v*h+.5*gravity*h*(h-1/120);
    const gap=y-snow(x,z);
    if(gap<=0)return t-h+h*prev/(prev-gap||1);
    prev=gap;
  }
  return 4;
}
function name(a,spin,flips,cross,grab){
  let list=[];
  if(flips){
    const type=spin?(a.flipSign<0?'Misty':'Cork'):(a.flipSign<0?'Frontflip':'Backflip');
    list.push((flips===1?'':flips===2?'Double ':flips===3?'Triple ':flips+'× ')+type);
  }
  if(spin)list.push(spin+'°');
  if(cross)list.push('Iron Cross');
  if(grab)list.push(cross?'Grab':a.grip<0?'Left grab':'Right grab');
  return (a.back&&list.length?'Switch ':'')+list.join(' ');
}
export function airborne(r,i,dt,gravity){
  const a=r.trick,t=r.airT;
  if(!i.jump)a.released=true;
  const airPress=a.released&&i.jump;
  if(t>=a.check){a.left=remaining(r,gravity);a.check=t+(a.left<.45?.042:.09)}
  else a.left=Math.max(0,a.left-dt);
  const left=a.left, own=r.leapt||a.spinGoal||a.flipGoal||i.cross||i.grab||airPress||t>.07&&t+left>.62;
  const h=Math.hypot(r.v[0],r.v[2]),dir=own&&abs(i.spinAxis??i.steer)>.26?-Math.sign(i.spinAxis??i.steer):0;
  const flip=own&&abs(i.pitch)>.33?Math.sign(i.pitch):0;
  // A tap commits the first half turn or somersault. Holding through the set
  // links further turns if the trajectory leaves enough room to recover.
  if(!a.spinGoal&&dir&&left>.29){
    a.spinSign=dir;a.spinStart=t;a.spinGoal=dir*PI;
  }
  if(!a.flipGoal&&flip&&left>.52){
    a.flipSign=flip;a.flipStart=t;a.flipGoal=flip*TAU;
  }
  const s=abs(a.spinGoal-r.spun),f=abs(a.flipGoal-a.pitch);
  if(dir&&dir===a.spinSign&&t-a.spinStart>.13&&s<2.6&&left>(s+PI)/9.65+.08)a.spinGoal+=dir*PI;
  if(flip&&flip===a.flipSign&&t-a.flipStart>.23&&f<3.3&&left>(f+TAU)/9.7+.13)a.flipGoal+=flip*TAU;
  if((i.cross||airPress)&&!a.prevCross&&left>.13)a.crossUntil=t+.31;
  if(i.grab&&!a.prevGrab&&left>.13){a.grabUntil=t+.31;a.grip=i.hand||1}
  a.prevCross=i.cross||airPress;a.prevGrab=i.grab;
  const cross=(i.cross||airPress||t<a.crossUntil)&&left>.035,grab=(i.grab||t<a.grabUntil)&&left>.035;
  const stretch=sst(.045,.23,left),load=sst(.005,.14,t)*stretch;
  a.cross=approach(a.cross,cross?load:0,dt*7.8);
  a.grab=approach(a.grab,grab?load:0,dt*7.8);
  if(a.cross>.64)a.crossed+=dt;
  if(a.grab>.65)a.held+=dt;
  r.grab=a.grab>.3;
  const somersault=a.flipGoal&&f>.22,twist=a.spinGoal&&s>.18;
  const target=Math.max(somersault?1:twist?.62:.12,grab?1:cross?.7:0);
  a.tuck=approach(a.tuck,load*target,dt*8);
  // Inertia drops as the knees and arms come in. A bounded spotting assist
  // chooses how tightly to turn and checks the final part of the movement.
  const inertia=1-.39*a.tuck-.055*a.grab;
  const drive=5.65+.57*a.power+.38*sst(6,24,h);
  function advance(angle,goal,rate,isFlip,age,holding){
    const gap=goal-angle,d=abs(gap);
    const limit=drive/inertia*(isFlip?1:1.25)*(age<.06?.84:1);
    const finish=left-(holding?.046:.105);
    const pace=d/Math.max(.04,finish);
    const brake=Math.sqrt(2*(isFlip?57:68)*d);
    const wanted=Math.sign(gap)*Math.min(limit,brake,Math.max(pace,(isFlip?4.9:4.35)/inertia));
    const next=approach(rate,wanted,dt*(isFlip?65:78));
    const delta=next*dt;
    return d<.001||abs(delta)>=d?[goal,0]:[angle+delta,next];
  }
  [r.spun,r.spin]=advance(r.spun,a.spinGoal,r.spin,false,t-a.spinStart,dir===a.spinSign);
  [a.pitch,a.torque]=advance(a.pitch,a.flipGoal,a.torque,true,t-a.flipStart,flip===a.flipSign);
  const yawError=wrap(a.launch-a.course-(a.back?PI:0));
  // Set the edges parallel with the fall line, including for a switch landing.
  const assist=sst(.42,.04,left)*sst(.02,.25,t)*clamp(yawError,-.6,.6);
  r.yaw=a.launch+r.spun-assist;
  r.f=[-Math.sin(r.yaw),0,-Math.cos(r.yaw)];
  a.roll=a.flipGoal&&a.spinGoal?.48*a.spinSign*Math.sin(.5*a.pitch)*stretch:0;
  a.twist=approach(a.twist,clamp(r.spin*.058,-.4,.4)*stretch,dt*5);
  const pitchPath=Math.atan2(r.v[1],Math.max(4,h));
  const n=left<.32?r.sl(r.p[0],r.p[2]):r.n;
  const slope=Math.atan2(-n[0]*r.f[0]-n[2]*r.f[2],n[1]);
  const tip=mix(clamp(pitchPath*.54,-.62,.42)*Math.cos(r.yaw-a.course),slope,sst(.32,.03,left));
  r.tip+=wrap(tip-r.tip)*(1-Math.exp(-dt*12));
  a.label=name(a,Math.round(abs(a.spinGoal)/PI)*180,Math.round(abs(a.flipGoal)/TAU),a.cross>.08||a.crossed>.05,a.grab>.08||a.held>.05);
}
// Resolve what was actually completed, never award the planned trick.
export function touchdown(r,across,impact){
  const a=r.trick, angle=abs(wrap(a.pitch)),yaw=abs(r.spun),turns=Math.round(yaw/PI);
  const err=abs(yaw-turns*PI),flipCount=Math.round(abs(a.pitch)/TAU);
  const spin=err<.64?turns*180:0,flips=angle<.58?flipCount:0;
  const cross=a.crossed>.055,grab=a.held>.06;
  const failed=angle>.82?'missed the flip':a.spinGoal&&across>1.02?'caught an edge':a.cross>.67?'crossed skis on landing':'';
  const rough=across>.52||angle>.42||impact>9.55||a.grab>.59||a.cross>.5||abs(a.torque)>7;
  const text=name(a,spin,flips,cross,grab);
  const style=(spin*1.1+flips*470+(flips&&spin?185:0)+(cross?130+a.crossed*65:0)+(grab?110+a.held*95:0))*(a.back?1.15:1);
  return {text,failed,rough,style:Math.round(style*(rough?.55:1)),spin,flips,cross,grab};
}
