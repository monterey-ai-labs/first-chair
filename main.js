import {groom} from './park.js';
// First Chair: starts everything up and draws the pictures.
import {T,U,R,boot,scene,cam} from './core.js';import {load,snowDetail,M,snow,small,lite,crashed,last as before,note} from './data.js';
import * as terrain from './terrain.js';import * as post from './post.js';import * as shadows from './shadows.js';import * as dome from './dome.js';import * as trees from './trees.js';import * as built from './built.js';import * as skier from './skier.js';import * as rocks from './rocks.js';import * as fx from './fx.js';import * as ride from './ride.js';import * as game from './game.js';import * as place from './place.js';import * as folk from './folk.js';import * as town from './walk.js';import * as live from './live.js';import {setSky,sky} from './sky.js';import {loading,loaded} from './ui.js';
const $=s=>document.querySelector(s),cv=$('#c'),btn=$('#race'),{g}=game,Q=new URLSearchParams(location.search);
const rest=()=>new Promise(r=>setTimeout(r));let scale=1,limit=1,wait_=0,lost=false,failed=false,noted=0;
const fit=()=>{const w=innerWidth,h=innerHeight,m=Math.sqrt((lite?6e5:small?8.5e5:3.4e6)/(w*h)),s=Math.min(devicePixelRatio,m,2)*scale,W=Math.max(320,Math.round(w*s)),H=Math.max(200,Math.round(h*s));R.setPixelRatio(1);R.setSize(W,H,false);post.size(W,H);cam.aspect=w/h;cam.updateProjectionMatrix()};
const focus=new T.Vector3();export function draw(dt,own){U.time.value+=dt;cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();U.camPos.value.copy(cam.position);cam.getWorldDirection(U.camFwd.value);const p=g.you?.p;if(p&&g.mode!=='start'&&g.mode!=='lift')focus.set(p[0],p[1]+.8,p[2]);else focus.copy(cam.position).addScaledVector(U.camFwd.value,g.mode==='start'?0:20);if(p)post.P.me.value.set(p[0],p[1]+.85,p[2]);
  terrain.update();trees.update();rocks.update();built.clock.t+=dt;if(sky.bad&&(wait_=(wait_+1)%45)===0)setSky(sky.now);place.begin();live.chairs();built.update();place.update(dt);fx.flush();if(p)fx.tracks(p[0],p[2]);shadows.draw(focus);const r=post.hdr();R.setRenderTarget(r);R.clear(true,true,false);R.info.reset();R.render(scene,cam);post.finish(dt||1/60)}
try{
  if(!cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'}))throw new Error('This game needs WebGL 2, which this browser does not offer.');
  boot(cv);
  // the browser took the graphics away. drawing on only makes it close the whole page, so stop here and offer a fresh, lighter start
  cv.addEventListener('webglcontextlost',()=>{lost=true;crashed('graphics lost');R.setAnimationLoop(null);if(g.mode!=='load')game.act.hold(true);const b=document.createElement('button');b.id='again';b.textContent='The graphics stopped. Tap to start again.';b.style.cssText='position:fixed;inset:0;z-index:99;border:0;background:#0d1622;color:#fff;font:600 20px/1.4 system-ui,sans-serif;padding:24px';b.onclick=()=>location.reload();document.body.append(b)});
  if(Q.has('log')){const d=document.createElement('pre');d.id='log';d.textContent=`last visit: ${before||'nothing noted'}\nsafe mode now: ${lite}`;d.style.cssText='position:fixed;left:8px;top:60px;z-index:98;margin:0;padding:8px;background:#000c;color:#fff;font:12px/1.4 monospace;white-space:pre-wrap;pointer-events:none';document.body.append(d)}
  let shown = -1;
  await Promise.all([
    load(p => {
      if (failed) return;
      const n = Math.round(p * 88);
      if (n !== shown) { shown = n; loading(n); }
    }, courses => { if (!failed) game.showRuns(courses); }),
    place.load(),
  ]);
  place.furniture().catch(() => {}); // furnishAll handles errors on these same meshes
  const detail = snowDetail().catch(error => console.warn(error));
  place.shape();groom();await rest();
  const steps=[()=>shadows.build(),()=>{setSky('golden')},()=>terrain.build(),()=>{terrain.sunMap();dome.build()},()=>trees.build(),()=>{place.build();built.build();rocks.build()},()=>{skier.build();fx.build()},()=>{shadows.draw(new T.Vector3(3200,2700,4400));game.setup()},()=>{fit();trees.Q.far=3400;game.frame(1/60);draw(1/60)}];let k=0;for(const s of steps){s();loading(88+Math.round(++k/steps.length*10));await rest()}
  detail.then(bytes => { if (bytes && !lost) terrain.finishSnow(bytes); }).catch(error => console.warn(error));
  // the chair one arrives on and the people up there have to be here first
  {let off=false;place.furnishAll().catch(e=>{console.error(e);off=true});const t0=performance.now();while(!(place.P.ready&&town.S.ready)&&!off&&performance.now()-t0<20000)await rest()}
  addEventListener('resize',fit);btn.disabled=false;$('#park').disabled=false;btn.textContent=game.raceLabel();loaded();$('#keys').innerHTML=matchMedia('(pointer:coarse)').matches?'':'<span><kbd>space</kbd> race</span><span><kbd>↑</kbd><kbd>↓</kbd> pick a run</span><span><kbd>F</kbd> ski alone</span><span><kbd>B</kbd> skis or sled</span><span><kbd>T</kbd> time of day</span><span><kbd>M</kbd> trail map</span>';
  const clampd=(v,m)=>Math.max(-m,Math.min(m,v));let even=0,odd=0,owed=0,hit=0,last=performance.now(),slow=0,good=0,n=0;const loop=t=>{if(lite&&t-last<30)return;const raw=(t-last)/1000;last=t;if(small&&t-noted>1000){noted=t;note(`${g.mode}, ${Math.round(t/1000)} s, picture ${R.domElement.width}x${R.domElement.height}, ${even?Math.round(1/even):0} fps, ${R.info.render.triangles} triangles, safe ${lite}`)}if(g.auto===false)return;if(raw>.1){even=0;owed=0}else{if(!even)even=raw;else if(Math.abs(raw-even)>even*.45){if(++odd>5){even=raw;odd=0}}else{odd=0;even+=(raw-even)*.06}owed+=raw}
    // the clock a browser gives is a little ragged; the screen is not. go by the even beat and pay back the rest bit by bit
    let own=raw;if(even&&Math.abs(raw-even)<even*.45){own=even+clampd(owed-even,even*.08);}owed-=own;if(Math.abs(owed)>.04)owed=0;const dt=Math.min(.05,Math.max(.001,own));game.frame(dt);draw(g.paused?0:dt);
    // smaller pictures when the graphics card can't keep up
    if(document.hidden||raw>.2||n++<90)return;if(raw>(lite?.043:.0215))slow++;else slow=Math.max(0,slow-.5);if(raw<(lite?.036:.0175))good++;else good=0;if(slow>36&&scale>.45){limit=scale;hit=t;scale*=.86;slow=0;good=0;n=30;fit();draw(0)}else if(good>200&&scale<1&&(scale/.86<limit*.99||t-hit>12000)){scale=Math.min(1,scale/.86);good=0;n=60;fit();draw(0)}};if(!lost)R.setAnimationLoop(loop);
}catch(e){failed=true;$('#start').inert=true;$('#start').classList.remove('picking');console.error(e);btn.textContent='Could not start';$('#loadsay').textContent='The mountain would not load. '+e.message;$('#loadn').textContent=''}
if(location.hostname==='localhost'){window.G={live,rocks,place,folk,town,g,T,U,cam,M,R,terrain,built,trees,post,setSky,sky,snow,scene,skier,ride,fx,game,draw,get scale(){return scale},
  shot:async(n,w=1200,h=760)=>{const a=g.auto;g.auto=false;R.setSize(w,h,false);post.size(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();for(let i=0;i<3;i++)draw(.0001);const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));await fetch('/'+n+'.jpg',{method:'POST',body:b});fit();g.auto=a;return n},
  play:(t,f)=>{for(let i=0;i<t*60;i++){f&&f(i/60);game.frame(1/60);U.time.value+=1/60;if(i%3===0)fx.tracks(g.you.p[0],g.you.p[2])}}}}
