// The things on the glass in flight: two dials, the weapon plate, a push button, a caution lamp. Stills from tools/kit/dash.py, cut once at load; needles, arcs and figures are
// laid over them. The words stand free, white, without a frame. Nothing here measures the page; everything is written on change.
import {FONTS} from './kit-fonts.js';import {loadImage} from './world.js';
for(const [n,b] of FONTS)document.fonts.add(new FontFace(n,'url(data:font/woff2;base64,'+b+')',{display:'block'}));
for(const f of document.fonts)if(/^"?Kit/.test(f.family))f.load().catch(()=>{});
// places on the sheet assets/kit-hud.webp: PL in tools/kit/dash.py
const CUT={gauges:[0,0,312,164],plug:[0,168,228,164],up:[232,168,228,164],down:[464,168,228,164],off:[316,0,72,72],lit:[392,0,72,72],press:[468,0,72,72],ldark:[316,76,48,48],lamber:[368,76,48,48],lred:[420,76,48,48],hub:[472,76,24,24]};
// Every part is cut, encoded and decoded during the start; main.js waits for sheetsReady before TAKE OFF works. The cutting is done at once and by hand:
// toBlob waits for an idle moment, and with a game running behind it there is none for a long while.
const keep={},jobs=[];export const sheetsReady=()=>Promise.all(jobs);
const seen=async u=>{const q=new Image();q.src=u;await q.decode();return q;};
const cutAll=async(path,w,cut,pre)=>{const im=await loadImage(path),s=im.width/w,c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),st=document.documentElement.style,all=[];
  for(const n in cut){const [x,y,a,b]=cut[n];c.width=Math.round(a*s);c.height=Math.round(b*s);g.drawImage(im,x*s,y*s,a*s,b*s,0,0,c.width,c.height);const d=c.toDataURL('image/png'),t=atob(d.slice(22)),u8=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u8[i]=t.charCodeAt(i);
    const u=URL.createObjectURL(new Blob([u8],{type:'image/png'}));   // short addresses: long data addresses in a style make every change of style slow
    all.push(seen(u).catch(()=>seen(d)).then(q=>{keep[pre+n]=q;st.setProperty(pre+n,'url("'+q.src+'")');}));}
  await Promise.all(all);
  // painted once, out of sight, so that the first card, lamp or panel needs no more decoding
  const p=document.createElement('div');p.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1;background:'+Object.keys(cut).map(n=>'var('+pre+n+') 0 0/2px 2px no-repeat').join(',');document.body.append(p);};
export const cutSheet=(path,w,cut,pre='--k-')=>{const j=cutAll(path,w,cut,pre);jobs.push(j.catch(e=>console.error('sheet '+path,e)));return j;};
const CSS=`
:root { --go:"Kit Gothic","Archivo Narrow","Arial Narrow",sans-serif; --gr:"Kit Grease","Comic Sans MS",cursive; --wh:#e9e6dc; --arc:#ff7a1a; --edge:0 0 2px #000,0 0 3px #000,0 1px 4px rgba(0,0,0,.95),0 0 12px rgba(0,0,0,.6); }
#hud .kx { position:absolute; transform:scale(var(--k)); font-family:var(--go); font-weight:700; color:var(--wh); text-shadow:var(--edge); }
/* the arc: the only gauge there is, from -130 to +130 degrees */
.arc { position:absolute; overflow:visible; fill:none; stroke-width:5; } .arc .t { stroke:rgba(0,0,0,.6); stroke-width:9; } .arc .v { stroke:var(--arc); stroke-dasharray:0 200; }
/* ---- the order: one line, and one small line under it ---- */
#kb { left:50%; top:14px; display:flex; align-items:center; gap:18px; width:max-content; max-width:960px; transform:translateX(-50%) scale(var(--k))!important; transform-origin:50% 0; }
#kb .m b { display:block; font-size:32px; line-height:36px; letter-spacing:.015em; white-space:nowrap; } #kb .m b.l { font-size:28px; } #kb .m b.xl { font-size:24px; }
#kb .f { display:flex; justify-content:center; gap:14px; font-size:19px; line-height:24px; white-space:nowrap; } #kb.act .f { justify-content:flex-start; } #kb .tab,#kb.new .s { display:none; } #kb.new .tab { display:block; } #kb .f>:empty { display:none; }
#kb.nil { display:none; } #kb .tx { text-align:center; transition:opacity .08s; } #kb.act .tx { text-align:left; } #kb.out .tx { opacity:0; }
/* the push button in front of it: dark, lit when it is to be pressed, down under the finger; the arc round it is the job in hand */
.key { position:relative; flex:none; display:none; width:64px; height:64px; margin:8px; background:var(--k-off) 0 0/100% 100%; font:700 23px/62px var(--go); text-align:center; color:var(--wh); text-shadow:none; white-space:nowrap; filter:drop-shadow(0 3px 5px rgba(0,0,0,.7)); } .act .key { display:block; } .key.w { font-size:16px; } .key span { position:relative; } .key .arc { left:32px; top:32px; width:1px; height:1px; } .key .t { opacity:0; } .key.ho .t { opacity:1; } .key.bad .v { opacity:.45; }
.key.on { color:#14130f; background-image:var(--k-lit); } .key.dn { background-image:var(--k-press); } .key.dn span { top:1px; } .key .ck { position:absolute; left:20px; top:22px; width:24px; height:20px; fill:none; stroke:var(--wh); stroke-width:4; opacity:0; } #kb.ok .key span,#kb.em:not(.key_) .key span { opacity:0; } #kb.ok .ck { opacity:1; }
#kb.em:not(.key_) .key { background-image:var(--k-lred); animation:kbl .36s steps(2,jump-none) infinite; } @keyframes kbl { to { background-image:var(--k-ldark); } }
/* ---- the radio: words, as under a film ---- */
#rd { left:50%; bottom:20px; margin:0; width:max-content; max-width:680px; text-align:center; font-size:20px; line-height:25px; text-wrap:balance; transform:translateX(-50%) scale(var(--k))!important; transform-origin:50% 100%; visibility:hidden; } #rd.on { visibility:visible; } #rd b { margin-right:9px; letter-spacing:.06em; opacity:.72; }
.fp #rd,.touch #rd { bottom:auto; top:calc(100px*var(--k)); transform-origin:50% 0; }
#msg { left:50%; top:calc(120px*var(--k)); transform:translateX(-50%) scale(var(--k))!important; transform-origin:50% 0; opacity:0; visibility:hidden; transition:none; letter-spacing:.05em; font-size:27px; line-height:32px; text-transform:uppercase; } #msg.on { opacity:1; visibility:visible; } .fp #msg,.touch #msg { top:calc(164px*var(--k)); }
/* ---- lower left: speed and height ---- */
#kl { left:0; bottom:0; width:312px; height:164px; transform-origin:0 100%; text-shadow:0 1px 2px #000!important; } #kl .pl,#ax .pl { position:absolute; inset:0; background:0 0/100% 100% no-repeat; } #kl .pl { background-image:var(--k-gauges); }
.dl { position:absolute; top:83px; width:0; height:0; } .dl .arc { left:0; top:0; width:1px; height:1px; } .dl b,.dl small { position:absolute; left:-50px; width:100px; text-align:center; font:700 27px/28px var(--go); font-variant-numeric:tabular-nums; } .dl b { top:8px; } .dl small { top:34px; font-size:15px; line-height:16px; letter-spacing:.03em; }
#kl .gs { left:79.8px; } #kl .ga { left:232.2px; } .nd { position:absolute; left:-1.6px; top:-48px; width:3.2px; height:48px; background:linear-gradient(var(--wh) 78%,#8d8a82); transform-origin:50% 100%; transform:rotate(-130deg); } .nd.sh { margin:2px 0 0 4px; background:#000; opacity:.6; } .dl .hb { position:absolute; left:-8px; top:-8px; width:16px; height:16px; background:var(--k-hub) 0 0/100% 100%; }
#gr { position:absolute; left:58.3px; top:133px; display:flex; gap:3px; } #gr u { width:8.5px; height:3px; background:var(--wh); opacity:.2; } #gr u.on { opacity:1; }
/* the lamp of the hull: dark and away while she is whole */
#kl .hl { position:absolute; left:22px; top:-66px; height:56px; display:none; align-items:center; gap:12px; padding-left:62px; font-size:28px; line-height:26px; text-shadow:var(--edge); } #kl .hl small { display:block; font-size:16px; line-height:17px; } #kl .hl i { position:absolute; left:6px; top:6px; width:44px; height:44px; background:var(--k-lamber) 0 0/100% 100%; } #kl .hl.a,#kl .hl.r { display:flex; } #kl .hl.r i { background-image:var(--k-lred); animation:lbl .5s steps(2,jump-none) infinite; } @keyframes lbl { to { background-image:var(--k-ldark); } }
/* ---- upper right, for a moment when it changes: score and kills ---- */
#kt { right:26px; top:18px; text-align:right; transform-origin:100% 0; font-size:30px; line-height:32px; font-variant-numeric:tabular-nums; opacity:0; transition:opacity .4s; } #kt.on { opacity:1; transition:none; } #kt small { display:block; font-size:18px; line-height:22px; }
/* ---- lower right: the weapon in hand, and a switch for every other one ---- */
#kl,#ax { filter:drop-shadow(0 0 7px rgba(0,0,0,.6)); }
#hud #ax { right:0; bottom:0; width:228px; height:164px; transform:scale(var(--k)); transform-origin:100% 100%; font-family:var(--go); font-weight:700; color:var(--wh); text-shadow:0 1px 2px #000; } #ax .pl { background-image:var(--k-plug); } #ax .dl { left:151.2px; } #ax .dl b { top:-20px; font-size:36px; line-height:38px; } #ax .dl small { top:34px; font-size:15px; }
#ax .sw { position:absolute; left:14px; width:86px; height:28.8px; } #ax .sw::before { content:""; position:absolute; left:24px; top:0; width:62px; height:28.8px; background:var(--k-down) -38px var(--y)/228px 164px no-repeat; } #ax .sw.on::before { height:22px; background-image:var(--k-up); } #ax .sw.no { display:none; } #ax .sw i { position:absolute; left:10px; top:4px; width:18px; text-align:center; font-size:16px; line-height:20px; } #ax .sw.mt { opacity:.45; }
#ax .fl { position:absolute; right:20px; top:-34px; font-size:18px; line-height:24px; white-space:nowrap; letter-spacing:.03em; text-shadow:var(--edge); opacity:0; transition:opacity .4s; } #ax .fl.on { opacity:1; transition:none; }
/* From the seat the aircraft has its own instruments: only words are left, and the place of the key */
.fp #kl,.fp #kt,.fp #ax { display:none!important; } .fp .key { background:none!important; color:var(--wh); text-shadow:var(--edge); filter:none; animation:none!important; } .fp .key::before { content:""; position:absolute; inset:6px; border-radius:50%; border:2px solid var(--wh); } .fp #kb.em:not(.key_) .key { display:none; }
/* ---- touch: the same push button under the thumb; dials without their bracket ---- */
.tb,.tm { border:0; color:var(--wh); font:700 17px/1 var(--go); letter-spacing:.03em; text-shadow:0 1px 2px #000; background:var(--k-off) 50%/100% 100% no-repeat; box-shadow:none; } .tb.g { font-size:21px; } .tb.dn { background:var(--k-press) 50%/100% 100% no-repeat; color:#14130f; text-shadow:none; }
.touch #kl { bottom:auto; top:4px; transform:scale(calc(var(--k)*.8)); transform-origin:0 0; } .touch #kl .pl { clip-path:path("M12.8 83a67 67 0 1 0 134 0a67 67 0 1 0 -134 0zM165.2 83a67 67 0 1 0 134 0a67 67 0 1 0 -134 0z"); } .touch #kl .hl { left:312px; top:54px; }
.touch #hud #ax { right:auto; bottom:auto; left:calc(-76px*var(--k)); top:calc(128px*var(--k)); transform:scale(calc(var(--k)*.9)); transform-origin:0 0; pointer-events:auto; } .touch #ax .pl { clip-path:circle(67px at 151.2px 83px); } .touch #ax .sw,.touch #ax .fl { display:none; }
.touch.fp #hud #ax { display:block!important; } .touch #kt { top:108px; } .touch #kb { max-width:none; } .touch .tm,.touch .tb.p { top:14px!important; }
@media (max-width:600px) { #kb,.touch #kb { top:62px; width:calc(100vw/var(--k) - 24px); justify-content:center; } #kb .m b,#kb .m b.l,#kb .m b.xl { font-size:25px; line-height:27px; white-space:normal; text-wrap:balance; } #kb .f { white-space:normal; flex-wrap:wrap; gap:0 12px; } .touch #rd { top:calc(62px + 104px*var(--k)); max-width:360px; font-size:18px; line-height:21px; } .touch #msg { top:calc(62px + 200px*var(--k)); } .touch #kl { top:calc(62px + 190px*var(--k)); } .touch #kl .hl { left:22px; top:160px; } .touch #hud #ax { top:calc(62px + 380px*var(--k)); } .touch #kt { right:14px; top:calc(62px + 200px*var(--k)); } }
@media (prefers-reduced-motion:reduce) { #kb.em .key,#kl .hl.r i { animation:none!important; } #kt,#ax .fl { transition:none; } }`;
const mq=matchMedia('(prefers-reduced-motion:reduce)');
// the orange arc, radius r: markup, and a writer that takes 0 to 1
export const arc=(r,track)=>{const x=(r*.766).toFixed(1),y=(r*.643).toFixed(1),d=`<path class="CL" pathLength="100" d="M-${x} ${y}A${r} ${r} 0 1 1 ${x} ${y}"/>`;return '<svg class="arc">'+(track?d.replace('CL','t'):'')+d.replace('CL','v')+'</svg>';};
export const arcOf=e=>{const p=e.querySelector('.v');let was=-1;return k=>{const v=Math.round(Math.max(0,Math.min(1,k))*200)/2;if(v!==was){was=v;p.style.strokeDasharray=v+' 200';}};};
export function createKit(hud){const st=document.createElement('style');st.textContent=CSS;document.head.append(st);cutSheet('assets/kit-hud.webp',692,CUT).catch(()=>{});
  const mk=(id,h)=>{const d=document.createElement('div');d.id=id;d.className='kx';d.innerHTML=h;hud.append(d);return d;},q=(e,s)=>e.querySelector(s);
  const last=new Map(),set=(e,k,v)=>{let m=last.get(e);if(!m)last.set(e,m={});if(m[k]===v)return;m[k]=v;if(k==='text')e.textContent=v;else if(k==='cls')e.className=v;else e.style[k]=v;};
  const root=document.documentElement;let K=0;const size=()=>{const W=innerWidth,H=innerHeight,t=document.body.classList.contains('touch'),k=W<600?Math.min(1,W/392):t&&H<560?Math.max(.62,Math.min(.8,H/530)):Math.max(.72,Math.min(2,Math.min(W/1280,H/720)))*(t?.94:1);if(k!==K){K=k;root.style.setProperty('--k',k.toFixed(3));}};size();addEventListener('resize',size);new MutationObserver(size).observe(document.body,{attributes:true,attributeFilter:['class']});
  // ---------- the order. A step that is done fills the arc and is ticked before the next one is written ----------
  const kb=mk('kb','<kbd class="key">'+arc(38,1)+'<span></span><svg class="ck" viewBox="0 0 24 20"><path d="M2 10l7 7L22 3"/></svg></kbd><div class="tx"><div class="m"><b></b></div><div class="f"><div class="tab"></div><div class="s"></div><div class="d"></div></div></div>'),p=kb,tab=q(kb,'.tab'),kc=q(kb,'.key'),kt_=q(kc,'span'),stp=q(kb,'.m b'),sub=q(kb,'.s'),dst=q(kb,'.d'),job=arcOf(kc);
  // the button goes in with the real key
  const CAP={Space:'SPACE',Tab:'TAB',ArrowLeft:'\u25C0',KeyA:'\u25C0',ArrowRight:'\u25B6',KeyD:'\u25B6',ArrowUp:'\u25B2',ArrowDown:'\u25BC',KeyE:'\u25B2',KeyQ:'\u25BC'};let held='';const push=e=>{const c=CAP[e.code]||e.code.replace(/^(Key|Digit)/,'');if(e.type==='keyup'){if(c===held){held='';setTimeout(()=>{if(!held)kc.classList.remove('dn');},110);}return;}if(kc.classList.contains('on')&&c===kt_.textContent){held=c;kc.classList.add('dn');}};addEventListener('keydown',push,true);addEventListener('keyup',push,true);
  const ob={n:'',t:'',d:'',h:''},pr={k:'',t:''},ho={on:false,t:'',k:0,bad:false},way={s:0},TURN=/^TURN\|/;let cur='',base=null,leg='',legT=0,hold=0,moving=0,want=null;
  const comp=()=>{const em=/^MISSILE/.test(ob.h);let t=ob.t,s=ob.h,k='';if(ho.on){t=ho.t;s=ob.t;}else if(pr.k&&!(TURN.test(pr.t)&&!way.s)){k=pr.k;t=pr.t;s=ob.t;if(TURN.test(t)){const l=way.s<0;if(k!=='STICK')k=l?'\u25C0':'\u25B6';t=t.replace('TURN',l?'TURN LEFT':'TURN RIGHT');}}else if(em){t=ob.h;s='';}const i=t.indexOf('|');if(i>0){s=t.slice(i+1);t=t.slice(0,i);}return{id:em&&!ho.on?'em':ho.on?'ho'+ob.t:k?'k'+t:'o'+ob.t,leg:ob.n,t,s,k,em};};
  // the count of the stages stands in the small line for a moment when it changes
  const write=c=>{if(c.id[0]==='o')base=c;const now=performance.now();if(c.leg!==leg){leg=c.leg;legT=now+5000;set(tab,'text',leg);}p.classList.toggle('new',now<legT&&!c.k&&!c.em&&!ho.on);set(kt_,'text',c.k);if(!held)kc.classList.toggle('on',!!c.k);kc.classList.toggle('w',c.k.length>2);set(stp,'text',c.t);const n=c.t.length;set(stp,'cls',n>48?'xl':n>36?'l':'');set(sub,'text',c.s);p.classList.toggle('em',c.em);p.classList.toggle('key_',!!c.k);p.classList.toggle('act',!!c.k||c.em||ho.on||hold>0);};
  const flip=c=>{moving=1;p.classList.add('out');setTimeout(()=>{p.classList.remove('ok','out');write(want=comp());cur=want.id;moving=0;},170);};
  const sync=()=>{p.classList.toggle('nil',!(ho.on||pr.k||/^MISSILE/.test(ob.h)));if(moving)return;const c=comp(),now=performance.now();if(c.id===cur){if(hold&&now>=hold+400){hold=0;p.classList.remove('ok');}if(!hold)write(c);return;}if(hold){if(now<hold&&!c.em)return;hold=0;p.classList.remove('ok');if(!mq.matches){flip(c);return;}}
    // a new objective is a new card; a key to press, a hover order or an alarm is written on the card you have
    if(cur&&!mq.matches&&c.id[0]==='o'&&cur[0]==='o'){flip(c);return;}cur=c.id;write(c);};
  // ---------- the radio, the dials, the hull, the score ----------
  const rd=mk('rd','<b></b><span></span>'),rc=q(rd,'b'),rt=q(rd,'span'),dial=(c,n)=>'<div class="dl '+c+'">'+arc(37)+'<u class="nd sh"></u><b></b><small>'+n+'</small><u class="nd"></u><i class="hb"></i></div>';
  const kl=mk('kl','<div class="pl"></div>'+dial('gs','SPEED')+dial('ga','HEIGHT')+'<div class="hl"><i></i><div><small>HULL</small><span></span></div></div>'),D=['.gs','.ga'].map(c=>{const e=q(kl,c),N=e.querySelectorAll('.nd'),a=arcOf(e),b=q(e,'b');let was=-1,t=-1;return(k,v)=>{k=Math.round(Math.max(0,Math.min(1,k))*260);if(k!==was){was=k;a(k/260);N[0].style.transform=N[1].style.transform='rotate('+(k-130)+'deg)';}if(v!==t){t=v;b.textContent=v;}};}),hl=q(kl,'.hl'),hn=q(hl,'span');kl.append(document.getElementById('gr'));
  const kt=mk('kt','<span></span><small></small>'),sc=q(kt,'span'),ks=q(kt,'small');let s0=-1,k0=-1,upT=0;
  const msg=document.getElementById('msg');msg.classList.add('kx');
  return{sync,set,kl,ob,pr,ho,way,get k(){return K;},
    // the step on the card is done: tick it now, change the card in a moment
    tick(){if(!cur||hold||moving||cur==='em')return;hold=performance.now()+520;if(cur[0]!=='o'&&base)write({...base});p.classList.add('ok','act');},
    dist(t){set(dst,'text',t);},
    bar(){const on=ho.on||hold>0;kc.classList.toggle('ho',on);kc.classList.toggle('bad',ho.on&&!!ho.bad&&!hold);job(hold?1:ho.on?ho.k:0);},
    radio(who,text){if(!text){set(rd,'cls','kx');return;}set(rc,'text',who);set(rt,'text',text);set(rd,'cls','kx on');},
    msg(t){set(msg,'text',t);set(msg,'cls','kx on');},msgOff(){set(msg,'cls','kx');},
    // knots and feet, as on her own instruments
    air(kmh,m){const s=Math.max(0,kmh)/1.852,h=Math.max(0,m)*3.281;D[0](s/160,Math.round(s));D[1](h/660,Math.round(h/5)*5);},
    vitals(hp,score,kills){const h=Math.max(0,Math.ceil(hp));set(hl,'cls',h<32?'hl r':h<=80?'hl a':'hl');if(h<=80)set(hn,'text',h);
      const now=performance.now();if(score!==s0||kills!==k0){if(s0>=0&&(score!==s0||kills>k0))upT=now+2400;if(kills!==k0)set(ks,'text',kills>0?kills+(kills>1?' KILLS':' KILL'):'');s0=score;k0=kills;set(sc,'text',score.toLocaleString('en-US'));}set(kt,'cls',now<upT?'kx on':'kx');}};}
