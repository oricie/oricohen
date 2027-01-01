// The pistol, the men who are hit, and how loud everything is against everything else. Samples: tools/shot/ (the report is calculated, the cries are free recordings).
// Shots do not pass the compressor of the rest: they push the rest down for a moment, and a soft ceiling keeps the sum below full scale.
import VT from './voices.json';
const R=Math.random,cl=(x,a,b)=>Math.max(a,Math.min(b,x));
export function reports({buf,house}){
  let AC=null,hush=null,top=null,room=null,VB=null;const B={},last={},raw=Promise.all([buf('shots.bin.gz'),buf('voices.mp3')]);raw.catch(()=>{});
  // never the same one twice running
  const pick=(k,n)=>{let i=Math.floor(R()*n);if(i===last[k])i=(i+1+Math.floor(R()*(n-1)))%n;last[k]=i;return i;};
  const play=(b,{v=1,rate=1,at=0,lp=0,pan=0,to=top,off=0,len}={})=>{if(!b)return;const t=AC.currentTime+at,s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=v;let n=s;if(lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;f.Q.value=.5;n.connect(f);n=f;}n.connect(g);n=g;if(pan&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=pan;n.connect(p);n=p;}n.connect(to);if(to===top&&room&&len)n.connect(room);if(len)s.start(t,off,len);else s.start(t);};
  const duck=(to,hold,back)=>{const g=hush.gain,t=AC.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(to,t,.004);g.setTargetAtTime(1,t+hold,back);};
  const G={ready:false,
    // the rest of the sound goes into what this returns
    start(ac){AC=ac;const n=2048,c=new Float32Array(n),sh=AC.createWaveShaper(),pre=AC.createGain();for(let i=0;i<n;i++){const x=(i/(n-1)*2-1)*3,a=Math.abs(x);c[i]=Math.sign(x)*(a<.7?a:.7+.28*Math.tanh((a-.7)/.28));}sh.curve=c;pre.gain.value=1/3;top=AC.createGain();top.connect(pre).connect(sh).connect(AC.destination);hush=AC.createGain();hush.connect(top);
      // a little of the place behind a voice
      const l=Math.floor(AC.sampleRate*(house?.30:.65)),ir=AC.createBuffer(1,l,AC.sampleRate),d=ir.getChannelData(0);let z=0;for(let i=0;i<l;i++){const t=i/AC.sampleRate;z+=((R()*2-1)-z)*(.55-.35*i/l);d[i]=z*Math.exp(-t/(house?.06:.13))*(t<.004?0:1);}const cv=AC.createConvolver(),cg=AC.createGain();cv.buffer=ir;cg.gain.value=house?.35:.45;cv.connect(cg).connect(top);room=cv;
      raw.then(async([a,v])=>{const h=new DataView(a).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,h)));for(const[k,o,m]of H.a){const s=new Int16Array(a,4+h+o*2,m),b=AC.createBuffer(1,m,H.sr),q=b.getChannelData(0);for(let i=0;i<m;i++)q[i]=s[i]/32768;B[k]=b;}G.ready=true;VB=await AC.decodeAudioData(v.slice(0));G.voiced=true;}).catch(e=>{G.err=String(e);});return hush;},
    // d = metres from the ear (0 = in your own hand), pan -1..1
    bang(d=0,pan=0){if(!G.ready)return;const own=d<=0,g=own?1:1/(1+d/5),lp=own?0:16000/(1+d/5),at=own?0:d/343,r=.97+R()*.06,pl=house?'house':'lane';play(B['dry'+pick('d',4)],{v:.92*g*(.94+R()*.10),rate:r,lp,at,pan});play(B[pl+pick('r',3)],{v:(house?.62:.72)*(own?1:.5+.5*g)*(.92+R()*.14),rate:.97+R()*.06,lp:own?0:7000,at,pan:pan*.4});
      duck(own?.12:.35,own?.20:.10,own?.28:.2);if(own){const h=!house,k=pick('b',h?3:2);play(B[(h?'brass':'tap')+k],{v:h?.075:.10,rate:.94+R()*.14,at:.40+R()*.09,pan:.45});}},
    // he is hit: the blow, then what it does to him; w = which man he is, r = his own pitch
    hit(w,r,d,pan,dead){if(!G.ready)return;const g=1/(1+d/7);play(B['thud'+pick('t',4)],{v:.85*g,rate:.92+R()*.16,at:.012+d/343,pan});const m=VT[w%VT.length],k=dead?'f':'h',L=m[k],[o,n]=L[pick(k+w%VT.length,L.length)];if(VB)play(VB,{v:(dead?.80:.72)*g*(.9+R()*.15),rate:r*(.985+R()*.03),at:.055+R()*.035+d/343,pan,lp:13000/(1+d/14),off:Math.max(0,o-.012),len:n+.05});
      if(dead)play(B['fall'+pick('f',3)],{v:.70*g,rate:.93+R()*.12,at:.58+d/343,pan,lp:6000});},
    hurt(){if(!G.ready)return;play(B['thud'+pick('t',4)],{v:.8,rate:.8+R()*.1});}};
  return G;}
