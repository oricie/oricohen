// The district itself: lots, building types, roofs, street furniture, landmarks, and the city that goes on to the horizon.
import * as T from 'three';import {SX,SZ,SHOP,LAY,R,U,Inst,lit,splat,buildings,cityMaterial} from './world.js';
import {SHOPS,signAtlas,signMaterial} from './signs.js';import {shopMaterial,shopMesh} from './shops.js';import {Props,loadProps} from './props.js';import {airMist,latticeTower,wireMesh} from './air.js';
const _W=new T.Color(1,.93,.84),rr=(a,b)=>a+R()*(b-a),pick=a=>a[Math.floor(R()*a.length)],C3=c=>new T.Color(c),PI=Math.PI;
const TINT=['#d8d6cf','#b9bcbd','#e4e2dc','#9aa0a3','#c7c0b2','#8b9095','#cfd3d4','#b0a898'].map(C3);
const TILE=['#f2efe6','#e3d6bd','#c9a27c','#8a5a42','#b9bfb6','#6f7f86','#f4f2ee','#d8c6a4','#9c8f7e','#5a4a44','#e8e4da','#aab6bc'].map(C3);
const STUCCO=['#efece2','#e6dcc6','#cfd2cc','#dcc9b0','#bfc6c8','#f0eee8','#c8b8a4'].map(C3);
const SPECIAL={shrine:[2,4],site:[5,2]};              // blocks kept for the shrine and its park, and for a building site
const HOT=[['ramen',3],['izakaya',2],['record',2],['pharmacy',3],['pachinko',3],['electronics',3],['conveni',2],['books',2],['kissa',2],['boutique',3],['restaurant',3],['stairwell',2],['arcade',2],['florist',1],['optician',2],['lobby',2]];
const BACK=[['ramen',3],['izakaya',5],['record',.5],['pharmacy',1],['electronics',.6],['conveni',1],['books',1],['kissa',2.5],['greengrocer',1.6],['restaurant',2.5],['stairwell',2.5],['shutter',5],['florist',.8],['optician',.5],['lobby',.6],['arcade',.5]];
const DARK={shutter:.55,izakaya:1.5,kissa:1.45,stairwell:1.25,lobby:1.15,florist:1.1};
export async function buildCity(scene,ren){
  const box=new T.BoxGeometry(1,1,1);box.translate(0,.5,0);const [shopM,ptex,cm]=await Promise.all([shopMaterial(ren),loadProps(),cityMaterial(ren)]);
  const city=new Inst(),sign=new Inst(),slab=new Inst(),metal=new Inst(),AT=signAtlas(),glow=[],SL=[],P=new Props(ptex),wires=[],flames=[],helipads=[];
  const signBox=(x,y,z,w,h,d,ry,q,k,fl)=>sign.add(x,y,z,w,h,d,ry,{aR:q.r,aK:[k,fl===undefined?R():fl]});
  const wt=l=>{let r=R()*l.reduce((a,b)=>a+b[1],0);for(const [n,w] of l)if((r-=w)<=0)return n;return l[0][0];};
  const M=(x,y,z,w,h,d,c,ry=0)=>metal.add(x,y,z,w,h,d,ry,{aC:c});
  // ---------- one street front: shops, fascias, awnings, goods, upright signs ----------
  let lastT='';const shopRow=(ox,oz,nx,nz,L,hot,h)=>{const ry=Math.atan2(nx,nz),tx=nz,tz=-nx,n=Math.max(1,Math.round(L/5.1)),bw=L/n;
    for(let i=0;i<n;i++){let t=wt(hot?HOT:BACK);if(t===lastT)t=wt(hot?HOT:BACK);if(n>2&&i===(n>>1)&&R()<.25)t='stairwell';lastT=t;const o=-L/2+(i+.5)*bw,X=ox+tx*o,Z=oz+tz*o,ti=SHOPS.indexOf(t),at=(a,d)=>[X+tx*a+nx*d,Z+tz*a+nz*d],put=(n,a,d,r=0,s=1,c=null,y=.16)=>{const [x,z]=at(a,d);P.add(n,x,y,z,ry+r,s,c);};
      const w=Math.max(2.4,bw-.34);SL.push({x:X+nx*.05,y:.17,z:Z+nz*.05,w,nx,nz,t:ti,m:(t==='florist'||t==='lobby')&&R()<.5?-1:1,k:(hot?1.75:1.5)*(DARK[t]||1)});
      const c=shopM.avg[ti],m=Math.max(c.r,c.g,c.b,.05);splat(X+nx*2.6,Z+nz*2.6,hot?11:8.5,new T.Color(c.r/m,c.g/m,c.b/m).lerp(_W,.35),(t==='shutter'?.08:hot?.40:.30)*Math.min(1,m*2.4));
      const f=pick(AT.rects.h[t]),fw=Math.min(w,5.4);signBox(X+nx*.22,3.12,Z+nz*.22,fw,fw/f.a,.4,ry,f,t==='shutter'?.35:1.55,0);
      const aw=t==='greengrocer'||t==='florist'||((t==='kissa'||t==='boutique'||t==='restaurant'||t==='books'||t==='pharmacy')&&R()<.45);if(aw){const [x,z]=at(0,.05);P.add('awning',x,3.1,z,ry,[w,1,t==='greengrocer'?1.7:1.15],pick(['#c8342a','#2a5a9a','#2f7d4a','#d8a020','#7a2438','#e8e2d0']));}
      // what stands outside
      if(t==='pharmacy'||t==='electronics'){put('goods',-w*.27,.55);if(R()<.7)put('goods',w*.28,.55);if(R()<.4)put('nobori0',w*.47,.8);}
      else if(t==='greengrocer'){put('fruit',-w*.25,.8);put('fruit',w*.2,.8);put('crates',w*.42,.5);put('cartons',-w*.47,.6,.3);}
      else if(t==='conveni'){put('crates',w*.4,.45);put('bin',-w*.42,.4);if(R()<.5)put('bike',w*.1,.75,1.2);}
      else if(t==='ramen'){put('stand3',w*.42,.8,rr(-.3,.3));if(R()<.6)put('nobori1',-w*.45,.9);if(R()<.5)put('crates',-w*.3,.4);}
      else if(t==='izakaya'){put(R()<.5?'crates':'wcrate',w*.38,.42);put('stand3',-w*.44,.85,rr(-.3,.3));for(let k=0;k<4;k++)put(k%2?'lant1':'lant0',(k-1.5)*w*.24,.55,0,.9,null,3.05);if(R()<.5)put('nobori3',w*.47,.9);}
      else if(t==='stairwell'){put(pick(['stand0','stand1','stand2','stand5','stand4']),w*.4,.8,rr(-.4,.4));if(R()<.6)put(pick(['stand0','stand5']),w*.22,1.05,rr(-.4,.4));if(R()<.4)put('meter',-w*.48,.02);}
      else if(t==='restaurant'){put('pot',w*.36,.45);if(R()<.5)put('nobori2',-w*.47,.85);}
      else if(t==='florist'){put('pot',-w*.3,.7);put('pot',w*.1,.65);put('planter',w*.36,.6);}
      else if(t==='kissa'){put('stand2',w*.42,.7,rr(-.3,.3));put('planter',-w*.35,.45);}
      else if(t==='books'){if(R()<.5)put('goods',w*.25,.55);}
      else if(t==='pachinko'||t==='arcade'){put('nobori0',-w*.47,.9);put('nobori'+(t==='arcade'?2:0),w*.47,.9);if(R()<.6)put('bike',w*.2,1.1,1.3);}
      else if(t==='shutter'){const q=R();if(q<.3)put('bag',-w*.3,.45,rr(0,3));else if(q<.5)put('cartons',w*.25,.45,rr(-.3,.3));else if(q<.75){put('bike',0,.6,1.45,1,pick(['#7a1c20','#2a4a6a','#d8d8d0']));put('bike',.65,.6,1.5,1,pick(['#3a5a40','#c8c8c0']));}else put('crates',.3,.4);}
      else if(t==='boutique'||t==='lobby'){put('pot',-w*.42,.5);}
      if(!hot&&R()<.14||hot&&R()<.07)put(pick(['vend1','vend2','vend1','vend2','vend3']),w*.5-.6,.46);
      if(R()<.12)put('litter',rr(-1.5,1.5),rr(.6,1.6),R()*6);}
    // upright signs, stacked by tenant like the real thing
    const m=hot?Math.round(L/4.4):R()<.75?1+(L>12?1:0):0;for(let i=0;i<m;i++){const o=(i+.5)/m*L-L/2+rr(-.5,.5),neon=R()<.3,q=pick(neon?AT.rects.neon:AT.rects.v),sh=Math.min(rr(3.6,hot?9:6),h-SHOP-1.4),sw=sh*q.a,y=rr(SHOP+.3,Math.max(SHOP+.5,Math.min(h-sh-.5,hot?20:9)));if(sh<2)continue;const X=ox+tx*o+nx*(sw/2+.45),Z=oz+tz*o+nz*(sw/2+.45);
      signBox(X,y,Z,sw,sh,.32,ry+PI/2,q,neon?4.2:1.9);for(const v of [.12,.88])M(X-nx*(sw/2+.2),y+sh*v,Z-nz*(sw/2+.2),.5,.06,.06,[.12,.12,.13],ry+PI/2);splat(X+nx*3,Z+nz*3,neon?17:12,q.c,neon?.36:.18);}};
  // ---------- what stands on a roof ----------
  const roofs=(x0,x1,z0,z1,h,big,res,cr)=>{const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;if(w<4.5||d<4.5)return;
    if(big&&w>18&&d>18){const s=Math.min(1.15,Math.min(w,d)/21);P.add('helipad',cx,h+1.2,cz,0,s);M(cx-6*s,h,cz-6*s,.4,1.2,.4,[.5,.5,.5]);M(cx+6*s,h,cz+6*s,.4,1.2,.4,[.5,.5,.5]);M(cx,h,cz,9*s,1.2,9*s,[.32,.33,.33]);helipads.push({x:cx,y:h+1.2+.36*s,z:cz,r:8.5*s});for(const s2 of [-1,1]){P.add('acbank',cx+s2*w*.38,h,cz,PI/2);}return;}
    // the stair and lift house sits at a corner of the plan, never in the middle
    const ax=R()<.5?-1:1,az=R()<.5?-1:1,a=Math.min(w*.42,rr(3,5.2)),b=Math.min(d*.42,rr(3.2,5)),qx=cx+ax*(w/2-a/2-.5),qz=cz+az*(d/2-b/2-.5),qh=h>60?rr(5,8):rr(2.7,3.4);city.add(qx,h,qz,a,qh,b,0,cr);P.add('roofdoor',qx-ax*(a/2+.04),h,qz,ax>0?-PI/2:PI/2);
    const t=R();if(t<.34)P.add('wtank',qx,h+qh,qz,R()*3);else if(t<.62)P.add('ptank',a>b?qx:qx,h+qh,qz,a>b?0:PI/2,.9);else P.add('antenna',qx+rr(-1,1),h+qh,qz,R()*6);
    if(w<6.5||d<6.5){if(res)P.add('laundry',cx-ax*w*.2,h,cz,R()<.5?0:PI/2);return;}
    const fx=cx-ax*w*.24,fz=cz-az*d*.24;const n=R();
    if(h>26&&n<.5){P.add('ctower',fx,h,fz);if(w>14)P.add('ctower',fx-ax*0,h,cz+az*d*.12);}else if(n<.75)P.add('acbank',fx,h+.05,fz,w>d?0:PI/2);else P.add('ptank',fx,h,fz,w>d?0:PI/2);
    if(w*d>90){P.add('acbank',cx,h+.05,cz+az*d*.36,0,.95);P.add('ducts',cx-ax*w*.36,h,cz+az*.1*d,0);}for(let i=0;i<3;i++)P.add('vent',cx+rr(-.4,.4)*w,h,cz-az*d*.4+rr(-.3,.3),0,rr(.8,1.3));if(R()<.5)P.add('antenna',cx-ax*w*.4,h,cz-az*d*.3,R()*6);
    if(res)for(let i=0;i<2;i++)P.add('laundry',cx+rr(-.2,.2)*w,h,cz+rr(-.2,.2)*d,R()<.5?0:PI/2);
    // rails along the parapet, seen from above as a fine bright line
    for(const s of [-1,1]){M(cx,h+1.55,cz+s*(d/2-.3),w-.6,.05,.05,[.55,.56,.55]);M(cx+s*(w/2-.3),h+1.55,cz,.05,.05,d-.6,[.55,.56,.55]);}};
  const bill=(x,y,z,s,q,ry,k)=>{signBox(x,y+s/q.a*.0+1.1,z,s,s/q.a,.22,ry,q,k,0);P.add('bframe',x-Math.sin(ry)*.18,y+1.1,z-Math.cos(ry)*.18,ry,[s,s/q.a,s*.55]);};
  const building=(x0,x1,z0,z1,h,face,o={})=>{ // face: list of [nx,nz,hot]
    const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,sd=R(),res=!!o.res&&h<44;
    const ly=o.ly??(h>85?pick([0,4,5,7,8,9,0,5]):res?pick([1,2,3,6]):h>36?pick([0,4,5,9,7,8,1,6]):pick([1,2,3,6,7,4,5,0,9]));
    const g=ly===1||ly===2||ly===3,k0=R(),wk=h>85?(k0<.6?0:4):g?(k0<.16?0:k0<.58?1:k0<.82?2:3):(k0<.35?0:k0<.66?1:k0<.84?4:3),t=wk===1?pick(TILE):wk===2?pick(STUCCO):wk===4?pick(TINT):wk===3?C3('#ffffff'):pick(TINT),stor=LAY[ly][3];h=SHOP+Math.max(1,Math.round((h-SHOP)/stor))*stor;
    let bl=0;if(o.party)[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b],i)=>{if(!face.some(f=>f[0]===a&&f[1]===b)&&(o.party===2||(o.party==='x'?a:b)!==0))bl|=1<<i;});
    const lt=ly===0||ly===5||ly===9||ly===4?rr(.42,.72):rr(.3,.6),aT=[t.r,t.g,t.b,wk],at={aI:[ly,sd,bl*2,lt],aT},cr={aI:[10,sd,1,0],aT:[t.r*.9,t.g*.9,t.b*.9,0]},pc=[t.r*.42+.03,t.g*.42+.03,t.b*.42+.03];
    const para=(a0,a1,b0,b1,y)=>{const e=.28;M((a0+a1)/2,y,b0+e/2,a1-a0,1,e,pc);M((a0+a1)/2,y,b1-e/2,a1-a0,1,e,pc);M(a0+e/2,y,(b0+b1)/2,e,1,b1-b0-e*2,pc);M(a1-e/2,y,(b0+b1)/2,e,1,b1-b0-e*2,pc);};
    // ---- body: plain, set back at the top, or cut at the corner
    const corner=face.length===2&&face[0][0]!==0&&w>9&&d>9&&h<60&&R()<.72,sx=corner?face[0][0]:0,sz=corner?face[1][1]:0,cut=corner?rr(2.6,4.2):0,back=!corner&&face.length===1&&h>20&&R()<.4&&(face[0][0]?w:d)>9;
    if(corner){const X=sx>0?x1:x0,Z=sz>0?z1:z0;city.add(cx-sx*cut/2,0,cz,w-cut,h,d,0,at);city.add(cx-sx*.02,0,cz-sz*cut/2,w-.04,h-.03,d-cut-.0,0,at);
      if(R()<.5){const s=cut*Math.SQRT2;city.add(X-sx*cut,0,Z-sz*cut,s,h-.015,s,PI/4,at);}   // chamfer: a turned box whose face joins the two fronts
      else for(let i=0;i<5;i++){const a=(i+.5)/5*PI/2,nx=Math.sin(a)*sx,nz=Math.cos(a)*sz,s=2*cut*Math.tan(PI/20)+.02;city.add(X-sx*cut+nx*cut*.5,0,Z-sz*cut+nz*cut*.5,s,h-.01-i*.004,cut,Math.atan2(nx,nz),at);}
      M(cx,h,cz,w-cut*1.2,.02,d-cut*1.2,pc);buildings.push({x0,x1,z0,z1,h});para(x0+(sx<0?cut:0),x1-(sx>0?cut:0),z0+(sz<0?cut:0),z1-(sz>0?cut:0),h);roofs(x0+(sx<0?cut:0),x1-(sx>0?cut:0),z0+(sz<0?cut:0),z1-(sz>0?cut:0),h,false,res,cr);}
    else if(back){const n=1+(R()*2|0)+(h>34?1:0),h1=h-n*stor,s=rr(2,3.4),f=face[0];city.add(cx,0,cz,w,h1,d,0,at);buildings.push({x0,x1,z0,z1,h:h1});para(x0,x1,z0,z1,h1);const a0=x0+(f[0]<0?s:.0),a1=x1-(f[0]>0?s:0),b0=z0+(f[1]<0?s:0),b1=z1-(f[1]>0?s:0);
      city.add((a0+a1)/2,h1,(b0+b1)/2,a1-a0,h-h1,b1-b0,0,at);buildings.push({x0:a0,x1:a1,z0:b0,z1:b1,h});para(a0,a1,b0,b1,h);roofs(a0,a1,b0,b1,h,false,res,cr);if(R()<.6)P.add('hedge',cx+f[0]*(w/2-1.1),h1,cz+f[1]*(d/2-1.1),f[0]?PI/2:0,1.1);}
    else{city.add(cx,0,cz,w,h,d,0,at);buildings.push({x0,x1,z0,z1,h});para(x0,x1,z0,z1,h);roofs(x0,x1,z0,z1,h,h>95,res,cr);}
    if(h>58)for(const a of [-1,1])for(const b of [-1,1]){P.add('warn',cx+a*(w/2-.5),h+1,cz+b*(d/2-.5));if(a===b)glow.push([cx+a*(w/2-.5),h+1.3,cz+b*(d/2-.5),1.6,1,.06,.03,1]);}
    // ---- rooftop hoardings face the street
    if(!o.quiet&&h>14&&h<60&&face.length&&R()<(face[0][2]?.55:.16)&&w>8&&d>8){const f=face[0],ry=Math.atan2(f[0],f[1]),L=f[0]?d:w,q=pick(R()<.8?AT.rects.w:AT.rects.p),s=Math.min(L*.9,q.a>1?13:6);bill(cx+f[0]*(w/2-1.4),h,cz+f[1]*(d/2-1.4),s,q,ry,1.05);}
    // ---- fronts
    for(const [nx,nz,hot] of face){const L0=nx?d:w,L=L0-cut,ry=Math.atan2(nx,nz),tx=nz,tz=-nx,sh=corner?(nx?-sz*cut/2:-sx*cut/2):0,ox=(nx?(nx>0?x1:x0):cx+sh),oz=(nz?(nz>0?z1:z0):cz+(nx?sh:0));
      if(!o.quiet)shopRow(ox,oz,nx,nz,L,hot,h);
      if(res){for(let y=SHOP;y<h-1;y+=stor){const w2=L-.5,c=wk===1?[.62,.6,.55]:pc.map(v=>v*1.25);M(ox+nx*.55,y,oz+nz*.55,w2,.13,1.1,c,ry);M(ox+nx*1.07,y+.13,oz+nz*1.07,w2,.98,.07,sd<.5?[.36,.42,.44]:c,ry);const n=Math.max(1,Math.round(L/5));for(let i=0;i<=n;i++)M(ox+tx*(i/n-.5)*w2+nx*.55,y,oz+tz*(i/n-.5)*w2+nz*.55,.08,stor,1.05,[.5,.5,.47],ry);for(let i=0;i<n;i++){const a=((i+.5)/n-.5)*w2;if(R()<.5)P.add('laundry',ox+tx*a+nx*.8,y+.35,oz+tz*a+nz*.8,ry,.95);if(R()<.6)P.add('aircon',ox+tx*(a+w2/n*.36)+nx*.12,y+.13,oz+tz*(a+w2/n*.36)+nz*.12,ry,.8);}}}
      else if(h<60){ // string courses and window units give the wall its depth
        if(R()<.55)for(let y=SHOP+stor;y<h-1;y+=stor)M(ox+nx*.09,y-.12,oz+nz*.09,L-.1,.22,.2,pc.map(v=>v*1.15),ry);
        if(R()<.4){const n=Math.max(2,Math.round(L/5));for(let i=0;i<=n;i++)M(ox+tx*(i/n-.5)*(L-.4)+nx*.12,SHOP,oz+tz*(i/n-.5)*(L-.4)+nz*.12,.42,h-SHOP,.26,pc.map(v=>v*1.1),ry);}
        if(g)for(let y=SHOP;y<h-2;y+=stor){const n=Math.max(1,Math.round(L/4.6));for(let i=0;i<n;i++)if(R()<.42){const a=((i+.5)/n-.5)*L+rr(-.6,.6);P.add('aircon',ox+tx*a+nx*.06,y+.1,oz+tz*a+nz*.06,ry,.82);}}
        if(R()<.35){const a=(R()<.5?-1:1)*(L/2-.35);P.add('pipes',ox+tx*a,SHOP,oz+tz*a,ry,[1,h-SHOP,1]);}}
      if(hot&&!res&&R()<.45&&L>9&&h>20){const wide=R()<.5,q=pick(wide?AT.rects.w:AT.rects.p),s=wide?Math.min(L*.8,12):Math.min(L*.46,6.4),y=rr(11,Math.max(11.5,h-s/q.a-2));signBox(ox+nx*.3,y,oz+nz*.3,s,s/q.a,.35,ry,q,1.15,0);for(let i=0;i<4;i++)M(ox+nx*1.1+tx*(i-1.5)*s*.24,y-.35,oz+nz*1.1+tz*(i-1.5)*s*.24,.05,.05,1.7,[.2,.2,.2],ry);splat(ox+nx*8,oz+nz*8,20,q.c,.18);}}
    // ---- backs and party walls: painted adverts, steel stairs, ducts, condensers
    if(o.party&&h<60){const f=face[0]||[0,1],sides=f[0]?[[0,1],[0,-1]]:[[1,0],[-1,0]];for(const [nx,nz] of sides){if(face.some(q=>q[0]===nx&&q[1]===nz))continue;const ry=Math.atan2(nx,nz),L=nx?d:w,ox=cx+nx*w/2,oz=cz+nz*d/2;if(h>19&&R()<.42){const q=pick(AT.rects.paint),s=Math.min(L*.55,5.2);signBox(ox,h-s/q.a-1.5,oz,s,s/q.a,.06,ry,q,.10,0);}
        if(R()<.4)P.add('pipes',ox+nz*(L*.4),0,oz-nx*(L*.4),ry,[1,h,1]);}}
    if(face.length===1&&h>10&&h<46&&R()<.6){const f=face[0],nx=-f[0],nz=-f[1],ry=Math.atan2(nx,nz),ox=cx+nx*w/2,oz=cz+nz*d/2;for(let y=0;y<h-1;y+=stor)P.add('stairs',ox,y,oz,ry,[1,stor,1]);}
    return h;};
  // ---------- blocks ----------
  const inBlock=(a,i)=>[a[i].p+a[i].w,a[i+1].p-a[i+1].w],special=(k,i,j)=>SPECIAL[k][0]===i&&SPECIAL[k][1]===j;
  for(let i=0;i<SX.length-1;i++)for(let j=0;j<SZ.length-1;j++){const [X0,X1]=inBlock(SX,i),[Z0,Z1]=inBlock(SZ,j);slab.add((X0+X1)/2,0,(Z0+Z1)/2,X1-X0,.16,Z1-Z0);const x0=X0+SX[i].s,x1=X1-SX[i+1].s,z0=Z0+SZ[j].s,z1=Z1-SZ[j+1].s;
    if(i<=1&&j<=2){ // the high-rise cluster in the north-west: towers on planted plazas, each with a low wing
      for(let a=0;a<2;a++){const w=(x1-x0)/2-3,cx=x0+(a+.5)*(x1-x0)/2,h=rr(105,205),d=(z1-z0)*rr(.42,.6),cz=(z0+z1)/2+rr(-8,8);building(cx-w*.42,cx+w*.42,cz-d/2,cz+d/2,h,[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]],{quiet:1});
        for(const s of [-1,1]){const zz=cz+s*(d/2+(s>0?z1-cz-d/2:cz-d/2-z0)/2);building(cx-w*.3,cx+w*.22,zz-3.6,zz+3.6,rr(8,13),[[0,s,0]],{ly:pick([0,4,5]),quiet:1});for(let k=0;k<5;k++)P.add(R()<.6?'ginkgo':'green',cx+w*(k/4-.5)*1.02,.16,zz+s*rr(4.6,6.2),R()*6,rr(.8,1.05));for(let k=0;k<2;k++){const px=cx+w*(k-.5)*.86;P.add('parklamp',px,.16,zz);P.add('bench',px+1.4,.16,zz,R()*6);splat(px,zz,8,C3('#ffd8a0'),.3);}}
        for(let k=0;k<7;k++)P.add('hedge',cx+(k-3)*2.6,.16,cz+(d/2+1.2),0);}continue;}
    if(special('shrine',i,j)){shrine(x0,x1,z0,z1);continue;}if(special('site',i,j)){site(x0,x1,z0,z1);continue;}
    // perimeter lots of every width, from pencil buildings to whole corners, then a lower core of flats
    const D=Math.min((x1-x0)*.36,17);const side=(vert,at,dir)=>{let a=vert?z0:x0+D+.3;const e=vert?z1:x1-D-.3;while(e-a>4.5){const q=R();let w=q<.3?rr(4.8,7.5):rr(8,at.hot?17:20);if(e-a-w<5.5)w=e-a;const near=at.hot?rr(22,46):rr(11,31),h=w<7.5&&at.hot?rr(24,38):R()<.08?near*1.7:near,b=a+w-rr(.1,.45),dd=D*rr(.82,1),f=vert?[[dir,0,at.hot]]:[[0,dir,at.hot]];if(vert){if(a<=z0+.1)f.push([0,-1,0]);if(b>=z1-1)f.push([0,1,0]);}
        const op={party:vert?'z':'x',res:!at.hot&&R()<.34};if(vert)dir<0?building(x0,x0+dd,a,b,h,f,op):building(x1-dd,x1,a,b,h,f,op);else dir<0?building(a,b,z0,z0+dd,h,f,op):building(a,b,z1-dd,z1,h,f,op);a+=w;}};
    side(true,{hot:SX[i].p===0},-1);side(true,{hot:SX[i+1].p===0},1);side(false,{hot:false},-1);side(false,{hot:false},1);
    for(let x=x0+D+3;x<x1-D-8;x+=13)for(let z=z0+D+3;z<z1-D-9;z+=14){if(R()<.8){const w=rr(8,11.5),d=rr(8,12);building(x,x+w,z,z+d,rr(8,17),[],{ly:pick([1,2,3,6])});if(R()<.5)P.add('laundry',x-.9,1.2,z+d*.5,PI/2);}else{P.add('green',x+5,0,z+5,R()*6,.7);if(R()<.5){P.add('fire',x+2,0,z+2);flames.push([x+2,.86,z+2]);splat(x+2,z+2,9,C3('#ff7a20'),.7);}}
      if(R()<.4)P.add(pick(['lpg','ubox','bag','crates','tyre']),x-.8,0,z+rr(1,7),R()*6);}
  }
  // ---------- shrine, park, building site ----------
  function shrine(x0,x1,z0,z1){const cx=(x0+x1)/2,zm=z0+(z1-z0)*.56;P.add('hall',cx,.16,z0+11,0);buildings.push({x0:cx-5,x1:cx+5,z0:z0+6,z1:z0+15.5,h:8.5});for(const [k,z] of [[1,z1-2.5],[.86,zm-3]])P.add('torii',cx,.16,z,0,k);
    for(let z=z0+20;z<z1-6;z+=6.5)for(const s of [-1,1]){P.add('tlant',cx+s*3.1,.16,z);splat(cx+s*3.1,z,6,C3('#ffb060'),.42);}
    for(let k=0;k<14;k++){const z=z0+22+k*(z1-z0-30)/14;for(const s of [-1,1])if(k%2)P.add('lant2',cx+s*3.1,3.1,z);wires.push([cx-3.1,3.12,z,cx-3.1,3.12,z+(z1-z0-30)/14,.012],[cx+3.1,3.12,z,cx+3.1,3.12,z+(z1-z0-30)/14,.012]);}splat(cx,z0+17,16,C3('#ffb868'),.6);
    for(let x=x0+1.4;x<x1;x+=2.4)for(const z of [z0+.6,z1-.4])if(Math.abs(x-cx)>4||z<z0+2)P.add('tama',x,.16,z);for(let z=z0+1.8;z<z1;z+=2.4)for(const x of [x0+.4,x1-.4])P.add('tama',x,.16,z,PI/2);
    for(let k=0;k<54;k++){const x=rr(x0+3,x1-3),z=rr(z0+3,z1-4);if(Math.abs(x-cx)<6.5||(x>cx&&z>zm-2))continue;P.add(z<zm?pick(['cedar','green','cedar','maple']):pick(['ginkgo','maple','green']),x,.16,z,R()*6,rr(.8,1.15));if(R()<.4)P.add('fallen',x+rr(-1,1),.165,z,R()*6);}
    const px=(cx+x1)/2+2,pz=(zm+z1)/2+4;P.add('swing',px-5,.16,pz);P.add('slide',px+4,.16,pz-3,.6);for(const [a,b,r] of [[-9,-6,0],[-9,6,PI],[9,8,-1.57]])P.add('bench',px+a,.16,pz+b,r);for(const [a,b] of [[-8,0],[8,2],[0,-12]]){P.add('parklamp',px+a,.16,pz+b);splat(px+a,pz+b,10,C3('#ffe0b0'),.42);glow.push([px+a,3.85,pz+b,1.6,1,.8,.5,0]);}P.add('phone',x1-3,.16,z1-3,PI);P.add('bin',px-7,.16,pz-6);P.add('fire',px+1,.16,pz+7);flames.push([px+1,1.02,pz+7]);splat(px+1,pz+7,10,C3('#ff7a20'),.7);}
  function site(x0,x1,z0,z1){const cx=(x0+x1)/2,cz=(z0+z1)/2;P.add('steelframe',cx-4,.16,cz,0);buildings.push({x0:cx-16.5,x1:cx+8.5,z0:cz-9.5,z1:cz+10,h:28});P.add('crane',cx+17,.16,cz-4,2.4);buildings.push({x0:cx+15.8,x1:cx+18.2,z0:cz-5.2,z1:cz-2.8,h:62});glow.push([cx+17,68.8,cz-4,2.4,1,.05,.03,1]);
    for(let x=x0+1.8;x<x1;x+=3.6)for(const [z,r] of [[z0+.3,PI],[z1-.3,0]])P.add('hoard',x,.16,z,r);for(let z=z0+1.8;z<z1;z+=3.6)for(const [x,r] of [[x0+.3,-PI/2],[x1-.3,PI/2]])P.add('hoard',x,.16,z,r);
    for(let k=0;k<26;k++){const x=rr(x0+3,x1-3),z=k%2?rr(z0+3,z0+16):rr(z1-16,z1-3);P.add(pick(['cartons','crates','wcrate','lpg','tyre','truck','ubox','bag']),x,.16,z,R()*6);}for(const [a,b] of [[-22,-26],[20,28],[-14,30]]){const x=cx+a,z=cz+b;P.add('fire',x,.16,z);flames.push([x,1.02,z]);splat(x,z,12,C3('#ff7a20'),.75);P.add('stool',x+1,.16,z+.5,1);}
    for(const s of [-1,1]){splat(cx+s*14,cz+s*22,20,C3('#d8fff0'),.4);}}
  // ---------- street edge ----------
  const cross=(S,v,m)=>S.some(q=>Math.abs(v-q.p)<q.w+q.s+m),lamp=(x,z,dx,dz,hot)=>{const ry=Math.atan2(-dz,dx),r=hot?2:1.05,y=hot?8.6:5.66;P.add(hot?'lamp1':'lamp2',x,.16,z,ry);const c=hot?[.72,1,.9]:[1,.58,.22];glow.push([x+dx*r,y,z+dz*r,2.4,...c,0]);splat(x+dx*r,z+dz*r,17,C3().setRGB(...c),.34);};
  const run=(vert,s,X,F)=>{ // F(along, side, place(name, along offset, distance from kerb, yaw))
    for(const sd of [-1,1]){const k=s.p+sd*(s.w+.35);F(sd,(n,a,d=0,r=0,sc=1,c=null,y=.16)=>{const q=k+sd*d,yaw=(vert?(sd>0?-PI/2:PI/2):(sd>0?PI:0))+r;return vert?P.add(n,q,y,a,yaw,sc,c):P.add(n,a,y,q,yaw,sc,c);});}};
  const street=(vert,s,O,e)=>{const hot=vert&&s.p===0,wide=s.w>5;
    run(vert,s,O,(sd,put)=>{for(let a=-e;a<e;a+=2.6){if(cross(O,a,3))continue;const i=Math.round((a+e)/2.6);
        if(wide&&!cross(O,a,6)&&!(hot&&i%10===4)){if(i%5&&!(i%10===7))put('rail',a,.05);}
        if(hot){if(i%5===0)put(R()<.8?'ginkgo':'ginkgo2',a+1.3,.55,R()*6,rr(.82,1.02));if(i%5===0&&R()<.7)put('fallen',a+1.3+rr(-1,1),rr(-.6,1.2),R()*6);if(i%23===8)put('phone',a,.75,PI);if(i%31===12)put('bus',a,.3,0);if(i%17===6)for(let k=0;k<4;k++)put('bike',a+k*.55,.95,rr(-.12,.12),1,pick(['#8a1c22','#2a4a7a','#d8d8d0','#3a5a40','#c8a020']));if(i%19===3)put('ubox',a,.4);if(i%13===2)put('bin',a,.45);}
        else if(wide){if(i%4===0)put(pick(s.p>0?['bare','bare','ginkgo2']:['ginkgo','ginkgo2','bare']),a+1.3,.35,R()*6,rr(.75,.95));if(i%4===0&&R()<.5)put('fallen',a+1,rr(-.8,.8),R()*6);if(i%21===9)put('phone',a,.6,PI);if(i%16===6)for(let k=0;k<3;k++)put('bike',a+k*.6,.7,rr(-.15,.15),1,pick(['#8a1c22','#2a4a7a','#d8d8d0','#3a5a40']));if(i%25===5)put('planter',a,.4);}
        else{const q=R();if(q<.07)put('bike',a,.25,PI/2+rr(-.1,.1),1,pick(['#8a1c22','#2a4a7a','#d8d8d0','#4a4a4a']));else if(q<.11)put('bag',a,.3,R()*6);else if(q<.15)put('crates',a,.3,rr(-.2,.2));else if(q<.18)put('cartons',a,.35,R()*6);else if(q<.21)put('pot',a,.3);else if(q<.23)put('bin',a,.3);else if(q<.236){const l=P.L[put('fire',a,.45)];flames.push([l[1],1.02,l[3]]);splat(l[1],l[3],10,C3('#ff7a20'),.7);}else if(q<.25)put('bollard',a,.05);}
        if(R()<.05)put('drain',a,-.62,0,1,null,.02);if(R()<.045)put('litter',a,rr(-.8,.9),R()*6,1,null,R()<.5?.16:.0);}
      for(const q of O){for(const m of [-1,1]){const a=q.p+m*(q.w+q.s*.5);if(cross([],a,0))continue;if(wide&&q.w>3){/* signal heads come from traffic.js, which the cars obey */}if(R()<.5)put(pick(['s_noentry','s_sp40','s_stop','s_park']),q.p+m*(q.w+q.s+1.5),.1,PI/2*(sd*m>0?1:-1));}}});
    for(let a=-e+4;a<e;a+=17)if(!cross(O,a,4)&&R()<.8){const o=s.p+(R()<.5?-1:1)*(wide?rr(.4,s.w*.6):.6);vert?P.add('manhole',o,.0,a,R()*6):P.add('manhole',a,0,o,R()*6);}};
  for(const s of SX){street(true,s,SZ,396);const hot=s.p===0;for(let z=-396;z<405;z+=26){if(cross(SZ,z,1))continue;lamp(s.p-s.w-.5,z,1,0,hot);if(s.w>5&&!cross(SZ,z+13,1))lamp(s.p+s.w+.5,z+13,-1,0,hot);}}
  for(const s of SZ){street(false,s,SX,386);for(let x=-388;x<388;x+=30)if(!cross(SX,x,1))lamp(x,s.p-s.w-.5,0,1,false);}
  // utility poles on every side street, and the cables they carry
  const line=(vert,s,O,e,step)=>{const q=s.p+(s.w+.42),at=(o,a)=>vert?[q+o,a]:[a,q+o],W=(o,y0,a0,y1,a1,sag,r)=>{let p=null;for(let k=0;k<=8;k++){const t=k/8,y=y0+(y1-y0)*t-Math.sin(t*PI)*sag,c=at(o,a0+(a1-a0)*t);if(p)wires.push([p[0],p[1],p[2],c[0],y,c[1],r]);p=[c[0],y,c[1]];}};
    const PS=[];for(let a=-e;a<e;a+=step){let b=a;for(let i=0;i<9&&cross(O,b,.6);i++)b+=i%2?-(i+1)*2.2:(i+1)*2.2;if(!cross(O,b,.6))PS.push(b);}
    for(let k=0;k<PS.length;k++){const a=PS[k],nx=PS[k+1]??a,step=nx-a,[x,z]=at(0,a);P.add('pole'+[1,0,2][k%3],x,.16,z,vert?0:PI/2);if(step>1&&step<44){for(const o of [-.95,-.35,.35,.95])W(vert?o:o,11.3,a,11.3,a+step,.5,.011);for(const o of [-.95,.35,.95])W(o,10.3,a,10.3,a+step,.6,.012);W(-.1,7.35,a,7.35,a+step,.75,.034);W(.12,7.1,a,7.1,a+step,.95,.026);W(.02,6.75,a,6.75,a+step,.8,.045);W(-.14,6.5,a,6.5,a+step,1.1,.02);W(.2,6.35,a,6.45,a+step,.9,.03);
      for(let n=0;n<4;n++){const w=(R()<.5?-1:1),far=w<0?-(2*s.w+s.s+.85):s.s-.1,b=a+rr(-11,11),y=rr(5,8.5),y0=rr(6.6,8.1);let p=null;for(let i=0;i<=6;i++){const t=i/6,c=at(far*t,a+(b-a)*t),yy=y0+(y-y0)*t-Math.sin(t*PI)*rr(.4,.5);if(p)wires.push([...p,c[0],yy,c[1],.013]);p=[c[0],yy,c[1]];}}}}};
  for(const s of SX)if(s.w<5)line(true,s,SZ,388,26);for(const s of SZ)if(s.w<5)line(false,s,SX,384,27);
  // ---------- the railway along the north edge, the expressway down the west ----------
  const RZ=-400,XX=-392,trains=[],cars=[];for(let x=-1200;x<1200;x+=20){P.add('rdeck',x,0,RZ);if(!SX.some(q=>Math.abs(x+10-q.p)<q.w+.8))P.add('rpier',x+10,0,RZ,PI/2);if((x/20)%2===0)P.add('rgantry',x,7.5,RZ,PI/2);if(Math.abs(x)<400&&(x/20)%4===0)splat(x,RZ,9,C3('#d8fff0'),.25);}buildings.push({x0:-430,x1:430,z0:RZ-4.9,z1:RZ+4.9,h:8.6,y0:6.2});
  for(let k=0;k<2;k++)for(let i=0;i<8;i++)trains.push({id:P.add(i===0||i===7?'train0':'train1',0,-50,0),k,i});
  for(let z=-1188;z<1200;z+=24)if(Math.abs(z-RZ)>1){P.add('xdeck',XX,0,z);if(!cross(SZ,z+12,1)||Math.abs(z)>420)P.add('xpier',XX,0,z+12);if(Math.abs(z)<410)splat(XX,z,14,C3('#ff9a40'),.16);glow.push([XX+3.5,21.7,z,2.2,1,.6,.25,0],[XX-3.5,21.7,z,2.2,1,.6,.25,0]);}buildings.push({x0:XX-5.6,x1:XX+5.6,z0:-440,z1:440,h:14.2,y0:12});
  const CC=['#e8e8e4','#9aa0a6','#1c1e22','#5b1418','#28324a','#e8a712'];for(let i=0;i<26;i++){const d=i%2?1:-1;cars.push({id:P.add('xcar',0,-50,0,0,1,pick(CC)),d,x:XX+d*(R()<.5?1.6:3.9),o:rr(-440,440),v:rr(15,22)});}
  // ---------- the rest of Tokyo ----------
  farCity(city,glow,RZ,XX);const tower=latticeTower(-26,-930,300);scene.add(tower);glow.push([-26,303,-930,7,1,.08,.04,1],[-26,196,-930,5,1,.08,.04,1]);
  // ---------- build ----------
  const A=city.build(box,cm);A.castShadow=A.receiveShadow=true;A.name='city';scene.add(A);const SM=sign.build(box,signMaterial(AT.tex));SM.name='signs';scene.add(SM);
  const mm=lit(new T.MeshStandardMaterial({roughness:.6,metalness:.1}),{k:2.4});const pv=mm.onBeforeCompile;mm.onBeforeCompile=(s,r)=>{pv(s,r);s.vertexShader='attribute vec3 aC;varying vec3 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC;');s.fragmentShader='varying vec3 vC;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=vC;');};mm.customProgramCacheKey=()=>'metal';
  const MM=metal.build(box,mm);MM.castShadow=true;MM.name='metal';scene.add(MM);scene.add(shopMesh(SL,shopM.m));scene.add(wireMesh(wires));const mist=airMist(flames);scene.add(mist.mesh);const B=P.build(scene);
  console.info('city',{buildings:buildings.length,boxes:A.count,metal:MM.count,signs:SM.count,shops:SL.length,props:P.count,wires:wires.length,atlas:AT.used,helipads:helipads.length});
  return{shops:SL,slab,box,glow,city:A,signs:SM,props:P,batch:B,helipads,update(dt,t){P.update(U.eye.value);
    for(const q of trains){const d=q.k?1:-1,x=((t*17+q.k*420+(q.k?0:150))%1700-850)*d-d*q.i*19.9;P.move(q.id,x,7.6,RZ+d*1.9,q.i===7?(d>0?PI/2:-PI/2):(d>0?-PI/2:PI/2));}
    for(const c of cars){c.o+=c.v*c.d*dt;if(c.o*c.d>620)c.o=-620*c.d;P.move(c.id,c.x,13.24,c.o,c.d>0?PI:0);}P.poke(trains,cars);mist.update();}};
}
// Blocks to the horizon on a loose street grid, denser and lower with distance, with light in the streets between them
const GL=r=>Math.min(40,Math.exp(r*.0034)*1.1);                // the haze takes most of it back
function farCity(city,glow,RZ,XX){const S=46,ok=(x,z)=>(Math.abs(x)>411||Math.abs(z)>424)&&Math.abs(z-RZ)>13&&Math.abs(x-XX)>14;
  for(let i=-33;i<=33;i++)for(let j=-33;j<=33;j++){const cx=i*S,cz=j*S,r=Math.hypot(cx,cz);if(r>1500||(Math.abs(cx)<405&&Math.abs(cz)<420))continue;const cl=Math.hypot(cx+900,cz+500)<300?1:Math.hypot(cx-1000,cz-300)<210?.8:Math.hypot(cx-620,cz+760)<170?.6:0,n=r<900?(R()<.55?4:2):R()<.6?2:1,ax=n>1?2:1,az=n>2?2:1;
    for(let a=0;a<ax;a++)for(let b=0;b<az;b++){const w=(S-9)/ax,d=(S-9)/az,x=cx+(a-(ax-1)/2)*w,z=cz+(b-(az-1)/2)*d;if(!ok(x,z)||R()<.04)continue;const h=cl&&R()<.5?rr(70,190)*cl:R()<.07?rr(38,64):Math.pow(R(),1.6)*24+8,ly=h>70?pick([0,4,5,7,8]):pick([1,2,3,6,7,0,4]),k=R(),t=pick(k<.5?TILE:TINT),W=w*rr(.72,.97),D=d*rr(.72,.97);
      city.add(x,0,z,W,h,D,0,{aI:[ly,R(),1,rr(.35,.65)],aT:[t.r,t.g,t.b,h>70?0:k<.5?1:k<.8?2:4]});if(r<760&&h<70){city.add(x+rr(-.2,.2)*W,h,z+rr(-.2,.2)*D,rr(2.5,5),rr(2,4),rr(2.5,5),0,{aI:[10,R(),1,0],aT:[t.r*.9,t.g*.9,t.b*.9,0]});}if(h>58)glow.push([x+W/2,h+1,z+D/2,4,1,.06,.03,1]);}
    // lamps and signs where the streets meet: the far glitter
    if(r<1350){const q=R(),c=(q<.55?[1,.62,.3]:q<.8?[.75,1,.92]:q<.88?[1,.2,.25]:q<.95?[.3,.8,1]:[.3,1,.5]).map(v=>v*GL(r));glow.push([cx+S/2,R()<.7?13:rr(13,22),cz+rr(-S/2,S/2),rr(4,9),...c,0]);if(R()<.8)glow.push([cx+rr(-S/2,S/2),13,cz+S/2,rr(4,8),GL(r),.66*GL(r),.34*GL(r),0]);}}}
