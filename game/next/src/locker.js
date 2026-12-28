// What lies on the bunk beside the jacket, and the button in the pause screen that takes you there.
import {CREW} from './crew.js';import {BARS,SEW,patch} from './patches.js';import {face} from './hud.js';import {cutSheet} from './kneeboard.js';
const el=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;if(p)p.append(e);return e;},root=document.documentElement.style;
const CUT={tape:[4,4,300,44],wings:[322,1,136,43],bar:[474,1,70,30],coin:[325,49,94,94],zip:[470,34,80,114]};for(let i=0;i<6;i++)CUT['rb'+i]=[3+(i%3)*78,55+(i/3|0)*28,76,23];for(let i=0;i<5;i++)CUT['tag'+i]=[3+i*62,124,58,124];
cutSheet('assets/kit-gear.webp',550,CUT).catch(()=>{});root.setProperty('--hm',`url("${new URL(window.__ASSETS&&window.__ASSETS['assets/helmet.webp']||'assets/helmet.webp',location.href).href}")`);
let call='PILOT';export const setCall=n=>{call=n;};
// the helmet as a picture: size comes from the box, the call sign sits on the tape in container units
export const helmet=(down,name)=>`<i class="hm${down?' dn':''}"><b>${name===undefined?'':name}</b></i>`;
const say=['','Never lost yet.','He owes you a beer.','She fixed it with tape.','He still has your lighter.'];
const CSS=`.hm { display:block; position:relative; width:100%; aspect-ratio:1; container-type:inline-size; background:var(--hm) 0 0/200% 100% no-repeat; } .hm.dn { background-position:100% 0; }
.hm b { position:absolute; left:42.5%; top:30.6%; width:33.6%; height:9.2%; transform:rotate(-1deg); display:flex; align-items:center; justify-content:center; font:400 11cqw/1.1 var(--gr); letter-spacing:.03em; color:#17203f; white-space:nowrap; text-shadow:none; }
.kpt { padding:2px 0; text-align:center; font:700 22px/30px var(--go); letter-spacing:.06em; color:#12130d; }
#blk::before { content:''; width:min(230px,44vh); aspect-ratio:1; margin-bottom:6px; background:var(--hm) 0 0/200% 100% no-repeat; transform:rotate(-112deg); } #blk b { font:700 32px/1.1 var(--go); } #blk span { font:700 19px/1.2 var(--go); }`;
export function gear(add,K,P){const A=(v,l,t,w,h,n,how,q,has=true,html='',rot=0)=>{const e=add('it'+(has?'':' no'),l,t,w,h,n,how,has?q:'',html,rot);if(v)e.style.backgroundImage=`var(--k-${v})`;return e;};
  const pt=(id,l,t,n,h,q,r)=>{add('pt',l,t,84,84,n,h,q,patch(id),r);};pt('raven',252,318,'RAVEN 2-1','Your crew.','Five of them are still out there.',-2);pt('tnf',928,318,'TOKYO NIGHT FLIERS','Sewn on by a tailor in Zama.','He spelled it right the second time.',3);
  A('',16,60,222,222,'YOUR HELMET','Call sign on the tape. Visor scratched.','It still smells of the last pilot.',true,helmet(false,call));
  CREW.forEach((c,i)=>{const h=!!K.t[c.id];const e=add('ph'+(h?'':' no'),24+(i%3)*74-(i>2?-36:0),288+(i/3|0)*98,0,0,c.rank+' '+c.name,h?c.role+'. Brought home '+(K.t[c.id]>1?K.t[c.id]+' times.':'once.'):c.role+'. Missing in Tokyo.',h?say[i]:'',face(c.id)+'<span>'+c.id+'</span>',[-3,2,-1,3,-2][i]);if(i>2)e.style.zIndex=1;});
  CREW.forEach((c,i)=>A('tag'+i,16+i*45,494,54,116,'DOG TAGS, '+c.id,K.t[c.id]?'Handed over on the pad.':'Bring '+c.id+' home.',i===2?'Blood type: whisky.':'You wear them until morning.',!!K.t[c.id],'',[-4,3,-2,5,-3][i]));
  A('wings',1052,78,196,62,'AVIATOR WINGS','Earned at flight school.','You fell asleep in the ceremony.');A('bar',1108,146,84,36,'CW2','Chief Warrant Officer Two.','Nobody knows what you do. Good.');
  BARS.forEach((b,i)=>A('rb'+i,1044+(i%3)*71,196+(i/3|0)*24,69,21,b[0],b[1],'Worn over the left pocket.',!!K.r[i]));
  A('tape',1044,254,212,34,'NAME TAPE','One dollar at the post tailor.','',true,'<div class="kpt" style="padding:0;line-height:35px">'+call.replace(/[<&]/g,'')+'</div>');
  A('coin',1048,304,98,98,'NIGHT RAVENS COIN','Bring all five home.','Lose it and you are buying.',K.n>0);A('zip',1164,298,80,114,'LIGHTER','Earn 10 patches.','You do not even smoke.',P.count()>=10);}
export function addKitButtons(bunk,$){const s=el('style');s.textContent=CSS;document.head.append(s);
  const b=el('button','',null,'YOUR KIT');b.id='pzk';$('pzn').before(b);b.onclick=()=>bunk.open(()=>b.focus({preventScroll:true}));}
// under the citation: new ribbons, tonight's patches by name, and one last line
const LAST=[[o=>o.downs>2,'The Army would like its helicopters back.'],[o=>o.downs===2,'Two helicopters. Please bring change next time.'],[o=>o.downs===1,'You signed for that helicopter.'],[o=>o.loud,'Four hundred apology cards. Start writing.'],[o=>o.ally>=6,'You owe the ramen shop for twelve bowls.'],[()=>1,'You are grounded. Also, thank you.']];
export function table(m,o,P,got){setCall(o.name);const D=el('div','md-more'),line=s=>{el('div','',D).textContent=s;};line('ALL FIVE HOME. '+LAST.find(l=>l[0](o))[1]);
  if(got.length)line('NEW: '+got.map(i=>BARS[i][0]).join(', '));const N=P.night.slice(-12);if(N.length)line('TONIGHT: '+N.map(id=>SEW[id][0]).join(', '));m.querySelector('.md-stats').after(D);}
