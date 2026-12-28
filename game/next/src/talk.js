// A conversation: a name, one or two lines at a time, two real choices. Plain white words at the top of the glass, and a push button for each answer.
const el=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;if(p)p.appendChild(e);return e;};
const CSS=`
#tk { position:absolute; inset:0 0 auto; z-index:24; display:none; justify-content:center; padding:22px 0 70px; font-family:var(--go); font-weight:700; color:var(--wh); text-shadow:var(--edge); pointer-events:none; background:linear-gradient(rgba(4,5,7,.82),rgba(4,5,7,.6) 62%,transparent); }
#tk.on { display:flex; } #tk .in { position:relative; width:820px; flex:none; transform:scale(var(--k)); transform-origin:50% 0; pointer-events:auto; } body:has(#tk.on) #kb,body:has(#tk.on) #rd,body:has(#tk.on) #msg { visibility:hidden; }
#tk h2 { margin:0 0 6px; font-size:20px; line-height:24px; letter-spacing:.06em; } #tk h3 { display:inline; margin:0 0 0 12px; font-size:17px; letter-spacing:.02em; opacity:.7; }
#tk p { margin:0; font-size:28px; line-height:33px; min-height:66px; text-wrap:pretty; } #tk p s { text-decoration:none; opacity:0; }
#tk .ch { display:none; grid-template-columns:1fr 1fr; gap:28px; margin-top:12px; } #tk.ask .ch { display:grid; }
#tk button { all:unset; box-sizing:border-box; cursor:pointer; position:relative; min-height:64px; padding:6px 0 0 78px; opacity:.72; } #tk button.sel,#tk button:hover { opacity:1; }
#tk button b { display:block; font-size:23px; line-height:26px; } #tk button span { display:block; font-size:18px; line-height:22px; opacity:.8; } #tk button i { position:absolute; left:0; top:0; width:64px; height:64px; font:700 23px/62px var(--go); text-align:center; text-shadow:none; background:var(--k-off) 0 0/100% 100%; } #tk button.sel i,#tk button:hover i { color:#14130f; background-image:var(--k-lit); } #tk button:active i { background-image:var(--k-press); }
#tk .go { margin-top:8px; font-size:17px; opacity:.75; } #tk .go kbd { font:inherit; } #tk.ask .go { display:none; }
@media (max-width:700px) { #tk { padding:12px 0 60px; } #tk .in { width:calc(100vw - 28px); transform:none; } #tk h3 { display:none; } #tk p { font-size:21px; line-height:25px; min-height:75px; } #tk .ch { grid-template-columns:1fr; gap:8px; } #tk button b { font-size:20px; line-height:23px; } #tk button span { font-size:17px; line-height:20px; } }`;
export function createTalk(audio){el('style','',document.head,CSS);const R=el('div','',document.body);R.id='tk';const I=el('div','in',R),L0=el('div','',I);const X=el('div','',L0),H=el('h2','',X),H3=el('h3','',X),P=el('p','',X),CH=el('div','ch',I),go=el('div','go',L0,'<kbd>SPACE</kbd> go on &nbsp; <kbd>ESC</kbd> skip');
  const B=[0,1].map(k=>{const b=el('button','',CH,'<i>'+(k+1)+'</i><b></b><span></span>');b.onclick=e=>{e.stopPropagation();api.choose(k);};b.onpointerenter=()=>sel(k);return b;});let on=false,L=[],i=0,cs=null,cb=null,n=0,t0=0,cur=0;
  const sel=k=>{cur=k;B.forEach((b,j)=>b.classList.toggle('sel',j===k));};const show=()=>{n=0;t0=0;P.innerHTML='';audio.radio&&audio.radio(L[i],L[i].length*34);};
  const paint=()=>{const s=L[i]||'';P.textContent=s.slice(0,n|0);if(n<s.length){const r=document.createElement('s');r.textContent=s.slice(n|0);P.append(r);}};
  const close=k=>{on=false;R.className='';const f=cb;cb=null;if(f)f(k);};
  const api={get on(){return on;},get asking(){return R.classList.contains('ask');},get talking(){return on&&n<(L[i]||'').length;},
    open(id,w,lines,choices,done){on=true;L=lines;i=0;cs=choices;cb=done;R.className='on';H.textContent=w.name;H3.textContent=w.role;H.append(H3);go.innerHTML=document.body.classList.contains('touch')?'TAP to go on':'<kbd>SPACE</kbd> go on &nbsp; <kbd>ESC</kbd> skip';if(cs)B.forEach((b,k)=>{b.children[1].textContent=cs[k][0];b.children[2].textContent=cs[k][1];});sel(0);show();paint();},
    next(){if(!on||api.asking)return;if(n<L[i].length){n=1e9;paint();return;}if(i<L.length-1){i++;show();}else if(!cs)close(-1);},
    skip(){if(!on||api.asking)return;i=L.length-1;n=1e9;paint();if(cs)R.classList.add('ask');else close(-1);},
    choose(k){if(on&&api.asking)close(k);},shut(){on=false;R.className='';cb=null;},
    update(dt){if(!on)return;const m=(L[i]||'').length;if(n<m){n+=dt*46;paint();}else{t0+=dt;if(cs&&i===L.length-1&&!api.asking)R.classList.add('ask');else if(!cs&&t0>2.6)close(-1);}},
    key(c){if(!on)return false;if(api.asking){if(c==='Digit1'||c==='Numpad1')api.choose(0);else if(c==='Digit2'||c==='Numpad2')api.choose(1);else if(/ArrowLeft|ArrowUp|KeyA|KeyW/.test(c))sel(0);else if(/ArrowRight|ArrowDown|KeyD|KeyS/.test(c))sel(1);else if(/Space|Enter/.test(c)){if(performance.now()-api.at>350)api.choose(cur);}else return false;return true;}
      if(/Space|Enter/.test(c)){api.at=performance.now();api.next();return true;}if(c==='Escape'){api.skip();return true;}return false;},at:0};
  R.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))api.next();});return api;}
