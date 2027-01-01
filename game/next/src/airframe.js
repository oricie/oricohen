// Shared by the Apache and the enemy gunship: loads assets/heli.bin (written by tools/heli-model.mjs), the palette, the painted skin and the airframe material.
import * as T from 'three';import {U,lit} from './world.js';import {buf,vcol} from './util.js';import {MATS} from './heli-mats.js';
// linear rgb, roughness, metalness, emission, flag (0 plain, .5 cockpit interior, .75 hot duct, 1 painted skin)
const PAL={olive:[.0400,.0430,.0318,.60,0,0,1],olive2:[.0335,.0355,.0270,.58,0,0,0],black:[.015,.015,.015,.48,0,0,0],tyre:[.010,.010,.010,.86,0,0,0],iron:[.036,.034,.030,.50,.45,0,0],chrome:[.55,.55,.52,.16,1,0,0],burnt:[.030,.025,.020,.62,.5,0,0],duct:[.004,.004,.004,.9,0,0,.75],lens:[.006,.008,.012,.05,.2,0,0],
  missile:[.040,.042,.030,.60,0,0,0],yellow:[.36,.25,.02,.5,0,0,0],brown:[.10,.045,.02,.5,0,0,0],helmet:[.040,.043,.031,.42,0,0,.5],suit:[.056,.050,.037,.92,0,0,.5],skin:[.21,.105,.072,.55,0,0,.5],visor:[.008,.006,.004,.06,.3,0,.5],vest:[.032,.029,.022,.88,0,0,.5],
  navR:[1,.035,.015,.3,0,1,0],navG:[.03,1,.22,.3,0,1,0],navW:[1,.93,.8,.3,0,.8,0],strip:[.060,.066,.050,.6,0,0,0],crt:[.10,.75,.28,.3,0,.12,.5],amber:[.95,.42,.08,.3,0,.10,.5],lamp:[1,.92,.78,.2,0,.9,0],inside:[.012,.013,.013,.7,0,0,.5],seat:[.035,.036,.028,.9,0,0,.5],tube:[.002,.002,.002,.95,0,0,0],ir:[.10,.02,.015,.10,.4,.012,0],brass:[.13,.085,.045,.08,.8,0,0],steelw:[.13,.13,.125,.42,.8,0,0],
  foeA:[.0085,.0085,.011,.36,.1,0,0],foeB:[.015,.014,.016,.42,.2,0,0],foeRed:[.50,.012,.010,.36,0,.05,0],foeGlow:[1,.05,.02,.4,0,.55,0],foeGlass:[.10,.004,.004,.05,.4,.035,0],eye:[1,.06,.02,.2,0,1,0],blade:[.012,.012,.012,.55,.1,0,0],bladeTip:[.4,.3,.05,.5,0,0,0],rocket:[.036,.038,.030,.55,0,0,0],grey:[.2,.2,.2,.5,0,0,0],
  germ:[.020,.024,.028,.07,.55,0,0],dial:[.17,.18,.15,.6,0,.010,.5],glove:[.030,.032,.024,.85,0,0,.5]};
let cache;export const loadAir=()=>cache||(cache=buf('assets/heli.bin').then(b=>{const n=new DataView(b).getUint32(0,true),M=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,R={};
  for(const m of M){const N=m.n,p=new Int16Array(b,o+m.o[0],N*3),nr=new Int8Array(b,o+m.o[1],N*3),ao=new Uint8Array(b,o+m.o[2],N),mt=new Uint8Array(b,o+m.o[3],N),bn=new Uint8Array(b,o+m.o[4],N),ed=new Uint8Array(b,o+m.o[5],N),ix=m.w===4?new Uint32Array(b,o+m.o[6],m.i):new Uint16Array(b,o+m.o[6],m.i);
    const P=new Float32Array(N*3),C=new Float32Array(N*3),X=new Uint8Array(N*4),Q=new Uint8Array(N*4),n4=new Int8Array(N*4);
    for(let i=0;i<N;i++){const c=PAL[MATS[mt[i]]];for(let k=0;k<3;k++){P[i*3+k]=p[i*3+k]/2048;C[i*3+k]=c[k];n4[i*4+k]=nr[i*3+k];}/* the man in the back seat is a part of his own (9): he gets out (exit.js) */const crew=m.k==='body'&&!bn[i]&&p[i*3+2]>-2.45*2048&&/^(helmet|suit|skin|visor|vest|glove)$/.test(MATS[mt[i]]);X.set([ao[i],ed[i],c[6]*255,crew?9:bn[i]],i*4);Q.set([c[3]*255,c[4]*255,c[5]*255,0],i*4);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(n4,4,true));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('aX',new T.BufferAttribute(X,4,true));g.setAttribute('aM',new T.BufferAttribute(Q,4,true));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();R[m.k]=g;}
  return R;}));

// ---------- the painted skin: panel lines, rivets, vents, stencils, soot. r = tone (128 plain, up = pale stencil, down = dark), g = height, b = grime
const TW=3072,PX=TW/15,YT=4,SH=680,TH=1904;
export function paintSkin(){const mk=()=>{const c=document.createElement('canvas');c.width=TW;c.height=TH;const g=c.getContext('2d',{willReadFrequently:true});return[c,g];};const[,t]=mk(),[,h]=mk(),[,s]=mk(),[,m_]=mk();m_.fillStyle='#000';m_.fillRect(0,0,TW,TH);t.fillStyle=h.fillStyle='#808080';t.fillRect(0,0,TW,TH);h.fillRect(0,0,TW,TH);s.fillStyle='#000';s.fillRect(0,0,TW,TH);
  let sd=7;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  // side views: station z from the nose, y height above ground (.70..4.0). region 0 = port, 1 = starboard (mirrored so lettering reads), 2 = plan (x 0..2.65)
  const view=(k,f)=>{for(const g of[t,h,s,m_]){g.save();g.beginPath();g.rect(0,k*SH,TW,k<2?SH:TH-2*SH);g.clip();if(k===2)g.translate(0,2*SH);else g.translate(0,k*SH);}f({X:z=>(k===1?15-z:z)*PX,Y:k===2?x=>x*PX:y=>(YT-y)*PX,dir:k===1?-1:1,k});for(const g of[t,h,s,m_])g.restore();};
  const kit=v=>{const{X,Y}=v;const path=(g,p,w,c,close)=>{g.strokeStyle=c;g.lineWidth=w;g.lineJoin='round';g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1])));close&&g.closePath();g.stroke();};
    const riv=(p,close)=>{const q=close?[...p,p[0]]:p;for(let i=0;i<q.length-1;i++){const a=[X(q[i][0]),Y(q[i][1])],b=[X(q[i+1][0]),Y(q[i+1][1])],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(L/8);for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n;h.fillStyle='#b4b4b4';h.beginPath();h.arc(x,y,1.45,0,7);h.fill();t.fillStyle='rgba(12,12,12,.42)';t.beginPath();t.arc(x+.2,y+.5,1.7,0,7);t.fill();t.fillStyle='rgba(178,178,178,.30)';t.beginPath();t.arc(x-.2,y-.3,1,0,7);t.fill();if(R()<.02){m_.fillStyle='rgba(255,0,0,.8)';m_.beginPath();m_.arc(x,y,1.2+R(),0,7);m_.fill();}if(R()<.05){const l=(.04+R()*.22)*PX,g=s.createLinearGradient(0,y,0,y+l);g.addColorStop(0,`rgba(255,255,255,${.10+R()*.22})`);g.addColorStop(1,'rgba(255,255,255,0)');s.fillStyle=g;s.fillRect(x-1.2,y,2+R()*2,l);}}}};
    // paint gone along an edge: pale primer and bare metal, in short runs, never all the way round
    const chips=(p,close)=>{const q=close?[...p,p[0]]:p;for(let i=0;i<q.length-1;i++){const x0=X(q[i][0]),y0=Y(q[i][1]),x1=X(q[i+1][0]),y1=Y(q[i+1][1]),L=Math.hypot(x1-x0,y1-y0),n=L/26;for(let j=0;j<n;j++){if(R()<.84)continue;const u=R(),m=1+R()*3|0;for(let e=0;e<m;e++){const x=x0+(x1-x0)*u+(R()-.5)*9,y=y0+(y1-y0)*u+(R()-.5)*7,r=.4+R()*R()*2.0;m_.fillStyle=`rgba(${R()<.6?255:150},0,0,${.5+.5*R()})`;m_.beginPath();m_.ellipse(x,y,r*(1+R()),r*(.5+.5*R()),R()*3,0,7);m_.fill();}}}};
    const seam=(p,close,rv=1)=>{path(t,p,30,'rgba(30,30,30,.10)',close);path(t,p,17,'rgba(28,28,28,.17)',close);path(t,p,8,'rgba(20,20,20,.38)',close);path(t,p.map(q=>[q[0]+.007,q[1]-.007]),1.6,'rgba(190,190,190,.42)',close);path(t,p,3.4,'rgba(4,4,4,1)',close);path(h,p,3.4,'#101010',close);chips(p,close);if(rv){const o=.035,c=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0]);if(close)riv(p.map(q=>[q[0]+Math.sign(c[0]-q[0])*o,q[1]+Math.sign(c[1]-q[1])*o]),1);else{const d=[p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1]],l=Math.hypot(...d),n=[-d[1]/l*o,d[0]/l*o];riv(p.map(q=>[q[0]+n[0],q[1]+n[1]]));riv(p.map(q=>[q[0]-n[0],q[1]-n[1]]));}}};
    const door=(z0,y0,z1,y1,tone=0,rv=1)=>{if(tone){t.fillStyle=tone>0?`rgba(170,170,170,${tone})`:`rgba(50,50,50,${-tone})`;t.fillRect(Math.min(X(z0),X(z1)),Math.min(Y(y0),Y(y1)),Math.abs(X(z1)-X(z0)),Math.abs(Y(y1)-Y(y0)));}seam([[z0,y0],[z1,y0],[z1,y1],[z0,y1]],1,rv);};
    const vent=(z0,y0,z1,y1,n)=>{for(let i=0;i<n;i++){const y=y0+(y1-y0)*(i+.5)/n,w=Math.abs(X(z1)-X(z0)),x=Math.min(X(z0),X(z1));t.fillStyle='#101010';t.fillRect(x,Y(y),w,3);h.fillStyle='#303030';h.fillRect(x,Y(y),w,3);h.fillStyle='#c8c8c8';h.fillRect(x,Y(y)-3,w,3);}};
    const text=(z,y,str,sz,al='center',a=.8,font='900',sp=0)=>{t.save();t.translate(X(z),Y(y));t.font=`${font} ${sz*PX}px "Arial Narrow","Liberation Sans Narrow",Arial,sans-serif`;t.letterSpacing=sp+'px';t.textAlign=al;t.textBaseline='middle';t.fillStyle=`rgba(226,226,226,${a})`;t.fillText(str,0,0);t.restore();};
    const stencil=(z,y,str,sz,a=.85)=>{text(z,y,str,sz,'center',a,'900',sz*PX*.09);// stencil bridges
      const w=t.measureText(str).width;t.fillStyle='#7c7c7c';t.save();t.translate(X(z),Y(y));t.font=`900 ${sz*PX}px "Arial Narrow","Liberation Sans Narrow",Arial,sans-serif`;t.letterSpacing=sz*PX*.09+'px';const W=t.measureText(str).width;let x=-W/2;for(const ch of str){const q=t.measureText(ch).width;if(/[AORDUSB0689PQ]/.test(ch))t.fillRect(x+q*.40,-sz*PX*.6,sz*PX*.055,sz*PX*1.2);x+=q;}t.restore();};
    const arrow=(z,y,sz)=>{t.fillStyle='rgba(215,215,215,.7)';t.beginPath();const x=X(z),q=Y(y),k=sz*PX;t.moveTo(x-k,q-k*.8);t.lineTo(x+k,q-k*.8);t.lineTo(x,q+k*.8);t.fill();};
    const soot=(z0,y0,z1,y1,a)=>{for(let i=0;i<110;i++){const u=R(),z=z0+(z1-z0)*u,y=y0+(y1-y0)*R(),r=(.15+.45*R())*PX,g=s.createRadialGradient(X(z),Y(y),0,X(z),Y(y),r);g.addColorStop(0,`rgba(255,255,255,${a*(1-u*.8)})`);g.addColorStop(1,'rgba(255,255,255,0)');s.save();s.translate(X(z),Y(y));s.scale(2.6,1);s.translate(-X(z),-Y(y));s.fillStyle=g;s.fillRect(X(z)-r,Y(y)-r,2*r,2*r);s.restore();}};
    const patch=(z,y,w,hh,a)=>{t.fillStyle=`rgba(${a>0?'165,165,165':'70,70,70'},${Math.abs(a)})`;t.fillRect(X(z)-w*PX/2,Y(y)-hh*PX/2,w*PX,hh*PX);};
    const dot=(z,y)=>{t.fillStyle='rgba(12,12,12,.8)';t.beginPath();t.arc(X(z),Y(y),3.1,0,7);t.fill();t.fillStyle='rgba(180,180,180,.55)';t.beginPath();t.arc(X(z),Y(y),2,0,7);t.fill();t.fillStyle='#202020';t.fillRect(X(z)-1.6,Y(y)-.4,3.2,.9);h.fillStyle='#c0c0c0';h.beginPath();h.arc(X(z),Y(y),2.4,0,7);h.fill();};
    return{...v,dot,seam,door,vent,text,stencil,arrow,soot,patch,riv};};
  const cloud=(g,x,y,r,rgb,a,sx=1)=>{const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${rgb},${a})`);q.addColorStop(.55,`rgba(${rgb},${a*.55})`);q.addColorStop(1,`rgba(${rgb},0)`);g.save();g.translate(x,y);g.scale(sx,1);g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r);g.restore();};
  const age=H=>{for(let i=0;i<520;i++){const r=(.04+R()*R()*.5)*PX;cloud(t,R()*TW,R()*H,r,R()<.5?'60,60,60':'186,186,186',.10+R()*.16,.7+R()*1.5);}
    for(let i=0;i<64;i++){const w=(.06+R()*.26)*PX,hh=(.04+R()*.16)*PX,x=R()*TW,y=R()*H,c=R()<.62?'52,52,52':'196,196,196',a=.10+R()*.20;for(let j=0;j<9;j++)cloud(t,x+(R()-.5)*w,y+(R()-.5)*hh,hh*(.5+.5*R()),c,a*.55,1.7);}
    for(let i=0;i<900;i++){const x=R()*TW,y=R()*H,l=(.01+R()*R()*.22)*PX,a=(R()-.5)*(R()<.7?.5:3);t.strokeStyle=R()<.6?`rgba(205,205,205,${.08+R()*.22})`:`rgba(30,30,30,${.08+R()*.2})`;t.lineWidth=.5+R()*.9;t.beginPath();t.moveTo(x,y);t.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);t.stroke();}
    for(let i=0;i<260;i++){m_.fillStyle=`rgba(${R()<.5?255:140},0,0,${.4+.6*R()})`;m_.beginPath();m_.ellipse(R()*TW,R()*H,.4+R()*R()*2.4,.4+R()*1.2,R()*3,0,7);m_.fill();}};
  view(0,()=>age(SH));view(1,()=>age(SH));view(2,()=>age(TH-2*SH));
  for(const k of[0,1])view(k,v=>{const q=kit(v);for(let i=0;i<40;i++)q.patch(R()*14,.9+R()*2.2,.2+R()*.7,.12+R()*.4,(R()-.5)*.40);
    // cheek bay doors: their top edge follows the shelf of the bay (table CK in tools/heli-model.mjs)
    const ck=[[1.62,1.51],[2.25,1.58],[2.75,1.61],[3.3,1.64],[4.6,1.69],[5.5,1.67]],top=z=>{let i=0;while(i<4&&z>ck[i+1][0])i++;const a=ck[i],b=ck[i+1];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])-.135;};
    const bay=(a,b)=>q.seam([[a,1.095],[b,1.095],[b,top(b)],[a,top(a)]],1);
    [[1.68,2.2],[2.25,2.80],[2.85,3.42],[4.14,4.44],[4.68,5.22]].forEach(([a,b],i)=>{bay(a,b);q.text((a+b)/2,top(a)-.05,['FWD AVIONICS','ECS ACCESS','NO STEP','','HYD SERVICE'][i],.026,'center',.5,'700');});q.seam([[3.80,1.04],[3.80,1.56]]);q.door(3.34,1.14,3.58,1.34,0);
    q.text(1.9,1.17,'JACK HERE',.026);q.arrow(4.95,1.06,.035);q.text(4.55,1.24,'GND',.022);
    // nose cowl, sight and night turret
    q.seam([[.98,1.55],[.98,1.95]]);q.seam([[1.36,1.60],[1.36,2.0]]);q.seam([[.66,1.60],[1.36,1.66]],0,1);q.door(1.05,1.70,1.28,1.86,.06);q.text(.34,1.50,'DANGER',.036,'center',.75,'700');q.text(.34,1.455,'HIGH VOLTAGE',.020,'center',.65,'700');q.text(.52,1.735,'DANGER',.026,'center',.75,'700');q.door(.24,1.24,.44,1.36,0);
    // instruction placards: three lines too small to read, they give the eye the size of the thing
    for(const[z,y,w]of[[1.16,1.92,.10],[1.95,1.36,.12],[2.52,1.36,.12],[3.10,1.42,.12],[4.29,1.40,.09],[4.95,1.42,.12],[4.38,2.52,.10],[4.86,2.60,.12],[4.86,2.22,.10],[6.14,2.30,.12],[6.50,2.34,.12],[7.45,1.40,.12],[8.98,1.20,.12],[10.6,1.18,.10],[12.2,1.32,.10],[13.45,2.9,.08]]){for(let i=0;i<3;i++)q.text(z,y-i*.021,['LIFT TO OPEN','TURN FASTENER 1/4','CHECK SAFETY PIN','KEEP CLEAR','FUEL JP-4 JP-5','DRAIN DAILY'][(i+Math.floor(z*3))%6],.0165,'center',.7,'700');}
    // canopy wall: one sill seam between the bay and the windows; nothing is painted across the glass or its frames
    q.seam([[2.2,1.70],[2.84,1.96],[3.55,1.97],[4.1,2.02]]);q.text(3.25,1.905,'RESCUE',.05);q.arrow(3.02,1.90,.03);q.text(3.93,2.055,'CANOPY JETTISON',.03);
    // shoulder and rotor deck
    q.seam([[4.14,2.0],[4.14,2.88]]);q.seam([[4.62,2.0],[4.62,2.88]]);q.seam([[5.12,2.0],[5.12,2.84]]);q.seam([[4.14,2.72],[5.3,2.68]]);q.seam([[4.62,2.36],[5.12,2.36]]);q.seam([[7.1,1.0],[7.1,2.0]]);q.door(6.35,1.1,6.95,1.7,.12);q.vent(7.25,1.55,7.7,1.9,8);q.door(7.2,1.5,7.75,1.95,0,0);
    // nacelle: two big cowl doors, exhaust cooling panel, fasteners along the lower edge
    q.door(6.01,2.16,6.28,2.74,-.08);q.door(6.36,2.13,6.86,2.77,.06);q.seam([[6.36,2.45],[6.86,2.45]],0,1);q.door(6.94,2.13,7.20,2.77,-.10);q.text(6.61,2.68,'ENGINE NO '+(k+1),.036,'center',.7);q.text(6.61,2.21,'T700-GE-701',.026);q.text(6.145,2.62,'OIL',.024);q.arrow(6.145,2.56,.022);q.text(7.07,2.70,'HOT',.03);for(let i=0;i<5;i++){q.dot(6.41+i*.1,2.16);q.dot(6.41+i*.1,2.74);}
    // boom frames, stringers, lettering
    for(let i=0;i<9;i++){const z=8.05+i*.62;q.seam([[z,.90+i*.015],[z,2.03-i*.036]]);}q.seam([[7.8,1.36],[13.3,1.30]]);q.seam([[7.9,1.86],[13.2,1.62]],0,1);q.door(8.75,1.08,9.2,1.30,.15);q.door(10.4,1.10,10.8,1.26,0);
    q.stencil(9.75,1.58,'U.S. ARMY',.22,1);q.stencil(12.1,1.49,'25'+'417',.10,.95);
    // fin
    q.seam([[12.9,1.95],[13.85,1.95]]);q.seam([[13.15,2.45],[14.08,2.45]]);q.seam([[13.42,2.95],[14.3,2.95]]);q.seam([[13.28,1.9],[13.98,3.2]]);q.stencil(13.72,2.68,'88',.15,1);q.stencil(13.62,2.25,'25417',.085,.95);q.text(14.12,3.10,'DANGER',.05);q.text(12.5,1.18,'DANGER  KEEP CLEAR OF TAIL ROTOR',.042);q.arrow(13.2,1.18,.04);
    // red-warning band of the tail rotor, muted
    q.soot(7.4,1.75,12,2.2,.24);q.soot(7.3,1.95,8.8,2.75,.26);q.soot(4.2,1.55,5.4,1.75,.12);q.soot(8.5,.95,13,1.2,.10);q.soot(6.2,1.7,7.6,2.1,.08);q.soot(3.0,.85,5.6,1.05,.07);q.soot(1.8,.8,4.2,1.15,.05);
    s.strokeStyle='rgba(255,255,255,.12)';for(let i=0;i<260;i++){const z=1+R()*13,y=1.0+R()*1.9;s.lineWidth=.6+R()*1.8;s.beginPath();s.moveTo(v.X(z),v.Y(y));s.lineTo(v.X(z+R()*.03),v.Y(y-.08-R()*.35));s.stroke();}});
  view(2,v=>{const q=kit(v);for(let i=0;i<40;i++)q.patch(R()*14,R()*2.5,.2+R()*.7,.12+R()*.4,(R()-.5)*.18);
    for(const x of[.95,1.45,1.95,2.42])q.seam([[4.95,x],[6.12,x]]);q.seam([[5.26,.5],[5.35,2.5]]);q.seam([[5.82,.5],[5.82,2.5]]);q.text(5.55,1.7,'NO STEP',.07);q.text(6.02,1.6,'NO STEP',.05);
    q.seam([[5.86,.7],[5.86,1.35]]);q.seam([[6.4,.7],[6.4,1.35]]);q.seam([[6.92,.7],[6.92,1.35]]);q.vent(6.5,.85,6.8,1.15,7);for(const z of[4.6,5.0,5.9,6.7,7.4,8.1])q.seam([[z,0],[z,.45]]);q.seam([[4.2,.24],[8.4,.14]]);for(let i=0;i<9;i++)q.seam([[8.05+i*.62,.0],[8.05+i*.62,.4]]);
    q.seam([[13.85,.2],[13.95,1.6]]);q.seam([[14.28,.2],[14.28,1.6]]);q.seam([[13.75,.9],[14.42,.9]]);q.text(14.1,1.25,'NO PUSH',.05);for(let i=0;i<4;i++)q.door(1.7+i*.8,.62,2.4+i*.8,.88);q.soot(7.2,.4,11,.0,.12);q.soot(5,.6,8.2,1.3,.07);});
  const a=t.getImageData(0,0,TW,TH),b=h.getImageData(0,0,TW,TH).data,c=s.getImageData(0,0,TW,TH).data,M=m_.getImageData(0,0,TW,TH).data;
  // paint of several ages: r = clouds of bleaching and dirt, g and b = where it was touched up, with a brush edge
  const nz=()=>{const[c,g]=mk();g.fillStyle='#808080';g.fillRect(0,0,TW,TH);g.imageSmoothingQuality='high';let al=.95;for(const cell of[210,92,40,17,7]){const w=Math.ceil(TW/cell/1.6)+1,hh=Math.ceil(TH/cell)+1,q=document.createElement('canvas');q.width=w;q.height=hh;const x=q.getContext('2d'),I=x.createImageData(w,hh);for(let i=0;i<I.data.length;i+=4){I.data[i]=R()*256;I.data[i+1]=R()*256;I.data[i+2]=R()*256;I.data[i+3]=255;}x.putImageData(I,0,0);g.globalAlpha=al;g.drawImage(q,0,0,w*cell*1.6,hh*cell);al*=.56;}return g.getImageData(0,0,TW,TH).data;};
  const N=nz(),st=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);};
  for(let i=0;i<b.length;i+=4){const r=N[i]-128,d=st(150,157,N[i+1]),l=st(154,163,N[i+2]);a.data[i]=Math.max(0,Math.min(255,a.data[i]+r*.42-d*7+l*(1-d)*7));a.data[i+1]=b[i];a.data[i+2]=Math.min(255,c[i]+Math.max(0,-r-12)*.9);a.data[i+3]=M[i];}
  const tx=new T.DataTexture(new Uint8Array(a.data.buffer),TW,TH,T.RGBAFormat);tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter;tx.anisotropy=8;tx.needsUpdate=true;return tx;}

// ---------- airframe material: rigid moving parts by bone index, baked occlusion, wear, strobe and cockpit glow without lights
export function airMat(skin,key,nb=9,k=4.6,sp=2.2){const hero=key==='h';const u={tSk:{value:skin},uB:{value:Array.from({length:nb},()=>new T.Matrix4())},uSt:{value:new T.Vector4(0,1,9,0)},uCone:{value:.045}};
  const m=lit(new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.1,envMapIntensity:2.1}),{k,fall:34,key:'a',spec:sp});m.userData.u=u;
  vcol(m,s=>{Object.assign(s.uniforms,u);
    s.vertexShader=`attribute vec4 aX,aM;uniform mat4 uB[${nb}];uniform float uCone;varying vec3 vL,vLn;varying vec4 vX;varying vec3 vMt;\n`+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      int bi=int(aX.w*255.+.5);objectNormal=mat3(uB[bi])*objectNormal;vL=position;vLn=normal.xyz;vX=aX;vMt=aM.xyz;`).replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed=(uB[bi]*vec4(transformed,1.)).xyz;if(bi==7){float r=length(position.xz);transformed.y+=(r*.55+r*r*.062)*uCone;}`);
    s.fragmentShader=`varying vec3 vL,vLn;varying vec4 vX;varying vec3 vMt;uniform sampler2D tSk;uniform vec4 uSt;uniform mat3 normalMatrix;
      float hq(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hq(i),hq(i+vec3(1,0,0)),f.x),mix(hq(i+vec3(0,1,0)),hq(i+vec3(1,1,0)),f.x),f.y),mix(mix(hq(i+vec3(0,0,1)),hq(i+vec3(1,0,1)),f.x),mix(hq(i+vec3(0,1,1)),hq(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float gRo,gMe,gAO,gTx;vec3 gNo;\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {gAO=vX.x;gRo=vMt.x;gMe=vMt.y;gNo=vec3(0.);gTx=step(.9,vX.z);vec3 fw=fwidth(vL);float px=max(fw.x,max(fw.y,fw.z));float fine=1.-smoothstep(.004,.03,px);
       float a=n3(vL*vec3(2.1,2.6,1.2)),b=n3(vL*vec3(9.,13.,5.)),c=n3(vL*46.);float grime=0.;
       if(gTx>.5){vec3 an=abs(vLn);float U0=(vL.z+5.25)/15.;vec2 uv,du,dv;vec3 tu=vec3(0,0,1),tv;
         if(an.x>.52){float rt=step(0.,vL.x);uv=vec2(mix(U0,1.-U0,rt),(clamp(2.14-vL.y,.004,3.31)*${PX.toFixed(2)}+rt*${SH}.)/${TH}.);tu.z=mix(1.,-1.,rt);tv=vec3(0,-1,0);}
         else{uv=vec2(U0,(min(abs(vL.x),2.64)*${PX.toFixed(2)}+${2*SH}.)/${TH}.);tv=vec3(sign(vL.x),0,0);}
         vec2 gx=vec2(dFdx(vL.z)/15.*tu.z,dot(dFdx(vL),tv)*${PX.toFixed(2)}/${TH}.),gy=vec2(dFdy(vL.z)/15.*tu.z,dot(dFdy(vL),tv)*${PX.toFixed(2)}/${TH}.);
         vec4 k=textureGrad(tSk,uv,gx*.75,gy*.75);float e=1.3;float hu=textureGrad(tSk,uv+vec2(e/${TW}.,0),gx,gy).g-textureGrad(tSk,uv-vec2(e/${TW}.,0),gx,gy).g,hv=textureGrad(tSk,uv+vec2(0,e/${TH}.),gx,gy).g-textureGrad(tSk,uv-vec2(0,e/${TH}.),gx,gy).g;
         gNo=-(tu*hu+tv*hv)*1.5*fine;float tn=k.r*2.-1.;diffuseColor.rgb*=1.+min(tn,0.)*.92+clamp(tn,0.,.30)*1.9;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.08,1.02,.90),clamp(tn*2.2,0.,.6));
         // thin sheet between frames and stringers: every bay is a slightly different cushion, so a reflection never runs straight
         {vec2 cq=vec2(vL.z/.31,an.x>.52?vL.y/.23:vL.x/.23),ci=floor(cq),cf=cq-ci;float hc=hq(vec3(ci,3.)),hd=hq(vec3(ci,9.))-.35;vec2 sl=cos(cf*3.14159)*sin(cf.yx*3.14159)*hd;gNo+=(tu*sl.x*sign(tu.z)+(an.x>.52?vec3(0,1,0):vec3(1,0,0))*sl.y)*.075;diffuseColor.rgb*=.94+.12*hc;}
         float ch=smoothstep(.25,.6,k.a);diffuseColor.rgb=mix(diffuseColor.rgb,k.a>.8?vec3(.20,.20,.19):vec3(.11,.115,.07),ch*.85);gMe=mix(gMe,.7,step(.8,k.a)*ch);gRo=mix(gRo,.42,ch);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.128,.115),smoothstep(.25,.85,tn)*(.55+.45*smoothstep(.25,.5,b)));grime=k.b;
         gNo+=vec3(a-.5,n3(vL*vec3(3.,4.,2.6)+7.)-.5,0.)*.05;}
       else if(vX.z<.1&&vMt.z<.001){float d=n3(vL*vec3(17.,15.,7.)+3.);diffuseColor.rgb*=.74+.52*smoothstep(.2,.8,a*.45+d*.55);gRo+=(d-.5)*.22;grime=smoothstep(.62,.9,d*.6+b*.4)*.35;gNo+=vec3(b-.5,d-.5,c-.5)*.05*fine;}                                  // skin is never optically flat
       diffuseColor.rgb*=mix(.86,1.14,a*.6+b*.4);float w=vX.y*smoothstep(.42,.72,b*.55+c*.45)*(1.-gTx*.2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.15,.14),w*.62*step(vMt.z,.001)*step(vX.z,.45)+w*.45*gTx);gMe=mix(gMe,.75,w*.5);
       float up=clamp(vLn.y,0.,1.);float dust=up*smoothstep(.35,.8,a*.7+b*.3)*.5;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.080,.066),dust*.45*step(vX.z*step(vX.z,.6),.1)*step(vMt.z,.001));gRo=clamp(gRo+(a-.5)*.10+(b-.5)*.10+grime*.3+dust*.3-w*.1,.05,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.0055,.005),clamp(grime*1.1,0.,.85));diffuseColor.rgb*=mix(.55,1.,smoothstep(.1,.75,gAO));}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_maps>','if(gNo!=vec3(0.))normal=normalize(normal+normalMatrix*gNo);')
      .replace('#include <lights_physical_fragment>',`totalEmissiveRadiance*=gAO*gAO*.75+gAO*.25;
       {vec3 ln=normalize(vLn);float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);vec3 wn=inverseTransformDirection(normal,viewMatrix);float ot=step(vX.z*step(vX.z,.6),.1)*step(vMt.z,.001);if(uPl>0.&&ot>0.){vec3 V=normalize(cameraPosition-vWp),rr=reflect(-V,wn);float gl=1.-smoothstep(.34,.86,gRo);
          // the city behind it draws its edge, the city around it fills its shade, and lamps and signs slide over the wax: all three from the picture of the street that is taken around the camera
          vec3 bk=cityProbe(normalize(wn-V*.7),max(uPl-2.6,0.)),fi=cityProbe(wn,max(uPl-1.3,0.)),st=cityProbe(rr,uPl*mix(.68,.30,gl));float ed=pow(1.-nv,2.4);
          fi=mix(vec3(dot(fi,vec3(.4,.5,.1)))*vec3(.96,1.02,.98),fi,.55);totalEmissiveRadiance+=ot*gAO*(diffuseColor.rgb*fi*${hero?'2.7':'1.'}+(bk*${hero?'mix(.34,.70,gl)':'.16'}+vec3(.018,.030,.030)*clamp(wn.y+.35,0.,1.))*ed+st*${hero?'.11':'.03'}*(.35+1.9*pow(1.-nv,3.))*(.10+1.1*gl));}
        if(vMt.z>.001)totalEmissiveRadiance+=vColor.rgb*vMt.z*11.;
        if(vX.z>.4&&vX.z<.6){vec3 d1=vec3(0.,.30,-3.27)-vL,d2=vec3(0.,.50,-2.33)-vL;totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.34,1.,.55)*(.16*max(dot(ln,normalize(d1)),0.)/(dot(d1,d1)+.06)+.16*max(dot(ln,normalize(d2)),0.)/(dot(d2,d2)+.06))+vec3(.5,.55,.6)*.35);}
        if(vX.z>.7&&vX.z<.8)totalEmissiveRadiance+=vec3(1.,.16,.03)*.012*(1.-smoothstep(2.5,2.85,vL.z))*step(2.2,vL.z)*step(.1,vL.y);
        if(uSt.w>0.){vec3 d=uSt.xyz-vL;float q=dot(d,d);totalEmissiveRadiance+=(diffuseColor.rgb+.01)*vec3(1.,.05,.03)*uSt.w*max(dot(ln,d/sqrt(q)),0.)/(q+.15);}}
       #include <lights_physical_fragment>`)
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=clamp(gAO*1.5-.25,.04,1.);reflectedLight.directSpecular*=smoothstep(.0,.5,gAO);');});
  const ck=m.customProgramCacheKey;m.customProgramCacheKey=()=>'air'+nb+ck();return m;}

// ---------- rotor in motion: each blade smeared over the arc it sweeps while the shutter is open. Cover = chord / arc, so it is dense at the root and thin at the tip
export function blurDisc({n,r0,r1,chord,arc,cone=0,off,root=0,tip=[.5,.42,.2],gain=1}){const g=new T.RingGeometry(r0,r1,96,10).rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getZ(i));p.setY(i,(r*.55+r*r*.062)*cone);}
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uLF:U.lf,uLFs:U.lfs,uK:{value:1},uO:{value:off||Array.from({length:n},(_,i)=>i/n*Math.PI*2)}},vertexShader:'varying vec3 p,w;void main(){p=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:`varying vec3 p,w;uniform sampler2D uLF;uniform vec3 uLFs;uniform float uK,uO[${n}];void main(){float r=length(p.xz),a=atan(-p.z,p.x),A=0.,hot=0.,ld=0.;const float arc=${arc.toFixed(3)};float cv=${root?`mix(.55,1.,smoothstep(${(root*.92).toFixed(2)},${(root*1.12).toFixed(2)},r))`:'1.'};
      // exact smear of a flat blade over the arc it sweeps while the shutter is open: solid where the chord is longer than the arc (the root), thin at the tip
      for(int i=0;i<${n};i++){float w2=${chord.toFixed(3)}*cv/r,d=mod(uO[i]-a+w2*.5,6.2831853),lo=min(w2,arc),s=clamp(min(d,arc+w2-d)/lo,0.,1.);A=max(A,s*lo/arc*(1.-.35*clamp(d/(arc+w2),0.,1.)));A=max(A,.04*exp(-d*1.6));hot+=s;ld=max(ld,s*exp(-abs(d-lo)*r*9.));}
      float R=(r-${r0.toFixed(2)})/${(r1-r0).toFixed(3)};A*=smoothstep(0.,.02,R)*(1.-smoothstep(.985,1.,R));
      vec3 V=normalize(cameraPosition-w);float gr=pow(1.-abs(V.y),3.);vec3 L=texture2D(uLF,w.xz*uLFs.x+.5).rgb;L=L*L;float below=step(cameraPosition.y,w.y);
      A=min(A*1.35,.97);vec3 c=vec3(.009,.010,.010)+vec3(.050,.056,.062)*ld+L*mix(.03,.06,below)*exp(-max(w.y-6.,0.)/28.)+vec3(.012,.015,.018)*gr;float tp=smoothstep(.955,.965,R)*(1.-smoothstep(.985,.995,R));c+=vec3(${tip.join(',')})*tp*.14*min(hot,1.);A=mix(A,min(1.,A*1.5+.05*min(hot,1.)),tp);gl_FragColor=vec4(c,A*uK*${gain.toFixed(2)});}`});
  const o=new T.Mesh(g,m);o.renderOrder=3;return o;}
