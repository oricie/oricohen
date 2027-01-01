// A conversation: a name, one or two lines at a time, two real choices. The SPEECH of type.js, larger, at the foot of the picture; amber corners round the answer in hand.
const el=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;if(p)p.appendChild(e);return e;};
import {corners} from './type.js';
const CSS=`
#tk { position:absolute; inset:auto 0 0; z-index:24; display:none; justify-content:center; padding:calc(90px*var(--k)) 16px calc(44px*var(--k)); font-family:var(--f); color:var(--wh); text-shadow:var(--t); pointer-events:none; background:linear-gradient(transparent,rgba(5,6,9,.62) 46%,rgba(5,6,9,.86)); }
#tk.on { display:flex; } #tk .in { width:min(calc(760px*var(--k)),100%); pointer-events:auto; text-align:center; }
#tk h2 { margin:0 0 calc(5px*var(--k)); font:700 max(16px,calc(20px*var(--k)))/1.2 var(--f); letter-spacing:.12em; text-transform:uppercase; color:var(--gr); } #tk h3 { display:inline; margin:0 0 0 .8em; font:500 .85em/1 var(--f); letter-spacing:0; text-transform:none; opacity:.85; }
#tk p { margin:0; font:500 max(19px,calc(24px*var(--k)))/1.25 var(--f); min-height:2.5em; text-wrap:balance; } #tk p s { text-decoration:none; opacity:0; }
#tk .ch { display:none; grid-template-columns:1fr 1fr; gap:calc(18px*var(--k)); margin-top:calc(16px*var(--k)); } #tk.ask .ch { display:grid; }
#tk button { all:unset; box-sizing:border-box; cursor:pointer; position:relative; display:grid; grid-template-columns:auto 1fr; column-gap:calc(14px*var(--k)); align-items:center; padding:calc(11px*var(--k)) calc(14px*var(--k)); text-align:left; color:var(--gr); } #tk button.sel,#tk button:hover { color:var(--am); text-shadow:var(--ta); background:${corners('var(--am)','calc(13px*var(--k))')}; }
#tk button b { font:700 max(17px,calc(20px*var(--k)))/1.15 var(--f); letter-spacing:.06em; } #tk button span { grid-column:2; font:500 max(15px,calc(16.5px*var(--k)))/1.2 var(--f); opacity:.9; } #tk button i { grid-row:1/3; font-style:normal; font-size:max(17px,calc(21px*var(--k))); } #tk button:active i { background:var(--am); color:#140900; text-shadow:none; }
#tk .go { margin-top:calc(12px*var(--k)); font:600 max(14px,calc(15px*var(--k)))/1.4 var(--f); letter-spacing:.04em; color:var(--gr); } #tk.ask .go { display:none; }
@media (max-width:700px) { #tk h3 { display:none; } #tk .ch { grid-template-columns:1fr; gap:4px; } }`;
export function createTalk(audio){el('style','',document.head,CSS);const R=el('div','',document.body);R.id='tk';const I=el('div','in',R),L0=el('div','',I);const X=el('div','',L0),H=el('h2','',X),H3=el('h3','',X),P=el('p','',X),CH=el('div','ch',I),go=el('div','go',L0,'<kbd class="kbd">SPACE</kbd> go on &nbsp; <kbd class="kbd">ESC</kbd> skip');
  const B=[0,1].map(k=>{const b=el('button','',CH,'<i class="kbd">'+(k+1)+'</i><b></b><span></span>');b.onclick=e=>{e.stopPropagation();api.choose(k);};b.onpointerenter=()=>sel(k);return b;});let on=false,L=[],i=0,cs=null,cb=null,n=0,t0=0,cur=0;
  const sel=k=>{cur=k;B.forEach((b,j)=>b.classList.toggle('sel',j===k));};const show=()=>{n=0;t0=0;P.innerHTML='';audio.radio&&audio.radio(L[i],L[i].length*34);};
  const paint=()=>{const s=L[i]||'';P.textContent=s.slice(0,n|0);if(n<s.length){const r=document.createElement('s');r.textContent=s.slice(n|0);P.append(r);}};
  const close=k=>{on=false;R.className='';const f=cb;cb=null;if(f)f(k);};
  const api={get on(){return on;},get asking(){return R.classList.contains('ask');},get talking(){return on&&n<(L[i]||'').length;},
    open(id,w,lines,choices,done){on=true;L=lines;i=0;cs=choices;cb=done;R.className='on';H.textContent=w.name;H3.textContent=w.role;H.append(H3);go.innerHTML=document.body.classList.contains('touch')?'TAP to go on':'<kbd class="kbd">SPACE</kbd> go on &nbsp; <kbd class="kbd">ESC</kbd> skip';if(cs)B.forEach((b,k)=>{b.children[1].textContent=cs[k][0];b.children[2].textContent=cs[k][1];});sel(0);show();paint();},
    next(){if(!on||api.asking)return;if(n<L[i].length){n=1e9;paint();return;}if(i<L.length-1){i++;show();}else if(!cs)close(-1);},
    skip(){if(!on||api.asking)return;i=L.length-1;n=1e9;paint();if(cs)R.classList.add('ask');else close(-1);},
    choose(k){if(on&&api.asking)close(k);},shut(){on=false;R.className='';cb=null;},
    update(dt){if(!on)return;const m=(L[i]||'').length;if(n<m){n+=dt*46;paint();}else{t0+=dt;if(cs&&i===L.length-1&&!api.asking)R.classList.add('ask');else if(!cs&&t0>2.6)close(-1);}},
    key(c){if(!on)return false;if(api.asking){if(c==='Digit1'||c==='Numpad1')api.choose(0);else if(c==='Digit2'||c==='Numpad2')api.choose(1);else if(/ArrowLeft|ArrowUp|KeyA|KeyW/.test(c))sel(0);else if(/ArrowRight|ArrowDown|KeyD|KeyS/.test(c))sel(1);else if(/Space|Enter/.test(c)){if(performance.now()-api.at>350)api.choose(cur);}else return false;return true;}
      if(/Space|Enter/.test(c)){api.at=performance.now();api.next();return true;}if(c==='Escape'){api.skip();return true;}return false;},at:0};
  R.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))api.next();});return api;}
