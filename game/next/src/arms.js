// The weapons as rows under the hull (type.js, NUMBERS): key, name, what is left; the one in hand is amber. And what each one does to each kind of target.
import {board} from './kneeboard.js';
const CSS=`.touch.fly .tm { display:flex; } .tm { position:absolute; display:none; z-index:13; }`;
export const ARMS=['','30 MM','HYDRA','HELLFIRE','NAILS 釘','HANABI 花火'];
// damage multipliers: [gun, rocket, hellfire, nails]
export const BITE={light:[1,.7,.8,2.1],heli:[1,1,1,.8],truck:[1,1.15,1,.7],armour:[.22,1.15,1,.15],lamp:[1.4,1,1,1],nest:[1.3,1.4,1,2],part:[1,.95,1.1,.55],boss:[.45,.5,.75,.2],van:[1,.12,.2,.3]};
const SAY={heli:['GUNSHIP DOWN','SCRAP METAL','OUT OF MY SKY','GOODNIGHT'],light:['SWATTED','TOO SLOW','NEXT'],truck:['WRECKED','FLATTENED','ROAD CLEAR'],armour:['CRACKED OPEN','TIN CAN'],lamp:['LIGHTS OUT'],nest:['ROOF CLEAR'],boss:['KUROTATSU DOWN'],part:['TORN OFF'],van:['STOPPED']};
const ROW=['GUN','ROCKETS','MISSILES','NAILS','HANABI'];
export function createArms(I,pick){const s=document.createElement('style');s.textContent=CSS;document.head.append(s);const B=board.rows,rows=ROW.map(n=>B.row(n)),fl=B.row('FLARES'),max=[1,38,8,6,1],was=['','','','','',''];let now=null,kf=0;
  B.el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(now)for(let i=1;i<6;i++){const k=(now.wp-1+i)%5+1;if(now.have[k]){pick(k);break;}}});
  const tb=(t,css,f)=>{const d=document.createElement('div');d.className='tb tm';d.textContent=t;d.style.cssText=css;d.addEventListener('pointerdown',e=>{e.preventDefault();f();});document.body.append(d);};tb('MAP','right:66px;top:14px',()=>I.map&&I.map());tb('FLR','right:118px;top:14px',()=>{I.fl=1;});
  return G=>{now=G;const n=[0,G.rk,G.hf,G.nl,G.fw];
    for(let i=0;i<5;i++){const on=G.wp===i+1,hot=i===0&&G.over,dry=i>0&&!n[i],q=i?n[i]:Math.round((1-Math.min(1,G.gh||0))*20),key=!G.have[i+1]?'off':q+(on?'a':'')+(hot?'h':'');if(key===was[i])continue;was[i]=key;
      if(!G.have[i+1]){rows[i]('',1,'off');continue;}if(i)max[i]=Math.max(max[i],n[i]);rows[i](i?n[i]:hot?'HOT':'\u221e',i?n[i]/max[i]:q/20,(on?'am':'')+(hot||on&&dry?' rd':''),(i+1)+' '+ROW[i]);}
    const f=Math.floor(G.fl);if(was[5]!==f){was[5]=f;fl(f,G.fl/3,f<1?'rd':'');}
    // a kill, said once, and only when nothing else is being said
    if(G.kf&&G.kf.n!==kf){kf=G.kf.n;const o=SAY[G.kf.k]||SAY.truck;window.__hud.kit.mom({t:o[kf%o.length],s:'+'+G.kf.s.toLocaleString('en-US')+(G.combo>1?'  \u00d7'+Math.floor(G.combo):''),soft:1});}};}
