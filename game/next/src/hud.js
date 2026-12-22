// Everything on the glass and on paper: flight HUD, radio lines, the Army memo, the medal, pause, touch controls.
// DOM only; each value is written only when it changes.
import * as T from 'three';import {CREW,crewPhoto} from './crew.js';
const $=i=>document.getElementById(i),q=(e,s)=>e.querySelector(s);
export function createHUD(){
  const last=new Map(),set=(e,k,v)=>{let m=last.get(e);if(!m)last.set(e,m={});if(m[k]===v)return;m[k]=v;if(k==='text')e.textContent=v;else if(k==='cls')e.className=v;else e.style[k]=v;};
  const hud=$('hud'),mk=(c,h)=>{const d=document.createElement('div');d.className=c;d.innerHTML=h||'';hud.appendChild(d);return d;};
  const ret=document.createElement('div');ret.id='ret';ret.innerHTML='<svg width="46" height="46" fill="none" stroke="#f1ede2" stroke-width="1.6" opacity=".85"><path d="M23 4v9M23 33v9M4 23h9M33 23h9"/><circle cx="23" cy="23" r="1.4" fill="#f1ede2" stroke="none"/></svg>';hud.appendChild(ret);
  const mark=mk('mk','<svg width="18" height="18" fill="rgba(255,180,58,.25)" stroke="currentColor" stroke-width="1.8"><path d="M9 1.5 16.5 9 9 16.5 1.5 9z"/></svg><span></span>'),mkT=q(mark,'span'),mkS=q(mark,'svg');
  const br=[0,1,2,3,4].map(()=>{const d=mk('br','<u></u><s></s><span></span>');return{d,s:q(d,'s'),t:q(d,'span')};}),lk=mk('br lk','<u></u>'),th=[0,1,2,3].map(()=>mk('th'));
  const O=$('obj'),oN=q(O,'small'),oT=q(O,'b'),oD=q(O,'em'),oH=q(O,'i'),hl=q($('st'),'.hl'),hu=q(hl,'u'),ho=$('ho'),hoT=q(ho,'b'),hoU=q(ho,'u'),msg=$('msg'),rad=$('rad'),rI=q(rad,'img'),rT=q(rad,'span'),scB=q($('sc'),'b'),hurt=$('hurt'),blk=$('blk'),body=document.body.classList;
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
    radio(who,text){if(!text){set(rad,'cls','');return;}const c=CREW.find(k=>k.id===who);rI.className=c?'':'no';if(c)rI.src=crewPhoto(c);rT.innerHTML='<b></b>';rT.firstChild.textContent=who;rT.append(text);set(rad,'cls','on');},
    black(on,a,b){if(on){blk.firstChild.textContent=a;blk.lastChild.textContent=b;}set(blk,'cls',on?'on':'');},
    // per frame: marker, enemy brackets, threat arrows, reticle
    frame(cam,g){if(msgT&&g.t>msgT){msgT=0;set(msg,'cls','');}
      const m=g.mark;show(mark,!!m);if(m){proj(cam,m.x,m.y+2.6,m.z);let x=P.x,y=P.y;const M=54,edge=P.back||x<M||x>W-M||y<M+50||y>H-138;if(edge){let dx=x-W/2,dy=y-H/2;if(P.back){dy=Math.abs(dx)<1?H:Math.abs(dy)*.5;dx=v.x>0?W:-W;}const k=Math.min((W/2-M)/Math.max(1,Math.abs(dx)),(H/2-(dy<0?100:138))/Math.max(1,Math.abs(dy)));x=W/2+dx*k;y=H/2+dy*k;}at(mark,x,y);set(mkS,'opacity',edge?1:.9);set(mkT,'text',m.d+' m');set(mkT,'left',x>W-110?'-112px':x<110?'-8px':'-60px');set(mkT,'textAlign',x>W-110?'right':x<110?'left':'center');}
      let n=0,k=0;for(const e of g.foes){if(e.hp<=0||e.gone||e.k==='van'&&e.hold)continue;proj(cam,e.p.x,e.p.y,e.p.z);const d=e.d;if(P.on&&d<330&&n<br.length){const b=br[n++],s=Math.max(20,Math.min(130,e.size*H/d*.8));show(b.d,true);set(b.d,'cls','br'+(e.st==='aim'?' aim':e===g.sel?' sel':''));set(b.d,'width',s.toFixed(0)+'px');set(b.d,'height',s.toFixed(0)+'px');at(b.d,P.x-s/2,P.y-s/2);set(b.s,'transform',`scaleX(${(e.hp/e.max).toFixed(2)})`);set(b.t,'text',e.st==='aim'?'BREAK':e.name||'');}
        else if(!P.on&&d<260&&k<th.length){const a=g.bearing(e);const r=Math.min(W,H)*.2,t=th[k++];show(t,true);set(t,'cls',e.st==='aim'?'th aim':'th');at(t,W/2+Math.sin(a)*r,H*.46-Math.cos(a)*r,a);}}
      for(;n<br.length;n++)show(br[n].d,false);for(;k<th.length;k++)show(th[k],false);
      const L=g.lock>0&&g.sel;show(lk,!!L);if(L){proj(cam,L.p.x,L.p.y,L.p.z);if(P.on){const s=26+(1-g.lock)*90;set(lk,'width',s.toFixed(0)+'px');set(lk,'height',s.toFixed(0)+'px');at(lk,P.x-s/2,P.y-s/2);set(lk,'color',g.lock>=1?'#ff4a3c':'');}else show(lk,false);}
      show(ret,!g.noRet);proj(cam,g.aim.x,g.aim.y,g.aim.z);at(ret,P.x,P.y);set(ret,'cls',g.hitT>0?'hit':'');}};
  api.weapon=n=>{document.querySelectorAll('#wp>div').forEach((d,i)=>d.classList.toggle('on',i===n-1));};api.weapon(1);
  // ---------- the memo ----------
  const B=document.createElement('div');B.id='brief';B.innerHTML=`<div class="bf-folder"><div class="bf-tab"><b>201 FILE · RAVEN 2-1</b></div><div class="bf-sheet">
    <div class="bf-classif">SECRET</div><div class="bf-dept">DEPARTMENT OF THE ARMY<small>HEADQUARTERS, UNITED STATES ARMY JAPAN<br>CAMP ZAMA, JAPAN &nbsp;APO SAN FRANCISCO 96343</small></div>
    <div class="bf-ref"><span>AJGC-PR (600-8-1)</span><span>24 November 1989</span></div>
    <div class="bf-memo">MEMORANDUM FOR Pilot in Command, AH-64A, Co B, 1-101st Aviation</div><div class="bf-memo">SUBJECT: Personnel Recovery, Downed Aircraft RAVEN 2-1</div>
    <div class="bf-titlerow"><div class="bf-title"><small>OPERATION 黒龍 &middot; BLACK DRAGON</small>ONE NIGHT IN TOKYO</div><div class="bf-hanko">東京<br>一夜</div></div>
    <div class="bf-p"><b>1. SITUATION.</b> UH-60A RAVEN 2-1 went down over central Tokyo at 1550 hours. All five aboard got out. Black Dragon gunmen (黒龍会) are hunting them from the streets and the air. Recovery is on hold until morning. You know these five. You are not waiting. <b class="r">Leave no one behind.</b></div>
    <div class="bf-p"><b>2. EXECUTION.</b><div class="bf-steps"><div class="bf-step"><i>a.</i> Fly to the amber marker. Hold still over your friend for the hoist.</div><div class="bf-step"><i>b.</i> Point the nose at a target. The gun aims itself. Hold <kbd>SPACE</kbd> to fire.</div><div class="bf-step"><i>c.</i> When a gunship lines up on you, turn hard. He shoots straight.</div></div></div>
    <div class="bf-p"><b>3. PERSONNEL MISSING IN ACTION.</b><div class="bf-cards">${CREW.map((c,i)=>`<div class="bf-card" style="--rt:${[-1.5,1,-.5,1.6,-1][i]}deg"><div class="ph"><img src="${crewPhoto(c)}" alt=""><u>MIA</u></div><b>${c.name}</b><span>${c.rank} "${c.id}"</span><em>${c.role}</em></div>`).join('')}</div></div>
    <div class="bf-row"><div class="bf-p bf-keys"><b>4. CONTROLS.</b> <kbd>&#9664; &#9654;</kbd> turn <kbd>&#9650; &#9660;</kbd> up, down. She flies herself.<br><b class="fire">FIRE</b> <kbd class="k">SPACE</kbd> gun <kbd class="k">R</kbd> rockets <kbd class="k">F</kbd> missile</div>
    <div class="bf-sig">FOR THE COMMANDER:<i>R. J. Callahan</i>R. J. CALLAHAN<br>COL, AV, Chief of Staff</div></div>
    <div class="bf-launch"><label class="bf-call"><span>PILOT IN COMMAND (CALLSIGN)</span><input id="pName" maxlength="10" placeholder="PILOT" autocomplete="off" spellcheck="false"></label><button id="startBtn"><span>TAKE OFF</span></button><div class="bf-meta" id="ovStats"></div></div>
    <div class="bf-classif bot">SECRET</div></div></div>`;if(!window.__shot)document.body.appendChild(B);
  api.brief=(on,stats,home)=>{B.classList.toggle('off',!on);if(stats!==undefined&&B.isConnected){$('ovStats').innerHTML=stats;B.querySelectorAll('.bf-card').forEach(e=>{e.classList.toggle('home',!!home);q(e,'u').textContent=home?'HOME':'MIA';});q($('startBtn'),'span').textContent=home?'FLY AGAIN':'TAKE OFF';}};
  // ---------- the Distinguished Flying Cross ----------
  api.medal=(o,done)=>{const m=document.createElement('div');m.id='medal';m.innerHTML=`<div class="md-card"><div class="md-top">★ DEPARTMENT OF THE ARMY ★</div><canvas id="mdCross" width="240" height="300"></canvas><div class="md-name">THE DISTINGUISHED FLYING CROSS</div>
    <div class="md-cite">is awarded to <b></b>, Company B, 1st Battalion, 101st Aviation Regiment, for heroism while participating in aerial flight over Tokyo, Japan, on the night of 24 November 1989. Without orders, alone and under fire, this aviator found and brought home all five members of RAVEN 2-1${o.downs?', and went back in after being shot down':' without the loss of an aircraft'}. These actions reflect great credit upon the pilot, the unit, and the United States Army.</div>
    <div class="md-crew">${CREW.map(c=>`<span><img src="${crewPhoto(c)}" alt="">${c.id}<i>HOME</i></span>`).join('')}</div><div class="md-note">Beers are on us. All of them. Forever.</div>
    <div class="md-stats">SCORE <b>${o.score.toLocaleString('en-US')}</b> · TIME <b>${o.time}</b> · GUNSHIPS <b>${o.kills}</b> · SHOT DOWN <b>${o.downs}</b></div><button id="mdClose">CONTINUE</button></div>`;q(m,'.md-cite b').textContent='CW2 '+o.name;document.body.appendChild(m);cross($('mdCross').getContext('2d'));
    $('mdClose').onclick=()=>{m.remove();done();};};
  return api;}
function cross(g){[['#1d3c8a',0,30],['#f2efe6',30,8],['#c8202c',38,24],['#f2efe6',62,8],['#1d3c8a',70,30]].forEach(([c,x,w])=>{g.fillStyle=c;g.fillRect(70+x,0,w,92);});for(let y=0;y<92;y+=2){g.fillStyle='rgba(0,0,0,.07)';g.fillRect(70,y,100,1);}
  g.strokeStyle='rgba(0,0,0,.35)';g.strokeRect(70,0,100,92);g.strokeStyle='#c9963e';g.lineWidth=5;g.beginPath();g.arc(120,104,11,0,7);g.stroke();
  const cx=120,cy=186,br=g.createLinearGradient(60,120,180,240);br.addColorStop(0,'#f0c878');br.addColorStop(.5,'#a8742e');br.addColorStop(1,'#e2b464');g.fillStyle=br;g.strokeStyle='#5a3a12';g.lineWidth=2;
  for(let i=0;i<36;i++){const a=i/36*Math.PI*2;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*58,cy+Math.sin(a)*58);g.lineTo(cx+Math.cos(a+.06)*58,cy+Math.sin(a+.06)*58);g.fill();}
  for(let k=0;k<4;k++){g.save();g.translate(cx,cy);g.rotate(k*Math.PI/2);g.beginPath();g.moveTo(-10,-14);g.lineTo(-24,-62);g.lineTo(24,-62);g.lineTo(10,-14);g.closePath();g.fill();g.stroke();g.restore();}
  g.save();g.translate(cx,cy);g.rotate(Math.PI/4);for(let k=0;k<4;k++){g.rotate(Math.PI/2);g.beginPath();g.ellipse(0,-26,6,24,0,0,7);g.fillStyle='#d9a856';g.fill();g.stroke();}g.restore();g.beginPath();g.arc(cx,cy,9,0,7);g.fillStyle='#8a5a1e';g.fill();g.stroke();}
// thumb stick on the left, guns and height on the right
export function createTouch(I){const tc=$('tc'),sz=$('sz'),sb=$('sb'),sk=$('sk');const on=()=>document.body.classList.add('touch');if(matchMedia('(pointer:coarse)').matches)on();addEventListener('touchstart',on,{passive:true,once:true});
  let id=null,cx=0,cy=0;const mv=e=>{let x=(e.clientX-cx)/46,y=(e.clientY-cy)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}I.tx=Math.abs(x)<.12?0:x;I.ty=Math.abs(y)<.12?0:y;sk.style.transform=`translate(${x*40}px,${y*40}px)`;};
  sz.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;sz.setPointerCapture(id);const r=sz.getBoundingClientRect();cx=e.clientX;cy=e.clientY;sb.style.left=cx-r.left+'px';sb.style.bottom=r.bottom-cy-56+'px';sb.style.margin='0 -56px';mv(e);});sz.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});const up=e=>{if(e.pointerId===id){id=null;I.tx=I.ty=0;sk.style.transform='';}};sz.addEventListener('pointerup',up);sz.addEventListener('pointercancel',up);
  for(const [k,t,r,b,c] of [['gun','GUN',22,30,'g'],['rkt','RKT',112,24,''],['hf','HF',104,92,''],['up','▲',22,196,''],['dn','▼',22,130,''],['fast','FAST',172,24,''],['pause','II',14,0,'p']]){const d=document.createElement('div');d.className='tb '+c;d.textContent=t;d.style.right=r+'px';if(k==='pause'){d.style.cssText='right:14px;top:62px;width:38px;height:38px;border-radius:4px';}else d.style.bottom=b+'px';const s=v=>e=>{e.preventDefault();I.press(k,v);d.classList.toggle('dn',!!v);};d.addEventListener('pointerdown',s(1));for(const n of ['pointerup','pointercancel','pointerleave'])d.addEventListener(n,s(0));tc.appendChild(d);}}
