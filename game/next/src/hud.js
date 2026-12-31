// Everything on the glass and on paper: flight HUD, radio lines, the Army memo, the medal, pause, touch controls.
// DOM only; each value is written only when it changes.
import * as T from 'three';import {CREW} from './crew.js';import {createKit} from './kneeboard.js';import {createMission} from './mission.js';
const art=p=>window.__ASSETS&&window.__ASSETS[p]||p;
// portraits: one strip of square prints, crew in silver, the people of the city in colour
export const FACES=['DUSTY','SPARKS','BULL','ROSIE','DOC','GENZO','KEN','MINA','SAYO','KURODA','ONIZUKA'];
export const facePos=id=>FACES.indexOf(id)*100/(FACES.length-1)+'% 0';
export const face=id=>`<i class="face" style="background-position:${facePos(id)}"></i>`;
for(const [n,p] of [['--faces','assets/faces.webp']])document.documentElement.style.setProperty(n,`url("${new URL(art(p),location.href).href}")`);
const $=i=>document.getElementById(i),q=(e,s)=>e.querySelector(s);
export function createHUD(){
  const last=new Map(),set=(e,k,v)=>{let m=last.get(e);if(!m)last.set(e,m={});if(m[k]===v)return;m[k]=v;if(k==='text')e.textContent=v;else if(k==='cls')e.className=v;else e.style[k]=v;};
  const hud=$('hud'),mk=(c,h)=>{const d=document.createElement('div');d.className=c;d.innerHTML=h||'';hud.appendChild(d);return d;};
  const hurt=$('hurt'),blk=$('blk'),body=document.body.classList;
  const kit=createKit(hud),panel=createMission(hud);let fin=false;const v=new T.Vector3();let W=innerWidth,H=innerHeight;addEventListener('resize',()=>{W=innerWidth;H=innerHeight;});
  // world point to screen; behind the camera is flagged and mirrored so an edge marker still points the right way
  const P={x:0,y:0,on:false,back:false},proj=(cam,x,y,z)=>{v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);P.back=v.z>-.1;const f=1/Math.tan(cam.fov*Math.PI/360),d=Math.max(.1,Math.abs(v.z));P.x=(v.x*f/cam.aspect/d*.5+.5)*W;P.y=(.5-v.y*f/d*.5)*H;if(P.back)P.y=H*2;P.on=!P.back&&P.x>0&&P.x<W&&P.y>0&&P.y<H;return P;};
  const api={proj,W:()=>W,
    mode(m){if(m!=='play')panel.clear();body.toggle('fly',m==='play');body.toggle('cine',m==='cine');},
    gifts(L){panel.gifts(L);},
    cap(t){set($('cap'),'text',t);},
    // the present step, written last in every tick: hover orders and keys to press come first, then the objective
    obj(o){kit.sync();panel.show(o,fin);fin=false;},done(){fin=true;},panel,
    vitals(hp,rk,hf,score,kills,msl){kit.vitals(hp,score,kills||0);},air(kmh,m,yaw){kit.air(kmh,m,yaw);},
    hurt(k){set(hurt,'opacity',k.toFixed(2));},help(){},
    hoist(on,t,k,bad){const h=kit.ho;h.on=!!on;if(on){h.t=t;h.k=k;h.bad=bad;}},
    prompt(k,t){kit.pr.k=k||'';kit.pr.t=t||'';},
    msg(t,c,now){kit.msg(t,c);},
    radio(who,text){kit.radio(who,text);},
    black(on,a,b){if(on){blk.firstChild.textContent=a;blk.lastChild.textContent=b;}set(blk,'cls',on?'on':'');},
    // per frame: where the mark of the task stands, kept clear of the cards; sight.js draws it with everything else that aims
    way:{on:false,x:0,y:0,W:1,H:1,edge:false,a:0,d:0},
    frame(cam,g){const m=g.mark||g.dest,Y=api.way;Y.on=!!m;if(m){proj(cam,m.x,m.y+2.6,m.z);{const a=Math.atan2(v.x,-v.z),w=kit.way;w.s=Math.abs(a)>(w.s?.22:.38)?Math.sign(a):0;}let x=P.x,y=P.y;const Z=kit.k,dn=W>900||W>H,tc=body.contains('touch'),M=dn&&!tc?Math.max(54,92*Z):54,ML=dn?(tc?300:435)*Z:M,c=Math.abs(x-W/2)<305*Z,
      // the column at the left belongs to the order, the map and the rows: a mark that would lie there stands beside it and points the way
      lo=!dn?350*Z:c?(kit.mom.on?235:tc?190:126)*Z:M,hi=!dn?H-450:H-(c?190*Z:M),edge=P.back||x<ML||x>W-M||y<lo||y>hi;if(edge){let dx=x-W/2,dy=y-H/2;if(P.back){dy=Math.abs(dx)<1?H:Math.abs(dy)*.5;dx=v.x>0?W:-W;}const k=Math.min((W/2-M)/Math.max(1,Math.abs(dx)),(H/2-M)/Math.max(1,Math.abs(dy)),1);Y.a=Math.atan2(dy,dx);x=Math.max(ML,W/2+dx*k);y=Math.max(lo,Math.min(hi,H/2+dy*k));}Y.x=x;Y.y=y;Y.W=W;Y.H=H;Y.edge=edge;Y.d=m.d;}}};
  api.weapon=()=>{};api.kit=kit;
  api.gear=n=>document.querySelectorAll('#gr u').forEach((d,i)=>d.classList.toggle('on',i<n));api.gear(3);
  // ---------- the start screen ----------
  // its markup stands in index.html: it is on the screen before this code runs
  const B=$('brief')||document.createElement('div');
  api.brief=(on,stats,home)=>{B.classList.toggle('off',!on);if(stats!==undefined&&B.isConnected&&!document.body.classList.contains('load')){$('ovStats').innerHTML=stats;B.querySelectorAll('.bf-st').forEach(e=>e.classList.toggle('home',!!home));q($('startBtn'),'span').textContent=home?'FLY AGAIN':'TAKE OFF';}};
  // ---------- the Distinguished Flying Cross ----------
  api.medal=(o,done)=>{const m=document.createElement('div');m.id='medal';m.innerHTML=`<div class="st"><img class="bf-art" src="${art('assets/start.webp')}" alt=""></div><div class="md-card"><h2>THE DISTINGUISHED<br>FLYING CROSS</h2><div class="md-body"><div class="md-cite">is awarded to <b></b>, Zama Aviation Detachment, for heroism in aerial flight over Tokyo, Japan, on the night of 24 November 1989. Without orders, alone and under fire, this pilot brought home all five members of RAVEN 2-1${o.downs?', and went back in after being shot down':' without the loss of an aircraft'}.</div>
    <div class="md-crew">${CREW.map(c=>`<span>${c.id}</span>`).join('')}</div>
    <div class="md-stats">SCORE <b>${o.score.toLocaleString('en-US')}</b> &nbsp;TIME <b>${o.time}</b> &nbsp;GUNSHIPS <b>${o.kills}</b> &nbsp;SHOT DOWN <b>${o.downs}</b></div><button id="mdClose">CONTINUE</button></div></div>`;q(m,'.md-cite b').textContent='CW2 '+o.name;document.body.appendChild(m);if(o.more)o.more(m);
    $('mdClose').onclick=()=>{m.remove();done();};};
  window.__hud=api;return api;}
export function createTouch(I){const tc=$('tc'),sz=$('sz'),sb=$('sb'),sk=$('sk');const on=()=>document.body.classList.add('touch');if(matchMedia('(pointer:coarse)').matches)on();addEventListener('touchstart',on,{passive:true,once:true});
  let id=null,cx=0,cy=0;const mv=e=>{let x=(e.clientX-cx)/46,y=(e.clientY-cy)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}I.tx=Math.abs(x)<.12?0:x;I.ty=Math.abs(y)<.12?0:y;sk.style.transform=`translate(${x*40}px,${y*40}px)`;};
  sz.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;sz.setPointerCapture(id);const r=sz.getBoundingClientRect();cx=e.clientX;cy=e.clientY;sb.style.left=cx-r.left+'px';sb.style.bottom=r.bottom-cy-56+'px';sb.style.margin='0 -56px';mv(e);});sz.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});const up=e=>{if(e.pointerId===id){id=null;I.tx=I.ty=0;sk.style.transform='';}};sz.addEventListener('pointerup',up);sz.addEventListener('pointercancel',up);
  for(const [k,t,r,b,c] of [['gun','GUN',22,30,'g'],['rkt','ROCKET',112,24,''],['hf','MISSILE',104,92,''],['up','▲',22,196,''],['dn','▼',22,130,''],['fast','FAST',172,24,''],['slow','−',182,92,''],['quick','+',182,154,''],['pause','II',14,0,'p']]){const d=document.createElement('div');d.className='tb '+c;d.textContent=t;d.style.right=r+'px';if(k==='pause'){d.style.cssText='right:14px;width:46px;height:46px;';}else d.style.bottom=b+'px';const s=v=>e=>{e.preventDefault();I.press(k,v);d.classList.toggle('dn',!!v);};d.addEventListener('pointerdown',s(1));for(const n of ['pointerup','pointercancel','pointerleave'])d.addEventListener(n,s(0));tc.appendChild(d);}}
