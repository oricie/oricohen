// The patches and what else a pilot brings home: what they are for, who has earned them, the needle that sews them on, and the bunk where the kit is laid out.
// Kept between nights in localStorage; without it the kit lasts as long as the page.
import {COLS,ROWS,ORDER,RIM} from './sewn.js';import {CREW} from './crew.js';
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
      if(!K.p.bridge){const u=B.under(S.p);if(u){if(!under)under=G.run+.01;}else if(under){if(G.run-under<4&&Math.hypot(S.p.x-(api.ux||0),S.p.z-(api.uz||0))>3)api.give('bridge');under=0;}if(!u){api.ux=S.p.x;api.uz=S.p.z;}}},
    // end of a night brought home
    home(o){K.n++;const got=[];BARS.forEach((b,i)=>{if(b[2](o,K)){if(!K.r[i])got.push(i);K.r[i]=(K.r[i]||0)+1;}});put();return got;}};
  return api;}
document.head.append(Object.assign(document.createElement('style'),{textContent:`.ptc { display:block; background:var(--ptc) 0 0/${COLS*100}`}));
