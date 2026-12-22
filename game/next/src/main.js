// The core: start-up, the frame loop, light. Flight in flight.js, picture chain in post.js, sky and air in sky.js, views and culling in scene.js, tiers in quality.js.
import * as T from 'three';
import {buildSky} from './sky.js';
import {buildCity,finishLight,U,buildings,SX,SZ} from './world.js';
import {buildGround} from './ground.js';
import {buildHeli} from './heli.js';
import {buildTraffic,glowPoints} from './traffic.js';
import {buildCrowd} from './crowd.js';
import {createGame} from './game.js';
import {createFlight} from './flight.js';
import {Post} from './post.js';
import {City,Mirror,Shadow} from './scene.js';
import {Quality} from './quality.js';
const $=i=>document.getElementById(i);const bar=(t,k)=>{$('load').textContent=t;$('lb').style.width=k+'%';return new Promise(r=>setTimeout(r,16));};
(async()=>{
  const ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',stencil:false,depth:false,alpha:false});ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.shadowMap.autoUpdate=false;ren.info.autoReset=false;ren.toneMapping=T.NoToneMapping;$('c').appendChild(ren.domElement);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.4,2600);
  await bar('SKY',8);buildSky(scene,ren);scene.fog=new T.FogExp2(0x2c2638,.0017);
  // the last sky light, high and from the west: soft shape on the roofs, contact shadows under the cars
  const moon=new T.DirectionalLight(0xc9a8c4,.62);moon.castShadow=true;scene.add(moon,moon.target,new T.HemisphereLight(0x6f7fc0,0x5a3a26,.62));
  await bar('BUILDINGS',25);const C=await buildCity(scene,ren);await bar('STREETS',50);const G=await buildGround(scene,ren,C.slab,C.box);finishLight();
  const city=new City(scene);
  await bar('AIRCRAFT',65);const H=await buildHeli(scene);const TR=buildTraffic(scene);const GP=glowPoints(scene,C.glow,TR.cars);
  await bar('PEOPLE',75);const PP=await buildCrowd(scene);
  const mir=new Mirror(ren,scene,city,[...G.ground,GP.pts]),sh=new Shadow(ren,scene,moon,city,new T.Vector3(-.50,.80,-.33)),post=new Post(ren,scene,cam);
  // ---------- quality and size ----------
  const DPR=()=>Math.max(.5,devicePixelRatio||1);let out=1,last='';
  const apply=(c,s)=>{const w=innerWidth,h=innerHeight,a=w*h;out=Math.min(DPR(),Math.sqrt(c.out/a));const d=Math.min(DPR(),Math.sqrt(c.px/a))*s;const W=Math.round(w*out),HH=Math.round(h*out),key=W+'x'+HH;
    if(key!==last){last=key;ren.setPixelRatio(1);ren.setSize(W,HH,false);}cam.aspect=w/h;cam.updateProjectionMatrix();
    post.configure({samples:c.samples,fmt:c.fmt,aoScale:c.aoScale,aoTaps:c.aoTaps,bloomDiv:c.bloomDiv,sharp:c.sharp,aoOn:c.ao});post.setSize(w*d,h*d,W,HH);Q.shown=d/DPR();
    mir.size(w*d*c.mirror,h*d*c.mirror*.8);mir.far=c.mFar;city.detail=c.detail;if(sh.l.shadow.mapSize.x!==c.shadow||sh.ext!==c.sExt)sh.setup(c.shadow,c.sExt);GP.m.uniforms.h.value=h*d*.5;};
  let Q={};Q=new Quality(ren,(c,s)=>apply(c,s));apply(Q.c,Q.s);addEventListener('resize',()=>apply(Q.c,Q.s));
  const tip=document.createElement('div');tip.style.cssText='position:absolute;right:14px;top:30px;font-size:12px;letter-spacing:.12em;opacity:0;transition:opacity .4s;text-shadow:0 1px 3px #000;pointer-events:none';document.body.insertBefore(tip,$('ld'));let tipT=0;
  const toast=t=>{tip.textContent=t;tip.style.opacity=.9;clearTimeout(tipT);tipT=setTimeout(()=>{tip.style.opacity=0;},2200);};
  // ---------- input and state ----------
  const K={};addEventListener('keydown',e=>{K[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault();if(e.code==='KeyO'&&!e.repeat)toast('PICTURE: '+Q.cycle()+' '+Math.round(Q.shown*100)+'%');});addEventListener('keyup',e=>{K[e.code]=0;});addEventListener('blur',()=>{for(const k in K)K[k]=0;});
  const S={p:new T.Vector3(0,17,190),yaw:0,v:0,vy:0,vx:0,pitch:0,roll:0,cam:new T.Vector3(0,22,212),look:new T.Vector3(),free:null};window.S=S;window.G3={T,ren,scene,cam,U,buildings,post,moon,H,Q,SX,SZ,C,city,mir,sh};
  const FL=createFlight({S,K,H,U,cam,buildings}),hit=FL.hit;window.G3.flight=FL;const tmp=new T.Vector3(),ahead=new T.Vector3();
  function view(){const f=S.free;cam.position.set(...f[0]);cam.up.set(0,1,0);cam.lookAt(...f[1]);if(cam.fov!==f[2]){cam.fov=f[2];cam.updateProjectionMatrix();}}
  let fr=0,drawn=false;
  function draw(dt,mark){ // one full picture. Mirror and shadow take turns on the lighter tiers so that no frame is heavier than its neighbour
    const c=Q.c,first=!drawn;cam.updateMatrixWorld();if(first||fr%c.mEvery===0||mir.moved(cam))mir.render(cam);mark&&mark('mirror');
    ahead.set(0,0,-1).transformDirection(cam.matrixWorld);ahead.y=0;if(first||fr%c.sEvery===(c.sEvery>1?1:0))sh.update(S.free?cam.position:S.p,ahead);city.cull(cam);post.render(dt,mark);drawn=true;}
  function tick(dt){U.time.value+=dt;FL.step(dt);if(S.free)view();cam.updateMatrixWorld();city.cull(cam);if(S.free)U.eye.value.copy(cam.position);else U.eye.value.copy(S.p);U.heli.value.copy(S.p);
    H.rot.rotation.y+=31*dt;H.tr.rotation.x+=60*dt;H.st.visible=U.time.value%1.2<.09;if(H.update)H.update(dt,U.time.value,S);TR.update(Math.min(dt,.1),U.time.value);PP.update(Math.min(dt,.1));game.update(dt,U.time.value);GP.update();}
  // ---------- loop: motion follows a smoothed clock, so one late frame does not show as a jerk ----------
  let was=performance.now(),avg=16.7,debt=0,shown=0,cnt=0,txt=0;
  function frame(now){requestAnimationFrame(frame);let ms=now-was;was=now;if(ms<=0)return;const raw=Math.min(ms,window.__shot?100:200);avg+=(raw-avg)*(Math.abs(raw-avg)<avg*.5?.08:.25);let d=raw;if(raw<60){d=avg+debt*.12;debt+=raw-d;if(Math.abs(debt)>40)debt=0;}else debt=0;
    Q.frame(ms);const dt=Math.max(.001,d/1000);tick(dt);ren.info.reset();Q.begin();draw(dt);Q.end();fr++;
    shown+=ms;cnt++;if(now-txt>500){txt=now;$('spd').textContent=Math.round(Math.hypot(S.v,S.vx)*3.6);$('alt').textContent=Math.round(S.p.y);$('fps').textContent=Math.round(1000*cnt/Math.max(1,shown))+' fps · '+Q.label()+' '+Math.round(Q.shown*100)+'% · '+ren.info.render.calls+' calls';shown=cnt=0;}window.__frames=fr;}
  window.G3.draw=draw;
  const game=await createGame({T,ren,scene,cam,S,K,H,TR,PP,U,buildings,SX,SZ,hit,world:C,quality:Q,toast,post});window.G3.game=game;
  // ---------- warm up: compile everything, upload everything, run every pass once, then measure ----------
  await bar('LIGHTS',84);FL.snap();tick(.016);await ren.compileAsync(scene,cam).catch(()=>{});await bar('LIGHTS',90);
  {const hid=[];scene.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine)&&!o.visible){o.visible=true;hid.push(o);}});city.all(true);city.cull=()=>{};post.aoK=1;draw(.016);delete city.cull;for(const o of hid)o.visible=false;await bar('LIGHTS',95);}
  let a=0;await Q.benchmark(()=>{fr++;tick(.016);S.look.copy(S.p);cam.rotateY((a++%4-1.5)*.35);cam.updateMatrixWorld();draw(.016);});
  S.p.set(0,17,190);FL.snap();post.first=true;fr=0;U.time.value=0;window.G3.stats={bench:Q.bench,gpu:Q.name};
  await bar('READY',100);was=performance.now();requestAnimationFrame(t=>{was=t-16.7;frame(t);});$('ld').classList.add('off');window.__ready=true;
})().catch(e=>{document.getElementById('load').textContent='ERROR: '+e.message;console.error(e);window.__err=String(e.stack||e);});
