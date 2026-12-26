import {flight,airborne,touchdown} from './air.js';
// How skis move over snow. Knows nothing about drawing. The same rules for you, for Wren and for everybody else on the hill.
import {M,snow,ground,surf,normal,clamp,mix,sst,SIZE} from './data.js';import {around,radius} from './trees.js';import {lifts} from './built.js';import * as rocks from './rocks.js';
export const GR=9.81;const HOLD={groom:11.8,bump:9.6,deep:9.0};
let posts=null,houses=null;
const solid=()=>{posts=new Map();const put=(x,z,r,w)=>{const k=(x>>5)+(z>>5)*512;(posts.get(k)||posts.set(k,[]).get(k)).push([x,z,r,w])};for(let i=0;i<M.map.pylons.length;i++)put(M.map.pylons[i][0],M.map.pylons[i][1],.6,'a lift tower');houses=M.map.buildings.filter(b=>b.r).map(b=>{const n=b.p.length/2;let x=0,z=0,r=0;for(let i=0;i<n;i++){x+=b.p[i*2]/n;z+=b.p[i*2+1]/n}for(let i=0;i<n;i++)r=Math.max(r,Math.hypot(b.p[i*2]-x,b.p[i*2+1]-z));return{x,z,r,p:b.p,n,name:b.n}})};
/** Trunks and lift towers within R metres, for a body that flies about there: [x, z, how thick, how high up it goes, contact kind (2 trunk, 5 tower)]. */
export function solids(x,z,R,out=[]){out.length=0;around(x,z,R,k=>{const t=M.T;out.push([t.x[k],t.z[k],t.h[k]<3.5?.05:radius(k),t.y[k]+t.h[k]*.8,2])});if(!posts)solid();for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=posts.get(((x>>5)+a)+((z>>5)+b)*512);if(l)for(const q of l)if(Math.hypot(q[0]-x,q[1]-z)<R+1)out.push([q[0],q[1],q[2],1e9,5])}return out}
/** The nearest wall of a house: [which way it looks (x,z), how far away; under 0 inside] or null. */
export function wall(x,z){if(!posts)solid();for(const h of houses){if(Math.hypot(h.x-x,h.z-z)>h.r+1.2)continue;let ins=false,bd=1e9,nx=0,nz=0;for(let i=0,j=h.n-1;i<h.n;j=i++){const ax=h.p[j*2],az=h.p[j*2+1],bx=h.p[i*2],bz=h.p[i*2+1];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)ins=!ins;const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),ex=x-ax-dx*t,ez=z-az-dz*t,d=Math.hypot(ex,ez);if(d<bd){bd=d;nx=ex/(d||1);nz=ez/(d||1)}}
  if(ins)return[-nx,-nz,-bd];if(bd<1)return[nx,nz,bd]}return null}
export class Course{
  constructor(c){this.c=c;this.name=c.n;const p=c.p,n=this.n=p.length/2;this.x=new Float32Array(n);this.z=new Float32Array(n);this.s=new Float32Array(n);this.y=new Float32Array(n);for(let i=0;i<n;i++){this.x[i]=p[i*2];this.z[i]=p[i*2+1];this.y[i]=ground(p[i*2],p[i*2+1]);if(i)this.s[i]=this.s[i-1]+Math.hypot(this.x[i]-this.x[i-1],this.z[i]-this.z[i-1])}this.len=this.s[n-1];this.drop=this.y[0]-this.y[n-1];this.end=this.len-Math.min(26,this.len*.05)}
  at(s,o={}){s=clamp(s,0,this.len-.01);let a=Math.min(this.n-2,Math.max(0,Math.floor(s/this.len*(this.n-1))));while(a>0&&this.s[a]>s)a--;while(a<this.n-2&&this.s[a+1]<=s)a++;const f=(s-this.s[a])/(this.s[a+1]-this.s[a]||1);o.x=mix(this.x[a],this.x[a+1],f);o.z=mix(this.z[a],this.z[a+1],f);o.y=mix(this.y[a],this.y[a+1],f);const i=Math.max(0,a-1),j=Math.min(this.n-1,a+2),dx=this.x[j]-this.x[i],dz=this.z[j]-this.z[i],l=Math.hypot(dx,dz)||1;o.dx=dx/l;o.dz=dz/l;return o}
  near(x,z,s0,R=60){let b=1e9,bs=s0||0,side=0;for(let i=0;i<this.n-1;i++){if(s0!=null&&(this.s[i+1]<s0-R||this.s[i]>s0+R))continue;const ax=this.x[i],az=this.z[i],dx=this.x[i+1]-ax,dz=this.z[i+1]-az,l=dx*dx+dz*dz||1,t=clamp(((x-ax)*dx+(z-az)*dz)/l,0,1),ex=x-ax-dx*t,ez=z-az-dz*t,d=ex*ex+ez*ez;if(d<b){b=d;bs=mix(this.s[i],this.s[i+1],t);side=dx*ez-dz*ex>0?1:-1}}return{s:bs,d:Math.sqrt(b)*side}}
}
// where he can be hit: ahead along the skis, up from the snow, how thick, and how much of him a knock there moves
const BODY=[[.78,.19,.06,.4],[.42,.18,.07,.6],[0,.27,.16,1],[0,.55,.20,1],[0,.98,.24,1],[0,1.40,.22,1]],SLED=[[.81,.22,.145,.6],[.39,.29,.24,.8],[0,.37,.31,1],[-.2,.64,.23,1],[-.17,.99,.19,1],[-.63,.2,.16,.6]];
export class Ride{
  constructor(x,z,yaw){this.reset(x,z,yaw)}
  // yaw: 0 looks north (-z), grows to the left
  reset(x,z,yaw){Object.assign(this,{p:[x,snow(x,z),z],v:[0,0,0],yaw,f:[-Math.sin(yaw),0,-Math.cos(yaw)],n:[0,1,0],steer:0,tuck:0,brake:0,skid:0,slip:0,charge:0,air:false,airT:0,g:0,hit:0,deep:0,powder:0,grab:false,tip:0,spin:0,spun:0,wasJump:false,trick:null,recover:0,guided:false,t:0,down:null,parked:false,leapt:false,side:1,vyS:0,bump:0,ev:[],fall:null,top:0,dist:0,near:1e9,cv:0,jumpTo:true,look:null,bk:false,pivot:0})}
  get speed(){return Math.hypot(this.v[0],this.v[1],this.v[2])}
  say(k,o){this.ev.push([k,o])}
  // i: {steer -1..1, tuck 0..1, brake 0..1, jump held, grab}
  step(i,dt){
    // never let one bad number spread: go back to the last good place
    if(!(this.p[0]+this.p[1]+this.p[2]+this.v[0]+this.v[1]+this.v[2]+this.yaw+this.steer+this.g+this.vyS<1e9)){const k=this.ok||[100,100,0];this.reset(k[0],k[1],k[2])}else this.ok=[this.p[0],this.p[2],this.yaw];if(!(i.steer<=1))i.steer=0;
    if(this.down)return;this.t+=dt;const x=this.p[0],z=this.p[2];
    const go=(k,v,r)=>{this[k]+=(v-this[k])*(1-Math.exp(-dt*r))};const Q=this.quick?1:0;go('steer',clamp(i.steer,-1,1),Q?(i.steer*this.steer<0?24:Math.abs(i.steer)<Math.abs(this.steer)?17:18):i.steer*this.steer<0?9:6.5);go('hit',0,4.5);
    const sp=this.speed;this.top=Math.max(this.top,sp);this.dist+=sp*dt;
    this.recover=Math.max(0,this.recover-dt);
    if(this.air){this.airT+=dt;go('tuck',i.tuck,5);const drag=.0024*sp;for(const k of[0,1,2])this.v[k]-=this.v[k]*drag*dt;this.v[1]-=GR*dt;for(const k of[0,1,2])this.p[k]+=this.v[k]*dt;
      // on the sled there are no tricks: he hangs on, leans a little, and comes down the way he left
      if(this.sled){const c0=Math.atan2(-this.v[0],-this.v[2]),e0=Math.atan2(Math.sin(this.yaw-c0),Math.cos(this.yaw-c0)),want=clamp((-this.steer*.38-e0)*7,-4,4);
        const b=-this.steer*.55*dt,cb=Math.cos(b),sb=Math.sin(b),vx=this.v[0],vz=this.v[2];this.v[0]=vx*cb+vz*sb;this.v[2]=vz*cb-vx*sb;this.spin+=(want-this.spin)*(1-Math.exp(-dt*8));this.yaw+=this.spin*dt;this.spun+=this.spin*dt;this.f=[-Math.sin(this.yaw),0,-Math.cos(this.yaw)];this.grab=!!i.grab;this.tip+=(Math.atan2(this.v[1],Math.hypot(this.v[0],this.v[2]))*.75-this.tip)*(1-Math.exp(-dt*4))}
      else if(Q)airborne(this,i,dt,GR);
      else{this.tip+=(Math.atan2(this.v[1],Math.hypot(this.v[0],this.v[2]))*.75-this.tip)*(1-Math.exp(-dt*4))}
      const y=this.lie(this.p[0],this.p[2]);
      if(this.p[1]<=y){this.p[1]=y;this.land()}this.jumpTo=false;return this.touch()}
    // ---- on the snow
    const on=this.stone();if(on&&!this.was&&sp>1)this.say('rock',{v:Math.min(2.4,.5+sp*.12),p:[...this.p]});this.was=!!on;const n=on?on.n:this.sl(x,z);this.n=n;const grav=[GR*n[1]*n[0],GR*n[1]*n[1]-GR,GR*n[1]*n[2]];   // the part of the weight that pulls along the slope
    const gm=surf(x,z,0),mg=surf(x,z,1),off=1-sst(.25,.6,Math.max(gm,mg));this.off=off;go('powder',off,2);go('deep',off*(1-.65*sst(6,22,sp)),4);
    let f=[-Math.sin(this.yaw),0,-Math.cos(this.yaw)];const d=f[0]*n[0]+f[2]*n[2];f=[f[0]-n[0]*d,-n[1]*d,f[2]-n[2]*d];let l=Math.hypot(...f);f=f.map(a=>a/l);const r=[f[1]*n[2]-f[2]*n[1],f[2]*n[0]-f[0]*n[2],f[0]*n[1]-f[1]*n[0]];
    let vf,vr;if(this.sled)[vf,vr]=this.slide(i,dt,go,{f,r,n,grav,on,off,mg,sp});else{
    const hold=mix(mix(HOLD.groom,HOLD.bump,mg),HOLD.deep,off)*(1-(Q?.22:.32)*this.tuck)*(1+.10*sst(12,30,sp))*(Q?1.62:1);   // quick: the one with the arrow keys turns harder than anybody could, so that he does what he is told
    // braking throws the skis across the way; the stick says to which side, else the last one
    const vh=Math.hypot(this.v[0],this.v[2]);if(Math.abs(this.steer)>.3)this.side=Math.sign(this.steer);go('brake',i.brake,Q?13:7);go('tuck',i.brake>.1||i.jump?0:i.tuck*(sp>3?1:.4),Q?7:4.2);
    const course=vh>.6?Math.atan2(-this.v[0],-this.v[2]):this.yaw;let del=this.yaw-course;del=Math.atan2(Math.sin(del),Math.cos(del));
    if(i.flip&&!i.jump&&!this.wasJump&&!this.pivot&&this.sw){this.pivot=Math.PI;this.pside=Math.abs(this.steer)>.2?-Math.sign(this.steer):1}
    const back=Math.abs(del)>(this.sw?1.571:1.75);this.bk=back&&vh>.6;                                                                                   // riding backwards after half a spin
    const e=back?Math.atan2(Math.sin(del-Math.PI),Math.cos(del-Math.PI)):del;
    // hands off the keys: he goes where his skis point. the hill neither turns him nor tips him over
    const own=Q?Math.min(1,Math.max(Math.abs(this.steer)/.25,this.brake*2)):1,ea=back?e:Math.sign(e)*Math.max(0,Math.abs(e)-.14*(1-own));
    const rate=this.steer*Math.min(Q?3:1.75,hold*1.02/Math.max(sp,3.2))*(1+.55*this.brake);
    const wantSlip=-this.side*this.brake*mix(.35,1.22,sst(1,9,sp));let turnRate=-rate;
    if(this.brake>.04)turnRate+=clamp((wantSlip-e)*5.2,-3.6,3.6)*this.brake;else turnRate+=-ea*mix(3.4,2.4,Math.abs(this.steer))*(sp>1?1:0)*(back&&!this.sw?0:1);
    if(this.pivot>0){const q=Math.min(this.pivot,7.2*dt);this.pivot-=q;turnRate=this.pside*q/dt}   // hopping the skis round to ride the other way
    if(back&&!this.sw)turnRate+=clamp(-del*2.2,-3,3)*(this.brake>.1?1:.55);
    this.yaw+=turnRate*dt;
    // speed along and across the skis
    vf=this.v[0]*f[0]+this.v[1]*f[1]+this.v[2]*f[2];vr=this.v[0]*r[0]+this.v[1]*r[1]+this.v[2]*r[2];const a0=grav[0]*f[0]+grav[1]*f[1]+grav[2]*f[2],a1=grav[0]*r[0]+grav[1]*r[1]+grav[2]*r[2];
    const N=GR*n[1]+Math.abs(this.g)*3;// drag as it is on a real hill: 80 kg, thin air at 2,700 m, .75 m2 standing, .32 m2 in a tuck; waxed skis on packed snow, more in bumps and powder
    const mu=(on?.38:.26*rocks.bare(n[1]))+mix(mix(.040,.056+.021*Math.max(0,sp-4),mg),.075,off)+this.brake*(Q?.27:.05);const cd=mix(.0042,.0019,this.tuck)*(1+off*.35)+off*.0012;
    vf+=a0*dt;vr+=a1*dt;const sk=Math.abs(Math.atan2(vr,Math.abs(vf)+.001));const v0=Math.hypot(vf,vr);
    const pv=this.pivot>0;const slide=pv?.3:Math.max(sst(.10,.75,sk),this.brake>.04?Math.min(.9,this.brake*1.4)*sst(.02,.25,sk):0);let cap=mix(hold*1.45,hold*mix(.72,.86,off),slide)*(pv?.1:1)*(1-.55*this.brake*(1-Math.min(1,Math.abs(this.steer)*1.2)));const wantA=-vr*14,aL=clamp(wantA,-cap,cap);
    if(slide<.35&&v0>1&&!pv&&this.brake<.12){ // a clean edge bends the way and keeps the pace
      const th=clamp(-Math.atan2(vr,Math.abs(vf)),-cap*1.0/v0*dt*1.0,cap/v0*dt);const c=Math.cos(th),s=Math.sin(th)*Math.sign(vf||1),keep=1-Math.min(Math.abs(th),Math.abs(rate)*dt*1.25+Math.abs(th)*slide)*(.20+.5*slide+.10*off);const f2=(vf*c-vr*s)*keep,r2=(vr*c+vf*s)*keep;this.latA=th*v0/dt*-0+((r2-vr)/dt);vf=f2;vr=r2}
    else{const q=clamp(aL*dt,-Math.abs(vr),Math.abs(vr));this.latA=q/dt;vr+=q;const s=Math.sign(vf),dec=(1.2+4.4*slide)*dt;vf=Math.abs(vf)<dec?0:vf-s*dec*slide}
    const fr=(mu*N+cd*v0*v0)*dt,s=Math.max(0,1-fr/Math.max(v0,.001));vf*=s;vr*=s;if(v0<.35&&Math.abs(a0)<mu*N*1.4&&!i.tuck&&this.brake<.1){vf*=1-dt*4}
    if(sp<6.2&&i.tuck>.3&&!i.jump)vf+=Math.min(2.4,(6.2-sp)*.95)*dt*(vf<0?-1:1)*(.7+.5*Math.sin(this.t*7)**2);                       // skating off
    if(Q){if(this.brake>.2&&sp<1.2)this.parked=true;else if(i.tuck>.3||Math.abs(i.steer)>.3||sp>2.5)this.parked=false;if(!this.parked&&this.brake<.05&&sp<3.4&&a0>-1.1&&!i.jump)vf+=Math.min(1.5,(3.4-sp)*2)*dt*(vf<-.05?-1:1)}      // poling along where it is flat
    if(this.brake>.2&&sp<1.2){vf*=1-dt*5;vr*=1-dt*5}
    this.g+=((this.latA||0)/GR*(Q?.66*own:1)-this.g)*(1-Math.exp(-dt*(Q?17:9)));this.own=(this.own||0)+(own-(this.own||0))*(1-Math.exp(-dt*17));this.skid+=(sst(.07,.62,sk)*sst(1.2,6,v0)-this.skid)*(1-Math.exp(-dt*13));this.slip=vr;this.cv=Math.abs(this.g)*(1-this.skid)}
    for(const k of[0,1,2])this.v[k]=f[k]*vf+r[k]*vr;const nx=x+this.v[0]*dt,nz=z+this.v[2]*dt,y=this.lie(nx,nz);
    // over an edge the snow may fall away faster than he does
    const vy=(y-this.p[1])/dt;this.vyS+=(clamp(vy,-60,this.rocks?.length?1.1*sp+.4:40)-this.vyS)*(1-Math.exp(-dt*13));this.bump+=(Math.abs(vy-this.vyS)-this.bump)*(1-Math.exp(-dt*6));
    this.p=[nx,y,nz];this.f=f;this.jumpTo=false;
    if(i.jump){this.charge=Math.min(1,this.charge+dt*1.9);this.wasJump=true}else if(this.wasJump){this.wasJump=false;const c=this.charge;this.charge=0;if(c>(this.sled?.04:0)){this.charge=c;this.take(this.sled?1.45+c*2.25:2.25+c*2.55);return this.touch()}}else this.charge=0;
    if(sp>5){const T_=.24,yb=y+this.vyS*T_-GR*.5*T_*T_,hs=n[1];const yg=this.lie(nx+this.v[0]*T_,nz+this.v[2]*T_);if(yb-yg>mix(Q?.34:.20,Q?1.0:.50,Math.max(mg,off*.6)))this.take(0)}
    const dn=[grav[0],0,grav[2]],dl=Math.hypot(dn[0],dn[2]);this.fall=dl>.2?[dn[0]/dl,0,dn[2]/dl]:null;this.slope=Math.acos(clamp(n[1],-1,1));
    this.touch()}
  // the sled. runners hold the way they point, but slide out where skis would bite; feet down to brake, a push with the hands to get going
  slide(i,dt,go,{f,r,n,grav,on,off,mg,sp}){const vh=Math.hypot(this.v[0],this.v[2]);go('brake',i.brake,12);go('tuck',i.brake>.1||i.jump?0:i.tuck,7);
    const course=vh>.55?Math.atan2(-this.v[0],-this.v[2]):this.yaw,del=Math.atan2(Math.sin(this.yaw-course),Math.cos(this.yaw-course)),hold=mix(16,10.8,off)*(1-.16*mg)*(1-.09*this.tuck);
    const rate=-this.steer*Math.min(2.05,hold/Math.max(3,sp))*(1+.18*this.brake),e=Math.sign(del)*Math.max(0,Math.abs(del)-.09);this.yaw+=(rate-clamp(e*2.2,-2.9,2.9)*sst(.8,4,sp))*dt;this.bk=false;this.own=1;
    let vf=0,vr=0;for(const k of[0,1,2]){const q=this.v[k]+grav[k]*dt;vf+=q*f[k];vr+=q*r[k]}
    const was=vr,cap=hold*(1.21-.35*this.brake),q=clamp(vr*(1-Math.exp(-dt*mix(6.8,3.6,off))),-cap*dt,cap*dt);vr-=q;
    const v0=Math.hypot(vf,vr),sk=Math.abs(Math.atan2(vr,Math.abs(vf)+.25)),skid=sst(.04,.42,sk)*sst(1,7,v0);
    const fr=(.038+.056*off+.021*mg+(on?.36:.2*rocks.bare(n[1])))*GR*n[1]+mix(.00385,.00245,this.tuck)*v0*v0+skid*1.35+this.brake*(10.6+sp*.075),s=Math.max(0,1-dt*fr/Math.max(.001,v0));vf*=s;vr*=s;
    if(i.brake>.2&&sp<1.05)this.parked=true;if(i.tuck>.25||i.jump||sp>2.1)this.parked=false;
    if(this.parked&&sp<1.4)vf=vr=0;else if(i.brake<.1&&!i.jump&&vf<6.8&&sp<7.5)vf+=(i.tuck>.25?clamp((6.8-vf)*1.75,0,5.5):clamp(3.4-vf,0,1.35))*dt;
    this.latA=(vr-was)/dt;go('g',clamp(-q/dt/GR,-1.5,1.5),12);go('skid',Math.min(1,skid+.27*this.brake),12);this.slip=vr;this.cv=Math.max(Math.abs(this.g)*.78,this.skid*.84);return[vf,vr]}
  lie(x,z){const s=this.lie0(x,z),L=this.rocks;if(!L||!L.length)return s;const t=rocks.top(x,z,this.p[1],L);return t&&t.y>s?t.y:s}
  lie0(x,z){const f=this.f,a=this.sled?.7:.55;return(snow(x,z)*2+snow(x+f[0]*a,z+f[2]*a)+snow(x-f[0]*a,z-f[2]*a))/4}
  sl(x,z){const e=this.sled?1.14:.95,a=snow(x+e,z)-snow(x-e,z),b=snow(x,z+e)-snow(x,z-e),l=Math.hypot(a,2*e,b);return[-a/l,2*e/l,-b/l]}
  take(up){if(this.quick&&!this.sled&&!up&&this.wasJump&&this.charge>.12)up=1.9+this.charge*2.35;
    this.trick=this.quick&&!this.sled?flight(this):null;this.leapt=up>0;this.air=true;this.airT=0;this.spun=0;this.spin=0;this.pivot=0;this.tip=Math.atan2(this.vyS,Math.hypot(this.v[0],this.v[2]))*(this.bk?-1:1);this.v[1]=clamp(this.vyS,-60,14)+up;this.p[1]+=.02;this.y0=this.p[1];this.charge=0;this.wasJump=false;this.g=0;this.skid=0;this.say('take',{up})}
  // the stone under his feet, if he stands on one
  stone(){const L=this.rocks;if(!L||!L.length)return null;const t=rocks.top(this.p[0],this.p[2],this.p[1],L);return t&&t.y>this.lie0(this.p[0],this.p[2])+.01?t:null}
  land(){const on=this.stone(),n=on?on.n:this.sl(this.p[0],this.p[2]),vn=this.v[0]*n[0]+this.v[1]*n[1]+this.v[2]*n[2];this.air=false;this.n=n;const h=Math.hypot(this.v[0],this.v[2]),c=Math.atan2(-this.v[0],-this.v[2]);let del=Math.atan2(Math.sin(this.yaw-c),Math.cos(this.yaw-c));const across=Math.abs(Math.abs(Math.abs(del)-Math.PI/2)-Math.PI/2),hard=-vn,was={v:[...this.v],landing:hard,rock:!!on};
    for(const k of[0,1,2])this.v[k]-=n[k]*vn;this.vyS=this.v[1];const T_=this.airT;
    if(on)this.say('rock',{v:hard,p:[...this.p]});if(on&&hard>6.5){this.crash('landed on a rock',null,was);return}
    const result=this.trick?touchdown(this,across,hard):null;
    if(result?.failed){this.crash(result.failed,null,was);return}
    if(hard>13.5||(h>7&&across>(this.quick?1.25:1.1)&&T_>(this.quick?.7:.55))){this.crash(hard>13.5?'landed too hard':'landed sideways',null,was);return}
    this.hit=clamp(hard/(this.sled?9:8)+(result?.rough?.2:0),0,1);
    if(result?.text){
      this.bk=Math.abs(del)>Math.PI*.5;
      this.recover=result.rough?.33:.18;
      const err=Math.atan2(Math.sin(del-(this.bk?Math.PI:0)),Math.cos(del-(this.bk?Math.PI:0)));
      this.yaw-=err*(result.rough?.3:.76);
      this.steer=0;
      if(result.rough)for(let k=0;k<3;k++)this.v[k]*=.83;
    }
    this.trick=null;this.spin=0;if(across>.35){const k=1-across*.22;for(const q of[0,1,2])this.v[q]*=k}this.say('land',{t:T_,spun:this.spun,hard,rock:!!on,result,drop:this.y0-this.p[1]});this.grab=false}
  // how: {v: how fast he was before it, low: how fast his feet still go}
  crash(why,push,how){if(this.down)return;if(how?.v)this.v=[...how.v];const a=this.trick,rate=a&&(a.torque||this.spin)?[Math.cos(a.course)*a.torque,this.spin,-Math.sin(a.course)*a.torque]:null;
    this.down={why,rate,push:push||[0,0,0],low:how?.low};this.air=false;this.say('crash',{why,speed:this.speed,landing:how?.landing,rock:how?.rock})}
  // stones: his skis, boots, knees, hips and chest against the real shape of each. the push goes along the way the stone's face looks there,
  // so a flat one throws him up, a steep one stops him, and one he only grazes turns him aside
  stones(){const L=this.rocks=rocks.near(this.p[0],this.p[2],1.6,this.rocks||[]);if(!L.length){this.jolt=0;return false}const f=this.f,v=this.v,v0=[...v];
    // skis that run up onto bare granite: how steep a step it is over the next metre, and how high. legs take the small ones; a big one at speed stops the skis and he goes on without them
    const on=!this.air&&!!this.stone(),h0=Math.hypot(v[0],v[2]);if(on&&!this.on0&&h0>3){let ramp=0,hi=0;for(const d of[.25,.5,.75,1,1.3]){const X=this.p[0]+v[0]/h0*d,Z=this.p[2]+v[2]/h0*d,t=rocks.top(X,Z,this.p[1]+.5,L),e=t?t.y-snow(X,Z):0;hi=Math.max(hi,e);ramp=Math.max(ramp,e/d)}
      const J=h0*Math.sin(Math.atan(ramp))*sst(.07,.26,hi);if(J>1){this.say('rock',{v:J,p:[...this.p]});this.hit=Math.max(this.hit,Math.min(1,J/6))}if(J>4){this.on0=true;this.crash('caught a rock',null,{v:v0,low:[v[0]*.3,v[1],v[2]*.3]});return true}v[0]*=1-J*.05;v[2]*=1-J*.05}this.on0=on;
    this.jolt=(this.jolt||0)*Math.exp(-(this.t-(this.jt||0))/.14);this.jt=this.t;if(this.jolt<.4||!this.jv)this.jv=v0;let worst=0,low=true,any=false,at=null,part;
    const body=this.sled?SLED:BODY;for(let i=0;i<body.length;i++){const[a,h,r,k]=body[i];for(const q of L){const p=this.p,t=rocks.touch(q,p[0]+f[0]*a,p[1]+f[1]*a+h,p[2]+f[2]*a,r);if(!t)continue;const n=t.n,flat=n[1]>.55;if(flat&&k<1)continue;   // skis simply ride up a gentle face
        const side=Math.hypot(n[0],n[2])||1,vn=v[0]*n[0]+v[1]*n[1]+v[2]*n[2];any=true;
        // out of the stone: sideways, and up as far as its face leans back
        p[0]+=n[0]*t.deep*k;p[2]+=n[2]*t.deep*k;if(this.air||flat)p[1]+=Math.max(0,n[1])*t.deep*k;if(vn>=0)continue;
        const J=-vn*k;for(const e of[0,1,2])v[e]+=n[e]*J*1.12;                                   // stone gives nothing back but a little
        const w=v[0]*n[0]+v[1]*n[1]+v[2]*n[2],s=[v[0]-n[0]*w,v[1]-n[1]*w,v[2]-n[2]*w],sl=Math.hypot(...s)||1,fr=Math.min(sl,.45*J);for(const e of[0,1,2])v[e]-=s[e]/sl*fr;   // and it rubs
        if(!flat)low=false;if(J>worst){worst=J;at=[p[0]+f[0]*a,p[1]+h,p[2]+f[2]*a];part=k<1?'skis':h<.65?'shin':h<1.1?'pelvis':'chest'}}}
    // skis, boots and knees meet it one after the other: what throws him is all of it together
    if(any)this.jolt+=Math.hypot(v[0]-v0[0],v[1]-v0[1],v[2]-v0[2]);
    if(!any||worst<.25)return false;this.hit=Math.max(this.hit,Math.min(1,worst/7));if(worst>.8)this.say('rock',{v:worst,p:at,part});
    if(this.jolt>(low?6.8:4.4)){this.jolt=0;this.crash(low?'caught a rock':'hit a rock',null,{v:this.jv,low:[...v]});return true}
    // still up: thrown off the snow, or turned aside with his skis
    const n=this.n,out=v[0]*n[0]+v[1]*n[1]+v[2]*n[2];if(!this.air){if(out>1.1){this.vyS=v[1];const g=this.leapt;this.take(0);this.leapt=g&&false}else for(const e of[0,1,2])v[e]-=n[e]*out}
    const h=Math.hypot(v[0],v[2]);if(!this.air&&h>1){const c=Math.atan2(-v[0],-v[2]),d=Math.atan2(Math.sin(c-this.yaw),Math.cos(c-this.yaw));if(Math.abs(d)<1.4)this.yaw+=d*.6}return false}
  // trees, towers, walls
  touch(){const x=this.p[0],z=this.p[2],sp=Math.hypot(this.v[0],this.v[2]);this.near=1e9;this.brush=0;if(this.air&&this.p[1]>ground(x,z)+14)return;
    const bump=(ox,oz,r,what)=>{const dx=x-ox,dz=z-oz,d=Math.hypot(dx,dz);if(d-r<this.near){this.near=d-r;this.nearAt=[ox,oz]}const R=r+(this.sled?.35:.27);
      // coming in fast, it begins where his ski tips meet the wood, or his knees and hands if the skis go by on either side. what happens then is up to tumble.js
      if(d<r+1.02){const h=Math.hypot(this.v[0],this.v[2]),ap=-(this.v[0]*dx+this.v[2]*dz),off=Math.abs(this.v[0]*dz-this.v[2]*dx)/(h||1);if(ap>0&&off<R&&h*Math.sqrt(1-(off/R)**2)>4.2&&d<(off<r+.17?r+1.02:r+.62)){this.crash('met '+what);return true}}
      if(d<R){const nx=dx/(d||1),nz=dz/(d||1),vn=this.v[0]*nx+this.v[2]*nz;if(-vn>4.2){this.p[0]=ox+nx*R;this.p[2]=oz+nz*R;this.crash('met '+what)}else{this.p[0]=ox+nx*R;this.p[2]=oz+nz*R;if(vn<0){if(vn<-.8)this.say('strike',{material:what==='a tree'?'tree':'tower',v:-vn});this.v[0]-=nx*vn;this.v[2]-=nz*vn}}return true}};
    if(this.stones())return;
    let hit=false;around(x,z,3.4,(k,d)=>{const t=M.T;if(this.p[1]-t.y[k]>t.h[k]*.8)return;const crown=t.r[k]*(1-clamp((this.p[1]+1-t.y[k])/t.h[k],0,1));if(d<crown&&t.h[k]<9||d<crown*.6){this.brush=Math.max(this.brush,1-d/crown);const s=1-.010*this.brush;this.v[0]*=s;this.v[2]*=s}hit=bump(t.x[k],t.z[k],t.h[k]<3.5?.05:radius(k),'a tree')||hit});
    if(!posts)solid();for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=posts.get(((x>>5)+a)+((z>>5)+b)*512);if(l)for(const q of l)if(Math.abs(q[0]-x)<4&&Math.abs(q[1]-z)<4)bump(...q)}
    for(const h of houses){if(Math.hypot(h.x-x,h.z-z)>h.r+2)continue;let ins=false,bd=1e9,nx=0,nz=0;for(let i=0,j=h.n-1;i<h.n;j=i++){const ax=h.p[j*2],az=h.p[j*2+1],bx=h.p[i*2],bz=h.p[i*2+1];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)ins=!ins;const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),ex=x-ax-dx*t,ez=z-az-dz*t,d=Math.hypot(ex,ez);if(d<bd){bd=d;nx=ex/(d||1);nz=ez/(d||1)}}
      if(ins||bd<.4){if(ins){nx=-nx;nz=-nz}const vn=this.v[0]*nx+this.v[2]*nz;const m=ins?bd+.4:.4-bd;this.p[0]+=nx*m;this.p[2]+=nz*m;if(vn<0){if(vn<-.8)this.say('strike',{material:'wall',v:-vn});if(vn<-5){this.crash('met the '+(h.name||'lodge'));continue}this.v[0]-=nx*vn*1.2;this.v[2]-=nz*vn*1.2}}}
    const w=12;if(x<w||z<w||x>SIZE-w||z>SIZE-w){this.p[0]=clamp(x,w,SIZE-w);this.p[2]=clamp(z,w,SIZE-w);this.v[0]*=.9;this.v[2]*=.9}
    if(hit)this.p[1]=this.air?this.p[1]:this.lie(this.p[0],this.p[2])}
}
// ---------- somebody who finds the way down a course alone. o: {pace: how close to all he has 0..1, wide: how far his turns swing, m, max: m/s}
export class Pilot{
  constructor(ride,course,o={}){this.r=ride;this.c=course;this.o={pace:.8,wide:5,max:24,phase:Math.random()*6,...o};this.s=course.near(ride.p[0],ride.p[2],null).s;this.i={steer:0,tuck:0,brake:0,jump:false};this.w=0;this.ph=this.o.phase;this.off=0;this.a={};this.b={}}
  think(dt,other){const r=this.r,c=this.c,o=this.o,i=this.i,sp=r.speed;const q=c.near(r.p[0],r.p[2],this.s,40);this.s=q.s;this.d=q.d;
    // how sharp the way bends ahead, and how fast that may be taken
    let vmax=o.max;for(let k=1;k<=6;k++){const s=q.s+k*(6+sp*.42);c.at(s,this.a);c.at(s+14,this.b);const an=Math.abs(Math.atan2(this.a.dx*this.b.dz-this.a.dz*this.b.dx,this.a.dx*this.b.dx+this.a.dz*this.b.dz))/14;const v=Math.sqrt(8.2*o.pace/Math.max(an,.0016));const dist=k*(6+sp*.42);vmax=Math.min(vmax,Math.sqrt(v*v+2*3.2*dist))}
    this.vmax=vmax;const steep=r.slope||0,need=clamp((sp-vmax*.82)/5,0,1);const room=clamp((surf(this.a.x||0,this.a.z||0,0)||0)*1.2,.25,1);
    // one turn after the other in an even beat, a little quicker or slower each time, wider where there is speed to lose
    const beat=(o.beat||1.35)*(1+.16*Math.sin(this.ph*.37+o.phase*3)+.10*need);this.ph+=dt/beat*Math.PI;const wave=Math.sin(this.ph),want_=Math.sign(wave)*Math.pow(Math.abs(wave),.62)*clamp(mix(o.tame||.20,.86,Math.max(need,(o.play||0)*(.75+.25*Math.sin(this.ph*.21+o.phase))))*mix(.55,1,sst(2.5,5,o.wide)),0,.9)*sst(3,8,sp);this.W=(this.W||0)+(want_*(vmax-sp>7?.45:1)-(this.W||0))*Math.min(1,dt*12);
    const la=5+sp*.80;c.at(q.s+la,this.a);
    let t=this.off;let px=-this.a.dz,pz=this.a.dx;
    if(other){const dx=other.p[0]-r.p[0],dz=other.p[2]-r.p[2],D=Math.hypot(dx,dz);if(D<14&&dx*r.f[0]+dz*r.f[2]>-1){const s=dx*px+dz*pz;this.off+=((s>0?-3.2:3.2)-this.off)*dt*1.4}else this.off*=1-dt*.4}else this.off*=1-dt*.4;
    const tx=this.a.x+px*t-r.p[0],tz=this.a.z+pz*t-r.p[2];let av=0;                                                  // look out for trees in the way
    around(r.p[0]+r.v[0]*.75,r.p[2]+r.v[2]*.75,7,(k)=>{const T_=M.T,dx=T_.x[k]-r.p[0],dz=T_.z[k]-r.p[2],vx=r.v[0]/(sp||1),vz=r.v[2]/(sp||1),al=dx*vx+dz*vz,la_=dx*-vz+dz*vx;if(al>0&&al<sp*1.4+3&&Math.abs(la_)<1.5)av+=(la_>0?-1:1)*(1.5-Math.abs(la_))*(1.3-al/(sp*1.4+3))});
    for(const q of rocks.near(r.p[0]+r.v[0]*.6,r.p[2]+r.v[2]*.6,sp*.5+1.5,this.L||(this.L=[]))){if(q.w<.22)continue;const dx=q.x-r.p[0],dz=q.z-r.p[2],vx=r.v[0]/(sp||1),vz=r.v[2]/(sp||1),al=dx*vx+dz*vz,la_=dx*-vz+dz*vx,wd=q.w+.7;if(al>0&&al<sp*1.2+2&&Math.abs(la_)<wd)av+=(la_>0?-1:1)*(wd-Math.abs(la_))*(1.2-al/(sp*1.2+2))}
    const want=Math.atan2(-tx,-tz);let e=Math.atan2(Math.sin(want-r.yaw),Math.cos(want-r.yaw));const cv=2*Math.sin(e)/Math.max(.5,Math.hypot(tx,tz))*sp*sp/10.5;const hold=clamp(1-Math.abs(av)*1.6,0,1)*clamp(1-Math.max(0,Math.abs(q.d)-4)/9,.25,1);i.steer=clamp(-cv*.80-e*.30+av+this.W*hold,-1,1);if(sp<4)i.steer=clamp(-e*2.2,-1,1);
    i.brake=sp>vmax+1.5?clamp((sp-vmax-1.5)/4,0,1):0;i.tuck=sp<vmax-3&&Math.abs(i.steer)<.45||sp<5?1:0;if(o.lazy&&sp>6)i.tuck=0;return i}
}

// the first seconds on the sled: until you touch the keys it finds the run by itself, round the lift's towers
export function guide(r,i,c,s,off){if(!r.guided)return i;if(Math.abs(i.steer)>.04||i.brake>.04||i.jump||r.air||r.down||r.t>=12||off>11){r.guided=false;return i}
  const a=c.at(s+Math.min(19,6+r.speed*.74)),dx=a.x-r.p[0],dz=a.z-r.p[2],l=Math.hypot(dx,dz)||1;let X=a.x,Z=a.z;
  for(const[px,pz]of M.map.pylons){const ex=px-r.p[0],ez=pz-r.p[2],k=(dx*ex+dz*ez)/l;if(k<.5||k>l+1.6)continue;const o=(dx*ez-dz*ex)/l;if(Math.abs(o)<2.55){const m=(o>0?-1:1)*(2.55-Math.abs(o))*Math.min(2,l/k);X-=dz/l*m;Z+=dx/l*m;break}}
  const w=Math.atan2(r.p[0]-X,r.p[2]-Z),e=Math.atan2(Math.sin(w-r.yaw),Math.cos(w-r.yaw));return{...i,steer:(1-sst(9.5,12,r.t))*clamp(-e*1.65,-.48,.48)}}
