import {Vector3} from './lib/three.module.min.js';

export function tailoring(kit){
  const x=kit.seed||0;
  const shoulders=kit.wide??(kit.f?.93:1);
  const waist=(kit.f?.95:1.05)+.11*Math.cos(x*23.3)+(kit.old?.055:0);
  return new Vector3(shoulders,waist,Math.sin(x*48.2));
}

// Shared tailoring and surface detail. Measurements are in metres in the
// rest pose, before the joints move, so stitching stays on the cloth.
export const FIT=`
uniform vec3 build;
mat4 collarPose(mat4 chest,mat4 head,float y){
  float t=smoothstep(1.34,1.45,y);
  return chest*(1.-t)+head*t;
}
// The frame rotates with the lens. The elastic stays on the helmet
// as it pivots at the temples. The village mesh stores the raised pose.
const mat2 hinge=mat2(.696707,.717356,-.717356,.696707);
const vec2 pivot=vec2(1.568,-.138),top=vec2(1.57661,-.15171);
vec3 goggles(vec3 p,inout vec3 n,bool up,bool storedUp){
  if(storedUp){
    p.yz=transpose(hinge)*(p.yz-top)+pivot;
    n.yz=transpose(hinge)*n.yz;
  }
  vec3 d=p-vec3(0.,pivot);
  if(abs(d.x)>.095||d.z>-.073){
    float front=1.-smoothstep(-.08,.08,d.z);
    float tab=1.-smoothstep(-.082,-.036,d.z);
    d.x*=.932-.037*tab;
    d.y*=.895;
    d.z=d.z*.902-.024*tab;
    if(up){
      d.y+=.073*front+.012*tab;
      d.x*=1.-.052*front;
      d.z+=.013*front;
    }
    return vec3(0.,pivot)+d;
  }
  if(up){
    d.yz=hinge*d.yz+top-pivot;
    n.yz=hinge*n.yz;
  }
  d*=vec3(.877,.895,.897);
  d.z-=.008*smoothstep(.069,.11,-d.z);
  if(up)d.yz+=vec2(.014,-.006)*smoothstep(.011,.087,d.y);
  return vec3(0.,pivot)+d;
}
vec3 fitGear(vec3 q,float k){
  if(k==0.){
    // Keep all joint centres and the ends of both cuffs fixed.
    float waist=1.-smoothstep(.0,.29,abs(q.y-1.033));
    float front=1.-smoothstep(.152,.245,abs(q.x));
    float scale=mix(1.04,mix(build.x,build.y+.045,waist),smoothstep(.856,1.04,q.y));
    q.z+=.009*(1.-smoothstep(.86,1.,q.y))*smoothstep(.07,.155,q.z);
    q.x*=1.+(scale-1.)*front;
    q.z+=(q.z-.025)*(scale-1.)*front;
    float arm=smoothstep(.152,.265,abs(q.x));
    float centre=.183+clamp(1.33-q.y,0.,.245)*.435;
    q.x+=arm*clamp((abs(q.x)-centre)*.105,-.006,.006)*sign(q.x)*(1.-smoothstep(.30,.48,-q.z));
  }
  if(k==2.){
    float thigh=smoothstep(.43,.67,q.y)*(1.-smoothstep(.70,.85,q.y));
    q.x*=1.+thigh*(1.-build.x)*.52;
    q.z+=thigh*(q.z-.04)*(.04+build.z*.054);
  }
  if(k==5.)q=vec3(0.,pivot)+(q-vec3(0.,pivot))*vec3(.825,.895,.897);
  if(k==0.&&q.z<-.405){
    float wrist=smoothstep(.405,.52,-q.z);
    vec2 centre=vec2(sign(q.x)*.268,1.012+.27*(q.z+.515));
    q.xy=mix(q.xy,centre,.27*wrist);
  }
  if(k==2.){
    float cuff=1.-smoothstep(.14,.40,q.y);
    q.x=mix(q.x,sign(q.x)*.118,.24*cuff);
    q.y+=.027*cuff;
    q.z-=.005*smoothstep(.74,.84,q.y)*smoothstep(.07,.16,q.z);
  }
  if(k==3.){
    float foot=1.-smoothstep(.098,.17,q.y);
    q.x+=(q.x-sign(q.x)*.118)*.11*foot;
    q.y+=.019*smoothstep(.014,.082,q.y)*foot;
  }
  return q;
}
`;
export const TAILOR=`
float band(float x,float centre,float radius){
  float w=clamp(fwidth(x)*.62,.0003,.008);
  return (1.-smoothstep(radius-w,radius+w,abs(x-centre)))*min(1.,radius/w);
}
void shell(inout vec3 a,inout float ro,vec3 p,vec3 rn,vec3 trim,float detail,float style){
  float x=abs(p.x);
  float zip=1.-smoothstep(.004,.009,x);
  float facing=smoothstep(.0,.42,-rn.z);
  float yoke=1.277+.21*x-.22*p.z;
  float sleeve=smoothstep(.165,.229,x);
  vec3 tape=vec3(.014,.017,.022);
  vec3 thread=mix(a,vec3(.78),.18);
  // Raglan seams, bonded pockets and a wind flap that runs up the collar.
  float shoulder=smoothstep(yoke-.003,yoke+.003,p.y);
  float seam=band(p.y,yoke,.002);
  float arm=band(p.y-.22*p.z,1.259,.0022)*sleeve;
  float cuff=smoothstep(.392,.404,-p.z)*sleeve;
  a=mix(a,mix(a,trim,.72),style*shoulder);
  a=mix(a,a*.54,cuff);
  a*=1.-.45*max(max(seam,arm),band(-p.z,.404,.002)*sleeve);
  if(detail>0.){
    float edge=band(x,.011,.0012)*facing;
    float pad=band(x-.36*(1.058-p.y),.088,.0062)*band(p.y,1.003,.076);
    float breast=band(p.x+.1*(p.y-1.22),.084,.0049)*band(p.y,1.205,.067);
    float pocket=max(pad,breast)*facing*(1.-sleeve);
    a=mix(a,tape,clamp(pocket*.78+zip*facing*.88,0.,1.));
    a*=1.-.32*edge;
    float glint=band(fract(p.y*178.),.5,.155);
    float zipTeeth=glint*band(x,.0016,.0013)*facing;
    float pull=band(p.x,.084,.005)*band(p.y,1.258,.013)*facing;
    float stitch=glint*(edge+arm+seam);
    a=mix(a,thread,min(1.,detail*(.55*zipTeeth+.37*stitch+.95*pull)));
    // Double piping and a small reflective transfer on the outer sleeve.
    float stripe=band(p.y-.22*p.z,1.269,.002)+band(p.y-.22*p.z,1.276,.001);
    float badge=band(p.z,-.164,.035)*band(p.y,1.236,.039)*smoothstep(.235,.278,x);
    a=mix(a,tape,badge*.69);
    a=mix(a,vec3(.63,.64,.62),detail*min(1.,stripe*.39*sleeve+badge*band(p.y+abs(p.z+.164)*.82,1.25,.004)));
  }
  ro=.79-.16*cuff;
}
void pants(inout vec3 a,vec3 p,vec3 rn,float detail){
  float x=abs(p.x);
  float edge=band(x,.201,.002);
  float boot=1.-smoothstep(.217,.227,p.y);
  float vent=band(p.y-.24*x,.719,.006)*smoothstep(.12,.19,x);
  float seam=band(p.y-.24*x,.705,.0015);
  a*=1.-.28*edge-.39*vent-.26*boot-.25*seam;
  a*=1.-.31*band(p.y,.237,.003);
  a+=vec3(.054)*band(p.y,.226,.002)*detail;
}
void trimGear(inout vec3 a,inout float ro,float k,vec3 p,vec3 rn,vec3 helmet,float detail){
  float x=abs(p.x);
  if(k==4.){
    // Leather palms, stitching at the knuckles and wrist cinch.
    float wrist=band(p.z,-.477,.017);
    a=mix(vec3(.021,.021,.024),vec3(.052,.049,.048),smoothstep(.28,.75,rn.y));
    a*=1.-.48*wrist-.39*band(-p.z,.548,.002);
    a+=vec3(.068)*band(-p.z,.494,.0016)*detail;
    ro=.53+.25*wrist;
  }
  if(k==5.){
    float edge=1.-smoothstep(1.509,1.524,p.y);
    float vent=band(x,.057,.007)*band(p.z,-.095,.035)*smoothstep(.45,.81,rn.y);
    a=mix(helmet,vec3(.012),max(edge*.87,vent*.95));
    a*=1.-.34*band(p.y,1.636+.16*p.z,.0016);
    ro=.42+edge*.32;
  }
  if(k==6.){
    float banding=smoothstep(.092,.115,x);
    a*=1.+banding*(.35+.22*sin(p.z*780.)*detail);
    a+=vec3(.14)*banding*band(p.y,1.593,.0019);
  }
  if(k==8.){
    a*=.78+.14*sin(p.y*1150.)*sin(p.x*1100.)*detail;
    ro=.96;
  }
}
`;

// A continuous stretch-knit tube from inside the jacket to the nape.
// The bottom follows the shoulders and the top turns with the chin.
export function addCollar(g){
  const seg=32;
  const rings=[[1.319,.082],[1.364,.094],[1.389,.093],[1.402,.080],
    [1.409,.084],[1.42,.084],[1.432,.074],[1.442,.075],[1.45,.079],
    [1.465,.078],[1.471,.072],[1.469,.061],[1.432,.029]];
  for(let j=0;j<rings.length;j++){
    const [y,r]=rings[j],a=rings[Math.max(0,j-1)],b=rings[Math.min(j+1,rings.length-1)];
    const dy=b[0]-a[0],dr=b[1]-a[1],l=Math.hypot(dy,dr);
    for(let i=0;i<seg;i++){
      const t=i*Math.PI*2/seg,x=Math.sin(t),z=Math.cos(t),k=g.P.length/3;
      const fold=.004*Math.sin(3*t+j*.53)+.002*Math.sin(5*t+j*.32);
      const height=y+fold+(.006+.022*z)*Math.max(0,(y-1.38)/.09);
      g.P.push(r*x,height,r*z-.117+.2*Math.max(0,1.42-y));
      g.N.push(x*dy/l,-dr/l,z*dy/l);
      g.AO.push(j>10?.42:.86+.10*dy/l);
      g.BO.push(3);g.C.push(8);
      const next=i===seg-1?k-seg+1:k+1;
      if(j)g.I.push(k-seg,next-seg,k,k,next-seg,next);
    }
  }
}
