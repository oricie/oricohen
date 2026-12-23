// Everything is synthesised: four buses (rotor and city beds, effects, radio, music) under one compressor, and a small
// sixteen-step sequencer whose mood follows the mission. Ported from the finished campaign in game/index.html.
export function createAudio(){
let AC=null,radioSpeaking=false;const AU={mode:0,bus:{}};const ST={menu:true,down:false,cockpit:false,roll:0,thr:0,alt:20,speed:0,mood:'menu'};
try{AU.mode=+(localStorage.getItem('onit-sound')||0)%3;}catch(e){}
function _env(g,t,a,v,d){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);}
// one shot of filtered noise: the building block of every gun, blast and drum
function _noise(o){if(!AC)return;const t=o.t||AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=AU.noise;s.loop=true;s.playbackRate.value=o.rate||1;f.type=o.type||'lowpass';f.frequency.setValueAtTime(o.f,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+o.d);f.Q.value=o.q||0.7;
  _env(g,t,o.a||0.002,o.v,o.d);s.connect(f);f.connect(g);g.connect(o.out||AU.bus.sfx);s.start(t,Math.random()*1.5);s.stop(t+(o.a||0.002)+o.d+0.03);}
function _tone(o){if(!AC)return;const t=o.t||AC.currentTime,s=AC.createOscillator(),g=AC.createGain();
  s.type=o.type||'sine';s.frequency.setValueAtTime(o.f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+(o.fd||o.d));if(o.det)s.detune.value=o.det;
  _env(g,t,o.a||0.003,o.v,o.d);let n=s;if(o.lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(o.lp,t);if(o.lp2)f.frequency.exponentialRampToValueAtTime(o.lp2,t+o.d);n.connect(f);n=f;}
  n.connect(g);g.connect(o.out||AU.bus.sfx);s.start(t);s.stop(t+(o.a||0.003)+o.d+0.03);}
const _far=d=>1/(1+Math.pow((d||0)/90,1.6));            // loudness with distance
function applySound(){if(!AC)return;const t=AC.currentTime;AU.master.gain.setTargetAtTime(AU.mode===2?0:0.9,t,0.05);AU.bus.music.gain.setTargetAtTime(AU.mode===0?0.5:0,t,0.1);}
function cycleSound(){AU.mode=(AU.mode+1)%3;try{localStorage.setItem('onit-sound',AU.mode);}catch(e){}applySound();return AU.mode;}
function startAudio(){
  if(AC){if(AC.state==='suspended'&&!document.hidden)try{AC.resume();}catch(e){}return;}
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    const sr=AC.sampleRate,nb=AU.noise=AC.createBuffer(1,2*sr,sr),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=5;comp.attack.value=0.004;comp.release.value=0.18;
    AU.master=AC.createGain();AU.master.gain.value=0;AU.master.connect(comp);comp.connect(AC.destination);
    AU.muf=AC.createBiquadFilter();AU.muf.type='lowpass';AU.muf.frequency.value=9000;AU.muf.connect(AU.master);          // the outside world, muffled in the cockpit and indoors
    ['beds','sfx','radio','music'].forEach(n=>{const g=AU.bus[n]=AC.createGain();g.gain.value=1;g.connect(n==='beds'?AU.muf:AU.master);});
    // ROTOR: one second of blade slap rendered to a loop. Four blades at 289 rpm pass 19 times a second; every
    // fourth is a touch heavier (one blade always tracks a little off), which is what makes it walk instead of buzz.
    {const b=AC.createBuffer(1,sr,sr),d=b.getChannelData(0);let l=0,l2=0;
     for(let i=0;i<sr;i++){const p=i/sr*20,k=p%1,n=Math.floor(p)%4;l+=(Math.random()*2-1-l)*0.045;l2+=(Math.random()*2-1-l2)*0.25;
       d[i]=(l*3.2+l2*0.35)*(0.25+Math.exp(-k*5.5)*(n?1:1.35))+Math.sin(k*2.6*Math.PI*2)*Math.exp(-k*6)*0.34;}
     const s=AU.rotSrc=AC.createBufferSource();s.buffer=b;s.loop=true;AU.rotor=AC.createGain();AU.rotor.gain.value=0;s.connect(AU.rotor);AU.rotor.connect(AU.bus.beds);s.start();}
    {AU.turb=AC.createGain();AU.turb.gain.value=0;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1900;f.Q.value=1.2;f.connect(AU.turb);AU.turb.connect(AU.bus.beds);
     AU.tw=[1480,1493,2230].map(fr=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=fr;o.connect(f);o.start();return [o,fr];});}
    const bed=(type,f,q)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(AU.bus.beds);s.start(0,Math.random());return {g,f:fl};};
    AU.wind=bed('bandpass',650,0.6);AU.city=bed('lowpass',210,0.4);
    setInterval(audioTick,60);applySound();
  }catch(e){}
}
// the beds follow what the aircraft is doing, and the music follows what the night is doing
let _cityEv=0;
function audioTick(){
  if(!AC||AC.state!=='running')return;
  const t=AC.currentTime,{menu,down,cockpit,roll,thr,alt}=ST,sp=Math.min(1.3,ST.speed/46);
  const set=(p,v,k)=>p.setTargetAtTime(v,t,k||0.15),dn=down,duck=radioSpeaking?0.6:1;
  set(AU.rotor.gain,(menu?0.05:dn?0:0.2+0.05*thr)*duck);set(AU.rotSrc.playbackRate,0.95+0.05*thr+Math.min(0.05,Math.abs(roll)*0.12),0.3);
  set(AU.turb.gain,menu||dn?0:0.006+0.007*thr);AU.tw.forEach(([o,f])=>set(o.frequency,f*(0.93+0.09*thr),0.4));
  set(AU.wind.g.gain,menu?0.01:0.02+0.12*sp*sp);set(AU.wind.f.frequency,420+520*sp);
  const cl=menu?0.35:Math.max(0,1-alt/130);set(AU.city.g.gain,0.13*cl);
  set(AU.muf.frequency,cockpit?1500:9000,0.2);
  if(!menu&&t>_cityEv){_cityEv=t+7+Math.random()*12;const v=0.05*cl,o=AU.bus.beds,r=Math.random();
    if(r<0.35)[0,0.24].forEach((d,i)=>[415,518].forEach(f=>_tone({f,t:t+d,a:0.02,d:i?0.4:0.12,v:v*0.5,type:'square',lp:900,out:o})));          // a horn, twice
    else if(r<0.6)for(let k=0;k<6;k++)_tone({f:k%2?770:960,t:t+k*0.65,a:0.03,d:0.6,v:v*0.4,type:'triangle',out:o});                             // pee-po: a Tokyo ambulance somewhere
    else if(r<0.8)for(let k=0;k<4;k++)_tone({f:2100,f2:1500,t:t+k*0.5,a:0.01,d:0.13,v:v*0.4,out:o});                                             // the crossing signal's cuckoo
    else _noise({f:300,f2:180,d:4,a:1.6,v:v*1.6,out:o});}                                                                                        // a train going over
  musicTick(t);
}
// ---- MUSIC. A small sequencer, sixteen steps to the bar, in the sound of the year: electric piano and a
// round synth bass over the IV-V-iii-vi every Japanese pop song of the eighties stood on, a gated snare
// and a driving pulse when they come for you, next to nothing in the searchlights.
const MU={step:0,next:0,mood:'',bar:0};
const _mf=n=>440*Math.pow(2,(n-69)/12);
const PROG=[[53,57,60,64],[55,59,62,65],[52,55,59,62],[57,60,64,67]],DARK=[[57,60,64],[57,60,65],[53,57,60],[52,56,59]];
function _ep(n,t,d,v,o){const f=_mf(n);_tone({f,t,d,v,a:0.004,out:o});_tone({f:f*2.001,t,d:d*0.5,v:v*0.35,out:o});_tone({f:f*7,t,d:0.09,v:v*0.09,out:o});}
function _bass(n,t,d,v,o,lp){_tone({f:_mf(n),t,d,v,type:'sawtooth',lp:lp||620,lp2:130,out:o});}
function _pad(ns,t,d,v,o){ns.forEach(n=>[-7,7].forEach(c=>_tone({f:_mf(n),det:c,t,a:d*0.35,d:d*0.8,v:v/ns.length,type:'sawtooth',lp:760,out:o})));}
function _kick(t,v,o){_tone({f:128,f2:44,fd:0.09,t,d:0.22,v,out:o});}
function _snare(t,v,o){_noise({t,f:1500,type:'highpass',d:0.05,v:v*0.5,out:o});_noise({t:t+0.004,f:2600,d:0.17,v:v,out:o});_tone({f:210,f2:150,t,d:0.1,v:v*0.6,out:o});}
function _hat(t,v,o){_noise({t,f:8200,type:'highpass',d:0.035,v,out:o});}
function _koto(n,t,d,v,o){const f=_mf(n);_tone({f:f*1.012,f2:f,fd:0.05,t,a:0.002,d,v,type:'triangle',out:o});_tone({f:f*3,t,d:d*0.25,v:v*0.2,out:o});}
const BPM={menu:76,fly:92,fight:126,finale:134,quiet:70,clock:112};
function musicTick(t){
  const m=ST.mood;
  if(m!==MU.mood){MU.mood=m;MU.step=0;MU.bar=0;MU.next=t+0.12;}
  if(!m||AU.mode!==0){MU.next=t+0.1;return;}
  if(MU.next<t)MU.next=t+0.05;
  const s16=60/BPM[m]/4;
  while(MU.next<t+0.22){const s=MU.step%16;MU.bar=Math.floor(MU.step/16);musicStep(m,s,MU.bar,MU.next,s16);MU.step++;MU.next+=s16;}
}
const LEAD=[[76,0],[74,3],[72,6],[74,8],[67,12]],LEAD2=[[72,0],[74,4],[76,6],[79,10]];
function musicStep(m,s,bar,t,q){
  const o=AU.bus.music,R=Math.random;
  if(m==='menu'||m==='fly'){
    const c=PROG[bar%4];
    if(s===0)_pad(c,t,q*16,0.05,o);
    if(s===0||s===6||(s===11&&bar%2))c.forEach((n,i)=>_ep(n+(i?0:12),t+i*0.012,1.3,0.05,o));
    if(s===0||s===7||s===10)_bass(c[0]-12,t,q*3,m==='fly'?0.15:0.08,o);
    if(m==='fly'){if(s===0||s===8||s===10)_kick(t,0.16,o);if(s===4||s===12)_snare(t,0.05,o);if(s%2===0)_hat(t,s%4===2?0.022:0.012,o);}
    if(bar%8>=4)(bar%2?LEAD:LEAD2).forEach(([n,k])=>{if(k===s)_tone({f:_mf(n),t,a:0.03,d:q*3.4,v:0.035,type:'triangle',out:o});});
  }else if(m==='fight'||m==='finale'){
    const c=DARK[bar%4],r=c[0]-24,F=m==='finale';
    _bass(s%4===2?r+12:r,t,q*0.9,0.17,o,s%4===0?1100:700);
    if(s%4===0)_kick(t,0.28,o);if(s===4||s===12)_snare(t,0.15,o);if(s%2)_hat(t,0.025,o);
    if(bar%4===3&&s>=12)_tone({f:190-(s-12)*22,f2:80,t,d:0.2,v:0.2,out:o});                       // toms into the turn
    if(s===0||s===3||s===6)c.forEach(n=>_tone({f:_mf(n),t,d:0.16,v:0.045,type:'sawtooth',lp:2400,lp2:500,out:o}));
    if(F&&s%2===0)_tone({f:_mf(c[(s/2)%3]+12+(s>8?12:0)),t,d:q*1.6,v:0.035,type:'square',lp:2600,out:o});
  }else if(m==='quiet'){
    if(s===0&&bar%2===0)_pad([45,52],t,q*30,0.07,o);
    if((s===0||s===10)&&R()<0.6)_koto([69,70,76,64][Math.floor(R()*4)]+12,t,1.8,0.03,o);
    if(s===0)_tone({f:55,t,a:0.01,d:0.5,v:0.1,out:o});if(s===2)_tone({f:52,t,a:0.01,d:0.4,v:0.07,out:o});       // a heartbeat
  }else if(m==='clock'){
    const r=[45,45,48,44][bar%4];_bass(s%4===3?r+12:r,t,q*0.8,s%2?0.07:0.14,o,800);
    if(s%4===0)_hat(t,0.05,o);if(s%4===2)_tone({f:1760,t,d:0.03,v:0.02,type:'square',out:o});if(s===0||s===8)_kick(t,0.2,o);
    if(s===0)_pad([57,60,64],t,q*14,0.05,o);
  }
}
// ---- radio: key-up click, squelch, a bed of hiss for as long as the line is on screen, squelch tail ----
function speakRadio(text,ms){
  if(!AC||radioSpeaking)return;radioSpeaking=true;
  const o=AU.bus.radio,t=AC.currentTime,d=Math.min(3.2,(ms||2000)/1000-0.5);
  _noise({f:2600,type:'highpass',d:0.035,v:0.06,out:o});_tone({f:900,f2:1700,d:0.06,v:0.03,type:'square',out:o});
  _noise({t:t+0.05,f:1700,type:'bandpass',q:0.8,a:0.05,d,v:0.03,out:o});
  _tone({f:1700,f2:650,t:t+d,d:0.07,v:0.028,type:'square',out:o});_noise({t:t+d,f:2200,type:'bandpass',q:2,d:0.09,v:0.06,out:o});
  setTimeout(()=>{radioSpeaking=false;},d*1000);
}
// ---- the guns, each with its own body ----
function sfx(dur,vol,fLow,fHigh){_noise({f:fHigh||fLow,type:fHigh?'highpass':'lowpass',d:dur,v:vol});}
function sfxGunshot(){                                    // M230: a slow, heavy 30 mm: thump, crack, brass
  _tone({f:165,f2:48,fd:0.07,d:0.1,v:0.34});_noise({f:2100,f2:500,d:0.06,v:0.3});_noise({f:4200,type:'highpass',d:0.018,v:0.16});
  if(Math.random()<0.3)_tone({t:AC?AC.currentTime+0.06:0,f:3400+Math.random()*900,d:0.05,v:0.012});}
function sfxRocketLaunch(big){
  _noise({f:big?500:900,f2:big?2600:3800,type:'bandpass',q:0.8,a:0.01,d:big?0.8:0.42,v:big?0.42:0.3});_tone({f:big?90:130,f2:40,d:0.22,v:big?0.4:0.22});_noise({f:3000,type:'highpass',d:0.03,v:0.2});}
function sfxExplosion(big,dist){if(!AC)return;const k=_far(dist||0)*(big?1:0.75),t=AC.currentTime+(dist||0)/340,d=big?1.9:1.1;      // you see it, then you hear it
  _noise({t,f:1500,type:'highpass',d:0.03,v:0.4*k});_noise({t,f:big?1100:800,f2:70,d,v:0.75*k});_noise({t:t+0.17,f:420,f2:60,a:0.05,d:d*1.3,v:0.3*k});
  _tone({t,f:big?76:92,f2:24,d:d*0.7,v:0.6*k});for(let i=0;i<(big?7:4);i++)_noise({t:t+0.15+Math.random()*d*0.7,f:2200+Math.random()*2000,type:'highpass',d:0.02,v:0.05*k});}
function sfxAim(d,dist){_tone({f:620,f2:1500,d,a:0.05,v:0.03+0.03*_far(dist),type:'triangle'});}         // his radar finding you: it climbs until he fires
function sfxEnemyGun(boat,dist){const k=_far(dist)+0.12;boat?(_tone({f:80,f2:30,d:0.5,v:0.5*k}),_noise({f:700,f2:120,d:0.5,v:0.4*k})):_noise({f:1500,f2:480,type:'bandpass',q:1.4,d:0.07,v:0.42*k});}
function sfxFriendGun(dist){_noise({f:760,f2:260,d:0.08,v:0.24*_far(dist)});}
function sfxHit(kill){_tone({f:kill?1300:2300+Math.random()*500,d:kill?0.18:0.035,v:0.045,type:'triangle'});}
function sfxHullHit(big){_noise({f:big?500:1100,f2:120,d:big?0.4:0.13,v:big?0.6:0.36});_tone({f:240,f2:90,d:0.12,v:0.2,type:'triangle'});}
function sfxWhip(){_noise({f:5200,f2:1500,type:'bandpass',q:2.5,d:0.1,v:0.16});}
function sfxAlarm(){for(let k=0;k<4;k++)_tone({t:AC?AC.currentTime+k*0.32:0,f:440,f2:880,d:0.28,a:0.03,v:0.07,type:'sawtooth',lp:1800});}
function sfxTick(){_tone({f:1250,d:0.05,v:0.06,type:'square',lp:2500});}
function sfxAboard(){[67,71,74].forEach((n,i)=>_ep(n,(AC?AC.currentTime:0)+i*0.09,1.2,0.09,AU.bus.sfx));}
function sfxHome(){[[65,69,72,76],[67,71,74,79],[72,76,79,84]].forEach((c,i)=>c.forEach(n=>_ep(n,(AC?AC.currentTime:0)+i*0.34,i===2?2.6:0.9,0.07,AU.bus.sfx)));}
const lockBeep=()=>_tone({f:1480,d:0.045,v:0.05,type:'square',lp:3200}),lockOn=()=>_tone({f:1480,a:0.01,d:0.42,v:0.05,type:'square',lp:3200}),dry=()=>_tone({f:260,f2:200,d:0.05,v:0.08,type:'square',lp:900}),winch=()=>_noise({f:900,f2:1100,type:'bandpass',q:5,d:0.12,v:0.05});
return{ST,noise:_noise,tone:_tone,start:startAudio,cycle:cycleSound,get mode(){return AU.mode;},radio:speakRadio,suspend(h){if(AC)try{h?AC.suspend():AC.resume();}catch(e){}},
  gun:sfxGunshot,rocket:sfxRocketLaunch,boom:sfxExplosion,aim:sfxAim,enemyGun:sfxEnemyGun,friendGun:sfxFriendGun,hit:sfxHit,hull:sfxHullHit,whip:sfxWhip,alarm:sfxAlarm,tick:sfxTick,aboard:sfxAboard,home:sfxHome,lockBeep,lockOn,dry,winch,
  // the great bell of the shrine, a cab horn, a mortar shell, the direction finder
  bell(){[98,196.6,247,311,523].forEach((f,i)=>_tone({f,d:4.5-i*.6,v:.13/(1+i*.5),a:.004}));_noise({f:900,f2:200,d:.12,v:.12});},horn(){[0,.2].forEach((d,i)=>[415,518].forEach(f=>_tone({f,t:AC?AC.currentTime+d:0,a:.01,d:i?.4:.12,v:.05,type:'square',lp:1400})));},
  thump(){_noise({f:420,f2:60,d:.3,v:.5});_tone({f:300,f2:900,d:1.1,a:.05,v:.03});},bloom(d){const v=_far(d);_noise({f:1500,f2:70,d:1.6,v:.7*v});for(let k=0;k<9;k++)_noise({t:AC?AC.currentTime+.35+Math.random()*1.2:0,f:4200,type:'bandpass',q:1.5,d:.05,v:.14*v});},find(k){_tone({f:420+k*900,d:.05+k*.05,v:.04+k*.03,type:'triangle'});},page(){_noise({f:3400,f2:1200,type:'bandpass',q:.8,d:.16,v:.1});}};}
