// The core: start-up, the frame loop, light. Flight in flight.js, picture chain in post.js, sky and air in sky.js, views and culling in scene.js, tiers in quality.js.
import {buildTrees} from './trees.js';import * as T from 'three';
import {createGL,openBook,openPipes} from './wgl.js';import {gpuSwitch} from './gpuswitch.js';import {buf,fetchAll} from './util.js';
import {buildSky} from './sky.js';
import {U} from './world.js';
import {loadGeo} from './geo.js';
import {buildTokyo} from './tokyo.js';
import {buildLandmarks} from './landmarks.js';
import {createTown} from './town.js';
import {createTraffic} from './traffic.js';import {buildReal,LIVE} from './real.js';import {createCrowd} from './crowd.js';
import {buildHeli} from './heli.js';
import {createGame} from './game.js';
import {createFlight} from './flight.js';
import {Post} from './post.js';
import {Mirror,Shadow} from './scene.js';
import {sheetsReady} from './kneeboard.js';import {Quality} from './quality.js';import {createWalk} from './walk.js';import {Probe,loadDetail} from './surface.js';
const $=i=>document.getElementById(i);const LT=window.__load=[];
// progress is typed on the memo, which has been on the screen since the page opened
const bar=(t,k)=>{LT.push([t+' '+Math.round(k),performance.now()]);const m=$('ovStats');if(m&&t!=='READY'){m.textContent='PREFLIGHT '+Math.round(k)+'%';$('brief').style.setProperty('--p',k/100);}return new Promise(r=>setTimeout(r,16));};
(async()=>{fetchAll();
  await new Promise(r=>{requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,0)));setTimeout(r,250);});   // the memo first
  const cv=document.createElement('canvas');let gpu=null;const GP=gpuSwitch();if(GP.on)gpu=await createGL(cv,async()=>openBook(await buf('assets/wgsl.bin'))).catch(e=>{console.error(e);return null;});if(gpu){gpu.onlost=GP.fail;if(!gpu.dry&&!window.__noheat)buf('assets/pipes.bin').then(openPipes).then(l=>gpu.heat(l)).catch(e=>console.error('[gpu] '+e));}   // WebGPU under three.js (wgl.js); null: this browser has none, WebGL as before
  const ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',stencil:false,depth:false,alpha:false,...(gpu?{canvas:cv,context:gpu}:{})});ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.shadowMap.autoUpdate=false;ren.info.autoReset=false;ren.toneMapping=T.NoToneMapping;$('c').appendChild(ren.domElement);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.4,8800);U.view=new T.Vector3(600,22,-430);
  await bar('SKY',5);await loadDetail(ren);buildSky(scene,ren);scene.fog=new T.FogExp2(0x0a121b,.0017);
  // the last sky light, high and from the west: soft shape on the roofs, contact shadows under the cars
  const moon=new T.DirectionalLight(0x7f9fcc,.40);moon.castShadow=true;scene.add(moon,moon.target,new T.HemisphereLight(0x3a5578,0x1c262c,.17));
  await bar('TOKYO',9);const geo=await loadGeo(),C=await buildTokyo(scene,ren,geo,{bar:k=>bar('TOKYO',10+k*62),landmarks:buildLandmarks,ctx:{ren,cam}}),city=C.city,town=createTown(C,geo);
  await bar('AIRCRAFT',74);const H=await buildHeli(scene);
  // the aircraft's lamps ride on their own carrier: hiding the aircraft must not change the number of lights, or every shader would be rebuilt in mid flight
  const rig=new T.Group(),lamps=[];H.g.traverse(o=>{if(o.isLight)lamps.push(o);});for(const l of lamps){if(l.target&&l.target.parent)rig.add(l.target);rig.add(l);}scene.add(rig);let lit=true;
  const carry=()=>{rig.position.copy(H.g.position);rig.quaternion.copy(H.g.quaternion);const v=H.g.visible;if(v!==lit){lit=v;for(const l of lamps){if(!v)l.userData.was=l.intensity;l.intensity=v?l.userData.was:0;}}};
  const TR=createTraffic(scene,C,{}),PP=createCrowd(scene,C,{TR}),RE=await buildReal(scene),FO=await buildTrees(scene);
  const mir=new Mirror(ren,scene,city,[...C.ground,...C.noMirror]),sh=new Shadow(ren,scene,moon,city,new T.Vector3(-.50,.80,-.33)),post=new Post(ren,scene,cam),pb=new Probe(ren,scene,city,[H.g,C.lamps,PP.P.mesh]);
  // ---------- quality and size ----------
  mir.lampH=C.lampM.uniforms.h;
  const DPR=()=>Math.max(.5,devicePixelRatio||1);let out=1,last='';
  const apply=(c,s)=>{const w=innerWidth,h=innerHeight,a=w*h;const d=out=Math.min(DPR(),Math.sqrt(c.px/a))*s;const W=Math.max(16,w*d|0),HH=Math.max(16,h*d|0),key=W+'x'+HH;
    if(key!==last){last=key;ren.setPixelRatio(1);ren.setSize(W,HH,false);}cam.aspect=w/h;cam.updateProjectionMatrix();
    post.configure(c);post.setSize(W,HH);Q.shown=d/DPR();
    mir.size(w*d*c.mirror,h*d*c.mirror*.8);mir.far=c.mFar;pb.setup(c.probe,c.pEvery);city.detail=c.detail;C.near.reach=c.detail>450?330:c.detail>300?260:180;C.bays.R=/[?&]flat/.test(location.search)?0:c.bays;if(sh.l.shadow.mapSize.x!==c.shadow||sh.ext!==c.sExt)sh.setup(c.shadow,c.sExt);C.lampM.uniforms.h.value=C.plan.flow.uni.h.value=h*d*.5;};
  let Q={};Q=new Quality(ren,(c,s)=>apply(c,s));apply(Q.c,Q.s);addEventListener('resize',()=>apply(Q.c,Q.s));
  const tip=document.createElement('div');tip.style.cssText='position:absolute;right:calc(56px*var(--k));top:calc(52px*var(--k));font:600 15px/1.2 var(--f);letter-spacing:.06em;color:var(--gr);opacity:0;transition:opacity .4s;text-shadow:var(--t);pointer-events:none';document.body.append(tip);let tipT=0;
  // while the owner tests: what the card really draws, small, in every screenshot
  const rd=document.createElement('div');rd.id='fpr';rd.style.cssText='position:absolute;right:calc(60px*var(--k));bottom:4px;font:500 10px/1.2 var(--f);letter-spacing:.06em;color:var(--gr);opacity:.5;pointer-events:none;z-index:9;white-space:pre;text-align:right;line-height:1.5';document.body.append(rd);let rN=0,rT=performance.now();const count=()=>{rN++;const t=performance.now();if(t-rT>1000){rd.textContent=Q.tier.toUpperCase()+(Q.L?'-'+Q.L:'')+'  '+ren.domElement.width+'\u00d7'+ren.domElement.height+'  '+Math.round(rN*1000/(t-rT))+' FPS'+(Q.gpu?'  '+Q.gpu.toFixed(1)+' MS':'')+'  CPU '+cpu.toFixed(1)+(gpu?'  '+gpu.count.pass+'P':'')+(gpu&&gpu.ts?'\n'+Object.entries(gpu.sect).filter(e=>e[1]>.15).map(([k,v])=>k.toUpperCase()+' '+v.toFixed(1)).join('  '):'');rN=0;rT=t;if(gpu)gpu.count.pass=0;}requestAnimationFrame(count);};requestAnimationFrame(count);
  const toast=t=>{tip.textContent=t;tip.style.opacity=.9;clearTimeout(tipT);tipT=setTimeout(()=>{tip.style.opacity=0;},2200);};
  // ---------- input and state ----------
  const K={};const free=e=>{if(!e.shiftKey)K.ShiftLeft=K.ShiftRight=0;};addEventListener('pointermove',free);addEventListener('pointerdown',free);addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey){for(const k in K)K[k]=0;return;}if(!e.repeat&&(e.code==='KeyX'||e.code==='KeyZ'))K['n'+e.code]=(K['n'+e.code]|0)+1;/* counted, so that a short press between two late pictures is not lost */K[e.code]=1;if(!/^Shift/.test(e.code))free(e);if(/Arrow|Space/.test(e.code))e.preventDefault();if(e.code==='KeyO'&&!e.repeat)toast('PICTURE: '+Q.cycle()+' '+Math.round(Q.shown*100)+'%');});addEventListener('keyup',e=>{K[e.code]=0;free(e);if(/^(Meta|OS)/.test(e.code))for(const k in K)K[k]=0;});addEventListener('blur',()=>{for(const k in K)K[k]=0;});
  const S={p:new T.Vector3(620,17,-430),yaw:0,v:0,vy:0,vx:0,pitch:0,roll:0,cam:new T.Vector3(600,22,-410),look:new T.Vector3(),free:null,in:{thr:0,turn:0,lift:0,boost:1},off:false,hold:false,bump:0,shake:0,cockpit:false};window.S=S;window.G3={FO,LIVE,T,TR,PP,ren,scene,cam,U,post,moon,H,Q,C,geo,town,city,mir,sh};
  const FL=createFlight({S,K,H,U,cam,town});window.G3.flight=FL;const tmp=new T.Vector3(),ahead=new T.Vector3();
  function view(){const f=S.free;cam.position.set(...f[0]);cam.up.set(0,1,0);cam.lookAt(...f[1]);if(cam.fov!==f[2]){cam.fov=f[2];cam.updateProjectionMatrix();}}
  let fr=0,drawn=false,game=null,walk=null;
  function draw(dt,mark){carry(); // one full picture. Mirror and shadow take turns on the lighter tiers so that no frame is heavier than its neighbour
    const c=Q.c,first=!drawn;if(!C.slice.done)C.slice.shoot(city,[H.g,PP.P.mesh]);cam.updateMatrixWorld();U.view.copy(cam.position);RE.update(cam.position);FO.update(cam.position);pb.update(cam,dt);mark&&mark('probe');post.own=S.seat>0||S.cockpit?null:S.p;post.hold=S.cockpit?2.6:0;const hi=cam.position.y;const sea=hi<60||C.waterNear(cam.position);U.mirK.value=sea?1:0;if(sea&&(first||fr%(hi>45?c.mEvery*2:c.mEvery)===0||hi<45&&mir.moved(cam))){mir.far=hi>30?Math.min(c.mFar,320):c.mFar;mir.render(cam);}mark&&mark('mirror');
    ahead.set(0,0,-1).transformDirection(cam.matrixWorld);ahead.y=0;if(first||fr%c.sEvery===(c.sEvery>1?1:0))sh.update(S.free?cam.position:S.p,ahead);mark&&mark('kept');city.cull(cam);post.render(dt,mark);drawn=true;}
  const ax=(a,b,c,d)=>((K[a]||K[b])?1:0)-((K[c]||K[d])?1:0);
  // one step of the world without drawing it (the test bot runs the campaign on this). game.js fills S.in; plain keys drive it when there is no game
  function tick(dt){dt*=S.tm||1;U.time.value+=dt;if(!game||!game.G){const u=S.in;u.thr=ax('KeyW','ArrowUp','KeyS','ArrowDown');u.turn=ax('KeyA','ArrowLeft','KeyD','ArrowRight');u.lift=ax('Space','KeyE','ShiftLeft','KeyQ');u.boost=K.ShiftRight||K.KeyF?1.6:1;}
    city.cull(cam);FL.step(dt);if(S.free)view();U.eye.value.copy(S.free?tmp.set(...S.free[0]):S.p);U.heli.value.copy(S.p);
    if(!S.off){H.rot.rotation.y+=31*dt;H.tr.rotation.x+=60*dt;}H.st.visible=U.time.value%1.2<.09;if(H.update)H.update(dt,U.time.value,S);C.update(dt,U.time.value);TR.update(Math.min(dt,.1),cam);PP.update(Math.min(dt,.1),cam);if(game)game.update(dt,U.time.value);}
  window.G3.tick=dt=>{tick(dt);walk&&stroll(dt);};const stroll=dt=>{walk.update(dt,game.au);view();};
  // ---------- loop: motion follows a smoothed clock, so one late frame does not show as a jerk ----------
  let was=performance.now(),avg=16.7,debt=0,shown=0,cnt=0,txt=0;
  let cpu=0;const gmark=k=>gpu.mark(k);
  function frame(now){requestAnimationFrame(frame);const now0=performance.now();if(window.__bot||S.away){was=now;return;}if(gpu&&gpu.fly>2&&now-was<180)return;/* the card is behind: no queue of old pictures between the key and the screen */let ms=now-was;was=now;if(ms<=0)return;const raw=Math.min(ms,window.__shot?100:200);avg+=(raw-avg)*(Math.abs(raw-avg)<avg*.5?.08:.25);let d=raw;if(raw<60){d=avg+debt*.12;debt+=raw-d;if(Math.abs(debt)>40)debt=0;}else debt=0;
    if(!walk&&!window.__shot&&(document.getElementById('medal'))){tick(d/1000);window.__frames=++fr;return;} // the start and end screens cover the city: do not draw it
    if(game&&game.covered){window.__frames=++fr;return;} // so do the pages between the missions
    Q.frame(ms);const dt=S.hold?0:Math.max(.001,d/1000);{const n=Math.min(6,Math.max(1,Math.ceil(dt/.034)));for(let i=0;i<n;i++)window.G3.tick(dt/n);}/* the controls think in short steps however late the picture is */if(S.free)view();if(S.view&&!walk)S.view(cam,dt);ren.info.reset();Q.begin();if(gpu&&fr%6===0)gpu.frameIn();draw(dt,gpu&&gpu.clock?gmark:undefined);if(gpu){gpu.frameOut();Q.gpu=gpu.total;}Q.end();cpu+=(performance.now()-now0-cpu)*.1;fr++;
    shown+=ms;cnt++;if(now-txt>500){txt=now;$('fps').textContent=Math.round(1000*cnt/Math.max(1,shown))+' fps · '+Q.label()+' '+Math.round(Q.shown*100)+'% · '+ren.info.render.calls+' calls';shown=cnt=0;}window.__frames=fr;}
  window.G3.draw=draw;
  game=await createGame({T,ren,scene,cam,S,K,H,TR,PP,U,town,world:C,quality:Q,toast,post});window.G3.game=game;if(window.__walk){walk=createWalk({S,K,H,TR,town,touch:matchMedia('(pointer:coarse)').matches});window.G3.walk=walk;const on=()=>{game.au&&game.au.start();};addEventListener('pointerdown',on,{once:true});addEventListener('keydown',on,{once:true});}
  // ---------- warm up: compile everything, upload everything, run every pass once, then measure ----------
  await bar('LIGHTS',84);if(!window.__bot){FL.snap();tick(.016);sh.at.x=1e9;ren.setRenderTarget(post.sc);if(gpu)await gpu.hot;const all=gpu?null:ren.compileAsync(scene,cam).catch(()=>{});post.warm();LT.push(['programs '+ren.info.programs.length,performance.now()]);await all;ren.setRenderTarget(null);await bar('LIGHTS',90);
  {const hid=[],cull=city.cull;scene.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine)&&!o.visible){o.visible=true;hid.push(o);}});city.all(true);city.cull=()=>{};post.aoK=1;draw(.016);city.cull=cull;for(const o of hid)o.visible=false;await bar('LIGHTS',95);}
  let a=0;const rx=cam.rotation.clone();await Q.benchmark(()=>{fr++;cam.rotation.copy(rx);cam.rotateY((a++%4-1.5)*.35);draw(.016);});cam.rotation.copy(rx);}
  FL.snap();post.first=true;fr=0;window.G3.stats={bench:Q.bench,gpu:Q.name};
  await Promise.race([Promise.all([sheetsReady(),document.fonts.ready]),new Promise(r=>setTimeout(r,20000))]);const held=$('startBtn')&&$('startBtn').classList.contains('held');await bar('READY',100);was=performance.now();requestAnimationFrame(t=>{was=t-16.7;frame(t);});document.body.classList.remove('load');game.ready&&game.ready(held);window.__ready=true;GP.up(!!gpu);if(gpu)gpu.live=true;
})().catch(e=>{const m=document.getElementById('ovStats');if(m)m.textContent='GROUNDED: '+e.message;document.body.classList.remove('load');console.error(e);window.__err=String(e.stack||e);});
