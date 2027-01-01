// The city on foot: eye height, slow, hands free. Used by the street page (window.__walk). Walls hold you, cars stop for you, people go on with their evening.
//   keys: arrows or WASD, Shift runs; drag to look; on a phone the left half walks, the right half looks. The buttons are places.
import * as T from 'three';import {U} from './world.js';
export const WALKS=[['Ginza, Chūō-dōri',[955,-830],[930,-800]],['Shimbashi, back lane',[167,-205],[146,-152]],['Behind Ginza',[934,-1001],[900,-962]],['Under the tracks',[318,-580],[352,-606]],['Yūrakuchō',[330,-590],[400,-620]],['Zōjō-ji gate',[-528,762],[-560,752]]];
export function createWalk({S,K,H,TR,town,touch}){
  const p=new T.Vector3(),E=1.62;let yaw=0,pit=0,vy=0,vp=0,sp=0,sx=0,step=0,auto=true,was=0,foot=null;const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),free=[[0,0,0],[0,0,0],64];
  const box=document.createElement('div');box.id='wk';box.innerHTML='<div class="pl">'+WALKS.map((w,i)=>`<button data-i="${i}">${w[0]}</button>`).join('')+'</div><p>'+(touch?'Left thumb walks, right thumb looks':'W A S D or arrows to walk, Shift to run, drag to look')+'</p>';
  const go=i=>{const w=WALKS[i];p.set(w[1][0],0,w[1][1]);yaw=Math.atan2(w[2][0]-w[1][0],w[2][1]-w[1][1]);pit=0;vy=vp=sp=sx=0;auto=true;was=i;for(const b of box.querySelectorAll('button'))b.classList.toggle('on',+b.dataset.i===i);};
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(b){go(+b.dataset.i);b.blur();}});document.body.append(box);
  const st={x:0,y:0},P=new Map(),el=document.getElementById('c');
  el.addEventListener('pointerdown',e=>{P.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,mv:e.pointerType!=='mouse'&&e.clientX<innerWidth*.45});try{el.setPointerCapture(e.pointerId);}catch(_){}});
  el.addEventListener('pointermove',e=>{const q=P.get(e.pointerId);if(!q)return;if(q.mv){auto=false;st.x=Math.max(-1,Math.min(1,(e.clientX-q.x0)/55));st.y=Math.max(-1,Math.min(1,(q.y0-e.clientY)/55));}else{const k=.0042;yaw+=(e.clientX-q.x)*k;pit=Math.max(-1.1,Math.min(1.25,pit+(e.clientY-q.y)*k));}q.x=e.clientX;q.y=e.clientY;});
  const up=e=>{const q=P.get(e.pointerId);if(q&&q.mv)st.x=st.y=0;P.delete(e.pointerId);};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);go(0);
  const ax=(a,b,c,d)=>((K[a]||K[b])?1:0)-((K[c]||K[d])?1:0);
  const hold=()=>{for(const y of [.6,1.7]){const w=town.wall(p.x,y,p.z,1.2);if(w&&w.a){const dx=p.x-w.x,dz=p.z-w.z,o=dx*w.nx+dz*w.nz;if(o<.5){p.x+=w.nx*(.5-o);p.z+=w.nz*(.5-o);}}}};
  return{go,p,get yaw(){return yaw;},set yaw(v){yaw=v;},stop(){auto=false;},update(dt,au){
    const f=Math.max(-1,Math.min(1,ax('KeyW','ArrowUp','KeyS','ArrowDown')+st.y)),s=Math.max(-1,Math.min(1,ax('KeyD','KeyE','KeyA','KeyQ')+st.x)),t=ax('ArrowLeft','KeyZ','ArrowRight','KeyX');if(f||s)auto=false;
    vy+=(t*1.5-vy)*Math.min(1,dt*7);yaw+=vy*dt;const run=K.ShiftLeft||K.ShiftRight?4.4:1.75,a=Math.min(1,dt*6);sp+=((auto?1.05:f*run)-sp)*a;sx+=(s*run*.8-sx)*a;
    const n=Math.sin(yaw),c=Math.cos(yaw),x0=p.x,z0=p.z;p.x+=(n*sp-c*sx)*dt;p.z+=(c*sp+n*sx)*dt;hold();
    for(const o of TR.list){const dx=p.x-o.X,dz=p.z-o.Z;if(dx*dx+dz*dz>140)continue;const u=Math.sin(o.yaw),v=Math.cos(o.yaw),l=o.len/2;for(const g of [1]){const al=(dx*u+dz*v)*g,la=dx*v-dz*u;if(Math.abs(la)<1.7&&al>l*.4&&al<l+7)o.v=Math.min(o.v,Math.max(0,(al-l-1.2)*1.1));if(Math.abs(la)<1.25&&Math.abs(al)<l+.35){const px=1.25-Math.abs(la),pl=l+.35-Math.abs(al);if(px<pl){p.x+=v*Math.sign(la||1)*px;p.z-=u*Math.sign(la||1)*px;}else{p.x+=u*Math.sign(al)*pl*g;p.z+=v*Math.sign(al)*pl*g;}}}}
    const m=Math.hypot(p.x-x0,p.z-z0);if(m<4){step+=m;if(step>(run>2&&!auto?1.15:.74)){step=0;au&&au.foot&&au.foot(run>2&&!auto);}}
    const b=Math.sin(step/.74*Math.PI)*.018,y=E+b,cp=Math.cos(pit);free[0][0]=p.x;free[0][1]=y;free[0][2]=p.z;free[1][0]=p.x+n*cp;free[1][1]=y+Math.sin(pit);free[1][2]=p.z+c*cp;free[2]=innerWidth<innerHeight?74:62;S.free=free;
    U.view.set(p.x,y,p.z);S.p.set(p.x,300,p.z);S.v=S.vx=S.vy=0;S.off=true;H.g.visible=false;}};}
