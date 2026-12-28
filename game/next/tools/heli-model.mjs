// node tools/heli-model.mjs -> assets/heli.bin : AH-64A and the enemy gunship, modelled to measure.
// x right, y height above ground, z = station from the nose (m). Shifted at the end so the rotor mast keeps its old place in the scene.
import fs from 'fs';import * as T from 'three';import {Kit,V,rp,stations,foil,finish,pack} from './kit.mjs';
const mat=['olive','olive2','black','tyre','iron','chrome','burnt','duct','lens','missile','yellow','brown','helmet','suit','skin','visor','vest','navR','navG','navW','strip','crt','amber','lamp','inside','seat','tube','ir','brass','steelw','foeA','foeB','foeRed','foeGlow','foeGlass','eye','blade','bladeTip','rocket','grey'],m=Object.fromEntries(mat.map((k,i)=>[k,i]));
const GY=1.86,S0=5.25;
const rot2=(p,a,o=[0,0])=>{const c=Math.cos(a),s=Math.sin(a);return p.map(q=>{const x=q[0]-o[0],y=q[1]-o[1];return[x*c-y*s+o[0],x*s+y*c+o[1]];});};
const ring=(pts,s)=>pts.map(p=>[p[0],p[1],s]);
const symPoly=h=>[...h,...h.slice().reverse().map(p=>[-p[0],...p.slice(1)])];   // right half bottom->top, mirrored
// ======================================================== AH-64A
const A=new Kit();{const k=A;
  // ---- core fuselage: slab sides, rounded chines
  k.M(m.olive);
  const core=(tab,step,o)=>k.loft(stations(tab,step).map(([s,hw,yb,yt,r=.12])=>{const ym=yb+(yt-yb)*.3;return ring(rp(symPoly([[hw*.72,yb,r*.7],[hw,ym,r],[hw*.97,yt,r]]),3),s);}),o);
  k.loft(stations([[.64,.34,1.15,1.83],[.95,.41,1.02,1.94],[1.42,.492,.96,2.07]],.13).map(([s,w,b,t])=>ring(rp(symPoly([[w*.74,b,.06],[w,b+.2,.08],[w,t-.17,.10],[w*.62,t,.14]]),5),s)),{cr:40});
  core([[1.40,.49,1.01,1.60,.05],[2.2,.54,.93,1.62,.05],[3.2,.55,.90,1.62,.05],[4.14,.56,.90,1.62,.05]],.45);
  core([[4.1,.56,.90,2.02,.1],[5,.60,.90,2.12,.12],[7,.60,.93,2.16,.14],[8,.53,1.04,2.2,.16],[9,.42,1.18,2.2,.15],[10,.365,1.26,2.165,.13],[12,.28,1.39,2.07,.11],[13.3,.215,1.46,2.0,.09],[14.2,.15,1.52,1.92,.07],[14.72,.085,1.6,1.86,.05]],.42);
  // ---- cheek avionics bays: flat slab sides, straight from the nose bulkhead to the wing; the top edge climbs aft
  k.sym(()=>{k.loft([[.80,.40,1.17,1.44],[.90,.47,1.09,1.47],[1.5,.585,1.02,1.545],[2.4,.70,.975,1.65],[3.4,.745,.95,1.77],[4.3,.755,.95,1.87],[5.0,.75,.97,1.88],[5.5,.68,1.05,1.80],[5.75,.60,1.16,1.68]].map(([s,x,yb,yt])=>ring(rp([[.2,yb-.02,0],[x-.09,yb,.03],[x,yb+.11,.03],[x-.012,yt-.045,.022],[x-.06,yt,.022],[.2,yt+.05,0]],2),s)),{cr:30});
    k.M(m.duct);for(const[z,y]of[[4.32,1.52],[4.05,1.13]])k.box([.752,y,z],[.012,.15,.2],0);k.M(m.iron);for(let i=0;i<4;i++)k.box([.752,1.36-i*.075,4.32],[.02,.02,.2],0);
    // grab handles and step
    k.tube([[.50,2.22,4.36],[.57,2.24,4.36],[.55,2.62,4.44],[.49,2.62,4.44]],.011,6);
    k.box([.74,.94,4.72],[.16,.02,.16],.006);k.tube([[.68,.98,4.65],[.80,.84,4.65],[.80,.84,4.79],[.68,.98,4.79]],.012,6);
    k.M(m.olive);});
  // ---- turtledeck: transmission and engine deck running back to the boom
  k.loft(stations([[4.14,.42,2.0,3.07],[4.5,.45,2.0,3.12],[5.2,.47,2.0,3.12],[5.8,.46,2.0,3.04],[6.5,.42,2.0,2.94],[7.3,.355,2.05,2.72],[8.2,.27,2.05,2.45],[9.1,.17,2.0,2.24]],.36).map(([s,w,yb,yt])=>{const h=yt-yb;return ring(rp(symPoly([[w*1.12,yb,0],[w*1.08,yb+h*.55,.12],[w*(.72+.2*Math.min(1,Math.max(0,(6.2-s)/1.6))),yt,.13]]),4),s);}),{cr:42});
  k.lathe;                                                                         // mast fairing
  k.at([0,3.0,5.5],[-Math.PI/2,0,0],()=>{k.lathe([[.40,-.06],[.37,.05],[.27,.09],[.2,.11],[.17,.16],[.16,.24],[0,.24]],24,{open:0});});
  k.M(m.iron);k.at([0,3.0,5.5],[-Math.PI/2,0,0],()=>{k.lathe([[0,.15],[.27,.15],[.285,.165],[.285,.2],[.25,.215],[.12,.215],[0,.215]],24,{edge:i=>i===1||i===3});});   // fixed swashplate
  for(let i=0;i<3;i++){const a=i*2.094+.5;k.cyl([Math.cos(a)*.31,2.98,5.5+Math.sin(a)*.31],[Math.cos(a)*.25,3.19,5.5+Math.sin(a)*.25],.02,.02,8);}
  k.M(m.olive);
  // deck details: intake grilles, latches, cooling scoops
  k.sym(()=>{k.M(m.duct).box([.45,2.62,6.35],[.03,.24,.5],.008,[0,-.08,.12]);k.M(m.iron);for(let i=0;i<8;i++)k.box([.467,2.52+i*.03,6.35],[.03,.008,.5],.003,[.0,-.08,.5]);k.M(m.olive2);
    k.box([.36,2.97,4.75],[.12,.05,.34],.02);k.box([.30,3.0,5.95],[.14,.05,.26],.02);k.M(m.iron);for(const z of[4.4,4.95,5.9,6.9])k.box([.505-(z>6?.1:0),2.33,z],[.012,.05,.03],.004);k.M(m.olive);});
  // ALQ-144 "disco ball" jammer behind the mast
  k.M(m.black);k.at([0,2.9,6.55],[-Math.PI/2,0,0],()=>{k.lathe([[0,0],[.16,0],[.16,.1],[.13,.12],[.13,.15],[0,.15]],18);k.M(m.ir);k.lathe([[0,.15],[.118,.15],[.125,.17],[.125,.40],[.118,.42],[0,.42]],14,{cr:12});k.M(m.black);for(let i=0;i<14;i++){const a=(i)/14*6.2832;k.box([Math.cos(a)*.126,Math.sin(a)*.126,.285],[.012,.012,.25],.003,[0,0,a]);}for(let i=0;i<3;i++)k.lathe([[.128,.21+i*.065],[.134,.215+i*.065],[.134,.223+i*.065],[.128,.228+i*.065]],14);k.lathe([[0,.42],[.135,.42],[.14,.43],[.12,.46],[0,.465]],18);});
  // tail boom: drive shaft cover, hinges, frames, antennas
  k.M(m.olive);k.loft(stations([[8.7,.13,2.12,2.36],[10,.115,2.08,2.275],[12,.10,2.0,2.17],[13.15,.09,1.94,2.09]],.32).map(([s,w,a,b])=>ring(rp(symPoly([[w,a,0],[w,b-.03,.04],[w*.6,b,.04]]),2),s)));
  k.M(m.iron);for(let i=0;i<7;i++)for(const s of[-1,1])k.box([s*(.118-i*.004),2.21-i*.032,8.95+i*.62],[.02,.03,.09],.005);
  k.M(m.black);k.plate([[9.9,1.27],[10.18,1.27],[10.2,.99],[10.08,.97]],'x',0,.022,.008);k.plate([[11.1,2.2],[11.36,2.2],[11.42,2.46],[11.32,2.47]],'x',0,.02,.007);k.plate([[7.2,.93],[7.5,.93],[7.52,.72],[7.38,.71]],'x',0,.02,.007);
  k.M(m.olive2);k.box([.33,1.72,11.75],[.14,.26,.36],.02,[0,.045,0]);k.M(m.duct);for(let i=0;i<5;i++)for(let j=0;j<4;j++)k.box([.402,1.62+j*.062,11.63+i*.062],[.01,.045,.045],.003,[0,.045,0]);        // M130 chaff
  k.M(m.iron);k.tube([[-.35,1.92,9.7],[-.43,1.95,9.75],[-.40,1.93,10.9],[-.34,1.89,11.0]],.012,6);for(const z of[10.05,10.45])k.cyl([-.35,1.9,z],[-.42,1.945,z],.008,.008,6,.001);
  // intermediate gearbox + fin leading-edge shaft fairing
  k.M(m.olive);k.ball([0,2.03,13.28],.17,14,{},[.75,.85,1.5]);
  // ---- fin: swept, with the shaft running up its leading edge
  {const f=foil(8,1,.16),S=stations([[1.62,12.95,1.42,.30],[1.95,13.12,1.31,.27],[2.6,13.60,1.12,.23],[3.2,14.02,.90,.2],[3.46,14.19,.78,.17],[3.55,14.30,.64,.1],[3.575,14.42,.44,.03]],.22);
    k.loft(S.map(([y,z,c,t])=>f.map(([u,v])=>[v*t+.0,y,z+u*c])),{cr:45});
    k.loft(stations([[2.0,13.22,.085],[2.6,13.64,.075],[3.15,14.03,.07]],.3).map(([y,z,r])=>Array.from({length:10},(_,i)=>{const a=i/10*6.2832;return[Math.cos(a)*r*1.05,y,z+.05+Math.sin(a)*r*1.3];})),{cr:60});
    k.M(m.iron);for(const y of[2.2,2.5,2.8])k.sym(()=>k.box([.105-(y-2.2)*.02,y,13.42+(y-2.2)*.7],[.018,.06,.035],.005));
    // tail rotor gearbox and shaft housing on the left
    k.M(m.olive);k.at([-.02,3.2,14.4],[0,-Math.PI/2,0],()=>{k.lathe([[0,-.17],[.10,-.17],[.16,-.10],[.165,.08],[.14,.15],[.095,.2],[.085,.27],[0,.27]],18);k.M(m.iron);for(let i=0;i<8;i++){const a=i*.785;k.cyl([Math.cos(a)*.115,Math.sin(a)*.115,.13],[Math.cos(a)*.115,Math.sin(a)*.115,.19],.012,.012,6,.002);}});
    // tip: anti-collision fixture, position light, whip
    k.M(m.black).box([0,3.585,14.62],[.07,.05,.13],.015);k.M(m.navW).ball([0,3.02,14.93],.032,8);k.M(m.iron).tube([[0,3.57,14.5],[.0,3.86,14.62],[0,4.12,14.8]],.007,5);
    k.M(m.strip);k.sym(()=>k.box([.098,2.9,14.35],[.012,.34,.05],.004,[.56,0,0]));}
  // ---- stabilator (moves), low on the tail
  k.bone=6;k.M(m.olive);{const f=foil(8,1,.12);const S=[];for(let i=0;i<=8;i++){const x=.06+i/8*1.62,t=i/8;S.push([x,14.02+.10*t,.95-.13*t,.125-.035*t]);}S.push([1.70,14.18,.72,.05]);
    k.sym(()=>{k.loft(S.map(([x,z,c,t])=>f.map(([u,v])=>[x,1.47+v*t,z+u*c])),{cr:45});k.M(m.strip).box([1.2,1.535,14.5],[.3,.01,.04],.003);k.M(m.olive);});k.M(m.olive2);k.box([0,1.47,14.35],[.2,.15,.5],.04);}
  k.bone=0;
  // ---- tail wheel: long trailing fork
  k.M(m.olive2);k.sym(()=>k.bar([.05,1.42,13.46],[.095,.24,14.16],.045,.09,.012));k.bar([0,1.45,13.42],[0,.72,13.9],.12,.13,.03);k.M(m.chrome).cyl([0,.66,13.95],[0,1.4,14.02],.028,.028,10);k.M(m.olive2).cyl([0,1.0,13.99],[0,1.52,14.03],.05,.05,10,.008);
  const wheel=(x,y,z,r,w,n)=>{k.at([x,y,z],[0,Math.PI/2,0],()=>{const h=w/2;k.M(m.tyre).lathe([[r*.52,-h*.9],[r*.75,-h],[r*.93,-h*.78],[r*.985,-h*.42],[r*.955,-h*.33],[r,-h*.24],[r,h*.24],[r*.955,h*.33],[r*.985,h*.42],[r*.93,h*.78],[r*.75,h],[r*.52,h*.9]],n,{cr:45});
    k.M(m.olive2);for(const s of[-1,1]){k.at([0,0,0],s<0?[0,Math.PI,0]:null,()=>{k.lathe([[0,h*.62],[r*.13,h*.62],[r*.15,h*.5],[r*.36,h*.42],[r*.44,h*.86],[r*.53,h*.9]],n>20?18:12,{cr:35,flip:1});k.M(m.iron);for(let i=0;i<6;i++){const a=i*1.0472;k.cyl([Math.cos(a)*r*.27,Math.sin(a)*r*.27,h*.4],[Math.cos(a)*r*.27,Math.sin(a)*r*.27,h*.58],r*.05,r*.05,6,.002);}k.M(m.olive2);});}});};
  k.M(m.iron).cyl([-.12,.21,14.17],[.12,.21,14.17],.03,.03,10);wheel(0,.21,14.17,.21,.13,14);
  // ---- main gear: stout legs splayed outwards, trailing aft from the forward fuselage
  k.M(m.olive2);k.cyl([-.66,.98,3.02],[.66,.98,3.02],.085,.085,14,.012);
  k.sym(()=>{k.M(m.olive2);k.axis([.62,.98,3.02],[.90,.36,3.70],l=>k.lathe([[0,-.09],[.095,-.09],[.125,-.03],[.12,.1],[.085,.2],[.078,l-.18],[.10,l-.08],[.10,l+.05],[.07,l+.1],[0,l+.1]],14,{cr:32}));
    k.bar([.62,1.02,2.98],[.88,.44,3.62],.05,.24,.018);k.cyl([.84,.33,3.74],[1.0,.33,3.74],.065,.065,12,.01);
    k.cyl([.60,1.5,3.86],[.72,.97,3.80],.075,.075,12,.012);k.M(m.chrome).cyl([.71,1.0,3.80],[.845,.42,3.735],.046,.046,12);k.M(m.iron).lathe;k.cyl([.845,.46,3.735],[.86,.36,3.73],.066,.066,12,.01);k.cyl([.715,1.0,3.80],[.728,.94,3.796],.083,.083,12,.008);
    k.tube([[.70,.9,3.15],[.80,.72,3.42],[.86,.55,3.66],[.90,.42,3.8]],.012,6,{sm:10});k.box([.9,.33,3.74],[.05,.26,.26],.03);wheel(1.03,.335,3.74,.335,.235,24);});
  // ---- chin: M230 chain gun on its cradle
  k.M(m.olive2);k.lathe;k.at([0,.93,2.55],[Math.PI/2,0,0],()=>k.lathe([[0,-.05],[.27,-.05],[.27,.02],[.24,.05],[0,.05]],22));
  k.bone=3;k.M(m.iron);k.sym(()=>k.plate([[2.35,.88],[2.74,.88],[2.70,.66],[2.60,.56],[2.46,.56],[2.38,.68]],'x',.155,.03,.007));k.box([0,.875,2.55],[.36,.045,.40],.012);
  k.M(m.black);k.box([0,.66,2.72],[.19,.2,.74],.025);k.box([0,.775,2.70],[.13,.06,.5],.015);k.box([.0,.66,3.14],[.15,.15,.14],.03);k.box([.12,.68,2.86],[.09,.13,.24],.02);k.M(m.iron);
  k.at([0,.655,2.36],[0,Math.PI,0],()=>{k.lathe([[0,0],[.072,0],[.072,.10],[.058,.12],[.058,.34],[.05,.36],[.036,.40],[.032,.98],[.030,1.10],[.043,1.11],[.043,1.22],[.034,1.23],[.034,1.235],[.019,1.235],[.019,1.0],[0,1.0]],14,{cr:30});for(let i=0;i<9;i++)k.lathe([[.057,.13+i*.024],[.068,.137+i*.024],[.068,.145+i*.024],[.057,.15+i*.024]],14,{cr:30});for(let i=0;i<4;i++){const a=i*1.5708+.785;k.box([Math.cos(a)*.043,Math.sin(a)*.043,1.165],[.012,.012,.07],.002,[0,0,a]);}k.bar([.05,-.045,.1],[.03,-.028,.66],.014,.014,.003);k.bar([-.05,-.045,.1],[-.03,-.028,.66],.014,.014,.003);});
  k.bone=0;k.M(m.iron);{const S=[];for(let i=0;i<=18;i++){const t=i/18;const p=[.16+.16*Math.sin(t*3.14),.68+.36*t*t,2.86+.42*t];const w=i%2?.052:.043;S.push(rp([[p[0]-.028,p[1]-w,.012],[p[0]+.028,p[1]-w,.012],[p[0]+.028,p[1]+w,.012],[p[0]-.028,p[1]+w,.012]],1).map(q=>[q[0],q[1],p[2]+(q[1]-p[1])*-.6]));}k.loft(S,{cr:20});}
  // landing light and belly bits
  k.M(m.iron);k.axis([.0,1.06,1.55],[.0,.93,1.36],()=>{k.lathe([[0,-.02],[.09,-.02],[.11,.02],[.115,.11],[.10,.12],[.092,.1]],18,{open:0});k.M(m.lamp).lathe([[.093,.095],[.06,.108],[0,.113]],18);});
  k.M(m.olive2);k.sym(()=>k.box([.42,.90,6.3],[.2,.05,.5],.015));k.M(m.black);k.box([0,.915,5.2],[.4,.03,.4],.01);k.box([0,1.0,8.05],[.2,.05,.3],.015);k.M(m.navR).ball([0,.86,6.9],.05,10,{},[1,.8,1]);
  // wire cutters
  k.M(m.black);k.plate([[4.0,3.0],[4.38,3.0],[4.12,3.34],[4.05,3.30]],'x',0,.025,.008);k.plate([[1.9,.98],[2.2,.96],[1.94,.72],[1.88,.75]],'x',0,.02,.006);
  // ---- nose sensors: TADS drum, PNVS above
  k.M(m.olive);k.at([0,1.16,.56],[-Math.PI/2,0,0],()=>{k.lathe([[0,0],[.24,0],[.29,.04],[.29,.10],[.25,.14],[.25,.54],[.29,.57],[.29,.62],[.22,.66],[0,.66]],26,{cr:30,edge:i=>[1,3,6,7].includes(i)});});
  k.bone=1;k.M(m.olive2);
  k.box([0,1.50,.40],[.24,.34,.40],.05);k.box([0,1.735,.42],[.50,.07,.30],.03);
  const drum=s=>k.loft([[.105,.225],[.125,.25],[.30,.255],[.365,.235],[.41,.185],[.435,.11],[.442,.03]].map(([x,r])=>Array.from({length:28},(_,i)=>{const a=i/28*Math.PI*2;return[x*s,1.5+Math.cos(a)*r,.345+Math.sin(a)*r];})),{cr:32,edge:i=>i===0});
  drum(1);drum(-1);for(const x of[-.265,.265])k.loft([[.068,.95],[.08,1],[.26,1]].map(([z,q])=>ring(rp([[x-.13*q,1.51-.165*q,.05],[x+.13*q,1.51-.165*q,.05],[x+.13*q,1.51+.165*q,.05],[x-.13*q,1.51+.165*q,.05]],4),z)),{cr:32,edge:i=>i===0});
  // left: large germanium night window in a deep bezel. right: direct-view optics, TV and laser windows
  const bez=(x,y,w,h,r,z,mt=m.lens,d=.035)=>{const q=(a,zz)=>ring(rp([[x-w-a,y-h-a,r],[x+w+a,y-h-a,r],[x+w+a,y+h+a,r],[x-w-a,y+h+a,r]],2),zz);k.M(m.black).loft([q(.022,z+.03),q(.024,z-.022),q(.014,z-.03),q(.0,z-.026),q(-.004,z+d-.03)],{cr:35,capA:false,capB:false,open:1,flip:1});k.M(mt).loft([q(-.002,z+d-.034),q(-.002,z+d-.03)],{cr:30});};
  bez(-.265,1.52,.10,.125,.05,.065,m.brass);bez(.265,1.59,.09,.058,.03,.065);bez(.21,1.44,.04,.04,.04,.065);bez(.325,1.44,.036,.05,.02,.065,m.brass);
  k.bone=2;k.M(m.olive2);k.at([0,1.82,.56],[-Math.PI/2,0,0],()=>k.lathe([[0,0],[.17,0],[.18,.02],[.17,.05],[.12,.06],[0,.06]],20));
  k.loft([[.36,.88],[.40,1],[.62,1],[.72,.85],[.76,.6]].map(([z,q])=>ring(rp([[-.15*q,1.985-.115*q,.05],[.15*q,1.985-.115*q,.05],[.15*q,1.985+.115*q,.05],[-.15*q,1.985+.115*q,.05]],4),z)),{cr:32});bez(-.01,1.985,.088,.066,.03,.355,m.brass);k.M(m.iron).box([.162,1.98,.52],[.02,.1,.14],.006);
  k.bone=0;
  // nose side: pitot-like air data probe, hinges
  k.M(m.iron);k.sym(()=>{for(const y of[1.36,1.55])k.box([.405,y,.85],[.02,.05,.03],.005);});
  // ---- canopy, measured from side photographs (z,h): one unbroken roof line from the nose to the rotor deck, and
  // two big riveted windows a side in a flat sheet-metal wall. No steps, no struts.
  const X=(z,h)=>.55+.02*(z-4.16)-.115*(h-1.7),roof=[[1.38,2.05],[1.87,2.51],[2.97,2.94],[3.84,3.06],[4.16,3.07]];
  const W1=[[1.60,1.72],[1.585,1.98],[1.85,2.36],[2.86,2.79],[2.96,2.28],[2.07,1.80],[1.95,1.72]],W2=[[3.06,2.86],[3.35,2.925],[4.03,2.96],[3.94,2.40],[3.84,2.27],[3.18,2.13]];
  const rnd=(w,r)=>rp(w.map(q=>[...q,r]),3),H1=rnd(W1,.045),H2=rnd(W2,.045);
  const grow=(w,d)=>{const n=w.length;let A=0;w.forEach((q,i)=>{const r=w[(i+1)%n];A+=q[0]*r[1]-r[0]*q[1];});const s=A>0?1:-1;return w.map((q,i)=>{const a=w[(i+n-1)%n],b=w[(i+1)%n],t=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...t);return[q[0]+t[1]/l*d*s,q[1]-t[0]/l*d*s];});};
  const P3=(q,o)=>[X(q[0],q[1])+o,q[1],q[0]];
  const sheet=(poly,holes,o0,o1)=>{const T2=a=>a.map(q=>new T.Vector2(q[0],q[1])),all=[...poly,...holes.flat()],F=[];
    const area=T.ShapeUtils.area(T2(poly));for(const f of T.ShapeUtils.triangulateShape(T2(poly),holes.map(T2))){let[a,b,c]=f.map(i=>all[i]);const s=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(s<0)[b,c]=[c,b];F.push([P3(a,o0),P3(c,o0),P3(b,o0),0],[P3(a,o1),P3(b,o1),P3(c,o1),0]);}
    [poly,...holes].forEach((w,k)=>{const ccw=T.ShapeUtils.area(T2(w))>0,fl=ccw===(k===0);w.forEach((q,i)=>{const r=w[(i+1)%w.length],a=P3(q,o0),b=P3(r,o0),c=P3(r,o1),d=P3(q,o1);F.push(...(fl?[[a,b,c,1],[a,c,d,1]]:[[a,c,b,1],[a,d,c,1]]));});});return F;};
  const wall=[[1.38,1.5],[4.16,1.5],...roof.slice().reverse()];
  k.sym(()=>{k.M(m.olive).put(sheet(wall,[H1,H2],0,-.045),{cr:25});
    for(const w of[H1,H2]){k.M(m.olive2).put(sheet(grow(w,.036),[grow(w,-.006)],.007,-.01),{cr:25});
      k.M(m.iron);const r=grow(w,.017);r.forEach((q,i)=>{const n=r[(i+1)%r.length],l=Math.hypot(n[0]-q[0],n[1]-q[1]),c=Math.floor(l/.062);for(let j=0;j<c;j++){const t=(j+.5)/c;k.box(P3([q[0]+(n[0]-q[0])*t,q[1]+(n[1]-q[1])*t],.009),[.006,.013,.013],0);}});}
    // edge rails along the roof line, hinges and door handles
    k.M(m.olive2);for(let i=0;i<roof.length-1;i++)k.bar(P3(roof[i],-.022),P3(roof[i+1],-.022),.062,.034,.008);
    k.M(m.iron);k.tube([P3([3.03,2.42],0),P3([3.03,2.42],.035),P3([3.07,2.22],.035),P3([3.07,2.22],0)],.009,5);k.tube([P3([3.42,2.02],0),P3([3.42,2.02],.04),P3([3.68,2.03],.04),P3([3.68,2.03],0)],.009,5);});
  const E=(i,o=-.03)=>P3(roof[i],o),mir=p=>[-p[0],p[1],p[2]];k.M(m.olive2);
  for(const[i,w]of[[0,.05],[1,.07],[2,.08],[3,.08]])k.bar(mir(E(i)),E(i),w,.034,.008);
  k.bar([0,roof[1][1],roof[1][0]],[0,roof[2][1],roof[2][0]],.03,.03,.006);
  {const a=E(3,0),b=E(4,0);k.loft([ring([[-a[0],a[1]-.03],[a[0],a[1]-.03],[a[0],a[1]+.012],[-a[0],a[1]+.012]],a[2]),ring([[-b[0],b[1]-.03],[b[0],b[1]-.03],[b[0],b[1]+.012],[-b[0],b[1]+.012]],b[2])]);}
  // wipers with their motors, and the wire cutter ahead of the roof
  k.M(m.black);k.bar([-.06,2.09,1.385],[.27,2.30,1.61],.012,.014,.003);k.box([-.06,2.075,1.375],[.05,.04,.05],.01);k.bar([-.05,2.56,1.90],[.20,2.82,2.55],.012,.014,.003);k.box([-.05,2.55,1.885],[.05,.05,.06],.01);
  k.loft([ring(rp(symPoly([[.42,2.0,.02],[.375,3.03,.06]]),2),4.08),ring(rp(symPoly([[.42,2.0,.02],[.375,3.03,.06]]),2),4.16)]);
  const G=(a,b,c,d,n=3)=>{const P=(u,v)=>[0,1,2].map(i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v);const F=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=[P(i/n,j/n),P((i+1)/n,j/n),P((i+1)/n,(j+1)/n),P(i/n,(j+1)/n)];F.push([q[0],q[1],q[2],0],[q[0],q[2],q[3],0]);}k.M(m.lens).put(F,{open:1,glass:1});};
  for(let i=0;i<3;i++)G(mir(E(i)),E(i),E(i+1),mir(E(i+1)));
  k.sym(()=>{for(const w of[H1,H2]){const c=w.reduce((a,q)=>[a[0]+q[0]/w.length,a[1]+q[1]/w.length],[0,0]);k.M(m.lens).put(w.map((q,i)=>[P3(c,-.02),P3(w[(i+1)%w.length],-.02),P3(q,-.02),0]),{open:1,glass:1});}});
  // ---- cockpit: consoles, instrument panels, seats, blast screen
  k.M(m.inside);k.box([0,1.645,2.75],[.98,.03,2.68],.01);k.box([0,1.80,1.72],[.72,.24,.44],.05);k.box([0,2.10,2.74],[.80,.72,.10],.03);k.box([0,2.44,2.80],[.62,.12,.16],.04);k.box([0,2.3,4.04],[.8,1.2,.06],.02);k.sym(()=>{k.box([.40,1.84,2.3],[.15,.16,.8],.03);k.box([.40,1.98,3.4],[.17,.18,.85],.03);});
  k.M(m.black);k.box([0,2.02,1.86],[.24,.20,.16],.03);k.box([0,2.03,1.96],[.13,.12,.10],.025);                        // CPG optical relay tube
  const inst=(x,y,z,w,h,mt)=>k.M(mt).box([x,y,z],[w,h,.008],.002,[-.12,0,0]);inst(-.23,1.97,1.955,.10,.09,m.crt);inst(.23,1.97,1.955,.10,.09,m.amber);for(let i=0;i<4;i++)inst(-.28+(i>1?.42:0)+(i%2)*.13,1.87,1.95,.05,.045,i%2?m.amber:m.crt);
  inst(0,2.37,2.885,.13,.11,m.crt);for(let i=0;i<8;i++)inst(-.27+(i%4)*.18+(i%4>1?.0:0),i>3?2.15:2.26,2.80,.055,.055,i%3?m.amber:m.crt);k.sym(()=>{for(let i=0;i<4;i++){k.M(i%2?m.amber:m.crt).box([.40,2.074,3.15+i*.12],[.07,.006,.03],.002);k.box([.40,1.924,2.05+i*.12],[.07,.006,.03],.002);}});
  const seat=(z,y)=>{k.M(m.seat);k.box([0,y+.02,z-.16],[.44,.1,.44],.03);k.box([0,y+.36,z+.13],[.44,.66,.09],.035,[.10,0,0]);k.box([0,y+.74,z+.17],[.26,.17,.08],.03,[.10,0,0]);k.M(m.inside);k.sym(()=>k.box([.245,y+.36,z+.02],[.035,.54,.26],.012));};
  const crew=(z,y,b,arm)=>{ // y: seat pan height. A helmeted man, strapped in
    k.M(m.suit);const T=[[y+.06,.17,.12,0],[y+.18,.165,.115,0],[y+.32,.18,.12,.01],[y+.44,.20,.115,.015],[y+.52,.185,.09,.02],[y+.565,.09,.065,.02],[y+.61,.058,.058,.01]];k.loft(T.map(([h,w,d,dz])=>Array.from({length:14},(_,i)=>{const a=i/14*6.2832,c=Math.cos(a),s=Math.sin(a);return[Math.sign(c)*Math.abs(c)**.8*w,h,z+dz+Math.sign(s)*Math.abs(s)**.8*d];})),{cr:70});
    k.M(m.vest);k.loft([[y+.10,.172],[y+.3,.182],[y+.45,.155],[y+.52,.09]].map(([h,w])=>rp([[-w,z-.04,.03],[-w*.9,z-.155,.05],[w*.9,z-.155,.05],[w,z-.04,.03]],2).map(p=>[p[0],h,p[1]])),{cr:45});k.sym(()=>{k.box([.085,y+.22,z-.165],[.10,.11,.05],.015);k.box([.075,y+.42,z-.135],[.045,.20,.02],.006,[-.25,0,0]);});k.M(m.iron).box([0,y+.27,z-.175],[.06,.06,.02],.008);
    k.M(m.suit);k.sym(()=>{k.ball([.215,y+.475,z+.015],.078,10,{},[1,.95,1]);k.tube([[.225,y+.46,z+.01],[.275,y+.34,z-.02],[.29,y+.24,z-.08],[.235,y+.20,z-.22],[.17+arm*.05,y+.20,z-.33]],t=>.062-.02*t,8,{sm:9});k.M(m.black).ball([.165+arm*.05,y+.205,z-.36],.045,8,{},[.9,.8,1.2]);k.M(m.suit).tube([[.1,y+.1,z-.05],[.13,y+.14,z-.30],[.13,y+.06,z-.5]],.085,8,{sm:5});});
    k.bone=b;const H=y+.735;k.M(m.skin);k.ball([0,H-.035,z-.035],.088,14,{},[.88,1.18,1.0]);k.box([0,H-.045,z-.128],[.028,.04,.03],.01);
    k.M(m.helmet);k.at([0,H,z],null,()=>{const n=16,S=[];for(let i=0;i<=8;i++){const t=i/8,ph=t*2.05;S.push(Array.from({length:n},(_,j)=>{const a=j/n*6.2832,front=Math.max(0,-Math.sin(a));const p=Math.min(ph,2.05-front*.72*(t>.5?(t-.5)*2:0)*1.0);const r=.142;return[Math.cos(a)*Math.sin(p)*r*.93,Math.cos(p)*r*1.02+.02,Math.sin(a)*Math.sin(p)*r*1.1];}));}k.loft(S,{cr:70,capA:false,capB:false,open:1});k.sym(()=>{k.lathe;k.cyl([.118,-.045,.0],[.150,-.045,0],.052,.044,12,.01);});k.M(m.black);k.box([0,.105,-.118],[.17,.05,.05],.02,[.5,0,0]);
      k.M(m.visor);k.loft([[.055,.150],[.02,.158],[-.02,.154],[-.045,.142]].map(([h,r])=>[...Array.from({length:11},(_,i)=>{const a=Math.PI*(1.12+i/10*.76);return[Math.cos(a)*r*.93,h,Math.sin(a)*r];}),...Array.from({length:11},(_,i)=>{const a=Math.PI*(1.88-i/10*.76);return[Math.cos(a)*r*.86,h,Math.sin(a)*r*.93];})]),{cr:60});
      k.M(m.black);k.tube([[.13,-.075,-.02],[.11,-.11,-.09],[.035,-.105,-.128]],.007,5,{sm:6});k.box([.02,-.105,-.13],[.04,.022,.02],.006);k.cyl([.075,.0,-.155],[.075,.0,-.19],.018,.022,8,.003);k.bar([.12,-.02,-.10],[.08,0,-.165],.01,.014,.002);
      k.M(m.strip);k.box([0,.02,.156],[.05,.035,.008],.003);});k.bone=0;};
  seat(2.42,1.66);crew(2.42,1.58,4,-1);seat(3.52,2.06);crew(3.52,2.0,5,1);k.M(m.black);k.tube([[0,1.98,3.0],[0,2.16,3.10],[0,2.26,3.14]],.016,7,{sm:6});
  // ---- engine nacelles: big slab-sided boxes with nose gearboxes, inlets and the three-stack suppressor
  k.sym(()=>{const cx=1.0;const sec=(s,w,h,y,r=.11,dx=0)=>ring(rp([[cx+dx-w,y-h,r],[cx+dx+w,y-h,r],[cx+dx+w,y+h,r],[cx+dx-w,y+h,r]],4),s);
    k.M(m.olive);k.loft([[4.99,.285,.30,2.36,.2],[4.955,.31,.325,2.36,.2],[4.97,.33,.345,2.36,.19],[5.08,.355,.375,2.36,.15],[5.3,.375,.405,2.36,.12],[5.55,.38,.415,2.36,.11],[5.9,.38,.415,2.36,.11],[6.25,.38,.415,2.36,.11],[6.6,.38,.415,2.36,.11],[6.95,.38,.41,2.36,.11],[7.2,.365,.385,2.37,.11],[7.45,.34,.36,2.38,.11]].map(a=>sec(...a)),{capA:false,cr:42,edge:i=>i===1});
    k.M(m.duct).loft([sec(4.99,.285,.30,2.36,.2),sec(5.2,.26,.28,2.36,.2),sec(5.21,.255,.275,2.36,.2)],{capA:false,open:1,flip:1});
    // nose gearbox
    k.M(m.olive);k.at([cx,2.36,4.58],null,()=>k.lathe([[0,0],[.07,.006],[.135,.035],[.18,.085],[.205,.15],[.21,.22],[.21,.36],[.19,.40],[.17,.66],[0,.66]],22,{cr:40}));k.M(m.iron);for(let i=0;i<8;i++){const a=i*.785+.39;k.cyl([cx+Math.cos(a)*.215,2.36+Math.sin(a)*.215,4.80],[cx+Math.cos(a)*.215,2.36+Math.sin(a)*.215,4.84],.014,.014,6,.002);}for(let i=0;i<4;i++){const a=i*1.571+.785;k.bar([cx+Math.cos(a)*.2,2.36+Math.sin(a)*.2,5.04],[cx+Math.cos(a)*.31,2.36+Math.sin(a)*.32,5.04],.02,.1,.006);}
    k.M(m.olive2);k.cyl([cx-.12,2.38,4.80],[.34,2.52,5.02],.085,.10,12,.01);k.box([.62,2.36,6.0],[.12,.52,1.5],.03);
    // cowl furniture: louvres, latches, hinges, drain, scoop
    k.M(m.duct).box([cx+.378,2.50,6.93],[.012,.26,.36],.004);k.M(m.olive2);for(let i=0;i<7;i++)k.box([cx+.386,2.395+i*.036,6.93],[.035,.009,.36],.003,[0,0,-.6]);
    k.M(m.iron);for(const z of[5.45,5.95,6.45])for(const y of[2.06,2.62])k.box([cx+.384,y,z],[.014,.055,.03],.004);for(const z of[5.5,6.0,6.5])k.box([cx-.1,2.776,z],[.12,.014,.05],.004);k.cyl([cx+.1,1.97,6.7],[cx+.12,1.86,6.78],.018,.018,8,.003);
    k.M(m.olive2);k.loft([ring(rp([[cx-.1,2.75,.01],[cx+.16,2.75,.01],[cx+.13,2.86,.03],[cx-.07,2.86,.03]],2),5.72),ring(rp([[cx-.1,2.75,.01],[cx+.16,2.75,.01],[cx+.11,2.79,.02],[cx-.05,2.79,.02]],2),6.2)]);k.M(m.duct).box([cx+.03,2.80,5.718],[.17,.07,.012],.004);
    // Black Hole suppressor: three flattened stacks canted outboard
    k.M(m.olive2);for(let i=0;i<3;i++){const y=2.12+i*.243,q=(w,h,z,dx,r=.07)=>rp([[cx+dx-w,y-h,r],[cx+dx+w,y-h,r],[cx+dx+w,y+h,r],[cx+dx-w,y+h,r]],3).map(p=>[p[0],p[1]+(i-1)*(z-7.4)*.10,z+(p[0]-cx-dx)*-.22]);
      k.M(m.burnt).loft([q(.31,.114,7.36,0),q(.33,.116,7.6,.03),q(.325,.112,7.9,.09),q(.305,.104,8.12,.14),q(.31,.108,8.135,.143),q(.29,.09,8.14,.144)],{capB:false,capA:false,open:1,cr:35,edge:i=>i>2});
      k.M(m.duct).loft([q(.29,.09,8.14,.144),q(.27,.075,7.75,.06),q(.26,.07,7.73,.06)],{capA:false,open:1});k.M(m.burnt);for(const d of[-.1,.1])k.box([cx+.13+d,y+(i-1)*.06,8.02],[.012,.17,.16],.003,[0,.22,0]);}
    k.M(m.olive2);k.box([cx-.3,2.38,7.62],[.2,.66,.44],.05,[0,.15,0]);
  });
  // ---- stub wings
  {const f=foil(9,1,.14);k.sym(()=>{k.M(m.olive);const S=[];for(let i=0;i<=9;i++){const t=i/9;S.push([.5+t*2.0,5.5+.10*t,1.30-.16*t,.225-.035*t,1.80-.03*t]);}S.push([2.56,5.63,1.05,.13,1.765]);k.loft(S.map(([x,z,c,t,y])=>f.map(([u,v])=>[x,y+v*t,z+u*c])),{cr:45});k.box([.62,1.80,6.1],[.12,.32,1.35],.05);
    // pylons
    for(const x of[1.52,2.26]){k.M(m.olive2);k.plate([[5.62,1.70],[6.62,1.70],[6.55,1.50],[6.42,1.43],[5.72,1.43],[5.58,1.52]],'x',x,.12,.025);k.M(m.iron);k.box([x,1.425,5.85],[.06,.05,.1],.01);k.box([x,1.425,6.3],[.06,.05,.1],.01);for(const z of[5.8,6.35])k.sym(()=>0);for(const d of[-1,1])for(const z of[5.85,6.3])k.bar([x+d*.055,1.47,z],[x+d*.13,1.37,z],.02,.03,.005);}
    // wing tip: position light, formation strip, pitot
    k.M(m.navG).ball([2.585,1.77,5.93],.045,10,{},[.7,.8,1.3]);k.M(m.black);k.box([2.545,1.77,5.93],[.05,.07,.18],.015);k.M(m.strip);k.box([2.2,1.875,6.15],[.34,.008,.045],.003,[0,.0,-.02]);});
  k.M(m.iron);k.cyl([2.50,1.77,5.70],[2.50,1.77,5.12],.016,.010,8,.002);k.cyl([-2.50,1.77,5.70],[-2.50,1.77,5.12],.016,.010,8,.002);
  // the port light is red
  const last=A.O;let xs=0;for(const o of last)if(o.mat===m.navG&&o.P[0]<0)o.mat=m.navR;}
  // ---- stores
  const hellfire=(x,y,z)=>k.at([x,y,z],null,()=>{k.M(m.lens).lathe([[0,0],[.035,.006],[.06,.025],[.072,.055]],12,{cr:80,open:1,flip:0});k.M(m.missile).lathe([[.072,.055],[.089,.10],[.089,.42]],10);k.M(m.yellow).lathe([[.0893,.42],[.0893,.45]],10);k.M(m.missile).lathe([[.089,.45],[.089,1.05]],10);k.M(m.brown).lathe([[.0893,1.05],[.0893,1.08]],10);k.M(m.missile).lathe([[.089,1.08],[.089,1.60],[.075,1.63]],10);k.M(m.duct).lathe([[.075,1.63],[.05,1.55],[0,1.55]],10);k.M(m.missile);
    for(let i=0;i<4;i++)k.at([0,0,0],[0,0,Math.PI/4+i*Math.PI/2],()=>{k.plate([[1.22,.085],[1.60,.085],[1.60,.165],[1.42,.165]],'x',0,.012,.004);k.plate([[.33,.085],[.44,.085],[.44,.12],[.39,.12]],'x',0,.01,.003);});});
  k.sym(()=>{const x=1.52;k.M(m.olive2).box([x,1.30,6.05],[.12,.20,1.15],.02);k.box([x,1.34,6.05],[.42,.05,.9],.012);k.box([x,1.10,6.05],[.06,.42,.8],.012);k.box([x,1.0,6.05],[.42,.04,.8],.01);for(const s of[-1,1])for(const y of[1.275,.935]){k.M(m.iron).box([x+s*.20,y,6.02],[.05,.04,1.2],.008);k.box([x+s*.20,y-.03,5.62],[.07,.03,.06],.006);k.box([x+s*.20,y-.03,6.42],[.07,.03,.06],.006);hellfire(x+s*.20,y-.125,5.18);}
    // M261 nineteen-tube pod
    const px=2.26,py=1.14,z0=5.33,R=.205;k.M(m.olive);k.at([px,py,z0],null,()=>{k.M(m.olive2);k.lathe([[R-.012,.0],[R,.012],[R,.10],[R+.006,.105],[R+.006,.13],[R,.135],[R,.62],[R+.006,.625],[R+.006,.655],[R,.66],[R,1.10],[R+.006,1.105],[R+.006,1.135],[R,1.14],[R,1.52],[R-.03,1.64],[R-.05,1.65],[0,1.65]],24,{cr:35,open:1,edge:i=>i===0});
      const pos=[[0,0]];for(let i=0;i<6;i++)pos.push([Math.cos(i*1.0472)*.079,Math.sin(i*1.0472)*.079]);for(let i=0;i<12;i++)pos.push([Math.cos(i*.5236+.26)*.153,Math.sin(i*.5236+.26)*.153]);
      k.M(m.black).lathe([[0,.012],[R-.012,.012],[R-.012,0]].slice(0,3),24,{open:1});pos.forEach(([a,b],i)=>k.at([a,b,0],null,()=>{k.M(m.iron).lathe([[.036,.012],[.036,-.004],[.031,-.004]],8,{open:1,cr:30,flip:1});k.M(m.tube).lathe([[.031,.0],[.0,.0]],8,{open:1,flip:1});if(i!==4&&i!==11){k.M(i%3?m.rocket:m.olive2).lathe([[0,-.035],[.016,-.018],[.026,.012]],6,{cr:80,open:1});}}));
      k.M(m.black);pos.forEach(([a,b])=>k.at([a*.85,b*.85,1.652],null,()=>k.lathe([[.027,-.002],[.027,.006],[0,.0]],6,{open:1})));});
    k.M(m.iron);for(const z of[5.85,6.3])k.box([px,1.37,z],[.05,.08,.05],.01);});
  // fuselage formation strips
  k.M(m.strip);k.sym(()=>{k.box([.395,1.93,9.7],[.012,.05,.42],.004,[0,.05,0]);k.box([.925,1.60,1.86-.42],[.01,.045,.3],.004,[0,-.16,0]);});
}
// ---- main rotor, about its own hub centre (y up). Blades are bone 7: the shader cones them and hides them while the blur disc is on
const Rm=new Kit();{const k=Rm;const up=(y,fn)=>k.at([0,y,0],[-Math.PI/2,0,0],fn);
  k.M(m.iron);up(-.60,()=>{k.lathe([[0,0],[.095,0],[.095,.38],[.115,.42],[.115,.5],[0,.5]],18);k.lathe([[0,.10],[.27,.10],[.29,.12],[.29,.16],[.26,.18],[.15,.19],[.13,.24],[0,.24]],24,{edge:i=>i===1||i===3});});
  up(-.10,()=>{k.lathe([[0,0],[.17,0],[.26,.02],[.27,.035],[.27,.055],[.20,.07],[.17,.09],[.17,.13],[.20,.15],[.27,.165],[.27,.185],[.25,.2],[.15,.215],[.12,.235],[.06,.24],[0,.24]],24,{cr:32});for(let i=0;i<16;i++){const a=i*.3927;k.cyl([Math.cos(a)*.225,Math.sin(a)*.225,.19],[Math.cos(a)*.225,Math.sin(a)*.225,.215],.013,.013,6,.002);}});
  const f=foil(6,1,.03);
  for(let b=0;b<4;b++)k.at([0,0,0],[0,b*Math.PI/2,0],()=>{
    k.M(m.iron);for(let i=0;i<4;i++)k.box([.40,-.012+i*.009,0],[.52,.0055,.13-.012*i],.0015);                                       // strap pack
    k.M(m.olive2);k.at([0,0,0],[0,Math.PI/2,0],()=>k.loft([[.28,.085,.055],[.36,.115,.075],[.66,.115,.075],[.80,.095,.062],[.92,.10,.06]].map(([x,w,h])=>ring(rp([[-w,-h,.03],[w,-h,.03],[w,h,.03],[-w,h,.03]],2),x)),{cr:38,edge:i=>i===0}));
    k.M(m.iron);k.cyl([.86,-.095,0],[.86,.095,0],.05,.05,12,.008);k.cyl([.86,.09,0],[.86,.125,0],.03,.03,6,.004);
    for(const s of[-1,1]){k.cyl([.66,.0,s*.13],[1.02,.0,s*.17],.032,.032,10,.006);k.cyl([.72,.0,s*.135],[.86,.0,s*.152],.045,.045,10,.008);k.ball([1.02,0,s*.17],.042,8);}
    k.box([.40,-.06,-.19],[.10,.045,.16],.012);k.cyl([.31,-.44,-.24],[.40,-.07,-.25],.017,.017,8,.003);k.cyl([.325,-.38,-.241],[.385,-.13,-.249],.024,.024,6,.004);k.ball([.40,-.07,-.25],.032,8);k.ball([.31,-.44,-.24],.032,8);k.box([.27,-.44,-.21],[.13,.04,.09],.01);
    k.box([1.06,0,0],[.30,.065,.20],.02);k.box([1.18,0,.0],[.16,.05,.34],.016);
    k.bone=7;k.M(m.blade);const S=[];const R=[1.16,1.3,1.6,2.2,3,3.8,4.6,5.4,6.1,6.6,6.9];for(const r of R){const c=r<1.3?.40:.533,tw=(1-r/7.3)*.12;S.push([r,c,0,tw,r<1.3?.075:.056]);}S.push([7.12,.53,.075,0,.045],[7.30,.50,.165,0,.035],[7.315,.42,.21,0,.015]);
    k.loft(S.map(([r,c,sw,tw,t])=>f.map(([u,v])=>{const z=(u-.27)*c+sw,y=v*t;return[r,y*Math.cos(tw)+z*Math.sin(tw)*-1,z];})),{cr:50});k.bone=0;});}
// ---- tail rotor (axis x): two teetering pairs crossed at 55 degrees
const Rt=new Kit();{const k=Rt;k.M(m.iron);k.at([0,0,0],[0,-Math.PI/2,0],()=>k.lathe([[0,-.14],[.05,-.14],[.05,.04],[.09,.05],[.09,.11],[.05,.13],[.05,.17],[0,.18]],14));
  const f=foil(5,1,.03);for(let b=0;b<4;b++){const a=[0,55,180,235][b]*Math.PI/180,x=b%2?-.10:.0;k.at([x-.03,0,0],[a,0,0],()=>{k.M(m.iron);k.box([0,.13,0],[.05,.26,.10],.012);k.box([0,.30,0],[.035,.18,.16],.01);k.cyl([-.03,.2,.09],[-.10,.05,.08],.010,.010,6,.002);k.bone=8;k.M(m.blade);k.loft([[.36,.20,.03],[.45,.254,.028],[.8,.254,.026],[1.25,.254,.022],[1.38,.24,.018],[1.397,.18,.008]].map(([r,c,t])=>f.map(([u,v])=>[v*t+(u-.3)*c*-.10,r,(u-.3)*c])),{cr:50});k.bone=0;});}}
// ======================================================== enemy gunship: narrow, two-bladed, skids, one glowing eye
const E=new Kit(),Er=new Kit(),Et=new Kit();{const k=E;const foe=(tab,step,fn,o)=>k.loft(stations(tab,step).map(a=>ring(fn(...a),a[0])),o);
  k.M(m.foeA);
  foe([[.05,.10,1.42,1.62],[.35,.25,1.26,1.76],[.9,.36,1.12,1.93],[1.8,.43,1.02,2.0],[3.2,.47,.96,2.05],[4.4,.52,.96,2.12],[6.0,.50,1.02,2.2],[7.0,.36,1.25,2.2],[8.0,.26,1.45,2.16],[10,.2,1.6,2.1],[12.2,.13,1.74,2.04]],.55,(s,w,a,b)=>rp(symPoly([[w*.45,a,.08],[w,a+(b-a)*.38,.07],[w*.9,b,.08]]),2),{cr:35});
  foe([[4.1,.36,2.0,2.72],[4.7,.46,2.0,3.0],[5.6,.48,2.0,3.02],[6.6,.36,2.0,2.8],[7.4,.24,2.0,2.45]],.5,(s,w,a,b)=>rp(symPoly([[w*1.1,a,0],[w,a+(b-a)*.6,.12],[w*.6,b,.12]]),2),{cr:35});
  // angular cheeks, intakes, exhaust
  k.sym(()=>{k.loft([[1.5,.38,1.25,1.6],[2.2,.62,1.2,1.72],[4.2,.66,1.2,1.74],[5.0,.45,1.3,1.66]].map(([s,x,a,b])=>ring(rp([[.2,a],[x-.1,a,.03],[x,a+.16,.03],[x-.06,b,.04],[.2,b+.08]],1),s)),{cr:30});
    k.M(m.foeB);k.loft([[4.35,.17,.2],[4.42,.2,.23],[5.6,.2,.23],[6.3,.13,.17]].map(([s,w,h])=>ring(rp([[.62-w,2.45-h,.06],[.62+w,2.45-h,.06],[.62+w,2.45+h,.06],[.62-w,2.45+h,.06]],2),s)),{cr:35});k.M(m.duct).box([.62,2.45,4.345],[.28,.34,.02],.008);k.M(m.foeRed).box([.822,2.45,5.0],[.012,.10,1.0],.004);
    // drooped wings with pods
    k.M(m.foeA);k.loft([[.4,4.35,1.15,1.72,.2],[1.75,4.75,.75,1.52,.12],[1.82,4.85,.55,1.51,.05]].map(([x,z,c,y,t])=>foil(5,1,.1).map(([u,v])=>[x,y+v*t,z+u*c])),{cr:45});k.M(m.foeRed).box([1.79,1.515,5.12],[.09,.05,.5],.015);
    for(const[x,R,l]of[[1.0,.19,1.7],[1.55,.13,1.9]]){k.M(m.foeB).box([x,1.47,5.1],[.07,.24,.5],.02);k.at([x,1.24-(R>.15?.04:.0),4.3],null,()=>{k.M(m.foeB).lathe(R>.15?[[0,.02],[R-.02,.02],[R-.02,0],[R,.02],[R,l-.2],[R*.8,l],[0,l]]:[[0,-.1],[.05,-.06],[R*.7,.12],[R,.3],[R,l-.1],[R*.8,l],[0,l]],12,{cr:35});if(R>.15){k.M(m.tube);for(let i=0;i<7;i++){const a=i*1.047,q=i?.105:0;k.at([Math.cos(a)*q,Math.sin(a)*q,.015],null,()=>k.lathe([[0,0],[.038,0]],8,{open:1,flip:0}));}}else{k.M(m.foeRed).lathe([[R+.002,.36],[R+.002,.44]],12);}});if(R<.15)for(let i=0;i<4;i++)k.at([x,1.24,0],[0,0,.785+i*1.571],()=>k.plate([[5.7,.1],[6.15,.1],[6.15,.27],[5.95,.27]],'x',0,.015,.004));}});
  k.M(m.burnt).at([0,2.62,7.0],[.12,0,0],()=>{k.lathe([[.24,-.5],[.23,.1],[.21,.35],[.19,.35],[.17,0],[0,0]],16,{open:1,cr:35});});k.M(m.foeGlow).at([0,2.62,7.0],[.12,0,0],()=>k.lathe([[0,.02],[.168,.02]],14,{open:1,flip:1}));
  // canopy, tandem, flat panes, red-lit inside
  {const a0=[.30,1.96,1.15],a1=[.40,2.02,2.1],b1=[.24,2.44,1.95],a2=[.44,2.05,3.0],b2=[.27,2.58,2.75],b3=[.29,2.86,3.35],a4=[.46,2.08,4.15],b4=[.32,2.92,4.1];const mr=p=>[-p[0],p[1],p[2]];
    k.M(m.foeB);k.sym(()=>{for(const[p,q]of[[a0,a1],[a1,a2],[a2,a4],[a0,b1],[a1,b1],[b1,b2],[a2,b2],[b2,b3],[b3,b4],[a4,b4],[a2,b3]])k.bar(p,q,.045,.04,.01);});for(const p of[a0,b1,b2,b3,b4])k.bar(mr(p),p,.045,.04,.01);
    const g=(...q)=>{const f=q.length===3?[[...q,0]]:[[q[0],q[1],q[2],0],[q[0],q[2],q[3],0]];k.M(m.foeGlass).put(f,{open:1});k.put(f,{open:1,flip:1});};const both=(...q)=>{g(...q);g(...q.map(mr).reverse());};g(mr(a0),a0,b1,mr(b1));g(mr(b1),b1,b2,mr(b2));g(mr(b2),b2,b3,mr(b3));g(mr(b3),b3,b4,mr(b4));both(a1,a0,b1);both(a2,a1,b1,b2);both(a2,b2,b3);both(a4,a2,b3,b4);}
  // chin: eye and three-barrel gun
  k.M(m.black);k.ball([0,1.42,.28],.2,12);k.M(m.eye);k.at([0,1.44,.09],null,()=>k.lathe([[0,-.03],[.05,-.02],[.075,.01]],12,{open:1}));k.sym(()=>k.box([.16,1.66,.40],[.09,.014,.02],.004,[0,-.6,0]));
  k.bone=3;k.M(m.black);k.ball([0,.98,1.3],.2,12);k.M(m.iron);k.lathe;for(let i=0;i<3;i++){const a=i*2.094;k.cyl([Math.cos(a)*.035,.92+Math.sin(a)*.035,1.2],[Math.cos(a)*.035,.92+Math.sin(a)*.035,.25],.017,.017,6,.002);}for(const z of[.4,.85])k.at([0,.92,z],null,()=>k.lathe([[0,0],[.06,0],[.06,.03],[0,.03]],10));k.bone=0;
  // skids
  k.M(m.black);k.sym(()=>{k.tube([[.95,.18,1.5],[.95,.07,1.8],[.95,.05,2.4],[.95,.05,5.4]],.045,7,{sm:10});for(const z of[2.5,4.8])k.tube([[.2,1.05,z],[.55,.95,z],[.82,.5,z+.05],[.95,.06,z+.08]],.04,7,{sm:8});});
  // tail: swept fin with red tip, elevators, ventral strake
  k.M(m.foeA);{const f=foil(5,1,.1);k.loft([[1.7,11.4,1.5,.16],[2.4,12.0,1.15,.13],[3.0,12.45,.95,.1]].map(([y,z,c,t])=>f.map(([u,v])=>[v*t,y,z+u*c])),{cr:45});k.M(m.foeRed);k.loft([[3.0,12.45,.95,.1],[3.42,12.77,.78,.07],[3.46,12.9,.5,.02]].map(([y,z,c,t])=>f.map(([u,v])=>[v*t,y,z+u*c])),{cr:45});k.M(m.foeA);k.plate([[11.9,1.85],[13.0,1.9],[13.05,1.35],[12.7,1.38]],'x',0,.05,.015);k.sym(()=>k.loft([[.12,10.1,.75,.09],[1.05,10.35,.55,.05]].map(([x,z,c,t])=>f.map(([u,v])=>[x,1.88+v*t,z+u*c])),{cr:45}));}
  k.M(m.foeRed);foe([[8.6,.242,1.52,2.165],[8.95,.232,1.55,2.145]],.4,(s,w,a,b)=>rp(symPoly([[w*.47,a-.004,.08],[w+.004,a+(b-a)*.38,.07],[w*.92,b+.004,.08]]),2));k.M(m.foeGlow);k.sym(()=>k.box([.255,1.82,8.77],[.012,.02,.3],.003,[0,.03,0]));k.ball([0,3.47,13.1],.045,8);k.ball([0,.95,4.4],.05,8);
  k.M(m.foeB);k.cyl([0,2.95,5.1],[0,3.35,5.1],.13,.10,12,.01);k.plate([[4.0,2.95],[4.3,2.95],[4.12,3.25]],'x',0,.03,.008);
  // rotor: two very broad blades, stabiliser bar gone; tail rotor two-bladed
  const r=Er;r.M(m.iron);r.cyl([0,-.4,0],[0,.02,0],.07,.07,10);r.box([0,0,0],[1.7,.10,.22],.03);r.box([0,.07,0],[.36,.08,.34],.03);r.sym(()=>{r.box([.75,0,0],[.5,.09,.3],.03);r.cyl([.35,-.05,-.22],[.26,-.4,-.2],.018,.018,6,.002);});r.bone=7;r.M(m.blade);for(const s of[0,Math.PI])r.at([0,0,0],[0,s,0],()=>{const f=foil(5,1,.04);r.loft([[.95,.55,0],[1.3,.84,0],[3,.84,0],[5,.84,0],[6.4,.84,0]].map(([x,c])=>f.map(([u,v])=>[x,v*.08,(u-.28)*c])),{cr:50});r.M(m.foeRed);r.loft([[6.4,.84,0],[6.95,.84,0],[7.0,.7,0]].map(([x,c])=>f.map(([u,v])=>[x,v*.078,(u-.28)*c])),{cr:50});r.M(m.blade);});
  const q=Et;q.M(m.iron);q.cyl([-.12,0,0],[.12,0,0],.07,.07,10);q.box([0,0,0],[.05,.5,.12],.015);q.bone=8;q.M(m.blade);for(const s of[0,Math.PI])q.at([0,0,0],[s,0,0],()=>{const f=foil(4,1,.04);q.loft([[.22,.2],[.32,.29],[1.25,.29],[1.3,.2]].map(([y,c])=>f.map(([u,v])=>[v*.03,y,(u-.3)*c])),{cr:50});});}
// ======================================================== out
const shift=(K,y,z)=>{for(const o of K.O)for(let i=0;i<o.P.length;i+=3){o.P[i+1]-=y;o.P[i+2]-=z;}};
const moved=(K,x,y,z)=>K.O.map(o=>({...o,P:o.P.map((v,i)=>v+[x,y,z][i%3])}));
shift(A,GY,S0);shift(E,1.86,4.85);
const hub=[0,3.70-GY,5.5-S0],tail=[-.42,3.2-GY,14.4-S0],ehub=[0,1.49,.25],etail=[.2,1.05,8.0];
const body=A.O.filter(o=>!o.glass),glass=A.O.filter(o=>o.glass);const nb=o=>o.bone!==7&&o.bone!==8;
if(process.argv[2]){const by={};for(const o of [...A.O,...Rm.O]){const k=mat[o.mat]+":"+o.P.length/9;by[k]=(by[k]||0)+o.P.length/9;}console.log(Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,45));}
const all=[...body,...moved(Rm,...hub).filter(nb),...moved(Rt,...tail).filter(nb)];
const loc=(K,p)=>moved(K,...p);
const back=(g,p)=>{for(let i=0;i<g.pos.length;i+=3){g.pos[i]-=p[0];g.pos[i+1]-=p[1];g.pos[i+2]-=p[2];}return g;};
const out=[finish(body,all,'body'),finish(glass,[...glass].slice(0,1),'glass',{rays:1}),back(finish(loc(Rm,hub),all,'rotor'),hub),back(finish(loc(Rt,tail),all,'tail'),tail),finish(E.O,E.O,'foe'),finish(Er.O,Er.O.filter(nb),'foeRotor'),finish(Et.O,Et.O.filter(nb),'foeTail')];
const by={};for(const o of[...A.O,...Rm.O,...Rt.O])by[mat[o.mat]]=(by[mat[o.mat]]||0)+o.P.length/9;console.log(by);
const b=pack(out);fs.writeFileSync(new URL('../assets/heli.bin',import.meta.url),b);fs.writeFileSync(new URL('../src/heli-mats.js',import.meta.url),`// written by tools/heli-model.mjs\nexport const MATS=${JSON.stringify(mat)},HUB=${JSON.stringify(hub)},TAIL=${JSON.stringify(tail)},EHUB=${JSON.stringify(ehub)},ETAIL=${JSON.stringify(etail)};\n`);
const bb=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(const o of body)o.P.forEach((v,i)=>{const a=i%3;bb[a*2]=Math.min(bb[a*2],v);bb[a*2+1]=Math.max(bb[a*2+1],v);});console.log('bbox',bb.map(v=>v.toFixed(2)).join(' '),(b.length/1024|0)+' KB');
