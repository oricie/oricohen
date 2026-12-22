// One night, five friends. Missions, combat, story. main.js calls update(dt,t) after the aircraft has moved and S.view(cam,dt) after the camera has.
// ctx: S = aircraft state, K = held keys by code, H.g = Apache group, TR.cars, buildings = [{x0,x1,z0,z1,h}], SX/SZ = streets {p,w,s}.
import * as T from 'three';
import {createHUD,createTouch} from './hud.js';import {createAudio} from './audio.js';
import {createFX,createGunship} from './link.js';
import {assist,NORMAL} from './pilot.js';
import {createFigures,createVans,createBeams,createBolts,createRig,clearRoof,addDeck,addProps} from './actors.js';
import {createCockpit} from './cockpit.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rnd=(a,b)=>a+Math.random()*(b-a);
export async function createGame({ren,scene,cam,S,K,H,TR,PP,buildings,SX,SZ}){
  const SHOT=window.__shot,hud=createHUD(),au=createAudio(),I={tx:0,ty:0},fx=createFX(scene,cam);const boom=fx.explode;fx.explode=(p,z=6)=>{boom(p,z);if(PP&&p.y<30)PP.panic(p.x,p.z,12+z*4);};createTouch(I);
  // ---------- the city as the game sees it: how high is the roof here, and can A see B ----------
  const CS=20,GN=48,cells=Array.from({length:GN*GN},()=>[]),ci=x=>clamp(Math.floor(x/CS)+GN/2,0,GN-1);
  const reg=b=>{for(let i=ci(b.x0);i<=ci(b.x1);i++)for(let j=ci(b.z0);j<=ci(b.z1);j++)cells[j*GN+i].push(b);};buildings.forEach(b=>{if(b.x1>-460&&b.x0<460&&b.z1>-460&&b.z0<460)reg(b);});
  const top=(x,z,r)=>{let h=0;const i0=ci(x-r),i1=ci(x+r),j0=ci(z-r),j1=ci(z+r);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=cells[j*GN+i];for(let k=0;k<l.length;k++){const b=l[k];if(b.h>h&&x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r)h=b.h;}}return h;};
  const los=(a,b,m=0)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dy,dz)/4);for(let i=1;i<n;i++){const k=i/n;if(top(a.x+dx*k,a.z+dz*k,m*.4)>a.y+dy*k-m)return false;}return true;};
  // ---------- where the night happens: found in whatever district was built ----------
  const over=(b,x,z,r)=>b.x1>x-r&&b.x0<x+r&&b.z1>z-r&&b.z0<z+r;
  const roof=(ok,cost)=>{let best=null,bc=1e9;for(const b of buildings){const w=b.x1-b.x0,d=b.z1-b.z0,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;if(Math.min(w,d)<9||Math.abs(cx)>400||Math.abs(cz)>400||!ok(b,cx,cz,w,d))continue;let c=cost(b,cx,cz,w,d);for(const o of buildings)if(o!==b&&over(o,cx,cz,12)&&o.h>b.h-2)c+=20+(o.h-b.h)*3;if(c<bc){bc=c;best=b;}}return best;};
  const ave=SX.reduce((a,s)=>s.w>a.w?s:a),flat=(b,s)=>{const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;for(const o of buildings)if(over(o,x,z,s/2+1))clearRoof(scene,x-s/2-1.5,x+s/2+1.5,z-s/2-1.5,z+s/2+1.5,o.h);return{x,z};};
  const decks=[];const deck=(b,s,kind)=>{const {x,z}=flat(b,s),y=b.h+1.6,d=addDeck(scene,x,y,z,s,kind);const box={x0:x-s/2,x1:x+s/2,z0:z-s/2,z1:z+s/2,h:y};buildings.push(box);reg(box);decks.push(d);return d;};
  const used=[],take=b=>(used.push(b),b);
  const homeB=take(roof((b,x,z)=>Math.min(Math.abs(b.x0-ave.p),Math.abs(b.x1-ave.p))<ave.w+ave.s+2&&b.h>24&&b.h<48&&Math.abs(z-10)<110,(b,x,z,w,d)=>Math.abs(z-20)*.12+Math.max(0,15-Math.min(w,d))*4));
  const towerB=take(roof((b,x,z,w,d)=>b.h>100&&Math.min(w,d)>18,(b,x,z)=>-b.h*.4+Math.hypot(x-ave.p,z)*.05));
  const roofB=take(roof((b,x,z,w,d)=>b.h>20&&b.h<46&&x>ave.p+110&&x<ave.p+330&&Math.min(w,d)>11,(b,x,z)=>Math.abs(Math.hypot(x-ave.p,z)-210)*.2));
  const shopB=take(roof((b,x,z,w,d)=>b.h>10&&b.h<30&&x<ave.p-70&&x>ave.p-200&&z<-40&&z>-230,(b,x,z,w,d)=>b.h*.5+Math.max(0,13-Math.min(w,d))*4));
  const HOME=deck(homeB,17,'home'),SHOP=deck(shopB,13,'shop'),TOWER=deck(towerB,20,'home');flat(roofB,Math.max(roofB.x1-roofB.x0,roofB.z1-roofB.z0));
  const lane=(cost)=>{let best=null,bc=1e9;for(const s of SX){if(s.w>5)continue;for(let z=-380;z<380;z+=5){if(SZ.some(q=>Math.abs(z-q.p)<q.w+q.s+16))continue;const c=cost(s.p,z);if(c<bc){bc=c;best={s,z};}}}const x=best.s.p-1.4,z=best.z;let hi=0;for(let k=-12;k<=12;k+=6)hi=Math.max(hi,top(x,z+k,8));return{x,y:.16,z,hi:Math.max(24,hi+13),s:best.s};};
  const ALLEY=lane((x,z)=>top(x,z,14)*1.2+Math.abs(Math.hypot(x-ave.p,z-170)-165)*.5+(Math.abs(x-ave.p)>170?200:0)),FOOT=lane((x,z)=>Math.abs(Math.hypot(x-TOWER.x,z-TOWER.z)-95)*1+Math.max(0,top(x,z,14)-60)*.2+(x>ave.p-180?200:0));
  const START={x:ave.p,y:19,z:190,yaw:0};
  // the van's loop: down the avenue, round the block on the wide streets
  const wide=(a,at)=>a.filter(s=>s.w>5&&s!==ave).reduce((b,s)=>Math.abs(s.p-at)<Math.abs(b.p-at)?s:b).p,RX=wide(SX,ave.p+200),RN=wide(SZ,-200),RS=wide(SZ,225),RL=[[ave.p,RN],[ave.p,RS],[RX,RS],[RX,RN]],RT=2*(Math.abs(RX-ave.p)+RS-RN);
  const raw=(s,o)=>{s=((s%RT)+RT)%RT;for(let i=0;i<4;i++){const a=RL[i],b=RL[(i+1)%4],l=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);if(s<l){o.x=a[0]+(b[0]-a[0])*s/l;o.z=a[1]+(b[1]-a[1])*s/l;return o;}s-=l;}return o;},_r1=V(),_r2=V();
  const route=(s,o)=>{raw(s-5,_r1);raw(s+5,_r2);o.x=(_r1.x+_r2.x)/2;o.z=(_r1.z+_r2.z)/2;return Math.atan2(-(_r2.x-_r1.x),-(_r2.z-_r1.z));};
  // ---------- actors ----------
  const figs=createFigures(scene),vans=createVans(scene),beams=createBeams(scene),bolts=createBolts(scene),rig=createRig(scene),props=addProps(scene),pit=createCockpit(scene);
  const ships=[0,1,2,3].map(()=>{const m=createGunship();m.g.visible=false;scene.add(m.g);return{m,busy:false};});
  props.base.position.set(HOME.x+(HOME.x>ave.p?-1:1)*(HOME.s/2-1.1),HOME.y,HOME.z+HOME.s/2-1.3);props.lamp.position.set(props.base.position.x,HOME.y+1.35,HOME.z-HOME.s/2+1.3);
  const GUN=props.base.position.clone().setY(HOME.y+1.35),LAMP=props.lamp.position;
  {const was=[];for(const o of [props.base,props.lamp,...ships.map(s=>s.m.g),pit.g]){was.push([o,o.visible]);o.visible=true;}for(const n of ['begin','end'])for(const a of [figs,vans,beams,bolts])a[n]();const rt=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType}),old=ren.getRenderTarget();ren.setRenderTarget(rt);ren.compile(scene,cam);ren.setRenderTarget(old);rt.dispose();for(const [o,v] of was)o.visible=v;}

  // ---------- state ----------
  const FULL={rk:38,hf:8};let name='PILOT',best=0;try{best=+(localStorage.getItem('onit-best')||0);name=localStorage.getItem('onit-name')||'PILOT';}catch(e){}
  const G={mode:'menu',t:0,run:0,hp:100,score:0,ph:-1,rk:FULL.rk,hf:FULL.hf,downs:0,kills:0,bumps:0,foes:[],sel:null,lock:0,aim:V(0,20,0),hitT:0,mark:null,noRet:false,rescued:new Set(),aboard:null,heat:0,seen:false,lit:0,hoist:0,hoistOn:false,flash:0,quiet:0,
    bearing(e){return wrap(S.yaw-Math.atan2(-(e.p.x-S.p.x),-(e.p.z-S.p.z)));}};
  const fwd=V(0,0,-1),pv=V(),lastP=V(),MZ=V(),a1=V(),a2=V(),a3=V(),FR=new T.Color(1,1,1),BAD=new T.Color(.16,.15,.17),CIV=new T.Color(2.4,2.3,1.9),WHT=new T.Color(1,1.05,1.15),WARM=new T.Color(1.2,.85,.5);
  const has=id=>G.rescued.has(id)||G.aboard===id;
  // timed story beats: dropped when the phase they belong to is over
  const Q=[];const later=(s,f)=>Q.push({t:G.t+s,f,ph:G.ph,d:G.downs});
  // ---------- radio ----------
  const RQ=[];let rEnd=0,rNow=0,rLast='';const heard=[];
  const say=(who,text,urgent)=>{if(urgent&&RQ.length)RQ.length=0;RQ.push([who,text.replace('$P',name)]);if(urgent)rEnd=Math.min(rEnd,G.t+.5);};
  const radioTick=()=>{if(rNow&&G.t>rEnd){rNow=0;hud.radio();rEnd=G.t+.3;}if(!rNow&&RQ.length&&G.t>=rEnd){const [w,x]=RQ.shift(),d=1.5+x.length*.052;rNow=1;rEnd=G.t+d;hud.radio(w,x);heard.push(w+': '+x);if(heard.length>200)heard.shift();au.radio(x,d*1000);}};
  const said={};const quip=(k,cd,l)=>{if(G.t-(said[k]??-1e9)<cd||RQ.length||rNow)return;const a=l.filter(s=>has(s[0]));if(!a.length)return;said[k]=G.t;const s=a[Math.random()*a.length|0];say(s[0],s[1]);};
  const Kill=[['DUSTY','Splash one! Nice shooting.'],['SPARKS','Scratch one!'],['BULL',"That one's not getting fixed."],['ROSIE','Eyes up. There may be more.']],Hurt=[['DUSTY','We are taking hits! Turn, turn!'],['SPARKS','Get a building between you and them!'],['BULL','Hey! I have to fix that!'],['ROSIE','You are leaking. Break off a second.']];
  const msg=(t,c)=>hud.msg(t,c,G.t),add=v=>{G.score=Math.max(0,G.score+Math.round(v));};
  // ---------- enemies ----------
  const foe=(k,o)=>{const e={k,p:V(),v:V(),hp:1,max:1,r:3,size:9,st:'move',stT:0,cd:rnd(1.6,2.6),vis:true,visT:rnd(0,.2),d:999,ang:0,dir:Math.random()<.5?1:-1,t:rnd(0,9),yaw:0,pitch:0,roll:0,shots:0,name:'',score:0,smk:0,over:0,ai:V(),...o};e.max=e.hp;G.foes.push(e);return e;};
  const ship=o=>{const m=ships.find(s=>!s.busy);if(!m)return null;m.busy=true;const e=foe('heli',{hp:230,size:11,r:3.4,score:600,mode:'orbit',c:null,spd:36,name:'',ship:m,...o});let x=o.x,z=o.z;if(x===undefined){const a=S.yaw+rnd(-.7,.7);x=S.p.x+Math.sin(a)*160;z=S.p.z+Math.cos(a)*160;}e.p.set(x,o.y||Math.max(top(x,z,10)+14,S.p.y+10,38),z);m.m.g.visible=true;m.m.g.scale.setScalar(o.boss?1.35:1);return e;};
  const free=e=>{if(e.ship){e.ship.busy=false;e.ship.m.g.visible=false;}e.gone=true;if(e===G.sel)G.sel=null;};
  const wipe=()=>{for(const e of G.foes)free(e);G.foes.length=0;};
  const BL=Array.from({length:90},()=>({on:false,p:V(),v:V(),t:0,dmg:0,big:false,near:false})),shoot=(from,dir,sp,dmg,big)=>{const b=BL.find(b=>!b.on);if(!b)return;b.on=true;b.p.copy(from);b.v.copy(dir).multiplyScalar(sp);b.t=big?6:2.8;b.dmg=dmg;b.big=big;b.near=false;};
  const live=k=>G.foes.filter(e=>e.hp>0&&!e.gone&&!e.leave&&(!k||e.k===k));
  const hurtFoe=(e,d,at)=>{if(e.hp<=0||e.gone)return;if(e.lit)d*=1.3;e.hp-=d;G.hitT=.09;if(at&&fx.spark)fx.spark(at);au.hit(e.hp<=0);if(e.hp<=0)die(e);};
  const die=e=>{add(e.score);if(e===G.sel){G.sel=null;G.lock=0;}if(e.k==='heli'){G.kills++;e.fall=.001;e.spin=(Math.random()<.5?-1:1)*rnd(3,6);fx.explode(e.p,e.boss?9:5);au.boom(true,e.p.distanceTo(S.p));quip('kill',7,Kill);}
    else if(e.k==='truck'){fx.explode(a1.copy(e.p).setY(1.4),7);au.boom(true,e.p.distanceTo(S.p));e.wreck=24;S.shake=.3;}else if(e.k==='van'){fx.smoke(a1.copy(e.p).setY(1.2),2);e.stop=true;}else if(e.k==='lamp'){fx.explode(e.p,3);au.boom(false,e.p.distanceTo(S.p));}};
  // the rule that keeps it fair: he stops, he glints and you hear him find you for a full second; then he shoots where you were going
  const gunnery=(e,dt)=>{const boss=e.boss,range=e.k==='truck'?120:170;if(e.st==='move'){e.cd-=dt;if(e.cd<=0){if(e.d<range&&e.vis&&!G.foes.some(o=>o!==e&&o.st!=='move'&&o.hp>0&&!o.gone&&!boss)){e.st='aim';e.stT=boss?1.25:1.05;au.aim(e.stT,e.d);if(has('DUSTY')&&G.t-(said.call??-99)>19&&!RQ.length){said.call=G.t;const a=G.bearing(e),i=said.cn=((said.cn||0)+1)%2;say('DUSTY',(Math.abs(a)>2.3?['Behind you, lining up. Break!','On our tail! Break, break!']:Math.abs(a)<.6?['Dead ahead, he is on us. Move!','Twelve o\'clock, and he sees us.']:a>0?['Right side, lining up. Break left!','Three o\'clock. Go left!']:['Left side, lining up. Break right!','Nine o\'clock. Go right!'])[i],true);}}else e.cd=.35;}}
    else if(e.st==='aim'){e.stT-=dt;if(e.stT<=0){e.st='fire';e.volley=boss&&(e.turn=(e.turn||0)+1)%2===1;e.shots=e.volley?5:e.k==='truck'?6:boss?12:8;e.stT=0;const tt=e.d/(e.volley?64:120);e.ai.copy(S.p).addScaledVector(pv,tt*.8);}}
    else{e.stT-=dt;if(e.stT<=0){a1.copy(e.p);if(e.k==='truck')a1.y=2.7;else{a1.x-=Math.sin(e.yaw)*3.4;a1.z-=Math.cos(e.yaw)*3.4;a1.y-=1.1;}const sp=e.volley?7:2.6;a2.set(e.ai.x+rnd(-sp,sp),e.ai.y+rnd(-sp,sp)*.7,e.ai.z+rnd(-sp,sp)).sub(a1).normalize();shoot(a1,a2,e.volley?64:120,e.volley?16:e.k==='truck'?4:5,e.volley);fx.muzzle(a1,a2);if(e.volley)au.rocket(false);else au.enemyGun(false,e.d);e.stT=e.volley?.28:.085;if(--e.shots<=0){e.st='move';e.over=6.5;e.cd=boss?rnd(1.3,2):rnd(2.4,3.6);}}}};
  const flyShip=(e,dt)=>{const P=e.p,g=e.ship.m;g.update(dt);if(e.fall){e.fall+=dt;e.v.y-=15*dt;P.addScaledVector(e.v,dt);e.yaw+=e.spin*dt;e.roll+=.5*dt;e.smk-=dt;if(e.smk<=0){e.smk=.07;fx.smoke(P,e.boss?4:2.2);fx.muzzle(P,a1.set(0,1,0));if(e.boss&&Math.random()<.25)fx.explode(a2.copy(P).add(a1.set(rnd(-4,4),rnd(-2,2),rnd(-4,4))),4);}if(P.y<top(P.x,P.z,0)+1.2||e.fall>6){fx.explode(P,e.boss?22:13);au.boom(true,P.distanceTo(S.p));S.shake=Math.max(S.shake,.5*clamp(1-P.distanceTo(S.p)/160,0,1));free(e);return;}}
    else{if(e.leave){a1.subVectors(P,S.p).setY(0).normalize().multiplyScalar(42);a1.y=14;e.v.lerp(a1,Math.min(1,dt*1.2));e.yaw=Math.atan2(-e.v.x,-e.v.z);P.addScaledVector(e.v,dt);if(e.d>300||P.y>220)free(e);}
      else{e.over-=dt;   // he sits on your tail; after a burst he overshoots, and that is your shot
        let tx,tz;const l=Math.hypot(pv.x,pv.z);if(e.mode==='chase'&&l>9){const w=Math.sin(e.t*.7)*22,f=e.over>0?78:-56;tx=S.p.x+pv.x/l*f-pv.z/l*w;tz=S.p.z+pv.z/l*f+pv.x/l*w;}else{if(e.boss){e.blind=e.vis?0:(e.blind||0)+dt;if(e.blind>6)e.hunt=12;e.hunt=(e.hunt||0)-dt;}const c=e.hunt>0?S.p:e.c||S.p,R=e.hunt>0?52:e.R||60;e.ang+=e.dir*(e.boss?.3:.42)*dt;tx=c.x+Math.sin(e.ang)*R;tz=c.z+Math.cos(e.ang)*R;}
        let dx=tx-P.x,dz=tz-P.z;const far=Math.hypot(dx,dz)||1,k=Math.min(e.spd+(e.over>0?16:0),far*.9)/far;e.v.x+=(dx*k-e.v.x)*Math.min(1,dt*1.7);e.v.z+=(dz*k-e.v.z)*Math.min(1,dt*1.7);
        const rf=Math.max(top(P.x,P.z,7),top(P.x+e.v.x*.7,P.z+e.v.z*.7,7),top(P.x+e.v.x*1.4,P.z+e.v.z*1.4,7)),wy=Math.min(e.boss?224:rf+44,Math.max(rf+8,(e.c&&!(e.hunt>0)?e.c.y+12:S.p.y+4)+Math.sin(e.t*.8)*5,20));e.v.y+=(clamp((wy-P.y)*1.6,-14,30)-e.v.y)*Math.min(1,dt*3);P.addScaledVector(e.v,dt);const h=top(P.x,P.z,2);if(P.y<h+3)P.y=h+3;
        e.yaw+=wrap(Math.atan2(P.x-S.p.x,P.z-S.p.z)-e.yaw)*Math.min(1,dt*3.2);const lat=e.v.x*Math.cos(e.yaw)-e.v.z*Math.sin(e.yaw),fw=-e.v.x*Math.sin(e.yaw)-e.v.z*Math.cos(e.yaw);e.roll+=(-lat*.014-e.roll)*Math.min(1,dt*3);e.pitch+=(-fw*.007-e.pitch)*Math.min(1,dt*3);
        if(e.hp<e.max*.5){e.smk-=dt;if(e.smk<=0){e.smk=.12;fx.smoke(P,e.boss?2.4:1.4);}}gunnery(e,dt);}}
    g.g.position.copy(P);g.g.rotation.set(e.pitch,e.yaw,e.roll,'YXZ');};
  const driveTruck=(e,dt)=>{if(e.s!==undefined){if(e.stop)e.sp=Math.max(0,e.sp-7*dt);else if(e.hp<=0)e.sp=Math.max(0,e.sp-14*dt);else e.sp+=((e.cruise||17)-e.sp)*Math.min(1,dt*.8);e.s+=e.sp*dt;e.yaw=route(e.s,e.p);e.v.set(-Math.sin(e.yaw)*e.sp,0,-Math.cos(e.yaw)*e.sp);
      for(const c of TR.cars||[]){const X=c.axis==='z'?c.p:c.o,Z=c.axis==='z'?c.o:c.p,dx=X-e.p.x,dz=Z-e.p.z,d=dx*dx+dz*dz;if(d<(e.stop?900:196)&&d>22&&(e.stop||Math.abs(e.v.x)>Math.abs(e.v.z)===(c.axis==='z')))c.v=0;}}
    if(e.wreck!==undefined){e.wreck-=dt;e.smk-=dt;if(e.smk<=0){e.smk=.14;fx.smoke(a1.copy(e.p).setY(1.9),2.4);if(e.wreck>10)fx.muzzle(a1,a2.set(0,1,0));}if(e.wreck<=0)free(e);}else if(e.leave){if(e.d>140)free(e);}else if(e.k==='truck'){e.aimYaw=Math.atan2(e.p.x-S.p.x,e.p.z-S.p.z);e.aimP=Math.atan2(S.p.y-2.7,Math.hypot(S.p.x-e.p.x,S.p.z-e.p.z));gunnery(e,dt);}};
  // ---------- our weapons ----------
  const SH=Array.from({length:60},()=>({on:false,t:0,p:V(),e:null,dmg:0,w:false})),RK=Array.from({length:26},()=>({on:false,p:V(),v:V(),e:null,t:0,hf:false,h:null,to:V()}));
  // where a line of fire ends: the first foe sphere, else a wall, else the street
  const trace=(o,d,R)=>{let bt=R,be=null;for(const e of G.foes){if(e.gone||e.hp<=0||e.leave)continue;a3.subVectors(e.p,o);const b=a3.dot(d);if(b<0||b>bt)continue;if(a3.lengthSq()-b*b<e.r*e.r){bt=b;be=e;}}
    for(let s=3;s<bt;s+=3){const y=o.y+d.y*s;if(y<.2||top(o.x+d.x*s,o.z+d.z*s,0)>y){bt=s;be=null;break;}}trace.t=bt;return be;};
  let gunT=0,rkT=0,hfT=0,wing=1,lockHeld=false;
  const pick=dt=>{let b=null,bs=1e9;const cone=has('DUSTY')?.62:.5;for(const e of G.foes){if(e.gone||e.hp<=0||e.leave||e.hold)continue;const a=Math.abs(G.bearing(e));if(e.d>250||a>cone*(e===G.sel?1.25:1)||!e.vis)continue;const s=e.d*.6+a*160-(e===G.sel?40:0)-(e.st==='aim'?20:0);if(s<bs){bs=s;b=e;}}if(b!==G.sel){G.sel=b;G.lock=0;lockHeld=false;}
    if(b&&G.hf>0&&b.k!=='van'&&b.k!=='lamp'){const o=G.lock;G.lock=Math.min(1,G.lock+dt/((has('DUSTY')?.75:1.1)*(b.lit?.5:1)));if(G.lock>=1&&!lockHeld){lockHeld=true;au.lockOn();}else if(G.lock<1&&Math.floor(G.lock*6)!==Math.floor(o*6))au.lockBeep();}else G.lock=0;
    if(b){const t=S.p.distanceTo(b.p)/460;a1.copy(b.p).addScaledVector(b.v,t);if(b.k==='truck'||b.k==='van')a1.y=.9;G.aim.lerp(a1,1-Math.exp(-dt*14));}else{a1.copy(S.p).addScaledVector(fwd,150);a1.y-=7;G.aim.lerp(a1,1-Math.exp(-dt*9));}};
  const muzzleAt=()=>MZ.set(0,-1.55,-3.4).applyMatrix4(H.g.matrixWorld);
  const weapons=dt=>{gunT-=dt;rkT-=dt;hfT-=dt;const w=G.mode==='play';
    if(w&&I.fire&&gunT<=0){gunT=.1;muzzleAt();a1.subVectors(G.aim,MZ).normalize();const sp=G.sel?.011:.006;a1.x+=rnd(-sp,sp);a1.y+=rnd(-sp,sp);a1.z+=rnd(-sp,sp);a1.normalize();const e=trace(MZ,a1,330),t=trace.t;a2.copy(MZ).addScaledVector(a1,t);fx.tracer(MZ,a2);fx.muzzle(MZ,a1);au.gun();if(PP&&a2.y<8)PP.panic(a2.x,a2.z,20);S.shake=Math.max(S.shake,.07);const s=SH.find(s=>!s.on);if(s){s.on=true;s.t=t/460;s.p.copy(a2);s.e=e;s.dmg=6.5;s.w=t<329;}G.quiet=0;if(G.onShot)G.onShot(e);}
    if(w&&I.rkt&&rkT<=0){if(G.rk>0){rkT=.17;G.rk--;launch(false);}else{rkT=.4;au.dry();}}
    if(w&&I.hf&&hfT<=0){if(G.hf<=0){hfT=.5;au.dry();}else if(G.sel&&G.lock>=1){hfT=1.1;G.hf--;launch(true);G.lock=0;lockHeld=false;}}
    for(const s of SH){if(!s.on)continue;s.t-=dt;if(s.t>0)continue;s.on=false;if(s.e&&!s.e.gone&&s.e.hp>0){a2.copy(s.e.p).add(a1.set(rnd(-1.2,1.2),rnd(-.8,.8),rnd(-1.2,1.2)));if(s.e.k!=='heli')a2.y=1;hurtFoe(s.e,s.dmg,a2);}else if(s.w&&fx.spark)fx.spark(s.p);}
    for(const r of RK){if(!r.on)continue;r.t+=dt;const sp=r.hf?Math.min(150,40+r.t*130):Math.min(165,70+r.t*220);if(r.e&&!r.e.gone&&r.e.hp>0){a1.copy(r.e.p).addScaledVector(r.e.v,Math.min(.8,r.p.distanceTo(r.e.p)/sp)).sub(r.p);const far=a1.length();a1.normalize();if(r.hf&&r.t<.7&&far>60)a1.y+=.45;r.v.normalize().lerp(a1,Math.min(1,dt*(r.hf?(r.t<.25?1:5.5+r.t*3):2.4))).normalize();}else r.v.normalize();r.v.multiplyScalar(sp);r.p.addScaledVector(r.v,dt);if(r.h&&r.h.set)r.h.set(r.p,r.v);
      let hit=r.t>4||r.p.y<.4||top(r.p.x,r.p.z,0)>r.p.y,he=null;for(const e of G.foes)if(!e.gone&&e.hp>0&&e.p.distanceToSquared(r.p)<(e.r+(r.hf?2.4:2))**2){hit=true;he=e;break;}
      if(hit){r.on=false;if(r.h&&r.h.end)r.h.end();const d=r.p.distanceTo(S.p);fx.explode(r.p,r.hf?10:5.5);au.boom(r.hf,d);S.shake=Math.max(S.shake,clamp((r.hf?.5:.25)*(1-d/140),0,1));for(const e of [...G.foes]){if(e.gone||e.hp<=0)continue;const q=e.p.distanceTo(r.p)-e.r;if(e===he||q<(r.hf?9:6)){let k=e===he?1:.5;if(e.k==='van'){k*=.12;quip('van',9,[]);if(G.t-(said.van||-9)>8){said.van=G.t;say('ROSIE','Hey! I am IN this one!',true);}}hurtFoe(e,(r.hf?250:62)*k,null);}}}}};
  const launch=hf=>{const r=RK.find(r=>!r.on);if(!r)return;wing=-wing;r.on=true;r.hf=hf;r.t=0;r.e=G.sel;r.p.set(wing*(hf?2.4:1.7),-.75,-1.2).applyMatrix4(H.g.matrixWorld);a1.subVectors(G.aim,r.p).normalize();if(hf)a1.lerp(fwd,.4).normalize();else{a1.x+=rnd(-.012,.012);a1.y+=rnd(-.008,.012);a1.z+=rnd(-.012,.012);}r.v.copy(a1).multiplyScalar(70);r.h=fx.rocket(r.p,r.v,{ext:true,big:hf});au.rocket(hf);S.shake=Math.max(S.shake,hf?.3:.14);G.quiet=0;if(G.onShot)G.onShot(G.sel);};
  const hurt=(d,big)=>{if(G.mode!=='play')return;G.hp-=d*(has('DOC')?.7:1);G.quiet=0;G.flash=Math.min(1,G.flash+(big?.7:.22));S.shake=Math.max(S.shake,big?.7:.22);au.hull(big);quip('hurt',22,Hurt);if(G.hp<=0)down();};
  const boltTick=dt=>{bolts.begin();for(const b of BL){if(!b.on)continue;b.t-=dt;const px=b.p.x,py=b.p.y,pz=b.p.z;if(b.big&&b.t>3.4){a1.subVectors(S.p,b.p).normalize();const s=b.v.length();b.v.normalize().lerp(a1,Math.min(1,dt*.55)).normalize().multiplyScalar(s);}b.p.addScaledVector(b.v,dt);
      // closest approach over this step, so nothing tunnels through the aircraft
      a1.set(b.p.x-px,b.p.y-py,b.p.z-pz);const L=a1.lengthSq()||1,k=clamp(((S.p.x-px)*a1.x+(S.p.y-py)*a1.y+(S.p.z-pz)*a1.z)/L,0,1),d=Math.hypot(px+a1.x*k-S.p.x,py+a1.y*k-S.p.y,pz+a1.z*k-S.p.z);
      if(G.mode==='play'&&d<(b.big?3.6:2.5)){b.on=false;if(b.big)fx.explode(b.p,5);else if(fx.spark)fx.spark(b.p);hurt(b.dmg,b.big);}else if(d<8&&!b.near){b.near=true;au.whip();}
      if(b.on&&(b.t<=0||b.p.y<.2||top(b.p.x,b.p.z,0)>b.p.y)){b.on=false;if(b.big){fx.explode(b.p,4.5);au.boom(false,b.p.distanceTo(S.p));}else if(fx.spark&&b.t>0)fx.spark(b.p);}
      if(b.on){bolts.add(b.p,b.v,b.big);if(b.big&&Math.random()<.5)fx.smoke(b.p,.6,[.3,.28,.3]);}}bolts.end();};
  // ---------- the friends ----------
  const crew={DUSTY:{x:ALLEY.x,y:.16,z:ALLEY.z},SPARKS:{x:(roofB.x0+roofB.x1)/2,y:roofB.h+.05,z:(roofB.z0+roofB.z1)/2},BULL:{x:FOOT.x,y:.16,z:FOOT.z},ROSIE:{x:0,y:.05,z:0},DOC:{x:TOWER.x+4,y:TOWER.y,z:TOWER.z+4}};
  const homeAt=i=>{const k=HOME.s/2-1.2,s=HOME.x>ave.p?-1:1;return[[s*(k-2),k-.4],[s*k,k],[s*k,-k],[-s*k,k],[-s*k,-k]][i];};
  let cargo=null;const fig={on:false,p:V(),pose:'wave'};   // the one being picked up
  // hoist: hold still over him inside the ring. He comes up on the cable
  const hoist=(id,c,dt,sec=4)=>{const d=Math.hypot(S.p.x-c.x,S.p.z-c.z),alt=S.p.y-c.y,sp=Math.hypot(pv.x,pv.z);let ok=false,t='';if(d<17){if(alt>(c.hi||26))t='LOWER';else if(alt<5)t='HIGHER';else if(d>9)t='CENTRE OVER HIM';else if(sp>9)t='HOLD STILL';else ok=true;}
    G.hoist=clamp(G.hoist+(ok?dt/sec:-dt*.5),0,1);G.hoistOn=d<17;if(ok&&Math.random()<dt*7)au.winch();const f=G.hoist;side(d,1,c,dt);
    hud.hoist(d<17,t||'HOIST',f,!ok);const top1=a1.copy(S.p);top1.y-=1.5;const reach=Math.max(2,top1.y-c.y-1.95),u=clamp((f-.4)/.6,0,1),len=u>0?Math.max(1.4,reach*(1-u)):Math.max(.5,reach*Math.min(1,f/.38));rig.cable(top1,len,f>.01,f*14);fig.on=true;fig.pose=u>0?'hang':'wave';if(u>0)fig.p.set(c.x+(top1.x-c.x)*Math.min(1,u*3),top1.y-len-2,c.z+(top1.z-c.z)*Math.min(1,u*3));else fig.p.set(c.x,c.y,c.z);
    if(f>=1){aboard(id);return true;}return false;};
  // low hover: put the wheels beside him and he climbs on
  const hop=(id,c,dt,hi=6.5,r=10)=>{const d=Math.hypot(S.p.x-c.x,S.p.z-c.z),alt=S.p.y-c.y,sp=Math.hypot(pv.x,pv.z);let t='',ok=false;if(d<20){if(alt>hi)t='LOWER, RIGHT DOWN TO '+(id==='ROSIE'?'HER':'HIM');else if(d>r)t='CLOSER';else if(sp>8)t='HOLD STILL';else ok=true;}G.hoist=clamp(G.hoist+(ok?dt/1.7:-dt),0,1);G.hoistOn=d<20;hud.hoist(d<20,t||'CLIMBING ON',G.hoist,!ok);side(d,.6,c,dt);
    const f=clamp(G.hoist*1.3-.3,0,1);fig.on=true;fig.pose=f>0?'hang':'wave';fig.p.set(c.x+(S.p.x-c.x)*f,c.y+(S.p.y-1.6-c.y)*f*f,c.z+(S.p.z-c.z)*f);if(G.hoist>=1){aboard(id);return true;}return false;};
  const aboard=id=>{G.aboard=id;G.hoist=0;fig.on=false;rig.cable(a1,1,false);hud.hoist(false);G.hoistOn=false;add(1500);au.aboard();msg(id+' IS ABOARD','#8fe0a0');};
  // over a pickup or a pad the camera swings out to the side and up, so you can see what is under you
  const SC={k:0,a:0,R:17,u:8,a1:0,R1:17,u1:8,t:0,c:V()};const side=(d,w,c,dt)=>{const t=clamp((34-d)/22,0,1)*w;SC.t-=dt;if(SC.t<=0||SC.k<.02){SC.t=.5;const ok=(a,R,u)=>{a3.set(S.p.x+Math.sin(a)*R,S.p.y+u,S.p.z+Math.cos(a)*R);return top(a3.x,a3.z,2)<a3.y-1&&los(a3,a2.set(c.x,c.y+1.6,c.z),1.5);};
      const ax=Math.round(S.yaw/(Math.PI/2))*Math.PI/2;if(SC.k<.02||!ok(SC.a,SC.R,SC.u))out:for(const [R,u] of [[17,8],[13,14],[8,17]])for(const o of [.75,-.75,wrap(ax-S.yaw),.3,-.3,1.3,-1.3,1.9,-1.9,2.6,-2.6,wrap(ax+Math.PI-S.yaw)])if(ok(S.yaw+o,R,u)){SC.a=S.yaw+o;SC.R=R;SC.u=u;break out;}if(SC.k<.02){SC.a1=SC.a;SC.R1=SC.R;SC.u1=SC.u;}}
    {const e=Math.min(1,dt*2.5);SC.a1+=wrap(SC.a-SC.a1)*e;SC.R1+=(SC.R-SC.R1)*e;SC.u1+=(SC.u-SC.u1)*e;}SC.k+=(t-SC.k)*Math.min(1,dt*2.2);SC.c.copy(c);};
  const calm=dt=>{SC.k-=SC.k*Math.min(1,dt*2.6);};
  const land=(D,dt,sec=.8)=>{const d=Math.hypot(S.p.x-D.x,S.p.z-D.z),alt=S.p.y-D.y,sp=Math.hypot(pv.x,pv.z);let t='',ok=false;if(d<24){if(alt>4.2)t='SET DOWN';else if(d>6.5)t='CENTRE ON THE H';else if(sp>6)t='SLOW';else ok=true;}G.hoist=clamp(G.hoist+(ok?dt/sec:-dt),0,1);hud.hoist(d<24,t||'DOWN',G.hoist,!ok);side(d,.45,D,dt);if(G.hoist>=1){G.hoist=0;hud.hoist(false);return true;}return false;};
  const homeNow=id=>{G.rescued.add(id);G.aboard=null;add(2500);au.home();msg(id+' IS HOME','#8fe0a0');G.hp=100;G.rk=FULL.rk;G.hf=FULL.hf;for(const e of live('heli'))e.leave=true;};
  const chase=()=>{for(const e of live('heli')){e.mode='chase';e.c=null;e.spd=41;}};
  const away=(x,z,d,hint)=>{let b=null,bh=1e9;for(let k=0;k<14;k++){const a=(hint||0)+(k%2?1:-1)*Math.ceil(k/2)*.45,X=clamp(x+Math.sin(a)*d,-400,400),Z=clamp(z+Math.cos(a)*d,-400,400),h=top(X,Z,10);if(h<bh-5){bh=h;b={x:X,z:Z,h};}}return{x:b.x,z:b.z,y:Math.max(28,b.h+11),yaw:Math.atan2(b.x-x,b.z-z)};};
  // ---------- searchlights over Bull ----------
  const LG=[];const lights=()=>{LG.length=0;const c=crew.BULL,near=buildings.filter(b=>b.h>34&&Math.abs((b.x0+b.x1)/2)<430).map(b=>({b,d:Math.hypot((b.x0+b.x1)/2-c.x,(b.z0+b.z1)/2-c.z)})).filter(o=>o.d>18&&o.d<170).sort((a,b)=>b.b.h-a.b.h);for(const o of near){if(LG.length>=4)break;const b=o.b,x=clamp(c.x,b.x0+1,b.x1-1),z=clamp(c.z,b.z0+1,b.z1-1);if(LG.some(l=>Math.hypot(l.src.x-x,l.src.z-z)<34))continue;const src=V(x,Math.min(b.h+2,78),z);src.x+=Math.sign(c.x-x)*2;src.z+=Math.sign(c.z-z)*.5;const e=foe('lamp',{hp:26,r:2.2,size:5,score:150,name:'',hold:true});e.p.copy(src);LG.push({src,aim:V(c.x,0,c.z),i:LG.length,e,R:7});}};
  const lightTick=dt=>{let lit=0;const c=crew.BULL;for(const L of LG){if(L.e.hp<=0)continue;const t=G.t*.36+L.i*1.9,r=17+13*Math.sin(t*.73+L.i);if(G.seen){a1.copy(S.p).addScaledVector(pv,-.3);}else a1.set(c.x+Math.sin(t*(L.i%2?1:-1))*r*.9,0,c.z+Math.cos(t*.8)*r*1.5);const k=Math.min(1,dt*(G.seen?1.4:2));L.aim.x+=(a1.x-L.aim.x)*k;L.aim.z+=(a1.z-L.aim.z)*k;L.aim.y=0;a2.subVectors(L.aim,L.src);const len=a2.length();a2.multiplyScalar(1/len);const R=Math.max(5.5,len*.07);beams.add(L.src,L.aim,R,WHT);a3.subVectors(S.p,L.src);const al=a3.dot(a2);if(al>0&&al<len&&a3.addScaledVector(a2,-al).length()<R*al/len+1.4)lit++;}
    G.lit=lit;if(!G.seen){const o=G.heat;G.heat=clamp(G.heat+(lit?dt/1.25:-dt/2),0,1);if(lit&&o<.05)au.aim(.6,30);if(G.heat>=1)spotted();}};
  const spotted=()=>{if(G.seen)return;G.seen=true;for(const L of LG)L.e.hold=false;au.alarm();msg('THEY HAVE SEEN YOU','#ff4a3c');say('BULL','So much for quiet. Shoot the lights out!',true);later(1.2,()=>ship({mode:'orbit'}));later(9,()=>ship({mode:'chase'}));};
  // ---------- the night, one phase after another. L = leg, n = who, t = the next step, m = where ----------
  let van=null,boss=null,esc=0;const at=(o,y=0)=>({x:o.x,y:(o.y||0)+y,z:o.z,r:o.r||6});
  const PH=[
   {L:0,id:'alley',t:'Hold still over DUSTY',m:()=>({...at(crew.DUSTY),r:9}),h:()=>live('truck').length&&!G.hoistOn?'Gun vans in the street. Clear them first.':'',from:()=>START,
    on(first){const s=ALLEY.s;for(const k of [-1,1]){const e=foe('truck',{hp:70,r:2.7,size:6,score:350,cd:k>0?2.4:4.5});e.p.set(s.p+1.2,1.3,ALLEY.z+k*31);e.yaw=k>0?0:Math.PI;}if(first){say('ZAMA','$P, Zama. You are not cleared for this flight.');say('ZAMA','...Nobody here saw you leave. Bring them home.');later(8,()=>say('DUSTY','$P? Is that you? I am in the back street, '+(ALLEY.x<ave.p?'west':'east')+' of the avenue. Follow the sound of people shooting at me.'));}else say('DUSTY','Still here. Still ducking. Try again.');},
    tick:dt=>hoist('DUSTY',ALLEY,dt)},
   {L:0,id:'tail',t:'Shoot down the gunship',m:()=>null,h:()=>'He glints before he fires. Turn hard, then come round on him.',from:()=>away(ALLEY.x,ALLEY.z,90),
    on(first){ship({mode:'chase',spd:38,hp:170,cd:3.4});if(first){say('DUSTY','You took your time. Front seat is mine.',true);later(3.5,()=>say('DUSTY','Gunship behind us! I will call him, you fly.',true));}},
    tick(){if(!live('heli').length){G.rescued.add('DUSTY');G.aboard=null;add(2500);G.hp=Math.min(100,G.hp+50);return true;}}},
   {L:1,id:'roof',t:'Set down beside SPARKS on the roof',m:()=>({...at(crew.SPARKS),r:7}),h:()=>live('heli').length?'Two gunships are circling him':'',from:()=>away(crew.SPARKS.x,crew.SPARKS.z,150,Math.atan2(-crew.SPARKS.x,0)),
    on(first){const c=crew.SPARKS;for(let k=0;k<2;k++)ship({x:c.x+Math.sin(k*3.1+1)*58,z:c.z+Math.cos(k*3.1+1)*58,ang:k*3.1+1,mode:'orbit',c,spd:27,R:58,hp:185,cd:3+k*2});if(first){later(1.5,()=>{say('DUSTY','I have the front seat. Missiles lock faster now, and I will call your threats.');say('DUSTY','Sparks is on a roof out east. The fishmonger hid him until the helicopters came.');say('SPARKS','Two birds, half a belt left. Any time now.');});}else say('SPARKS','They are back. So are you. Good.');},
    tick:dt=>{friendGun(a3.copy(crew.SPARKS).setY(crew.SPARKS.y+1.5),dt,1.5,120);return hop('SPARKS',crew.SPARKS,dt);}},
   {L:1,id:'padS',t:'Take SPARKS home',m:()=>({...at(HOME),r:7.5}),h:()=>live('heli').length?'Set down on the green lights. He can wait to shoot.':'',from:()=>away(HOME.x,HOME.z,150),
    on(first){chase();if(!live('heli').length)later(4,()=>ship({mode:'chase',spd:40}));if(first)say('SPARKS','I had them right where I wanted them. Go, go!',true);},
    tick(dt){if(land(HOME,dt)){homeNow('SPARKS');say('SPARKS','There is a gun on this roof and it is mine now. Drag them past me.',true);return true;}}},
   {L:2,id:'shop',t:'Land on the roof of DENKI-DO',m:()=>({...at(SHOP),r:6}),h:()=>'',from:()=>away(SHOP.x,SHOP.z,130),
    on(){later(3,()=>{say('DENKI-DO','American helicopter? This is the television shop. I have your big one with the red moustache. I mean, I had.');say('DENKI-DO','Land on my roof. Please do not break the antenna.');});},
    tick(dt){if(land(SHOP,dt)){G.hp=100;G.rk=FULL.rk;G.hf=FULL.hf;au.aboard();msg('REARMED','#8fe0a0');say('DENKI-DO','He fixed my radio, so I can call you. He is west, at the foot of the towers.',true);say('DENKI-DO','Black Dragon has searchlights there. Stay out of the light and nobody will know you came.');return true;}}},
   {L:2,id:'lights',t:'Reach BULL. Stay out of the light',m:()=>({...at(crew.BULL),r:9}),h:()=>G.seen?'They have seen you. Shoot the lights or be quick.':G.lit?'IN THE LIGHT. MOVE!':'',from:()=>away(crew.BULL.x,crew.BULL.z,150,1.6),
    on(first){G.seen=false;G.heat=0;lights();G.onShot=()=>{if(S.p.distanceTo(a3.copy(crew.BULL))<230)spotted();};if(first)later(9,()=>say('BULL','Big lights up on the towers. Keep out of them and we walk away clean.'));},
    tick:dt=>{lightTick(dt);return hoist('BULL',{...crew.BULL,hi:FOOT.hi},dt,3.4);}},
   {L:2,id:'padB',t:'Take BULL home',m:()=>({...at(HOME),r:7.5}),h:()=>live('heli').length&&has('SPARKS')?'Lead them past SPARKS. He is on the gun.':'',from:()=>away(HOME.x,HOME.z,170,-1.6),
    on(first){G.onShot=null;if(first&&!G.seen){add(2000);msg('NOBODY SAW A THING  +2,000','#8fe0a0');say('BULL','Not a shot fired. Good to see you, kid.',true);later(7,()=>ship({mode:'chase'}));}else{chase();if(first)say('BULL','Who taught you to hover? ...Good to see you, kid.',true);if(!live('heli').length)ship({mode:'chase'});}},
    tick(dt){lightTick2(dt);if(land(HOME,dt)){homeNow('BULL');say('BULL','I took one of their lights. I will put it on anything you want dead.',true);return true;}}},
   {L:3,id:'chase',t:()=>esc?'Stop the escort vans':'Shoot out the tyres. Gun only',m:()=>van?{x:van.p.x,y:0,z:van.p.z,r:4}:null,h:()=>esc?esc+' to go. ROSIE is in the first one.':'Rockets would hurt her.',from:()=>{const s=van?van.s-85:0,o={x:0,z:0},yaw=route(s,o);return{x:o.x,z:o.z,y:16,yaw};},
    on(first){const s0=first||!van?-6:van.s;van=foe('van',{hp:150,r:2.4,size:6,score:1000,hold:true,s:s0,sp:14,cruise:15.5,name:'ROSIE'});van.p.y=1.2;for(let k=0;k<2;k++){const e=foe('truck',{hp:95,r:2.7,size:6,score:450,s:s0-13-k*13,sp:14,cruise:15.5,cd:3+k*1.5});e.p.y=1.3;}
      if(first){say('LAUNDRESS','Hello? The nurse sewed up my grandson. Now men have taken her in a black van!',true);say('ROSIE','They are driving me down the avenue. Front van. I would like to get out.');later(6,()=>say('BULL','They are passing right under us! Go!'));}else say('ROSIE','Still driving me around. Take your time.');},
    tick(){esc=live('truck').length;van.hold=esc>0;if(!esc&&!van.said){van.said=1;say('ROSIE','Now this one. Aim low, please. Low!',true);}if(van.hp<=0&&van.sp<.5){const l=van.yaw;crew.ROSIE.x=van.p.x+Math.cos(l)*2.4;crew.ROSIE.z=van.p.z-Math.sin(l)*2.4;return true;}}},
   {L:3,id:'street',t:'Come right down to ROSIE',m:()=>({...at(crew.ROSIE),r:6}),h:()=>'',from:()=>{const o={x:0,z:0},yaw=route(van.s-70,o);return{x:o.x,z:o.z,y:16,yaw};},
    on(first){if(first)say('ROSIE','I am out. I hit the driver with his own thermos.',true);later(first?4:1,()=>ship({mode:'orbit',spd:34}));},
    tick:dt=>hop('ROSIE',crew.ROSIE,dt,7.5)},
   {L:3,id:'padR',t:'Take ROSIE home',m:()=>({...at(HOME),r:7.5}),h:()=>live('heli').length?'Lead them past SPARKS. He is on the gun.':'',from:()=>away(HOME.x,HOME.z,160,2.4),
    on(first){chase();later(2.5,()=>{if(live('heli').length<2)ship({mode:'chase',spd:42});});if(first)say('ROSIE','I am not hurt. Are you? You are leaking something.',true);},
    tick(dt){if(land(HOME,dt)){homeNow('ROSIE');say('ROSIE','I put a patch on that line. It will hold if you let it rest between fights.',true);return true;}}},
   {L:4,id:'dragon',t:'Bring down the BLACK DRAGON',m:()=>boss&&boss.hp>0?{x:boss.p.x,y:boss.p.y-6,z:boss.p.z,r:0}:{...at(TOWER),r:9},h:()=>!boss?'':boss.lit?'BULL has the light on her. Locks are fast.':boss.st==='fire'&&boss.volley?'ROCKETS. Break!':'',from:()=>{const o=away(TOWER.x,TOWER.z,190,2.2);o.y=Math.max(o.y,96);return o;},
    on(first){const left=!first&&boss?clamp(boss.hp,300,2000):2000,w1=!first&&boss&&boss.w1;boss=ship({boss:true,hp:2000,r:5.4,size:16,score:5000,spd:30,mode:'orbit',c:{x:TOWER.x,y:TOWER.y,z:TOWER.z},R:74,x:TOWER.x+70,z:TOWER.z+30,y:TOWER.y+18,ang:1.2,name:'BLACK DRAGON',cd:3});boss.hp=left;boss.w1=w1;   // what you did to her before you went down still counts
     if(first){later(1.5,()=>{say('DOC','This is Doc. I climbed. In hindsight, too far. I am on top of the tallest tower.',true);say('DOC','Their flagship is up here with me. She has not noticed. Please hurry.');say('BULL','I will light her up. SPARKS has the rest.');});}else say('DOC','She is still here. So am I.');},
    tick(){if(!boss.w1&&boss.hp<boss.max*.6&&boss.hp>0){boss.w1=1;say('DUSTY','She is calling friends. Two more!',true);ship({mode:'chase'});later(5,()=>ship({mode:'orbit'}));}if(boss.gone){for(const e of live('heli'))e.leave=true;add(1000);return true;}}},
   {L:4,id:'doc',t:'Pick up DOC from the tower',m:()=>({...at(crew.DOC),r:7}),h:()=>'',from:()=>{const o=away(TOWER.x,TOWER.z,120,2.2);o.y=TOWER.y+12;return o;},
    on(){msg('THE DRAGON IS DOWN');say('SPARKS','She is going down! Did you SEE that?',true);later(4,()=>say('DOC','I saw a large blur explode. I have lost my glasses. Is that you?'));},
    tick:dt=>hop('DOC',crew.DOC,dt,6.5,9)},
   {L:4,id:'home',t:'Take DOC home',m:()=>({...at(HOME),r:7.5}),h:()=>'They are all on the roof, waiting.',from:()=>away(HOME.x,HOME.z,170,-1.8),
    on(){later(2,()=>{say('DOC','You brought the whole city with you.');say('ROSIE','All of us are here. Bring him in, $P.');});},
    tick(dt){if(land(HOME,dt,1.2)){homeNow('DOC');finale();return true;}}},
  ];
  const lightTick2=()=>{for(const L of LG)if(L.e.hp>0&&!L.e.gone)beams.add(L.src,L.aim,8,WHT);};
  const begin=(i,first)=>{G.ph=i;G.hoist=0;fig.on=false;G.onShot=null;const p=PH[i];Q.length=0;if(first&&i){add(500);for(const e of live('truck'))e.leave=true;}p.on(first);const j=p.L;if(first&&(!i||PH[i-1].L!==j)){G.legT=G.run;}};
  const next=()=>{if(G.mode!=='play')return;if(PH[G.ph].id==='padB'){for(const L of LG)free(L.e);LG.length=0;}if(G.ph+1<PH.length)begin(G.ph+1,true);};
  // friends' guns: visible, audible and real, but never the whole job
  let fgT=0,fgN=0;const friendGun=(from,dt,dmg,R)=>{fgT-=dt;if(fgT>0)return;let e=null,b=R;for(const o of G.foes){if(o.k==='lamp'||o.k==='van'||o.gone||o.hp<=0||o.leave)continue;const d=o.p.distanceTo(from);if(d<b&&los(from,o.p)){b=d;e=o;}}G.fgun=e;if(!e){fgT=.4;return;}fgN++;fgT=fgN%12===0?1.3:.11;a2.copy(e.p).add(a1.set(rnd(-3,3),rnd(-2,2),rnd(-3,3)));fx.tracer(from,a2);a1.subVectors(a2,from).normalize();fx.muzzle(from,a1);au.friendGun(from.distanceTo(S.p));if(Math.random()<.5&&e.hp>dmg+1)e.hp-=dmg;if(G.rescued.has('SPARKS'))quip('gun',30,[['SPARKS','I see him. Bring him past me.']]);};
  // ---------- run control ----------
  const place=o=>{S.p.set(o.x,o.y,o.z);S.yaw=o.yaw||0;S.v=S.vy=S.pitch=S.roll=0;SC.k=0;S.cam.set(o.x+Math.sin(S.yaw)*17,o.y+5,o.z+Math.cos(S.yaw)*17);S.look.copy(S.p);lastP.copy(S.p);pv.set(0,0,0);G.aim.copy(S.p);};
  const reset=()=>{wipe();for(const b of BL)b.on=false;for(const r of RK)r.on=false;for(const s of SH)s.on=false;LG.length=0;Q.length=0;RQ.length=0;rNow=0;rEnd=0;hud.radio();hud.hoist(false);rig.cable(a1,1,false);G.sel=null;G.lock=0;G.hoist=0;fig.on=false;S.shake=0;G.flash=0;};
  const start=(n,skip)=>{if(n)name=n.toUpperCase().slice(0,10);try{localStorage.setItem('onit-name',name);}catch(e){}au.start();reset();Object.assign(G,{hp:100,score:0,rk:FULL.rk,hf:FULL.hf,downs:0,kills:0,run:0,done:false,aboard:null,seen:false,heat:0,ph:0});I.gear=NORMAL;hud.gear(NORMAL);G.rescued.clear();van=boss=null;esc=0;for(const k in said)delete said[k];S.free=null;hud.brief(false);hud.black(false);S.hold=false;
    if(skip)return enter();G.mode='intro';G.it=0;S.off=true;place({...START,y:150,z:330});hud.mode('cine');hud.cap('');};
  const enter=()=>{G.mode='play';S.off=false;hud.mode('play');hud.cap('');place({...START});G.helpT=G.t+16;hud.help(true);S.v=12;begin(0,true);};
  const down=()=>{if(G.mode!=='play')return;G.mode='down';G.dt=0;G.downs++;G.hp=0;add(-750);S.off=true;fx.explode(S.p,12);au.boom(true,0);S.shake=1;hud.hoist(false);rig.cable(a1,1,false);RQ.length=0;Q.length=0;};
  const revive=()=>{const ph=G.ph,o=PH[ph].from();wipe();for(const b of BL)b.on=false;LG.length=0;G.hp=100;G.rk=Math.max(G.rk,20);G.hf=Math.max(G.hf,4);G.sel=null;place(o);G.mode='play';S.off=false;S.v=10;begin(ph,false);if(PH[ph].id==='street'||PH[ph].id==='padR')van.gone=true;};
  const EA=HOME.x>ave.p?-.5:.5;let fin=0;const finale=()=>{G.mode='end';fin=0;S.off=true;S.v=0;S.p.set(HOME.x-Math.sin(EA)*1.5,HOME.y+1.95,HOME.z-Math.cos(EA)*1.5);S.yaw=EA+Math.PI*.62;S.pitch=S.roll=0;hud.mode('cine');hud.cap('');wipe();RQ.length=0;Q.length=0;say('DOC',"That's five. That's all of us.",true);};
  const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  const stats=()=>best?'BEST <b>'+best.toLocaleString('en-US')+'</b>':'';
  const menu=home=>{reset();G.mode='menu';G.rescued.clear();G.aboard=null;S.off=false;S.hold=false;place({...START});hud.mode('menu');hud.brief(true,(home?'<b>ALL FIVE HOME</b><br>SCORE <b>'+G.score.toLocaleString('en-US')+'</b><br>':'')+stats(),home);S.free=[[0,0,0],[0,0,0],44];};
  const pause=on=>{if(G.mode!=='play'&&G.mode!=='intro'||on===S.hold)return;S.hold=on;document.getElementById('pz').classList.toggle('on',on);if(!window.__bot)au.suspend(on);label();if(on)document.getElementById('pzr').focus({preventScroll:true});};
  const label=()=>{const t=['SOUND ON','MUSIC OFF','SOUND OFF'][au.mode];document.getElementById('snd').textContent=t;document.getElementById('pzs').textContent=t;};label();
  const $=i=>document.getElementById(i);
  if($('startBtn')){$('pName').value=name==='PILOT'?'':name;$('startBtn').onclick=()=>start($('pName').value||'PILOT');$('pName').addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='Enter')start($('pName').value||'PILOT');});}
  $('pzr').onclick=()=>pause(false);$('pzs').onclick=$('snd').onclick=()=>{au.start();au.cycle();label();};$('pzc').onclick=()=>{S.cockpit=!S.cockpit;pause(false);};$('pzn').onclick=()=>{pause(false);menu(false);};
  const shift=d=>{const g=clamp((I.gear??NORMAL)+d,0,4);if(G.mode!=='play'||S.hold)return;I.gear=g;hud.gear(g);if(!g)msg('HOVER');};
  addEventListener('keydown',e=>{if(e.repeat||e.target.tagName==='INPUT')return;if(e.code==='KeyM'){au.start();au.cycle();label();}else if(e.code==='KeyP'||e.code==='Escape')pause(!S.hold);else if(e.code==='KeyC')S.cockpit=!S.cockpit;else if(e.code==='KeyX'||e.code==='Minus'||e.code==='NumpadSubtract')shift(-1);else if(e.code==='KeyZ'||e.code==='Equal'||e.code==='NumpadAdd')shift(1);else if(/^(Digit|Numpad)[123]$/.test(e.code)){I.wep=+e.code.slice(-1);hud.weapon(I.wep);}else if(G.mode==='intro'&&(e.code==='Space'||e.code==='Enter')&&G.it>.6)G.it=99;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});let mouse=0;$('c').addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){if(e.button===0)mouse|=1;else if(e.button===2)mouse|=2;if(G.mode==='intro'&&G.it>.6)G.it=99;}});addEventListener('pointerup',e=>{if(e.pointerType==='mouse')mouse=0;});$('c').addEventListener('contextmenu',e=>e.preventDefault());addEventListener('blur',()=>{mouse=0;});
  let FDT=1/60;const input=dt=>{FDT=dt||1/60;const u=S.in,b=I.bot;if(G.mode!=='play'){u.thr=u.turn=u.lift=0;u.boost=1;I.fire=I.rkt=I.hf=0;return;}const k=(a,c)=>(K[a]?1:0)-(K[c]?1:0),fast=has('DUSTY')?1.14:1;
    if(b){u.thr=b.thr||0;u.turn=b.turn||0;u.lift=b.lift||0;u.boost=(b.fast?1.6:1)*fast;I.fire=b.gun;I.rkt=b.rkt;I.hf=b.hf;return;}
    const turn=clamp(k('KeyA','KeyD')+k('ArrowLeft','ArrowRight')-I.tx,-1,1),lift=clamp(k('ArrowUp','ArrowDown')+k('KeyW','KeyS')+k('KeyE','KeyQ')-I.ty+(I.up?1:0)-(I.dn?1:0),-1,1),mk=G.mark;if(mk)mk.moving=!!van&&G.ph>=0&&PH[G.ph].id==='chase';
    assist(S,{turn,lift,gear:I.gear??NORMAL,dash:K.ShiftLeft||K.ShiftRight||I.fast,boost:fast},{mark:mk,sel:G.sel,top},FDT);const sp=K.Space||mouse&1||I.gun,w=I.wep||1;I.fire=sp&&w===1;I.rkt=sp&&w===2||K.KeyR||mouse&2||I.rktT;I.hf=sp&&w===3||K.KeyF||I.hfT;if(I.pause){I.pause=0;pause(true);}};
  I.press=(k,v)=>{if(k==='slow'||k==='quick'){if(v)shift(k==='slow'?-1:1);return;}I[k==='rkt'||k==='hf'?k+'T':k]=v;};   // touch presses, kept apart from the names the weapons read
  // ---------- every frame ----------
  const deckFloor=()=>{for(const d of decks)if(Math.abs(S.p.x-d.x)<d.s/2+.5&&Math.abs(S.p.z-d.z)<d.s/2+.5&&S.p.y>d.y-2&&S.p.y<d.y+1.95){S.p.y=d.y+1.95;if(S.vy<0)S.vy=0;}if(Math.abs(S.p.x-crew.SPARKS.x)<9&&Math.abs(S.p.z-crew.SPARKS.z)<9&&S.p.y>roofB.h-1&&S.p.y<roofB.h+1.95){S.p.y=roofB.h+1.95;if(S.vy<0)S.vy=0;}};
  // each control is taught once, at the moment it is needed, and goes away when it has been used
  const L1={};let touchy=false;const teach=dt=>{touchy=document.body.classList.contains('touch');const s=G.sel,u=S.in;const step=(k,when,did,key,txt,tk)=>{if((L1[k]||0)>=1)return false;if(did)L1[k]=(L1[k]||0)+dt*(k==='gun'?1.6:k==='fly'?.8:9);if(!when)return false;hud.prompt(touchy?tk||key:key,txt);return true;};
    const hv=G.hoistOn&&S.p.y-SC.c.y,up=G.mark&&G.hoistOn&&hv<5;
    if(!(step('gun',s&&s.k!=='lamp',I.fire,'SPACE','FIRE THE GUN','GUN')||step('hf',s&&s.k==='heli'&&G.lock>=1&&G.hf>0,I.hf,'F','LOCKED. FIRE A MISSILE','HF')||step('rk',L1.gun>=1&&s&&(s.k==='heli'&&G.ph>1||s.k==='truck')&&s.d<130&&G.rk>0&&!van,I.rkt,'R','FIRE ROCKETS','RKT')||step('fly',G.ph===0&&G.run>1&&!G.hoistOn,u.turn,'\u25C0 \u25B6','TURN','STICK')||step('alt0',G.ph===0&&G.run>1&&!G.hoistOn&&L1.fly>=1,u.lift,'\u25B2 \u25BC','UP AND DOWN','STICK')||step('alt',up||G.hoistOn&&hv>(FOOT.hi),u.lift,up?'\u25B2':'\u25BC',up?'GO UP':'GO DOWN',up?'▲':'▼')))hud.prompt('');};
  const sm=t=>t*t*(3-2*t);let bumpT=0,flareT=0,snT=0;
  function update(dt){if(!dt||SHOT&&G.mode==='menu'){if(SHOT)S.off=false;fx.update(dt);return;}
    G.t+=dt;deckFloor();H.g.updateMatrixWorld();fwd.set(-Math.sin(S.yaw),0,-Math.cos(S.yaw));if(dt>0){a1.subVectors(S.p,lastP).multiplyScalar(1/dt);if(a1.lengthSq()>14000)a1.set(0,0,0);pv.lerp(a1,Math.min(1,dt*9));lastP.copy(S.p);}
    const M=G.mode,play=M==='play';beams.begin();figs.begin();vans.begin();
    if(M==='menu'){const f=S.free,k=Math.PI-.62+Math.sin(G.t*.11)*.2-.55;f[0][0]=START.x+Math.sin(k+.55)*22;f[0][1]=START.y+1+Math.sin(G.t*.09)*1.6;f[0][2]=START.z+Math.cos(k+.55)*22;const r=innerWidth>innerHeight*1.2?7.6:0;f[1][0]=START.x-Math.cos(k+.55)*r;f[1][1]=START.y+.5;f[1][2]=START.z+Math.sin(k+.55)*r;}
    if(play){G.run+=dt;G.quiet+=dt;for(let i=0;i<Q.length;i++)if(Q[i].t<=G.t){const q=Q.splice(i--,1)[0];if(q.ph===G.ph&&q.d===G.downs)q.f();}}
    // enemies
    for(let i=0;i<G.foes.length;i++){const e=G.foes[i];if(e.gone){G.foes.splice(i--,1);continue;}e.t+=dt;e.d=e.p.distanceTo(S.p);e.visT-=dt;if(e.visT<=0){e.visT=.18;e.vis=e.d<270&&los(S.p,a1.copy(e.p).setY(e.p.y+(e.k==='truck'||e.k==='van'?1.2:0)));}if(e.k==='heli')flyShip(e,dt);else if(e.k!=='lamp')driveTruck(e,dt);
      if(e.k==='truck'||e.k==='van'){vans.add(e.p.x,0,e.p.z,e.yaw,e.wreck!==undefined?.06:0);if(e.k==='truck'&&e.wreck===undefined){const y=e.aimYaw||0;figs.add(e.p.x+Math.sin(y)*.35,1.12,e.p.z+Math.cos(y)*.35,y,'gun',G.t,BAD);vans.gun(e.p.x-Math.sin(y)*.35,2.58,e.p.z-Math.cos(y)*.35,y,e.aimP||0);}}
      if(e.st==='aim'){a1.copy(e.p);if(e.k==='truck')a1.y=2.8;else{a1.x-=Math.sin(e.yaw)*3.6;a1.z-=Math.cos(e.yaw)*3.6;a1.y-=.9;}if(Math.sin(G.t*40)>0)fx.muzzle(a1,a2.set(0,0,0));}}
    if(play){pick(dt);weapons(dt);
      const p=PH[G.ph],m=p.m();if(p.tick(dt))next();else if(!G.hoistOn&&G.hoist<=0&&!m)calm(dt);if(G.mode==='play')teach(dt);else hud.prompt('');if(m&&Math.hypot(m.x-S.p.x,m.z-S.p.z)>45)calm(dt);
      if(S.bump>13&&G.t>bumpT){bumpT=G.t+.8;hurt(S.bump*.16,true);G.bumps++;quip('bump',25,[['DUSTY','That was a building!'],['BULL','You are paying for that one.']]);}S.bump=0;
      if(G.rescued.has('ROSIE')&&G.quiet>4)G.hp=Math.min(100,G.hp+2.2*dt);
      if(G.mode==='play'){const q=PH[G.ph],mk=q.m(),d=mk?Math.round(Math.hypot(mk.x-S.p.x,mk.z-S.p.z)):0;if(mk)mk.d=d;G.mark=mk;hud.obj('FRIEND '+(q.L+1)+' OF 5',typeof q.t==='function'?q.t():q.t,'',q.h());if(G.helpT&&G.t>G.helpT){G.helpT=0;hud.help(false);}}}
    else{weapons(dt);G.mark=null;hud.prompt('');}
    rig.mark(play&&G.mark&&G.mark.r?G.mark:null,G.t,G.mark?G.mark.r:1,G.mark?G.mark.d||0:0);boltTick(dt);
    if(M==='down'){G.dt+=dt;if(G.dt<.9&&Math.random()<dt*20)fx.explode(a1.copy(S.p).add(a2.set(rnd(-4,4),rnd(-2,3),rnd(-4,4))),6);if(G.dt>.8&&!G.bl){G.bl=1;hud.black(true,'YOU ARE DOWN',has('DUSTY')?'DUSTY got her down in one piece. Go again.':'Zama has a spare aircraft. Go.');}if(G.dt>2.5&&G.bl===1){G.bl=2;revive();}}else if(G.bl===2){G.bl=0;hud.black(false);}
    // friends: whoever is not yet found waves; whoever is home is on the roof, doing something useful
    const ids=['DUSTY','SPARKS','BULL','ROSIE','DOC'],cur=G.ph>=0?PH[G.ph].id:'';for(let i=0;i<5;i++){const id=ids[i],c=crew[id],s=id==='ROSIE'?.93:1;if(G.rescued.has(id)){if(i===0&&M!=='end')continue;const q=homeAt(i);let hx=HOME.x+q[0],hz=HOME.z+q[1];if(M==='end'){const f=sm(clamp((fin-.5-i*.25)/2.4,0,1)),o=(i-2)*1.35;if(i===4){hx=HOME.x;hz=HOME.z;}hx+=(HOME.x+Math.sin(EA)*6.2+Math.cos(EA)*o-hx)*f;hz+=(HOME.z+Math.cos(EA)*6.2-Math.sin(EA)*o-hz)*f;}let ry=Math.atan2(hx-S.p.x,hz-S.p.z),pose=S.p.distanceTo(a1.set(hx,HOME.y,hz))<70?'wave1':'stand';if(M==='end'){pose=fin<3+i*.2?'stand':i%2?'wave':'wave1';ry=EA+Math.PI;}if(id==='SPARKS'&&M!=='end'){ry=G.fgun&&G.fgun.hp>0?Math.atan2(hx-G.fgun.p.x,hz-G.fgun.p.z):ry;figs.add(hx+Math.sin(ry)*.45,HOME.y,hz+Math.cos(ry)*.45,ry,'gun',G.t,FR,s,id);vans.gun(GUN.x,GUN.y,GUN.z,ry,G.fgun&&G.fgun.hp>0?Math.atan2(G.fgun.p.y-GUN.y,Math.hypot(G.fgun.p.x-GUN.x,G.fgun.p.z-GUN.z)):.1);continue;}figs.add(hx,HOME.y,hz,ry,pose,G.t+i,FR,s,id);}
      else if(fig.on&&PH[G.ph]&&(id===({alley:'DUSTY',roof:'SPARKS',lights:'BULL',street:'ROSIE',doc:'DOC'})[cur])){figs.add(fig.p.x,fig.p.y,fig.p.z,Math.atan2(fig.p.x-cam.position.x,fig.p.z-cam.position.z),fig.pose,G.t,FR,s,id);if(fig.pose==='wave'){flareT-=dt;if(flareT<=0){flareT=.12;fx.smoke(a1.set(c.x+1.6,c.y+.3,c.z+1),1.3,[.55,.07,.05]);}}}
      else if(play&&cur==='dragon'&&id==='DOC')figs.add(c.x,c.y,c.z,G.t*.2,'stand',G.t,FR,s,id);}
    if(cur==='shop'||cur==='lights')figs.add(SHOP.x+SHOP.s/2-1,SHOP.y,SHOP.z+SHOP.s/2-1,Math.atan2(SHOP.x+5-S.p.x,SHOP.z+5-S.p.z),'wave1',G.t,CIV,.95);
    props.base.visible=G.rescued.has('SPARKS');props.lamp.visible=G.rescued.has('BULL');
    if(play&&G.rescued.has('SPARKS'))friendGun(GUN,dt,3.2,230);
    if(G.rescued.has('BULL')&&(play||M==='end')){snT-=dt;if(snT<=0){snT=.4;let e=null,b=460;for(const o of G.foes){if(o.k==='lamp'||o.gone||o.hp<=0)continue;const d=o.p.distanceTo(LAMP)-(o.boss?200:0);if(d<b){b=d;e=o;}o.lit=false;}if(e&&los(LAMP,e.p))e.lit=true;G.lampE=e;}const e=G.lampE&&G.lampE.hp>0&&!G.lampE.gone?G.lampE:null;if(e)a1.copy(e.p);else a1.set(LAMP.x-140,LAMP.y+150,LAMP.z-90);G.lampAim=G.lampAim||a1.clone();G.lampAim.lerp(a1,Math.min(1,dt*3));props.lamp.lookAt(a2.copy(LAMP).multiplyScalar(2).sub(G.lampAim));a2.subVectors(G.lampAim,LAMP);const l=a2.length();a3.copy(LAMP).addScaledVector(a2,(l+30)/l);beams.add(LAMP,a3,Math.max(4,l*.035),e?WHT:WARM,false);}
    if(M==='intro'){G.it+=dt;const k=Math.min(1,G.it/7.2),q=1-Math.pow(1-k,2.4);S.p.set(START.x,150+(START.y-150)*q,345+(START.z-345)*q);S.yaw=(1-sm(k))*-.5;S.pitch=-.2+.26*Math.max(0,k-.6)*(1-k)*6;S.roll=(1-k)*.25;pose(dt);if(G.it>.7)hud.cap('TOKYO, 24 NOVEMBER 1989\n1741 HOURS');if(k>=1)enter();}
    else if(M==='down'||M==='end'){pose(dt);}
    if(M==='end'){fin+=dt;flareT-=dt;if(flareT<=0){flareT=.25;for(const s of [-1,1])fx.smoke(a1.set(HOME.x+s*7.6,HOME.y+.3,HOME.z),1.6,[.6,.16,.08]);}if(fin>9.5&&!G.done){G.done=true;best=Math.max(best,G.score);try{localStorage.setItem('onit-best',best);}catch(e){}hud.mode('menu');hud.radio();hud.medal({name,score:G.score,time:clock(G.run),kills:G.kills,downs:G.downs},()=>{G.done=false;menu(true);});}}
    beams.end();figs.end();vans.end();fx.update(dt);if(M!=='menu'&&M!=='end'||rNow||RQ.length)radioTick();
    G.hitT-=dt;G.flash=Math.max(0,G.flash-dt*1.4);S.shake=Math.max(0,S.shake-dt*1.8);if(play)hud.vitals(G.hp,G.rk,G.hf,G.score);hud.hurt(Math.max(G.flash,G.hp<30&&play?.35+.15*Math.sin(G.t*6):0));
    const s=au.ST;s.menu=M==='menu'||M==='end';s.down=M==='down';s.cockpit=S.cockpit;s.roll=S.roll;s.thr=S.in.thr;s.alt=S.p.y;s.speed=pv.length();s.mood=M==='down'?'':M==='menu'?'menu':!play?'fly':cur==='dragon'?'finale':cur==='chase'?'clock':G.foes.some(e=>e.hp>0&&!e.leave&&e.k!=='lamp'&&e.k!=='van'&&e.d<190)?'fight':cur==='lights'?'quiet':'fly';
    input(dt);}
  const pose=dt=>{H.g.position.copy(S.p);H.g.rotation.set(S.pitch,S.yaw,S.roll,'YXZ');if(H.rot)H.rot.rotation.y+=31*dt;if(H.tr)H.tr.rotation.x+=60*dt;if(G.mode==='down'&&G.dt>.12)hideShip(true);};
  // ---------- camera extras: descent, homecoming, cockpit, shake; then the HUD on the final camera ----------
  const body=H.g.children.filter(o=>{let l=false;o.traverse(c=>{if(c.isLight)l=true;});return !l&&!(o.isObject3D&&o.type==='Object3D');});let inPit=false,hid=false;const hideShip=on=>{if(hid===on)return;hid=on;for(const o of body)o.visible=!on;};   // meshes only: hiding a lamp would rebuild every shader
  S.view=(cam,dt)=>{const M=G.mode;if(M!=='down')hideShip(inPit);
    if(M==='intro'){const k=Math.min(1,G.it/7.2),b=sm(clamp((k-.45)/.55,0,1)),A=2.35*(1-b),r=21-4*b;a1.set(S.p.x+Math.sin(S.yaw+A)*r,S.p.y+2+3.1*b+4*Math.sin(k*3.1),S.p.z+Math.cos(S.yaw+A)*r);cam.position.copy(a1);cam.up.set(0,1,0);a2.copy(S.p).addScaledVector(a3.set(-Math.sin(S.yaw),0,-Math.cos(S.yaw)),9*b);a2.y+=1.1*b;cam.lookAt(a2);S.cam.copy(a1);S.look.copy(a2);cam.fov=48+9*b;cam.updateProjectionMatrix();}
    else if(M==='end'){const a=EA+.34-fin*.035,r=22-Math.min(7.5,fin*.85);cam.position.set(HOME.x+Math.sin(a)*r,HOME.y+4.6-Math.min(2.1,fin*.24),HOME.z+Math.cos(a)*r);cam.up.set(0,1,0);cam.lookAt(HOME.x,HOME.y+1.9,HOME.z);if(cam.fov!==42){cam.fov=42;cam.updateProjectionMatrix();}}
    else if(M==='down'){a1.copy(S.p);a1.y+=1;cam.position.y+=dt*4;cam.lookAt(a1);}
    const cp=S.cockpit&&M==='play'&&!S.free;if(cp!==inPit){inPit=cp;hideShip(cp);pit.g.visible=cp;document.body.classList.toggle('pit',cp);}
    if(cp){H.g.updateMatrixWorld();pit.g.position.copy(H.g.position);pit.g.quaternion.copy(H.g.quaternion);pit.update(G,S);cam.position.set(0,1.02,-1.75).applyMatrix4(H.g.matrixWorld);cam.quaternion.copy(H.g.quaternion);cam.rotateX(-.07-SC.k*.45);if(cam.fov!==68){cam.fov=68;cam.updateProjectionMatrix();}}
    if(SC.k>.01&&M==='play'&&!cp&&!S.free){const k=SC.k,h=clamp(S.p.y-SC.c.y,0,40);a1.set(S.p.x+Math.sin(SC.a1)*SC.R1,S.p.y+SC.u1,S.p.z+Math.cos(SC.a1)*SC.R1);const t=top(a1.x,a1.z,1.5)+2.2;if(a1.y<t)a1.y=t;cam.position.lerp(a1,sm(Math.min(1,k*1.5)));a2.copy(S.p);a2.y-=1+h*.4;a3.copy(S.look).lerp(a2,Math.min(1,k*1.5));cam.up.set(0,1,0);cam.lookAt(a3);}
    if(S.shake>.01){const s=S.shake*S.shake*(cp?.12:.5);cam.position.x+=rnd(-s,s);cam.position.y+=rnd(-s,s);cam.position.z+=rnd(-s,s);cam.rotateZ(rnd(-s,s)*.03);}
    cam.updateMatrixWorld();if(M==='play')hud.frame(cam,G);};
  if(!SHOT)menu(false);
  // public hooks for play.js and the screenshot tool
  return{update,G,I,PH,taught:L1,start,menu,pause,heard,top,los,HOME,SHOP,TOWER,crew,FOOT,get mode(){return G.mode;},get phase(){return G.ph>=0?PH[G.ph].id:'';},get boss(){return boss;},get van(){return van;},LG,hurt,spotted,
    jump(id){const i=PH.findIndex(p=>p.id===id);reset();G.mode='play';S.off=false;S.free=null;hud.mode('play');hud.brief(false);hud.help(false);['DUSTY','SPARKS','BULL','ROSIE'].forEach((c,k)=>{if(PH[i].L>k)G.rescued.add(c);});if(PH[i].id==='street'){PH[i-1].on(true);for(const e of G.foes)if(e.k==='truck')free(e);van.hp=0;van.stop=true;van.sp=0;van.s=150;route(van.s,van.p);crew.ROSIE.x=van.p.x+2.4;crew.ROSIE.z=van.p.z;}place(PH[i].from());begin(i,true);if(['padS','padB','padR','home'].includes(id))G.aboard={padS:'SPARKS',padB:'BULL',padR:'ROSIE',home:'DOC'}[id];}};
}
