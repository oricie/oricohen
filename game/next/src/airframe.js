// Shared by the Apache and the enemy gunship: loads assets/heli.bin (written by tools/heli-model.mjs), the palette, the painted skin and the airframe material.
import * as T from 'three';import {U,lit} from './world.js';import {buf,vcol} from './util.js';import {MATS} from './heli-mats.js';
// linear rgb, roughness, metalness, emission, flag (0 plain, .5 cockpit interior, .75 hot duct, 1 painted skin)
const PAL={olive:[.0200,.0228,.0170,.43,.08,0,1],olive2:[.0165,.0185,.0145,.48,.10,0,0],black:[.012,.012,.012,.42,.1,0,0],tyre:[.010,.010,.010,.86,0,0,0],iron:[.034,.034,.031,.40,.65,0,0],chrome:[.55,.55,.52,.16,1,0,0],burnt:[.030,.025,.020,.62,.5,0,0],duct:[.004,.004,.004,.9,0,0,.75],lens:[.006,.008,.012,.05,.2,0,0],
  missile:[.024,.026,.018,.38,.1,0,0],yellow:[.36,.25,.02,.5,0,0,0],brown:[.10,.045,.02,.5,0,0,0],helmet:[.075,.080,.055,.34,0,0,.5],suit:[.085,.095,.060,.9,0,0,.5],skin:[.36,.20,.13,.55,0,0,.5],visor:[.008,.006,.004,.06,.3,0,.5],vest:[.045,.050,.032,.85,0,0,.5],
  navR:[1,.035,.015,.3,0,1,0],navG:[.03,1,.22,.3,0,1,0],navW:[1,.93,.8,.3,0,.8,0],strip:[.030,.036,.028,.5,0,0,0],crt:[.10,.75,.28,.3,0,.12,.5],amber:[.95,.42,.08,.3,0,.10,.5],lamp:[1,.92,.78,.2,0,.9,0],inside:[.012,.013,.013,.7,0,0,.5],seat:[.035,.036,.028,.9,0,0,.5],tube:[.002,.002,.002,.95,0,0,0],ir:[.10,.02,.015,.10,.4,.012,0],brass:[.13,.085,.045,.08,.8,0,0],steelw:[.3,.3,.3,.4,.8,0,0],
  foeA:[.0085,.0085,.011,.36,.1,0,0],foeB:[.015,.014,.016,.42,.2,0,0],foeRed:[.50,.012,.010,.36,0,.05,0],foeGlow:[1,.05,.02,.4,0,.55,0],foeGlass:[.10,.004,.004,.05,.4,.035,0],eye:[1,.06,.02,.2,0,1,0],blade:[.012,.012,.012,.55,.1,0,0],bladeTip:[.4,.3,.05,.5,0,0,0],rocket:[.050,.052,.046,.45,.1,0,0],grey:[.2,.2,.2,.5,0,0,0]};
let cache;export const loadAir=()=>cache||(cache=buf('assets/heli.bin').then(b=>{const n=new DataView(b).getUint32(0,true),M=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,R={};
  for(const m of M){const N=m.n,p=new Int16Array(b,o+m.o[0],N*3),nr=new Int8Array(b,o+m.o[1],N*3),ao=new Uint8Array(b,o+m.o[2],N),mt=new Uint8Array(b,o+m.o[3],N),bn=new Uint8Array(b,o+m.o[4],N),ed=new Uint8Array(b,o+m.o[5],N),ix=m.w===4?new Uint32Array(b,o+m.o[6],m.i):new Uint16Array(b,o+m.o[6],m.i);
    const P=new Float32Array(N*3),C=new Float32Array(N*3),X=new Uint8Array(N*4),Q=new Uint8Array(N*4),n4=new Int8Array(N*4);
    for(let i=0;i<N;i++){const c=PAL[MATS[mt[i]]];for(let k=0;k<3;k++){P[i*3+k]=p[i*3+k]/2048;C[i*3+k]=c[k];n4[i*4+k]=nr[i*3+k];}X.set([ao[i],ed[i],c[6]*255,bn[i]],i*4);Q.set([c[3]*255,c[4]*255,c[5]*255,0],i*4);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(n4,4,true));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('aX',new T.BufferAttribute(X,4,true));g.setAttribute('aM',new T.BufferAttribute(Q,4,true));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();R[m.k]=g;}
  return R;}));

// ---------- the painted skin: panel lines, rivets, vents, stencils, soot. r = tone (128 plain, up = pale stencil, down = dark), g = height, b = grime
const TW=3072,PX=TW/15,YT=4,SH=680,TH=1904;
export function paintSkin(){const mk=()=>{const c=document.createElement('canvas');c.width=TW;c.height=TH;const g=c.getContext('2d',{willReadFrequently:true});return[c,g];};const[,t]=mk(),[,h]=mk(),[,s]=mk();t.fillStyle=h.fillStyle='#808080';t.fillRect(0,0,TW,TH);h.fillRect(0,0,TW,TH);s.fillStyle='#000';s.fillRect(0,0,TW,TH);
  let sd=7;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  // side views: station z from the nose, y height above ground (.70..4.0). region 0 = port, 1 = starboard (mirrored so lettering reads), 2 = plan (x 0..2.65)
  const view=(k,f)=>{for(const g of[t,h,s]){g.save();g.beginPath();g.rect(0,k*SH,TW,k<2?SH:TH-2*SH);g.clip();if(k===2)g.translate(0,2*SH);else g.translate(0,k*SH);}f({X:z=>(k===1?15-z:z)*PX,Y:k===2?x=>x*PX:y=>(YT-y)*PX,dir:k===1?-1:1,k});for(const g of[t,h,s])g.restore();};
  const kit=v=>{const{X,Y}=v;const path=(g,p,w,c,close)=>{g.strokeStyle=c;g.lineWidth=w;g.lineJoin='round';g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1])));close&&g.closePath();g.stroke();};
    const riv=(p,close)=>{const q=close?[...p,p[0]]:p;for(let i=0;i<q.length-1;i++){const a=[X(q[i][0]),Y(q[i][1])],b=[X(q[i+1][0]),Y(q[i+1][1])],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(L/9.5);for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n;h.fillStyle='#b8b8b8';h.beginPath();h.arc(x,y,1.7,0,7);h.fill();t.fillStyle='rgba(140,140,140,.18)';t.beginPath();t.arc(x-.4,y-.4,1.1,0,7);t.fill();t.fillStyle='rgba(40,40,40,.45)';t.beginPath();t.arc(x+.9,y+1,1.1,0,7);t.fill();}}};
    const seam=(p,close,rv=1)=>{path(t,p,5,'rgba(60,60,60,.10)',close);path(t,p,1.4,'rgba(30,30,30,.55)',close);path(h,p,3,'#3c3c3c',close);if(rv){const o=.035,c=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0]);if(close)riv(p.map(q=>[q[0]+Math.sign(c[0]-q[0])*o,q[1]+Math.sign(c[1]-q[1])*o]),1);else{const d=[p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1]],l=Math.hypot(...d),n=[-d[1]/l*o,d[0]/l*o];riv(p.map(q=>[q[0]+n[0],q[1]+n[1]]));riv(p.map(q=>[q[0]-n[0],q[1]-n[1]]));}}};
    const door=(z0,y0,z1,y1,tone=0,rv=1)=>{if(tone){t.fillStyle=tone>0?`rgba(170,170,170,${tone})`:`rgba(50,50,50,${-tone})`;t.fillRect(Math.min(X(z0),X(z1)),Math.min(Y(y0),Y(y1)),Math.abs(X(z1)-X(z0)),Math.abs(Y(y1)-Y(y0)));}seam([[z0,y0],[z1,y0],[z1,y1],[z0,y1]],1,rv);};
    const vent=(z0,y0,z1,y1,n)=>{for(let i=0;i<n;i++){const y=y0+(y1-y0)*(i+.5)/n,w=Math.abs(X(z1)-X(z0)),x=Math.min(X(z0),X(z1));t.fillStyle='#101010';t.fillRect(x,Y(y),w,3);h.fillStyle='#303030';h.fillRect(x,Y(y),w,3);h.fillStyle='#c8c8c8';h.fillRect(x,Y(y)-3,w,3);}};
    const text=(z,y,str,sz,al='center',a=.8,font='900',sp=0)=>{t.save();t.translate(X(z),Y(y));t.font=`${font} ${sz*PX}px "Arial Narrow","Liberation Sans Narrow",Arial,sans-serif`;t.letterSpacing=sp+'px';t.textAlign=al;t.textBaseline='middle';t.fillStyle=`rgba(226,226,226,${a})`;t.fillText(str,0,0);t.restore();};
    const stencil=(z,y,str,sz,a=.85)=>{text(z,y,str,sz,'center',a,'900',sz*PX*.09);// stencil bridges
      const w=t.measureText(str).width;t.fillStyle='#7c7c7c';t.save();t.translate(X(z),Y(y));t.font=`900 ${sz*PX}px "Arial Narrow","Liberation Sans Narrow",Arial,sans-serif`;t.letterSpacing=sz*PX*.09+'px';const W=t.measureText(str).width;let x=-W/2;for(const ch of str){const q=t.measureText(ch).width;if(/[AORDUSB0689PQ]/.test(ch))t.fillRect(x+q*.40,-sz*PX*.6,sz*PX*.055,sz*PX*1.2);x+=q;}t.restore();};
    const arrow=(z,y,sz)=>{t.fillStyle='rgba(215,215,215,.7)';t.beginPath();const x=X(z),q=Y(y),k=sz*PX;t.moveTo(x-k,q-k*.8);t.lineTo(x+k,q-k*.8);t.lineTo(x,q+k*.8);t.fill();};
    const soot=(z0,y0,z1,y1,a)=>{for(let i=0;i<110;i++){const u=R(),z=z0+(z1-z0)*u,y=y0+(y1-y0)*R(),r=(.15+.45*R())*PX,g=s.createRadialGradient(X(z),Y(y),0,X(z),Y(y),r);g.addColorStop(0,`rgba(255,255,255,${a*(1-u*.8)})`);g.addColorStop(1,'rgba(255,255,255,0)');s.save();s.translate(X(z),Y(y));s.scale(2.6,1);s.translate(-X(z),-Y(y));s.fillStyle=g;s.fillRect(X(z)-r,Y(y)-r,2*r,2*r);s.restore();}};
    const patch=(z,y,w,hh,a)=>{t.fillStyle=`rgba(${a>0?'165,165,165':'70,70,70'},${Math.abs(a)})`;t.fillRect(X(z)-w*PX/2,Y(y)-hh*PX/2,w*PX,hh*PX);};
    return{...v,seam,door,vent,text,stencil,arrow,soot,patch,riv};};
  for(const k of[0,1])view(k,v=>{const q=kit(v);for(let i=0;i<46;i++)q.patch(R()*14,.9+R()*2.2,.2+R()*.7,.12+R()*.4,(R()-.5)*.20);
    // cheek bay doors: their top edge follows the climbing edge of the bay (stations of the bay in tools/heli-model.mjs)
    const ck=[[.88,1.415],[1.5,1.50],[2.1,1.58],[2.75,1.695],[3.5,1.80],[4.38,1.915],[4.95,1.91],[5.4,1.84]],top=z=>{let i=0;while(i<6&&z>ck[i+1][0])i++;const a=ck[i],b=ck[i+1];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])-.075;};
    const bay=(a,b)=>q.seam([[a,1.09],[b,1.09],[b,top(b)],[a,top(a)]],1);
    [[1.0,1.55],[1.6,2.17],[2.21,2.78],[2.82,3.42],[4.16,4.66],[4.72,5.28]].forEach(([a,b],i)=>{bay(a,b);q.text((a+b)/2,top(a)-.05,['','FWD AVIONICS','ECS ACCESS','NO STEP','GND PWR 28V','HYD SERVICE'][i],.03,'center',.55,'700');});
    q.text(1.28,1.17,'JACK HERE',.03);q.arrow(4.95,1.06,.04);
    // canopy wall: one sill seam between the bay and the windows; nothing is painted across the glass or its frames
    q.seam([[2.2,1.70],[2.84,1.96],[3.55,1.97],[4.1,2.02]]);q.text(3.25,1.905,'RESCUE',.05);q.arrow(3.02,1.90,.03);q.text(3.93,2.055,'CANOPY JETTISON',.03);
    // shoulder and rotor deck
    q.seam([[4.14,2.0],[4.14,2.88]]);q.seam([[4.62,2.0],[4.62,2.88]]);q.seam([[5.12,2.0],[5.12,2.84]]);q.seam([[4.14,2.72],[5.3,2.68]]);q.seam([[4.62,2.36],[5.12,2.36]]);q.seam([[7.1,1.0],[7.1,2.0]]);q.door(6.35,1.1,6.95,1.7,.12);q.vent(7.25,1.55,7.7,1.9,8);q.door(7.2,1.5,7.75,1.95,0,0);
    // nacelle
    q.door(5.86,2.11,6.36,2.77,-.12);q.door(6.40,2.11,6.90,2.77,.1);q.seam([[7.32,2.06],[7.32,2.82]]);q.text(6.11,2.70,'ENGINE NO '+(k+1),.045);q.text(6.65,2.17,'WARNING HOT EXHAUST AFT',.026);q.text(6.11,2.17,'T700-GE-701',.03);q.arrow(7.45,2.68,.04);
    // boom frames, stringers, lettering
    for(let i=0;i<9;i++){const z=8.05+i*.62;q.seam([[z,.90+i*.015],[z,2.03-i*.036]]);}q.seam([[7.8,1.36],[13.3,1.30]]);q.seam([[7.9,1.86],[13.2,1.62]],0,1);q.door(8.75,1.08,9.2,1.30,.15);q.door(10.4,1.10,10.8,1.26,0);
    q.stencil(9.75,1.58,'U.S. ARMY',.22,1);q.stencil(12.1,1.49,'25'+'417',.10,.95);
    // fin
    q.seam([[12.9,1.95],[13.85,1.95]]);q.seam([[13.15,2.45],[14.08,2.45]]);q.seam([[13.42,2.95],[14.3,2.95]]);q.seam([[13.28,1.9],[13.98,3.2]]);q.stencil(13.72,2.68,'88',.15,1);q.stencil(13.62,2.25,'25417',.085,.95);q.text(14.12,3.10,'DANGER',.05);q.text(12.5,1.18,'DANGER  KEEP CLEAR OF TAIL ROTOR',.042);q.arrow(13.2,1.18,.04);
    // red-warning band of the tail rotor, muted
    q.soot(7.2,1.9,11.5,2.35,.10);q.soot(6.9,1.95,8.4,2.75,.09);q.soot(1.8,.8,4.2,1.15,.05);
    s.strokeStyle='rgba(255,255,255,.12)';for(let i=0;i<260;i++){const z=1+R()*13,y=1.0+R()*1.9;s.lineWidth=.6+R()*1.8;s.beginPath();s.moveTo(v.X(z),v.Y(y));s.lineTo(v.X(z+R()*.03),v.Y(y-.08-R()*.35));s.stroke();}});
  view(2,v=>{const q=kit(v);for(let i=0;i<40;i++)q.patch(R()*14,R()*2.5,.2+R()*.7,.12+R()*.4,(R()-.5)*.18);
    for(const x of[.95,1.45,1.95,2.42])q.seam([[4.95,x],[6.12,x]]);q.seam([[5.26,.5],[5.35,2.5]]);q.seam([[5.82,.5],[5.82,2.5]]);q.text(5.55,1.7,'NO STEP',.07);q.text(6.02,1.6,'NO STEP',.05);
    q.seam([[5.86,.7],[5.86,1.35]]);q.seam([[6.4,.7],[6.4,1.35]]);q.seam([[6.92,.7],[6.92,1.35]]);q.vent(6.5,.85,6.8,1.15,7);for(const z of[4.6,5.0,5.9,6.7,7.4,8.1])q.seam([[z,0],[z,.45]]);q.seam([[4.2,.24],[8.4,.14]]);for(let i=0;i<9;i++)q.seam([[8.05+i*.62,.0],[8.05+i*.62,.4]]);
    q.seam([[13.85,.2],[13.95,1.6]]);q.seam([[14.28,.2],[14.28,1.6]]);q.seam([[13.75,.9],[14.42,.9]]);q.text(14.1,1.25,'NO PUSH',.05);for(let i=0;i<4;i++)q.door(1.7+i*.8,.62,2.4+i*.8,.88);q.soot(7.2,.4,11,.0,.12);q.soot(5,.6,8.2,1.3,.07);});
  const a=t.getImageData(0,0,TW,TH),b=h.getImageData(0,0,TW,TH).data,c=s.getImageData(0,0,TW,TH).data;for(let i=0;i<b.length;i+=4){a.data[i+1]=b[i];a.data[i+2]=c[i];}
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
         vec3 k=textureGrad(tSk,uv,gx*.8,gy*.8).rgb;float e=1.3;float hu=textureGrad(tSk,uv+vec2(e/${TW}.,0),gx,gy).g-textureGrad(tSk,uv-vec2(e/${TW}.,0),gx,gy).g,hv=textureGrad(tSk,uv+vec2(0,e/${TH}.),gx,gy).g-textureGrad(tSk,uv-vec2(0,e/${TH}.),gx,gy).g;
         gNo=-(tu*hu+tv*hv)*1.15*fine;float tn=k.r*2.-1.;diffuseColor.rgb*=1.+min(tn,0.)*.85+clamp(tn,0.,.25)*1.4;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.118,.108),smoothstep(.25,.85,tn)*(.55+.45*smoothstep(.25,.5,b)));grime=k.b;
         gNo+=vec3(a-.5,n3(vL*vec3(3.,4.,2.6)+7.)-.5,0.)*.05;}                                  // skin is never optically flat
       diffuseColor.rgb*=mix(.86,1.14,a*.6+b*.4);float w=vX.y*smoothstep(.42,.72,b*.55+c*.45)*(1.-gTx*.2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.17,.165),w*.55*step(vMt.z,.001)*step(vX.z,.45)+w*.45*gTx);gMe=mix(gMe,.75,w*.5);
       float up=clamp(vLn.y,0.,1.);float dust=up*smoothstep(.45,.8,a)*.35;gRo=clamp(gRo+(a-.5)*.10+(b-.5)*.10+grime*.3+dust*.3-w*.1,.05,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.0055,.005),clamp(grime*1.1,0.,.85));diffuseColor.rgb*=mix(.55,1.,smoothstep(.1,.75,gAO));}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_maps>','if(gNo!=vec3(0.))normal=normalize(normal+normalMatrix*gNo);')
      .replace('#include <lights_physical_fragment>',`totalEmissiveRadiance*=gAO*gAO*.75+gAO*.25;
       {vec3 ln=normalize(vLn);float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);vec3 wn=inverseTransformDirection(normal,viewMatrix);float ot=step(vX.z*step(vX.z,.6),.1)*step(vMt.z,.001);if(uPl>0.&&ot>0.){vec3 V=normalize(cameraPosition-vWp),rr=reflect(-V,wn);
          // the city behind it draws its edge, the city around it fills its shade, and lamps and signs slide over the wax: all three from the picture of the street that is taken around the camera
          vec3 bk=cityProbe(normalize(wn-V*.7),max(uPl-2.6,0.)),fi=cityProbe(wn,max(uPl-1.3,0.)),st=cityProbe(rr,uPl*.36);float ed=pow(1.-nv,2.4);
          fi=mix(vec3(dot(fi,vec3(.4,.5,.1)))*vec3(.96,1.02,.98),fi,.55);totalEmissiveRadiance+=ot*gAO*(diffuseColor.rgb*fi*${hero?'3.3':'1.'}+(bk*${hero?'.75':'.16'}+vec3(.018,.030,.030)*clamp(wn.y+.35,0.,1.))*ed+st*${hero?'.11':'.03'}*(.35+1.9*pow(1.-nv,3.))*(1.-smoothstep(.3,.75,gRo)));}
        if(vMt.z>.001)totalEmissiveRadiance+=vColor.rgb*vMt.z*11.;
        if(vX.z>.4&&vX.z<.6){vec3 d1=vec3(0.,.30,-3.27)-vL,d2=vec3(0.,.50,-2.33)-vL;totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.34,1.,.55)*(.16*max(dot(ln,normalize(d1)),0.)/(dot(d1,d1)+.06)+.16*max(dot(ln,normalize(d2)),0.)/(dot(d2,d2)+.06))+vec3(.5,.55,.6)*.35);}
        if(vX.z>.7&&vX.z<.8)totalEmissiveRadiance+=vec3(1.,.16,.03)*.022*(1.-smoothstep(2.5,2.85,vL.z))*step(2.2,vL.z)*step(.1,vL.y);
        if(uSt.w>0.){vec3 d=uSt.xyz-vL;float q=dot(d,d);totalEmissiveRadiance+=(diffuseColor.rgb+.01)*vec3(1.,.05,.03)*uSt.w*max(dot(ln,d/sqrt(q)),0.)/(q+.15);}}
       #include <lights_physical_fragment>`)
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=clamp(gAO*1.5-.25,.04,1.);reflectedLight.directSpecular*=smoothstep(.0,.5,gAO);');});
  const ck=m.customProgramCacheKey;m.customProgramCacheKey=()=>'air'+nb+ck();return m;}

// ---------- rotor in motion: each blade smeared over the arc it sweeps while the shutter is open. Cover = chord / arc, so it is dense at the root and thin at the tip
export function blurDisc({n,r0,r1,chord,arc,cone=0,off,root=0,tip=[.5,.42,.2],gain=1}){const g=new T.RingGeometry(r0,r1,96,10).rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getZ(i));p.setY(i,(r*.55+r*r*.062)*cone);}
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uLF:U.lf,uLFs:U.lfs,uK:{value:1},uO:{value:off||Array.from({length:n},(_,i)=>i/n*Math.PI*2)}},vertexShader:'varying vec3 p,w;void main(){p=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:`varying vec3 p,w;uniform sampler2D uLF;uniform vec3 uLFs;uniform float uK,uO[${n}];void main(){float r=length(p.xz),a=atan(-p.z,p.x),A=0.,hot=0.;const float arc=${arc.toFixed(3)};float cv=min(1.,${chord.toFixed(3)}/(r*arc))${root?`*mix(.42,1.,smoothstep(${(root*.86).toFixed(2)},${(root*1.06).toFixed(2)},r))`:''};
      for(int i=0;i<${n};i++){float d=mod(uO[i]-a,6.2831853);float half_=${(chord*.5).toFixed(3)}/r;d=mod(d+half_,6.2831853);float s=smoothstep(0.,half_*1.6,d)*(1.-smoothstep(arc-half_*.4,arc+half_*2.6,d));s*=1.-.72*smoothstep(0.,arc,d);A=max(A,s*cv);A=max(A,exp(-d*1.1)*.32*cv*step(half_,d));hot+=s;}A=A/(1.+A*.7);
      float R=(r-${r0.toFixed(2)})/${(r1-r0).toFixed(3)};A*=smoothstep(0.,.02,R)*(1.-smoothstep(.985,1.,R));A=max(A,.012);
      vec3 V=normalize(cameraPosition-w);float gr=pow(1.-abs(V.y),3.);vec3 L=texture2D(uLF,w.xz*uLFs.x+.5).rgb;L=L*L;float below=step(cameraPosition.y,w.y);
      A*=2.9;vec3 c=vec3(.030,.033,.034)+L*mix(.16,.20,below)*exp(-max(w.y-6.,0.)/28.)+vec3(.085,.105,.115)*gr*1.5;float tp=smoothstep(.955,.965,R)*(1.-smoothstep(.985,.995,R));c+=vec3(${tip.join(',')})*tp*.30*min(hot,1.);A=mix(A,min(1.,A*1.5+.05*min(hot,1.)),tp);gl_FragColor=vec4(c,A*uK*${gain.toFixed(2)});}`});
  const o=new T.Mesh(g,m);o.renderOrder=3;return o;}
