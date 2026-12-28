// Everything is synthesised. The heavy sounds (gun, blasts, rocket motors, glass, taiko) are baked once into short buffers, layer by layer, so a shot
// costs one source node; beds, radio and the sequencer are live nodes.
// Chain: beds and music (ducked by our own fire) + effects + their echo between the walls + radio -> low shelf -> glue -> limiter -> soft ceiling.
//   au.from(p) places the next sound (pan, distance, delay of sound); au.L.set / au.ST carry the listener and the state of the night
//   au.render(seconds, fn(api)) renders the same graph offline: feel.js measures levels and peaks on it
const SR=44100,TAU=6.283185;
const bake=(d,f,drive=1,g=1)=>{const n=d*SR|0,a=new Float32Array(n);for(let i=0;i<n;i++){const t=i/SR;a[i]=Math.tanh(f(t,i)*drive)*g*Math.min(1,(n-i)/600);}return a;};
const N=()=>Math.random()*2-1,lp=()=>{let y=0;return(x,f)=>y+=(x-y)*Math.min(1,f*TAU/SR);},hp=()=>{let y=0;return(x,f)=>{y+=(x-y)*Math.min(1,f*TAU/SR);return x-y;};};
const sweep=(f0,f1,k)=>{let p=0;return t=>{p+=(f1+(f0-f1)*Math.exp(-t*k))/SR;return Math.sin(p*TAU);};},ping=(F,k)=>t=>{let s=0;for(let i=0;i<F.length;i++)s+=Math.sin(t*F[i]*TAU+i)*Math.exp(-t*k*(1+i*.35));return s/F.length;};
function samples(){const S={};
  // 30 mm: crack, a wide blast, a chest thump that drops an octave, then the bolt and the chain
  S.gun=[0,1,2,3].map(v=>{const a=lp(),b=lp(),c=hp(),w=sweep(150+v*7,47,34),u=sweep(74,38,14),m=ping([1710+v*60,2630,4180,5900],46),m2=ping([980,1530+v*40,3300],38);return bake(.62,t=>{const n=N();return c(n,2600)*Math.exp(-t*150)*1.5+a(n,900+5600*Math.exp(-t*30))*Math.exp(-t*17)*3.1+w(t)*Math.exp(-t*17)*1.05+u(t)*Math.exp(-t*11)*.42+b(N(),240)*Math.exp(-t*6.5)*1.5+(t>.02?m(t-.02)*.16:0)+(t>.058?m2(t-.058)*.22:0);},2.1,.82);});
  // blasts: 0 small, 1 rocket, 2 missile or aircraft, 3 the great one
  S.boom=[[1.3,74,900],[2.4,64,1500],[3.6,56,2000],[4.8,48,2400]].map(([d,f,o],v)=>{const a=lp(),b=lp(),c=hp(),e=lp(),w=sweep(f*2.3,f*.42,7-v),u=sweep(f,21,2.2),k=5.2/d;let cr=0;return bake(d,t=>{const n=N(),q=N();if(Math.random()<.0011*Math.exp(-t*1.3))cr=1;cr*=.994;return c(n,1800)*Math.exp(-t*70)*1.7+a(n,190+o*1.5*Math.exp(-t*(4.6-v*.7)))*Math.exp(-t*k)*4.2*(1-.25*Math.exp(-t*9))+w(t)*Math.exp(-t*(7-v))*1.5+u(t)*Math.exp(-t*k*1.6)*.7+b(q,140)*(1-Math.exp(-t*6))*Math.exp(-t*k*.8)*2.4+e(q,2600)*cr*Math.exp(-t*1.2)*.9;},1.7,.95);});
  // rocket: a thump in the tube, a tearing hiss that falls away
  S.rkt=[0,1].map(v=>{const a=lp(),b=hp(),c=lp(),w=sweep(170,46,24);return bake(1.35,t=>{const n=N();return w(t)*Math.exp(-t*13)*1.4+c(n,420)*Math.exp(-t*9)*1.6+b(a(n,1200+5200*Math.exp(-Math.pow((t-.10)*5,2))-v*250),500)*Math.min(1,t*30)*Math.exp(-t*3.1)*1.5*(.75+.25*Math.sin(t*520+Math.sin(t*90)*3));},1.5,.8);});
  // missile: the rail lets go, a breath of nothing, then the motor lights
  S.hf=[bake(2.6,(()=>{const a=lp(),b=lp(),w=sweep(120,34,8),m=ping([420,910,1480,2300],24);return t=>{const q=t-.24,n=N();return m(t)*Math.exp(-t*9)*.9+(q>0?w(q)*Math.exp(-q*5)*1.5+a(n,500+4200*Math.exp(-q*1.9))*Math.min(1,q*60)*Math.exp(-q*1.55)*1.7+b(n,160)*Math.exp(-q*1.8)*2.2:0);};})(),1.6,.88)];
  S.glass=[0,1].map(()=>{const P=[];for(let i=0;i<34;i++){const t=Math.pow(Math.random(),1.7)*.75;P.push([t,2600+Math.random()*7200,14+Math.random()*34,(1-t)*.34]);}const c=hp();return bake(1.05,t=>{let s=c(N(),3400)*Math.exp(-t*26)*.8;for(const p of P){const q=t-p[0];if(q>0&&q<.3)s+=Math.sin(q*p[1]*TAU)*Math.exp(-q*p[2])*p[3];}return s;},1.1,.6);});
  S.zap=[bake(.55,(()=>{const c=hp();let g=0;return(t,i)=>{if(i%420===0)g=Math.random()<.62*Math.exp(-t*2.4)?1:0;return(c(N(),2200)*.6+Math.sign(Math.sin(t*100*TAU))*.35*Math.sin(t*1900))*g;};})(),1.3,.55)];
  S.splash=[bake(1.7,(()=>{const a=lp(),c=hp();return t=>c(a(N(),900+3600*Math.exp(-t*3)),260)*(1-Math.exp(-t*50))*Math.exp(-t*2.3)*2.2*(.7+.3*Math.sin(t*37+Math.sin(t*61)*4));})(),1.2,.6)];
  S.shell=[0,1,2].map(v=>{const f=2850+v*420,m=ping([f,f*1.51,f*2.27,f*3.1],15);return bake(.42,t=>m(t)*.9+(t>.13?m(t-.13)*.45:0)+(t>.21?m(t-.21)*.2:0),1.2,.42);});
  S.tick=[bake(.09,(()=>{const m=ping([1450,2310,3720],70),c=hp();return t=>m(t)+c(N(),3000)*Math.exp(-t*240)*.6;})(),1.6,.5)];
  // the kill: a stencil hammered on to a panel
  S.clunk=[bake(.5,(()=>{const m=ping([212,371,588,934,1490],17),w=sweep(130,52,30),c=lp();return t=>w(t)*Math.exp(-t*24)*.7+m(t)*2.4+c(N(),2400)*Math.exp(-t*85)*1.2;})(),1.7,.8)];
  S.taiko=[[88,52,.9],[66,34,1.5],[190,150,.22]].map(([a,b,d])=>{const w=sweep(a*1.5,b,18),c=lp();return bake(d,t=>w(t)*Math.exp(-t*5.5/d)*1.1+Math.sin(t*(a*2.9)*TAU)*Math.exp(-t*19)*.5+c(N(),2600)*Math.exp(-t*60)*1.9,1.9,.72);});
  S.heart=[bake(.6,(()=>{const w=sweep(74,38,14),q=sweep(66,34,14);return t=>w(t)*Math.exp(-t*16)+(t>.24?q(t-.24)*Math.exp(-(t-.24)*18)*.75:0);})(),1.8,.9)];
  S.whip=[0,1].map(v=>{const a=lp(),c=hp();return bake(.3,t=>{const q=(t-.05)*16;return c(a(N(),6400*Math.exp(-q*q*.12)+700),900)*Math.exp(-q*q*(q<0?3:.35))*2.3+(t<.012?N()*.9:0);},1.3,.75);});
  // four blades at 289 rpm: every fourth slap a little heavier, so it walks instead of buzzing. One second, looped
  S.rotor=[(()=>{const a=lp(),b=lp(),d=new Float32Array(SR);for(let i=0;i<SR;i++){const p=i/SR*20,k=p%1,n=Math.floor(p)%4,h=n?1:1.32;d[i]=Math.tanh(a(N(),330)*2.6*(.2+Math.exp(-k*5.5)*h)+b(N(),2300)*.16*(.2+Math.exp(-k*9)*h)+Math.sin(k*1.55*TAU)*Math.exp(-k*4.4)*.62*h+Math.sin(k*3.4*TAU)*Math.exp(-k*8)*.2);}return d;})()];
  // the street answers: early slaps, then a grey tail that loses its top
  S.ir=[(()=>{const n=SR*2.3|0,L=new Float32Array(n),R=new Float32Array(n);for(const d of[L,R]){const a=lp();for(let i=0;i<n;i++){const t=i/SR;d[i]=a(N(),300+5200*Math.exp(-t*3.2))*Math.exp(-t*2.6)*(1-Math.exp(-t*40))*.5;}for(let k=0;k<9;k++){const q=(.03+Math.random()*.26)*SR|0;for(let i=0;i<90;i++)d[q+i]+=N()*.5*Math.exp(-i/25)*(1-k*.08);}}return[L,R];})()];
  return S;}
const WK=typeof window!=='undefined'&&!!window.__walk;   // the street page: no rotor, no music, the city itself
export function createAudio(){
let AC=null,radioSpeaking=false;const AU={mode:0,bus:{},off:0,g:null};const ST={menu:true,down:false,cockpit:false,roll:0,thr:0,alt:20,speed:0,mood:'menu',heat:0,hp:100,wide:12,open:0,er:0,erD:200,erV:0,erPan:0};
try{AU.mode=+(localStorage.getItem('onit-sound')||0)%3;}catch(e){}
const SMP=samples(),now=()=>AC?AC.currentTime+AU.off:0,L={x:0,y:0,z:0,yaw:0,set(p,y){L.x=p.x;L.y=p.y;L.z=p.z;L.yaw=y;}};let PAN=0,DIST=0;
function _env(g,t,a,v,d){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);}
function _noise(o){if(!AC)return;const t=o.t||now(),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=AU.noise;s.loop=true;s.playbackRate.value=o.rate||1;f.type=o.type||'lowpass';f.frequency.setValueAtTime(o.f,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+o.d);f.Q.value=o.q||0.7;
  _env(g,t,o.a||0.002,o.v,o.d);s.connect(f);f.connect(g);g.connect(o.out||AU.bus.sfx);s.start(t,Math.random()*1.5);s.stop(t+(o.a||0.002)+o.d+0.03);}
function _tone(o){if(!AC)return;const t=o.t||now(),s=AC.createOscillator(),g=AC.createGain();
  s.type=o.type||'sine';s.frequency.setValueAtTime(o.f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+(o.fd||o.d));if(o.det)s.detune.value=o.det;
  _env(g,t,o.a||0.003,o.v,o.d);let n=s;if(o.lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(o.lp,t);if(o.lp2)f.frequency.exponentialRampToValueAtTime(o.lp2,t+o.d);n.connect(f);n=f;}
  n.connect(g);g.connect(o.out||AU.bus.sfx);s.start(t);s.stop(t+(o.a||0.003)+o.d+0.03);}
// one baked sound. v gain, r rate, pan -1..1, e echo send, cut low pass (distance, walls), out bus
let live=0;function _play(n,v,o={}){if(!AC||v<.004||live>44&&v<.3)return;const B=AU.buf[n],b=B[Math.random()*B.length|0],k=o.b!==undefined?B[o.b]:b,t=o.t||now(),s=AC.createBufferSource(),g=AC.createGain();s.buffer=k;s.playbackRate.value=(o.r||1)*(1+(Math.random()-.5)*(o.j===undefined?.06:o.j));g.gain.value=v;let q=s;
  if(o.cut&&o.cut<9000){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=o.cut;q.connect(f);q=f;}q.connect(g);let m=g;if(o.pan){const p=AC.createStereoPanner();p.pan.value=o.pan;g.connect(p);m=p;}m.connect(o.out||AU.bus.sfx);
  if(o.e){const e=AC.createGain();e.gain.value=o.e;m.connect(e);e.connect(AU.echo);}live++;s.onended=()=>{live--;};s.start(t);}
const _far=d=>1/(1+Math.pow((d||0)/90,1.6)),_cut=d=>d>25?Math.max(500,11000*Math.exp(-d/95)):0;            // loudness and brightness with distance
const here=()=>{const r={pan:PAN,d:DIST};PAN=0;DIST=0;return r;};
// our own fire pushes the city, the rotor and the music down for a moment: that hole is what makes it loud
function duck(k,hold,rel){if(!AC)return;const t=now(),g=AU.duck.gain;if(t<AU.dT&&k>=AU.dK)return;AU.dT=t+hold;AU.dK=k;g.cancelScheduledValues(t);g.setTargetAtTime(k,t,.008);g.setTargetAtTime(1,t+hold,rel);}
function applySound(){if(!AC)return;const t=AC.currentTime;AU.master.gain.setTargetAtTime(AU.mode===2?0:0.9,t,0.05);AU.bus.music.gain.setTargetAtTime(AU.mode===0?0.62:0,t,0.1);}
function cycleSound(){AU.mode=(AU.mode+1)%3;try{localStorage.setItem('onit-sound',AU.mode);}catch(e){}applySound();return AU.mode;}
function build(){
    const sr=AC.sampleRate,nb=AU.noise=AC.createBuffer(1,2*sr,sr),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    AU.buf={};for(const k in SMP)if(k!=='ir')AU.buf[k]=SMP[k].map(a=>{const b=AC.createBuffer(1,a.length,SR);b.copyToChannel(a,0);return b;});
    const G=v=>{const g=AC.createGain();g.gain.value=v===undefined?1:v;return g;},C=(th,ra,at,re,kn)=>{const c=AC.createDynamicsCompressor();c.threshold.value=th;c.ratio.value=ra;c.attack.value=at;c.release.value=re;c.knee.value=kn;return c;};
    AU.master=G(0);const low=AC.createBiquadFilter();low.type='lowshelf';low.frequency.value=95;low.gain.value=.5;const sub=AC.createBiquadFilter();sub.type='highpass';sub.frequency.value=24;
    const glue=C(-15,3,.012,.16,10),mk=G(.62),lim=C(-5,20,.001,.09,0),pre=G(.92),sh=AC.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i-1024)/1024,a=Math.abs(x);cv[i]=Math.sign(x)*(a<.7?a:.7+.24*Math.tanh((a-.7)/.24));}sh.curve=cv;
    AU.master.connect(sub);sub.connect(low);low.connect(glue);glue.connect(mk);mk.connect(lim);lim.connect(pre);pre.connect(sh);sh.connect(AC.destination);
    AU.duck=G(1);AU.duck.connect(AU.master);AU.dT=0;AU.dK=1;
    AU.muf=AC.createBiquadFilter();AU.muf.type='lowpass';AU.muf.frequency.value=9000;AU.muf.connect(AU.duck);          // the outside world, muffled in the cockpit and indoors
    AU.sf=AC.createBiquadFilter();AU.sf.type='lowpass';AU.sf.frequency.value=17000;AU.sf.connect(AU.master);
    for(const [n,o] of [['beds',AU.muf],['sfx',AU.sf],['radio',AU.master],['music',AU.duck]]){const g=AU.bus[n]=G(n==='radio'?3.4:1);   // the voice line has to carry over the rotor: measured with feel.js sound
      g.connect(o);}
    // the echo: two slaps from the walls either side (as far apart as the street is wide) and the block behind them
    AU.echo=G(1);AU.eL=AC.createDelay(1.2);AU.eR=AC.createDelay(1.2);AU.eL.delayTime.value=.08;AU.eR.delayTime.value=.11;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=2600;AU.fb=G(.36);AU.slap=G(.5);AU.tail=G(.55);const pl=AC.createStereoPanner(),pr=AC.createStereoPanner();pl.pan.value=-.75;pr.pan.value=.75;
    AU.echo.connect(fl);fl.connect(AU.eL);AU.eL.connect(pl);AU.eL.connect(AU.eR);AU.eR.connect(pr);AU.eR.connect(AU.fb);AU.fb.connect(AU.eL);pl.connect(AU.slap);pr.connect(AU.slap);AU.slap.connect(AU.sf);
    const cn=AC.createConvolver(),ib=AC.createBuffer(2,SMP.ir[0][0].length,SR);ib.copyToChannel(SMP.ir[0][0],0);ib.copyToChannel(SMP.ir[0][1],1);if(sr===SR){cn.buffer=ib;}else{const n=ib.length*sr/SR|0,rb=AC.createBuffer(2,n,sr);for(let c=0;c<2;c++){const a=ib.getChannelData(c),d=rb.getChannelData(c);for(let i=0;i<n;i++)d[i]=a[Math.min(a.length-1,i*SR/sr|0)];}cn.buffer=rb;}
    AU.echo.connect(cn);cn.connect(AU.tail);AU.tail.connect(AU.sf);
    const loop=(k,out)=>{const s=AC.createBufferSource(),g=G(0);s.buffer=AU.buf[k][0];s.loop=true;s.connect(g);g.connect(out);s.start();return{s,g};};
    {const r=loop('rotor',AU.bus.beds);AU.rotSrc=r.s;AU.rotor=r.g;}
    // the nearest gunship: its own rotor, higher and harder, panned and bent by Doppler
    {const f=AC.createBiquadFilter(),p=AC.createStereoPanner();f.type='lowpass';f.frequency.value=2000;f.connect(p);p.connect(AU.muf);const r=loop('rotor',f);AU.er=r;AU.erF=f;AU.erP=p;}
    {AU.turb=G(0);const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1900;f.Q.value=1.2;f.connect(AU.turb);AU.turb.connect(AU.bus.beds);
     AU.tw=[1480,1493,2230].map(fr=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=fr;o.connect(f);o.start();return [o,fr];});}
    const bed=(type,f,q)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=G(0);s.connect(fl);fl.connect(g);g.connect(AU.bus.beds);s.start(0,Math.random());return {g,f:fl};};
    AU.wind=bed('bandpass',650,0.6);AU.city=bed('lowpass',210,0.4);AU.hum=bed('bandpass',1150,.5);}
function startAudio(){
  if(AC){if(AC.state==='suspended'&&!document.hidden)try{AC.resume();}catch(e){}return;}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();build();setInterval(audioTick,60);applySound();}catch(e){}
}
async function render(dur,fn,mood){const keep=[AC,{...AU},{...AU.bus},live,radioSpeaking,{...MU}],K=['master','muf','sf','echo','duck','buf','noise','rotSrc','rotor','er','erF','erP','turb','tw','wind','city','hum','eL','eR','fb','slap','tail','dT','dK'];
  const ctx=AC=new OfflineAudioContext(2,dur*SR|0,SR);AU.bus={};live=0;radioSpeaking=false;build();AU.master.gain.value=.9;AU.bus.music.gain.value=.62;AU.mode=0;const at=(t,f)=>{AU.off=t;f(api);AU.off=0;};if(mood){MU.mood='';for(let t=0;t<dur-.1;t+=.06){AU.off=t;beds(t);musicTick(t);}AU.off=0;}fn(api,at);const b=await ctx.startRendering();
  AC=keep[0];for(const k of K)AU[k]=keep[1][k];AU.bus=keep[2];AU.mode=keep[1].mode;AU.off=0;live=keep[3];radioSpeaking=keep[4];Object.assign(MU,keep[5]);return b;}
// the beds follow what the aircraft is doing, and the music follows what the night is doing
let _cityEv=0,_hb=0;
function audioTick(){if(!AC||AC.state!=='running')return;beds(AC.currentTime);musicTick(AC.currentTime);}
function beds(t){
  const {menu,down,cockpit,roll,thr,alt}=ST,sp=Math.min(1.3,ST.speed/46);
  const set=(p,v,k)=>{if(Number.isFinite(v))p.setTargetAtTime(v,t,k||0.15);},dn=down,duck=radioSpeaking?0.6:1;
  set(AU.rotor.gain,(menu?(WK?0:0.05):dn?0:0.235+0.05*thr+Math.min(.07,Math.abs(roll)*.1))*duck);set(AU.rotSrc.playbackRate,0.95+0.05*thr+Math.min(0.05,Math.abs(roll)*0.12),0.3);
  set(AU.er.g.gain,menu||dn?0:ST.er*.42*_far(ST.erD*1.5),.1);set(AU.er.s.playbackRate,1.22*Math.max(.7,Math.min(1.45,1/(1+ST.erV/340*1.8))),.08);set(AU.erF.frequency,Math.max(300,5200*Math.exp(-ST.erD/70)),.1);set(AU.erP.pan,ST.erPan,.08);
  set(AU.turb.gain,menu||dn?0:0.006+0.007*thr);AU.tw.forEach(([o,f])=>set(o.frequency,f*(0.93+0.09*thr),0.4));
  set(AU.wind.g.gain,menu?0.01:0.02+0.12*sp*sp);set(AU.wind.f.frequency,420+520*sp);
  const cl=menu?(WK?1:0.35):Math.max(0,1-alt/130);set(AU.city.g.gain,0.13*cl);set(AU.hum.g.gain,.012*cl*cl);
  set(AU.muf.frequency,cockpit?1500:9000,0.2);set(AU.sf.frequency,cockpit?5200:17000,.2);set(AU.bus.sfx.gain,radioSpeaking?.86:1,.1);
  {const w=Math.max(6,Math.min(60,ST.wide)),o=ST.open;set(AU.eL.delayTime,(w*1.7+o*70)/340,.25);set(AU.eR.delayTime,(w*2.3+o*96)/340,.25);set(AU.fb.gain,.42-.3*o,.3);set(AU.slap.gain,.62-.36*o,.3);set(AU.tail.gain,.62-.3*o,.3);}
  if(!menu&&!dn&&ST.hp<34&&t>_hb&&ST.hp>0){_hb=t+.62+ST.hp*.014;_play('heart',.62,{j:0,t});}
  if((!menu||WK)&&t>_cityEv){_cityEv=t+7+Math.random()*12;const v=0.05*cl,o=AU.bus.beds,r=Math.random();
    if(r<0.35)[0,0.24].forEach((d,i)=>[415,518].forEach(f=>_tone({f,t:t+d,a:0.02,d:i?0.4:0.12,v:v*0.5,type:'square',lp:900,out:o})));          // a horn, twice
    else if(r<0.6)for(let k=0;k<6;k++)_tone({f:k%2?770:960,t:t+k*0.65,a:0.03,d:0.6,v:v*0.4,type:'triangle',out:o});                             // pee-po: a Tokyo ambulance somewhere
    else if(r<0.8)for(let k=0;k<4;k++)_tone({f:2100,f2:1500,t:t+k*0.5,a:0.01,d:0.13,v:v*0.4,out:o});                                             // the crossing signal's cuckoo
    else _noise({f:300,f2:180,d:4,a:1.6,v:v*1.6,out:o});}                                                                                        // a train going over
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
function musicTick(t){if(WK)return;
  const m=ST.mood;
  if(m!==MU.mood){MU.mood=m;MU.step=0;MU.bar=0;MU.next=t+0.12;}
  if(!m||AU.mode!==0){MU.next=t+0.1;return;}
  if(MU.next<t)MU.next=t+0.05;
  const s16=60/BPM[m]/4;
  while(MU.next<t+0.22){const s=MU.step%16;MU.bar=Math.floor(MU.step/16);musicStep(m,s,MU.bar,MU.next,s16);MU.step++;MU.next+=s16;}
}
const LEAD=[[76,0],[74,3],[72,6],[74,8],[67,12]],LEAD2=[[72,0],[74,4],[76,6],[79,10]];
const _tk=(b,t,v,o)=>_play('taiko',v*.52,{b,t,out:o,e:.16,j:.02});
function _brass(ns,t,d,v,o){ns.forEach(n=>[-9,8].forEach(c=>_tone({f:_mf(n),det:c,t,a:.02,d,v:v/ns.length,type:'sawtooth',lp:3400,lp2:420,out:o})));}
function musicStep(m,s,bar,t,q){
  const o=AU.bus.music,R=Math.random,H=ST.heat;
  if(m==='menu'||m==='fly'){
    const c=PROG[bar%4];
    if(s===0)_pad(c,t,q*16,0.05,o);
    if(s===0||s===6||(s===11&&bar%2))c.forEach((n,i)=>_ep(n+(i?0:12),t+i*0.012,1.3,0.05,o));
    if(s===0||s===7||s===10)_bass(c[0]-12,t,q*3,m==='fly'?0.15:0.08,o);
    if(m==='fly'){if(s===0||s===8||s===10)_kick(t,0.16,o);if(s===4||s===12)_snare(t,0.05,o);if(s%2===0)_hat(t,s%4===2?0.022:0.012,o);
      if(H>.22){if(s===0)_tk(1,t,.22+H*.3,o);if(s===6||s===14)_tk(0,t,.10+H*.2,o);}}
    if(bar%8>=4)(bar%2?LEAD:LEAD2).forEach(([n,k])=>{if(k===s)_tone({f:_mf(n),t,a:0.03,d:q*3.4,v:0.035,type:'triangle',out:o});});
  }else if(m==='fight'||m==='finale'){
    // the drums carry it. Danger adds players: first the great drum, then the small one, the pulse, the brass, the bells
    const c=DARK[bar%4],r=c[0]-24,F=m==='finale',h=F?1:H,fill=bar%4===3&&s>=8;
    if(s===0||s===10&&bar%2)_tk(1,t,.62,o);if(s===3||s===6||s===12)_tk(0,t,.40+.12*h,o);if(h>.3&&(s===8||s===11||s===14&&bar%2))_tk(0,t,.30+.2*h,o);
    if(h>.15&&(s%2===0||h>.7))_tk(2,t,(s%4===0?.22:.12)*(.5+h*.6),o);if(fill)_tk(s%4<2?0:1,t,.30+(s-8)*.04,o);
    _bass(s%4===2?r+12:r,t,q*0.9,.13+.06*h,o,s%4===0?1200:600+500*h);
    if(s===4||s===12){_snare(t,.10+.09*h,o);_noise({t:t+.01,f:1800,d:.2,v:.05+.05*h,out:o});}
    if(h>.35&&(s===0||s===3||s===6))_brass(c.map(n=>n+(s===6?0:0)),t,.2,.13*h,o);
    if(h>.6&&s%2===0)_tone({f:_mf(c[(s/2)%3]+12+(s>8?12:0)),t,d:q*1.6,v:0.03,type:'square',lp:2600,out:o});
    if(h>.8&&bar%4<2&&(s===0||s===8))_brass([c[0]+12,c[2]+12],t,q*7,.09,o);
  }else if(m==='quiet'){
    if(s===0&&bar%2===0)_pad([45,52],t,q*30,0.07,o);
    if((s===0||s===10)&&R()<0.6)_koto([69,70,76,64][Math.floor(R()*4)]+12,t,1.8,0.03,o);
    if(s===0)_tk(1,t,.13,o);if(s===2)_tk(1,t,.08,o);
  }else if(m==='clock'){
    const r=[45,45,48,44][bar%4];_bass(s%4===3?r+12:r,t,q*0.8,s%2?0.07:0.14,o,800);
    if(s%4===0)_hat(t,0.05,o);if(s%4===2)_tone({f:1760,t,d:0.03,v:0.02,type:'square',out:o});if(s===0||s===8)_tk(1,t,.42,o);if(s===6||s===14)_tk(0,t,.3,o);if(H>.3&&s%2)_tk(2,t,.12,o);
    if(s===0)_pad([57,60,64],t,q*14,0.05,o);
  }
}
// ---- radio: key-up click, squelch, a bed of hiss for as long as the line is on screen, a clipped murmur of a voice, squelch tail ----
function speakRadio(text,ms){
  if(!AC||radioSpeaking)return;radioSpeaking=true;
  const o=AU.bus.radio,t=now(),d=Math.min(3.2,(ms||2000)/1000-0.5);
  _noise({f:2600,type:'highpass',d:0.035,v:0.07,out:o});_tone({f:900,f2:1700,d:0.06,v:0.03,type:'square',out:o});
  _noise({t:t+0.03,f:2100,type:'bandpass',q:0.6,a:0.01,d:.12,v:0.09,out:o});_noise({t:t+0.05,f:1700,type:'bandpass',q:0.8,a:0.05,d,v:0.028,out:o});
  _tone({f:1700,f2:650,t:t+d,d:0.07,v:0.028,type:'square',out:o});_noise({t:t+d,f:2400,type:'bandpass',q:1.2,a:.004,d:0.14,v:0.10,out:o});
  setTimeout(()=>{radioSpeaking=false;},d*1000);
}
// ---- every weapon with its own body. ST.wide and ST.open shape the answer of the street ----
let shot=0;function sfxGunshot(){_play('gun',.74,{b:shot++%4,e:.34,j:.035});duck(.55,.12,.22);}
function sfxRocketLaunch(big,side=0){if(big){_play('hf',.82,{e:.3});duck(.5,.7,.4);}else{_play('rkt',.66,{e:.3,pan:side*.35,j:.09});duck(.6,.2,.3);}}
function sfxExplosion(big,dist){if(!AC)return;const h=here(),d=dist||0,k=Math.min(1,_far(d)*1.12),t=now()+d/340,z=big===3?3:big?2:1;      // you see it, then you hear it
  _play('boom',k*(z===1?.8:.96),{b:z,t,pan:h.pan*.6,cut:_cut(d),e:.32,j:.1});if(k>.45){_noise({t:t+.5,f:240,f2:60,a:.2,d:2.2,v:.18*k});duck(z>1?.32:.5,.3+d/340,z>1?.7:.4);}}
function sfxAim(d,dist){_tone({f:620,f2:1500,d,a:0.05,v:0.03+0.03*_far(dist),type:'triangle'});}         // his radar finding you: it climbs until he fires
function sfxEnemyGun(boat,dist){const h=here(),k=_far(dist)+.1;_play('gun',(boat?.5:.34)*k,{r:boat?.8:1.42,pan:h.pan*.8,cut:Math.max(900,_cut(dist)||9000),e:.2});}
function sfxFriendGun(dist){const h=here();_play('gun',.3*_far(dist),{r:1.25,pan:h.pan*.8,cut:_cut(dist)||7000,e:.2});}
let hitT=0;function sfxHit(){const t=now();if(t-hitT<.055&&t>=hitT)return;hitT=t;_play('tick',.24,{r:1.1,j:.25});}
function sfxHullHit(big){const h=here();_play('clunk',big?.9:.55,{r:big?.7:1.25,pan:h.pan*.7,j:.25});_play('gun',big?.4:.16,{r:.8,cut:1600,pan:h.pan*.7});if(big)duck(.4,.3,.5);}
function sfxWhip(){const h=here();_play('whip',.5,{pan:h.pan,j:.3});}
function sfxAlarm(){for(let k=0;k<4;k++)_tone({t:AC?now()+k*0.32:0,f:440,f2:880,d:0.28,a:0.03,v:0.07,type:'sawtooth',lp:1800});}
function sfxTick(){_tone({f:1250,d:0.05,v:0.06,type:'square',lp:2500});}
function sfxAboard(){[67,71,74].forEach((n,i)=>_ep(n,now()+i*0.09,1.2,0.09,AU.bus.sfx));}
function sfxHome(){[[65,69,72,76],[67,71,74,79],[72,76,79,84]].forEach((c,i)=>c.forEach(n=>_ep(n,now()+i*0.34,i===2?2.6:0.9,0.07,AU.bus.sfx)));}
const lockBeep=()=>_tone({f:1480,d:0.045,v:0.05,type:'square',lp:3200}),lockOn=()=>_tone({f:1480,a:0.01,d:0.42,v:0.05,type:'square',lp:3200}),dry=()=>{_play('clunk',.3,{r:2.1});_tone({f:260,f2:200,d:0.05,v:0.08,type:'square',lp:900});},winch=()=>_noise({f:900,f2:1100,type:'bandpass',q:5,d:0.12,v:0.05});
const one=(n,v,o)=>dist=>{const h=here(),d=dist===undefined?h.d:dist;_play(n,v*_far(d*1.3),{pan:h.pan*.8,cut:_cut(d),e:.14,j:.2,...o});};
let alT=0;const api={ST,noise:_noise,tone:_tone,L,start:startAudio,render,foot(run){_noise({f:run?1500:1150,f2:260,d:.07,v:run?.085:.05,q:.9});_noise({f:3200,type:'highpass',d:.03,v:.012,t:now()+.02});},cycle:cycleSound,get mode(){return AU.mode;},radio:speakRadio,suspend(h){if(AC)try{h?AC.suspend():AC.resume();}catch(e){}},
  from(p){const dx=p.x-L.x,dz=p.z-L.z,d=Math.hypot(dx,dz);DIST=Math.hypot(d,p.y-L.y);PAN=d<2?0:(dx*Math.cos(L.yaw)-dz*Math.sin(L.yaw))/d;return api;},
  gun:sfxGunshot,rocket:sfxRocketLaunch,boom:sfxExplosion,aim:sfxAim,enemyGun:sfxEnemyGun,friendGun:sfxFriendGun,hit:sfxHit,hull:sfxHullHit,whip:sfxWhip,alarm:sfxAlarm,tick:sfxTick,aboard:sfxAboard,home:sfxHome,lockBeep,lockOn,dry,winch,
  glass:one('glass',.6),zap:one('zap',.5),splash:one('splash',.7),shell:one('shell',.22),metal:one('clunk',.4,{r:1.6}),kill(){_play('clunk',.72,{j:.03,t:now()+.1});_play('taiko',.4,{b:1,t:now()+.1,j:0});},
  combo(n){_play('taiko',.36,{b:0,r:1+Math.min(8,n)*.06,j:0});},
  // a parked car takes offence
  carAlarm(){const t=now(),h=here(),v=.05*_far(h.d);if(t<alT||v<.008)return;alT=t+2.6;for(let k=0;k<8;k++)_tone({t:t+k*.32,f:k%2?660:880,d:.27,a:.01,v,type:'square',lp:2600});},
  // the great bell of the shrine, a cab horn, a mortar shell, the direction finder
  bell(){[98,196.6,247,311,523].forEach((f,i)=>_tone({f,d:4.5-i*.6,v:.13/(1+i*.5),a:.004}));_noise({f:900,f2:200,d:.12,v:.12});},horn(){[0,.2].forEach((d,i)=>[415,518].forEach(f=>_tone({f,t:AC?now()+d:0,a:.01,d:i?.4:.12,v:.05,type:'square',lp:1400})));},
  thump(){_play('taiko',.7,{b:0,r:.9});_noise({f:420,f2:60,d:.3,v:.35});_tone({f:300,f2:900,d:1.1,a:.05,v:.03});},bloom(d){const v=_far(d);_play('boom',.75*v,{b:1,r:.9,e:.4});for(let k=0;k<9;k++)_noise({t:AC?now()+.35+Math.random()*1.2:0,f:4200,type:'bandpass',q:1.5,d:.05,v:.14*v});},find(k){_tone({f:420+k*900,d:.05+k*.05,v:.04+k*.03,type:'triangle'});},page(){_noise({f:3400,f2:1200,type:'bandpass',q:.8,d:.16,v:.1});}};
return api;}
