// Wind and edges run continuously. Impacts share the same output, limiter and pause clock.
import {ImpactAudio} from './impacts.js';
let impacts;
let A,out,n1,wind,windF,hiss,hissF,carve,carveF,low,lowF,muted=false;
export function start(){if(A){A.resume();return}try{A=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const L=A.sampleRate*3,b=A.createBuffer(2,L,A.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)d[i]=Math.random()*2-1;for(let i=0;i<4000;i++){const t=i/4000;d[i]=d[i]*t+d[L-4000+i]*(1-t)}}n1=b;
  out=A.createGain();out.gain.value=muted?0:.8;const lim=A.createDynamicsCompressor();lim.threshold.value=-10;out.connect(lim);lim.connect(A.destination);
  impacts=new ImpactAudio(A,out,(material,v)=>noiseBurst(material==='snow'?.24:.12,v*.9,
    {snow:1800,tree:2400,rock:6200,tower:4800,binding:7300,person:1200,wall:2000}[material]));
  const src=(type,f,q,rate=1)=>{const s=A.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate;const F=A.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(F);F.connect(g);g.connect(out);s.start(0,Math.random()*2);return[g,F]};
  [wind,windF]=src('bandpass',400,.6);[hiss,hissF]=src('highpass',3200,.4);[carve,carveF]=src('bandpass',1300,1.5,.8);[low,lowF]=src('lowpass',120,.8,.5)}
const set=(p,v,t=.06)=>p.setTargetAtTime(v,A.currentTime,t);
export function ride(r,on){
  if(!A)return;
  if(on&&!r.down&&!muted)impacts.approach(r);
  const v=on&&!r.down?r.speed:0,a=r.air?0:1,sk=r.skid,g=Math.min(1.5,Math.abs(r.g)),p=r.powder;// the wind in the ears grows far faster than the speed: a whisper at 15 mph, a rush at 30, a roar at 50
  const rush=on&&r.down?r.speed*.82:v,T=A.currentTime,gust=1+Math.min(.45,rush/60)*(Math.sin(T*5.3)*.5+Math.sin(T*8.9+1)*.3+Math.sin(T*2.1)*.4);set(wind.gain,Math.min(.85,(rush/24)**2.5*.52*gust+(on?.010:.0)));set(windF.frequency,230+rush*30);
  set(hiss.gain,a*Math.min(.30,(v/30)*.05*(1-p*.5)+sk*Math.min(1,v/9)*.26));set(hissF.frequency,3600-sk*1500-p*1200);set(carve.gain,a*Math.min(.24,(v/26)*(.03+g*.12)*(1-p*.6)+sk*.10*Math.min(1,v/9)));set(carveF.frequency,680+g*620+v*16);set(low.gain,a*Math.min(.5,(v/28)*(.16+Math.min(1,r.bump*.35)*.35)));set(lowF.frequency,80+v*3)}
function noiseBurst(t,vol,nf){
  if(!A||muted)return;
  const T=A.currentTime,s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();
  s.buffer=n1;f.type='lowpass';f.frequency.setValueAtTime(nf,T);f.frequency.exponentialRampToValueAtTime(120,T+t);
  g.gain.setValueAtTime(vol,T);g.gain.exponentialRampToValueAtTime(.0008,T+t);
  s.connect(f).connect(g).connect(out);s.start(T,Math.random()*2,t+.05);
}
export const contact=(material,speed,part='chest')=>{if(!muted)impacts?.contact(material,speed,part)};
export const land=(speed,soft=0,rock=false,failed=false)=>{if(!muted)impacts?.land(speed,soft,rock,failed)};
export const tumble=(r,camera,indoors=false)=>{if(!muted)impacts?.tumble(r,camera,indoors)};
export const recover=()=>impacts?.recover();
export const resetImpacts=()=>impacts?.reset();
export const pop=()=>noiseBurst(.12,.10,3800),click=()=>noiseBurst(.03,.05,6000);
export const chime=(k=0)=>{if(!A||muted)return;[0,7,12].slice(0,k+1).forEach((s,i)=>{const T=A.currentTime+i*.07,o=A.createOscillator(),g=A.createGain();o.type='sine';o.frequency.value=523*2**(s/12);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(.055,T+.01);g.gain.exponentialRampToValueAtTime(.0005,T+.5);o.connect(g);g.connect(out);o.start(T);o.stop(T+.55)})};
export const mute=()=>{muted=!muted;if(muted)resetImpacts();if(A)set(out.gain,muted?0:.8,.02);return muted};export const pause=p=>{if(A)p?A.suspend():A.resume()};export const stream=()=>{if(!A)return null;const d=A.createMediaStreamDestination();out.connect(d);return d.stream};
// unpacked, all the voices take 110 MB. phones keep them as they came down and unpack the last few they need
export const shelf=(max,url)=>{const raw={},open=new Map();const fetch_=id=>raw[id]||(raw[id]=fetch(url(id)).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).catch(()=>{delete raw[id];return null}));
  const get=id=>{let b=open.get(id);if(b)open.delete(id);else b=fetch_(id).then(a=>a&&bus().A.decodeAudioData(a.slice(0))).catch(()=>{open.delete(id);return null});open.set(id,b);while(open.size>max)open.delete(open.keys().next().value);return b};return{get,fetch:fetch_}};
export const bus=()=>({A,out});
