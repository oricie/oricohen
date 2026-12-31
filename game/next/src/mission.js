// The mission panel, upper left: number and name of the mission, one verb to do now, how far or how long, and what comes after it.
// The mark in the city always stands on the thing this panel names. A finished step is struck through, then the next one slides in.
const CSS=`
#hud { --frost:blur(13px) saturate(1.4) brightness(.92); --gls:linear-gradient(160deg,rgba(222,244,236,.34),rgba(170,206,194,.20) 42%,rgba(150,190,178,.25)); --rim:inset 0 1px 0 rgba(236,255,246,.42),inset 0 0 22px rgba(196,244,222,.10),0 8px 26px rgba(0,6,4,.34); }
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))) { #hud { --gls:linear-gradient(160deg,rgba(64,88,80,.90),rgba(34,52,46,.90)); } }
/* two flat cards of frosted glass (owner, 31 Dec: these two stay): in front what to do now, the ORDER of type.js; under it the map. New order or danger opens it, some seconds later it folds */
#mn { left:calc(92px*var(--k)); top:calc(78px*var(--k)); width:320px; display:flex; flex-direction:column; align-items:stretch; transform:scale(var(--k)); transform-origin:0 0; font-family:var(--f); color:var(--wh); text-shadow:0 1px 2px rgba(0,12,6,.85),0 0 9px rgba(0,12,6,.55); visibility:hidden; }
#mn.on { visibility:visible; }
#mn .pa,#mn .pb { position:relative; box-sizing:border-box; border:1px solid rgba(190,246,218,.38); border-radius:5px; background:var(--gls); backdrop-filter:var(--frost); -webkit-backdrop-filter:var(--frost); box-shadow:var(--rim); }
#mn .pa { z-index:3; width:320px; padding:12px 15px 13px; overflow:hidden; transition:border-color .2s; }
#mn .pb { z-index:2; width:320px; margin-top:6px; padding:7px; }
#mn .mp canvas { height:120px!important; transition:height .4s cubic-bezier(.2,.9,.25,1); }
#mn.wide .mp canvas { height:172px!important; }
#mn.al .mp canvas { height:64px!important; } #mn.al .pa { border-color:var(--rd); background:linear-gradient(160deg,rgba(255,120,90,.30),rgba(150,30,12,.34)); animation:mna .45s steps(2,jump-none) infinite; } #mn.al .pa .w { color:#ffb09c; font-weight:700; } @keyframes mna { to { border-color:rgba(255,90,58,.35); } }
#mn .a { display:flex; align-items:baseline; gap:8px; font:700 16px/18px var(--f); letter-spacing:.08em; color:var(--gr); } #mn .a u { text-decoration:none; } #mn .a time { margin-left:auto; font-weight:600; letter-spacing:.02em; color:var(--wh); font-variant-numeric:tabular-nums; }
#mn .v { position:relative; width:max-content; max-width:100%; margin-top:6px; text-wrap:balance; font:700 26px/28px var(--f); letter-spacing:.06em; text-transform:uppercase; color:var(--am); } #mn .v::after { content:""; position:absolute; left:-3px; right:-3px; top:50%; height:2px; background:var(--am); transform:scaleX(0); transform-origin:0 50%; }
#mn .pa .w { margin-top:5px; max-height:66px; overflow:hidden; font:500 17px/21px var(--f); color:var(--wh); transition:max-height .35s,opacity .25s,margin .35s; } #mn .pa .w:empty { display:none; }
#mn .r { display:flex; align-items:center; gap:10px; margin-top:7px; } #mn .r>:empty { display:none; } #mn .r:not(:has(.p>i)):not(:has(.c:not(:empty))):has(.b[style*=none]) { display:none; }
#mn .p { display:flex; gap:3px; } #mn .p i { width:20px; height:9px; box-sizing:border-box; border:1px solid rgba(104,255,164,.55); } #mn .p i.on { background:var(--gr); }
#mn .c { font:700 26px/28px var(--f); color:var(--wh); font-variant-numeric:tabular-nums; } #mn .c.lo { color:var(--rd); } #mn .b { width:150px; height:9px; box-sizing:border-box; padding:2px; border:1px solid rgba(104,255,164,.55); } #mn .b i { display:block; height:100%; width:100%; background:var(--gr); transform-origin:0 50%; } #mn .b.lo { border-color:var(--rd); } #mn .b.lo i { background:var(--rd); }
#mn .d { margin-top:5px; font:700 17px/21px var(--f); color:var(--wh); font-variant-numeric:tabular-nums; } #mn .d:empty { display:none; }
#mn .wy { position:absolute; left:0; right:0; bottom:0; height:2px; } #mn .wy i { display:block; height:100%; background:var(--am); transform-origin:0 50%; transform:scaleX(0); transition:transform .25s linear; }
/* folded: one line of the order, the distance beside it */
#mn.rd_ .v { font-size:19px; line-height:22px; max-width:calc(100% - 74px); } #mn.rd_ .pa .w { max-height:0; opacity:0; margin-top:0; } #mn.rd_ .d { position:absolute; right:15px; top:36px; margin:0; } #mn.rd_ .c { font-size:19px; line-height:22px; }
#mn .n { display:none; padding:6px 4px 0; font:500 16px/19px var(--f); color:var(--wh); } #mn.wide .n:not(:empty) { display:block; } #mn .n:not(:empty)::before { content:"THEN "; font-weight:700; letter-spacing:.08em; color:var(--gr); }
#mn.ok .v::after { transform:scaleX(1); transition:transform .16s ease-out; } #mn.ok .r,#mn.ok .pa .w,#mn.ok .d { opacity:0; } #mn.in .pa { animation:mnf .3s cubic-bezier(.2,.9,.3,1); } @keyframes mnf { from { transform:translateY(-14px); opacity:.2; } }
.pit #mn .pb { display:none; }
/* the friends who are with you: their faces, dark while they wait; the one at work lights up and a sentence says what he is doing */
#mn .gf { display:flex; align-items:center; gap:6px; padding:8px 1px 1px; } #mn .gf:empty { display:none; } #mn .gf i { flex:none; width:30px; height:30px; box-sizing:border-box; border-radius:50%; background-image:var(--faces); background-size:1100% 100%; filter:grayscale(1) brightness(.85); transition:filter .2s; } #mn .gf i.on { filter:none; box-shadow:0 0 0 2px var(--gr); } #mn .gf span { flex:1; margin-left:4px; font:500 15px/17px var(--f); color:var(--wh); }
body.cut #hud,body.cut #tc { visibility:hidden!important; } body.cut #hud * { visibility:hidden!important; }
/* phones: the order under the tape, the map at the right edge by itself (radar.js) */
.touch #mn { left:50%; top:max(70px,calc(76px*var(--k))); transform:translateX(-50%) scale(calc(var(--k)*.86)); transform-origin:50% 0; } .touch #mn .pb,.touch #mn .pa .w,.touch #mn .wy { display:none; }
@media (max-width:600px) { .touch #mn { left:14px; top:80px; transform:scale(calc(var(--k)*.82)); transform-origin:0 0; } }
@media (prefers-reduced-motion:reduce) { #mn * { animation:none!important; transition:none!important; } }`;
export function createMission(hud){const st=document.createElement('style');st.textContent=CSS;document.head.append(st);const E=document.createElement('div');E.id='mn';E.innerHTML='<div class="pa"><div class="a"><u></u><span></span><time></time></div><div class="v"></div><div class="w"></div><div class="r"><div class="p"></div><div class="b"><i></i></div><div class="c"></div></div><div class="d"></div><div class="wy"><i></i></div></div><div class="pb"><div class="mp"></div><div class="gf"></div><div class="n"></div></div>';hud.append(E);
  const q=s=>E.querySelector(s),[no,nm,ck,v,p,b,c,d,w,n]=['u','.a span','time','.v','.p','.b','.c','.d','.w','.n'].map(q),bar=b.firstChild,wy=q('.wy i'),was=new Map(),set=(e,t)=>{if(was.get(e)!==t){was.set(e,t);e.textContent=t;}},cls=(e,k,on)=>{const m=e.id+e.className[0]+k;if(was.get(m)!==on){was.set(m,on);e.classList.toggle(k,on);}};
  let gk='',d0=0,dk='',hT=0,hW='',wyT='',line='',busy=0,pip='',next=null;const mmss=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
  const fill=o=>{set(no,o.no||'');set(nm,o.name||'');set(ck,o.clock||'');set(v,o.v);set(w,(o.w||'').replace(/(Press G: flares|FLR drops flares)/,'').trim());set(n,o.then||'');set(d,o.d||'');
    const k=o.of>1?o.n+'/'+o.of:'';if(k!==pip){pip=k;p.innerHTML=k?Array.from({length:o.of},(_,i)=>`<i class="${i<o.n?'on':''}"></i>`).join(''):'';}
    set(c,o.time!==undefined?mmss(o.time):'');cls(c,'lo',o.time!==undefined&&o.time<11);const h=o.hp!==undefined;b.style.display=h?'':'none';if(h){bar.style.transform='scaleX('+Math.max(0,Math.min(1,o.hp)).toFixed(3)+')';cls(b,'lo',o.hp<.35);}};
  // o: {no, name, clock, v: the verb line, then, n, of, time, hp, d, w}. done = the line that stood here was carried out
  return{el:E,
    // L: [place of the face in the strip in %, working now, what he is doing]
    gifts(L){const say=([...L].reverse().find(g=>g[1])||[])[2]||'',k=L.map(g=>g[0]+(g[1]?'*':'')).join()+say;if(k===gk)return;gk=k;const e=q('.gf');if(e.children.length!==(L.length?L.length+1:0))e.innerHTML=L.length?L.map(g=>`<i style="background-position:${g[0]} 0"></i>`).join('')+'<span></span>':'';L.forEach((g,i)=>{e.children[i].className=g[1]?'on':'';});if(L.length)e.lastChild.textContent=say;},
    get line(){return line;},get then(){return n.textContent;},show(o,done){next=o;
      if(o){const al=/^MISSILE/.test(o.w||''),now=performance.now(),k=o.v+(o.name||'');E.classList.toggle('al',al);if((o.w||'')!==hW){hW=o.w||'';hT=now+9000;}if(k!==dk)hT=now+8000;E.classList.toggle('rd_',!al&&now>hT);if(k!==dk||o.dm>d0){dk=k;d0=o.dm||0;}const w=(o.dm&&d0>30?Math.max(0,1-o.dm/d0):0).toFixed(2);if(w!==wyT){wyT=w;wy.style.transform='scaleX('+w+')';}}
      if(!o||!o.v){E.classList.remove('on');line='';return;}E.classList.add('on');if(busy)return;
      if(o.v!==line){const swap=()=>{busy=0;E.classList.remove('ok','in');line=next.v;fill(next);void E.offsetWidth;E.classList.add('in');};if(line&&done){busy=1;E.classList.remove('in');E.classList.add('ok');setTimeout(()=>{if(next&&next.v)swap();else busy=0;},520);}else swap();return;}fill(o);},
    clear(){next=null;line='';busy=0;E.classList.remove('on','ok','in');}};}
