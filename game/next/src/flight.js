// The feel of the aircraft: momentum, bank, ground effect, dash, soft collision, and a chase camera on springs.
// S (shared state): p, yaw, v forward m/s, vx sideways m/s, vy, pitch, roll, yr yaw rate, dash 0..1, shake 0..1 (add to it), free.
// Input is S.in {thr, turn, lift -1..1, boost 1 or more}. S.bump collects the hardest knock (m/s, the game clears it); S.onHit(point, normal, speed) is called for sparks and noise.
// S.off stops the flight model (the game then places the aircraft itself).
import * as T from 'three';
const TOP=230,EX=430,EZ=440,BODY=2.4,R=4.2;
export function createFlight({S,K,H,U,cam,buildings}){
  // ---- broad phase: buildings by 40 m cell, rebuilt if the list grows ----
  const CELL=40,GN=64;let grid=null,gn=-1;
  const cell=(x,z)=>Math.max(0,Math.min(GN-1,Math.floor(x/CELL)+GN/2))*GN+Math.max(0,Math.min(GN-1,Math.floor(z/CELL)+GN/2));
  const index=()=>{gn=buildings.length;grid=Array.from({length:GN*GN},()=>[]);for(const b of buildings)for(let x=Math.floor((b.x0-8)/CELL);x<=Math.floor((b.x1+8)/CELL);x++)for(let z=Math.floor((b.z0-8)/CELL);z<=Math.floor((b.z1+8)/CELL);z++)grid[cell(x*CELL+1,z*CELL+1)].push(b);};
  const near=(x,z)=>{if(gn!==buildings.length)index();return grid[cell(x,z)];};
  const inside=(b,p,r)=>p.y<b.h+1.6&&(!b.y0||p.y>b.y0-1.8)&&p.x>b.x0-r&&p.x<b.x1+r&&p.z>b.z0-r&&p.z<b.z1+r;
  const hit=(p,r)=>{if(r>8)return buildings.find(b=>inside(b,p,r));const l=near(p.x,p.z);for(let i=0;i<l.length;i++)if(inside(l[i],p,r))return l[i];return undefined;};
  const floorAt=(x,z,y)=>{const l=near(x,z);let f=0;for(let i=0;i<l.length;i++){const b=l[i];if(b.h<y+1&&b.h>f&&x>b.x0-2&&x<b.x1+2&&z>b.z0-2&&z<b.z1+2)f=b.h+1;}return f;};
  // fraction of the segment a->b that is clear of buildings grown by r
  const clear=(a,b,r)=>{let best=1;const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;const n=near((a.x+b.x)/2,(a.z+b.z)/2),m=near(b.x,b.z);
    for(let L=0;L<2;L++){const l=L?m:n;for(let i=0;i<l.length;i++){const q=l[i];let t0=0,t1=best;
      for(let k=0;k<3;k++){const o=k===0?a.x:k===1?a.y:a.z,d=k===0?dx:k===1?dy:dz,lo=k===0?q.x0-r:k===1?-9:q.z0-r,hi=k===0?q.x1+r:k===1?q.h+1.1+r:q.z1+r;
        if(Math.abs(d)<1e-6){if(o<lo||o>hi){t0=2;break;}}else{let u=(lo-o)/d,w=(hi-o)/d;if(u>w){const s=u;u=w;w=s;}if(u>t0)t0=u;if(w<t1)t1=w;}}
      if(t0<=t1&&t0<best)best=t0;}}
    return best;};
  // ---- input ----
  const look={x:0,y:0,on:false,idle:9};const el=document.getElementById('c')||document.body;
  el.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousedown',e=>{if(e.button===2){look.on=true;el.requestPointerLock&&Promise.resolve(el.requestPointerLock()).catch(()=>{});}});
  addEventListener('mouseup',e=>{if(e.button===2&&look.on){look.on=false;document.exitPointerLock&&document.pointerLockElement&&document.exitPointerLock();}});
  addEventListener('blur',()=>{look.on=false;});
  addEventListener('mousemove',e=>{if(!look.on)return;look.x-=e.movementX*.0032;look.y=Math.max(-.55,Math.min(.9,look.y+e.movementY*.0026));look.idle=0;});
  // ---- state ----
  Object.assign(S,{vx:0,yr:0,dash:0,shake:0,bump:0,onHit:null,gnd:0});let pr=0,rr=0,time=0,wasDash=false,kick=0;
  const vel=new T.Vector3(),pt=new T.Vector3(),nn=new T.Vector3();
  function resolve(){ // push the hull out along the nearest face; keep the speed along the wall
    for(let it=0;it<3;it++){let any=false;const l=near(S.p.x,S.p.z);
      for(let i=0;i<l.length;i++){const b=l[i],top=b.h+1.1+BODY-S.p.y;if(top<=0)continue;
        const cx=Math.max(b.x0,Math.min(b.x1,S.p.x)),cz=Math.max(b.z0,Math.min(b.z1,S.p.z));let dx=S.p.x-cx,dz=S.p.z-cz,d=Math.hypot(dx,dz),pen;
        if(d>=R)continue;
        if(d>1e-4){dx/=d;dz/=d;pen=R-d;}
        else{const l0=S.p.x-b.x0,l1=b.x1-S.p.x,l2=S.p.z-b.z0,l3=b.z1-S.p.z,m=Math.min(l0,l1,l2,l3);dx=dz=0;if(m===l0)dx=-1;else if(m===l1)dx=1;else if(m===l2)dz=-1;else dz=1;pen=m+R;}
        any=true;
        if(top<Math.min(pen,1.6)+.4||(d<1e-4&&top<3)){ // roof: settle on the cushion
          S.p.y+=top;if(S.vy<0){if(S.vy<-7)knock(S.p.x,b.h+1.2,S.p.z,0,1,0,-S.vy);S.vy*=-.12;}continue;}
        S.p.x+=dx*pen;S.p.z+=dz*pen;const vn=vel.x*dx+vel.z*dz;
        if(vn<0){const sp=-vn;vel.x-=dx*vn*1.28;vel.z-=dz*vn*1.28;const f=1-Math.min(.3,sp*.012);vel.x*=f;vel.z*=f;if(sp>4)knock(cx,S.p.y,cz,dx,0,dz,sp);}
      }if(!any)break;}
  }
  let lastKnock=-9;
  function knock(x,y,z,nx,ny,nz,sp){if(time-lastKnock<.12)return;lastKnock=time;S.shake=Math.min(1,S.shake+.12+sp*.014);
    const c=Math.cos(S.yaw),s=Math.sin(S.yaw);rr+=(nx*c-nz*s)*-Math.min(1.6,sp*.05);pr+=(nx*s+nz*c)*Math.min(1,sp*.03);S.bump=Math.max(S.bump,sp);if(S.onHit)S.onHit(pt.set(x,y,z),nn.set(nx,ny,nz),sp);}
  function sub(h){
    time+=h;const{thr,turn,lift,boost}=S.in,dash=boost>1.2&&thr>.5,bk=boost/1.6;
    const e=k=>1-Math.exp(-k*h);
    S.dash+=((dash?1:0)-S.dash)*e(dash?5:2.2);if(dash&&!wasDash){kick=1;S.shake=Math.min(1,S.shake+.16);}wasDash=dash;kick*=Math.exp(-3.2*h);
    // yaw has inertia; it tightens at low speed and opens up when fast
    const as=Math.abs(S.v),yt=turn*(1.62-.72*Math.min(1,as/62));S.yr+=(yt-S.yr)*e(turn?5.2:6.5);
    let sy=Math.sin(S.yaw),cy=Math.cos(S.yaw);vel.set(-sy*S.v+cy*S.vx,0,-cy*S.v-sy*S.vx);S.yaw+=S.yr*h;sy=Math.sin(S.yaw);cy=Math.cos(S.yaw);
    let f=-vel.x*sy-vel.z*cy,q=vel.x*cy-vel.z*sy;const f0=f;
    // engine: strong first metre, long top end; the dash is a shove followed by thrust
    const push=dash?(64+kick*46)*bk:thr>0?32*thr:thr*(f>2?34:15),vmax=dash?88:50;
    f+=push*h;f-=f*(dash?64/vmax:thr>0?.64:thr<0?(f>0?.3:.68):.62)*h;if(!thr&&!dash)f-=Math.sign(f)*Math.min(Math.abs(f),1.1*h);
    q*=Math.exp(-(2.3-1.1*S.dash)*h);                                  // it skids a little, then grips
    S.v=f;S.vx=q;vel.set(-sy*f+cy*q,0,-cy*f-sy*q);const acc=(f-f0)/h;
    // climb, with a cushion of air under the disc
    const gd=Math.max(0,S.p.y-S.gnd),cush=Math.max(0,1-gd/11);S.vy+=(lift*(lift>0?18:16)-S.vy)*e(lift?3.1:2.5);
    const sink=-(gd-2.9)*1.7;if(S.vy<sink)S.vy+=(sink-S.vy)*e(16);S.vy+=cush*cush*(1-Math.max(0,-lift))*3.4*h;
    // attitude: two damped springs that follow thrust and turn, so nose and bank overshoot a touch
    const pt0=-Math.max(-.30,Math.min(.36,acc*.0085+f*.0021+S.dash*.10))+Math.max(-.12,Math.min(.12,S.vy*.004)),rt0=Math.max(-.95,Math.min(.95,S.yr*(.13+as*.0098)+q*-.012));
    pr+=((pt0-S.pitch)*30-pr*8.4)*h;rr+=((rt0-S.roll)*34-rr*8.8)*h;S.pitch+=pr*h;S.roll+=rr*h;
    // move
    S.p.x+=vel.x*h;S.p.z+=vel.z*h;S.p.y+=S.vy*h;
    if(S.p.y<2.7){S.p.y=2.7;if(S.vy<-7)knock(S.p.x,.2,S.p.z,0,1,0,-S.vy);S.vy=Math.max(0,S.vy);}if(S.p.y>TOP){S.p.y+=(TOP-S.p.y)*e(4);S.vy*=.98;}
    for(const [a,m] of LIM)if(Math.abs(S.p[a])>m){S.p[a]+=(Math.sign(S.p[a])*m-S.p[a])*e(3);vel[a]*=Math.exp(-4*h);}
    resolve();S.v=-vel.x*sy-vel.z*cy;S.vx=vel.x*cy-vel.z*sy;if(!S.view)S.shake*=Math.exp(-3.4*h);
    arm(h);
  }
  const LIM=[['x',EX],['z',EZ]];
  // ---- camera arm: every quantity is its own critically damped follower, so it swings and settles ----
  const A={yaw:0,back:15.8,up:7.2,side:0,lead:0,y:0,occ:1,rise:0,cb:0,ty:0,tp:0,lx:0,ly:0,fov:57};A.yaw=S.yaw;A.y=S.p.y;
  function arm(h){const e=k=>1-Math.exp(-k*h),sp=Math.min(1,Math.abs(S.v)/60);let d=S.yaw-A.yaw;d-=Math.round(d/6.28318531)*6.28318531;if(Math.abs(d)>2.5)A.yaw=S.yaw;else A.yaw+=d*e(4.6);
    // with something in the sights (S.tg, set by the game) the lens moves out to the right and up, so our own tail never covers what we are shooting at
    {const g=S.tg;let on=0,ty=0,tp=0;if(g){const x=g.x-S.p.x,z=g.z-S.p.z,D=Math.max(12,Math.hypot(x,z)),a=Math.atan2(-x,-z)-S.yaw,w=a-Math.round(a/6.28318531)*6.28318531;if(Math.abs(w)<1.1){on=1;ty=w*.3;tp=Math.max(-.12,Math.min(.62,(S.p.y-g.y)/D));}}A.cb+=(on-A.cb)*e(2.2);A.ty+=(ty-A.ty)*e(2.4);A.tp+=(tp-A.tp)*e(2);}
    A.back+=(15.8+sp*2.6+S.dash*1.4-A.back)*e(2.6);A.up+=(7.2-sp*.6+Math.max(0,-S.pitch)*7-A.up)*e(2);A.lead+=(S.yr-A.lead)*e(3.2);A.side+=(S.vx*.05+A.cb*4.6-A.side)*e(3);
    if(Math.abs(S.p.y-A.y)>30)A.y=S.p.y;A.y+=(S.p.y-A.y)*e(7);
    look.idle+=h;if(!look.on&&look.idle>.35){look.x-=Math.round(look.x/6.28318531)*6.28318531;look.x*=Math.exp(-3.2*h);look.y*=Math.exp(-3.2*h);}A.lx+=(look.x-A.lx)*e(18);A.ly+=(look.y-A.ly)*e(18);
    A.fov+=(57+sp*10+S.dash*8-A.fov)*e(3.4);}
  const org=new T.Vector3(),want=new T.Vector3(),tgt=new T.Vector3();
  const nz=(t,s)=>Math.sin(t*23.1+s)*.5+Math.sin(t*37.7+s*2.3)*.32+Math.sin(t*61.3+s*4.1)*.18;
  function camera(dt){
    const yw=A.yaw+A.lx,s=Math.sin(yw),c=Math.cos(yw),lift=A.up+A.ly*12+A.rise+Math.max(0,A.tp)*11,b=A.back*Math.cos(A.ly*.75);
    org.set(S.p.x,S.p.y+.8,S.p.z);want.set(S.p.x+s*b+c*A.side,Math.max(1.4,A.y+lift),S.p.z+c*b-s*A.side);
    // a wide feeler starts the pull-in early and softly; the narrow one is the hard limit that keeps the lens out of walls
    const t=Math.max(.12,clear(org,want,1.5)-.02),soft=Math.min(t,Math.max(.3,clear(org,want,3.9)));A.occ+=(soft-A.occ)*(1-Math.exp(-(soft<A.occ?9:2.4)*dt));if(A.occ>t)A.occ=t;
    A.rise+=((A.occ<.62?(.62-A.occ)*9:0)-A.rise)*(1-Math.exp(-3*dt));
    want.lerp(org,1-A.occ);S.cam.copy(want);
    // look ahead of the nose and into the turn
    const lead=11+Math.min(1,Math.abs(S.v)/60)*9,ls=Math.sin(S.yaw+A.lx+A.lead*.34+A.ty),lc=Math.cos(S.yaw+A.lx+A.lead*.34+A.ty);
    tgt.set(S.p.x-ls*lead+c*A.cb*4.2,S.p.y+4.1+S.vy*.10-A.ly*4-A.tp*4,S.p.z-lc*lead-s*A.cb*4.2);S.look.copy(tgt);
    const k=S.shake*S.shake,hum=.0016+.0022*Math.min(1,Math.abs(S.v)/80)+S.dash*.0028,am=hum+k*(S.view?.018:.05);
    cam.position.copy(want);cam.up.set(Math.sin(S.roll*.2)*-Math.cos(yw),1,Math.sin(S.roll*.2)*Math.sin(yw)).normalize();cam.lookAt(tgt);
    cam.rotateX(nz(time,1)*am);cam.rotateY(nz(time,7)*am);cam.rotateZ(nz(time,13)*am*.8);
    if(Math.abs(cam.fov-A.fov)>.02){cam.fov=A.fov;cam.updateProjectionMatrix();}
  }
  function pose(dt){const t=U.time.value,hv=Math.max(0,1-Math.abs(S.v)/14);
    H.g.position.set(S.p.x+Math.sin(t*.71)*.10*hv,S.p.y+(Math.sin(t*1.13)*.09+Math.sin(t*2.3)*.025)*(.35+hv),S.p.z+Math.cos(t*.57)*.10*hv);
    H.g.rotation.set(S.pitch+Math.sin(t*.93)*.012*hv,S.yaw+Math.sin(t*.41)*.012*hv,S.roll+Math.sin(t*.79+1)*.016*hv,'YXZ');}
  let gt=0;
  return{hit,clear,look,arm:A,step(dt){if(S.off)return;if(!(dt>0)){pose(0);camera(0);return;}if((gt-=dt)<=0){gt=.08;S.gnd=floorAt(S.p.x,S.p.z,S.p.y);}const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let i=0;i<n;i++)sub(h);pose(dt);camera(dt);},
    snap(){A.yaw=S.yaw;A.y=S.p.y;A.occ=1;camera(0);}};
}
