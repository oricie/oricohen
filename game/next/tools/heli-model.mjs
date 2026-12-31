// node tools/heli-model.mjs -> assets/heli.bin : AH-64A and the enemy gunship, modelled to measure.
// x right, y height above ground, z = station from the nose (m). Shifted at the end so the rotor mast keeps its old place in the scene.
// The outer airframe is not ours: tools/heli-import.mjs (AH-64 by Arion Digital, CC BY 4.0) writes tools/heli-real.bin.gz, laid on this model.
import fs from 'fs';import * as T from 'three';import {Kit,V,rp,stations,foil,finish,pack} from './kit.mjs';
const mat=['olive','olive2','black','tyre','iron','chrome','burnt','duct','lens','missile','yellow','brown','helmet','suit','skin','visor','vest','navR','navG','navW','strip','crt','amber','lamp','inside','seat','tube','ir','brass','steelw','foeA','foeB','foeRed','foeGlow','foeGlass','eye','blade','bladeTip','rocket','grey','germ','dial','glove'],m=Object.fromEntries(mat.map((k,i)=>[k,i]));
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
  // ---- cheek avionics bays (EFAB, short type of the A model): bevelled prow, flat side 1.86 m apart (front and plan view of TM 1-1520-238-10, fig. 2-3), chamfered shelf
  const CK=[[.98,.50,1.13,1.35],[1.02,.54,1.08,1.385],[1.30,.69,1.00,1.45],[1.62,.845,.955,1.51],[1.86,.905,.94,1.55],[2.25,.925,.93,1.58],[2.75,.93,.93,1.61],[3.3,.93,.93,1.64],[3.65,.93,.93,1.655],[4.0,.93,.93,1.67],[4.6,.93,.935,1.69],[5.1,.91,.955,1.69],[5.5,.84,1.0,1.67],[5.95,.66,1.10,1.60]];
  const ck=(z,c=1)=>{let i=0;while(i<CK.length-2&&z>CK[i+1][0])i++;const a=CK[i],b=CK[i+1];return a[c]+(b[c]-a[c])*(z-a[0])/(b[0]-a[0]);};
  k.sym(()=>{k.loft(CK.map(([s,x,yb,yt])=>{const i=Math.min(.49,x-.17),h=yt-yb,rise=s=>.075+.135*Math.max(0,Math.min(1,(s-1.9)/.9));return ring(rp([[.2,yb-.02,0],[x-.12,yb,.018],[x,yb+Math.min(.13,h*.35),.012],[x,yb+h*.5,0],[x,yt-Math.min(.10,h*.3),.012],[x-.09,yt,.012],[i,yt+rise(s),.02],[.2,yt+rise(s)+.01,0]],1),s);}),{cr:20,lean:.8,edge:(i,j)=>j===8||j===10?1:0});
    // ventilation grilles, sockets, jacking point, fasteners of the bay doors
    for(const[z,y]of[[3.95,1.40],[3.63,1.12]]){const x=ck(z)+.002;k.M(m.duct).box([x,y,z],[.010,.13,.18],0);k.M(m.olive2);for(const d of[-1,1]){k.box([x+.003,y+d*.075,z],[.022,.018,.22],.005);k.box([x+.003,y,z+d*.1],[.022,.15,.018],.005);}for(let i=0;i<5;i++)k.box([x+.005,y-.05+i*.025,z],[.018,.006,.18],0,[0,0,.6]);}
    k.M(m.iron);for(const z of[2.02,2.40,2.80,3.20,3.42,4.22,4.45,4.78])for(const y of[1.14,1.45])k.box([ck(z)+.004,y,z],[.012,.045,.022],0);
    // spiral antenna of the radar warner on the prow, slot in the bevel
    k.M(m.black);k.axis([.765,1.25,1.46],[.80,1.25,1.444],()=>{k.lathe([[0,0],[.062,0],[.062,.008],[.05,.018],[0,.024]],16,{cr:30});k.M(m.olive2).lathe([[.060,-.01],[.074,-.01],[.074,.010],[.060,.012]],16,{cr:30});});
    // fixed beacon tube on the shoulder, boarding handles, ground sockets, hydraulic cap
    k.M(m.olive2);k.box([.62,1.93,3.80],[.14,.09,.22],.02);k.at([.685,1.965,3.60],null,()=>{k.lathe([[0,.0],[.058,.0],[.066,.012],[.066,.05],[.060,.056],[.060,.36],[.045,.40],[0,.41]],18,{cr:35});k.M(m.duct).lathe([[0,-.002],[.05,-.002]],14,{open:1});});k.M(m.iron);for(const z of[3.68,3.90])k.at([.685,1.965,z],null,()=>k.lathe([[.060,0],[.069,.002],[.069,.018],[.060,.02]],14));
    // U handles and folding steps up the side (photographs: one row between canopy and wing)
    for(const[y,z]of[[2.62,4.40],[2.34,4.44],[2.05,4.48]])k.tube([[.50+(2.62-y)*.06,y,z],[.60+(2.62-y)*.05,y+.004,z],[.60+(2.62-y)*.05,y+.004,z+.20],[.50+(2.62-y)*.06,y,z+.20]],.012,6);
    k.tube([[.90,1.0,4.65],[.98,.90,4.65],[.98,.90,4.81],[.90,1.0,4.81]],.013,6);k.tube([[.89,.98,2.12],[.96,.90,2.12],[.96,.90,2.26],[.89,.98,2.26]],.012,6);
    k.M(m.black);k.cyl([.915,1.33,4.55],[.945,1.33,4.55],.034,.034,12,.004);k.box([.935,1.30,2.60],[.012,.05,.05],.004);k.cyl([.92,1.06,3.05],[.942,1.06,3.05],.03,.03,12,.004);
    k.M(m.olive);});
  // ---- turtledeck: transmission and engine deck running back to the boom
  k.loft([[4.12,1,2.93],[4.6,1,2.90],[5.2,.99,2.86],[5.9,.93,2.76],[6.6,.8,2.55],[7.2,.66,2.3]].map(([z,q,t])=>ring(rp(symPoly([[.52*q,1.98,0],[(.55-.115*(t-1.7))*q,t,.06]]),4),z)),{cr:42});
  k.loft(stations([[3.93,.30,2.0,3.05],[4.05,.34,2.0,3.115],[5.2,.36,2.0,3.11],[5.95,.36,2.0,3.10],[6.3,.35,2.0,3.02],[6.96,.32,2.0,2.83],[7.6,.27,2.0,2.62],[8.17,.21,2.0,2.36],[8.9,.14,1.9,2.055]],.36).map(([s,w,yb,yt])=>ring(rp(symPoly([[w*1.12,yb,0],[w*1.06,yb+(yt-yb)*.6,.10],[w*.86,yt,.08]]),4),s)),{cr:42});
  // ---- rotor deck: a coaming open to the front round the well of the mast, two nostrils ahead of it, the static mast on its struts, fixed swashplate and servos
  k.M(m.duct).at([0,3.112,5.10],[-Math.PI/2,0,0],()=>k.lathe([[.40,.0],[0,.0]],24,{open:1}));
  k.M(m.olive);{const S=[];for(let i=0;i<=22;i++){const a=(-152+i/22*304)*Math.PI/180,s=Math.sin(a),c=Math.cos(a),e=i<2||i>20?.05:0;S.push(rp([[.37,3.06],[.425,3.06],[.405,3.19-e,.012],[.375,3.19-e,.012]],2).map(([r,y])=>[s*r*.93,y,5.10+c*r]));}k.loft(S,{cr:40});}
  k.sym(()=>{k.M(m.olive);k.loft([[4.20,.082,.058],[4.24,.095,.072],[4.42,.095,.070],[4.66,.07,.03],[4.74,.05,.012]].map(([z,w,h])=>Array.from({length:14},(_,i)=>{const a=i/14*6.2832;return[.235+Math.cos(a)*w,3.105+Math.max(-.03,Math.sin(a)*h),z];})),{cr:44});k.M(m.duct).at([.235,3.112,4.197],null,()=>k.lathe([[0,0],[.064,0]],14,{open:1}));});
  k.M(m.iron);k.at([0,3.10,5.10],[-Math.PI/2,0,0],()=>{k.lathe([[0,0],[.225,0],[.235,.02],[.225,.045],[.15,.075],[.132,.12],[.125,.60],[0,.60]],22,{cr:35});k.lathe([[.135,.225],[.262,.225],[.282,.24],[.282,.275],[.262,.29],[.17,.30],[.135,.30]],26,{cr:30});for(let i=0;i<12;i++){const a=i*.5236;k.box([Math.cos(a)*.205,Math.sin(a)*.205,.05],[.018,.018,.02],0,[0,0,a]);}});
  for(let i=0;i<8;i++){const a=i*.7854+.39;k.cyl([Math.cos(a)*.325,3.10,5.10+Math.sin(a)*.325],[Math.cos(a)*.135,3.315,5.10+Math.sin(a)*.135],.017,.014,7);}
  for(let i=0;i<3;i++){const a=i*2.094+.5,c=Math.cos(a),s=Math.sin(a);k.M(m.olive2).cyl([c*.315,3.05,5.10+s*.315],[c*.300,3.24,5.10+s*.300],.034,.034,10,.006);k.M(m.chrome).cyl([c*.300,3.23,5.10+s*.300],[c*.288,3.34,5.10+s*.288],.015,.015,7);k.M(m.iron).ball([c*.286,3.352,5.10+s*.286],.026,8);}
  k.bar([.10,3.15,4.80],[.02,3.27,4.72],.05,.022,.004);k.bar([.02,3.27,4.72],[.0,3.36,4.84],.05,.022,.004);
  k.M(m.black);for(const[x,z]of[[.20,4.93],[-.21,5.28],[.17,5.31]])k.tube([[x,3.09,z],[x*1.25,3.22,z*.995+.02],[x*.95,3.33,z]],.010,5,{sm:6});
  k.M(m.olive);
  // deck details: intake grilles, latches, cooling scoops, hand rails
  k.sym(()=>{k.M(m.duct).box([.40,2.62,6.1],[.03,.24,.5],.008,[0,-.08,.12]);k.M(m.iron);for(let i=0;i<8;i++)k.box([.417,2.52+i*.03,6.1],[.03,.008,.5],.003,[.0,-.08,.5]);k.M(m.olive2);
    k.box([.22,3.10,5.80],[.14,.05,.26],.02);k.M(m.iron);for(const z of[4.4,4.95])k.box([.488,2.33,z],[.012,.05,.03],.004);for(const z of[4.32,4.62,4.92])k.box([.425,2.86,z],[.016,.022,.05],0,[0,0,.5]);k.tube([[.33,3.02,5.62],[.40,3.06,5.62],[.40,3.02,5.94],[.33,2.98,5.94]],.010,6);k.M(m.olive);});
  k.M(m.black);k.plate([[4.56,3.10],[4.74,3.10],[4.70,3.29],[4.63,3.29]],'x',-.12,.016,.005);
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
  k.bone=6;k.M(m.olive);{const f=foil(8,1,.12);const S=[];for(let i=0;i<=8;i++){const x=.06+i/8*1.62,t=i/8;S.push([x,13.70+.26*t,1.03-.24*t,.125-.035*t]);}S.push([1.70,14.00,.68,.05]);
    k.sym(()=>{k.loft(S.map(([x,z,c,t])=>f.map(([u,v])=>[x,1.68+v*t,z+u*c])),{cr:45});k.M(m.strip).box([1.2,1.745,14.1],[.3,.01,.04],.003);k.M(m.olive);});k.M(m.olive2);k.box([0,1.68,13.85],[.24,.16,.5],.04);}
  k.bone=0;
  // ---- tail wheel: long trailing fork
  const TW=14.49,MW=3.92;   // wheel stations: 10.57 m apart (true wheelbase 10.59)
  k.M(m.olive2);k.sym(()=>{k.loft([[13.42,1.08,.030,.055],[13.7,.93,.026,.062],[14.2,.69,.022,.05],[TW-.02,.565,.020,.036]].map(([z,y,w,h])=>rp([[-w,-h,.012],[w,-h,.012],[w,h,.012],[-w,h,.012]],2).map(q=>[.055+(z-13.42)*.045+q[0],y+q[1],z+q[1]*.6])),{cr:35});});k.bar([0,1.10,13.40],[0,.80,13.98],.13,.10,.03);k.M(m.chrome).cyl([0,.80,14.06],[0,1.20,13.78],.026,.026,10);k.M(m.olive2).cyl([0,.98,13.93],[0,1.34,13.68],.048,.048,12,.008);k.M(m.iron).cyl([0,.955,13.95],[0,1.0,13.92],.056,.056,12,.004);k.tube([[.04,1.2,13.6],[.10,.98,13.8],[.075,.72,14.2],[.06,.60,14.44]],.008,5,{sm:8});
  // tyre with shoulder, four grooves and cross cuts; hub in two halves with its bolts, brake disc and valve inside
  const wheel=(x,y,z,r,w,n)=>{k.at([x,y,z],[0,Math.PI/2,0],()=>{const h=w/2,g=r*.972,big=n>20;k.M(m.tyre).lathe([[r*.53,-h*.86],[r*.60,-h*.97],[r*.75,-h],[r*.86,-h*.95],[r*.945,-h*.80],[r*.985,-h*.60],...(big?[-.44,-.15,.15,.44]:[-.3,.3]).flatMap(c=>[[r,-h*0+h*c-h*.035],[g,h*c-h*.02],[g,h*c+h*.02],[r,h*c+h*.035]]),[r*.985,h*.60],[r*.945,h*.80],[r*.86,h*.95],[r*.75,h],[r*.60,h*.97],[r*.53,h*.86]],n,{cr:35});
    for(const s of[-1,1]){k.at([0,0,0],s<0?[0,Math.PI,0]:null,()=>{k.M(m.olive2).lathe([[0,h*.66],[r*.12,h*.66],[r*.15,h*.56],[r*.17,h*.40],[r*.38,h*.34],[r*.43,h*.62],[r*.47,h*.86],[r*.52,h*.90],[r*.545,h*.84],[r*.545,h*.6],[0,h*.3]],n>20?26:16,{cr:32});k.M(m.duct);if(big)for(let i=0;i<8;i++){const a=i*.7854+.39;k.at([Math.cos(a)*r*.31,Math.sin(a)*r*.31,h*.372],null,()=>k.lathe([[0,0],[r*.052,0]],8,{open:1}));}k.M(m.iron);for(let i=0;i<8;i++){const a=i*.7854;k.cyl([Math.cos(a)*r*.225,Math.sin(a)*r*.225,h*.36],[Math.cos(a)*r*.225,Math.sin(a)*r*.225,h*.50],r*.034,r*.034,6,.002);}k.cyl([0,0,h*.6],[0,0,h*.74],r*.07,r*.05,8,.003);});}});};
  k.M(m.iron).cyl([-.11,.54,TW],[.11,.54,TW],.028,.028,10);wheel(0,.54,TW,.19,.13,20);
  // ---- main gear: cross tube, trailing arm splayed outwards, oleo strut with its chromed piston and boot, torque link, brake and its hose
  k.M(m.olive2);k.cyl([-.66,.98,3.28],[.66,.98,3.28],.085,.085,14,.012);
  k.sym(()=>{k.M(m.olive2);const p0=[.60,1.00,3.22],p1=[.875,.135,MW-.03];k.loft([[-.08,.085,.10],[0,.10,.125],[.15,.095,.13],[.45,.072,.105],[.75,.060,.085],[.92,.062,.075],[1.02,.075,.075]].map(([t,w,h])=>Array.from({length:16},(_,i)=>{const a=i/16*6.2832,c=Math.cos(a),s=Math.sin(a),x=p0[0]+(p1[0]-p0[0])*t,y=p0[1]+(p1[1]-p0[1])*t,z=p0[2]+(p1[2]-p0[2])*t,u=Math.sign(c)*Math.abs(c)**.8*w,v=Math.sign(s)*Math.abs(s)**.8*h;return[x+u,y+v*.62,z+v*.78];})),{cr:44});
    k.cyl([.80,.10,MW],[1.0,.10,MW],.060,.060,14,.01);k.M(m.iron);k.at([.885,.10,MW],[0,Math.PI/2,0],()=>k.lathe([[0,-.03],[.165,-.03],[.172,-.022],[.172,.022],[.165,.03],[0,.03]],22,{cr:35}));k.M(m.olive2);k.box([.875,.22,MW-.10],[.085,.09,.13],.02,[.7,0,0]);
    k.cyl([.60,1.5,MW-.04],[.70,.74,MW-.03],.068,.068,14,.010);k.M(m.iron).cyl([.696,.77,MW-.03],[.708,.68,MW-.028],.080,.080,14,.008);k.M(m.chrome).cyl([.70,.74,MW-.03],[.80,.25,MW-.01],.044,.044,14);k.M(m.olive2).cyl([.795,.29,MW-.01],[.825,.13,MW],.060,.060,12,.01);
    k.M(m.iron);k.bar([.715,.70,MW+.07],[.80,.50,MW+.17],.07,.022,.005);k.bar([.80,.50,MW+.17],[.815,.27,MW+.07],.07,.022,.005);k.cyl([.765,.50,MW+.17],[.835,.50,MW+.17],.018,.018,7);
    k.M(m.black);k.tube([[.66,.92,3.34],[.72,.78,3.50],[.80,.50,3.74],[.87,.27,3.86],[.89,.20,MW+.06]],.011,6,{sm:12});k.tube([[.72,.70,MW+.03],[.78,.55,MW+.12],[.84,.36,MW+.10],[.86,.24,MW+.03]],.009,5,{sm:9});k.M(m.iron);for(const t of[.3,.55,.78])k.at([p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t+.085,p0[2]+(p1[2]-p0[2])*t-.02],null,()=>k.box([0,-.02,0],[.17,.02,.03],0,[.6,0,-.3]));k.tube([[.84,.06,MW-.06],[.80,-.02,MW-.08],[.84,-.05,MW-.04],[.88,.02,MW-.02]],.010,5);
    wheel(1.015,.10,MW,.335,.235,34);});
  // ---- chin: M230 chain gun on its cradle
  k.M(m.olive2);k.lathe;k.at([0,.93,2.55],[Math.PI/2,0,0],()=>k.lathe([[0,-.05],[.27,-.05],[.27,.02],[.24,.05],[0,.05]],22));
  k.bone=3;k.M(m.iron);k.sym(()=>k.plate([[2.35,.88],[2.74,.88],[2.70,.66],[2.60,.56],[2.46,.56],[2.38,.68]],'x',.155,.03,.007));k.box([0,.875,2.55],[.36,.045,.40],.012);
  k.M(m.black);k.box([0,.66,2.72],[.19,.2,.74],.025);k.box([0,.775,2.70],[.13,.06,.5],.015);k.box([.0,.66,3.14],[.15,.15,.14],.03);k.box([.12,.68,2.86],[.09,.13,.24],.02);k.M(m.iron);
  k.at([0,.655,2.36],[0,Math.PI,0],()=>{k.lathe([[0,0],[.072,0],[.072,.10],[.058,.12],[.058,.34],[.05,.36],[.036,.40],[.032,.98],[.030,1.10],[.043,1.11],[.043,1.22],[.034,1.23],[.034,1.235],[.019,1.235],[.019,1.0],[0,1.0]],14,{cr:30});for(let i=0;i<9;i++)k.lathe([[.057,.13+i*.024],[.068,.137+i*.024],[.068,.145+i*.024],[.057,.15+i*.024]],14,{cr:30});for(let i=0;i<4;i++){const a=i*1.5708+.785;k.box([Math.cos(a)*.043,Math.sin(a)*.043,1.165],[.012,.012,.07],.002,[0,0,a]);}k.bar([.05,-.045,.1],[.03,-.028,.66],.014,.014,.003);k.bar([-.05,-.045,.1],[-.03,-.028,.66],.014,.014,.003);});
  k.sym(()=>{k.M(m.iron);k.tube([[.155,.86,2.42],[.145,.74,2.24],[.075,.672,1.80]],.013,6);k.tube([[.12,.50,2.92],[.115,.505,2.34],[.066,.632,1.80]],.013,6);k.tube([[.155,.60,2.62],[.13,.49,2.72],[.12,.47,3.08],[.05,.46,3.16],[0,.46,3.16]],.014,6);k.cyl([.118,.505,2.40],[.145,.74,2.24],.010,.010,6,.002);k.cyl([.118,.505,2.70],[.155,.70,2.40],.010,.010,6,.002);
    k.M(m.steelw);k.cyl([.112,.86,2.86],[.108,.60,2.80],.012,.012,8,.002);k.M(m.iron);for(let i=0;i<9;i++)k.at([.1115-.0004*i,.835-i*.026,2.854-i*.006],[Math.PI/2,0,0],()=>k.lathe([[.016,-.004],[.026,0],[.016,.004]],8,{open:1}));
    k.M(m.black);k.tube([[.17,.88,2.44],[.20,.70,2.52],[.17,.56,2.70],[.11,.60,2.92]],.012,6,{sm:9});k.tube([[.10,.90,2.36],[.09,.80,2.16],[.05,.74,2.10],[.05,.70,2.30]],.009,5,{sm:8});});
  k.M(m.iron);k.at([0,.655,1.76],null,()=>{k.lathe([[.034,0],[.070,.0],[.078,.008],[.078,.05],[.070,.058],[.034,.058]],16,{cr:32});});k.at([0,.655,1.70],null,()=>k.lathe([[.034,0],[.046,.0],[.046,.06],[.034,.06]],12,{cr:32}));
  k.M(m.olive2);k.cyl([-.075,.80,2.62],[-.075,.80,2.98],.052,.052,14,.008);k.M(m.iron);k.cyl([-.075,.80,2.98],[-.075,.80,3.03],.034,.034,10,.004);k.box([0,.56,2.62],[.13,.03,.34],.008);for(const z of[2.46,2.62,2.78,2.94])k.sym(()=>k.cyl([.096,.70,z],[.106,.70,z],.012,.012,6,.002));
  k.bone=0;k.M(m.iron);{const S=[];for(let i=0;i<=18;i++){const t=i/18;const p=[.16+.16*Math.sin(t*3.14),.68+.36*t*t,2.86+.42*t];const w=i%2?.052:.043;S.push(rp([[p[0]-.028,p[1]-w,.012],[p[0]+.028,p[1]-w,.012],[p[0]+.028,p[1]+w,.012],[p[0]-.028,p[1]+w,.012]],1).map(q=>[q[0],q[1],p[2]+(q[1]-p[1])*-.6]));}k.loft(S,{cr:20});}
  // landing light and belly bits
  k.M(m.iron);k.axis([.0,1.06,1.55],[.0,.93,1.36],()=>{k.lathe([[0,-.02],[.09,-.02],[.11,.02],[.115,.11],[.10,.12],[.092,.1]],18,{open:0});k.M(m.lamp).lathe([[.093,.095],[.06,.108],[0,.113]],18);});
  k.M(m.olive2);k.sym(()=>k.box([.42,.90,6.3],[.2,.05,.5],.015));k.M(m.black);k.box([0,.915,5.2],[.4,.03,.4],.01);k.box([0,1.0,8.05],[.2,.05,.3],.015);k.M(m.navR).ball([0,.86,6.9],.05,10,{},[1,.8,1]);
  // wire cutters
  k.M(m.black);k.plate([[3.72,3.0],[4.1,3.04],[3.95,3.33],[3.86,3.31]],'x',0,.025,.008);k.plate([[1.9,.98],[2.2,.96],[1.94,.72],[1.88,.75]],'x',0,.02,.006);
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
      k.M(m.black).put(sheet(grow(w,.005),[grow(w,-.008)],.011,-.005),{cr:25});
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
  // ---- nose sensors, from photographs: TADS barrel in two halves about a boxed spine, under a shroud ring; PNVS turret on top
  // port half (x<0): day side, one tall window, wide above and narrow below. starboard half: night side, the barrel cut off flat by one big germanium window
  {const orb=(F,d)=>F.map(t=>{const n=V(...t[1]).sub(V(...t[0])).cross(V(...t[2]).sub(V(...t[0])));return n.dot(V(...d))<0?[t[0],t[2],t[1],t[3]||0]:t;});
  const win=(poly,at,mt,rim=.018,bulge=.012,d=[0,0,-1])=>{const g=[[rim,.024],[rim,-.012],[rim*.75,-.017],[.004,-.017],[-.002,-.012],[-.002,.024]].map(([e,z])=>grow(poly,e).map(q=>at(q,z)));k.M(m.iron).loft([...g,g[0]],{cr:30,capA:false,capB:false,open:0,edge:i=>i===2});
    const c=poly.reduce((a,q)=>[a[0]+q[0]/poly.length,a[1]+q[1]/poly.length],[0,0]),R=[1,.7,.35].map((s,i)=>poly.map(q=>at([c[0]+(q[0]-c[0])*s,c[1]+(q[1]-c[1])*s],.004-bulge*[0,.6,.92][i]))),o=at(c,.004-bulge),F=[],n=poly.length;for(let i=0;i<n;i++){const j=(i+1)%n;for(let r=0;r<2;r++)F.push([R[r][i],R[r][j],R[r+1][j],0],[R[r][i],R[r+1][j],R[r+1][i],0]);F.push([R[2][i],R[2][j],o,0]);}k.M(mt).put(orb(F,d),{open:1,cr:80});};
  k.M(m.olive);k.at([0,1.04,.52],[-Math.PI/2,0,0],()=>k.lathe([[0,0],[.20,0],[.25,.03],[.27,.07],[.27,.12],[.25,.16],[.25,.54],[.285,.58],[.285,.62],[.22,.66],[0,.66]],28,{cr:30}));
  k.bone=1;const YD=1.38,ZD=.345,drum=(s,P,cut)=>k.loft(P.map(([x,r])=>Array.from({length:40},(_,i)=>{const a=i/40*Math.PI*2;let z=Math.min(Math.sin(a)*r,.19);if(cut)z=Math.max(z,-.200+(x-.09)*.16);return[x*s,YD+Math.cos(a)*r,ZD+z];})),{cr:32});
  drum(-1,[[.088,.240],[.100,.262],[.20,.268],[.29,.264],[.345,.248],[.385,.215],[.41,.165],[.425,.09],[.428,.02]]);drum(1,[[.088,.240],[.100,.262],[.20,.268],[.31,.266],[.365,.258],[.392,.235],[.405,.195],[.410,.12]],1);
  k.box([0,1.41,.325],[.172,.55,.44],.035);k.box([0,1.13,.36],[.12,.05,.30],.02);k.M(m.iron);for(const x of[-.05,.05])for(const y of[1.36,1.44,1.60])k.at([x,y,.1045],[0,Math.PI,0],()=>k.lathe([[0,.006],[.009,.006],[.010,0]],6,{open:1,flip:1}));k.M(m.olive2);k.box([0,1.25,.107],[.13,.09,.012],.004);
  const front=(q,z)=>[q[0],q[1],ZD-Math.sqrt(Math.max(.01,.268**2-(q[1]-YD)**2))*.35-.268*.65+z-.004+.006];
  win(rp([[-.305,1.545,.05],[-.135,1.545,.05],[-.135,1.40,.05],[-.170,1.235,.045],[-.270,1.235,.045],[-.305,1.40,.05]],4),(q,z)=>[q[0],q[1],.082+(YD-q[1])*.03+z],m.lens,.017,.010);
  k.M(m.iron);k.box([-.22,1.448,.074],[.166,.007,.010],0);k.at([-.22,1.315,.080],[0,Math.PI,0],()=>k.lathe([[.042,.006],[.047,.011],[.052,.006]],20,{open:1,flip:1}));
  win(rp([[.118,1.185,.03],[.330,1.185,.06],[.386,1.29,.06],[.386,1.48,.06],[.345,1.585,.07],[.118,1.585,.03]],4),(q,z)=>[q[0],q[1],ZD-.200+(q[0]-.09)*.16-.004+z],m.germ,.016,.006);
  // shroud ring with its hinge lugs, side plates and hoses
  k.M(m.olive);k.at([0,1.655,.44],[-Math.PI/2,0,0],()=>k.lathe([[0,0],[.29,0],[.305,.008],[.305,.030],[.285,.045],[0,.045]],32,{cr:32}),[1.02,1,1]);k.sym(()=>{k.box([.318,1.60,.40],[.034,.17,.20],.012);k.M(m.iron);for(const[y,z]of[[1.65,.33],[1.56,.33],[1.65,.47],[1.56,.47]])k.cyl([.332,y,z],[.342,y,z],.010,.010,6);k.box([.07,1.712,.155],[.035,.05,.06],.006);k.cyl([.045,1.72,.135],[.095,1.72,.135],.013,.013,7);k.box([.21,1.708,.24],[.06,.02,.035],.004);k.M(m.black).tube([[.24,1.50,.55],[.30,1.44,.62],[.30,1.30,.62],[.24,1.22,.55]],.013,6,{sm:7});k.M(m.olive);});
  // PNVS: oval base, head with a dark window that bends over its brow
  k.bone=2;k.M(m.olive);k.at([0,1.700,.50],[-Math.PI/2,0,0],()=>k.lathe([[0,0],[.225,0],[.236,.010],[.232,.035],[.205,.085],[.185,.10],[0,.10]],30,{cr:34}),[1,1.18,1]);
  {const prof=[[.665,1.775],[.36,1.755],[.295,1.785],[.262,1.835],[.262,1.885],[.292,1.930],[.345,1.957],[.44,1.968],[.58,1.955],[.655,1.905],[.678,1.84]],c=[.47,1.862];k.loft([[-.142,.60],[-.137,.80],[-.118,.94],[-.085,1],[.085,1],[.118,.94],[.137,.80],[.142,.60]].map(([x,s])=>prof.map(([z,y])=>[x-.012,c[1]+(y-c[1])*s,c[0]+(z-c[0])*s])),{cr:48});
    const G=[[.290,1.782],[.254,1.835],[.254,1.887],[.287,1.935],[.343,1.963],[.40,1.969]],X6=[-.088,-.045,0,.045,.088],F=[];for(let i=0;i<5;i++)for(let j=0;j<4;j++){const p=(a,b)=>[X6[b]-.012,G[a][1]+.0015,G[a][0]-.0015-.004*(1-Math.abs(b-2)/2)];F.push([p(i,j),p(i+1,j),p(i+1,j+1),0],[p(i,j),p(i+1,j+1),p(i,j+1),0]);}k.M(m.germ).put(orb(F,[0,.35,-1]),{open:1,cr:80});
    k.M(m.iron);for(const x of[-.094,.094])for(let i=0;i<5;i++)k.bar([x-.012,G[i][1],G[i][0]-.001],[x-.012,G[i+1][1],G[i+1][0]-.001],.010,.010,0);k.box([-.012,1.968,.405],[.19,.008,.012],0);for(const z of[.50,.60])k.box([.132,1.87,z],[.014,.03,.03],0);k.box([0,1.80,.70],[.16,.05,.05],.01);}
  k.bone=0;
  // cable cutter on the cowl, temperature probe, hinges, static ports, tow lugs
  k.M(m.black);k.plate([[1.02,1.86],[1.20,1.935],[1.13,2.07],[1.07,2.055]],'x',0,.016,.005);k.M(m.iron);k.sym(()=>{for(const y of[1.30,1.55])k.box([.405,y,.85],[.02,.05,.03],.005);k.cyl([.44,1.72,1.02],[.49,1.73,1.0],.010,.008,7);k.cyl([.49,1.73,1.0],[.49,1.73,.90],.008,.006,7);k.box([.30,1.90,1.10],[.05,.016,.08],0,[.35,0,-.5]);k.box([.30,1.935,1.28],[.05,.016,.08],0,[.35,0,-.5]);});}
  // ---- cockpit: dark tubs, consoles, two instrument panels under rounded hoods, sighting column of the gunner
  k.M(m.inside);k.box([0,1.615,2.80],[.94,.03,2.56],.01);k.box([0,2.02,2.72],[.80,.72,.06],.02);k.box([0,2.3,4.06],[.8,1.2,.05],.02);k.sym(()=>{k.box([.385,1.69,2.25],[.17,.12,.95],.02);k.box([.385,1.86,3.42],[.17,.22,.90],.02);});
  const hood=(z,yb,yt,w,d,tl)=>{const P=[[-w,yb],[w,yb],[w,yt-.22,.05],[w*.74,yt-.045,.06],[w*.35,yt,.05],[-w*.35,yt,.05],[-w*.74,yt-.045,.06],[-w,yt-.22,.05]];k.M(m.inside);k.loft([z-.05,z].map(s=>ring(rp(P,2),s)),{cr:30});const o=rp(P,2),q=o.map(p=>[p[0]*.955,p[1]-(p[1]>yt-.3?.022:0)]);k.M(m.black).loft([ring(q,z-.01),ring(o,z-.04),ring(o,z+d*.9),ring(q,z+d),ring(q,z-.01)],{cr:35,capA:false,capB:false,open:0});};
  hood(1.70,1.70,2.09,.33,.10);hood(2.77,1.98,2.50,.385,.13);
  const dial=(x,y,z,r,mt)=>{k.at([x,y,z],null,()=>{k.M(m.iron).lathe([[r+.007,-.004],[r+.007,.006],[r,.006],[r,.001]],8,{open:1,flip:0});k.M(mt).lathe([[r,.001],[0,.001]],8,{open:1,flip:0});});};const inst=(x,y,z,w,h,mt)=>{k.M(m.iron).box([x,y,z],[w+.02,h+.02,.006],0);k.M(mt).box([x,y,z+.004],[w,h,.004],0);};
  inst(-.20,1.94,1.703,.09,.08,m.crt);for(const[x,y]of[[-.24,1.82],[-.16,1.82],[.17,1.95],[.25,1.95],[.17,1.85],[.25,1.85]])dial(x,y,1.703,.028,m.dial);k.M(m.amber).box([.21,2.02,1.703],[.12,.012,.006],0);
  inst(.0,2.35,2.772,.125,.11,m.crt);for(const[x,y,r]of[[-.29,2.24,.03],[-.21,2.24,.03],[-.29,2.15,.03],[-.21,2.15,.03],[-.12,2.18,.038],[0,2.17,.048],[.12,2.18,.038],[.21,2.24,.032],[.30,2.24,.032],[.21,2.14,.032],[.30,2.14,.032],[.15,2.33,.034],[.24,2.33,.03],[-.12,2.07,.03],[0,2.06,.03],[.12,2.07,.03]])dial(x,y,2.772,r,m.dial);for(let i=0;i<5;i++)k.M(m.dial).box([-.27+i*.034,2.345,2.774],[.012,.085,.006],0);k.M(m.amber).box([0,2.44,2.775],[.16,.014,.006],0);
  k.sym(()=>{for(let i=0;i<9;i++)for(let j=0;j<3;j++){k.M((i*7+j*5)%11===0?m.amber:(i+j)%3?m.black:m.dial);k.box([.335+j*.036,1.974,3.04+i*.075],[.018,.012,.03],0);k.box([.335+j*.036,1.754,1.90+i*.075],[.018,.012,.03],0);}});
  // optical relay column with its two hand grips, sticks
  k.M(m.black);k.box([0,1.88,1.80],[.20,.34,.14],.03);k.box([0,2.03,1.88],[.15,.12,.10],.025);k.cyl([0,2.03,1.92],[0,2.05,1.985],.045,.055,14,.008);k.sym(()=>{k.cyl([.09,1.93,1.86],[.155,1.93,1.88],.014,.014,7);k.cyl([.165,1.86,1.88],[.165,1.99,1.885],.019,.022,8,.004);});k.tube([[0,1.98,3.0],[0,2.16,3.10],[0,2.245,3.115]],.015,7,{sm:6});k.cyl([0,2.22,3.112],[0,2.34,3.128],.020,.024,9,.005);k.tube([[-.33,2.02,3.55],[-.325,2.12,3.28],[-.32,2.16,3.16]],.016,7,{sm:5});k.cyl([-.32,2.155,3.18],[-.32,2.18,3.06],.021,.021,9,.004);
  // armoured seat: bucket, back plate, side wings, cushions, headrest, inertia reel
  const seat=(z,y)=>{k.M(m.seat);k.plate([[z+.10,y-.02],[z+.17,y-.02],[z+.27,y+.88],[z+.20,y+.90],[z+.155,y+.62]],'x',0,.50,.012);k.sym(()=>{k.plate([[z-.24,y-.04],[z+.18,y-.04],[z+.24,y+.66],[z+.12,y+.70],[z+.02,y+.64],[z-.05,y+.30],[z-.24,y+.16]],'x',.265,.028,.008);});k.box([0,y-.01,z-.10],[.52,.05,.46],.015);k.M(m.vest);k.box([0,y+.045,z-.10],[.44,.07,.40],.03);k.box([0,y+.34,z+.10],[.42,.52,.07],.03,[.12,0,0]);k.M(m.black);k.box([0,y+.80,z+.185],[.27,.15,.08],.03,[.10,0,0]);k.M(m.iron);k.cyl([-.07,y+.68,z+.235],[.07,y+.68,z+.235],.035,.035,10,.006);k.box([0,y+.4,z+.24],[.06,.8,.05],0);};
  // a strapped-in man. y: height of the pan. lh, rh: where the hands are (left x<0)
  const crew=(z,y,b,lh,rh)=>{const se=(a,p)=>[Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**p,Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**p];
    k.M(m.suit);k.loft([[y+.08,.175,.125,-.01],[y+.16,.170,.118,0],[y+.26,.168,.112,.012],[y+.36,.185,.118,.018],[y+.45,.205,.112,.02],[y+.51,.200,.092,.022],[y+.55,.150,.074,.022],[y+.585,.078,.060,.016],[y+.64,.056,.056,.008]].map(([h,w,d,dz])=>Array.from({length:18},(_,i)=>{const[c,s]=se(i/18*6.2832,.78);return[c*w,h,z+dz+s*d];})),{cr:75});
    // survival vest with pouches, collar, harness: two shoulder straps, lap belt, round buckle
    k.M(m.vest);const cz=h=>z-.108-.022*Math.sin((h-y-.1)/.42*3.14);k.loft([[y+.12,.178],[y+.24,.176],[y+.36,.188],[y+.45,.170],[y+.525,.10]].map(([h,w])=>rp([[-w,z+.03,.02],[-w*1.0,z-.07,.05],[-w*.55,cz(h)-.012,.05],[w*.55,cz(h)-.012,.05],[w*1.0,z-.07,.05],[w,z+.03,.02]],2).map(p=>[p[0],h,p[1]])),{cr:50});
    k.sym(()=>{k.box([.10,y+.20,cz(y+.2)-.03],[.085,.10,.04],.012);k.box([.10,y+.248,cz(y+.2)-.034],[.09,.025,.042],.006);k.box([.115,y+.345,cz(y+.34)-.028],[.065,.075,.034],.010);});k.box([-.10,y+.44,cz(y+.44)-.01],[.05,.09,.035],.01);
    k.M(m.strip);k.sym(()=>{const P=[[.072,y+.575,z+.05],[.085,y+.548,z-.05],[.082,y+.46,cz(y+.46)-.022],[.062,y+.34,cz(y+.34)-.050],[.025,y+.24,cz(y+.24)-.050]];for(let i=0;i<4;i++)k.bar(P[i],P[i+1],.042,.006,0);k.bar([.02,y+.225,cz(y+.23)-.05],[.205,y+.13,z-.02],.044,.007,0);});k.M(m.steelw).at([0,y+.232,cz(y+.23)-.055],[0,Math.PI,0],()=>k.lathe([[0,.018],[.030,.018],[.036,.010],[.036,0]],12,{open:1,flip:1}));
    // legs, forward to the pedals
    k.M(m.suit);k.sym(()=>{k.tube([[.095,y+.12,z-.02],[.125,y+.15,z-.26],[.140,y+.155,z-.42],[.140,y+.07,z-.52],[.130,y-.12,z-.62]],t=>t<.1?.088:.084-.026*t,10,{sm:8});k.box([.13,y+.155,z-.30],[.10,.03,.13],.012,[.04,0,0]);});
    // arms by shoulder, elbow, wrist; gloved fists with thumb and fingers
    for(const[s,H]of[[-1,lh],[1,rh]]){const W=H,S=[s*.205,y+.475,z+.02],E=[s*.275,y+.235,z-.02+(W[2]-z)*.18],M2=[(E[0]+W[0])/2+s*.012,(E[1]+W[1])/2,(E[2]+W[2])/2];k.M(m.suit);k.ball([s*.192,y+.478,z+.018],.080,12,{},[1,.92,1]);k.tube([S,[(S[0]+E[0])/2+s*.012,(S[1]+E[1])/2,(S[2]+E[2])/2+.01],E,M2,W],t=>t<.12?.066:t<.45?.060-.02*t:t<.6?.050:.054-.016*t,10,{sm:12});
      const d=V(W[0]-E[0],W[1]-E[1],W[2]-E[2]).normalize(),h=V(...W).addScaledVector(d,.045);k.M(m.glove);k.cyl(W,h.toArray(),.034,.036,9,.006);k.ball(h.clone().addScaledVector(d,.02).toArray(),.042,10,{},[.82,1.12,1.0]);for(let i=0;i<4;i++)k.box([h.x-s*.030,h.y+.036-i*.023,h.z-.040],[.052,.019,.028],0,[0,s*.4,0]);k.box([h.x-s*.034,h.y+.052,h.z-.012],[.022,.02,.055],0,[.2,s*.5,0]);}
    // head: jaw, nose, then the IHADSS helmet: shell down over the ears, visor cover on the brow, dark visor half down, sight at the right eye, boom microphone
    k.bone=b;const H=y+.735;k.at([0,H,z],null,()=>{k.M(m.skin);k.loft([[-.150,.030,.040,-.060],[-.135,.048,.060,-.055],[-.105,.062,.082,-.040],[-.06,.070,.092,-.034],[.0,.074,.098,-.030],[.05,.072,.094,-.028]].map(([h,w,d,dz])=>Array.from({length:12},(_,i)=>{const[c,s]=se(i/12*6.2832,.9);return[c*w,h,dz+s*d];})),{cr:75});k.loft([[-.075,.017,.134],[-.050,.014,.148],[-.012,.009,.132]].map(([h,w,q])=>[[-w,h,-q+.03],[0,h,-q-.002],[w,h,-q+.03],[0,h,-q+.05]]),{cr:80});k.box([0,-.098,-.118],[.044,.012,.012],0);
      const hp=(a,p,r)=>{const f=-Math.sin(a);return[Math.cos(a)*Math.sin(p)*r*.142*.97,Math.cos(p)*r*.142*1.03+.012,(Math.sin(a)*Math.sin(p)*r*.142)*(f>0?1.04:1.16)];},rim=a=>{const f=-Math.sin(a);return f>.35?1.42:f>0?1.42+(.35-f)/.35*.86:2.28-.10*(-f);};
      k.M(m.helmet);{const n=24,S=[];for(let i=0;i<=9;i++)S.push(Array.from({length:n},(_,j)=>{const a=j/n*6.2832;return hp(a,.10+(rim(a)-.10)*i/9,i===9?1.015:1);}));S.push(Array.from({length:n},(_,j)=>{const a=j/n*6.2832;return hp(a,rim(a)+.03,.93);}),Array.from({length:n},(_,j)=>{const a=j/n*6.2832;return hp(a,rim(a)-.25,.88);}));k.loft(S,{cr:62,shell:1,capA:true,capB:false});}
      const patch=(w,p0,p1,r0,r1,n,mt,ry=3)=>{k.M(mt);const S=[];for(let i=0;i<=ry;i++){const p=p0+(p1-p0)*i/ry,A=[],B=[];for(let j=0;j<=n;j++){const a=-Math.PI/2-w+2*w*j/n;A.push(hp(a,p,r1));B.unshift(hp(a,p,r0));}S.push([...A,...B]);}k.loft(S,{cr:55});};
      patch(1.28,.80,1.40,.98,1.075,12,m.helmet);patch(1.12,1.34,1.86,1.02,1.045,12,m.visor);k.sym(()=>{k.at([.131,-.045,.012],[0,Math.PI/2,0],()=>k.lathe([[0,.03],[.030,.03],[.046,.018],[.052,0]],14,{cr:45,open:1,flip:1}),[1,1.2,1]);k.M(m.black).cyl([.136,.055,-.045],[.150,.055,-.047],.016,.016,8,.003);k.M(m.helmet);});
      k.M(m.black);k.bar([0,.158,-.03],[0,.115,-.128],.022,.008,0);k.tube([[-.128,-.09,-.01],[-.110,-.125,-.09],[-.03,-.108,-.138]],.0075,6,{sm:7});k.box([-.012,-.106,-.142],[.045,.026,.022],.006);
      k.cyl([.125,-.055,-.055],[.082,-.035,-.155],.017,.020,9,.003);k.cyl([.082,-.034,-.150],[.052,-.012,-.158],.022,.026,10,.004);k.M(m.germ).at([.040,-.006,-.166],[0,2.6,0],()=>k.lathe([[0,.004],[.026,0]],10,{open:1,flip:1}));k.M(m.black).tube([[.128,-.09,.03],[.16,-.17,.06],[.15,-.27,.10]],.009,5,{sm:6});
      k.M(m.strip);k.box([0,.045,.170],[.07,.04,.006],0,[-.25,0,0]);});k.bone=0;};
  seat(2.24,1.66);crew(2.24,1.57,4,[-.185,1.92,1.93],[.185,1.92,1.93]);seat(3.55,2.02);crew(3.55,2.02,5,[-.325,2.185,3.19],[.012,2.285,3.17]);
  // ---- engine nacelles (T700): a fat rounded barrel, round lip, nose gearbox fairing standing out of the intake on its own axis, three upright outlets of the Black Hole suppressor turned outboard behind
  k.sym(()=>{const cx=1.0,yc=2.45,ya=2.47,N=32,sec=(z,w,h,n=2,y=yc,x=cx)=>Array.from({length:N},(_,i)=>{const a=(i+.5)/N*6.2832,c=Math.cos(a),s=Math.sin(a),e=2/n;return[x+Math.sign(c)*Math.abs(c)**e*w,y+Math.sign(s)*Math.abs(s)**e*h,z];});
    k.M(m.olive);k.loft([[5.655,.232,.232,2,ya],[5.615,.240,.240,2,ya],[5.600,.252,.252,2,ya],[5.612,.268,.268,2,ya],[5.66,.292,.296,2.05,ya-.002],[5.74,.322,.332,2.15,ya-.006],[5.85,.348,.362,2.35,2.46],[6.0,.366,.384,2.6,yc],[6.2,.378,.396,2.9,yc],[6.42,.383,.402,3.1,yc],[6.65,.384,.404,3.2,yc],[6.9,.384,.404,3.2,yc],[7.12,.382,.402,3.2,yc],[7.34,.376,.396,3.2,yc],[7.45,.370,.390,3.2,yc],[7.45,.345,.365,3.2,yc],[7.30,.340,.360,3.2,yc]].map(q=>sec(...q)),{capA:false,capB:false,shell:1,cr:40});
    k.M(m.duct).loft([sec(5.640,.236,.236,2,ya),sec(5.80,.226,.226,2,ya),sec(6.02,.21,.21,2,ya)],{shell:1,capA:false,flip:1});
    // straps and door edges that stand proud, latches, hinges, cooling louvres, drains, whip
    const band=(z,b,g)=>{const at=t=>{const Z=[[6.0,.366,.384,2.6],[6.2,.378,.396,2.9],[6.42,.383,.402,3.1],[6.9,.384,.404,3.2],[7.34,.376,.396,3.2]];let i=0;while(i<3&&t>Z[i+1][0])i++;const u=(t-Z[i][0])/(Z[i+1][0]-Z[i][0]);return[1,2,3].map(c=>Z[i][c]+(Z[i+1][c]-Z[i][c])*u);},r=(t,o)=>{const q=at(t);return sec(t,q[0]+o,q[1]+o,q[2]);};k.M(m.olive2).loft([r(z,-.004),r(z+.004,g),r(z+b-.004,g),r(z+b,-.004)],{capA:false,capB:false,shell:1,cr:35,edge:i=>i===1});};band(6.30,.035,.005);band(6.88,.035,.005);band(7.24,.05,.006);
    k.M(m.iron);for(const z of[6.12,6.52,6.74,7.06])for(const y of[2.17,2.72])k.box([cx+(z<6.2?.362:.374),y,z],[.016,.055,.028],.004,[0,0,y<2.4?-.22:.22]);for(const z of[6.1,6.55,7.0])k.box([cx-.12,2.853,z],[.10,.012,.05],0);
    k.M(m.duct).box([cx+.381,2.47,7.09],[.012,.22,.17],0);k.M(m.olive2);for(let i=0;i<7;i++)k.box([cx+.388,2.38+i*.03,7.09],[.028,.007,.17],0,[0,0,-.6]);
    k.M(m.iron);k.cyl([cx+.08,2.05,6.7],[cx+.10,1.95,6.78],.018,.018,8,.003);k.cyl([cx-.06,2.05,6.45],[cx-.05,1.98,6.49],.014,.014,7);k.cyl([cx+.02,2.84,6.02],[cx+.02,3.02,6.05],.010,.005,6);k.cyl([cx+.02,2.84,6.02],[cx+.02,2.875,6.026],.026,.020,10,.004);
    // scoop on top
    k.M(m.olive2);k.loft([[6.62,.075,.055],[6.70,.075,.050],[6.84,.05,.012]].map(([z,w,h])=>Array.from({length:12},(_,i)=>{const a=i/12*6.2832;return[cx+.10+Math.cos(a)*w,2.832+Math.max(-.01,Math.sin(a)*h),z];})),{cr:40});k.M(m.duct).at([cx+.10,2.848,6.617],null,()=>k.lathe([[0,0],[.045,0]],12,{open:1}),[1.25,.62,1]);
    // nose gearbox: hollow round snout, bolted flange, struts across the annular intake, oil cooler shroud to the body
    k.M(m.olive);k.at([cx,ya,5.16],null,()=>{k.lathe([[.072,.10],[.076,.02],[.088,.002],[.105,.0],[.138,.018],[.170,.055],[.184,.11],[.187,.30],[.197,.315],[.197,.345],[.187,.36],[.178,.62],[.150,.80],[0,.88]],30,{cr:35,shell:1,capA:false,capB:false});k.M(m.duct).lathe([[0,.09],[.074,.09]],16,{open:1});k.lathe([[.0735,.10],[.077,.03]],16,{open:1});k.M(m.iron);for(let i=0;i<14;i++){const a=i*.4488;k.box([Math.cos(a)*.199,Math.sin(a)*.199,.330],[.010,.016,.020],0,[0,0,a]);}});
    for(let i=0;i<4;i++){const a=i*1.571+.62;k.M(m.olive2).bar([cx+Math.cos(a)*.155,ya+Math.sin(a)*.155,5.70],[cx+Math.cos(a)*.236,ya+Math.sin(a)*.236,5.70],.020,.12,.004,{up:[0,0,1]});}
    k.M(m.olive);k.loft([[.34,5.44,.27,.27],[.50,5.44,.24,.235],[.66,5.44,.185,.17],[.80,5.43,.15,.135],[.90,5.43,.14,.12]].map(([x,z,w,h])=>Array.from({length:18},(_,i)=>{const a=i/18*6.2832,c=Math.cos(a),s=Math.sin(a);return[x,2.45+Math.sign(s)*Math.abs(s)**.8*h,z+Math.sign(c)*Math.abs(c)**.8*w];})),{cr:44});k.box([.60,2.42,6.45],[.12,.56,1.75],.04);
    // suppressor: dark plenum, floor and inner wall, four curved vanes with rounded heads
    k.M(m.duct).box([cx-.02,2.45,7.50],[.66,.68,.22],0);k.M(m.burnt);k.loft([[7.43,.35,.02],[7.70,.33,.02],[7.86,.30,.012]].map(([z,w,h])=>[[cx-w,2.075-h,z],[cx+w*1.02+.03,2.075-h,z],[cx+w*1.02+.03,2.075+h,z],[cx-w,2.075+h,z]]),{cr:30});
    for(let i=0;i<5;i++){const x0=.652+i*.170,last=i===4,S=[];for(let j=0;j<=8;j++){const t=j/8,z=7.40+t*.50,x=x0+.115*t*t*(last?.35:1),top=2.835-(last?.035:0)-.02*t-.16*Math.max(0,t-.72)**1.4*4,bot=2.075+.06*Math.max(0,t-.6),w=last?.020:.017;S.push(rp([[x-w,bot,.004],[x+w,bot,.004],[x+w,top,.014],[x-w,top,.014]],2).map(q=>[q[0],q[1],z]));}k.M(last?m.olive2:m.burnt).loft(S,{cr:35});}
    k.M(m.burnt);for(const z of[7.47,7.72])k.box([cx+.01+(z-7.4)*.12,2.825,z],[.70,.022,.045],.006);k.box([cx+.03,2.45,7.70],[.70,.016,.10],0);
  });
  // ---- stub wings
  k.at([0,.08,-.6],null,()=>{const f=foil(9,1,.14);k.sym(()=>{k.M(m.olive);const S=[];for(let i=0;i<=9;i++){const t=i/9;S.push([.5+t*2.0,5.5+.10*t,1.30-.16*t,.245-.030*t,1.80-.03*t]);}S.push([2.55,5.60,1.12,.205,1.77],[2.595,5.64,1.03,.15,1.77],[2.612,5.72,.86,.08,1.77]);k.loft(S.map(([x,z,c,t,y])=>f.map(([u,v])=>[x,y+v*t,z+u*c])),{cr:45,lean:.45});k.box([.62,1.80,6.1],[.12,.32,1.35],.05);
    // pylons: rounded teardrop bodies, ejector rack with sway braces, plugs and lanyards
    for(const x of[1.52,2.26]){k.M(m.olive);k.loft([[5.30,.028,1.555,1.68],[5.325,.052,1.505,1.73],[5.38,.074,1.465,1.79],[5.50,.090,1.435,1.80],[5.75,.095,1.425,1.80],[6.10,.095,1.425,1.79],[6.40,.088,1.45,1.78],[6.62,.070,1.52,1.77],[6.80,.040,1.62,1.75],[6.86,.014,1.68,1.74]].map(([z,w,a,b])=>Array.from({length:18},(_,i)=>{const t=i/18*6.2832,c=Math.cos(t),s=Math.sin(t);return[x+Math.sign(c)*Math.abs(c)**.62*w,(a+b)/2+Math.sign(s)*Math.abs(s)**.62*(b-a)/2,z];})),{cr:42});
      k.M(m.iron);k.box([x,1.418,5.92],[.10,.045,.98],.008);for(const d of[-1,1]){k.box([x+d*.058,1.405,5.90],[.018,.05,.62],.004);for(let i=0;i<7;i++)k.cyl([x+d*.066,1.408,5.63+i*.09],[x+d*.078,1.408,5.63+i*.09],.013,.013,6,.002);k.cyl([x+d*.07,1.415,5.50],[x+d*.10,1.415,5.50],.032,.032,10,.004);k.tube([[x+d*.05,1.43,5.40],[x+d*.09,1.36,5.46],[x+d*.07,1.40,5.60]],.007,5);for(const z of[5.52,6.14])k.box([x+d*.094,1.60,z],[.008,.10,.022],0);k.box([x+d*.096,1.67,5.72],[.008,.03,.07],0);for(const z of[5.85,6.3])k.bar([x+d*.055,1.47,z],[x+d*.13,1.37,z],.02,.03,.005);}k.M(m.duct);for(const d of[-1,1])k.box([x+d*.095,1.655,6.20],[.006,.016,.07],0);k.M(m.iron);k.box([x,1.425,5.85],[.06,.05,.1],.01);k.box([x,1.425,6.3],[.06,.05,.1],.01);k.M(m.black);k.tube([[x+.05,1.44,6.40],[x+.11,1.36,6.46],[x+.06,1.28,6.38]],.010,5,{sm:6});}
    // wing tip: position light, formation strip, pitot
    k.M(m.navG).ball([2.61,1.775,5.98],.050,14,{},[.75,.9,1.9]);k.M(m.black);k.box([2.555,1.775,5.98],[.06,.105,.22],.02);k.M(m.lens).ball([2.575,1.785,5.80],.022,10,{},[.8,1,1.6]);k.M(m.strip);k.box([2.2,1.875,6.15],[.34,.008,.045],.003,[0,.0,-.02]);});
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
  // drive shaft inside the static mast, rotating swashplate with its scissors
  k.M(m.iron);up(-.52,()=>{k.lathe([[.14,.135],[.255,.135],[.275,.147],[.275,.178],[.255,.19],[.17,.20],[.14,.20]],26,{cr:30});});up(-.10,()=>k.lathe([[0,-.02],[.15,-.02],[.165,.0],[.165,.03],[0,.03]],20,{cr:30}));
  k.sym(()=>{k.bar([.20,-.34,.05],[.30,-.22,.07],.06,.022,.004);k.bar([.30,-.22,.07],[.17,-.09,.05],.06,.022,.004);k.cyl([.30,-.22,.035],[.30,-.22,.105],.017,.017,7);});
  // hub: two star plates with a lobe over every arm, bolts, centre nut, droop stop ring
  const star=(y,h,R)=>{const P=Array.from({length:32},(_,i)=>{const a=i/32*6.2832,r=R*(.80+.20*Math.cos(4*a));return[Math.cos(a)*r,Math.sin(a)*r];});k.plate(P,'y',y,h,.007,{cr:35});};star(-.055,.035,.345);star(.075,.035,.345);k.M(m.olive2);star(.105,.018,.26);
  up(-.10,()=>{k.M(m.iron);k.lathe([[0,0],[.155,0],[.17,.02],[.155,.05],[.155,.17],[.17,.19],[.155,.235],[0,.235]],24,{cr:32});k.lathe([[.18,-.055],[.205,-.055],[.205,-.03],[.18,-.03]],22,{cr:30});for(let i=0;i<16;i++){const a=i*.3927,r=.215;k.cyl([Math.cos(a)*r,Math.sin(a)*r,.21],[Math.cos(a)*r,Math.sin(a)*r,.228],.012,.012,6,.002);}});
  // air data mast above the hub: stepped collars, thin pole, swivelling cross head. Top 4.66 m above ground
  up(0,()=>{k.M(m.olive2);k.lathe([[0,.12],[.105,.12],[.112,.13],[.112,.17],[.095,.185],[.070,.20],[.062,.26],[.078,.27],[.078,.30],[.050,.315],[.040,.42],[.052,.43],[.052,.465],[.036,.48],[.030,.62],[.038,.63],[.038,.66],[.024,.675],[.021,.78],[0,.78]],16,{cr:32});k.M(m.iron);k.lathe([[0,.78],[.030,.78],[.034,.80],[.026,.835],[.012,.86],[0,.86]],12,{cr:40});for(const s of[-1,1])k.cyl([0,0,.808],[s*.115,.0,.808],.010,.013,8,.002);k.sym(()=>k.cyl([.113,0,.780],[.113,0,.836],.012,.012,8,.002));});
  const f=foil(6,1,.03);
  for(let b=0;b<4;b++)k.at([0,0,0],[0,b*Math.PI/2,0],()=>{
    // strap pack, open pitch housing, lead-lag link and its fork
    k.M(m.steelw);for(let i=0;i<4;i++)k.box([.36,-.006+i*.012,0],[.44,.006,.12-.012*i],0);
    k.M(m.olive2);k.at([0,0,0],[0,Math.PI/2,0],()=>k.loft([[.30,.070,.045],[.36,.098,.066],[.44,.108,.074],[.62,.106,.074],[.72,.092,.066],[.82,.080,.062],[.90,.084,.058]].map(([x,w,h])=>ring(rp([[-w,-h,.028],[w,-h,.028],[w,h,.028],[-w,h,.028]],3),x)),{cr:38}));
    k.M(m.iron);for(const x of[.40,.53,.66])k.box([x,.0,0],[.022,.158,.226],.006);for(const s of[-1,1])for(const x of[.42,.50,.58,.66])k.cyl([x,.070,s*.072],[x,.088,s*.072],.011,.011,6,.002);k.box([.53,.082,0],[.20,.02,.07],.005);
    k.cyl([.86,-.105,0],[.86,.105,0],.052,.052,14,.008);k.cyl([.86,.10,0],[.86,.135,0],.030,.030,6,.004);k.cyl([.86,-.135,0],[.86,-.10,0],.030,.030,6,.004);
    // two elastomer dampers a blade: fat body, thin rod, ball ends
    for(const s of[-1,1]){k.M(m.black).cyl([.56,.012,s*.150],[.79,.012,s*.172],.040,.040,12,.007);k.M(m.steelw);k.cyl([.555,.012,s*.1495],[.575,.012,s*.1515],.046,.046,12,.004);k.cyl([.775,.012,s*.1705],[.795,.012,s*.1725],.046,.046,12,.004);k.cyl([.79,.012,s*.172],[1.02,.012,s*.186],.016,.016,7);k.M(m.iron);k.ball([1.02,.012,s*.186],.034,8);k.box([1.02,.012,s*.150],[.05,.034,.08],.006);k.box([.53,.012,s*.130],[.06,.05,.05],.006);}
    // pitch horn and pitch link with turnbuckle
    k.box([.42,-.055,-.165],[.12,.05,.17],.012);k.cyl([.30,-.37,-.235],[.41,-.075,-.25],.016,.016,8,.003);k.M(m.steelw).cyl([.332,-.285,-.2393],[.372,-.175,-.2447],.023,.023,8,.004);k.M(m.iron);k.ball([.41,-.072,-.25],.030,8);k.ball([.30,-.37,-.235],.030,8);k.box([.255,-.36,-.19],[.12,.04,.10],.01);k.M(m.black).tube([[.24,.10,.05],[.40,.15,.085],[.62,.12,.10],[.80,.08,.09]],.008,5,{sm:7});
    k.M(m.blade);k.loft([[.90,.070,.045],[1.00,.078,.040],[1.12,.105,.034],[1.28,.135,.028]].map(([x,w,h])=>[[x,-h,-w],[x,-h,w],[x,h,w],[x,h,-w]]),{cr:30});k.M(m.iron);for(const[x,z]of[[1.13,-.06],[1.13,.06],[1.21,-.075],[1.21,0],[1.21,.075]])k.cyl([x,.030,z],[x,.048,z],.015,.015,6,.002);
    k.bone=7;k.M(m.blade);const S=[];const R=[1.16,1.3,1.6,2.2,3,3.8,4.6,5.4,6.1,6.6,6.9];for(const r of R){const c=r<1.3?.40:.533,tw=(1-r/7.3)*.12;S.push([r,c,0,tw,r<1.3?.075:.056]);}S.push([7.12,.53,.075,0,.045],[7.285,.50,.165,0,.035],[7.295,.42,.21,0,.015]);
    k.loft(S.map(([r,c,sw,tw,t])=>f.map(([u,v])=>{const z=(u-.27)*c+sw,y=v*t;return[r,y*Math.cos(tw)+z*Math.sin(tw)*-1,z];})),{cr:50});k.bone=0;});}
// ---- tail rotor (axis x): two teetering pairs crossed at 55 degrees
const Rt=new Kit();{const k=Rt;k.M(m.iron);k.at([0,0,0],[0,-Math.PI/2,0],()=>{k.lathe([[0,-.16],[.075,-.16],[.085,-.14],[.055,-.12],[.05,-.02],[.075,-.01],[.075,.02],[.05,.03],[.05,.08],[.075,.09],[.075,.12],[.045,.14],[.04,.19],[0,.195]],16,{cr:32});k.lathe([[.05,-.075],[.115,-.075],[.125,-.065],[.115,-.055],[.05,-.055]],18,{cr:32});});
  const f=foil(5,1,.03);for(let b=0;b<4;b++){const a=[0,55,180,235][b]*Math.PI/180,x=b%2?-.10:.0;k.at([x-.03,0,0],[a,0,0],()=>{k.M(m.iron);for(const s of[-1,1])k.box([s*.030,.13,0],[.012,.27,.10-.01*s],.003);k.cyl([-.05,.05,0],[.05,.05,0],.022,.022,9,.004);k.box([0,.27,0],[.045,.14,.15],.01);for(const y of[.235,.30])for(const z of[-.045,.045])k.cyl([-.032,y,z],[.032,y,z],.011,.011,6,.002);k.box([.0,.22,.10],[.03,.05,.07],.004);k.M(m.steelw).cyl([.0,.215,.125],[.075,.09,.10],.009,.009,6,.002);k.M(m.iron).ball([0,.217,.128],.017,7);k.bone=8;k.M(m.blade);k.loft([[.36,.20,.03],[.45,.254,.028],[.8,.254,.026],[1.25,.254,.022],[1.38,.24,.018],[1.397,.18,.008]].map(([r,c,t])=>f.map(([u,v])=>[v*t+(u-.3)*c*-.10,r,(u-.3)*c])),{cr:50});k.bone=0;});}}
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
// ======================================================== the outer airframe: a real model laid on ours (tools/heli-import.mjs). Ours keeps crew, cockpit, mast, lights and rotors
{const z=(await import('node:zlib')).gunzipSync(fs.readFileSync(new URL('./heli-real.bin.gz',import.meta.url))),hl=z.readUInt32LE(0),L=JSON.parse(z.subarray(4,4+hl));let q=4+hl;
  const bx=P=>{const l=[9e9,9e9,9e9],u=[-9e9,-9e9,-9e9];for(let i=0;i<P.length;i++){const v=P[i],a=i%3;if(v<l[a])l[a]=v;if(v>u[a])u[a]=v;}return[l,u];};
  const own=['navR','navG','navW'].map(n=>m[n]);
  A.O=A.O.filter(o=>{if(o.glass)return false;if(o.bone===4||o.bone===5||own.includes(o.mat))return true;if(o.bone)return false;const[l,u]=bx(o.P);
    if(o.mat!==m.olive&&o.mat!==m.olive2&&u[0]<.50&&l[0]>-.50&&l[1]>1.52&&u[1]<2.86&&l[2]>1.42&&u[2]<4.13)return true;      // cockpit
    return o.mat!==m.olive&&l[1]>3.02&&l[2]>4.55&&u[2]<5.7&&u[0]<.4&&l[0]>-.4;});                                               // static mast
  const MT={diffuse:m.olive,front_panel:m.olive,back_panel:m.olive2,Burner:m.duct,just:m.iron,GreenishBlack:m.missile,Front_point_of_bomb:m.lens,LightBlackgreen:m.black,Green_Black:m.rocket,'Material.001':m.lens,Red_siran:m.lens,Glass:m.lens};
  for(const[mesh,mn,np,nx]of L){const p=new Float32Array(z.buffer.slice(z.byteOffset+q,z.byteOffset+q+np*4));q+=np*4;const x=new Uint32Array(z.buffer.slice(z.byteOffset+q,z.byteOffset+q+nx*4));q+=nx*4;
    const[l,u]=bx(p),n=nx/3,sz=u.map((v,i)=>v-l[i]);let mt=MT[mn]??m.olive2,bone=0,glass=0,cr=38;
    if(mn==='Glass'&&(mesh===19||mesh===1)&&u[1]>1.9)glass=1;
    if((mesh===16||mesh===13)&&n===480||mesh===7&&n===300){mt=m.tyre;}else if((mesh===16||mesh===13)&&n===340)mt=m.iron;
    if(mesh===7&&n===580){bone=6;mt=m.olive;}
    if(mesh===8&&u[1]<1.0&&u[2]<3){bone=3;mt=m.black;}
    if(u[2]<.85&&l[2]>-.1&&mesh!==6){bone=l[1]>1.62?2:1;if(mt===m.olive2)mt=m.olive;}
    if(mesh===8&&l[1]>2.5&&l[2]>4.5&&u[2]<5.3)mt=m.iron;
    if(mesh>=60&&mesh<70||mesh>=30&&mesh<62||mesh<34&&mn==='LightBlackgreen')cr=30;
    const P=new Array(nx*3);for(let i=0;i<nx;i++)for(let k=0;k<3;k++)P[i*3+k]=p[x[i]*3+k];
    A.O.push({P,E:new Array(n).fill(0),mat:mt,bone,cr,glass,lean:0});}}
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
const out=[finish(body,all,'body',{bend:.75}),finish(glass,[...glass].slice(0,1),'glass',{rays:1}),back(finish(loc(Rm,hub),all,'rotor'),hub),back(finish(loc(Rt,tail),all,'tail'),tail),finish(E.O,E.O,'foe'),finish(Er.O,Er.O.filter(nb),'foeRotor'),finish(Et.O,Et.O.filter(nb),'foeTail')];
const by={};for(const o of[...A.O,...Rm.O,...Rt.O])by[mat[o.mat]]=(by[mat[o.mat]]||0)+o.P.length/9;console.log(by);
const b=pack(out);fs.writeFileSync(new URL('../assets/heli.bin',import.meta.url),b);fs.writeFileSync(new URL('../src/heli-mats.js',import.meta.url),`// written by tools/heli-model.mjs\nexport const MATS=${JSON.stringify(mat)},HUB=${JSON.stringify(hub)},TAIL=${JSON.stringify(tail)},EHUB=${JSON.stringify(ehub)},ETAIL=${JSON.stringify(etail)};\n`);
const bb=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(const o of body)o.P.forEach((v,i)=>{const a=i%3;bb[a*2]=Math.min(bb[a*2],v);bb[a*2+1]=Math.max(bb[a*2+1],v);});console.log('bbox',bb.map(v=>v.toFixed(2)).join(' '),(b.length/1024|0)+' KB');
