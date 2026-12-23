// The patches and what else a pilot brings home: what they are for, who has earned them, the needle that sews them on, and the bunk where the kit is laid out.
// Kept between nights in localStorage; without it the kit lasts as long as the page.
import {COLS,ROWS,ORDER,RIM} from './sewn.js';import {CREW} from './crew.js';import {face} from './hud.js';
const art=p=>new URL(window.__ASSETS&&window.__ASSETS[p]||p,location.href).href;
export const STAGE_PATCH=['s1','s2','s3','s4','s5','s6','s7','s8'];
// id: name on the tag, how to earn it, what the crew says about it
export const SEW={
  s1:['DUSTY','Stage 1. Winch DUSTY out of the alley.','He says you took your time.'],s2:['TWELVE BOWLS','Stage 2. Ask the ramen cook.','Delivery fee: one gunship.'],s3:['ROOF DUTY','Stage 3. Take SPARKS off the roof.','The moustache was never in danger.'],s4:['DENKI-DŌ','Stage 4. Ask the radio woman.','Tallest aerial in the district.'],
  s5:['LIGHTS OUT','Stage 5. Get BULL past the lights.','He would like his hat back.'],s6:['NIGHT SHIFT','Stage 6. Ask the taxi driver.','The meter ran the whole time.'],s7:['ROSIE','Stage 7. Stop the black van.','She sang all the way home.'],s8:['DRAGON DOWN','Stage 8. Bring down BLACK DRAGON.','DOC saw a large blur.'],
  GENZO:['SOUP COURIER','Fly the soup for GENZO.','Army aviation. Hot in ten minutes.'],KEN:['PAID IN FULL','Save the taxi of KEN.','He still sent the bill.'],MINA:['MIZUNO RADIO','Tune the aerial for MINA.','She heard what you said about her.'],SAYO:['NOT ONE SHOT','Keep your promise at the shrine.','The roof kept its tiles.'],KURODA:['TOWER NINE','Set the girder for KURODA.','Two centimetres. He measured.'],ONIZUKA:['WE NEVER MET','Do the job for ONIZUKA.','Nobody gave you this patch.'],
  w1:['CHAIN GANG','15 kills with the gun.','Short bursts. In theory.'],w2:['BY THE FOUR','10 kills with rockets.','Close is good enough.'],w3:['LONG ARM','8 kills with Hellfire.','It cost more than your house.'],w4:['HARDWARE STORE','5 kills with nails.','KURODA would like some back.'],w5:['HANABI','Blind 4 gunships with fireworks.','The whole ward said "ooh".'],
  land:['WORST LANDING','Hit something very hard. Live.','All wheels found. Eventually.'],coffee:['FIFTH CUP','Stay up 20 minutes in one night.','Your hands are not shaking. The city is.'],bridge:['UNDER, NOT OVER','Fly under a bridge.','Both rotors came along.'],quiet:['NOT A SHOT','Take BULL out unseen.','Officially, you were asleep.'],loud:['WOKE THE BLOCK','14 rockets in 20 seconds.','You will write 400 apology cards.']};
const WEAPON=[['w1',15],['w2',10],['w3',8],['w4',5],['w5',4]],KEY='onit-kit';
// ribbons: name, how, test on {o: end of the night, k: the kit}
export const BARS=[['HOME BY MORNING','Bring all five home.',()=>1],['SAME AIRCRAFT','Bring all five home, never shot down.',o=>!o.downs],['TWENTY DOWN','20 kills in one night.',o=>o.kills>=20],['GOOD NEIGHBOUR','Help all six people of the city.',o=>o.ally>=6],['HIGH SCORE','40,000 points in one night.',o=>o.score>=40000],['THREE NIGHTS','Bring everyone home three times.',(o,k)=>k.n>=3]];
const el=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;if(p)p.append(e);return e;};
export const patch=id=>{const i=ORDER.indexOf(id);return `<i class="ptc" style="background-position:${i%COLS*100/(COLS-1)}% ${(i/COLS|0)*100/(ROWS-1)}%"></i>`;};
export const rim=id=>RIM.find(r=>r[0].split(' ').includes(id))[1];
export function createPatches(){
  let K={p:{},w:[0,0,0,0,0],r:{},t:{},n:0,k:0};try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.p)K={...K,...o};}catch(e){}
  let late=0;const put=()=>{try{localStorage.setItem(KEY,JSON.stringify(K));}catch(e){}},Q=[],night=[];let rk=0,shots=null,under=0,lb=null;
  document.documentElement.style.setProperty('--ptc',`url("${art('assets/patches.webp')}")`);
  const api={kit:K,night,fresh:Q,has:id=>!!K.p[id],count:()=>Object.keys(SEW).filter(i=>K.p[i]).length,total:Object.keys(SEW).length,
    // earned: true when it is the first one of its kind
    give(id){const first=!K.p[id];K.p[id]=(K.p[id]||0)+1;if(!night.includes(id))night.push(id);put();if(first&&!STAGE_PATCH.includes(id))Q.push(id);return first;},
    tag(id){K.t[id]=(K.t[id]||0)+1;put();},
    kill(w){K.k++;api.used(w);},used(w){const[id,n]=WEAPON[w];if(++K.w[w]===n)api.give(id);else if(K.w[w]<n||!(K.w[w]%5))put();},
    begin(){night.length=0;rk=under=0;shots=null;Q.length=0;},
    bump(v){if(v>24&&!K.p.land)late=1.2;},
    tick(dt,G,S,B){if(late>0&&(late-=dt)<=0&&G.hp>0)api.give('land');if(G.run>1200&&!K.p.coffee)api.give('coffee');
      const n=G.rk+G.hf;if(!shots)shots=[];while(shots.length&&G.run-shots[0]>20)shots.shift();for(let k=Math.floor(n);k<Math.floor(rk);k++)shots.push(G.run);rk=n;if(shots.length>=14&&!night.includes('loud'))api.give('loud');
      if(!K.p.bridge){if(lb!==B){lb=B;api.over=B.filter(b=>b.y0>4&&b.y0<40);}let u=null;for(const b of api.over)if(S.p.x>b.x0&&S.p.x<b.x1&&S.p.z>b.z0&&S.p.z<b.z1&&S.p.y<b.y0){u=b;break;}if(u){if(!under)under=G.run+.01;}else if(under){if(G.run-under<4&&Math.hypot(S.p.x-(api.ux||0),S.p.z-(api.uz||0))>3)api.give('bridge');under=0;}if(!u){api.ux=S.p.x;api.uz=S.p.z;}}},
    // end of a night brought home
    home(o){K.n++;const got=[];BARS.forEach((b,i)=>{if(b[2](o,K)){if(!K.r[i])got.push(i);K.r[i]=(K.r[i]||0)+1;}});put();return got;}};
  return api;}
// ---------- the bunk ----------
const W=1280,H=720;
const CSS=`.ptc { display:block; background:var(--ptc) 0 0/${COLS*100}% ${ROWS*100}% no-repeat; }
#bunk { position:absolute; inset:0; z-index:72; display:none; overflow:hidden; background:#0b0c0a; pointer-events:auto; font-family:var(--go); } #bunk.on { display:block; animation:mdIn .25s; }
#bunk .vp { position:absolute; inset:0; overflow:auto hidden; scrollbar-width:none; } #bunk,#bunk * { touch-action:pan-x; } #bunk .st { position:absolute; width:${W}px; height:${H}px; transform-origin:0 0; background:var(--bk) 0 0/100% 100%; }
#bunk button { all:unset; box-sizing:border-box; position:absolute; cursor:pointer; } #bunk .st button:focus-visible,#bunk .st button.sel { outline:2.5px solid #ffc35a; outline-offset:2px; border-radius:8px; }
#bunk .pt { width:98px; height:98px; } #bunk .pt .ptc { width:100%; height:100%; filter:drop-shadow(0 2px 2px rgba(0,0,0,.6)); } #bunk .pt.no { padding:12px; opacity:.85; } #bunk .pt svg { display:block; width:100%; height:100%; overflow:visible; } #bunk .pt polygon { fill:rgba(0,0,0,.1); stroke:#dcd8bd; stroke-width:1.7; stroke-dasharray:5 4; }
#bunk .it { background-repeat:no-repeat; background-size:100% 100%; filter:drop-shadow(2px 4px 4px rgba(0,0,0,.6)); } #bunk .it.no { filter:none; background-image:none!important; border:1.6px dashed rgba(220,216,189,.42); border-radius:9px; }
#bunk .ph { width:74px; height:92px; padding:5px; background:#ece5d3; box-shadow:1px 3px 5px rgba(0,0,0,.6); } #bunk .ph .face { width:64px; height:64px; } #bunk .ph span { display:block; font:400 20px/18px var(--gr); color:#1c2a55; text-align:center; } #bunk .ph.no { opacity:.8; } #bunk .ph.no .face { filter:brightness(0) opacity(.75); }
#bunk .bt { position:absolute; right:max(18px,env(safe-area-inset-right)); bottom:max(16px,env(safe-area-inset-bottom)); width:min(340px,46vw); box-sizing:border-box; padding:12px 16px 13px 34px; background:linear-gradient(100deg,rgba(90,60,20,.22),rgba(255,240,205,.14) 22% 70%,rgba(90,60,20,.16)),#dcc896; color:#1d1a14; box-shadow:0 8px 22px rgba(0,0,0,.65); clip-path:polygon(16px 0,100% 0,100% 100%,16px 100%,0 calc(100% - 16px),0 16px); }
#bunk .bt::before { content:''; position:absolute; left:11px; top:50%; width:11px; height:11px; margin-top:-6px; border-radius:50%; background:#15150f; box-shadow:0 0 0 3px #a8743a; } #bunk .bt b { display:block; font-size:21px; line-height:1.1; letter-spacing:.02em; } #bunk .bt p { margin:4px 0 0; font-size:16px; line-height:1.2; } #bunk .bt em { display:block; margin-top:4px; font:400 24px/1 var(--gr); color:#a02415; }
#bunk .hd { position:absolute; left:max(18px,env(safe-area-inset-left)); top:14px; padding:7px 16px 8px; font:700 19px/1.1 var(--go); letter-spacing:.05em; color:#14150f; background:var(--k-tape) 0 0/100% 100% #6c7250; box-shadow:0 3px 8px rgba(0,0,0,.6); } #bunk .x { right:max(18px,env(safe-area-inset-right)); top:14px; min-width:96px; height:44px; padding:0 16px; font:700 18px/44px var(--go); letter-spacing:.05em; text-align:center; color:#eee8d6; background:#a5101a; box-shadow:0 3px 8px rgba(0,0,0,.6); }
#kitb { all:unset; position:fixed; z-index:61; right:max(24px,env(safe-area-inset-right)); top:max(12px,env(safe-area-inset-top)); width:168px; cursor:pointer; display:none; text-align:center; } #kitb .hm { filter:drop-shadow(0 7px 9px rgba(0,0,0,.65)); transition:transform .15s; } #kitb:hover .hm { transform:rotate(-3deg) scale(1.03); } #kitb .ptc { position:absolute; right:-6px; top:92px; width:58px; height:58px; transform:rotate(9deg); filter:drop-shadow(0 3px 3px rgba(0,0,0,.6)); } #kitb span { display:block; margin:-2px 6px 0; position:relative; padding:5px 0 6px; font:700 17px/1.1 var(--go); letter-spacing:.03em; color:#14150f; background:var(--k-tape) 0 0/100% 100% #6c7250; box-shadow:0 3px 7px rgba(0,0,0,.6); } #kitb:focus-visible { outline:2.5px solid #ffc35a; outline-offset:4px; } #brief:not(.off)~#kitb { display:block; }
@media (max-width:760px),(max-height:520px) { #kitb { width:112px; right:12px; top:8px; } #kitb .ptc { display:none; } #kitb span { font-size:15px; margin:-4px -2px 0; } #bunk .bt { padding:8px 12px 9px 30px; width:236px; } #bunk .bt b { font-size:18px; } #bunk .bt p { font-size:15px; } #bunk .bt em { font-size:21px; } #bunk .hd { font-size:16px; padding:5px 12px 6px; } #bunk .x { right:auto; left:50%; margin-left:-44px; top:4px; min-width:88px; height:38px; font-size:17px; line-height:38px; } }
@media (max-width:600px) { #bunk .bt { left:12px; right:12px; width:auto; } #bunk .x { left:auto; right:12px; margin:0; top:8px; } }`;
const GRID=['s1','s2','s3','s4','s5','s6','s7','s8','GENZO','KEN','MINA','SAYO','KURODA','ONIZUKA','w1','w2','w3','w4','w5','land','coffee','bridge','quiet','loud'];
export function createBunk(P,gear){
  el('style','',document.head).textContent=CSS;const R=el('div','',document.body);R.id='bunk';R.setAttribute('role','dialog');R.setAttribute('aria-label','Your kit');
  const vp=el('div','vp',R),st=el('div','st',vp),hd=el('div','hd',R),tg=el('div','bt',R,'<b></b><p></p><em></em>'),x=el('button','x',R,'BACK');let on=false,items=[],cur=0,cb=null,made=false;
  // wide screens see the whole bunk; on a phone held upright it is as tall as fits and slides sideways
  const fit=()=>{const w=innerWidth,h=innerHeight,up=w<h,k=up?h*.8/H:w/h>W/H?Math.min(w/W,h/H*1.12):h/H;st.style.transform=`scale(${k})`;st.style.left=Math.max(0,(w-W*k)/2)+'px';st.style.top=up?'56px':(h-H*k)/2+'px';vp.scrollLeft=up?(W*k*.985-w)/2:Math.max(0,(W*k-w)/2);};
  const show=i=>{cur=(i+items.length)%items.length;items.forEach((o,k)=>o.e.classList.toggle('sel',k===cur));const o=items[cur];tg.children[0].textContent=o.n;tg.children[1].textContent=o.h;tg.children[2].textContent=o.q||'';tg.children[2].style.display=o.q?'':'none';};
  const add=(c,l,t,w,h,n,how,q,html,rot)=>{const e=el('button',c,st,html);e.style.cssText+=`left:${l}px;top:${t}px;`+(w?`width:${w}px;height:${h}px;`:'')+(rot?`transform:rotate(${rot}deg);`:'');e.setAttribute('aria-label',n);const i=items.length;items.push({e,n,h:how,q});e.onclick=()=>show(i);e.onpointerenter=v=>{if(v.pointerType==='mouse')show(i);};return e;};
  const lay=()=>{const K=P.kit;st.textContent='';items=[];
    GRID.forEach((id,i)=>{const s=SEW[id],h=!!K.p[id],r=Math.floor(i/5),c=i%5,row=r===4?4:5;const X=630+(c-(row-1)/2)*102-49,Y=122+r*101-3;add('pt'+(h?'':' no'),X,Y,0,0,s[0],h?s[1].replace(/^(Stage \d)\. .*/,'$1. Done.'):s[1]+(id[0]==='w'&&K.w[id[1]-1]?' '+K.w[id[1]-1]+' so far.':''),h?s[2]:'',h?patch(id):`<svg viewBox="0 0 100 100"><polygon points="${rim(id)}"/></svg>`,h?((i*37)%7-3)*1.3:0);});
    gear(add,K,P);show(0);};
  const api={get on(){return on;},open(done){if(!made){made=true;document.documentElement.style.setProperty('--bk',`url("${art('assets/bunk.webp')}")`);}cb=done;on=true;lay();fit();hd.textContent='YOUR KIT  '+P.count()+' OF '+P.total;R.classList.add('on');fit();x.focus({preventScroll:true});},
    close(){if(!on)return;on=false;R.classList.remove('on');const f=cb;cb=null;if(f)f();},
    key(c){if(!on)return false;if(/ArrowRight|KeyD/.test(c))show(cur+1);else if(/ArrowLeft|KeyA/.test(c))show(cur-1);else if(/ArrowDown|KeyS/.test(c))show(cur+5);else if(/ArrowUp|KeyW/.test(c))show(cur-5);else if(/Escape|Enter|Space|KeyP|KeyK/.test(c))api.close();return true;}};
  x.onclick=()=>api.close();addEventListener('resize',()=>on&&fit());
  addEventListener('keydown',e=>{if(on&&api.key(e.code)){e.preventDefault();e.stopImmediatePropagation();}},true);return api;}
