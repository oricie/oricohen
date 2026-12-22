// The fabric of central Tokyo, November 1989, on its true plan (geo.js). This file decides what every building is and puts the parts together:
// facade.js walls and roofs, kit.js solids, plan.js streets and ground, near.js what is only made around the camera.
import * as T from 'three';import {fillPlots} from './infill.js';import {U,buildings} from './world.js';import {signAtlas,signMaterial,SHOPS} from './signs.js';import {shopMaterial} from './shops.js';
import {BI,uh,slots,TRADE,Walls,Roofs,ROOF,wallMaterial,wallDepth,roofMaterial,tokyoTextures} from './facade.js';import {Solids,K,cut,solidMaterial,solidDepth,lampPoints} from './kit.js';import {Lights} from './lightmap.js';
import {buildPlan} from './plan.js';import {Near} from './near.js';
export const rng=s=>{s=s*2654435761|0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
const hex=a=>a.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
// glazed tile, sprayed mortar, stone, metal: what the city was faced with between 1955 and 1989
const TILE=hex(['#e9e0cc','#d9c39c','#c08f62','#8c5336','#6b3a28','#b9a583','#f0ede4','#a3a692','#7a7f6a','#5a4336','#caa87a','#9b6a4c','#c4c9c4','#8397a0','#d6b48a','#b06f4a','#e2d2ad','#74503c','#4c4a48','#d8d9d2']);
const MORTAR=hex(['#e4dcc6','#d6c7a6','#cfd0c6','#dcb996','#b9bdb8','#ece7d9','#c6a98a','#a7ad9c','#d9cfb8','#b7a48c','#c2b7a6','#9fa5a4','#e0c9a0','#cdb8a0']);
const STONE=hex(['#cfc8b8','#b8b0a2','#a39a8c','#d9d3c4','#8f8a80','#c0a892','#7d6f64']);
const METAL=hex(['#c3c7c8','#9da3a6','#d9dad6','#b59a6a','#7e868a','#e6e4dc','#8a7a64','#a9b4b8']);
const ACCENT=hex(['#2f5f86','#b5532c','#3f6b52','#7a2f2c','#c49a3a','#4a5258','#8a9ba0','#d8cdb4','#28405a','#6b4a34','#a8b7b0','#e0dccf']);
const DARKP=hex(['#1f2a30','#2a2018','#23302c','#1a1f28','#3a2a1c','#2c3a44']);
const SHEET=hex(['#5a7f8c','#8a4a34','#4e6b52','#9aa09c','#b8b29c','#6a5a48','#4a5a6e']);
const KAWARA=hex(['#5a6066','#4a5056','#6a5a50','#3f5a6a','#7a4632','#4c5a4e','#585858','#6a7074']);
const RT={gravel:hex(['#a8a296','#b8ae9c','#8f8d84']),green:hex(['#5a9a70','#72ae84','#4a8c74','#86b494']),sheet:hex(['#76797c','#8a8d8c','#65686c','#908a80']),slab:hex(['#c0baa8','#aca69a','#ccc2ae']),silver:hex(['#c4c8c8','#b0b6b8']),red:hex(['#a8604a','#9a5442','#bc7c62'])};
// name: bay, storey, skins, tints, second tints, room set, variants, extras in some bays, share, lights lo hi
const S={
  punch:[3,3.4,[1,1,2,4],TILE,STONE,0,1,['punch2','glassblock'],.05,.45,.8],punch2:[3,3.3,[1,2,1],TILE,STONE,0,1,['punch','slit'],.06,.4,.75],ribbon:[3,3.5,[1,1,0,2],TILE,METAL,0,1,['glassblock','entry'],.05,.5,.9],ribbonfin:[3,3.6,[1,0,3],TILE,METAL,0,1,['glassblock'],.04,.55,.9],
  grid:[3.2,3.5,[3,2,1],MORTAR,STONE,0,1,['slit'],.03,.5,.85],fins:[3,3.7,[0,0,4],METAL,DARKP,0,1,null,0,.55,.9],curtain:[3,3.7,[0],METAL,DARKP,0,1,null,0,.55,.92],bronze:[3,3.7,[0],METAL,DARKP,0,1,null,0,.5,.9],silver:[3,3.7,[0],METAL,DARKP,0,1,null,0,.45,.85],
  capsule:[3,3.4,[0],METAL,STONE,0,1,['louvre'],.05,.45,.8],slit:[3.2,3.4,[1,4,3],TILE,STONE,0,1,['glassblock'],.05,.45,.8],arch:[3,3.5,[2,1],MORTAR,STONE,1,1,['punch2'],.05,.5,.85],zakkyo:[3,3.2,[2,1,2],MORTAR,STONE,1,2,['punch2','glassblock'],.08,.5,.9],zakkyo2:[3,3.2,[1,2],TILE,STONE,1,1,['zakkyo','glassblock'],.1,.55,.95],
  spandrel:[3,3.5,[0,1],METAL,ACCENT,0,1,['louvre'],.05,.5,.88],stonewin:[3.4,3.7,[4,4,1],STONE,STONE,0,1,null,0,.45,.8],screen:[3,3.8,[0,4],METAL,STONE,0,1,null,0,.6,.9],ribs:[3,3.8,[4,0],STONE,STONE,0,1,null,0,.6,.9],hotel:[3.4,3.1,[1,2,4],TILE,STONE,12,1,null,0,.4,.65],
  balc:[3.6,2.9,[1,1,2],TILE,MORTAR,4,2,['corridor'],0,.4,.65],balcsteel:[3.6,2.9,[2,1],MORTAR,MORTAR,4,2,null,0,.4,.65],balcsmoke:[3.6,2.9,[1,1],TILE,MORTAR,4,1,null,0,.4,.65],bay:[3,2.9,[1,2],TILE,STONE,4,1,['smallwin'],.12,.35,.6],
  mortar:[3.2,2.9,[2],MORTAR,STONE,4,1,['smallwin'],.25,.35,.6],boards:[3,2.8,[0],hex(['#c8a888','#e0d0b8','#a88868']),STONE,4,1,['mortar'],.2,.3,.6],sheet:[3,2.9,[0,5],SHEET,STONE,4,1,['smallwin'],.25,.3,.55],shed:[4,5,[5],SHEET,METAL,14,1,null,0,.5,.8]};
const BYKIND=[['punch','punch','punch2','ribbon','zakkyo','zakkyo','zakkyo2','zakkyo2','arch','slit','spandrel','capsule','curtain','grid','ribbon'],['punch','punch2','punch2','ribbon','ribbon','ribbonfin','grid','fins','spandrel','slit','stonewin','zakkyo','punch','capsule'],['curtain','bronze','silver','ribbonfin','fins','capsule','grid','curtain','bronze'],['balc','balc','balcsteel','balcsteel','balcsmoke','bay'],['mortar','mortar','boards','sheet','bay'],['boards'],['shed'],['hotel','hotel','punch2'],['capsule'],['screen','ribs','screen','stonewin']];
const inP=(P,x,z)=>{let c=false;for(let i=0,j=P.length-2;i<P.length;j=i,i+=2)if(P[i+1]>z!==P[j+1]>z&&x<(P[j]-P[i])*(z-P[i+1])/(P[j+1]-P[i+1])+P[i])c=!c;return c;};
export const inPoly=inP;
// keep the part of a polygon with n.p <= c; the new side gets the given code
const clip=(P,E,nx,nz,c,code)=>{const n=P.length/2,Q=[],F=[];for(let i=0;i<n;i++){const j=(i+1)%n,a=nx*P[i*2]+nz*P[i*2+1]-c,b=nx*P[j*2]+nz*P[j*2+1]-c;if(a<=0){Q.push(P[i*2],P[i*2+1]);F.push(b<=0?E[i]:E[i]);}if(a<=0!==b<=0){const t=a/(a-b);Q.push(P[i*2]+(P[j*2]-P[i*2])*t,P[i*2+1]+(P[j*2+1]-P[i*2+1])*t);F.push(a<=0?code:E[i]);}}return[Q,F];};
const area=P=>{let a=0;for(let i=0,j=P.length-2;i<P.length;j=i,i+=2)a+=P[j]*P[i+1]-P[i]*P[j+1];return a/2;};
// how loud a place is: neon and trade
const HOT=[[180,-190,270,.95],[-430,-420,230,.5],[-1560,-960,260,.7],[60,1000,260,.5],[1230,-430,340,.4],[830,-1260,300,.6],[-1640,900,210,.5],[-1500,330,240,.55],[330,560,300,.35]];
export function density(geo){const quiet=geo.areas.filter(a=>a.k===3||a.k===1).map(a=>{let x=0,z=0,n=a.p.length/2;for(let i=0;i<n;i++){x+=a.p[i*2]/n;z+=a.p[i*2+1]/n;}return[x,z,Math.sqrt(Math.abs(area(a.p)))*.9+30];});
  return(x,z,gz)=>{let d=gz?1:.17;for(const [a,b,r,k] of HOT)d=Math.max(d,k*Math.exp(-((x-a)**2+(z-b)**2)/(r*r)));if(!gz)for(const q of quiet)if((x-q[0])**2+(z-q[1])**2<q[2]*q[2])d*=.35;return d;};}
// more colour than the swatch, lighter or darker: under a violet sky everything drifts to grey
const vivid=(c,s,l)=>{const m=(c[0]+c[1]+c[2])/3;return c.map(v=>Math.max(6,Math.min(250,(m+(v-m)*s)*l)));};
// ---------- one building on paper ----------
export function design(B,dens){const r=rng(B.i*31+7),pick=a=>a[r()*a.length|0],rr=(a,b)=>a+r()*(b-a);let P=[...B.p],E=[...B.e],n=E.length;
  if(area(P)>0){const Q=[],F=[];for(let i=0;i<n;i++){Q.push(P[(n-1-i)*2],P[(n-1-i)*2+1]);F.push(E[(2*n-2-i)%n]);}P=Q;E=F;}   // outside is to the left hand of a walk with the wall quad's normal
  const d=dens(B.cx,B.cz,B.gz),kind=B.k,len=i=>Math.hypot(P[((i+1)%n)*2]-P[i*2],P[((i+1)%n)*2+1]-P[i*2+1]);
  let me=0,ms=-1;for(let i=0;i<n;i++){const l=len(i),s=(E[i]>=2?E[i]*60:0)+Math.min(l,60);if(s>ms){ms=s;me=i;}}const ml=len(me)||1,ux=(P[((me+1)%n)*2]-P[me*2])/ml,uz=(P[((me+1)%n)*2+1]-P[me*2+1])/ml,front=E[me];
  // corner entrances: the point of the corner is cut or rounded
  if(kind<3||kind===9){for(let i=n-1;i>=0;i--){const h=(i+n-1)%n;if(E[i]<2||E[h]<2||len(i)<7||len(h)<7||r()>.5)continue;const c=rr(1.6,3.4),ax=P[h*2],az=P[h*2+1],x=P[i*2],z=P[i*2+1],bx=P[((i+1)%n)*2],bz=P[((i+1)%n)*2+1],la=Math.hypot(ax-x,az-z),lb=Math.hypot(bx-x,bz-z),A=[(ax-x)/la,(az-z)/la],C=[(bx-x)/lb,(bz-z)/lb];if(Math.abs(A[0]*C[0]+A[1]*C[1])>.5||A[0]*C[1]-A[1]*C[0]<0&&0)continue;
        const a=[x+A[0]*c,z+A[1]*c],b=[x+C[0]*c,z+C[1]*c],code=Math.max(E[i],E[h]);if(r()<.35){const Q=[],F=[];for(let k=0;k<=4;k++){const t=k/4,u=1-t;Q.push(u*u*a[0]+2*u*t*x+t*t*b[0],u*u*a[1]+2*u*t*z+t*t*b[1]);if(k<4)F.push(code);}P.splice(i*2,2,...Q);E.splice(i,1,...F,E[i]);}else{P.splice(i*2,2,...a,...b);E.splice(i,1,code,E[i]);}n=E.length;}}
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(let i=0;i<n;i++){const a=P[i*2]*ux+P[i*2+1]*uz,b=-P[i*2]*uz+P[i*2+1]*ux;u0=Math.min(u0,a);u1=Math.max(u1,a);v0=Math.min(v0,b);v1=Math.max(v1,b);}
  let sn=pick(BYKIND[kind]);if(kind===0&&d<.35&&/zakkyo2|arch/.test(sn))sn='punch';if(kind===1&&B.h<9)sn=pick(['mortar','sheet','zakkyo','shed']);if(B.h>70)sn=pick(['curtain','fins','bronze','ribbonfin']);if(B.name.includes('霞が関ビル'))sn='fins';if(kind===4&&B.h>8.4)sn=pick(['mortar','bay']);
  const s=S[sn],wk=sn==='boards'?0:pick(s[2]),t=wk===2?pick(MORTAR):wk===4?pick(STONE):wk===3?pick(MORTAR):pick(s[3]),t2=pick(s[4]),j=()=>rr(.9,1.1),tint=vivid(t,rr(1.25,1.85),rr(.74,1.1)).map(v=>Math.min(255,v*rr(.97,1.03))),house=kind===4||kind===5;
  const shop=!house&&kind!==6&&kind!==8&&kind!==7&&!(kind===2&&d<.3),zone=house?3:B.gz||front===4&&d>.2?0:d>.42?1:kind===3&&d<.3||B.cx<-900&&d<.3?3:2;
  const gf=house||kind===6?0:front>=4||B.gz?rr(4,4.6):kind===2||kind===7||kind===9?rr(4.2,4.8):rr(3.4,3.9);let par=house?0:B.h>50?1.4:kind===6?.5:rr(.75,1.25),h=B.h;
  const nf=Math.max(1,Math.round((h-par-gf)/(s[1]*rr(.94,1.05)))),fh=Math.min(5,Math.max(2.3,Math.floor((h-par-gf)/nf*50)/50));par=Math.min(5,Math.max(house?0:.4,h-gf-nf*fh));
  const lit=rr(s[9],s[10])*(kind===6&&d<.2?.6:1),D={B,P,E,n,d,kind,sn,wk,t:tint,t2,gf,par,h,nf,fh,shop,zone,me,front,ux,uz,u0,u1,v0,v1,lit,age:Math.min(1,.25+r()*.85),seed:(r()*65535)|0,cloth:rr(.25,.7),house};
  D.fill=B.a/Math.max(1,(u1-u0)*(v1-v0));D.pitched=house&&D.fill>.6||kind===4;const gn=pick(['gravel','gravel','green','green','green','sheet','sheet','slab','slab','silver','red']);D.roof=ROOF[gn];D.rt=pick(RT[gn]);
  // the sunlight rule: upper storeys step back from a narrow street
  D.set=[];if(kind<4&&kind!==2&&h>13&&h<34&&front<4&&!B.gz&&nf>3&&r()<.42){const k=1+(r()*Math.min(3,nf-2)|0),st=rr(1.5,2.6),two=k>1&&r()<.6;D.set.push([nf-k,st]);if(two)D.set.push([nf-k+1,st*2]);}
  return D;}
const wt3=(a,b,k)=>[a[0]*k+b[0]*(1-k),a[1]*k+b[1]*(1-k),a[2]*k+b[2]*(1-k)];
const CELL=594;
// boxes sit in quarter cells so that small things are left out sooner; drums and trees stay together
class Split{constructor(){this.q=[0,1,2,3].map(()=>new Solids());}i(x,z){const f=v=>((v%CELL)+CELL)%CELL>=CELL/2?1:0;return f(x-Split.x)+2*f(z-Split.z);}
  box(x,y,z,...a){this.q[this.i(x,z)].box(x,y,z,...a);}cyl(...a){this.q[0].cyl(...a);}leaf(...a){this.q[0].leaf(...a);}}
export async function buildTokyo(scene,ren,geo,o={}){const t0=performance.now(),bar=o.bar||(async()=>{});
  const shopM=await shopMaterial(ren),tex=shopM.tex,AT=signAtlas(),u=await tokyoTextures(ren,tex);await bar(.2);const t1=performance.now();
  const LM=o.landmarks?await o.landmarks(scene,geo,o.ctx||{}):null,own=new Set(LM&&LM.mask||[]);   // landmarks.js: buildings it draws itself, holes in the ground, parks, solids
  const filled=fillPlots(geo,LM&&LM.solids||[]);
  const NX=Math.ceil((geo.X1-geo.X0)/CELL),NZ=Math.ceil((geo.Z1-geo.Z0)/CELL),cell=(x,z)=>Math.min(NX-1,Math.max(0,Math.floor((x-geo.X0)/CELL)))+NX*Math.min(NZ-1,Math.max(0,Math.floor((z-geo.Z0)/CELL)));
  Split.x=geo.X0;Split.z=geo.Z0;const C=Array.from({length:NX*NZ},()=>({W:new Walls(),R:new Roofs(),S:new Split(),G:[],y:0})),lights=new Lights(),lamps=[],dens=density(geo),Ds=[],white=[1,.93,.84];
  const lamp=(x,y,z,s,c,k=1,blink=0)=>lamps.push(x,y,z,c[0]*k,c[1]*k,c[2]*k,s,blink);
  const sign=(c,x,y,z,w,h,dp,ry,q,k,fl=0)=>c.G.push([x,y,z,w,h,dp,ry,q,k,fl]);
  // ---------- roofs with a pitch: houses gabled or hipped, temples with a kick at the eaves ----------
  const pitched=(D,c,h)=>{const r=rng(D.seed+5),{ux,uz}=D,temple=D.kind===5,o=temple?1.5:.45,a0=D.u0-o,a1=D.u1+o,b0=D.v0-o,b1=D.v1+o,w=a1-a0,d=b1-b0,lng=w>=d,L=lng?w:d,Wd=lng?d:w,rise=Math.min(temple?.62:.42,.62)*Wd/2*(temple?1.15:1),hip=temple||r()<.35,kd=temple?(r()<.75?ROOF.kawara:ROOF.copper):r()<.62?ROOF.kawara:ROOF.seam,tt=kd===ROOF.copper?[92,130,112]:kd===ROOF.seam?SHEET[r()*SHEET.length|0]:KAWARA[r()*KAWARA.length|0],R=c.R,sd=r()*255|0;
    const cu=(a0+a1)/2,cv=(b0+b1)/2,at=(l,s,y)=>{const a=lng?cu+l:cu+s,b=lng?cv+s:cv+l*-1;return[a*ux-b*uz,y,a*uz+b*ux];},e=L/2,q=hip?Math.min(e*.8,Wd/2*(temple?.55:1)):0;
    const face=(...p)=>{const V1=p.map(v=>new T.Vector3(...v)),n=new T.Vector3().crossVectors(V1[1].clone().sub(V1[0]),V1[2].clone().sub(V1[0])).normalize();if(n.y<0){V1.reverse();n.negate();}const ax=V1[1].clone().sub(V1[0]);ax.y=0;const hx=new T.Vector3(n.z,0,-n.x).normalize(),ty=new T.Vector3().crossVectors(n,hx),ix=V1.map(v=>R.v(v.x,v.y,v.z,n.x,n.y,n.z,kd,sd,tt,v.dot(hx),v.dot(ty)));for(let i=1;i+1<ix.length;i++)R.i.push(ix[0],ix[i],ix[i+1]);};
    const lv=temple?[[1,0],[.55,.34],[0,1]]:[[1,0],[0,1]];for(let i=0;i+1<lv.length;i++)for(const s of [-1,1]){const [f,y]=lv[i],[g,z]=lv[i+1],ea=e-q*(1-f),eb=e-q*(1-g);face(at(-ea,s*f*Wd/2,h+y*rise),at(ea,s*f*Wd/2,h+y*rise),at(eb,s*g*Wd/2,h+z*rise),at(-eb,s*g*Wd/2,h+z*rise));if(hip)face(at(s*ea,-f*Wd/2,h+y*rise),at(s*ea,f*Wd/2,h+y*rise),at(s*eb,g*Wd/2,h+z*rise),at(s*eb,-g*Wd/2,h+z*rise));}
    const ry=Math.atan2(-uz,ux)+(lng?0:Math.PI/2),m=at(0,0,h+rise-.12),dk=wt3(tt,[20,22,24],.6),S2=c.S;S2.box(m[0],m[1],m[2],2*(e-q)+.2,temple?.55:.28,temple?.5:.3,ry,dk);
    if(!hip)for(const s of [-1,1]){ // gable ends
      const p0=at(s*(e-o),-Wd/2+o,h-.05),p1=at(s*(e-o),Wd/2-o,h-.05),top=at(s*(e-o),0,h+rise*.92),n=new T.Vector3(p0[2]-p1[2],0,p1[0]-p0[0]).normalize(),ov=at(s*e,0,h),oc=at(0,0,h);if(n.x*(ov[0]-oc[0])+n.z*(ov[2]-oc[2])<0)n.negate();const ix=[p0,p1,top].map(v=>R.v(v[0],v[1],v[2],n.x,0,n.z,ROOF.sheet,sd,D.t,v[0]+v[2],v[1]));R.i.push(...ix,ix[2],ix[1],ix[0]);}
    D.top=h+rise;for(const s of [-1,1]){const g=at(0,s*(Wd/2-.05),h-.16);S2.box(g[0],g[1],g[2],L,.16,.12,ry,[60,56,50]);}};
  // ---------- a flat roof and all that people put on it ----------
  const RY=(x,z)=>Math.atan2(-z,x),flat=(D,c,P,h,last)=>{const n=P.length/2,y=h-D.par,R=c.R,r=rng(D.seed*3+(h*10|0)),S2=c.S,v=[],I0=R.p.length/8,sd=D.seed&255;for(let i=0;i<n;i++){v.push(new T.Vector2(P[i*2],P[i*2+1]));const a=P[i*2]*D.ux+P[i*2+1]*D.uz,b=-P[i*2]*D.uz+P[i*2+1]*D.ux;R.v(P[i*2],y,P[i*2+1],0,1,0,D.roof,sd,D.rt,a,b);}
      for(const f of T.ShapeUtils.triangulateShape(v,[])){const [a,b,e]=f,x=(v[b].x-v[a].x)*(v[e].y-v[a].y)-(v[b].y-v[a].y)*(v[e].x-v[a].x);x<0?R.i.push(I0+a,I0+b,I0+e):R.i.push(I0+a,I0+e,I0+b);}
      const cop=wt3(D.t,[150,148,142],.55);if(D.par>.3)for(let i=0;i<n;i++){const k=(i+1)%n,dx=P[k*2]-P[i*2],dz=P[k*2+1]-P[i*2+1],l=Math.hypot(dx,dz);if(l<.7)continue;const nx=-dz/l,nz=dx/l;S2.box((P[i*2]+P[k*2])/2-nx*.13,y,(P[i*2+1]+P[k*2+1])/2-nz*.13,l,D.par+.03,.24,RY(dx,dz),cop);}
      if(!last)return;D.top=h;const {ux,uz}=D,ry=RY(ux,uz),W=(a,b)=>[a*ux-b*uz,a*uz+b*ux],pu=(D.u0+D.u1)/2,pv=(D.v0+D.v1)/2,used=[],rr=(a,b)=>a+r()*(b-a),pick=a=>a[r()*a.length|0];
      const fit=(w,d,tries=10,edge=0)=>{for(let q=0;q<tries;q++){let a=rr(D.u0+w/2+.4,D.u1-w/2-.4),b=rr(D.v0+d/2+.4,D.v1-d/2-.4);if(edge&&q<6){const s=q&1?1:-1;b=s>0?D.v1-d/2-.55:D.v0+d/2+.55;if(q&2)a=(q&4?1:-1)>0?D.u1-w/2-.55:D.u0+w/2+.55;}if(D.u1-D.u0<w+.8||D.v1-D.v0<d+.8)return null;let ok=true;for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){const [x,z]=W(a+i*(w/2+.3),b+j*(d/2+.3));if(!inP(P,x,z)){ok=false;break;}}if(!ok||used.some(g=>Math.abs(g[0]-a)<(g[2]+w)/2+.35&&Math.abs(g[1]-b)<(g[3]+d)/2+.35))continue;used.push([a,b,w,d]);return[a,b];}return null;};
      D.y=y;D.items=[];const put=(n,a,b,yy,w,d,t=0)=>{const [x,z]=W(a,b);D.items.push([n,x,yy,z,w,d,t]);return[x,z];},big=D.B.a,skin=D.t.map(v=>v*.92),grey=[150,152,148];
      const glow=(x,yy,z,c,s=.16,k=1)=>{S2.box(x,yy,z,.5,.09,.1,ry,c.map(v=>Math.min(255,v*255)),225);lamp(x,yy,z,s,c,.8*k);lights.add(x,z,7,c,.22*k,yy-2.4,1);};
      // stair and lift house
      if(big>38){const w=Math.min(rr(2.8,big>300?7:4.6),(D.u1-D.u0)*.55),d=Math.min(rr(2.8,big>300?6:4.8),(D.v1-D.v0)*.5),f=fit(w,d,14,1);if(f){const ph=rr(2.6,3.4)*(big>500?1.35:1),[x,z]=put('house',f[0],f[1],y,w,d,ph);S2.box(x,y,z,w,ph,d,ry,skin);S2.box(x,y+ph,z,w+.3,.16,d+.3,ry,cop);D.house2=[x,z,w,d,ph];if(D.h<90)geo.scan([[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(q=>W(f[0]+q[0]*w/2,f[1]+q[1]*d/2)),t=>{const v=Math.round((y+ph)*10);if(v>geo.hm[t])geo.hm[t]=v;});
          const t=r();if(D.kind!==4&&t<.42&&w>2.2&&d>2.2){const q=Math.min(w,d)*.72,[a,b]=[x,z];S2.cyl(a,y+ph+.9,b,q,q*.95,q,ry,pick([[226,222,206],[186,206,196],[196,208,216],[222,214,188]]));put('tankc',f[0],f[1],y+ph,q,q,.9);D.top=y+ph+1+q;}
          else if(t<.72&&w>2.4){S2.box(x,y+ph+.7,z,w*.8,1.9,d*.75,ry,pick([[214,210,190],[176,198,188],[206,206,200]]),K.panel);put('tankb',f[0],f[1],y+ph,w*.8,d*.75,.7);}
          else put('mast',f[0],f[1],y+ph,1,1,rr(3,6));if(r()<.5&&d>1.5){const s=f[1]>pv?-1:1,[lx,lz]=W(f[0]+w*.2,f[1]+s*(d/2+.14));glow(lx,y+2.25,lz,r()<.7?[.8,1,.92]:[1,.8,.5]);}}}
      if(D.kind===3){const m=1+(big/220|0);for(let i=0;i<m;i++){const f=fit(2.4,1.8);if(f)put('laundry',f[0],f[1],y,2.4,1.8);}const f=fit(2.6,2.2);if(f){const [x,z]=put('tankb',f[0],f[1],y,2.6,2.2,.9);S2.box(x,y+.9,z,2.6,1.8,2.2,ry,[206,208,198],K.panel);}}
      else{
        if(D.h>15&&big>110){const m=Math.min(20,1+(big/240|0));for(let i=0;i<m;i++){if(r()<.5){const q=rr(1.7,2.9),f=fit(q,q);if(f){const [x,z]=put('ctower',f[0],f[1],y,q,q);S2.cyl(x,y+.5,z,q,q*.78,q,ry,pick([[196,204,196],[170,190,186],[206,200,180]]));S2.cyl(x,y+.5+q*.78,z,q*.62,.34,q*.62,ry,[120,126,124],K.fan);}}
            else{const w=rr(2.4,6),d=rr(1.8,2.8),e=rr(1.9,2.9),f=fit(w,d);if(f){const [x,z]=put('chiller',f[0],f[1],y,w,d,e);S2.box(x,y+.3,z,w,e,d,ry,pick([[176,180,176],[196,190,170],[150,164,160]]),K.louvre);const k=Math.max(1,Math.round(w/1.9));for(let j=0;j<k;j++){const [a,b]=W(f[0]+((j+.5)/k-.5)*w,f[1]);S2.cyl(a,y+.3+e,b,1.3,.3,1.3,ry,[120,126,124],K.fan);}}}}}
        const rows=Math.min(34,Math.round(big/62*rr(.5,1.4))+1);for(let i=0;i<rows;i++){const k=1+(r()*5|0),w=k*.98,f=fit(w,.9,6);if(f){const [x,z]=put('acrow',f[0],f[1],y,w,.9,k);S2.box(x,y+.22,z,w-.12,.78,.36,ry,pick([[214,208,190],[200,200,192],[186,184,170]]),K.louvre);}}
        if(big>150)for(let i=0;i<Math.min(12,1+big/330);i++){const l=rr(3,Math.min(14,(D.u1-D.u0)*.6)),v2=r()<.5,f=v2?fit(.8,Math.min(l,(D.v1-D.v0)*.6)):fit(l,.8);if(f){const [x,z]=put('duct',f[0],f[1],y,l,.8),L2=v2?Math.min(l,(D.v1-D.v0)*.6):l;S2.box(x,y+.35,z,L2,rr(.4,.7),.62,ry+(v2?Math.PI/2:0),[168,172,172]);}}
        if(big>160&&r()<.4){const f=fit(3.4,2.2);if(f){const [x,z]=put('shed',f[0],f[1],y,3.4,2.2);S2.box(x,y,z,3.4,2.3,2.2,ry,SHEET[r()*7|0],K.rust);}}}
      if(big>420&&D.kind!==3){ // plant rooms on the big ones, behind louvres, and red eyes on the corners
        const m=1+Math.min(4,big/900|0);for(let i=0;i<m;i++){const w=rr(5,Math.min(16,(D.u1-D.u0)*.4)),d=rr(4,Math.min(10,(D.v1-D.v0)*.4)),f=fit(w,d,12);if(!f)continue;const e=rr(2.4,4.2),[x,z]=W(...f),t=r()<.5;S2.box(x,y,z,w,e,d,ry,t?skin:pick([[176,180,176],[150,164,160],[196,190,170]]),t?K.plain:K.louvre);if(t)S2.box(x,y+e,z,w+.3,.2,d+.3,ry,cop);const k=Math.max(1,Math.round(w/3));for(let j=0;j<k;j++){const [a,b]=W(f[0]+((j+.5)/k-.5)*w,f[1]);S2.cyl(a,y+e,b,2.1,.5,2.1,ry,[126,132,130],K.fan);}if(r()<.6){const [a,b]=W(f[0]-w*.3,f[1]+d/2+.14);glow(a,y+2.2,b,r()<.6?[.8,1,.92]:[1,.7,.35]);}}}
      // gardens, shrines, golf, lanterns: the lives above the street
      const g=r();if(big>90&&g<.11){for(let i=0;i<7;i++){const f=fit(1.3,1.3,5);if(f){const [x,z]=W(...f),q=rr(.8,1.9);S2.leaf(x,y,z,q,q*.9,q,r()*3,pick([[62,84,44],[84,96,50],[52,74,48]]),K.leaf);S2.box(x,y,z,1.1,.35,1.1,ry,[120,84,60]);}}}
      else if(big>60&&g<.15){const f=fit(2.6,3,14,1);if(f){const [x,z]=put('shrine',f[0],f[1],y,2.6,3);S2.box(x,y,z,1.1,1.5,1,ry,[150,60,40]);S2.box(x,y+1.5,z,1.7,.3,1.6,ry,[70,110,96]);lights.add(x,z,6,[1,.6,.3],.25,y,1);lamp(x,y+1.3,z,.12,[1,.65,.35]);}}
      else if(big>330&&D.kind<3&&g<.24){const f=fit(9,14,8)||fit(14,9,8);if(f){const [x,z]=put('golf',f[0],f[1],y,9,14),ww=used.at(-1);for(const s of [-1,1]){const [a,b]=W(f[0]+s*ww[2]/2,f[1]);S2.box(a,y,b,ww[3],5.5,.05,ry+Math.PI/2,[70,150,96],K.mesh);const [e,q]=W(f[0],f[1]+s*ww[3]/2);S2.box(e,y,q,ww[2],5.5,.05,ry,[70,150,96],K.mesh);for(const t of [-1,1]){const [i,j]=W(f[0]+s*ww[2]/2,f[1]+t*ww[3]/2);S2.box(i,y,j,.14,5.7,.14,ry,[90,100,92]);glow(i,y+5.6,j,[.85,1,.95],.3,1.4);}}lights.add(x,z,12,[.8,1,.9],.6,y,1);S2.box(x,y+.02,z,ww[2]-.4,.03,ww[3]-.4,ry,[66,128,72]);}}
      else if(big>260&&D.d>.45&&g<.33){const f=fit(9,7,8);if(f){put('beer',f[0],f[1],y,9,7);for(let i=0;i<5;i++)for(let j=0;j<7;j++){const [x,z]=W(f[0]+(j-3)*1.4,f[1]+(i-2)*1.6);S2.cyl(x,y+2.7-.12*Math.sin(j/6*3.14),z,.3,.36,.3,0,i%2?[255,70,40]:[255,214,150],210);}const [x,z]=W(...f);lights.add(x,z,11,[1,.45,.2],.75,y,1);for(const i of [-1,1])for(const j of [-1,0,1]){const [a,b]=W(f[0]+j*3,f[1]+i*2);S2.box(a,y,b,1.6,.72,.7,ry,[190,150,96],K.wood);}}}
      if(D.h>58)for(let i=0;i<n;i+=Math.max(1,n>>2)){const x=P[i*2]+(W(pu,pv)[0]-P[i*2])*.04,z=P[i*2+1]+(W(pu,pv)[1]-P[i*2+1])*.04;S2.cyl(x,h,z,.35,.5,.35,0,[255,30,14],250);lamp(x,h+.5,z,.6,[1,.07,.03],2.2,1);}};
  // ---------- everything for one building ----------
  const one=(B)=>{const D=design(B,dens);Ds[B.i]=D;if(own.has(B.i))return;const c=C[cell(B.cx,B.cz)],r=rng(D.seed+77),s=S[D.sn],h=D.h;c.y=Math.max(c.y,h);D.c=c;
    const base={v:s[6],bw:s[0],fh:D.fh,gf:D.gf,par:D.par,seed:D.seed,lit:D.lit,t:D.t,t2:D.t2,wk:D.wk,room:s[5],zone:D.zone,age:D.age,cloth:D.cloth,ap:s[8]*r()*2},m=BI[D.sn],alt=s[7]?BI[s[7][r()*s[7].length|0]]:m,backM=D.kind===3?BI.corridor:D.house?m:[BI.back,BI.back,BI.backduct,BI.smallwin,m][r()*5|0],open=D.kind===2||D.kind===7||D.kind===9||B.a>650&&D.kind!==3,backT=D.wk===1&&!open?MORTAR[r()*MORTAR.length|0]:D.t;
    const ring=(P,E,y0,y1,g)=>{const n=E.length;for(let i=0;i<n;i++){const k=(i+1)%n,l=Math.hypot(P[k*2]-P[i*2],P[k*2+1]-P[i*2+1]);if(l<.05)continue;const e=E[i],q={...base,gf:g};
          if(l<1.5||D.kind===8)Object.assign(q,{m,code:15});else if(e===0)Object.assign(q,{m,code:0,t:backT,age:Math.min(1,D.age+.2)});else if(e===1&&!open)Object.assign(q,{m:backM,v:1,alt:BI.smallwin,ap:.25,code:1,t:backT,wk:D.wk===1?2:D.wk,room:D.kind===3?4:base.room,lit:D.lit*.75,bw:backM===BI.corridor?3.6:3});else Object.assign(q,{m,alt,code:e});
          if(!D.shop||e<2){if(e<2)q.gf=g;q.zone=e<2?3:q.zone;}
          c.W.add(P[i*2],P[i*2+1],P[k*2],P[k*2+1],y0,y1,q,(D.seed+i*7919)&65535);}};
    if(D.pitched){ring(D.P,D.E,0,h-.1,0);pitched(D,c,h-.1);if(B.a<30||D.fill<.72){D.par=.35;flat(D,c,D.P,h-.3,false);}}
    else{let P=D.P,E=D.E,y0=0;const lev=D.set.map(([f,st])=>[D.gf+f*D.fh,st]);const ln=Math.hypot(1,0),i=D.me;const nx=-D.uz,nz=D.ux,cc=D.v1;   // outside of the main side is +v
      let g=D.gf;for(const [y1,st] of lev){const Q=clip(D.P,D.E,nx,nz,cc-st,D.front);if(Q[1].length<3||Math.abs(area(Q[0]))<D.B.a*.35)break;ring(P,E,y0,y1+D.par,D.gf);flat(D,c,P,y1+D.par,false);[P,E]=Q;y0=y1;}
      ring(P,E,y0,h,D.gf);D.TP=P;D.TE=E;flat(D,c,P,h,true);}
    // cornices: Ginza stops together at 31 m
    if(!D.house&&(Math.abs(h-31)<1.2||B.gz)&&D.par>.5&&r()<.6)for(let i=0;i<D.E.length;i++)if(D.E[i]>=2){const k=(i+1)%D.E.length,dx=D.P[k*2]-D.P[i*2],dz=D.P[k*2+1]-D.P[i*2+1],l=Math.hypot(dx,dz);if(l<2||D.set.length)continue;c.S.box((D.P[i*2]+D.P[k*2])/2-dz/l*.2,h-.35,(D.P[i*2+1]+D.P[k*2+1])/2+dx/l*.2,l+.4,.4,.5,RY(dx,dz),wt3(D.t,[190,186,176],.6));}
    trade(D,c);};
  // ---------- shops, signs and the light they throw ----------
  const trade=(D,c)=>{const {P,E,B}=D,n=E.length,r=rng(D.seed+991),rr=(a,b)=>a+r()*(b-a),pick=a=>a[r()*a.length|0],h=D.h;D.slots=[];
    for(let i=0;i<n;i++){const k=(i+1)%n,x0=P[i*2],z0=P[i*2+1],dx=P[k*2]-x0,dz=P[k*2+1]-z0,L=Math.hypot(dx,dz);if(L<1.5)continue;const tx=dx/L,tz=dz/L,nx=-tz,nz=tx,ry=Math.atan2(nx,nz),e=E[i],es=(D.seed+i*7919)&65535;
      if(e===0&&h>13&&L>5&&!D.house&&D.d>.16&&r()<.10){const q=pick(AT.rects.paint),w=Math.min(L*.6,5);sign(c,x0+dx/2+nx*.02,Math.max(7,h-D.par-w/q.a-1),z0+dz/2+nz*.02,w,w/q.a,.05,ry,q,.10);}
      if(e<2)continue;const hot=D.zone===0?1:D.zone===1?.8:.45,main=e>=4?1:e===3?.66:.3;
      if(D.shop){const ns=slots(L),bw=L/ns;for(let s=0;s<ns;s++){const kk=uh(es,s),t=TRADE[D.zone][kk&15],o=(s+.5)*bw,X=x0+tx*o,Z=z0+tz*o;D.slots.push([X,Z,nx,nz,bw,t,kk,ry]);
          if(t<0){if(t===-1){lights.add(X+nx*2,Z+nz*2,6,[1,.92,.75],.16);}continue;}
          const a=shopM.avg[t],m=Math.max(a.r,a.g,a.b,.05),dim=t===13?.12:1;lights.add(X+nx*2.8,Z+nz*2.8,D.zone===0?11:9,[a.r/m*.65+.35,a.g/m*.65+.33,a.b/m*.65+.29],(D.zone===0?.40:D.zone===1?.36:.26)*dim*Math.min(1,m*2.4));
          const f=AT.rects.h[SHOPS[t]],q=f[kk%f.length],w=Math.min(Math.max(2.4,bw-.3),5.6);sign(c,X+nx*.2,3.1,Z+nz*.2,w,Math.min(D.gf-3.05,w/q.a),.36,ry,q,t===13?.3:1.5);}}
      // upright signs, stacked by tenant at the edge of the front
      if(!D.house&&h>9&&D.kind!==6&&L>3){const p=Math.min(1,D.d*1.05+main*.5),cols=L>14&&D.d>.7?2:1;for(let q=0;q<cols;q++)if(r()<p){const o=q?L-rr(.5,1.1):rr(.5,1.1),sw=rr(.85,1.35),X=x0+tx*o+nx*(sw/2+.35),Z=z0+tz*o+nz*(sw/2+.35);let y=rr(D.gf+.1,D.gf+1),top=Math.min(h-.5,D.d>.75?h+1:D.gf+rr(5,14)),glows=0;
            const tall=r()<.3+D.d*.25;while(y<top-1.6){const neon=r()<D.d*.35,l=pick(neon?AT.rects.neon:AT.rects.v),sh=Math.min(tall?rr(4.5,8):rr(2.2,3.6),top-y),w=Math.min(sw,sh*l.a*1.25);sign(c,X,y,Z,w,sh,.26,ry+Math.PI/2,l,neon?3.6:1.8,r());y+=sh+.12;glows++;if(glows%2===1)lights.add(X+nx*3,Z+nz*3,neon?14:11,l.c,neon?.32:.17,y-sh/2);if(D.d<.3&&glows>1)break;}
            c.S.box(X-nx*(sw/2+.12),D.gf,Z-nz*(sw/2+.12),.08,y-D.gf,.12,ry,[70,72,74]);}}
      // hoardings on the wall
      if(!D.house&&L>7&&h>14&&r()<(D.d*.32+.05)*(main+.4)){const wide=r()<.55,q=pick(wide?AT.rects.w:AT.rects.p),w=wide?Math.min(L*.8,11):Math.min(L*.5,5.5),y=rr(D.gf+3,Math.max(D.gf+3.5,h-w/q.a-1.5));sign(c,x0+dx/2+nx*.28,y,z0+dz/2+nz*.28,w,w/q.a,.34,ry,q,1.15);lights.add(x0+dx/2+nx*8,z0+dz/2+nz*8,17,q.c,.2,y);}
      // the big ones on steel frames above the roof
      if(!D.house&&D.kind!==6&&h>12&&h<62&&L>6.5&&D.TP&&i===D.me&&r()<Math.min(.92,D.d*(.35+main*.6)+(main>.8?.34:main>.5?.13:.02))){const st=D.set.length?D.set.at(-1)[1]:0,big2=r()<.72&&AT.rects.big.length,q=pick(big2?AT.rects.big:r()<.75?AT.rects.w:AT.rects.p),w=Math.min(L*.92,q.a>1?rr(9,17):rr(4,7)),hh=w/q.a,ex=1.3,X=x0+dx/2-nx*(1+st),Z=z0+dz/2-nz*(1+st),y=h+ex;sign(c,X,y,Z,w,hh,.24,ry,q,big2?3.0:1.25,big2&&r()<.25?-r()-.01:0);c.S.box(X-nx*.55,h-D.par,Z-nz*.55,w*.96,hh+ex+D.par,.5,ry,[92,98,96],K.lattice);for(const s of [-.42,0,.42])c.S.box(X+tx*w*s-nx*1.4,h-D.par,Z+tz*w*s-nz*1.4,.14,hh*.8+ex,.14,ry,[80,84,84]);
        lights.add(X+nx*10,Z+nz*10,24,q.c,.34,y,0);lights.add(X-nx*2,Z-nz*2,14,q.c,.34,h,1);D.top=Math.max(D.top||h,y+hh);if(q.a>1&&r()<.5){sign(c,X-nx*1.0,y,Z-nz*1.0,w,hh,.2,ry+Math.PI,pick(AT.rects.big),2.6);}
        geo.scan([[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([a,b])=>[X+tx*w/2*a+nx*b*1.5,Z+tz*w/2*a+nz*b*1.5]),t=>{const v=Math.round((y+hh)*10);if(v>geo.hm[t])geo.hm[t]=v;});}}};
  let k=0;for(const B of geo.b){one(B);if(++k%3000===0)await bar(.2+.4*k/geo.b.length);}const t2=performance.now();
  // ---------- streets ----------
  const plan=await buildPlan(scene,ren,geo,{lights,lamp,lamps,C,cell,dens,Ds,own,LM,rng,Solids});await bar(.75);const t3=performance.now();
  lights.bake(ren,o.lightSize||2048);
  // ---------- meshes ----------
  const wm=wallMaterial(u),rm=roofMaterial(u),sm=solidMaterial(u),wd=wallDepth(),sd=solidDepth(),gm=signMaterial(AT.tex),box=(()=>{const g=new T.BoxGeometry(1,1,1).translate(0,.5,0),i=[...g.index.array];i.splice(18,6);g.setIndex(i);g.clearGroups();return g;})(),list=[],mt=new T.Matrix4(),qt=new T.Quaternion(),eu=new T.Euler(),ps=new T.Vector3(),sc=new T.Vector3();
  C.forEach((c,i)=>{const x=geo.X0+(i%NX+.5)*CELL,z=geo.Z0+((i/NX|0)+.5)*CELL,BX=new T.Box3(new T.Vector3(x-CELL/2-30,-3,z-CELL/2-30),new T.Vector3(x+CELL/2+30,c.y+22,z+CELL/2+30)),add=(o,cast,kind,bx=BX)=>{const sp=bx.getBoundingSphere(new T.Sphere());for(const g of o.userData.lod||[o.geometry]){g.boundingBox=bx;g.boundingSphere=sp;}if(o.isInstancedMesh){o.boundingBox=bx;o.boundingSphere=sp;}o.userData.cast=cast;if(cast)o.layers.enable(2);o.castShadow=false;o.receiveShadow=true;scene.add(o);list.push({c:o,box:bx,kind});return o;};
    if(c.W.n)add(c.W.mesh(wm,wd),true,'wall').name='walls';if(c.R.p.length)add(c.R.mesh(rm),true,'roof').name='roofs';c.S.q.forEach((S,j)=>{const a=x-CELL/2+(j&1?CELL/2:0),b=z-CELL/2+(j&2?CELL/2:0),q=new T.Box3(new T.Vector3(a-12,-3,b-12),new T.Vector3(a+CELL/2+12,c.y+22,b+CELL/2+12));for(const o of S.meshes(sm,sd))add(o,true,'solid',o.name==='box'?q:BX);});
    if(c.G.length){c.G.sort((a,b)=>b[3]*b[4]-a[3]*a[4]);const n=c.G.length,g=box.clone(),aR=new Float32Array(n*4),aK=new Float32Array(n*2),o=new T.InstancedMesh(g,gm,n);c.G.forEach((q,j)=>{o.setMatrixAt(j,mt.compose(ps.set(q[0],q[1],q[2]),qt.setFromEuler(eu.set(0,q[6],0)),sc.set(q[3],q[4],q[5])));aR.set(q[7].r,j*4);aK[j*2]=q[8];aK[j*2+1]=q[9];});g.setAttribute('aR',new T.InstancedBufferAttribute(aR,4));g.setAttribute('aK',new T.InstancedBufferAttribute(aK,2));o.userData.size=Float32Array.from(c.G,q=>Math.sqrt(q[3]*q[4])*1.6);o.matrixAutoUpdate=false;add(o,false,'sign').name='signs';c.ns=n;}
    c.W=c.R=c.S=c.G=null;});
  plan.far.forEach((w,i)=>{if(!w.W.n)return;const S2=new Solids(),bb=new T.Box3();for(const [x,h,z,wd2,d,t,top] of w.B){bb.expandByPoint(ps.set(x-40,-1,z-40));bb.expandByPoint(ps.set(x+40,h+8,z+40));S2.box(x,h-.02,z,wd2,.05,d,0,[104,104,102]);if(z*z+x*x<5.2e6)S2.box(x+wd2*.2,h,z-d*.15,wd2*.3,3,d*.3,0,t);if(top)S2.cyl(x,h+3,z,.8,1,.8,0,[255,30,14],250);}w.B=null;for(const o of [w.W.mesh(wm,wd),...S2.meshes(sm,sd,false)]){o.frustumCulled=false;o.name='beyond';o.receiveShadow=false;scene.add(o);list.push({c:o,box:bb,kind:'far'});}});
  const LP=lampPoints(lamps);scene.add(LP.pts);const near=await Near.create(scene,geo,{Ds,plan,u,sm,sd,AT,shopM,dens,own,rng});
  for(const o of plan.list)list.push(o);
  // ---------- culling: only the cells in view, and of each only what is large enough to see ----------
  const f=new T.Frustum(),pm=new T.Matrix4(),e=new T.Vector3();const city={list,detail:520,near,cull(cam,opt){f.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const m=cam.matrixWorld.elements;e.set(m[12],m[13],m[14]);const lim=opt?420:9e9;for(const q of list){const d=q.box.distanceToPoint(e);let v=d<(q.kind==='paint'?opt?0:900:opt&&(q.kind==='far'||q.kind==='roof'||q.c.name==='cyl')?0:lim)&&f.intersectsBox(q.box);if(v&&(q.kind==='solid'||q.kind==='sign')){const o=q.c;if(o.isInstancedMesh){const s=o.userData.size,t=d*.0021*(opt?4:1)*(520/city.detail);let a=0,b=s.length;while(a<b){const m=a+b>>1;if(s[m]>t)a=m+1;else b=m;}o.count=a;v=a>0;}else v=cut(o,(d+(opt?90:0))*(opt?4:1)*(520/city.detail))>0;}q.c.visible=v;}near.cull(f,opt);},all(v){for(const q of list)q.c.visible=v;}};
  U.vis=(x,z,r=1)=>{for(let i=0;i<4;i++){const q=f.planes[i];if(q.normal.x*x+q.normal.z*z+q.constant+q.normal.y*(q.normal.y>0?4:0)<-r)return false;}return true;};
  // the landmarks' own shapes in the height map; decks with air under them are kept apart
  const DK=new Map(),dk=40;if(LM){geo.id.forEach((i,t)=>{if(i>=0&&own.has(i))geo.hm[t]=0;});for(const s of LM.solids){if(s.y0>.5){for(let i=Math.floor(s.x0/dk);i<=Math.floor(s.x1/dk);i++)for(let j=Math.floor(s.z0/dk);j<=Math.floor(s.z1/dk);j++){const k=i*4096+j;(DK.get(k)||DK.set(k,[]).get(k)).push(s);}}else geo.scan([s.x0,s.z0,s.x1,s.z0,s.x1,s.z1,s.x0,s.z1],t=>{const v=Math.round(s.h*10);if(v>geo.hm[t])geo.hm[t]=v;});}}
  const deckHit=(p,r)=>{for(const s of DK.get(Math.floor(p.x/dk)*4096+Math.floor(p.z/dk))||[])if(p.x>s.x0-r&&p.x<s.x1+r&&p.z>s.z0-r&&p.z<s.z1+r&&p.y<s.h+r*.5&&p.y>s.y0-r*.5)return s;};
  // for code that still walks a list of boxes: one box per building, height with what stands on it
  buildings.length=0;const boxOf=[];for(const D of Ds)if(D&&!own.has(D.B.i))buildings.push(boxOf[D.B.i]={x0:D.B.x0,x1:D.B.x1,z0:D.B.z0,z1:D.B.z1,h:D.top||D.h,i:D.B.i});if(LM)for(const s of LM.solids)buildings.push(s);
  const api={geo,Ds,list:buildings,top:(x,z,r)=>geo.top(x,z,r),at:geo.at,los:geo.los,inside:geo.inside,
    // the wall that a ball at p with radius r touches, or undefined: same call as flight.js hit(p,r)
    hit:(p,r)=>{const d=deckHit(p,r);if(d)return d;if(p.y-r*.5>=geo.top(p.x,p.z,r))return undefined;let g;geo.near(p.x,p.z,r,B=>{if(!g&&boxOf[B.i]&&B.h>p.y-r*.5)g=boxOf[B.i];});if(!g&&LM)for(const s of LM.solids)if(!(s.y0>.5)&&p.x>s.x0-r&&p.x<s.x1+r&&p.z>s.z0-r&&p.z<s.z1+r&&p.y<s.h+r*.5){g=s;break;}return g;}};
  const stats={filled,ms:[t1-t0,t2-t1,t3-t2,performance.now()-t3].map(Math.round),lamps:lamps.length/8,atlas:AT.used,signs:C.reduce((a,c)=>a+(c.ns||0),0)};console.info('tokyo',JSON.stringify(stats));
  return{city,near,plan,lampM:LP.m,lamps:LP.pts,api,Ds,glow:[],helipads:[],slab:null,box,signs:null,props:near.props,batch:near.batch,u,shopM,AT,stats,ground:plan.ground,landmarks:LM,noMirror:[plan.flow.cars,plan.flow.beam,...(LM&&LM.hide||[])],update(dt,t){near.update(U.eye.value,dt);plan.update(dt,t);LM&&LM.update&&LM.update(dt,t);}};}
