// THE CANYON (owner, 29 Dec 2026, game/ref/city A, C, D, E): towers of 45 to 100 storeys along the streets one flies in, low old houses at their feet.
// Not true to Tokyo on purpose. sites() works on the plan before anything is built (geo.js); dress() hangs the real things on a tower (tokyo.js).
import {K} from './kit.js';
const RND=s=>{s=s*2654435761|0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
// clear lines to the Tower: from DUSTY's yard, and up the avenue south of it. No tower of the canyon stands in them
const SIGHT=[[671,-529],[-887,1365]];
const MAIN={trunk:3,primary:3,secondary:2,tertiary:1};
// G: the plan with b, roads, rails, areas, landmarks, H. KEEP: places of the missions. OWN: houses with a mesh of their own
export function sites(G,KEEP,OWN){const RES=4,W=Math.ceil((G.X1-G.X0)/RES),D=Math.ceil((G.Z1-G.Z0)/RES),oc=new Uint8Array(W*D),r=RND(1989),rr=(a,b)=>a+r()*(b-a),ix=x=>Math.floor((x-G.X0)/RES),iz=z=>Math.floor((z-G.Z0)/RES);
  const cap=(ax,az,bx,bz,R)=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1;for(let j=Math.max(0,iz(Math.min(az,bz)-R));j<=Math.min(D-1,iz(Math.max(az,bz)+R));j++)for(let i=Math.max(0,ix(Math.min(ax,bx)-R));i<=Math.min(W-1,ix(Math.max(ax,bx)+R));i++){const x=G.X0+(i+.5)*RES,z=G.Z0+(j+.5)*RES,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));if((ax+dx*t-x)**2+(az+dz*t-z)**2<R*R)oc[j*W+i]=9;}};
  const inP=(P,x,z)=>{let c=false;for(let i=0,j=P.length-2;i<P.length;j=i,i+=2)if(P[i+1]>z!==P[j+1]>z&&x<(P[j]-P[i])*(z-P[i+1])/(P[j+1]-P[i+1])+P[i])c=!c;return c;},fill=(P,v)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<P.length;i+=2){a=Math.min(a,P[i]);b=Math.max(b,P[i]);c=Math.min(c,P[i+1]);d=Math.max(d,P[i+1]);}for(let j=Math.max(0,iz(c));j<=Math.min(D-1,iz(d));j++)for(let i=Math.max(0,ix(a));i<=Math.min(W-1,ix(b));i++)if(inP(P,G.X0+(i+.5)*RES,G.Z0+(j+.5)*RES))oc[j*W+i]=v;};
  for(const a of G.areas)fill(a.p,9);for(const q of [G.H.yard,G.H.market])if(q)fill(q.flat(),9);
  for(const q of G.rails)for(let i=0;i+3<q.p.length;i+=2)cap(q.p[i],q.p[i+1],q.p[i+2],q.p[i+3],q.c==='monorail'?7:11);
  for(const q of G.roads)for(let i=0;i+3<q.p.length;i+=2)cap(q.p[i],q.p[i+1],q.p[i+2],q.p[i+3],q.w+(q.c==='motorway'?5:MAIN[q.c]?3.6:.6));
  for(const [n,x,z] of G.landmarks)cap(x,z,x,z,n==='TOWER'?130:46);for(const [x,z,q] of KEEP)cap(x,z,x,z,q);
  const safe=B=>!!B.name||OWN.has(B.i)||B.i===8706||B.k===5||B.k===6||B.k===8||B.k===9||KEEP.some(q=>(B.cx-q[0])**2+(B.cz-q[1])**2<q[2]*q[2]);for(const B of G.b)if(safe(B)){fill(B.p,9);cap(B.cx,B.cz,B.cx,B.cz,4);}
  const free=(x,z)=>{const i=ix(x),j=iz(z);return i>0&&j>0&&i<W-1&&j<D-1&&!oc[j*W+i];};
  // houses by block, to find what a tower stands on
  const C=80,cells=new Map();for(const B of G.b)for(let i=Math.floor(B.x0/C);i<=Math.floor(B.x1/C);i++)for(let j=Math.floor(B.z0/C);j<=Math.floor(B.z1/C);j++){const k=i*4096+j;(cells.get(k)||cells.set(k,[]).get(k)).push(B);}
  const T=[];for(const q of G.roads.filter(q=>!q.br&&MAIN[q.c]&&q.w>=5).sort((a,b)=>MAIN[b.c]-MAIN[a.c]||b.w-a.w)){const main=MAIN[q.c];
    for(const sd of [-1,1]){let gap=rr(0,16);for(let j=0;j+3<q.p.length;j+=2){const ax=q.p[j],az=q.p[j+1],L=Math.hypot(q.p[j+2]-ax,q.p[j+3]-az),dx=(q.p[j+2]-ax)/(L||1),dz=(q.p[j+3]-az)/(L||1),nx=-dz*sd,nz=dx*sd;let s=gap;
        while(s<L-6){let hit=null;const w0=rr(30,47),d0=rr(27,38),o=q.w+4.4;for(const f of [1,.84,.7]){const w=w0*f,d=d0*Math.max(.8,f);let ok=true;for(let a=0;ok&&a<=1;a+=.125)for(let b=0;b<=1;b+=.167)if(!free(ax+dx*(s+a*w)+nx*(o+.8+b*(d-.8)),az+dz*(s+a*w)+nz*(o+.8+b*(d-.8)))){ok=false;break;}if(ok){hit=[w,d];break;}}
          if(!hit){s+=5;continue;}const [w,d]=hit,at=(a,b)=>[ax+dx*(s+a)+nx*(o+b),az+dz*(s+a)+nz*(o+b)],P=[...at(0,0),...at(w,0),...at(w,d),...at(0,d)],[cx,cz]=at(w/2,d/2);fill(P,8);cap(cx,cz,cx,cz,Math.min(w,d)*.55);
          // slim and very high along the avenues, lower towers on the lesser streets; every sixth is only twenty storeys, so that the skyline has teeth
          const t=r(),h=t<.16?rr(70,115):Math.min(8.6*Math.min(w,d),main===3?rr(175,335):main===2?rr(140,270):rr(110,200));
          if(!SIGHT.some(([x,z])=>{const X=-846-x,Z=622-z,L=Math.hypot(X,Z),t=((cx-x)*X+(cz-z)*Z)/L;return t>10&&t<L&&Math.abs((cx-x)*Z-(cz-z)*X)/L<13+Math.hypot(w,d)/2;})){const q2=RND(Math.round(cx*7+cz*13)),e=Math.atan2(dx,dz)-Math.atan2(-846-cx,622-cz),far=Math.hypot(-846-cx,622-cz),aim=Math.min(Math.abs(Math.sin(e)),1)<.16&&far<2600,k=q2();T.push({p:P,h:Math.round(aim&&t>=.16?Math.max(h,Math.min(7*Math.min(w,d),160+q2()*110)):h),cx,cz,w,d,gl:aim?k<.9:k<.5});}s+=w+(r()<.35?rr(5,10):rr(16,main===3?40:62));}
        gap=Math.max(0,s-L);}}}
  // a tower takes the place, and the number, of the largest house under it; the others are gone
  let gone=0;const taken=new Set();for(const t of T){const P=t.p,L=[];let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<8;i+=2){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);z0=Math.min(z0,P[i+1]);z1=Math.max(z1,P[i+1]);}
    const seen=new Set();for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++)for(const B of cells.get(i*4096+j)||[]){if(seen.has(B)||taken.has(B.i)||B.dead||B.x1<x0||B.x0>x1||B.z1<z0||B.z0>z1)continue;seen.add(B);let n=0,m=0;for(let a=0;a<=6;a++)for(let b=0;b<=6;b++){const x=B.x0+(B.x1-B.x0)*a/6,z=B.z0+(B.z1-B.z0)*b/6;if(inP(B.p,x,z)){m++;if(inP(P,x,z))n++;}}for(let k=0;k<8&&!n;k+=2)if(inP(B.p,P[k]*.97+t.cx*.03,P[k+1]*.97+t.cz*.03))n=1;if(n)L.push(B);}
    L.sort((a,b)=>b.a-a.a);t.on=L;}
  const spare=[];for(const t of T){const B=t.on.find(b=>!taken.has(b.i)&&!b.dead);for(const b of t.on)if(!taken.has(b.i)&&b!==B&&!b.dead){b.dead=1;gone++;}if(!B){spare.push(t);continue;}taken.add(B.i);const q=t.p,xs=[q[0],q[2],q[4],q[6]],zs=[q[1],q[3],q[5],q[7]];let a=0;for(let i=0,j=6;i<8;j=i,i+=2)a+=q[j]*q[i+1]-q[i]*q[j+1];
    let p=q;if(a>0)p=[q[0],q[1],q[6],q[7],q[4],q[5],q[2],q[3]];   // the plan runs one way round
    Object.assign(B,{p:new Float32Array(p),e:new Uint8Array(a>0?[2,1,2,4]:[4,2,1,2]),h:t.h,k:1,gz:B.gz,name:'',tw:1,gl:t.gl,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),cx:t.cx,cz:t.cz,a:t.w*t.d});}
  // the rest of the city is low and old: two to four storeys, here and there one of six or eight
  for(const B of G.b){if(B.tw||B.dead||safe(B)||B.h<9||B.k===2&&B.h>58)continue;const q=RND(B.i+99),a=q(),big=B.a>900;B.h=Math.min(B.h,Math.round((big?14+a*16:a<.62?6.4+q()*3.4:a<.90?10+q()*6:17+q()*11)*10)/10);if(B.a<140&&B.h<9&&!B.gz&&Math.max(...B.e)<4&&q()<.45)B.k=4;}
  return{towers:taken.size,lost:spare.length,gone};}

// ---------- what hangs on a tower: piers, ledges, shafts, ducts, coolers on brackets, red eyes, signs as tall as houses ----------
const TINT={concrete:[118,120,118],brown:[74,58,46],tile:[150,140,124],dark:[44,48,52],glass:[38,46,58]};
export const STYLES=[['punch','concrete',1],['bronze','brown',3],['ribbon','tile',2],['curtain','dark',3],['grid','concrete',1],['ribs','tile',4],['curtain','glass',6]];   // the last: dark blue glass from the pavement to the roof (owner, ref/city J)
export function dress(D,c,{sign,lamp,lights,AT}){const r=RND(D.seed*5+3),rr=(a,b)=>a+r()*(b-a),pick=a=>a[r()*a.length|0],S=c.S,st=D.style,skin=TINT[STYLES[st][1]].map(v=>v*rr(.85,1.12)),dk=skin.map(v=>v*.62),steel=[96,100,100],h=D.h,n=D.E.length,P=D.P,gf=D.gf,fh=D.fh;
  const red=(x,y,z,s=.7)=>{S.cyl(x,y,z,.42,.55,.42,0,[255,6,5],250);lamp(x,y+.4,z,s,[1,.02,.01],1.5,1);};
  const bands=[];for(let f=18+(r()*8|0);f<D.nf-9;f+=20+(r()*9|0))bands.push(gf+f*fh);   // floors for machines: a dark belt between two ledges
  for(let i=0;i<n;i++){const k=(i+1)%n,x0=P[i*2],z0=P[i*2+1],dx=P[k*2]-x0,dz=P[k*2+1]-z0,L=Math.hypot(dx,dz);if(L<6)continue;const tx=dx/L,tz=dz/L,nx=-tz,nz=tx,ry=Math.atan2(-tz,tx),at=(o,d)=>[x0+tx*o+nx*d,z0+tz*o+nz*d],front=D.E[i]>=4,back=D.E[i]===1,box=(o,y,d,w,hh,t,col,m=0)=>{const [x,z]=at(o,d);S.box(x,y,z,w,hh,t,ry,col,m);},cyl=(o,y,d,w,hh,col,m=0)=>{const [x,z]=at(o,d);S.cyl(x,y,z,w,hh,w,ry,col,m);};
    // the corners: wide blind shafts, or slim columns
    const cw=st===2?rr(4,5.5):st===0||st===4?rr(2.4,3.6):st===6?.45:1.1,cd=st===2?1.0:st===6?.16:.55;for(const s of [0,1])box(s?L-cw/2:cw/2,0,cd/2,cw,h+(st===2?2.2:.6),cd,skin);
    if(cw>1.5)for(const s of [0,1])for(let y=gf+fh*4;y<h-6;y+=fh*rr(3.8,4.2))box(s?L-cw/2:cw/2,y,cd+.02,cw,.10,.08,dk);   // joints of the cast panels
    if(cw>1.5&&D.E[i]!==1&&r()<.55){const s=r()<.5?cw*.5:L-cw*.5,k=r()<.7?[196,232,214]:[240,206,150];for(let y=gf*2+fh;y<h-fh*2;y+=fh*2){const on=r();box(s,y+.7,cd+.01,.62,1.25,.06,on<.62?k:[26,30,34],on<.62?200+(on*6|0):0);box(s,y+.55,cd+.05,.85,.12,.16,dk);}}   // the lit stairs behind the shaft
    // the piers between the bays run from the pavement to the roof
    if(st===1||st===5||st===3){const m=Math.max(3,Math.round((L-cw*2)/(st===3?6:3)));for(let j=1;j<m;j++)box(cw+(L-cw*2)*j/m,gf*.9,.2,st===5?.75:.34,h-gf*.9-.5,st===5?.8:.46,st===3?steel:skin);}
    else if(st===6){const m=Math.max(2,Math.round(L/6));for(let j=1;j<m;j++)box(L*j/m,gf*2,.13,.13,h-gf*2-.5,.26,[52,60,70]);}
    else{const m=Math.max(1,Math.round((L-cw*2)/11));for(let j=1;j<m;j++)box(cw+(L-cw*2)*j/m,gf,.17,1.1,h-gf,.34,skin);}
    // ledges
    if(st!==6)for(let y=gf+fh*2,f=2;y<h-fh*2;y+=fh*(st===2?3:6),f++)box(L/2,y-.14,.28,L-.1,st===2?.22:.34,st===2?.5:.62,f%3?dk:skin);
    for(const y of bands){box(L/2,y,.13,L-cw*2,fh*1.7,.22,[30,32,34],K.louvre);box(L/2,y+fh*1.7,.45,L+.6,.5,1.1,skin);box(L/2,y-.45,.45,L+.6,.45,1.1,skin);}
    // the foot: two storeys of stone, a cornice, a canopy with light under it
    box(L/2,gf*2-.1,.55,L+1,.55,1.2,skin);for(let j=0,m=Math.max(2,Math.round(L/7));j<=m;j++)box(L*j/m,0,.35,.8,gf*2,.75,dk);
    if(front){box(L/2,gf-.35,1.7,7.5,.28,3.4,[70,72,72]);box(L/2,gf-.42,1.9,6.6,.06,.5,[255,236,196],222);const [x,z]=at(L/2,3);lights.add(x,z,13,[1,.86,.6],.62,3);lamp(x,gf-.5,z,.3,[1,.86,.6],1);for(const s of [-1,1])box(L/2+s*3.4,0,3.1,.32,gf-.35,.32,steel);}
    // ducts and flues, thick as a man is tall, held by collars; they run up the sides and the back
    if(!front&&st!==6){const m=back?2+(r()*3|0):r()<.75?1+(r()*2|0):0;for(let j=0;j<m;j++){const o=rr(cw+1.5,L-cw-1.5),w=rr(.7,1.7),y0=r()<.6?0:gf*2+rr(2,30),y1=r()<.6?h+rr(1,4):Math.min(h,y0+rr(40,120)),round=r()<.6,col=pick([[128,132,130],[104,108,110],[120,98,80],[96,104,100]]);if(round)cyl(o,y0,w/2+.6,w,y1-y0,col);else box(o,y0,w*.35+.5,w,y1-y0,w*.7,col,K.panel);for(let y=y0+5;y<y1-2;y+=rr(8,11))box(o,y,w*.35+.45,w*1.28,.28,w*.7+.7,[70,72,72]);if(round&&y0>2){box(o,y0-w*.5,.8,w,w*.9,1.9,col);}}
      // coolers on steel brackets, with a gangway and a rail, in the height one flies in
      for(let y=gf*2+rr(3,9);y<Math.min(h-8,125);y+=rr(9,24)){const o=rr(cw+4,L-cw-4),w=rr(3.5,8);box(o,y,.95,w,.12,1.9,[78,80,78],K.mesh);box(o,y+1.02,1.88,w,.06,.06,steel);for(const s of [-.5,0,.5])box(o+s*(w-.1),y-.7,.8,.1,1.75,.1,steel);let a=-w/2+.6;while(a<w/2-.5){const q=rr(.8,1.7);box(o+a+q/2,y+.12,.8,q,rr(.8,1.5),.8,pick([[176,178,170],[150,154,150],[190,184,166]]),K.louvre);a+=q+.25;}if(r()<.3){const [x,z]=at(o,2.1);S.box(x,y+2.1,z,.5,.1,.14,ry,[214,255,236],222);lamp(x,y+2.1,z,.16,[.8,1,.92],.9);lights.add(x,z,7,[.8,1,.92],.25,y);}}
      if(r()<.55){const o=r()<.5?cw+1.2:L-cw-1.2,y1=Math.min(h-3,rr(60,150));for(let y=gf*2;y<y1;y+=fh)box(o,y,.75,2.1,.08,1.4,steel,K.mesh);box(o-1,gf*2,1.4,.07,y1-gf*2,.07,steel);box(o+1,gf*2,1.4,.07,y1-gf*2,.07,steel);}}
    // red eyes on arms half way up, and on the ledges
    for(const y of [h*.5,...(h>200?[h*.75]:[])])for(const s of [0,1]){const o=s?L-.3:.3;box(o,y,1.1,.12,.12,1.6,steel);const [x,z]=at(o,1.8);red(x,y+.12,z,.62);}
    // the big upright signs at the edge of the front, and long tubes along the wall
    if(D.E[i]>=2){const m=st===6?(front&&r()<.7?1:0):front?(r()<.8?1:0)+(r()<.55?1:0):r()<.45?1:0;for(let j=0;j<m;j++){const e=(j+(D.seed&1))&1,o=e?L-1.2:1.2;let y=gf*2+rr(3,14),y1=st===6?Math.min(44,y+rr(12,30)):Math.min(h-12,y+rr(24,70));while(y<y1){const l=pick(r()<.62?AT.rects.tv:AT.rects.v),tube=AT.rects.tv.includes(l),w=Math.min(4.6,rr(2.3,3.7)),sh=Math.min(26,w/l.a);if(y+sh>h-6)break;const w1=sh*l.a,[x,z]=at(o,cd+.7+w1/2);sign(c,x,y,z,w1,sh,tube?.10:.5,ry+Math.PI/2,l,tube?8.5:1.9,tube&&r()<.1?-r():r());const [bx,bz]=at(o,cd+.35);S.box(bx,y-.4,bz,.3,sh+.8,.5,ry,[40,42,44]);for(const q of [.12,.5,.88])box(o,y+sh*q,cd+.6+w1/2,.09,.09,w1+1.2,steel);const [lx,lz]=at(o,6);lights.add(lx,lz,17,l.c,.30,y+sh/2);y+=sh+rr(2,9);}}
      if(front&&r()<(st===6?.28:.62)){const l=pick(AT.rects.th),w=Math.min(L*.62,rr(11,20)),sh=w/l.a,y=h+1.2,[x,z]=at(L/2,-.6);sign(c,x,y,z,w,sh,.12,ry,l,9,r());for(const s of [-.42,-.14,.14,.42])box(L/2+w*s,h-1.2,-1.1,.16,sh+2.8,.16,steel);box(L/2,y-.35,-.85,w,.16,.16,steel);box(L/2,y+sh+.1,-.85,w,.16,.16,steel);lights.add(x,z,20,l.c,.5,h,1);D.top=Math.max(D.top||0,y+sh);}}}
  // the roof: runs of pipes that bend round the plant, tanks, a mast
  const W=(a,b)=>[a*D.ux-b*D.uz,a*D.uz+b*D.ux],cu=(D.u0+D.u1)/2,cv=(D.v0+D.v1)/2,su=D.u1-D.u0,sv=D.v1-D.v0,y=h-D.par,ry=Math.atan2(-D.uz,D.ux),B=(a,b,yy,w,hh,d,col,m=0)=>{const [x,z]=W(cu+a,cv+b);S.box(x,yy,z,w,hh,d,ry,col,m);},pc=pick([[150,154,152],[120,126,126],[134,122,104]]);
  const cx=su*rr(-.12,.12),cy=sv*rr(-.1,.1),w1=su*.42,d1=sv*.36,e1=rr(5,8);B(cx,cy,y,w1,e1,d1,skin);B(cx,cy,y+e1,w1+.8,.4,d1+.8,dk);B(cx*.8,cy,y+e1+.4,w1*.55,rr(3,6),d1*.6,[88,92,92],K.louvre);
  for(let j=0;j<5;j++){const o=j*.78,a0=-su*.42+o,b0=-sv*.40+o,l1=su*rr(.66,.8)-o*2,l2=sv*.70-o*2,yy=y+.6+(j%2)*.25;B(a0+l1/2,b0,yy,l1,.44,.44,pc);B(a0,b0+l2/2,yy,.44,.44,l2,pc);B(a0+l1,b0+l2*.3,yy,.44,.44,l2*.6,pc);B(a0+l1,b0+l2*.6,yy,.62,rr(1,2.4),.62,pc);}
  for(let j=0;j<3;j++){const [x,z]=W(cu+su*.36,cv+sv*(-.28+j*.26));S.cyl(x,y+.4,z,3,2.6,3,ry,[126,130,126]);S.cyl(x,y+3,z,2.4,.5,2.4,ry,[110,116,114],K.fan);}
  {const [x,z]=W(cu+cx*.8,cv+cy),m=rr(10,26);S.box(x,y+e1+3,z,.5,m,.5,ry,[150,60,50],K.lattice);red(x,y+e1+3+m,z,.8);D.top=Math.max(D.top||0,h+4);}
  for(let i=0;i<n;i++){const [x,z]=[P[i*2]+(W(cu,cv)[0]-P[i*2])*.03,P[i*2+1]+(W(cu,cv)[1]-P[i*2+1])*.03];red(x,h+.6,z,.8);}}
