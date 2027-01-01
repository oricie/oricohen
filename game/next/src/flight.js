// The feel of the aircraft: momentum, bank, ground effect, dash, soft collision, and a chase camera on springs.
// S (shared state): p, yaw, v forward m/s, vx sideways m/s, vy, pitch, roll, yr yaw rate, dash 0..1, shake 0..1 (add to it), free.
// Input is S.in {thr, turn, lift -1..1, boost 1 or more}. S.bump collects the hardest knock (m/s, the game clears it); S.onHit(point, normal, speed) is called for sparks and noise.
// S.off stops the flight model (the game then places the aircraft itself).
import * as T from 'three';
import {EDGE} from './town.js';
const TOP=430,wrap=a=>a-Math.round(a/6.28318531)*6.28318531;
export function createFlight({S,K,H,U,cam,town}){
  const hit=town.hit,clear=town.clear;
  // ---- input ----
  const look={x:0,y:0,on:false,idle:9};const el=document.getElementById('c')||document.body;
  el.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousedown',e=>{if(e.button===2){look.on=true;el.requestPointerLock&&Promise.resolve(el.requestPointerLock()).catch(()=>{});}});
  addEventListener('mouseup',e=>{if(e.button===2&&look.on){look.on=false;document.exitPointerLock&&document.pointerLockElement&&document.exitPointerLock();}});
  addEventListener('blur',()=>{look.on=false;});
  addEventListener('mousemove',e=>{if(!look.on)return;look.x-=e.movementX*.0032;look.y=Math.max(-.55,Math.min(.9,look.y+e.movementY*.0026));look.idle=0;});
  // ---- state ----
  Object.assign(S,{vx:0,yr:0,dash:0,shake:0,bump:0,onHit:null,gnd:0});let pr=0,rr=0,time=0,wasDash=false,kick=0,off=9,rest=9;
  const vel=new T.Vector3(),pt=new T.Vector3(),nn=new T.Vector3();
  let lastKnock=-9;
  function knock(x,y,z,nx,ny,nz,sp){if(time-lastKnock<.12)return;lastKnock=time;S.shake=Math.min(1,S.shake+.12+sp*.014);
    const c=Math.cos(S.yaw),s=Math.sin(S.yaw);rr+=(nx*c-nz*s)*-Math.min(1.6,sp*.05);pr+=(nx*s+nz*c)*Math.min(1,sp*.03);S.bump=Math.max(S.bump,sp);if(S.onHit)S.onHit(pt.set(x,y,z),nn.set(nx,ny,nz),sp);}
  function sub(h){
    time+=h;const{thr,turn,lift,boost}=S.in,dash=boost>1.2&&thr>.5,bk=boost/1.6;
    const e=k=>1-Math.exp(-k*h);
    S.dash+=((dash?1:0)-S.dash)*e(dash?5:2.2);off=dash?0:off+h;if(dash&&!wasDash&&rest>1.2){kick=1;}rest=dash?0:off;wasDash=dash;kick*=Math.exp(-3.2*h);
    // yaw has inertia; it tightens at low speed and opens up when fast
    const as=Math.abs(S.v);let yt=turn*(1.38-.58*Math.min(1,as/62));
    // the edge of the map: the nose comes round towards the city by itself, softly at first, and the pilot has it back as soon as it points home
    {const o=Math.max(Math.abs(S.p.x)-EDGE.x,Math.abs(S.p.z)-EDGE.z);S.edge=o>0?Math.min(1,o/70):0;if(o>0){const w=wrap(Math.atan2(S.p.x,S.p.z)-S.yaw);if(Math.abs(w)>.5)yt+=(Math.max(-1.25,Math.min(1.25,w*1.4))-yt)*S.edge;}}S.yr+=(yt-S.yr)*e(turn?4.3:4.8);
    let sy=Math.sin(S.yaw),cy=Math.cos(S.yaw);vel.set(-sy*S.v+cy*S.vx,0,-cy*S.v-sy*S.vx);S.yaw+=S.yr*h;sy=Math.sin(S.yaw);cy=Math.cos(S.yaw);
    let f=-vel.x*sy-vel.z*cy,q=vel.x*cy-vel.z*sy;const f0=f;
    // engine: strong first metre, long top end; the dash is a shove followed by thrust
    const push=dash?(37+kick*16)*bk:thr>0?24.5*thr:thr*(f>2?30:12),vmax=50;
    f+=push*h;f-=f*(dash?46/50:thr>0?.64:thr<0?(f>0?.3:.68):.62)*h;if(!thr&&!dash)f-=Math.sign(f)*Math.min(Math.abs(f),1.1*h);
    q*=Math.exp(-(2.3-1.1*S.dash)*h);                                  // it skids a little, then grips
    S.v=f;S.vx=q;vel.set(-sy*f+cy*q,0,-cy*f-sy*q);const acc=(f-f0)/h;
    // climb, with a cushion of air under the disc
    const gd=Math.max(0,S.p.y-S.gnd),cush=Math.max(0,1-gd/11);li+=(lift-li)*e(8);up=Math.abs(lift)>.9&&lift*up>=0?Math.max(-1,Math.min(1,up+lift*h/1.3)):up*Math.exp(-6*h);{const u=Math.max(0,Math.abs(up)*1.35-.35);S.vy+=(li*(11.5+25*u)-S.vy)*e(4.6-1.2*u);}   // a tap is as fine as before; held, the climb grows after .35 s from 11.5 to 36 m/s: over all the roofs in about ten seconds (owner, 1 Jan 2027: up should be easy). The lever moves softly, so she starts and stops without a jerk (owner, 29 Dec: smoother and a little faster; it was 8.5 m/s)
    
    const sink=-(gd-2.9)*1.7;if(S.vy<sink)S.vy+=(sink-S.vy)*e(16);S.vy+=cush*cush*(1-Math.max(0,-lift))*3.4*h;
    // attitude: two damped springs that follow thrust and turn, so nose and bank overshoot a touch
    const pt0=-Math.max(-.30,Math.min(.36,acc*.0085+f*.0021+S.dash*.10))+Math.max(-.12,Math.min(.12,S.vy*.004)),rt0=Math.max(-.95,Math.min(.95,S.yr*(.13+as*.0098)+q*-.012));
    pr+=((pt0-S.pitch)*24-pr*8.4)*h;rr+=((rt0-S.roll)*26-rr*8.6)*h;S.pitch+=pr*h;S.roll+=rr*h;
    // move
    S.p.x+=vel.x*h;S.p.z+=vel.z*h;S.p.y+=S.vy*h;
    if(S.p.y<2.7){S.p.y=2.7;if(S.vy<-7)knock(S.p.x,.2,S.p.z,0,1,0,-S.vy);S.vy=Math.max(0,S.vy);}if(S.p.y>TOP){S.p.y+=(TOP-S.p.y)*e(4);S.vy*=.98;}
    if(S.edge>=1){const k=e(1.6);S.p.x-=Math.max(0,Math.abs(S.p.x)-EDGE.x-150)*Math.sign(S.p.x)*k;S.p.z-=Math.max(0,Math.abs(S.p.z)-EDGE.z-150)*Math.sign(S.p.z)*k;}
    town.push(S,vel,h,knock);
    // the upper ledge of the Tower hangs over the deck one lands on: whoever stands on it is eased off, out over the deck, and not left hanging above the mark
    {const x=S.p.x+846,z=S.p.z-622;if(S.p.y>200&&S.p.y<240&&Math.abs(vel.x)+Math.abs(vel.z)<3&&x*x+z*z<360&&S.vy<=.5){S.p.x+=.74*5*h;S.p.z-=.67*5*h;}}S.v=-vel.x*sy-vel.z*cy;S.vx=vel.x*cy-vel.z*sy;if(!S.view)S.shake*=Math.exp(-3.4*h);
    arm(h);
  }
  // ---- camera arm: every quantity is its own critically damped follower, so it swings and settles ----
  let li=0,up=0;   // up: how long the lever has been held, -1 to 1
  const A={yaw:0,back:15.8,up:7.2,side:0,lead:0,y:0,occ:1,rise:0,cb:0,ty:0,tp:0,lx:0,ly:0,fov:57,hi:0};A.yaw=S.yaw;A.y=S.p.y;
  function arm(h){const e=k=>1-Math.exp(-k*h),sp=Math.min(1,Math.abs(S.v)/60);let d=S.yaw-A.yaw;d-=Math.round(d/6.28318531)*6.28318531;if(Math.abs(d)>2.5)A.yaw=S.yaw;else A.yaw+=d*e(4.6);
    // with something in the sights (S.tg, set by the game) the lens moves out to the right and up, so our own tail never covers what we are shooting at
    {const g=S.tg;let on=0,ty=0,tp=0;if(g){const x=g.x-S.p.x,z=g.z-S.p.z,D=Math.max(12,Math.hypot(x,z)),a=Math.atan2(-x,-z)-S.yaw,w=a-Math.round(a/6.28318531)*6.28318531;if(Math.abs(w)<1.1){on=1;ty=w*.3;tp=Math.max(-.12,Math.min(.62,(S.p.y-g.y)/D));}}A.cb+=(on-A.cb)*e(2.2);A.ty+=(ty-A.ty)*e(2.4);A.tp+=(tp-A.tp)*e(2);}
    A.back+=(15.8+sp*2.6+S.dash*2.6-A.back)*e(2.6);A.up+=(7.2-sp*.6+Math.max(0,-S.pitch)*7-A.up)*e(2);A.lead+=(S.yr-A.lead)*e(3.2);A.side+=(S.vx*.05+A.cb*4.6-A.side)*e(3);
    if(Math.abs(S.p.y-A.y)>30)A.y=S.p.y;A.y+=(S.p.y-A.y)*e(7);
    // high up the lens goes up and back and looks down, so the whole city lies under her (owner, 1 Jan 2027); with something in the sights it stays behind her
    {const a=Math.max(0,Math.min(1,(S.p.y-70)/190));A.hi+=(a*a*(3-2*a)*(1-A.cb*.75)-A.hi)*e(1.5);}
    look.idle+=h;if(!look.on&&look.idle>.35){look.x-=Math.round(look.x/6.28318531)*6.28318531;look.x*=Math.exp(-3.2*h);look.y*=Math.exp(-3.2*h);}A.lx+=(look.x-A.lx)*e(18);A.ly+=(look.y-A.ly)*e(18);
    A.fov+=(57+sp*10+S.dash*13-A.fov)*e(3.4);}
  const org=new T.Vector3(),want=new T.Vector3(),tgt=new T.Vector3();
  const nz=(t,s)=>Math.sin(t*23.1+s)*.5+Math.sin(t*37.7+s*2.3)*.32+Math.sin(t*61.3+s*4.1)*.18;
  function camera(dt){
    const yw=A.yaw+A.lx,s=Math.sin(yw),c=Math.cos(yw),lift=A.up+A.ly*12+A.rise+Math.max(0,A.tp)*11+A.hi*12,b=(A.back+A.hi*7)*Math.cos(A.ly*.75);
    org.set(S.p.x,S.p.y+.8,S.p.z);want.set(S.p.x+s*b+c*A.side,Math.max(1.4,A.y+lift),S.p.z+c*b-s*A.side);
    // a wide feeler starts the pull-in early and softly; the narrow one is the hard limit that keeps the lens out of walls
    const t=Math.max(.12,clear(org,want,1.5)-.02),soft=Math.min(t,Math.max(.3,clear(org,want,3.9)));A.occ+=(soft-A.occ)*(1-Math.exp(-(soft<A.occ?9:2.4)*dt));if(A.occ>t)A.occ=t;
    A.rise+=((A.occ<.62?(.62-A.occ)*9:0)-A.rise)*(1-Math.exp(-3*dt));
    want.lerp(org,1-A.occ);S.cam.copy(want);
    // look ahead of the nose and into the turn
    const lead=11+Math.min(1,Math.abs(S.v)/60)*9,ls=Math.sin(S.yaw+A.lx+A.lead*.34+A.ty),lc=Math.cos(S.yaw+A.lx+A.lead*.34+A.ty);
    tgt.set(S.p.x-ls*lead+c*A.cb*4.2,S.p.y+4.1+Math.max(-1.2,Math.min(1.2,S.vy*.10))-A.hi*5.5-A.ly*4-A.tp*4,S.p.z-lc*lead-s*A.cb*4.2);S.look.copy(tgt);
    const k=S.shake*S.shake,am=k*(S.view?.018:.05);
    cam.position.copy(want);cam.up.set(Math.sin(S.roll*.2)*-Math.cos(yw),1,Math.sin(S.roll*.2)*Math.sin(yw)).normalize();cam.lookAt(tgt);
    cam.rotateX(nz(time,1)*am);cam.rotateY(nz(time,7)*am);cam.rotateZ(nz(time,13)*am*.8);
    if(Math.abs(cam.fov-A.fov)>.02){cam.fov=A.fov;cam.updateProjectionMatrix();}
  }
  function pose(dt){const t=U.time.value,hv=Math.max(0,1-Math.abs(S.v)/14);
    H.g.position.set(S.p.x+Math.sin(t*.71)*.10*hv,S.p.y+(Math.sin(t*1.13)*.09+Math.sin(t*2.3)*.025)*(.35+hv),S.p.z+Math.cos(t*.57)*.10*hv);
    H.g.rotation.set(S.pitch+Math.sin(t*.93)*.012*hv,S.yaw+Math.sin(t*.41)*.012*hv,S.roll+Math.sin(t*.79+1)*.016*hv,'YXZ');}
  let gt=0;
  return{hit,clear,look,arm:A,step(dt){if(S.off)return;if(!(dt>0)){pose(0);camera(0);return;}if((gt-=dt)<=0){gt=.08;S.gnd=town.floor(S.p.x,S.p.z,S.p.y);}const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let i=0;i<n;i++)sub(h);pose(dt);camera(dt);},
    snap(){const sp=Math.min(1,Math.abs(S.v)/60);A.yaw=S.yaw;A.y=S.p.y;A.back=15.8+sp*2.6;A.up=7.2-sp*.6;A.fov=57+sp*10;A.side=A.lead=A.cb=A.ty=A.tp=0;A.occ=1;camera(0);}};
}
