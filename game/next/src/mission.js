// The mission panel, upper left: number and name of the mission, one verb to do now, how far or how long, and what comes after it.
// The mark in the city always stands on the thing this panel names. A finished step is struck through, then the next one slides in.
const CSS=`
#hud { --wh:#e6fff0; --gn:#68ffa4; --am:#ffb242; --arc:#ff9a2e; --ox:var(--f); --go:var(--f); --soft:0 1px 2px rgba(0,8,5,.8),0 0 12px rgba(0,8,5,.45);
  /* frosted glass (owner, 29 Dec: 'bring back the milkiness over the game'): the city stays bright behind it, only out of focus; milk on top, a lit rim. Refs I and J */
  --frost:blur(13px) saturate(1.4) brightness(.92); --gls:linear-gradient(160deg,rgba(222,244,236,.34),rgba(170,206,194,.20) 42%,rgba(150,190,178,.25)); --rim:inset 0 1px 0 rgba(236,255,246,.42),inset 0 0 22px rgba(196,244,222,.10),0 8px 26px rgba(0,6,4,.34); }
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))) { #hud { --gls:linear-gradient(160deg,rgba(64,88,80,.90),rgba(34,52,46,.90)); } }
/* flat cards, one behind the other (owner, 29 Dec: no tilt, minimal, something opens when something changes). In front: what to do now. Behind it the map, behind that the voices and the key to press.
   A card is as large as what it has to say: new order or danger opens it, some seconds later it folds. Night sight green, as the pause page */
#mn { left:calc(24px*var(--k)); top:calc(22px*var(--k)); --f:Oxanium,"Kit Gothic",sans-serif; width:320px; display:flex; flex-direction:column; align-items:stretch; transform:scale(var(--k)); transform-origin:0 0; font-family:var(--f); color:var(--wh); text-shadow:var(--soft); visibility:hidden; }
#mn.on { visibility:visible; }
#mn .pa,#mn .pb { position:relative; box-sizing:border-box; border:1px solid rgba(190,246,218,.38); border-radius:5px; background:var(--gls); backdrop-filter:var(--frost); -webkit-backdrop-filter:var(--frost); box-shadow:var(--rim); }
#mn .pa { z-index:3; width:320px; padding:12px 15px 13px; overflow:hidden; transition:border-color .2s; }
#mn .pb { z-index:2; width:320px; margin-top:6px; padding:7px; }
#mn .mp canvas { height:120px!important; transition:height .4s cubic-bezier(.2,.9,.25,1); }
/* a new place to go: the map slides out from behind and opens */
#mn.wide .mp canvas { height:172px!important; }
/* danger: the map draws back, the front card is red */
#mn.al .mp canvas { height:64px!important; } #mn.al .pa { border-color:#ff5a3a; background:linear-gradient(160deg,rgba(255,120,90,.30),rgba(150,30,12,.34)); animation:mna .45s steps(2,jump-none) infinite; } #mn.al .pa .w { color:#ffb09c; font-weight:600; font-size:17px; } @keyframes mna { to { border-color:rgba(255,90,58,.35); } }
#mn .a { display:flex; align-items:baseline; gap:8px; font:600 14px/17px var(--f); letter-spacing:.09em; color:var(--gn); } #mn .a u { text-decoration:none; opacity:.7; } #mn .a time { margin-left:auto; font-weight:400; color:rgba(200,255,222,.66); font-variant-numeric:tabular-nums; }
#mn .v { position:relative; width:max-content; max-width:100%; text-wrap:balance; margin-top:5px; font:600 29px/29px var(--f); letter-spacing:.02em; text-transform:uppercase; transition:font-size .3s,line-height .3s; } #mn .v::after { content:""; position:absolute; left:-3px; right:-3px; top:50%; height:2px; background:var(--gn); transform:scaleX(0); transform-origin:0 50%; }
#mn .pa .w { margin-top:5px; max-height:66px; overflow:hidden; font:400 16px/20px var(--f); color:rgba(224,255,236,.84); transition:max-height .35s,opacity .25s,margin .35s; } #mn .pa .w:empty { display:none; }
#mn .r { display:flex; align-items:center; gap:10px; margin-top:7px; } #mn .r>:empty { display:none; } #mn .r:not(:has(.p>i)):not(:has(.c:not(:empty))):has(.b[style*=none]) { display:none; }
#mn .p { display:flex; gap:5px; } #mn .p i { width:22px; height:4px; border-radius:1px; background:rgba(104,255,164,.22); } #mn .p i.on { background:var(--gn); box-shadow:0 0 7px rgba(79,224,140,.7); animation:mnp .4s cubic-bezier(.2,1.8,.4,1); } @keyframes mnp { from { transform:scaleY(4); background:#fff; } }
#mn .c { font:600 30px/28px var(--f); color:var(--am); font-variant-numeric:tabular-nums; } #mn .c.lo { color:#ff6a48; animation:mnb .5s steps(2,jump-none) infinite; } @keyframes mnb { to { opacity:.45; } } #mn .b { width:150px; height:3px; background:rgba(104,255,164,.22); } #mn .b i { display:block; height:100%; width:100%; background:var(--gn); transform-origin:0 50%; } #mn .b.lo i { background:#ff6a48; }
#mn .d { margin-top:5px; font:600 17px/19px var(--f); letter-spacing:.05em; color:var(--am); text-transform:uppercase; font-variant-numeric:tabular-nums; } #mn .d:empty { display:none; }
/* how much of the way is behind her: the lower edge of the front card fills */
#mn .wy { position:absolute; left:0; right:0; bottom:0; height:2px; } #mn .wy i { display:block; height:100%; background:var(--am); transform-origin:0 50%; transform:scaleX(0); transition:transform .25s linear; }
/* folded: one line of the order, the distance beside it */
#mn.rd_ .v { font-size:20px; line-height:22px; max-width:calc(100% - 70px); margin-top:3px; } #mn.rd_ .pa .w { max-height:0; opacity:0; margin-top:0; } #mn.rd_ .d { position:absolute; right:14px; top:30px; margin:0; } #mn.rd_ .c { font-size:23px; line-height:23px; }
#mn .n { display:none; padding:6px 4px 0; font:600 14px/17px var(--f); letter-spacing:.06em; text-transform:uppercase; color:rgba(200,255,222,.8); } #mn.wide .n:not(:empty) { display:block; } #mn .n:not(:empty)::before { content:"THEN "; opacity:.6; }
/* a new order comes from behind the old one */
#mn.ok .v { opacity:.7; } #mn.ok .v::after { transform:scaleX(1); transition:transform .16s ease-out; } #mn.ok .r,#mn.ok .pa .w,#mn.ok .d { opacity:0; } #mn.in .pa { animation:mnf .34s cubic-bezier(.2,.9,.3,1); } @keyframes mnf { from { transform:translateY(-14px); opacity:.2; } } @keyframes mni { from { transform:translateX(-18px); opacity:0; } }
.pit #mn .pb { display:none; }
/* the third row: the key to press now, then who speaks. They slide out from behind the cards */
#mn #co { width:300px; display:flex; flex-direction:column; gap:6px; margin-top:6px; z-index:1; } .touch #co { display:contents; }
#mn #co .kx { position:static; transform:none!important; visibility:hidden; } #mn #co #kb:not(.nil),#mn #co #rd.on { visibility:visible; box-sizing:border-box; width:300px; max-width:300px; border-radius:14px; border:1px solid rgba(190,246,218,.34); background:var(--gls); backdrop-filter:var(--frost); -webkit-backdrop-filter:var(--frost); box-shadow:var(--rim); text-shadow:var(--soft)!important; animation:mnc .26s cubic-bezier(.2,.9,.3,1); } @keyframes mnc { from { translate:0 -26px; opacity:0; } }
#mn #co #kb { min-width:0; padding:4px 14px 4px 5px; gap:4px; border-color:rgba(255,178,66,.75)!important; } #mn #co #kb:not(.act) { padding:8px 14px; } #mn #co #kb .m b { font:600 19px/21px var(--f)!important; letter-spacing:.04em; white-space:normal; color:#fff; } #mn #co #kb .tx { text-align:left; } #mn #co #kb .f { font:400 15px/18px var(--f)!important; letter-spacing:.01em; justify-content:flex-start; white-space:normal; } #mn #co #kb .key:not(.ho) { width:auto; min-width:38px; height:32px; box-sizing:border-box; margin:3px 7px 3px 5px; padding:0 8px; transform:none; border:1.5px solid var(--am); border-radius:6px; font:600 16px/29px var(--f); color:var(--am); } #mn #co #kb .key:not(.ho)::before,#mn #co #kb .key:not(.ho) .arc,#mn #co #kb .key:not(.ho) .ck { display:none; } #mn #co #kb .key.dn { background:var(--am)!important; color:#1a0e02; } #mn #co #kb .key.ho { margin:0 -4px; }
#mn #co #rd { padding:7px 14px 9px; text-align:left; text-wrap:pretty; font:400 16px/20px var(--f)!important; letter-spacing:.01em; } #mn #co #rd:not(.on) { display:none; } #mn #co #rd b { display:block; margin:0; font-size:13px; line-height:16px; letter-spacing:.12em; }
/* nothing on the glass or the dials under 15 px */
#kl .sp small,#kl .al small,#kl .hu b { font-size:15px!important; line-height:17px!important; letter-spacing:.1em!important; opacity:.92!important; }
/* the title of a new mission, as on the cover */
body.cut #hud,body.cut #tc { visibility:hidden!important; } body.cut #hud * { visibility:hidden!important; }
#hud #sg { left:50%; top:auto; bottom:calc(120px*var(--k)); translate:-50% 0; text-align:center; transform-origin:50% 100%; font:300 15px/24px var(--f)!important; letter-spacing:.2em; } #hud #sg b { font-size:76px; line-height:68px; letter-spacing:-.012em; font-weight:400; } #sg.on b { animation:mni .3s cubic-bezier(.2,.8,.3,1) both; }
/* the friends who are with you: their faces, dark while they wait; the one at work lights up and a sentence says what he is doing (owner, 29 Dec: bare words in boxes looked like buttons and said nothing) */
#mn .gf { display:flex; align-items:center; gap:6px; padding:7px 2px 0; } #mn .gf:empty { display:none; } #mn .gf i { flex:none; width:30px; height:30px; box-sizing:border-box; border-radius:50%; background-image:var(--faces); background-size:1100% 100%; filter:grayscale(1) brightness(.85); transition:filter .2s; } #mn .gf i.on { filter:none; box-shadow:0 0 0 2px #ffb242; }
#mn .gf span { flex:1; margin-left:4px; font:600 14px/16px var(--f); color:#ffc46a; }
/* one hand for the whole column (owner, 29 Dec: one typography, sharper, every panel the same width, no orange letters): Oxanium in three sizes, 15 small, 17 to read, 27 the order; white says it, green names it, red is danger */
#mn .a { font:600 15px/18px var(--f); letter-spacing:.06em; } #mn .a time { font-weight:400; } #mn .v { margin-top:7px; font:700 27px/28px var(--f); letter-spacing:-.005em; } #mn .pa .w,#mn.al .pa .w { margin-top:6px; font:400 17px/21px var(--f); }
#mn .d { margin-top:7px; font:600 17px/20px var(--f); letter-spacing:.02em; color:var(--wh); } #mn .c { font:700 27px/28px var(--f); color:var(--wh); } #mn .wy i { background:var(--gn); } #mn .n { font:600 15px/18px var(--f); letter-spacing:.02em; color:var(--wh); }
#mn.rd_ .v { font-size:17px; line-height:21px; max-width:calc(100% - 78px); margin-top:6px; } #mn.rd_ .d { top:36px; right:15px; line-height:21px; } #mn.rd_ .c { font-size:17px; line-height:20px; }
#mn .gf { padding:8px 1px 1px; } #mn .gf i.on { box-shadow:0 0 0 2px var(--gn); } #mn .gf span { font:400 15px/17px var(--f); color:var(--wh); }
#mn #co { width:320px; } #mn #co #kb:not(.nil),#mn #co #rd.on { width:320px; max-width:320px; border-radius:5px; }
#mn #co #kb { border-color:var(--gn)!important; } #mn #co #kb .m b { font:600 17px/21px var(--f)!important; letter-spacing:0; } #mn #co #kb .f { font:400 15px/18px var(--f)!important; } #mn #co #kb .key:not(.ho) { border-color:var(--gn); border-radius:3px; font:600 15px/29px var(--f); color:var(--wh); } #mn #co #kb .key.dn { background:var(--gn)!important; color:#02140a; }
#mn #co #rd { padding:9px 14px 10px; font:400 17px/21px var(--f)!important; letter-spacing:0; } #mn #co #rd b { margin-bottom:2px; font:600 15px/18px var(--f); letter-spacing:.06em; color:var(--gn); }
/* phones: the order in the middle, the map stands at the right edge by itself (radar.js), voices and keys keep their own places */
.touch #mn { left:50%; top:8px; transform:translateX(-50%) scale(calc(var(--k)*.86)); transform-origin:50% 0; } .touch #mn .pb { display:none; } .touch #mn .pa .w,.touch #mn .wy { display:none; }
.touch #hud #sg { translate:none; bottom:auto; top:calc(206px*var(--k)); } .touch #kb { top:calc(150px*var(--k)); } .touch #rd { top:calc(212px*var(--k)); } .touch #msg { top:calc(270px*var(--k)); }
@media (max-width:600px) { .touch #mn { top:52px; } .touch #kb { top:calc(62px + 150px*var(--k)); } .touch #rd { top:calc(62px + 290px*var(--k)); } }
body.dn #hud #msg,body.dn #hud #kb,body.dn #ax { visibility:hidden!important; }
@media (prefers-reduced-motion:reduce) { #mn *,#sg b { animation:none!important; transition:none!important; } }`;
export function createMission(hud){const st=document.createElement('style');st.textContent=CSS;document.head.append(st);const E=document.createElement('div');E.id='mn';E.innerHTML='<div class="pa"><div class="a"><u></u><span></span><time></time></div><div class="v"></div><div class="w"></div><div class="r"><div class="p"></div><div class="b"><i></i></div><div class="c"></div></div><div class="d"></div><div class="wy"><i></i></div></div><div class="pb"><div class="mp"></div><div class="gf"></div><div class="n"></div></div>';hud.append(E);
  const q=s=>E.querySelector(s),[no,nm,ck,v,p,b,c,d,w,n]=['u','.a span','time','.v','.p','.b','.c','.d','.w','.n'].map(q),bar=b.firstChild,wy=q('.wy i'),was=new Map(),set=(e,t)=>{if(was.get(e)!==t){was.set(e,t);e.textContent=t;}},cls=(e,k,on)=>{const m=e.id+e.className[0]+k;if(was.get(m)!==on){was.set(m,on);e.classList.toggle(k,on);}};
  let gk='',d0=0,dk='',hT=0,hW='',wyT='',line='',busy=0,pip='',next=null;const mmss=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
  const fill=o=>{set(no,o.no||'');set(nm,o.name||'');set(ck,o.clock||'');set(v,o.v);set(w,o.w||'');set(n,o.then||'');set(d,o.d||'');
    const k=o.of>1?o.n+'/'+o.of:'';if(k!==pip){pip=k;p.innerHTML=k?Array.from({length:o.of},(_,i)=>`<i class="${i<o.n?'on':''}"></i>`).join(''):'';}
    set(c,o.time!==undefined?mmss(o.time):'');cls(c,'lo',o.time!==undefined&&o.time<11);const h=o.hp!==undefined;b.style.display=h?'':'none';if(h){bar.style.transform='scaleX('+Math.max(0,Math.min(1,o.hp)).toFixed(3)+')';cls(b,'lo',o.hp<.35);}};
  // the key and the voices belong to this column, on a phone to the screen
  const co=document.getElementById('co'),house=()=>{const p=document.body.classList.contains('touch')?hud:E;if(co&&co.parentNode!==p)p.append(co);};house();
  // o: {no, name, clock, v: the verb line, then, n, of, time, hp, d, w}. done = the line that stood here was carried out
  return{el:E,
    // L: [place of the face in the strip in %, working now, what he is doing]
    gifts(L){const say=([...L].reverse().find(g=>g[1])||[])[2]||'',k=L.map(g=>g[0]+(g[1]?'*':'')).join()+say;if(k===gk)return;gk=k;const e=q('.gf');if(e.children.length!==(L.length?L.length+1:0))e.innerHTML=L.length?L.map(g=>`<i style="background-position:${g[0]} 0"></i>`).join('')+'<span></span>':'';L.forEach((g,i)=>{e.children[i].className=g[1]?'on':'';});if(L.length)e.lastChild.textContent=say;},
    get line(){return line;},get then(){return n.textContent;},show(o,done){house();next=o;
      if(o){const al=/^MISSILE/.test(o.w||''),now=performance.now(),k=o.v+(o.name||'');E.classList.toggle('al',al);if((o.w||'')!==hW){hW=o.w||'';hT=now+9000;}if(k!==dk)hT=now+8000;E.classList.toggle('rd_',!al&&now>hT);if(k!==dk||o.dm>d0){dk=k;d0=o.dm||0;}const w=(o.dm&&d0>30?Math.max(0,1-o.dm/d0):0).toFixed(2);if(w!==wyT){wyT=w;wy.style.transform='scaleX('+w+')';}}
      if(!o||!o.v){E.classList.remove('on');line='';return;}E.classList.add('on');if(busy)return;
      if(o.v!==line){const swap=()=>{busy=0;E.classList.remove('ok','in');line=next.v;fill(next);void E.offsetWidth;E.classList.add('in');};if(line&&done){busy=1;E.classList.remove('in');E.classList.add('ok');setTimeout(()=>{if(next&&next.v)swap();else busy=0;},520);}else swap();return;}fill(o);},
    clear(){next=null;line='';busy=0;E.classList.remove('on','ok','in');}};}
