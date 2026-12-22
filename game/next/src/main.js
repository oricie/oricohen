import * as T from 'three';
import {EffectComposer,RenderPass,EffectPass,BloomEffect,SMAAEffect,ToneMappingEffect,ToneMappingMode,VignetteEffect,NoiseEffect,BlendFunction} from 'postprocessing';
import {N8AOPostPass} from 'n8ao';
import {buildCity,finishLight,U,buildings,SX,SZ,loadImage} from './world.js';
import {buildGround,Mirror} from './ground.js';
import {buildHeli} from './heli.js';
import {buildTraffic,glowPoints} from './traffic.js';
import {buildCrowd} from './crowd.js';
import {createGame} from './game.js';
const $=i=>document.getElementById(i);const bar=(t,k)=>{$('load').textContent=t;$('lb').style.width=k+'%';return new Promise(r=>setTimeout(r,16));};
(async()=>{
  const ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',stencil:false,depth:false});ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.shadowMap.autoUpdate=false;ren.info.autoReset=false;$('c').appendChild(ren.domElement);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.4,2600);
  await bar('SKY',8);
  const st=new T.Texture(await loadImage('assets/sky.webp'));st.colorSpace=T.SRGBColorSpace;st.needsUpdate=true;
  const sky=new T.Mesh(new T.SphereGeometry(2300,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{t:{value:st}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader:`uniform sampler2D t;varying vec3 d;void main(){vec3 n=normalize(d);vec2 q=vec2(fract(atan(n.z,n.x)/6.28318+.06),1.-(acos(clamp(n.y,-1.,1.))/3.14159)/.56);q.y=clamp(q.y,.06,.995);vec3 c=textureGrad(t,q,vec2(.0006),vec2(.0006)).rgb;c=pow(c,vec3(1.55))*vec3(.62,.6,.82);
      float h=clamp(n.y,0.,1.);c=mix(c,c*vec3(.32,.36,.6),smoothstep(.05,.7,h));c+=vec3(.30,.13,.075)*exp(-h*7.)*.55;gl_FragColor=vec4(c,1.);}`}));sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
  {const pm=new T.PMREMGenerator(ren),s2=new T.Scene();s2.add(sky.clone());const f=new T.Mesh(new T.CircleGeometry(900,32).rotateX(-Math.PI/2).translate(0,-60,0),new T.MeshBasicMaterial({color:0x2a1a12}));s2.add(f);scene.environment=pm.fromScene(s2,0,.1,3000).texture;scene.environmentIntensity=1.05;}
  scene.fog=new T.FogExp2(0x2c2638,.0017);
  const moon=new T.DirectionalLight(0xffa277,1.15);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:10,far:900});moon.shadow.bias=-.0006;moon.shadow.normalBias=.6;scene.add(moon,moon.target,new T.HemisphereLight(0x7f8cc4,0x5a3a26,1.15));
  await bar('BUILDINGS',25);const C=await buildCity(scene,ren);await bar('STREETS',55);const G=await buildGround(scene,ren,C.slab,C.box);finishLight();
  await bar('AIRCRAFT',75);const H=await buildHeli(scene);const TR=buildTraffic(scene);const GP=glowPoints(scene,C.glow,TR.cars);
  await bar('PEOPLE',88);const PP=await buildCrowd(scene);const mir=new Mirror(ren,scene,[...G.ground,GP.pts]);
  // ---------- post ----------
  const comp=new EffectComposer(ren,{frameBufferType:T.HalfFloatType});comp.addPass(new RenderPass(scene,cam));
  const ao=new N8AOPostPass(scene,cam,4,4);Object.assign(ao.configuration,{aoRadius:3.2,distanceFalloff:1,intensity:2.6,halfRes:true,gammaCorrection:false});ao.setQualityMode('Performance');comp.addPass(ao);
  const noise=new NoiseEffect({blendFunction:BlendFunction.OVERLAY,premultiply:false});noise.blendMode.opacity.value=.10;
  comp.addPass(new EffectPass(cam,new BloomEffect({mipmapBlur:true,intensity:.85,luminanceThreshold:1.0,luminanceSmoothing:.25,radius:.72}),new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC}),new VignetteEffect({offset:.28,darkness:.55}),noise));comp.addPass(new EffectPass(cam,new SMAAEffect()));
  // ---------- adaptive resolution: a pixel budget first, then steps by measured frame time ----------
  const Q={s:1,acc:0,n:0,cool:2};const resize=()=>{const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,Math.sqrt(2.6e6/(w*h)))*Q.s;ren.setPixelRatio(d);comp.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();mir.size(w*d*.5,h*d*.5);GP.m.uniforms.h.value=h*d*.5;};addEventListener('resize',resize);resize();ren.toneMappingExposure=1;
  const K={};addEventListener('keydown',e=>{K[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault();});addEventListener('keyup',e=>{K[e.code]=0;});addEventListener('blur',()=>{for(const k in K)K[k]=0;});
  const S={p:new T.Vector3(0,17,190),yaw:0,v:0,vy:0,vx:0,pitch:0,roll:0,cam:new T.Vector3(0,22,212),look:new T.Vector3(),free:null,in:{thr:0,turn:0,lift:0,boost:1},off:true,hold:false,bump:0,camUp:0,camBack:0,camLook:0,shake:0,cockpit:false};window.S=S;window.G3={T,ren,scene,cam,U,buildings,comp,ao,moon,H,Q,SX,SZ,C};
  const fwd=new T.Vector3(),rt=new T.Vector3(),tmp=new T.Vector3();
  const hit=(p,r)=>buildings.find(b=>p.y<b.h+1.6&&p.x>b.x0-r&&p.x<b.x1+r&&p.z>b.z0-r&&p.z<b.z1+r);
  function step(dt){if(S.off)return;const {thr,turn,lift,boost}=S.in;   // game.js fills S.in from keys, touch or the test bot
    const e=k=>1-Math.exp(-k*dt);S.v+=((thr>0?46*boost*thr:14*thr)-S.v)*e(thr?1.1:.7);S.vy+=(lift*17-S.vy)*e(2.6);S.yaw+=turn*(1.35-.5*Math.min(1,Math.abs(S.v)/50))*dt;
    S.pitch+=((-thr*.24-S.v*.002)-S.pitch)*e(2.6);S.roll+=(turn*(.16+Math.abs(S.v)*.0085)-S.roll)*e(3);
    fwd.set(-Math.sin(S.yaw),0,-Math.cos(S.yaw));const o=S.p.clone();S.p.addScaledVector(fwd,S.v*dt);S.p.y=Math.max(3.2,Math.min(230,S.p.y+S.vy*dt));S.p.x=Math.max(-430,Math.min(430,S.p.x));S.p.z=Math.max(-440,Math.min(440,S.p.z));
    const b=hit(S.p,3.4);if(b){S.bump=Math.max(S.bump,Math.abs(S.v));tmp.set(S.p.x,S.p.y,o.z);if(!hit(tmp,3.4))S.p.z=o.z;else{tmp.set(o.x,S.p.y,S.p.z);if(!hit(tmp,3.4))S.p.x=o.x;else if(o.y>=b.h+1.5)S.p.y=Math.max(S.p.y,b.h+1.7);else S.p.copy(o);}S.v*=Math.exp(-3*dt);}
    H.g.position.copy(S.p);H.g.position.y+=Math.sin(U.time.value*1.3)*.07;H.g.rotation.set(S.pitch,S.yaw,S.roll,'YXZ');H.rot.rotation.y+=31*dt;H.tr.rotation.x+=60*dt;H.st.visible=U.time.value%1.2<.09;
    const sp=Math.min(1,Math.abs(S.v)/60),back=15.5+sp*3.5;tmp.copy(S.p).addScaledVector(fwd,-back-S.camBack);tmp.y+=5.1-sp*.9+S.camUp;for(let i=0;i<8&&hit(tmp,1);i++)tmp.lerp(S.p,.14);S.cam.lerp(tmp,e(5.5));tmp.copy(S.p).addScaledVector(fwd,9);tmp.y+=1.1+S.camLook;S.look.lerp(tmp,e(8));cam.position.copy(S.cam);cam.up.set(Math.sin(S.roll*.18)*Math.cos(S.yaw),1,-Math.sin(S.roll*.18)*Math.sin(S.yaw)).normalize();cam.lookAt(S.look);const f=57+sp*13;if(Math.abs(cam.fov-f)>.05){cam.fov+=(f-cam.fov)*e(3);cam.updateProjectionMatrix();}}
  S.look.copy(S.p);let last=performance.now(),fr=0;
  // one tick of the world without drawing it: the test bot runs the whole campaign on this
  function tick(dt){U.time.value+=dt;for(let k=dt;k>0;k-=.033)step(Math.min(k,.033));U.eye.value.copy(S.free?tmp.set(...S.free[0]):S.p);TR.update(Math.min(dt,.1),U.time.value);PP.update(Math.min(dt,.1));game.update(dt,U.time.value);}
  window.G3.tick=tick;
  function frame(now){requestAnimationFrame(frame);if(window.__bot){last=now;return;}const ms=now-last;last=now;let dt=Math.min(ms/1000,.25);
    Q.acc+=ms;Q.n++;if(Q.acc>1200&&Q.n>8&&!window.__shot){const a=Q.acc/Q.n;Q.acc=Q.n=0;const o=Q.s;if(a>24)Q.s=Math.max(.55,Q.s*.86);else if(a<14.5)Q.s=Math.min(1,Q.s*1.07);if(a>30&&Q.s<.7)ao.enabled=false;if(Math.abs(o-Q.s)>.01)resize();}
    if(S.hold)dt=0;tick(dt);GP.update();
    if(S.free){const f=S.free;cam.position.set(...f[0]);cam.up.set(0,1,0);cam.lookAt(...f[1]);if(cam.fov!==f[2]){cam.fov=f[2];cam.updateProjectionMatrix();}}
    if(S.view)S.view(cam,dt);cam.updateMatrixWorld();U.heli.value.copy(S.p);moon.target.position.copy(S.free?cam.position:S.p);moon.position.copy(moon.target.position).add(tmp.set(260,150,-150));if(fr++%2===0)ren.shadowMap.needsUpdate=true;
    ren.info.reset();if(cam.position.y<120)mir.render(cam);comp.render(dt);
    if(fr%10===0){$('spd').textContent=Math.round(Math.abs(S.v)*3.6);$('alt').textContent=Math.round(S.p.y);$('fps').textContent=Math.round(1000/Math.max(1,ms))+' fps · '+ren.info.render.calls+' calls';}window.__frames=fr;}
  const game=await createGame({T,ren,scene,cam,S,K,H,TR,PP,U,buildings,SX,SZ,hit,world:C});window.G3.game=game;
  await bar('READY',100);requestAnimationFrame(frame);$('ld').classList.add('off');window.__ready=true;
})().catch(e=>{document.getElementById('load').textContent='ERROR: '+e.message;console.error(e);window.__err=String(e.stack||e);});
