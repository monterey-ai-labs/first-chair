// Snow features on the existing Groove Park line. Shape the same survey grid
// that feeds both the render mesh and the physics height sampler.
import {M,HN,SN,HK,HB,mix,sst,ground} from './data.js';
export const jumps=[
  [2077.7,4932.4,.117,.993,2.3],
  [2103.2,5006.1,.466,.885,2.65],
  [2144.1,5077.8,.321,.947,2.9]
];
export function groom(){
  for(const [x,z,dx,dz,h] of jumps){
    const y=ground(x,z),grade=(ground(x+dx*16,z+dz*16)-ground(x-dx*16,z-dz*16))/32;
    for(let i=Math.floor(x/2)-16;i<x/2+17;i++)for(let j=Math.floor(z/2)-16;j<z/2+17;j++){
      const X=i*2+1-x,Z=j*2+1-z,d=X*dx+Z*dz,w=Math.abs(X*dz-Z*dx);
      const edge=sst(11,5,w),plate=sst(-22,-14,d)*sst(24,12,d)*edge;
      if(!plate)continue;
      const k=j*HN+i;
      const rise=d<0?h*Math.max(0,1+d/14)**2:h*sst(10,0,d);
      const value=mix(M.H[k]*HK+HB,y+grade*d,plate)+rise*edge;
      M.H[k]=(value-HB)/HK;
      const l=((j>>1)*SN+(i>>1))*4;
      M.S[l]=Math.max(M.S[l],plate*255);M.S[l+1]*=1-plate;
    }
  }
}
// Blue dye at the lip and along the edges makes the takeoff visible on white snow.
export const dye=`
  if(d<140.&&abs(p.x-2110.)<65.&&abs(p.y-5000.)<110.){
    float ink=0.;
    ${jumps.map(([x,z,dx,dz])=>`{
      vec2 dp=p-vec2(${x},${z}),v=vec2(${dx},${dz});
      float l=dot(dp,v),w=abs(dot(dp,vec2(v.y,-v.x)));
      float rim=min(max(abs(l+1.95)-.22,w-5.1),max(abs(w-5.)-.11,abs(l+7.9)-6.1));
      float aa=max(.04,d*.0017);ink=max(ink,1.-smoothstep(-aa,aa,rim));
    }`).join('')}
    col=mix(col,col*vec3(.055,.53,.93),ink*.93);
  }`;
