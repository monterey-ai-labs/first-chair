// The menus' own drawings: the loading hill, a run's side profile, the gauge, the race tracker and the podium.
import * as mini from './mini.js';const {RED,BLUE}=mini;
const $=s=>document.querySelector(s);
// ---------- loading: he skis down the hill as the mountain arrives
let want=0,at=0,hill=null,him=null,len=0,off=false;
const slide=()=>{if(off)return;at+=(want-at)*.09;const p=hill.getPointAtLength(len*at/100),q=hill.getPointAtLength(Math.min(len,len*at/100+4));him.setAttribute('transform',`translate(${p.x} ${p.y}) rotate(${Math.atan2(q.y-p.y,q.x-p.x)*57.3})`);$('#trackline').setAttribute('stroke-dasharray',`${len*at/100} ${len}`);requestAnimationFrame(slide)};
export function loading(n){if(!hill){hill=$('#hill');len=hill.getTotalLength();him=$('#him');slide()}want=n;$('#loadn').textContent=n+'%';
  $('#race').textContent='Loading · '+n+'%';}
export function loaded() {
  want = 100;
  $('#start').classList.remove('picking');
  $('#load').classList.add('gone');
  setTimeout(() => { off = true; $('#load').remove(); }, 250);
}
// ---------- the run from the side, from the real heights
export function profile(c){const W=300,H=74,n=60,p=[];let hi=-1e9,lo=1e9;for(let i=0;i<=n;i++){const y=c.at(c.len*i/n).y;p.push(y);hi=Math.max(hi,y);lo=Math.min(lo,y)}const P=p.map((y,i)=>`${(i/n*W).toFixed(1)} ${(10+(hi-y)/(hi-lo||1)*(H-22)).toFixed(1)}`).join('L');
  return`<svg id="prof" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M${P}L${W} ${H}L0 ${H}z" fill="#fff" fill-opacity=".13"/><path d="M${P}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`}
// ---------- while skiing
export function setup(){}
export function gauge(mph){const g=$('#dial');g.style.setProperty('--v',Math.min(100,mph/70*100));}
export function track(on,me,wr){const e=$('#track');e.hidden=!on;if(!on)return;e.style.setProperty('--me',me);e.querySelector('.wr').hidden=wr==null;if(wr!=null)e.style.setProperty('--wr',wr)}
export function lost(on,ang,text){const e=$('#back');e.classList.toggle('on',on);if(!on)return;e.firstElementChild.firstElementChild.setAttribute('transform',`rotate(${ang*57.3})`);const s=e.lastElementChild;if(s.textContent!==text)s.textContent=text}
let steps=null;
export function podium(won){if(!steps){const o={w:96,h:126,s:52,at:[0,-1.02],up:.14},c=(kit,q)=>mini.still(kit,q,o);steps={y1:c(RED,{pose:'cheer',yaw:.25,t:1}),y2:c(RED,{pose:'stand',yaw:.35,lx:.5,ly:.05}),w1:c(BLUE,{pose:'cheer',yaw:-.2,t:2}),w2:c(BLUE,{pose:'stand',yaw:-.35,lx:-.4,ly:.05})}}
  const s=(p,n,k)=>{const d=document.createElement('div'),b=document.createElement('b');d.className=k;b.textContent=n;d.append(p,b);return d};$('#podium').replaceChildren(...(won?[s(steps.y1,1,'one'),s(steps.w2,2,'two')]:[s(steps.w1,1,'one'),s(steps.y2,2,'two')]))}
export const snowfall=()=>{};
