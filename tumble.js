// A fall. The body is eighteen solid parts with their real weights, held at joints that bend only as far as a person's do. Boots are stiff: foot and shin are one piece.
// The skis are clipped to the boots by bindings that let go when the twist or the pull gets too much, each by itself, and the poles hang on straps that can tear.
// Snow, granite, trunks, towers and walls push back on every part. Nothing here is acted: how he flies, spins, slides and comes to rest follows from how he was hit.
// (positions are solved in small steps of 1/600 s: Mueller and others, Detailed Rigid Body Simulation with Extended Position Based Dynamics, 2020)
import {M,snow,surf,clamp,mix,sst} from './data.js';import {J} from './skeleton.js';import * as rocks from './rocks.js';import {solids,wall} from './ride.js';
const H=1/600,GR=9.81,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mid=(a,b,t=.5)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
// quaternions x y z w
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],qc=a=>[-a[0],-a[1],-a[2],a[3]];
const rot=(q,v)=>{const x=q[0],y=q[1],z=q[2],w=q[3],tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]};
const fromM=(x,y,z)=>{const t=x[0]+y[1]+z[2];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}const l=Math.hypot(...q);return q.map(v=>v/l)};
const spin=(q,w,s)=>{const x=w[0]*s,y=w[1]*s,z=w[2]*s,a=q[0],b=q[1],c=q[2],d=q[3];q[0]+=.5*(x*d+y*c-z*b);q[1]+=.5*(y*d+z*a-x*c);q[2]+=.5*(z*d+x*b-y*a);q[3]-=.5*(x*a+y*b+z*c);const l=1/Math.hypot(q[0],q[1],q[2],q[3]);q[0]*=l;q[1]*=l;q[2]*=l;q[3]*=l};
// what he is made of: weight with clothes on (kg), from joint to joint, how thick, and the balls that stand for its surface [place, radius]
const PART={pelvis:[13,J.pelvis,J.spine,.13,[[J.pelvis,.14],[add(J.hipR,[.03,0,.03]),.12],[add(J.hipL,[-.03,0,.03]),.12]]],spine:[9,J.spine,J.chest,.13,[[mid(J.spine,J.chest),.14]]],
  chest:[18,J.chest,J.neck,.15,[[mid(J.chest,J.neck,.35),.155],[add(mid(J.chest,J.shR,.8),[.01,-.02,.03]),.11],[add(mid(J.chest,J.shL,.8),[-.01,-.02,.03]),.11]]],head:[6,J.neck,J.top,.11,[[mid(J.neck,J.top,.60),.128]]]};
for(const s of'RL'){PART['uarm'+s]=[2.6,J['sh'+s],J['el'+s],.05,[[J['sh'+s],.075],[mid(J['sh'+s],J['el'+s]),.06],[J['el'+s],.055]]];PART['farm'+s]=[2.2,J['el'+s],J['hand'+s],.045,[[mid(J['el'+s],J['wr'+s]),.05],[J['wr'+s],.05],[J['hand'+s],.055]]];
  PART['thigh'+s]=[9.5,J['hip'+s],J['knee'+s],.085,[[mid(J['hip'+s],J['knee'+s],.45),.09],[J['knee'+s],.075]]];const a=J['ankle'+s];PART['shin'+s]=[6.2,J['knee'+s],add(a,[0,-.03,-.03]),.065,[[mid(J['knee'+s],a,.45),.07],[add(a,[0,-.02,.05]),.07],[add(a,[0,-.055,-.15]),.055]]];
  PART['ski'+s]=[3.2,[0,.03,-.80],[0,.03,.76],.03,[[0,.035,-.93,.012],[0,.012,-.62,.012],[0,.012,-.3,.012],[0,.012,.2,.012],[0,.012,.5,.012],[0,.015,.78,.012],[0,.075,.0,.03]].map(p=>[p.slice(0,3),p[3]])];PART['pole'+s]=[.45,[0,.05,0],[0,-1.0,0],.02,[[[0,.06,0],.018],[[0,-.45,0],.01],[[0,-1.04,0],.01]]]}
const NAMES=['pelvis','spine','chest','head','uarmR','farmR','handR','uarmL','farmL','handL','thighR','shinR','footR','thighL','shinL','footL','skiR','skiL','poleR','poleL'],OWN={handR:'farmR',handL:'farmL',footR:'shinR',footL:'shinL'};
// joints: which two parts, where, and how far they go. cone: how far from the middle c the limb may swing. twist: about its own length. hinge: least and most bend
const R1=Math.PI/180,JOINT=[['pelvis','spine','spine',{cone:20,twist:14,k:260}],['spine','chest','chest',{cone:20,twist:16,k:260}],['chest','head','neck',{cone:42,twist:55,k:45}]];
for(const[s,d]of[['R',1],['L',-1]])JOINT.push(['chest','uarm'+s,'sh'+s,{cone:98,c:[d*.62,-.45,-.64],twist:75,k:26}],['uarm'+s,'farm'+s,'el'+s,{hinge:[4,146],k:20}],['pelvis','thigh'+s,'hip'+s,{cone:62,c:[d*.20,-.68,-.70],twist:38,k:85}],['thigh'+s,'shin'+s,'knee'+s,{hinge:[2,142],k:75}]);
const DIR={spine:['spine','chest'],chest:['chest','neck'],head:['neck','top']};for(const s of'RL')Object.assign(DIR,{['uarm'+s]:['sh'+s,'el'+s],['farm'+s]:['el'+s,'wr'+s],['thigh'+s]:['hip'+s,'knee'+s],['shin'+s]:['knee'+s,'ankle'+s]});
const TIP={pelvis:'pelvis',spine:'spine',chest:'chest',neck:'chest',head:'head',top:'head'};for(const s of'RL')Object.assign(TIP,{['sh'+s]:'uarm'+s,['el'+s]:'farm'+s,['wr'+s]:'farm'+s,['hip'+s]:'thigh'+s,['knee'+s]:'shin'+s,['ankle'+s]:'shin'+s});
// limbs do not go through the trunk of the body, nor through each other
const APART=[['farmR',2,'pelvis',0],['farmL',2,'pelvis',0],['farmR',1,'chest',0],['farmL',1,'chest',0],['farmR',2,'thighR',0],['farmL',2,'thighL',0],['farmR',1,'farmL',1],['uarmR',2,'spine',0],['uarmL',2,'spine',0],['thighR',1,'thighL',1],['thighR',0,'thighL',0],['shinR',0,'shinL',0],['shinR',1,'shinL',1],['thighR',1,'chest',0],['thighL',1,'chest',0],['head',0,'thighR',1],['head',0,'thighL',1],['head',0,'farmR',1],['head',0,'farmL',1],['shinR',0,'thighL',1],['shinL',0,'thighR',1]];
const near1=(v,a)=>((v+a)%(2*a)+2*a)%(2*a)-a;
export class Tumble{
  // m: the figure's bone matrices at the moment it happens. z: his size. gear: skis and poles on. how: {v, low, push, rate}
  constructor(m,z,gear,how,floor){this.m=m;this.z=z;this.t=0;this.acc=0;this.still=0;this.tone=1;this.g=0;this.hits=[];this.slide=null;this.floor=floor||null;this.B={};const L=this.list=[];
    for(let i=0;i<NAMES.length;i++){const n=NAMES[i];if(!PART[n]||!gear&&i>=16)continue;const e=i*16,X=[m[e],m[e+1],m[e+2]],Y=[m[e+4],m[e+5],m[e+6]],Z=[m[e+8],m[e+9],m[e+10]],s=len(X)||1;const[mass,a,b,r,pts]=PART[n],at=p=>[m[e+12]+X[0]*p[0]+Y[0]*p[1]+Z[0]*p[2],m[e+13]+X[1]*p[0]+Y[1]*p[1]+Z[1]*p[2],m[e+14]+X[2]*p[0]+Y[2]*p[1]+Z[2]*p[2]];
      const A=at(a),E=at(b),l=Math.max(.16,len(sub(E,A))),c=mid(A,E,i===3?.58:.5),q=fromM(mul(X,1/s),mul(nrm(Y),1),mul(nrm(Z),1)),It=mass*(l*l/12+r*r/4),Ia=Math.max(mass*r*r/2,It*.22);const o={n,i,p:c,q,p0:[...c],q0:[...q],v:[0,0,0],w:[0,0,0],im:1/mass,it:1/It,ia:1/Ia,al:rot(qc(q),nrm(sub(E,A))),ax:[0,1,0],at,kind:i>=18?3:i>=16?2:i===3?1:0};
      o.pts=pts.map(([p,R])=>({l:rot(qc(q),sub(at(p),c)),r:R*(i<16?s:1),n:null,o:0,hot:0,b:o}));o.ax=rot(q,o.al);L.push(o);this.B[n]=o}
    // which bones each part carries, and how
    this.carry=[];for(let i=0;i<NAMES.length;i++){const b=this.B[OWN[NAMES[i]]||NAMES[i]];if(!b)continue;const e=i*16,q=qc(b.q);this.carry.push({e,b,x:rot(q,[m[e],m[e+1],m[e+2]]),y:rot(q,[m[e+4],m[e+5],m[e+6]]),z:rot(q,[m[e+8],m[e+9],m[e+10]]),o:rot(q,sub([m[e+12],m[e+13],m[e+14]],b.p))})}
    this.joints=JOINT.map(([a,b,at,o])=>{const A=this.B[a],C=this.B[b],w=C.at(J[at]),d=DIR[b],u=nrm(sub(J[d[1]],J[d[0]])),j={A,C,la:rot(qc(A.q),sub(w,A.p)),lb:rot(qc(C.q),sub(w,C.p)),u,o,extra:0,exT:0};if(o.hinge){const e=DIR[a],u0=nrm(sub(J[e[1]],J[e[0]]));j.k=nrm(cross(u0,u));j.f0=Math.acos(clamp(dot(u0,u),-1,1));j.lo=o.hinge[0]*R1-j.f0;j.hi=o.hinge[1]*R1-j.f0}else{j.c=nrm(o.c||u);j.cone=o.cone*R1;j.tw=o.twist*R1}return j});
    this.tips=Object.entries(TIP).filter(([n])=>J[n]).map(([n,b])=>{const B=this.B[b];return{n,B,l:rot(qc(B.q),sub(B.at(J[n]),B.p))}});
    // the clips: a boot turns out of the toe at some 60 newton metres, and lifts out of the heel at some 220, give or take how they were set
    this.clips=[];this.straps=[];if(gear)for(const s of'RL'){const A=this.B['shin'+s],C=this.B['ski'+s],w=C.at([0,.05,0]),set=.8+Math.random()*1.1;this.clips.push({A,C,s,la:rot(qc(A.q),sub(w,A.p)),lb:rot(qc(C.q),sub(w,C.p)),rel:qm(qc(A.q),C.q),on:true,set,f:[0,0,0],pull:0});const F=this.B['farm'+s],P=this.B['pole'+s],g=P.at([0,0,0]);this.straps.push({A:F,C:P,s,la:rot(qc(F.q),sub(g,F.p)),lb:rot(qc(P.q),sub(g,P.p)),rel:qm(qc(F.q),P.q),on:true,pull:0,set:260+Math.random()*260})}
    this.apart=APART.map(([a,i,b,k])=>{const A=this.B[a],C=this.B[b],p=A.pts[i],q=C.pts[k];return{A,C,p,q,d:Math.min((p.r+q.r)*.92,len(sub(add(A.p,rot(A.q,p.l)),add(C.p,rot(C.q,q.l)))))}});
    // how each part sets off. what is low was held back by whatever caught him, what is high still has all of his speed
    const c=this.B.pelvis.p,foot=Math.min(this.B.shinR.p[1],this.B.shinL.p[1])-.25,v=how.v||[0,0,0],low=how.low||v,push=how.push||[0,0,0],rate=how.rate||[(Math.random()-.5)*1.2,(Math.random()-.5)*1.6,(Math.random()-.5)*1.2];
    for(const b of L){const h=clamp((b.p[1]-foot)/1.1,0,1);b.v=add(add(add(mul(low,1-h),v,h),cross(rate,sub(b.p,c))),push,.35+.85*h);b.w=[...rate]}
    // joints that are already past their limit in the stance are let back slowly
    for(const j of this.joints)j.extra=this.over(j);this.last=[];this.near()}
  iw(b,v){const k=(b.ax[0]*v[0]+b.ax[1]*v[1]+b.ax[2]*v[2])*(b.ia-b.it);return[v[0]*b.it+b.ax[0]*k,v[1]*b.it+b.ax[1]*k,v[2]*b.it+b.ax[2]*k]}
  // moves two parts so that the gap d (from C to A) closes. k: how much it gives. returns the push, in newton seconds a step
  pull(A,C,ra,rb,d,al){const D=len(d);if(D<1e-9)return 0;const n=[d[0]/D,d[1]/D,d[2]/D],ca=cross(ra,n),ia=this.iw(A,ca);let w=A.im+dot(ca,ia),cb,ib;if(C){cb=cross(rb,n);ib=this.iw(C,cb);w+=C.im+dot(cb,ib)}const l=D/(w+al/(H*H));for(let k=0;k<3;k++){A.p[k]-=n[k]*l*A.im;if(C)C.p[k]+=n[k]*l*C.im}spin(A.q,ia,-l);if(C)spin(C.q,ib,l);return l}
  // turns C against A by the angle a about n
  twist(A,C,n,a,al){const ia=this.iw(A,n),ib=this.iw(C,n),l=a/(dot(n,ia)+dot(n,ib)+al/(H*H));spin(A.q,ia,-l);spin(C.q,ib,l);return l}
  over(j){const{A,C}=j;if(j.k){const th=this.bend(j);return Math.max(0,j.lo-th,th-j.hi)}return Math.max(0,Math.acos(clamp(dot(rot(C.q,j.u),rot(A.q,j.c)),-1,1))-j.cone)}
  bend(j){const r=qm(qc(j.A.q),j.C.q);return near1(2*Math.atan2(r[0]*j.k[0]+r[1]*j.k[1]+r[2]*j.k[2],r[3]),Math.PI)}
  // what there is to run into just here. asked again every few steps
  near(){const c=this.B.pelvis.p,m=this.m,floor=this.floor,x=c[0],z=c[2];this.soft=floor?0:1-sst(.25,.6,Math.max(surf(x,z,0),surf(x,z,1)));this.stones=floor?[]:rocks.near(x,z,2.4,this.stones||[]);this.posts=floor?[]:solids(x,z,3.2,this.posts||[]);
    const G=floor||snow;for(const b of this.list){const far=b.i>=16&&Math.hypot(b.p[0]-x,b.p[2]-z)>2.6;const S=far&&!floor?rocks.near(b.p[0],b.p[2],1.2,b.st||(b.st=[])):this.stones;if(far)b.posts=solids(b.p[0],b.p[2],2,b.posts||[]);else b.posts=null;
      for(const p of b.pts){const r=rot(b.q,p.l),X=b.p[0]+r[0],Y=b.p[1]+r[1],Z=b.p[2]+r[2],y=G(X,Z);p.n=null;p.s=null;p.w=null;if(Y-p.r-y<.6){const e=.22,a=(G(X+e,Z)-G(X-e,Z))/(2*e),d=(G(X,Z+e)-G(X,Z-e))/(2*e),l=Math.hypot(a,1,d);p.n=[-a/l,1/l,-d/l];p.o=p.n[0]*X+p.n[1]*y+p.n[2]*Z}
        for(const q of S){const t=rocks.touch(q,X,Y,Z,p.r+.22);if(!t)continue;const d=p.r+.22-t.deep,o=t.n[0]*X+t.n[1]*Y+t.n[2]*Z-d;if(!p.s||d<p.sd){p.s=t.n;p.so=o;p.sd=d;p.sq=q}}
        if(!floor&&(b.i<4||b.i>=16)){const w=wall(X,Z);if(w){p.w=[w[0],0,w[1]];p.wo=w[0]*X+w[1]*Z-w[2]}}}}}
  touch(b,p,r,n,deep,kind,give,mu,back){const vn=(b.v0[0]+b.w0[1]*r[2]-b.w0[2]*r[1])*n[0]+(b.v0[1]+b.w0[2]*r[0]-b.w0[0]*r[2])*n[1]+(b.v0[2]+b.w0[0]*r[1]-b.w0[1]*r[0])*n[2];if(p['z'+kind]===undefined)p['z'+kind]=this.t<.02?Math.max(0,deep-.01):0;   // what already overlapped when it began is let out slowly
    const c=deep-p['z'+kind]*Math.max(0,1-this.t/.6);if(c<=0)return;const k=[r[0]-n[0]*p.r,r[1]-n[1]*p.r,r[2]-n[2]*p.r];const l=this.pull(b,null,k,null,[-n[0]*c,-n[1]*c,-n[2]*c],give);this.con.push({b,p,k,n,l,mu,vn,back,kind});if(vn<-1.6&&this.t>p.hot){p.hot=this.t+.14;this.hits.push({p:[b.p[0]+k[0],b.p[1]+k[1],b.p[2]+k[2]],v:-vn,go:[...b.v0],t:this.t,kind,part:b.n});if(b.i<4&&kind)this.tone=Math.max(.12,this.tone-(-vn)*.10);else if(b.i<4)this.tone=Math.max(.2,this.tone-(-vn)*.035)}}
  step(){const L=this.list,tone=this.tone;this.t+=H;
    for(const b of L){b.p0[0]=b.p[0];b.p0[1]=b.p[1];b.p0[2]=b.p[2];for(let k=0;k<4;k++)b.q0[k]=b.q[k];const s=Math.hypot(b.v[0],b.v[1],b.v[2]),dr=1-(b.i>=16?.008:.0040)*s*H;b.v[0]*=dr;b.v[1]=b.v[1]*dr-GR*H;b.v[2]*=dr;b.v0=[b.v[0],b.v[1],b.v[2]];b.w0=[b.w[0],b.w[1],b.w[2]];b.p[0]+=b.v[0]*H;b.p[1]+=b.v[1]*H;b.p[2]+=b.v[2]*H;spin(b.q,b.w,H);b.ax=rot(b.q,b.al)}
    this.con=[];
    // joints
    const ease=Math.max(0,1-this.t/.35);for(const j of this.joints){const{A,C,o}=j;{const ra=rot(A.q,j.la),rb=rot(C.q,j.lb);this.pull(A,C,ra,rb,[A.p[0]+ra[0]-C.p[0]-rb[0],A.p[1]+ra[1]-C.p[1]-rb[1],A.p[2]+ra[2]-C.p[2]-rb[2]],0)}
      const ex=j.extra*ease;
      // muscles: they hold him in his stance as long as he has his wits about him, and give the more the harder he has been hit
      {const e=qm(C.q,qc(A.q)),s=e[3]<0?-2:2,v=[-e[0]*s,-e[1]*s,-e[2]*s],a=len(v);if(a>.02&&a<2.6)this.twist(A,C,mul(v,1/a),a,1/(o.k*tone))}
      if(j.k){const ka=rot(A.q,j.k),kc=rot(C.q,j.k),x=cross(kc,ka),s=len(x);if(s>.10)this.twist(A,C,mul(x,1/s),Math.asin(Math.min(1,s))-.10,2e-5);const th=this.bend(j),lo=j.lo-ex,hi=j.hi+ex;if(th<lo)this.twist(A,C,rot(A.q,j.k),lo-th,1.5e-4);else if(th>hi)this.twist(A,C,rot(A.q,j.k),hi-th,1.5e-4)}
      else{const a=rot(C.q,j.u),c=rot(A.q,j.c),g=Math.acos(clamp(dot(a,c),-1,1)),lim=j.cone+ex;if(g>lim){const x=cross(a,c),s=len(x);if(s>1e-5)this.twist(A,C,mul(x,1/s),g-lim,1.5e-4)}const r=qm(qc(A.q),C.q),tw=near1(2*Math.atan2(r[0]*j.u[0]+r[1]*j.u[1]+r[2]*j.u[2],r[3]),Math.PI);if(Math.abs(tw)>j.tw&&g<2.4)this.twist(A,C,rot(C.q,j.u),-(tw-Math.sign(tw)*j.tw),2.5e-4)}}
    // bindings
    for(const c of this.clips){if(!c.on)continue;const{A,C}=c,ra=rot(A.q,c.la),rb=rot(C.q,c.lb),l=this.pull(A,C,ra,rb,[A.p[0]+ra[0]-C.p[0]-rb[0],A.p[1]+ra[1]-C.p[1]-rb[1],A.p[2]+ra[2]-C.p[2]-rb[2]],0);const want=qm(A.q,c.rel),e=qm(want,qc(C.q)),s=e[3]<0?-2:2,v=[e[0]*s,e[1]*s,e[2]*s],a=len(v);let T=[0,0,0];if(a>1e-6){const n=mul(v,1/a);T=rot(qc(C.q),mul(n,this.twist(A,C,n,a,1/4200)/(H*H)))}
      const f=.05;c.pull+=(l/(H*H)-c.pull)*f;for(let k=0;k<3;k++)c.f[k]+=(T[k]-c.f[k])*f;if(this.t>.02&&Math.hypot(c.f[1]/(75*c.set),c.f[0]/(240*c.set),c.f[2]/(280*c.set),c.pull/(3000*c.set))>1){c.on=false;c.t=this.t;this.hits.push({p:[...C.p],v:2.5,go:[...C.v],t:this.t,kind:4,part:C.n})}}
    for(const c of this.straps){if(!c.on)continue;const{A,C}=c,ra=rot(A.q,c.la),rb=rot(C.q,c.lb),l=this.pull(A,C,ra,rb,[A.p[0]+ra[0]-C.p[0]-rb[0],A.p[1]+ra[1]-C.p[1]-rb[1],A.p[2]+ra[2]-C.p[2]-rb[2]],0);if(tone>.45){const e=qm(qm(A.q,c.rel),qc(C.q)),s=e[3]<0?-2:2,v=[e[0]*s,e[1]*s,e[2]*s],a=len(v);if(a>.01)this.twist(A,C,mul(v,1/a),a,1/(14*tone))}c.pull+=(l/(H*H)-c.pull)*.08;if(this.t>.05&&c.pull>c.set)c.on=false}
    for(const a of this.apart){const{A,C}=a,ra=rot(A.q,a.p.l),rb=rot(C.q,a.q.l),d=[A.p[0]+ra[0]-C.p[0]-rb[0],A.p[1]+ra[1]-C.p[1]-rb[1],A.p[2]+ra[2]-C.p[2]-rb[2]],D2=dot(d,d);if(D2>=a.d*a.d||D2<1e-6)continue;const D=Math.sqrt(D2),k=-Math.min(.004,a.d-D)/D;this.pull(A,C,ra,rb,mul(d,k),2e-5)}
    // everything around him
    const soft=this.soft;for(const b of L){const ski=b.kind===2,free=ski&&!this.clips[b.i-16].on,P=b.posts||this.posts;for(const p of b.pts){const r=rot(b.q,p.l),X=b.p[0]+r[0],Y=b.p[1]+r[1],Z=b.p[2]+r[2];
        if(p.n){const d=p.o+p.r-(b.i<16?soft*.10+.015:0)-(p.n[0]*X+p.n[1]*Y+p.n[2]*Z);if(d>0){let mu=b.kind===1?.24:b.kind===3?.2:.31;if(ski)mu=free?.42:-1;this.touch(b,p,r,p.n,d,0,mix(2.4e-5,7e-5,soft),mu,.04)}}
        if(p.s){const d=p.so+p.r-(p.s[0]*X+p.s[1]*Y+p.s[2]*Z);if(d>0&&d<.3)this.touch(b,p,r,p.s,d,1,ski||b.kind===3?1e-6:5e-6,.5,ski?.35:.16)}
        if(p.w){const d=p.wo+p.r-(p.w[0]*X+p.w[2]*Z);if(d>0&&d<.8)this.touch(b,p,r,p.w,d,3,8e-6,.45,.12)}
        for(const q of P){const dx=X-q[0],dz=Z-q[1],R=q[2]+p.r,d2=dx*dx+dz*dz;if(d2>=R*R||Y>q[3])continue;const d=Math.sqrt(d2)||1e-4;this.touch(b,p,r,[dx/d,0,dz/d],R-d,q[4],q[2]<.08?4e-5:ski||b.kind===3?1e-6:6e-6,.45,ski?.3:.14)}}}
    // speeds from where everything went
    for(const b of L){for(let k=0;k<3;k++)b.v[k]=(b.p[k]-b.p0[k])/H;const e=qm(b.q,qc(b.q0)),s=(e[3]<0?-2:2)/H;b.w[0]=e[0]*s;b.w[1]=e[1]*s;b.w[2]=e[2]*s;b.ax=rot(b.q,b.al)}
    // snow and stone give little back, and they rub
    let sl=0,sp=null;for(const c of this.con){const{b,k,n}=c;let v=[b.v[0]+b.w[1]*k[2]-b.w[2]*k[1],b.v[1]+b.w[2]*k[0]-b.w[0]*k[2],b.v[2]+b.w[0]*k[1]-b.w[1]*k[0]],vn=dot(v,n);const kick=(d,s)=>{const x=cross(k,d),i=this.iw(b,x),w=b.im+dot(x,i);const l=s/w;for(let e=0;e<3;e++){b.v[e]+=d[e]*l*b.im;b.w[e]+=i[e]*l}return w};
      const most=Math.max(0,-c.vn)*c.back+.12;if(vn>most)kick(n,most-vn);v=[b.v[0]+b.w[1]*k[2]-b.w[2]*k[1],b.v[1]+b.w[2]*k[0]-b.w[0]*k[2],b.v[2]+b.w[0]*k[1]-b.w[1]*k[0]];vn=dot(v,n);const t=[v[0]-n[0]*vn,v[1]-n[1]*vn,v[2]-n[2]*vn],N0=c.l/H,N=c.kind?N0:Math.min(N0,1300*H)+Math.max(0,N0-1300*H)*.35;   // under a hard blow the snow shears off instead of holding on
     
      const rub=(d,s,mu)=>{if(s<1e-4)return;const x=cross(k,d),i=this.iw(b,x),w=b.im+dot(x,i),j=Math.min(mu*N,s/w);for(let e=0;e<3;e++){b.v[e]-=d[e]*j*b.im;b.w[e]-=i[e]*j}};
      const ts=len(t);if(c.mu<0){ // a ski on his foot: runs along its length, bites across it
        const F=rot(b.q,[0,0,-1]),f=nrm(sub(F,mul(n,dot(F,n)))),a=dot(t,f),s=sub(t,mul(f,a)),sn=len(s);rub(mul(f,Math.sign(a)||1),Math.abs(a),.05+.25*this.soft);if(sn>1e-4)rub(mul(s,1/sn),sn,.75)}
      else if(ts>1e-4){let mu=c.mu;if(c.kind===0&&b.kind!==2)mu=(mu+.22*soft)*mix(1.45,1,sst(.5,5,ts));rub(mul(t,1/ts),ts,mu);if(c.kind===0&&b.i<16&&ts*N>sl){sl=ts*N;sp=[b.p[0]+k[0],b.p[1]+k[1],b.p[2]+k[2],ts]}}}
    if(sp)this.slide=sp;
    // joints are not free of friction, and cloth and flesh soak up the rest
    for(const j of this.joints){const{A,C}=j,d=sub(C.w,A.w),s=len(d);if(s<1e-3)continue;const n=mul(d,1/s),ia=this.iw(A,n),ib=this.iw(C,n),w=dot(n,ia)+dot(n,ib),l=s*(1-Math.exp(-H*(9+9*tone)))/w;for(let e=0;e<3;e++){A.w[e]+=ia[e]*l;C.w[e]-=ib[e]*l}}
    for(const b of L){const s=len(b.w),m=b.i>=16?40:34;if(s>m)b.w=mul(b.w,m/s);const v=len(b.v);if(v>70)b.v=mul(b.v,70/v)}
    // how hard it was: what his chest felt over a thirtieth of a second, in g
    const c=this.B.chest.v,h=this.last;h.push([c[0],c[1]+GR*this.t,c[2]]);if(h.length>20)h.shift();if(h.length===20){const g=len(sub(h[19],h[0]))/(19*H*GR);if(g>this.g)this.g=g}}
  // somebody on another computer falls there as his own computer works it out. here he is led to the same place, without a jerk
  drift(p,dt){const c=this.B.pelvis.p,x=p[0]-c[0],z=p[2]-c[2],d=Math.hypot(x,z);if(d<.25)return;const k=(1-Math.exp(-dt*2.2))*Math.min(1,(d-.25)/d*1.2),X=x*k,Z=z*k,Y=snow(c[0]+X,c[2]+Z)-snow(c[0],c[2]);for(const b of this.list){if(b.kind===2&&!this.clips[b.i-16].on)continue;b.p[0]+=X;b.p[1]+=Y;b.p[2]+=Z}}
  run(dt){this.frameStart=this.t;this.hits.length=0;this.slide=null;this.acc+=Math.min(dt,.05);let n=0;while(this.acc>=H){this.acc-=H;const v=len(this.B.pelvis.v);if(n--<=0){this.near();n=clamp(Math.round(.07/(Math.max(v,1)*H)),1,5)-1}this.step()}
    const B=this.B.pelvis;if(!(B.p[0]+B.p[1]+B.p[2]+B.q[0]+B.v[0]<1e9)){this.bad=true;this.still=9;return false}
    const v=this.speed=len(B.v);this.still=v<.6&&len(this.B.chest.v)<.8?this.still+dt:0;if(this.t>.8)this.tone=Math.min(.55,this.tone+dt*.12);return true}
  // bones and joints for the drawing, a moment ahead by what is left of the step
  put(m,P){const a=this.acc;for(const c of this.carry){const{b,e}=c,x=rot(b.q,c.x),y=rot(b.q,c.y),z=rot(b.q,c.z),o=rot(b.q,c.o);m[e]=x[0];m[e+1]=x[1];m[e+2]=x[2];m[e+4]=y[0];m[e+5]=y[1];m[e+6]=y[2];m[e+8]=z[0];m[e+9]=z[1];m[e+10]=z[2];m[e+12]=b.p[0]+b.v[0]*a+o[0];m[e+13]=b.p[1]+b.v[1]*a+o[1];m[e+14]=b.p[2]+b.v[2]*a+o[2]}
    for(const t of this.tips){const r=rot(t.B.q,t.l);P[t.n]=[t.B.p[0]+t.B.v[0]*a+r[0],t.B.p[1]+t.B.v[1]*a+r[1],t.B.p[2]+t.B.v[2]*a+r[2]]}
    for(const s of'RL'){const k=this.B['ski'+s],e=(s==='R'?16:17)*16;if(k)P['ski'+s]={...P['ski'+s],c:[m[e+12],m[e+13],m[e+14]],R:nrm([m[e],m[e+1],m[e+2]]),U:nrm([m[e+4],m[e+5],m[e+6]]),F:nrm([-m[e+8],-m[e+9],-m[e+10]])}}}
  // for the tests: every ball of the body as it is now
  balls(){return this.list.flatMap(b=>b.pts.map(p=>({n:b.n,p:add(b.p,rot(b.q,p.l)),r:p.r})))}
}
