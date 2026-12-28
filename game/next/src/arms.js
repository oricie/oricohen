// The five weapons on the glass, their keys, and what each one does to each kind of target.
import {arc,arcOf} from './kneeboard.js';
const CSS=`
#ax { position:absolute; font-variant-numeric:tabular-nums; } #ax i { font-style:normal; }
.tm { position:absolute; display:none; z-index:13; width:46px; height:46px; align-items:center; justify-content:center; pointer-events:auto; } .touch.fly .tm { display:flex; }`;
export const ARMS=['','30 MM','HYDRA','HELLFIRE','NAILS 釘','HANABI 花火'];
// damage multipliers: [gun, rocket, hellfire, nails]
export const BITE={light:[1,.7,.8,2.1],heli:[1,1,1,.8],truck:[1,1.15,1,.7],armour:[.22,1.15,1,.15],lamp:[1.4,1,1,1],nest:[1.3,1.4,1,2],part:[1,.95,1.1,.55],boss:[.45,.5,.75,.2],van:[1,.12,.2,.3]};
export function createArms(I,pick){const s=document.createElement('style');s.textContent=CSS;document.head.append(s);const R=document.createElement('div');R.id='ax';document.getElementById('hud').append(R);
  // one dial for the weapon in hand: its count, its name, and the arc for the heat of the gun or the lock; beside it a switch for each weapon aboard. A tap takes the next one
  R.innerHTML='<div class="pl"></div>'+[1,2,3,4,5].map((k,i)=>`<div class="sw" style="top:${19.6+i*28.8}px;--y:${-19.6-i*28.8}px"><i>${k}</i></div>`).join('')+'<div class="dl">'+arc(37)+'<b></b><small></small></div><div class="fl"></div>';
  const sw=[...R.querySelectorAll('.sw')],C=['','','','',''],B=R.querySelector('b'),N=R.querySelector('small'),F=R.querySelector('.fl'),run=arcOf(R),was={t:'',n:'',f:-1,on:false,T:0};let now=null;
  R.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(now)for(let i=1;i<6;i++){const k=(now.wp-1+i)%5+1;if(now.have[k]){pick(k);break;}}});
  const tb=(t,css,f)=>{const d=document.createElement('div');d.className='tm';d.textContent=t;d.style.cssText=css;d.addEventListener('pointerdown',e=>{e.preventDefault();f();});document.body.append(d);};tb('MAP','right:60px;top:62px',()=>I.map&&I.map());tb('FLR','right:112px;top:62px',()=>{I.fl=1;});
  return(G)=>{now=G;const n=['\u221e',G.rk,G.hf,G.nl,G.fw],w=G.wp-1;for(let k=0;k<5;k++){const c='sw'+(G.have[k+1]?'':' no')+(k===w?' on':'')+(n[k]===0?' mt':'');if(c!==C[k])sw[k].className=C[k]=c;}
    const t=''+n[w],m=w===0&&G.over?'TOO HOT':ARMS[w+1].replace(/ [^ -~]+$/,'');if(t!==was.t)B.textContent=was.t=t;if(m!==was.n)N.textContent=was.n=m;run(w===0?G.gh:w===2?G.lock:0);
    // the flares: named when one is spent or taken aboard, and while something is on its way
    const f=Math.floor(G.fl);if(f!==was.f){if(was.f>=0)was.T=G.t+2.5;was.f=f;F.textContent='G  FLARES  '+f;}const on=G.msl<140||G.t<was.T;if(on!==was.on){was.on=on;F.className=on?'fl on':'fl';}};}
