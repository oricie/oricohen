// A conversation: one portrait, a name, one or two lines at a time, two real choices. Also the faces used on the radio.
import {loadImage} from './world.js';import {FACES} from './places.js';
const el=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;if(p)p.appendChild(e);return e;};
const CSS=`
#tk { position:absolute; inset:auto 0 0; z-index:24; display:none; justify-content:center; padding:0 20px 26px; font-family:var(--f); pointer-events:none; }
#tk.on { display:flex; } #tk::before { content:""; position:absolute; inset:-90px 0 0; background:linear-gradient(rgba(5,5,8,0),rgba(5,5,8,.9) 58%); z-index:-1; }
#tk .in { width:min(880px,100%); display:grid; grid-template-columns:132px 1fr; gap:4px 20px; align-items:start; pointer-events:auto; }
#tk canvas { width:132px; height:132px; display:block; background:#1a1a1e; box-shadow:0 0 0 3px #f1ecdc,0 10px 30px rgba(0,0,0,.6); }
#tk h2 { margin:0; font:700 22px/1.15 "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif; letter-spacing:.06em; } #tk h2 small { font:600 14px/1 var(--f); letter-spacing:.12em; color:var(--am); margin-left:12px; } #tk h3 { margin:1px 0 8px; font:500 13px/1.2 var(--f); color:var(--dim); letter-spacing:.04em; }
#tk p { margin:0; font-size:21px; line-height:1.36; font-weight:500; min-height:2.72em; text-wrap:pretty; max-width:34em; } #tk p s { text-decoration:none; opacity:0; }
#tk .ch { grid-column:1/-1; display:none; grid-template-columns:1fr 1fr; gap:12px; margin-top:12px; } #tk.ask .ch { display:grid; }
#tk button { all:unset; box-sizing:border-box; cursor:pointer; background:#f1ecdc; color:#1d1b17; padding:10px 14px 10px 46px; position:relative; box-shadow:0 6px 18px rgba(0,0,0,.45); } #tk button b { display:block; font-size:18px; line-height:1.2; } #tk button span { display:block; font-size:14px; line-height:1.25; color:#5b5547; margin-top:2px; font-weight:500; }
#tk button i { position:absolute; left:12px; top:11px; width:23px; height:23px; font:700 15px/23px var(--f); text-align:center; font-style:normal; background:#c81e2a; color:#fff; border-radius:3px; } #tk button.sel,#tk button:hover { background:#fffdf4; outline:3px solid var(--am); }
#tk .go { position:absolute; right:24px; bottom:8px; font-size:13px; letter-spacing:.06em; color:var(--dim); } #tk .go kbd { font:600 12px var(--f); color:var(--ui); border:1px solid rgba(241,237,226,.4); border-radius:2px; padding:1px 6px; } #tk.ask .go { display:none; }
@media (max-width:700px) { #tk { padding:0 12px 16px; } #tk .in { grid-template-columns:78px 1fr; gap:4px 12px; } #tk canvas { width:78px; height:78px; } #tk h2 { font-size:17px; } #tk h2 small { display:block; margin:3px 0 0; font-size:12px; } #tk p { font-size:17px; grid-column:1/-1; } #tk .ch { gap:8px; } #tk button { padding:8px 10px; } #tk button i { display:none; } #tk button b { font-size:15px; } #tk button span { font-size:12.5px; } }
@media (max-height:430px) { #tk { padding-bottom:10px; } #tk canvas { width:84px; height:84px; } #tk .in { grid-template-columns:84px 1fr; } #tk p { font-size:17px; min-height:0; } #tk .ch { margin-top:6px; } #tk h3 { display:none; } }`;
let img=null;loadImage('assets/faces.webp').then(i=>img=i).catch(()=>{});
export const drawFace=(id,g,S)=>{const k=FACES.indexOf(id);g.clearRect(0,0,S,S);if(img&&k>=0){const c=img.height;g.drawImage(img,k*c,0,c,c,0,0,S,S);}else{g.fillStyle='#3a3c42';g.fillRect(0,0,S,S);}};
const urls={};export const faceURL=id=>{if(urls[id])return urls[id];if(!img||!FACES.includes(id))return'';const c=document.createElement('canvas');c.width=c.height=128;drawFace(id,c.getContext('2d'),128);return urls[id]=c.toDataURL('image/webp',.9);};
export function createTalk(audio){el('style','',document.head,CSS);const R=el('div','',document.body);R.id='tk';const I=el('div','in',R),C=el('canvas','',I);C.width=C.height=264;const X=el('div','',I),H=el('h2','',X),H3=el('h3','',X),P=el('p','',X),CH=el('div','ch',I),go=el('div','go',R,'<kbd>SPACE</kbd> go on &nbsp; <kbd>ESC</kbd> skip');
  const B=[0,1].map(k=>{const b=el('button','',CH,'<i>'+(k+1)+'</i><b></b><span></span>');b.onclick=e=>{e.stopPropagation();api.choose(k);};b.onpointerenter=()=>sel(k);return b;});let on=false,L=[],i=0,cs=null,cb=null,n=0,t0=0,cur=0;
  const sel=k=>{cur=k;B.forEach((b,j)=>b.classList.toggle('sel',j===k));};const show=()=>{n=0;t0=0;P.innerHTML='';audio.radio&&audio.radio(L[i],L[i].length*34);};
  const paint=()=>{const s=L[i]||'';P.textContent=s.slice(0,n|0);if(n<s.length){const r=document.createElement('s');r.textContent=s.slice(n|0);P.append(r);}};
  const close=k=>{on=false;R.className='';const f=cb;cb=null;if(f)f(k);};
  const api={get on(){return on;},get asking(){return R.classList.contains('ask');},get talking(){return on&&n<(L[i]||'').length;},
    open(id,w,lines,choices,done){on=true;L=lines;i=0;cs=choices;cb=done;R.className='on';drawFace(id,C.getContext('2d'),264);H.textContent=w.jp;const s=el('small','',H);s.textContent=w.name;H3.textContent=w.role;if(cs)B.forEach((b,k)=>{b.children[1].textContent=cs[k][0];b.children[2].textContent=cs[k][1];});sel(0);show();paint();},
    next(){if(!on||api.asking)return;if(n<L[i].length){n=1e9;paint();return;}if(i<L.length-1){i++;show();}else if(!cs)close(-1);},
    skip(){if(!on||api.asking)return;i=L.length-1;n=1e9;paint();if(cs)R.classList.add('ask');else close(-1);},
    choose(k){if(on&&api.asking)close(k);},shut(){on=false;R.className='';cb=null;},
    update(dt){if(!on)return;const m=(L[i]||'').length;if(n<m){n+=dt*46;paint();}else{t0+=dt;if(cs&&i===L.length-1&&!api.asking)R.classList.add('ask');else if(!cs&&t0>2.6)close(-1);}},
    key(c){if(!on)return false;if(api.asking){if(c==='Digit1'||c==='Numpad1')api.choose(0);else if(c==='Digit2'||c==='Numpad2')api.choose(1);else if(/ArrowLeft|KeyA/.test(c))sel(0);else if(/ArrowRight|KeyD/.test(c))sel(1);else if(/Space|Enter/.test(c)){if(performance.now()-api.at>350)api.choose(cur);}else return false;return true;}
      if(/Space|Enter/.test(c)){api.at=performance.now();api.next();return true;}if(c==='Escape'){api.skip();return true;}return false;},at:0};
  R.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))api.next();});return api;}
