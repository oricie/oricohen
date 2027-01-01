// The roles of type.js in flight: the key that is needed now, the voices, what has just happened, hull and gas, and the marks round the picture.
import {createMarks,key,speech,moment,numbers,fontsReady,K} from './type.js';
// main.js waits for this before TAKE OFF works
export const sheetsReady=()=>fontsReady;
// the rows at the lower left; arms.js puts the weapons under hull and gas
export const board={rows:null};
const CSS=`
body:has(#tk.on) #kb,body:has(#tk.on) #rd,body:has(#tk.on) #msg,body.dn #hud #msg { visibility:hidden; }
#gr { display:flex; gap:calc(4px*var(--k)); } #gr u { flex:1; height:.66em; padding:0; border:1px solid rgba(222,218,207,.55); } #gr u::before { opacity:0; } #gr u.on { background:rgba(222,218,207,.95); }
#kt { right:calc(56px*var(--k)); bottom:calc(40px*var(--k)); text-align:right; font-weight:700; font-size:max(19px,calc(26px*var(--k))); line-height:1.1; letter-spacing:.04em; color:var(--wh); opacity:0; transition:opacity .4s; } #kt.on { opacity:1; transition-duration:.1s; } #kt small { display:block; font-weight:600; font-size:max(14px,.6em); letter-spacing:.12em; color:var(--gr); }
/* from the seat the aircraft has her own instruments */
.pit #kl,.pit #kt { display:none; }
/* touch: thumbs hold the lower corners. The rows go up under the order, the words stand over the buttons */
.touch #kl { left:calc(40px*var(--k)); bottom:auto; top:max(150px,calc(190px*var(--k))); pointer-events:auto; } .touch #kt { bottom:auto; top:calc(150px*var(--k)); right:18px; } .touch .ty-fr .pt,.touch .ty-fr .un { display:none; }
@media (max-width:600px) { .touch #kl { left:26px; top:212px; } .touch #hud .ty-say { bottom:272px; } .touch #hud .ty-key { bottom:364px; } .touch #hud .ty-mom { top:330px; } .touch #kt { top:300px; } }
@media (max-width:600px) { .touch #hud>#rdr { width:88px!important; right:14px; top:80px!important; } .touch #hud>#rdr canvas { height:88px; } .touch .tb.tm { right:14px!important; top:178px!important; } .touch .tb.tm+.tb.tm { top:230px!important; } }
@media (max-height:430px) { .touch #hud>#rdr { width:96px!important; } .touch #hud>#rdr canvas { height:68px; } }
@media (min-width:601px) { .touch #hud .ty-say { bottom:18px; } .touch #hud .ty-key { bottom:calc(26px + 80px*var(--k)); } }`;
export function createKit(hud){const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
  const marks=createMarks(hud),kb=key(hud,'kb'),say=speech(hud,'rd'),mom=moment(hud,'msg'),nums=board.rows=numbers(hud,'kl'),hull=nums.row('HULL'),gas=nums.row('GAS');gas('',1);const gr=document.getElementById('gr');nums.el.children[1].children[1].replaceWith(gr);
  const kt=document.createElement('div');kt.id='kt';kt.className='ty';kt.innerHTML='<span></span><small></small>';hud.append(kt);let s0=-1,k0=-1,upT=0,on=false,h0=-1;
  const ob={h:''},pr={k:'',t:''},ho={on:false,t:'',k:0,bad:false},way={s:0};let turn='';
  return{ob,pr,ho,way,mom,get k(){return K;},
    // what is asked for in this tick: a job in hand comes before a key
    sync(){let r=null;if(ho.on)r={id:'job',t:ho.t,p:ho.k,bad:ho.bad,now:1};else if(pr.k){const t=pr.t.split('|')[0];r={id:t,k:pr.k==='HF'?'MISSILE':pr.k==='RKT'?'ROCKET':pr.k,t,now:/^DROP FLARES/.test(t)};}
      const tn=r&&/^TURN TO/.test(r.id)?r.id:'';if(turn&&!tn&&kb.el.classList.contains('on'))kb.did(turn);turn=tn;kb(r);},
    radio:say,msg(t,c){if(t)mom({t,c:c==='#ff4a3c'?'rd':c==='#ffffff'?'am':''});},
    // the heading, and speed and height as on her own instruments
    air(kmh,m,yaw){marks.set(-(yaw||0)*57.2958,Math.round(Math.max(0,kmh)/1.852),Math.round(Math.max(0,m)*3.281/5)*5);},
    vitals(hp,score,kills){const h=Math.max(0,Math.ceil(hp));if(h!==h0){h0=h;hull(h,h/100,h<35?'rd':'');}
      const now=performance.now();if(score!==s0||kills!==k0){if(s0>=0&&(score!==s0||kills>k0))upT=now+2400;if(kills!==k0)kt.lastChild.textContent=kills>0?kills+(kills>1?' KILLS':' KILL'):'';s0=score;k0=kills;kt.firstChild.textContent=score.toLocaleString('en-US');}if(on!==now<upT){on=now<upT;kt.className=on?'ty on':'ty';}}};}
