import {unpack} from './skier-data.js';
// Loads the mountain: heights, run surfaces, trees and the map, and answers "how high is the snow here?" for everything that moves.
export const SIZE=7168,HN=3584,SN=1792,ON=2048,OCELL=32;   // the resort square in metres, its height grid (2 m), its surface grid (4 m), the grid of the country around (32 m)
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// phones and tablets: a browser tab there may only hold about a gigabyte, so they get smaller pictures and nothing is kept twice
export const small=matchMedia('(pointer:coarse)').matches;
// a tab that was closed for using too much memory comes back by itself: then everything is drawn plainer, for a week
const MARK='first-chair:open',PLAIN='first-chair:plain';
export const crashed=why=>{try{localStorage[PLAIN]=Date.now();localStorage['first-chair:where']+=' '+why}catch{}};
/** What the last visit was doing when it ended; ?log shows it. */
export const last=(()=>{try{return localStorage['first-chair:where']||''}catch{return''}})();
export const note=s=>{try{localStorage['first-chair:where']=s}catch{}};
export const lite=small&&(()=>{try{const s=localStorage,n=Date.now();if(n-(+s[MARK]||0)<6e4)s[PLAIN]=n;const on=n-(+s[PLAIN]||0)<6048e5,beat=()=>{s[MARK]=Date.now()},rest=()=>s.removeItem(MARK);beat();setInterval(()=>document.hidden||beat(),1e4);addEventListener('pagehide',rest);addEventListener('pageshow',beat);document.addEventListener('visibilitychange',()=>document.hidden?rest():beat());return on}catch{return false}})();
// there, heights stay the whole numbers they are stored as (half the size): metres = number * HK + HB
export const HK=small?.02:1,HB=small?1800:0,OK=small?.5:1,OB=small?1200:0;
export const M={};      // everything loaded ends up in here
let total=0,have=0,tell=()=>{};
async function grab(url){
  const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);
  const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;have+=value.length;tell(Math.min(.98,have/total))}
  const o=new Uint8Array(n);let k=0;for(const p of parts){o.set(p,k);k+=p.length}return o}
// binary data travels as the pixels of a grey PNG (build/wrap.py): find the packed rows, unpack them, drop the filter byte before each
const expand = async parts => {
  const stream = new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
};
const inflate=async u=>{const d=new DataView(u.buffer,u.byteOffset),parts=[];let p=8,W=0,H=0;while(p<u.length){const n=d.getUint32(p),t=d.getUint32(p+4);if(t===0x49484452){W=d.getUint32(p+8);H=d.getUint32(p+12)}else if(t===0x49444154)parts.push(u.subarray(p+8,p+8+n));p+=12+n}
  const r=await expand(parts),n=new DataView(r.buffer);for(let j=0;j<H;j++)r.copyWithin(j*W,j*(W+1)+1,(j+1)*(W+1));return r.subarray(4,4+n.getUint32(0,true))};   // moved together where they lie, not copied
// heights are kept as what a plane through three neighbours gets wrong
function heights(b,n,step,base,whole){const o=new(whole?Uint16Array:Float32Array)(n*n),q=new Int32Array(n),h=n*n;for(let j=0,k=0;j<n;j++){let s=0;for(let i=0;i<n;i++,k++){const z=b[k]|b[h+k]<<8;s+=z&1?-(z+1>>1):z>>1;q[i]+=s;o[k]=whole?q[i]:q[i]*step+base}}return o}
function planes(b,n,c){const o=new Uint8Array(n*n*c);for(let p=0;p<c;p++)for(let j=0;j<n;j++){let s=0,k=p*n*n+j*n,w=(j*n)*c+p;for(let i=0;i<n;i++,k++,w+=c){s=s+b[k]&255;o[w]=s}}return o}
// prepared snow on the narrow runs that surface.png misses: how many cells, steps from one to the next, groomed, bumps
function patch(S,b){const n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),d=new Uint32Array(b.slice(4,4+n*4).buffer);for(let i=0,k=0;i<n;i++){k+=d[i];S[k*4]=b[4+n*4+i];S[k*4+1]=b[4+n*5+i]}}
async function skierMesh() {
  const level = async name => unpack(await expand([await grab('data/skier-' + name + '.bin')]));
  try {
    // The reader skips the first level on phones. Give it an empty header
    // there instead of fetching a body it will immediately throw away.
    const [near, far] = await Promise.all([small ? new Uint8Array(8) : level('near'), level('far')]);
    const mesh = new Uint8Array(near.length + far.length);
    mesh.set(near);
    mesh.set(far, near.length);
    return mesh;
  } catch {
    // Older mirrors might only have the original combined file.
    return inflate(await grab('data/skier.png'));
  }
}

// This map affects the fine grain of the snow in the shader only. All
// measured heights, footprints and ski physics are in the main load.
export async function snowDetail() {
  const response = await fetch('data/snow.png');
  if (!response.ok) throw new Error('Snow texture ' + response.status);
  const bytes = await inflate(new Uint8Array(await response.arrayBuffer()));
  return heights(bytes, 2048, .025, -7.2138);
}

export async function load(progress, showRuns = () => {}) {
  tell=progress||tell;total=small?18.35e6:23.78e6;
  const map = grab('data/map.json').then(bytes => {
    const data = JSON.parse(new TextDecoder().decode(bytes));
    showRuns(data.courses);
    return data;
  });
  // all files come down side by side, but they are unpacked one after the other, so that not all of them lie open at once
  let turn=Promise.resolve();const f=(n,g=u=>u)=>{const b=grab('data/'+n);b.catch(()=>{});return turn=turn.then(()=>b).then(inflate).then(g)};
  const pic=(n,ty)=>grab('data/'+n).then(u=>createImageBitmap(new Blob([u],{type:ty}),{colorSpaceConversion:'none',premultiplyAlpha:'none'}));
  const[h,s,d,o,t,m,sk,img,gr,tA,tB,tu,fx]=await Promise.all([f('height.png',h=>heights(h,HN,.02,1800,small)),f('surface.png',s=>planes(s,SN,4)),small?null:f('side.png',d=>planes(d,SN,2)),f('outer.png',o=>heights(o,ON,.5,1200,small)),f('trees.png'),map,skierMesh(),grab('data/outer.jpg').then(u=>createImageBitmap(new Blob([u],{type:'image/jpeg'}),{colorSpaceConversion:'none',...(small?{resizeWidth:1024,resizeHeight:1024,resizeQuality:'high'}:{})})),f('grown.png'),pic(small?'treesA_s.webp':'treesA.webp','image/webp'),pic(small?'treesB_s.jpg':'treesB.jpg','image/jpeg'),pic('tuft.webp','image/webp'),f('snowfix.png')]);M.trees2={grown:gr,A:tA,B:tB,tuft:tu};
  M.map=m;M.H=h;M.O=o;M.S=s;patch(M.S,fx);M.outerImg=img;M.skier=sk;
  const e=d;if(e)M.D=new Float32Array(SN*SN);if(e)for(let i=0;i<SN*SN;i++)M.D[i]=(e[i*2]|e[i*2+1]<<8)/100-60;
  // trees, each measured by laser (build/forest.py): how many stand in each 64 m cell, then where in it, how tall, how wide the crown, and whether it is dead
  const C=112*112,cnt=new Uint16Array(t.buffer,t.byteOffset,C),n=(t.length-C*2)/4,T=M.T={n,x:new Float32Array(n),z:new Float32Array(n),h:new Float32Array(n),r:new Float32Array(n),dead:new Uint8Array(n),y:new Float32Array(n),at:new Uint32Array(C+1)};
  let k=0;for(let c=0;c<C;c++){T.at[c]=k;const cx=c%112*64,cz=(c/112|0)*64;let q=0;for(let i=0;i<cnt[c];i++,k++){q+=t[C*2+k];T.x[k]=cx+(q+.5)/4;T.z[k]=cz+(t[C*2+n+k]+.5)/4;T.h[k]=t[C*2+2*n+k]/4.8;const w=t[C*2+3*n+k];T.r[k]=(w&127)/12;T.dead[k]=w>>7}}T.at[C]=k;
  for(let i=0;i<n;i++)T.y[i]=ground(T.x[i],T.z[i]);
  const O=m.outer;M.ox=O[0];M.oz=O[1];tell(1);
  // If a mirror was missing one level, the other request may finish late.
  tell = () => {};
  return M;
}
// ---------- the same numbers as in the shaders (glsl.js), so that nobody floats or sinks
const f0=x=>x-Math.floor(x);
export function hash2(i,j){let x=Math.imul(i|0,1597334677)^Math.imul(j|0,3812015801|0);x=Math.imul(x^x>>>16,0x45d9f3b);x=x^x>>>16;const a=(x&0xffff)/65536,b=(x>>>16)/65536;return[a,b]}
const h1=(i,j)=>{let x=Math.imul(i|0,1597334677)^Math.imul(j|0,3812015801|0);x=Math.imul(x^x>>>16,0x45d9f3b);x=x^x>>>16;return(x&0xffff)/65536};
export function vnoise(x,z){const i=Math.floor(x),j=Math.floor(z);let a=x-i,b=z-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(h1(i,j),h1(i+1,j),a),mix(h1(i,j+1),h1(i+1,j+1),a),b)}
const w4=(t,w)=>{const s=1-t;w[0]=s*s*s/6;w[1]=(3*t*t*t-6*t*t+4)/6;w[2]=(3*s*s*s-6*s*s+4)/6;w[3]=t*t*t/6};const WX=[0,0,0,0],WZ=[0,0,0,0];
export function ground(x,z){ // the smooth snow surface of the resort, m above the sea
  const u=clamp(x/2-.5,1,HN-3.001),v=clamp(z/2-.5,1,HN-3.001),i=Math.floor(u),j=Math.floor(v);w4(u-i,WX);w4(v-j,WZ);let s=0;const H=M.H;for(let b=0;b<4;b++){const k=(j+b-1)*HN+i-1;s+=WZ[b]*(H[k]*WX[0]+H[k+1]*WX[1]+H[k+2]*WX[2]+H[k+3]*WX[3])}return s*HK+HB}
export function surf(x,z,c){const u=clamp(x/4-.5,0,SN-1.001),v=clamp(z/4-.5,0,SN-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=(j*SN+i)*4+c,S=M.S;return mix(mix(S[k],S[k+4],a),mix(S[k+SN*4],S[k+SN*4+4],a),b)/255}
export function moguls(x,z){const X=x/4.1,Z=z/4.1,i=Math.floor(X),j=Math.floor(Z);let s=0;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const h=hash2(i+p,j+q),dx=i+p+.5+(h[0]-.5)*.7-X,dz=j+q+.5+(h[1]-.5)*.7-Z;s+=Math.exp(-9*(dx*dx+dz*dz))}return(1+Math.log(s+1e-5)/9*1.45-.38)/.66}
export function micro(x,z){const g=surf(x,z,0),m=surf(x,z,1),off=1-sst(.25,.6,Math.max(g,m));let y=0;if(m>.02)y+=sst(.05,.7,m)*(moguls(x,z)*.62-.3);if(off>.01)y+=off*((vnoise(x/7,z/7)-.5)*.42+(vnoise(x/2.3+31,z/2.3)-.5)*.13);y+=(1-off)*(vnoise(x/11,z/11)-.5)*.16;return y}
export const snow=(x,z)=>ground(x,z)+micro(x,z);
export function normal(x,z,e=.35,out=[0,0,0]){const a=snow(x+e,z)-snow(x-e,z),b=snow(x,z+e)-snow(x,z-e),l=Math.hypot(a,2*e,b);out[0]=-a/l;out[1]=2*e/l;out[2]=-b/l;return out}
