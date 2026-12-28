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
  k.loft(stations([[.62,.34,1.10,1.79],[.95,.41,.98,1.865],[1.26,.466,.94,1.98],[1.42,.492,.93,2.055]],.13).map(([s,w,b,t])=>ring(rp(symPoly([[w*.74,b,.06],[w,b+.2,.08],[w,t-.17,.10],[w*.62,t,.14]]),5),s)),{cr:40});
  core([[1.40,.49,.94,1.58,.05],[2.2,.54,.915,1.60,.05],[3.2,.55,.90,1.60,.05],[4.14,.56,.90,1.62,.05]],.45);
  core([[4.1,.56,.90,2.02,.1],[5,.60,.88,2.1,.12],[6.2,.60,.85,2.12,.14],[7.35,.57,.83,2.12,.16],[8.2,.50,.84,2.04,.18],[8.9,.45,.87,1.97,.18],[9.8,.40,.93,1.93,.17],[10.64,.36,.965,1.88,.16],[12.67,.285,1.0,1.73,.13],[13.45,.25,1.02,1.70,.11],[13.66,.20,1.09,1.63,.09]],.42);
  k.loft(stations([[7.5,.20,.80],[7.8,.26,.725],[8.8,.26,.70],[9.75,.17,.90]],.3).map(([z,w,y])=>ring(rp(symPoly([[w*.8,y,.05],[w,y+.09,.04],[w*1.1,1.05,0]]),2),z)),{cr:32});
  // ---- cheek avionics bays: flat slab sides, straight from the nose bulkhead to the wing; the top edge climbs aft
  k.sym(()=>{k.loft([[.78,.40,1.10,1.39],[.88,.47,1.03,1.415],[1.5,.585,.98,1.50],[2.1,.67,.96,1.58],[2.75,.72,.95,1.695],[3.5,.75,.95,1.80],[4.38,.755,.95,1.915],[4.95,.75,.96,1.91],[5.4,.70,1.03,1.84],[5.75,.60,1.16,1.70]].map(([s,x,yb,yt])=>ring(rp([[.2,yb-.02,0],[x-.09,yb,.03],[x,yb+.11,.03],[x-.012,yt-.045,.022],[x-.06,yt,.022],[.2,yt+.05,0]],2),s)),{cr:30});
    k.M(m.duct);for(const[z,y]of[[3.95,1.47],[3.63,1.06]])k.box([.752,y,z],[.012,.15,.2],0);k.M(m.iron);for(let i=0;i<4;i++)k.box([.752,1.35-i*.10,3.95],[.02,.02,.2],0);
    // grab handles and step
    k.tube([[.49,2.12,4.18],[.56,2.13,4.18],[.51,2.56,4.42],[.44,2.56,4.42]],.011,6);
    k.box([.74,.94,4.72],[.16,.02,.16],.006);k.tube([[.68,.98,4.65],[.80,.84,4.65],[.80,.84,4.79],[.68,.98,4.79]],.012,6);
    k.M(m.olive);});
  // ---- turtledeck: transmission and engine deck running back to the boom
  k.loft([[4.12,1,2.93],[4.6,1,2.90],[5.2,.99,2.86],[5.9,.93,2.76],[6.6,.8,2.55],[7.2,.66,2.3]].map(([z,q,t])=>ring(rp(symPoly([[.52*q,1.98,0],[(.55-.115*(t-1.7))*q,t,.06]]),4),z)),{cr:42});
  k.loft(stations([[3.93,.30,2.0,3.05],[4.05,.34,2.0,3.115],[5.2,.36,2.0,3.11],[5.95,.36,2.0,3.10],[6.3,.35,2.0,3.02],[6.96,.32,2.0,2.83],[7.6,.27,2.0,2.62],[8.17,.21,2.0,2.36],[8.9,.14,1.9,2.055]],.36).map(([s,w,yb,yt])=>ring(rp(symPoly([[w*1.12,yb,0],[w*1.06,yb+(yt-yb)*.6,.10],[w*.86,yt,.08]]),4),s)),{cr:42});
  k.lathe;                                                                         // mast fairing
  k.at([0,3.05,5.10],[-Math.PI/2,0,0],()=>{k.lathe([[.40,-.06],[.37,.05],[.27,.09],[.2,.11],[.17,.16],[.16,.24],[0,.24]],24,{open:0});});
  k.M(m.iron);k.at([0,3.05,5.10],[-Math.PI/2,0,0],()=>{k.lathe([[0,.15],[.27,.15],[.285,.165],[.285,.2],[.25,.215],[.12,.215],[0,.215]],24,{edge:i=>i===1||i===3});});   // fixed swashplate
  for(let i=0;i<3;i++){const a=i*2.094+.5;k.cyl([Math.cos(a)*.31,3.03,5.10+Math.sin(a)*.31],[Math.cos(a)*.25,3.24,5.10+Math.sin(a)*.25],.02,.02,8);}
  k.M(m.olive);
  // deck details: intake grilles, latches, cooling scoops
  k.sym(()=>{k.M(m.duct).box([.40,2.62,6.1],[.03,.24,.5],.008,[0,-.08,.12]);k.M(m.iron);for(let i=0;i<8;i++)k.box([.417,2.52+i*.03,6.1],[.03,.008,.5],.003,[.0,-.08,.5]);k.M(m.olive2);
    k.box([.24,3.10,4.6],[.12,.05,.34],.02);k.box([.22,3.09,5.75],[.14,.05,.26],.02);k.M(m.iron);for(const z of[4.4,4.95])k.box([.488,2.33,z],[.012,.05,.03],.004);k.M(m.olive);});
  // ALQ-144 "disco ball" jammer behind the mast
  k.M(m.black);k.at([0,2.98,6.12],[-Math.PI/2,0,0],()=>{k.lathe([[0,0],[.16,0],[.16,.1],[.13,.12],[.13,.15],[0,.15]],18);k.M(m.ir);k.lathe([[0,.15],[.118,.15],[.125,.17],[.125,.40],[.118,.42],[0,.42]],14,{cr:12});k.M(m.black);for(let i=0;i<14;i++){const a=(i)/14*6.2832;k.box([Math.cos(a)*.126,Math.sin(a)*.126,.285],[.012,.012,.25],.003,[0,0,a]);}for(let i=0;i<3;i++)k.lathe([[.128,.21+i*.065],[.134,.215+i*.065],[.134,.223+i*.065],[.128,.228+i*.065]],14);k.lathe([[0,.42],[.135,.42],[.14,.43],[.12,.46],[0,.465]],18);});
  // tail boom: drive shaft cover, hinges, frames, antennas
  k.M(m.olive);k.loft(stations([[8.3,.14,1.9,2.10],[8.9,.13,1.88,2.05],[9.8,.12,1.85,1.985],[10.64,.11,1.80,1.93],[12.67,.09,1.66,1.77]],.32).map(([s,w,a,b])=>ring(rp(symPoly([[w,a,0],[w,b-.03,.04],[w*.6,b,.04]]),2),s)));
  k.M(m.iron);for(let i=0;i<7;i++)for(const s of[-1,1])k.box([s*(.118-i*.004),1.99-i*.044,8.95+i*.62],[.02,.03,.09],.005);
  k.M(m.black);k.plate([[9.72,.98],[9.96,.98],[9.94,.72],[9.82,.72]],'x',0,.022,.008);k.plate([[8.95,2.0],[9.2,2.0],[9.12,2.36],[9.02,2.36]],'x',0,.02,.007);k.plate([[7.30,.88],[7.62,.88],[7.56,.48],[7.37,.48]],'x',0,.02,.007);
  k.M(m.olive2);k.box([.31,1.28,11.15],[.14,.26,.36],.02,[0,.045,0]);k.M(m.duct);for(let i=0;i<5;i++)for(let j=0;j<4;j++)k.box([.382,1.18+j*.062,11.03+i*.062],[.01,.045,.045],.003,[0,.045,0]);        // M130 chaff
  k.M(m.iron);k.tube([[-.41,1.24,9.4],[-.48,1.25,9.45],[-.44,1.25,10.6],[-.37,1.25,10.7]],.012,6);for(const z of[9.8,10.2])k.cyl([-.37,1.25,z],[-.46,1.25,z],.008,.008,6,.001);
  // intermediate gearbox + fin leading-edge shaft fairing
  k.M(m.olive);k.ball([0,1.74,12.85],.17,14,{},[.75,.85,1.5]);
  // ---- fin: swept, with the shaft running up its leading edge
  {const f=foil(8,1,.16),S=stations([[1.42,12.54,1.10,.30],[1.82,12.76,1.07,.27],[2.6,13.18,1.03,.23],[3.3,13.55,1.0,.2],[3.78,13.83,.88,.17],[3.94,13.93,.83,.1],[3.975,14.0,.72,.03]],.22);
    k.loft(S.map(([y,z,c,t])=>f.map(([u,v])=>[v*t+.0,y,z+u*c])),{cr:45});
    k.loft(stations([[1.8,12.76,.085],[2.6,13.19,.075],[3.3,13.56,.07]],.3).map(([y,z,r])=>Array.from({length:10},(_,i)=>{const a=i/10*6.2832;return[Math.cos(a)*r*1.05,y,z+.05+Math.sin(a)*r*1.3];})),{cr:60});
    k.M(m.iron);for(const y of[2.2,2.5,2.8])k.sym(()=>k.box([.105-(y-2.2)*.02,y,13.02+(y-2.2)*.53],[.018,.06,.035],.005));
    // tail rotor gearbox and shaft housing on the left
    k.M(m.olive);k.loft([[13.52,.55,.6],[13.58,.8,.85],[13.70,1,1],[14.12,1,1],[14.22,.85,.85]].map(([z,a,b])=>ring(rp([[-.05-.20*a,3.50-.25*b,.09],[-.05+.16*a,3.50-.25*b,.09],[-.05+.16*a,3.50+.25*b,.09],[-.05-.20*a,3.50+.25*b,.09]],4),z)),{cr:42});k.at([-.02,3.50,14.03],[0,-Math.PI/2,0],()=>{k.lathe([[0,-.17],[.10,-.17],[.16,-.10],[.165,.08],[.14,.15],[.095,.2],[.085,.27],[0,.27]],18);k.M(m.iron);for(let i=0;i<8;i++){const a=i*.785;k.cyl([Math.cos(a)*.115,Math.sin(a)*.115,.13],[Math.cos(a)*.115,Math.sin(a)*.115,.19],.012,.012,6,.002);}});
    // tip: anti-collision fixture, position light, whip
    k.M(m.black).box([0,3.985,14.6],[.07,.05,.13],.015);k.M(m.navW).ball([0,3.0,14.42],.032,8);k.M(m.iron).tube([[0,3.95,14.05],[0,4.8,14.05],[0,5.7,14.06]],.008,5);
    k.M(m.strip);k.sym(()=>k.box([.098,2.9,13.85],[.012,.34,.05],.004,[.56,0,0]));}
  // ---- stabilator (moves), low on the tail
  k.bone=6;k.M(m.olive);{const f=foil(8,1,.12);const S=[];for(let i=0;i<=8;i++){const x=.06+i/8*1.62,t=i/8;S.push([x,13.55+.28*t,.98-.24*t,.125-.035*t]);}S.push([1.70,13.87,.66,.05]);
    k.sym(()=>{k.loft(S.map(([x,z,c,t])=>f.map(([u,v])=>[x,1.68+v*t,z+u*c])),{cr:45});k.M(m.strip).box([1.2,1.745,14.1],[.3,.01,.04],.003);k.M(m.olive);});k.M(m.olive2);k.box([0,1.68,13.85],[.24,.16,.5],.04);}
  k.bone=0;
  // ---- tail wheel: long trailing fork
  k.M(m.olive2);k.sym(()=>k.bar([.05,1.08,13.42],[.095,.56,14.18],.045,.09,.012));k.bar([0,1.10,13.40],[0,.74,13.86],.12,.12,.03);k.M(m.chrome).cyl([0,.80,14.02],[0,1.25,13.72],.028,.028,10);k.M(m.olive2).cyl([0,1.02,13.87],[0,1.34,13.66],.05,.05,10,.008);
  const wheel=(x,y,z,r,w,n)=>{k.at([x,y,z],[0,Math.PI/2,0],()=>{const h=w/2;k.M(m.tyre).lathe([[r*.52,-h*.9],[r*.75,-h],[r*.93,-h*.78],[r*.985,-h*.42],[r*.955,-h*.33],[r,-h*.24],[r,h*.24],[r*.955,h*.33],[r*.985,h*.42],[r*.93,h*.78],[r*.75,h],[r*.52,h*.9]],n,{cr:45});
    k.M(m.olive2);for(const s of[-1,1]){k.at([0,0,0],s<0?[0,Math.PI,0]:null,()=>{k.lathe([[0,h*.62],[r*.13,h*.62],[r*.15,h*.5],[r*.36,h*.42],[r*.44,h*.86],[r*.53,h*.9]],n>20?18:12,{cr:35,flip:1});k.M(m.iron);for(let i=0;i<6;i++){const a=i*1.0472;k.cyl([Math.cos(a)*r*.27,Math.sin(a)*r*.27,h*.4],[Math.cos(a)*r*.27,Math.sin(a)*r*.27,h*.58],r*.05,r*.05,6,.002);}k.M(m.olive2);});}});};
  k.M(m.iron).cyl([-.12,.54,14.20],[.12,.54,14.20],.03,.03,10);wheel(0,.54,14.20,.19,.13,14);
  // ---- main gear: stout legs splayed outwards, trailing aft from the forward fuselage
  k.M(m.olive2);k.cyl([-.66,.98,3.28],[.66,.98,3.28],.085,.085,14,.012);
  k.sym(()=>{k.M(m.olive2);k.axis([.62,.98,3.28],[.90,.13,3.94],l=>k.lathe([[0,-.09],[.095,-.09],[.125,-.03],[.12,.1],[.085,.2],[.078,l-.18],[.10,l-.08],[.10,l+.05],[.07,l+.1],[0,l+.1]],14,{cr:32}));
    k.bar([.62,1.02,3.24],[.88,.21,3.86],.05,.24,.018);k.cyl([.84,.10,3.98],[1.0,.10,3.98],.065,.065,12,.01);
    k.cyl([.60,1.5,3.96],[.71,.86,3.96],.075,.075,12,.012);k.M(m.chrome).cyl([.71,.90,3.96],[.845,.19,3.975],.046,.046,12);k.M(m.iron).lathe;k.cyl([.845,.23,3.975],[.86,.13,3.97],.066,.066,12,.01);k.cyl([.705,.89,3.96],[.718,.83,3.96],.083,.083,12,.008);
    k.tube([[.70,.85,3.42],[.80,.6,3.66],[.86,.38,3.86],[.90,.2,4.02]],.012,6,{sm:10});k.box([.9,.10,3.98],[.05,.26,.26],.03);wheel(1.03,.10,3.98,.335,.235,24);});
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
  k.M(m.black);k.plate([[3.72,3.0],[4.1,3.04],[3.95,3.33],[3.86,3.31]],'x',0,.025,.008);k.plate([[1.9,.98],[2.2,.96],[1.94,.72],[1.88,.75]],'x',0,.02,.006);
  // ---- nose sensors: TADS drum, PNVS above
  k.M(m.olive);k.at([0,1.04,.52],[-Math.PI/2,0,0],()=>{k.lathe([[0,0],[.24,0],[.29,.04],[.29,.10],[.25,.14],[.25,.54],[.29,.57],[.29,.62],[.22,.66],[0,.66]],26,{cr:30,edge:i=>[1,3,6,7].includes(i)});});
  k.bone=1;k.M(m.olive2);
  k.box([0,1.38,.40],[.24,.34,.40],.05);k.box([0,1.655,.37],[.50,.07,.30],.03);
  const drum=s=>k.loft([[.10,.225],[.125,.245],[.36,.245],[.40,.22],[.43,.17],[.442,.08]].map(([x,r])=>Array.from({length:36},(_,i)=>{const a=i/36*Math.PI*2;return[x*s,1.38+Math.cos(a)*r,.345+Math.max(Math.sin(a)*r,-.195)];})),{cr:24,edge:i=>i===0});
  drum(1);drum(-1);
  // left: large germanium night window in a deep bezel. right: direct-view optics, TV and laser windows
  const bez=(x,y,w,h,r,z,mt=m.lens,d=.035)=>{const q=(a,zz)=>ring(rp([[x-w-a,y-h-a,r],[x+w+a,y-h-a,r],[x+w+a,y+h+a,r],[x-w-a,y+h+a,r]],2),zz);k.M(m.black).loft([q(.022,z+.03),q(.024,z-.022),q(.014,z-.03),q(.0,z-.026),q(-.004,z+d-.03)],{cr:35,capA:false,capB:false,open:1,flip:1});k.M(mt).loft([q(-.002,z+d-.034),q(-.002,z+d-.03)],{cr:30});};
  bez(-.245,1.38,.085,.105,.06,.147,m.brass);bez(.245,1.445,.085,.04,.03,.147);bez(.20,1.32,.036,.036,.034,.147);bez(.295,1.32,.034,.04,.02,.147,m.brass);
  k.bone=2;k.M(m.olive2);k.at([0,1.68,.48],[-Math.PI/2,0,0],()=>k.lathe([[0,0],[.17,0],[.18,.02],[.17,.05],[.12,.06],[0,.06]],20));
  k.loft([[.26,.88],[.30,1],[.52,1],[.64,.85],[.70,.6]].map(([z,q])=>ring(rp([[-.15*q,1.845-.115*q,.10],[.15*q,1.845-.115*q,.10],[.15*q,1.845+.115*q,.10],[-.15*q,1.845+.115*q,.10]],4),z)),{cr:32});bez(-.01,1.845,.088,.066,.03,.255,m.brass);k.M(m.iron).box([.162,1.84,.42],[.02,.1,.14],.006);
  k.bone=0;
  // nose side: pitot-like air data probe, hinges
  k.M(m.iron);k.sym(()=>{for(const y of[1.30,1.55])k.box([.405,y,.85],[.02,.05,.03],.005);});
  // ---- canopy, measured from side photographs (z,h): one unbroken roof line from the nose to the rotor deck, and
  // two big riveted windows a side in a flat sheet-metal wall. No steps, no struts.
  const X=(z,h)=>.55+.02*(z-4.16)-.115*(h-1.7),roof=[[1.42,2.04],[1.78,2.42],[3.0,2.885],[3.85,2.995],[4.16,3.01]];
  const W1=[[1.44,1.645],[1.43,1.96],[1.715,2.27],[2.68,2.715],[2.80,2.20],[1.84,1.69],[1.73,1.645]],W2=[[2.83,2.765],[3.09,2.845],[3.97,2.90],[3.95,2.76],[3.71,2.29],[3.57,2.155],[2.945,2.04]];
  const rnd=(w,r)=>rp(w.map(q=>[...q,r]),3),H1=rnd(W1,.045),H2=rnd(W2,.045);
  const grow=(w,d)=>{const n=w.length;let A=0;w.forEach((q,i)=>{const r=w[(i+1)%n];A+=q[0]*r[1]-r[0]*q[1];});const s=A>0?1:-1;return w.map((q,i)=>{const a=w[(i+n-1)%n],b=w[(i+1)%n],t=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...t);return[q[0]+t[1]/l*d*s,q[1]-t[0]/l*d*s];});};
  const P3=(q,o)=>[X(q[0],q[1])+o,q[1],q[0]];
  const sheet=(poly,holes,o0,o1)=>{const T2=a=>a.map(q=>new T.Vector2(q[0],q[1])),all=[...poly,...holes.flat()],F=[];
    const area=T.ShapeUtils.area(T2(poly));for(const f of T.ShapeUtils.triangulateShape(T2(poly),holes.map(T2))){let[a,b,c]=f.map(i=>all[i]);const s=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(s<0)[b,c]=[c,b];F.push([P3(a,o1),P3(b,o1),P3(c,o1),0]);
      // the outer face is cut fine, so that the baked shade of a corner does not run across the whole panel
      const cut=(a,b,c)=>{const l=[[a,b,c],[b,c,a],[c,a,b]].map(t=>[Math.hypot(t[0][0]-t[1][0],t[0][1]-t[1][1]),t]).sort((x,y)=>y[0]-x[0])[0];if(l[0]<(o1<-.04?.22:9)){F.push([P3(a,o0),P3(c,o0),P3(b,o0),0]);return;}const[p,q,r]=l[1],h=[(p[0]+q[0])/2,(p[1]+q[1])/2];cut(p,h,r);cut(h,q,r);};cut(a,b,c);}
    [poly,...holes].forEach((w,k)=>{const ccw=T.ShapeUtils.area(T2(w))>0,fl=ccw===(k===0);w.forEach((q,i)=>{const r=w[(i+1)%w.length],a=P3(q,o0),b=P3(r,o0),c=P3(r,o1),d=P3(q,o1);F.push(...(fl?[[a,b,c,1],[a,c,d,1]]:[[a,c,b,1],[a,d,c,1]]));});});return F;};
  const wall=[[1.37,1.5],[4.16,1.5],...roof.slice().reverse(),[1.37,2.0]];
  k.sym(()=>{k.M(m.olive).put(sheet(wall,[grow(H1,.038),grow(H2,.038)],0,-.045),{cr:25});for(const w of[H1,H2]){const g=grow(w,.038),F=[];w.forEach((q,i)=>{const j=(i+1)%w.length,a=P3(g[i],0),b=P3(g[j],0),c=P3(w[j],0),d=P3(w[i],0),e=P3(w[j],-.045),f=P3(w[i],-.045);F.push([a,b,c,0],[a,c,d,0],[d,c,e,1],[d,e,f,1]);});k.put(F,{cr:25,open:1,flip:T.ShapeUtils.area(w.map(q=>new T.Vector2(...q)))>0?0:1});}
    for(const w of[H1,H2]){k.M(m.olive2).put(sheet(grow(w,.036),[grow(w,-.006)],.007,-.01),{cr:25});
      k.M(m.grey).put(sheet(grow(w,.005),[grow(w,-.008)],.011,-.005),{cr:25});
      k.M(m.iron);const r=grow(w,.019);r.forEach((q,i)=>{const n=r[(i+1)%r.length],l=Math.hypot(n[0]-q[0],n[1]-q[1]),c=Math.floor(l/.062);for(let j=0;j<c;j++){const t=(j+.5)/c;k.box(P3([q[0]+(n[0]-q[0])*t,q[1]+(n[1]-q[1])*t],.009),[.006,.013,.013],0);}});}
    // edge rails along the roof line, hinges and door handles
    k.M(m.olive2);for(let i=0;i<roof.length-1;i++)k.bar(P3(roof[i],-.022),P3(roof[i+1],-.022),.062,.034,.008);
    k.M(m.iron);k.tube([P3([2.835,2.40],0),P3([2.835,2.40],.035),P3([2.875,2.20],.035),P3([2.875,2.20],0)],.009,5);k.tube([P3([4.0,2.27],0),P3([3.97,2.10],.04),P3([4.10,2.10],.04),P3([4.10,2.27],0)],.009,5);});
  const E=(i,o=-.03)=>P3(roof[i],o),mir=p=>[-p[0],p[1],p[2]];k.M(m.olive2);
  for(const[i,w]of[[0,.05],[1,.07],[2,.08],[3,.08]])k.bar(mir(E(i)),E(i),w,.034,.008);
  k.bar([0,roof[1][1],roof[1][0]],[0,roof[2][1],roof[2][0]],.03,.03,.006);
  {const a=E(3,0),b=E(4,0);k.loft([ring([[-a[0],a[1]-.03],[a[0],a[1]-.03],[a[0],a[1]+.012],[-a[0],a[1]+.012]],a[2]),ring([[-b[0],b[1]-.03],[b[0],b[1]-.03],[b[0],b[1]+.012],[-b[0],b[1]+.012]],b[2])]);}
  // wipers with their motors, and the wire cutter ahead of the roof
  k.M(m.black);k.bar([-.06,2.10,1.405],[.27,2.30,1.63],.012,.014,.003);k.box([-.06,2.07,1.385],[.05,.04,.05],.01);k.bar([-.05,2.45,1.80],[.20,2.715,2.50],.012,.014,.003);k.box([-.05,2.44,1.77],[.05,.05,.06],.01);
  k.loft([ring(rp(symPoly([[.42,2.0,.02],[.375,3.0,.06]]),2),4.08),ring(rp(symPoly([[.42,2.0,.02],[.375,3.0,.06]]),2),4.16)]);
  const G=(a,b,c,d,n=3)=>{const P=(u,v)=>[0,1,2].map(i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v);const F=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=[P(i/n,j/n),P((i+1)/n,j/n),P((i+1)/n,(j+1)/n),P(i/n,(j+1)/n)];F.push([q[0],q[1],q[2],0],[q[0],q[2],q[3],0]);}k.M(m.lens).put(F,{open:1,glass:1});};
  for(let i=0;i<3;i++)G(mir(E(i)),E(i),E(i+1),mir(E(i+1)));
  k.sym(()=>{for(const w of[H1,H2]){const c=w.reduce((a,q)=>[a[0]+q[0]/w.length,a[1]+q[1]/w.length],[0,0]);k.M(m.lens).put(w.map((q,i)=>[P3(c,-.02),P3(w[(i+1)%w.length],-.02),P3(q,-.02),0]),{open:1,glass:1});}});
  // ---- cockpit: consoles, instrument panels, seats, blast screen
  k.M(m.inside);k.box([0,1.615,2.80],[.94,.03,2.56],.01);k.box([0,1.78,1.62],[.72,.24,.32],.05);k.box([0,2.10,2.74],[.80,.72,.10],.03);k.box([0,2.44,2.80],[.62,.12,.16],.04);k.box([0,2.3,4.06],[.8,1.2,.05],.02);k.sym(()=>{k.box([.375,1.84,2.3],[.15,.16,.8],.03);k.box([.40,1.98,3.4],[.17,.18,.85],.03);});
  k.M(m.black);k.box([0,2.0,1.72],[.24,.20,.16],.03);k.box([0,2.01,1.82],[.13,.12,.10],.025);                        // CPG optical relay tube
  const inst=(x,y,z,w,h,mt)=>k.M(mt).box([x,y,z],[w,h,.008],.002,[-.12,0,0]);inst(-.23,1.95,1.79,.10,.09,m.crt);inst(.23,1.95,1.79,.10,.09,m.amber);for(let i=0;i<4;i++)inst(-.28+(i>1?.42:0)+(i%2)*.13,1.85,1.79,.05,.045,i%2?m.amber:m.crt);
  inst(0,2.37,2.885,.13,.11,m.crt);for(let i=0;i<8;i++)inst(-.27+(i%4)*.18+(i%4>1?.0:0),i>3?2.15:2.26,2.80,.055,.055,i%3?m.amber:m.crt);k.sym(()=>{for(let i=0;i<4;i++){k.M(i%2?m.amber:m.crt).box([.40,2.074,3.15+i*.12],[.07,.006,.03],.002);k.box([.375,1.924,2.05+i*.12],[.07,.006,.03],.002);}});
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
  seat(2.24,1.66);crew(2.24,1.58,4,-1);seat(3.55,2.02);crew(3.55,1.98,5,1);k.M(m.black);k.tube([[0,1.98,3.0],[0,2.16,3.10],[0,2.26,3.14]],.016,7,{sm:6});
  // ---- engine nacelles: big slab-sided boxes with nose gearboxes, inlets and the three-stack suppressor
  // front lip z 5.60, end of the suppressor z 7.96, centre line 2.43 high: the box is modelled long and pressed to the measured length
  k.sym(()=>k.at([0,.075,5.60-4.955*.741],null,()=>{const cx=1.0;const sec=(s,w,h,y,r=.11,dx=0)=>ring(rp([[cx+dx-w,y-h,r],[cx+dx+w,y-h,r],[cx+dx+w,y+h,r],[cx+dx-w,y+h,r]],4),s);
    k.M(m.olive);k.loft([[5.02,.27,.29,2.36,.2],[4.955,.285,.305,2.36,.21],[4.97,.305,.325,2.36,.21],[5.05,.33,.355,2.36,.21],[5.2,.355,.385,2.36,.19],[5.45,.375,.41,2.36,.15],[5.9,.38,.415,2.36,.11],[6.25,.38,.415,2.36,.11],[6.6,.38,.415,2.36,.11],[7.0,.38,.415,2.36,.10],[7.6,.378,.41,2.36,.09],[8.10,.37,.40,2.36,.08],[8.14,.36,.39,2.36,.08]].map(a=>sec(...a)),{capA:false,capB:false,open:1,cr:42,edge:i=>i===1});
    k.M(m.duct).loft([sec(5.02,.27,.29,2.36,.2),sec(5.2,.26,.28,2.36,.2),sec(5.21,.255,.275,2.36,.2)],{capA:false,open:1,flip:1});
    // nose gearbox
    k.M(m.olive);k.at([cx,2.36,4.58],null,()=>k.lathe([[0,.13],[.10,.13],[.105,-.02],[.13,-.035],[.18,.0],[.225,.10],[.235,.22],[.235,.62],[.22,.74],[0,.74]],22,{cr:40}));k.M(m.iron);for(let i=0;i<8;i++){const a=i*.785+.39;k.cyl([cx+Math.cos(a)*.215,2.36+Math.sin(a)*.215,4.80],[cx+Math.cos(a)*.215,2.36+Math.sin(a)*.215,4.84],.014,.014,6,.002);}for(let i=0;i<4;i++){const a=i*1.571+.785;k.bar([cx+Math.cos(a)*.2,2.36+Math.sin(a)*.2,5.04],[cx+Math.cos(a)*.31,2.36+Math.sin(a)*.32,5.04],.02,.1,.006);}
    k.M(m.olive);k.loft([[.30,4.72,.30,.30],[.72,4.74,.20,.25],[.95,4.80,.14,.18]].map(([x,z,w,h])=>rp([[z,2.36-h,.08],[z+2*w+.25,2.36-h,.08],[z+2*w+.25,2.36+h,.08],[z,2.36+h,.08]],3).map(q=>[x,q[1],q[0]])),{cr:42});k.box([.62,2.36,6.0],[.12,.52,1.5],.03);
    // cowl furniture: louvres, latches, hinges, drain, scoop
    k.M(m.duct).box([cx+.378,2.50,6.93],[.012,.26,.36],.004);k.M(m.olive2);for(let i=0;i<7;i++)k.box([cx+.386,2.395+i*.036,6.93],[.035,.009,.36],.003,[0,0,-.6]);
    k.M(m.iron);for(const z of[5.45,5.95,6.45])for(const y of[2.06,2.62])k.box([cx+.384,y,z],[.014,.055,.03],.004);for(const z of[5.5,6.0,6.5])k.box([cx-.1,2.776,z],[.12,.014,.05],.004);k.cyl([cx+.1,1.97,6.7],[cx+.12,1.86,6.78],.018,.018,8,.003);
    k.M(m.olive2);k.loft([ring(rp([[cx-.1,2.75,.01],[cx+.16,2.75,.01],[cx+.13,2.86,.03],[cx-.07,2.86,.03]],2),5.72),ring(rp([[cx-.1,2.75,.01],[cx+.16,2.75,.01],[cx+.11,2.79,.02],[cx-.05,2.79,.02]],2),6.2)]);k.M(m.duct).box([cx+.03,2.80,5.718],[.17,.07,.012],.004);
    // suppressor: the cowl runs straight back to a flat black opening, split in three
    k.M(m.burnt).loft([sec(8.14,.36,.39,2.36,.08),sec(8.10,.335,.365,2.36,.07),sec(7.75,.32,.35,2.36,.07)],{capA:false,capB:false,open:1,flip:1});k.M(m.duct).box([cx,2.36,7.74],[.66,.72,.02],0);
    k.M(m.burnt);for(const y of[2.24,2.48])k.box([cx,y,7.93],[.66,.022,.36],0,[.12,0,0]);for(const x of[-.11,.11])k.box([cx+x,2.36,7.93],[.018,.70,.34],0);
  },[1,1,.741]));
  // ---- stub wings
  k.at([0,.08,-.6],null,()=>{const f=foil(9,1,.14);k.sym(()=>{k.M(m.olive);const S=[];for(let i=0;i<=9;i++){const t=i/9;S.push([.5+t*2.0,5.5+.10*t,1.30-.16*t,.225-.035*t,1.80-.03*t]);}S.push([2.56,5.63,1.05,.13,1.765]);k.loft(S.map(([x,z,c,t,y])=>f.map(([u,v])=>[x,y+v*t,z+u*c])),{cr:45});k.box([.62,1.80,6.1],[.12,.32,1.35],.05);
    // pylons
    for(const x of[1.52,2.26]){k.M(m.olive2);k.plate([[5.62,1.70],[6.62,1.70],[6.55,1.50],[6.42,1.43],[5.72,1.43],[5.58,1.52]],'x',x,.12,.025);k.M(m.iron);k.box([x,1.425,5.85],[.06,.05,.1],.01);k.box([x,1.425,6.3],[.06,.05,.1],.01);for(const z of[5.8,6.35])k.sym(()=>0);for(const d of[-1,1])for(const z of[5.85,6.3])k.bar([x+d*.055,1.47,z],[x+d*.13,1.37,z],.02,.03,.005);}
    // wing tip: position light, formation strip, pitot
    k.M(m.navG).ball([2.585,1.77,5.93],.045,10,{},[.7,.8,1.3]);k.M(m.black);k.box([2.545,1.77,5.93],[.05,.07,.18],.015);k.M(m.strip);k.box([2.2,1.875,6.15],[.34,.008,.045],.003,[0,.0,-.02]);});
  k.M(m.iron);k.cyl([2.50,1.77,5.70],[2.50,1.77,5.12],.016,.010,8,.002);k.cyl([-2.50,1.77,5.70],[-2.50,1.77,5.12],.016,.010,8,.002);
  // the port light is red
  const last=A.O;let xs=0;for(const o of last)if(o.mat===m.navG&&o.P[0]<0)o.mat=m.navR;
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
  });
  // fuselage formation strips
  k.M(m.strip);k.sym(()=>{k.box([.425,1.37,9.3],[.03,.05,.42],.004,[0,.05,0]);});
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
const hub=[0,3.80-GY,5.10-S0],tail=[-.42,3.50-GY,14.03-S0],ehub=[0,1.49,.25],etail=[.2,1.05,8.0];
const body=A.O.filter(o=>!o.glass),glass=A.O.filter(o=>o.glass);const nb=o=>o.bone!==7&&o.bone!==8;
if(process.argv[2]){const by={};for(const o of [...A.O,...Rm.O]){const k=mat[o.mat]+":"+o.P.length/9;by[k]=(by[k]||0)+o.P.length/9;}console.log(Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,45));}
const all=[...body,...moved(Rm,...hub).filter(nb),...moved(Rt,...tail).filter(nb)];
const loc=(K,p)=>moved(K,...p);
const back=(g,p)=>{for(let i=0;i<g.pos.length;i+=3){g.pos[i]-=p[0];g.pos[i+1]-=p[1];g.pos[i+2]-=p[2];}return g;};
const out=[finish(body,all,'body'),finish(glass,[...glass].slice(0,1),'glass',{rays:1}),back(finish(loc(Rm,hub),all,'rotor'),hub),back(finish(loc(Rt,tail),all,'tail'),tail),finish(E.O,E.O,'foe'),finish(Er.O,Er.O.filter(nb),'foeRotor'),finish(Et.O,Et.O.filter(nb),'foeTail')];
const by={};for(const o of[...A.O,...Rm.O,...Rt.O])by[mat[o.mat]]=(by[mat[o.mat]]||0)+o.P.length/9;console.log(by);
const b=pack(out);fs.writeFileSync(new URL('../assets/heli.bin',import.meta.url),b);fs.writeFileSync(new URL('../src/heli-mats.js',import.meta.url),`// written by tools/heli-model.mjs\nexport const MATS=${JSON.stringify(mat)},HUB=${JSON.stringify(hub)},TAIL=${JSON.stringify(tail)},EHUB=${JSON.stringify(ehub)},ETAIL=${JSON.stringify(etail)};\n`);
const bb=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(const o of body)o.P.forEach((v,i)=>{const a=i%3;bb[a*2]=Math.min(bb[a*2],v);bb[a*2+1]=Math.max(bb[a*2+1],v);});console.log('bbox',bb.map(v=>v.toFixed(2)).join(' '),(b.length/1024|0)+' KB');
