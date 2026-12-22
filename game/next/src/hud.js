// Everything on the glass and on paper: flight HUD, radio lines, the Army memo, the medal, pause, touch controls.
// DOM only; each value is written only when it changes.
import * as T from 'three';import {CREW} from './crew.js';
const art=p=>window.__ASSETS&&window.__ASSETS[p]||p;
// portraits: one strip of square prints, crew in silver, the people of the city in colour
export const FACES=['DUSTY','SPARKS','BULL','ROSIE','DOC','GENZO','KEN','MINA','SAYO','KURODA','ONIZUKA'];
const facePos=id=>FACES.indexOf(id)*100/(FACES.length-1)+'% 0';
export const face=id=>`<i class="face" style="background-position:${facePos(id)}"></i>`;
for(const [n,p] of [['--faces','assets/faces.webp'],['--stamps','assets/stamps.webp']])document.documentElement.style.setProperty(n,`url("${new URL(art(p),location.href).href}")`);
const $=i=>document.getElementById(i),q=(e,s)=>e.querySelector(s);
export function createHUD(){
  const last=new Map(),set=(e,k,v)=>{let m=last.get(e);if(!m)last.set(e,m={});if(m[k]===v)return;m[k]=v;if(k==='text')e.textContent=v;else if(k==='cls')e.className=v;else e.style[k]=v;};
  const hud=$('hud'),mk=(c,h)=>{const d=document.createElement('div');d.className=c;d.innerHTML=h||'';hud.appendChild(d);return d;};
  const ret=document.createElement('div');ret.id='ret';ret.innerHTML='<svg width="46" height="46" fill="none" stroke="#f1ede2" stroke-width="1.6" opacity=".85"><path d="M23 4v9M23 33v9M4 23h9M33 23h9"/><circle cx="23" cy="23" r="1.4" fill="#f1ede2" stroke="none"/></svg>';hud.appendChild(ret);
  const mark=mk('mk','<svg width="18" height="18" fill="rgba(255,180,58,.25)" stroke="currentColor" stroke-width="1.8"><path d="M9 1.5 16.5 9 9 16.5 1.5 9z"/></svg><span></span><svg class="ar" width="54" height="54" viewBox="-27 -27 54 54" style="left:-27px;top:-27px;display:none"><path d="M22 0-9-17-2 0-9 17z" fill="#ffb43a" stroke="#14100a" stroke-width="2"/></svg>'),mkA=q(mark,'.ar'),mkT=q(mark,'span'),mkS=q(mark,'svg');
  const br=[0,1,2,3,4].map(()=>{const d=mk('br','<u></u><s></s><span></span>');return{d,s:q(d,'s'),t:q(d,'span')};}),lk=mk('br lk','<u></u>'),th=[0,1,2,3].map(()=>mk('th'));
  const O=$('obj'),oN=q(O,'small'),oT=q(O,'b'),oD=q(O,'em'),oH=q(O,'i'),hl=q($('st'),'.hl'),hu=q(hl,'u'),ho=$('ho'),hoT=q(ho,'b'),hoU=q(ho,'u'),msg=$('msg'),rad=$('rad'),rI=q(rad,'.face'),rT=q(rad,'span'),scB=q($('sc'),'b'),hurt=$('hurt'),blk=$('blk'),body=document.body.classList;
  const v=new T.Vector3();let msgT=0,W=innerWidth,H=innerHeight;addEventListener('resize',()=>{W=innerWidth;H=innerHeight;});
  // world point to screen; behind the camera is flagged and mirrored so an edge marker still points the right way
  const P={x:0,y:0,on:false,back:false},proj=(cam,x,y,z)=>{v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);P.back=v.z>-.1;const f=1/Math.tan(cam.fov*Math.PI/360),d=Math.max(.1,Math.abs(v.z));P.x=(v.x*f/cam.aspect/d*.5+.5)*W;P.y=(.5-v.y*f/d*.5)*H;if(P.back)P.y=H*2;P.on=!P.back&&P.x>0&&P.x<W&&P.y>0&&P.y<H;return P;};
  const at=(e,x,y,r)=>set(e,'transform',`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${r===undefined?'':` rotate(${r.toFixed(2)}rad)`}`),show=(e,on)=>set(e,'display',on?'':'none');
  const api={proj,W:()=>W,
    mode(m){body.toggle('fly',m==='play');body.toggle('cine',m==='cine');},
    cap(t){set($('cap'),'text',t);},
    obj(n,t,d,h){set(oN,'text',n);set(oT,'text',t);set(oD,'text',d);set(oH,'text',h);},
    vitals(hp,rk,hf,score){set(hu,'transform',`scaleX(${Math.max(0,hp/100).toFixed(2)})`);set(hl,'cls',hp<32?'hl lo':'hl');set($('w1'),'text',rk);set($('w2'),'text',hf);set($('w1').parentNode,'cls',rk?'':'mt');set($('w2').parentNode,'cls',hf?'':'mt');set(scB,'text',score.toLocaleString('en-US'));},
    hurt(k){set(hurt,'opacity',k.toFixed(2));},help(on){set($('help'),'opacity',on?1:0);},
    hoist(on,t,k,bad){show(ho,on);if(!on)return;set(hoT,'text',t);set(ho,'cls',bad?'bad':'');set(hoU,'transform',`scaleX(${k.toFixed(2)})`);},
    prompt(k,t){const e=$('kp');if(!k){set(e,'display','none');return;}set(e,'display','');set(e.firstChild,'text',k);set(e.lastChild,'text',t);},
    msg(t,c,now){set(msg,'text',t);set(msg,'color',c||'');set(msg,'cls','on');msgT=now+2.4;},
    radio(who,text){if(!text){set(rad,'cls','');return;}const c=FACES.includes(who);rI.className=c?'face':'face no';if(c)rI.style.backgroundPosition=facePos(who);rT.innerHTML='<b></b>';rT.firstChild.textContent=who;rT.append(text);set(rad,'cls','on');},
    black(on,a,b){if(on){blk.firstChild.textContent=a;blk.lastChild.textContent=b;}set(blk,'cls',on?'on':'');},
    // per frame: marker, enemy brackets, threat arrows, reticle
    frame(cam,g){if(msgT&&g.t>msgT){msgT=0;set(msg,'cls','');}
      const m=g.mark||g.dest;show(mark,!!m);if(m){proj(cam,m.x,m.y+2.6,m.z);let x=P.x,y=P.y;const M=54,edge=P.back||x<M||x>W-M||y<M+50||y>H-138;if(edge){let dx=x-W/2,dy=y-H/2;if(P.back){dy=Math.abs(dx)<1?H:Math.abs(dy)*.5;dx=v.x>0?W:-W;}const k=Math.min((W/2-M)/Math.max(1,Math.abs(dx)),(H/2-(dy<0?100:138))/Math.max(1,Math.abs(dy)));x=W/2+dx*k;y=H/2+dy*k;if(W>900&&(x<240||x>W-240))y=Math.min(y,H-(x<240?330:210));set(mkA,'transform',`rotate(${Math.atan2(y-H/2,x-W/2).toFixed(2)}rad)`);}at(mark,x,y);show(mkA,edge);show(mkS,!edge);set(mkT,'text',m.d+' m');set(mkT,'top',edge?'28px':'12px');set(mkT,'left',x>W-110?'-112px':x<110?'-8px':'-60px');set(mkT,'textAlign',x>W-110?'right':x<110?'left':'center');}
      let n=0,k=0;for(const e of g.foes){if(e.hp<=0||e.gone||e.k==='van'&&e.hold)continue;proj(cam,e.p.x,e.p.y,e.p.z);const d=e.d;if(P.on&&d<330&&n<br.length){const b=br[n++],s=Math.max(20,Math.min(130,e.size*H/d*.8));show(b.d,true);set(b.d,'cls','br'+(e.st==='aim'?' aim':e===g.sel?' sel':''));set(b.d,'width',s.toFixed(0)+'px');set(b.d,'height',s.toFixed(0)+'px');at(b.d,P.x-s/2,P.y-s/2);set(b.s,'transform',`scaleX(${(e.hp/e.max).toFixed(2)})`);set(b.t,'text',e.st==='aim'?'BREAK':e.name||'');}
        else if(!P.on&&d<260&&k<th.length){const a=g.bearing(e);const r=Math.min(W,H)*.2,t=th[k++];show(t,true);set(t,'cls',e.st==='aim'?'th aim':'th');at(t,W/2+Math.sin(a)*r,H*.46-Math.cos(a)*r,a);}}
      for(;n<br.length;n++)show(br[n].d,false);for(;k<th.length;k++)show(th[k],false);
      const L=g.lock>0&&g.sel;show(lk,!!L);if(L){proj(cam,L.p.x,L.p.y,L.p.z);if(P.on){const s=26+(1-g.lock)*90;set(lk,'width',s.toFixed(0)+'px');set(lk,'height',s.toFixed(0)+'px');at(lk,P.x-s/2,P.y-s/2);set(lk,'color',g.lock>=1?'#ff4a3c':'');}else show(lk,false);}
      show(ret,!g.noRet);proj(cam,g.aim.x,g.aim.y,g.aim.z);at(ret,P.x,P.y);set(ret,'cls',g.hitT>0?'hit':'');}};
  api.weapon=n=>{document.querySelectorAll('#wp>div').forEach((d,i)=>d.classList.toggle('on',i===n-1));};api.weapon(1);
  api.gear=n=>document.querySelectorAll('#gr u').forEach((d,i)=>d.classList.toggle('on',i<n));api.gear(3);
  // ---------- the memo ----------
  // The folder, prints, clips, lighter and the red streamer are one Cycles still (assets/brief.webp, 9.06 x 10.2 units); live parts sit on it in the same units.
  const B=document.createElement('div');B.id='brief';B.innerHTML=`<div class="bf"><img class="bf-art" src="${art('assets/brief.webp')}" alt="One Night in Tokyo. Personnel recovery file, RAVEN 2-1. Five of our own went down over Tokyo today. Black Dragon gunmen are hunting them. Recovery is on hold until morning. You are not waiting. Leave no one behind.">
    ${CREW.map((c,i)=>`<u class="bf-st" style="--i:${i};--r:${[-13,-8,-15,-9,-12][i]}deg"></u>`).join('')}
    <div class="bf-keys"><kbd>&#9664; &#9654;</kbd> turn &nbsp;<kbd>&#9650; &#9660;</kbd> up, down up, down &nbsp;<kbd>X</kbd> slower &nbsp;<kbd>Z</kbd> faster<br>nbsp;<kbd>X Z</kbd> slower, faster<br><kbd>1 to 5</kbd> weapon &nbsp;<kbd>SPACE</kbd> fire &nbsp;<kbd>C</kbd> view</div>
    <label class="bf-call"><span>PILOT IN COMMAND</span><input id="pName" maxlength="10" placeholder="CALLSIGN" autocomplete="off" spellcheck="false"></label><div class="bf-meta" id="ovStats"></div>
    <button id="startBtn"><span>TAKE OFF</span></button></div>`;if(!window.__shot)document.body.appendChild(B);
  api.brief=(on,stats,home)=>{B.classList.toggle('off',!on);if(stats!==undefined&&B.isConnected){$('ovStats').innerHTML=stats;B.querySelectorAll('.bf-st').forEach(e=>{e.classList.toggle('home',!!home);e.setAttribute('aria-label',home?'home':'missing in action');});q($('startBtn'),'span').textContent=home?'FLY AGAIN':'TAKE OFF';}};
  // ---------- the Distinguished Flying Cross ----------
  api.medal=(o,done)=>{const m=document.createElement('div');m.id='medal';m.innerHTML=`<div class="md-card"><img class="bf-art" src="${art('assets/cert.webp')}" alt="The Distinguished Flying Cross"><div class="md-body"><div class="md-cite">is awarded to <b></b>, Company B, 1-101st Aviation, for heroism in aerial flight over Tokyo, Japan, on the night of 24 November 1989. Without orders, alone and under fire, this pilot brought home all five members of RAVEN 2-1${o.downs?', and went back in after being shot down':' without the loss of an aircraft'}.</div>
    <div class="md-crew">${CREW.map(c=>`<span>${face(c.id)}${c.id}</span>`).join('')}</div>
    <div class="md-stats">SCORE <b>${o.score.toLocaleString('en-US')}</b> &nbsp;TIME <b>${o.time}</b> &nbsp;GUNSHIPS <b>${o.kills}</b> &nbsp;SHOT DOWN <b>${o.downs}</b></div><button id="mdClose">CONTINUE</button></div></div>`;q(m,'.md-cite b').textContent='CW2 '+o.name;document.body.appendChild(m);
    $('mdClose').onclick=()=>{m.remove();done();};};
  window.__hud=api;return api;}
export function createTouch(I){const tc=$('tc'),sz=$('sz'),sb=$('sb'),sk=$('sk');const on=()=>document.body.classList.add('touch');if(matchMedia('(pointer:coarse)').matches)on();addEventListener('touchstart',on,{passive:true,once:true});
  let id=null,cx=0,cy=0;const mv=e=>{let x=(e.clientX-cx)/46,y=(e.clientY-cy)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}I.tx=Math.abs(x)<.12?0:x;I.ty=Math.abs(y)<.12?0:y;sk.style.transform=`translate(${x*40}px,${y*40}px)`;};
  sz.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;sz.setPointerCapture(id);const r=sz.getBoundingClientRect();cx=e.clientX;cy=e.clientY;sb.style.left=cx-r.left+'px';sb.style.bottom=r.bottom-cy-56+'px';sb.style.margin='0 -56px';mv(e);});sz.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});const up=e=>{if(e.pointerId===id){id=null;I.tx=I.ty=0;sk.style.transform='';}};sz.addEventListener('pointerup',up);sz.addEventListener('pointercancel',up);
  for(const [k,t,r,b,c] of [['gun','GUN',22,30,'g'],['rkt','RKT',112,24,''],['hf','HF',104,92,''],['up','▲',22,196,''],['dn','▼',22,130,''],['fast','FAST',172,24,''],['slow','−',182,92,''],['quick','+',182,154,''],['pause','II',14,0,'p']]){const d=document.createElement('div');d.className='tb '+c;d.textContent=t;d.style.right=r+'px';if(k==='pause'){d.style.cssText='right:14px;top:62px;width:38px;height:38px;border-radius:4px';}else d.style.bottom=b+'px';const s=v=>e=>{e.preventDefault();I.press(k,v);d.classList.toggle('dn',!!v);};d.addEventListener('pointerdown',s(1));for(const n of ['pointerup','pointercancel','pointerleave'])d.addEventListener(n,s(0));tc.appendChild(d);}}
