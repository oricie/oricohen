// What stands under the citation at the end of the night.
import {BARS,SEW} from './patches.js';
const el=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;if(p)p.append(e);return e;};
let call='PILOT';export const setCall=n=>{call=n;};
// under the citation: new ribbons, tonight's patches by name, and one last line
const LAST=[[o=>o.downs>2,'The Army would like its helicopters back.'],[o=>o.downs===2,'Two helicopters. Please bring change next time.'],[o=>o.downs===1,'You signed for that helicopter.'],[o=>o.loud,'Four hundred apology cards. Start writing.'],[o=>o.ally>=6,'You owe the ramen shop for twelve bowls.'],[()=>1,'You are grounded. Also, thank you.']];
export function table(m,o,P,got){setCall(o.name);const D=el('div','md-more'),line=s=>{el('div','',D).textContent=s;};line('ALL FIVE HOME. '+LAST.find(l=>l[0](o))[1]);
  if(got.length)line('NEW: '+got.map(i=>BARS[i][0]).join(', '));const N=P.night.slice(-12);if(N.length)line('TONIGHT: '+N.map(id=>SEW[id][0]).join(', '));m.querySelector('.md-stats').after(D);}
