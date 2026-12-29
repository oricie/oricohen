// The true plan of central Tokyo, November 1989 (assets/tokyo.bin, made by tools/geo/build.py). Metres, x east, z south, north is -z.
// Origin is the block west of Shimbashi station. Box -1780..1780 by -1580..1580. Tokyo Tower (-846,622), Ginza 4-chome (930,-810).
//   geo.b[i]   {p:Float32Array[x,z,...] clockwise, e:edge codes per side, h, k:kind, gz:1 in the Ginza neon district, name, x0,x1,z0,z1, cx,cz, a:area}
//     kind 0 pencil/zakkyo, 1 office, 2 ribbon-glass office, 3 mansion flats, 4 house, 5 temple or shrine, 6 station or shed, 7 hotel, 8 special mesh, 9 department store
//     edge 0 party wall (blind), 1 gap or back, 2 lane, 3 street, 4 avenue
//   geo.roads  {p, c:class, w:half width, name, br:on a deck, ow:one way}; geo.rails {p, c, n: 1 Shinkansen 2 Tokaido 3 Yamanote 4 Keihin-Tohoku 5 monorail 0 link}; geo.areas {p, k} k 0 park 1 cemetery 2 sports or school 3 temple ground 10 water
//   geo.top(x,z,r) highest roof within r; geo.at(x,z) roof height there; geo.los(a,b,m) clear line; geo.inside(x,z) building index or -1; geo.near(x,z,r,fn) buildings nearby; geo.road(x,z,max,classes) nearest street point
import {buf} from './util.js';import {sites} from './canyon.js';import {clearLot} from './quiet.js';
const RES=2;
// roofs one lands on and the lanes of the missions keep their own height: x, z, radius
const KEEP=[[393,-366,62],[61,-521,62],[548,-718,62],[1,-204,62],[673,-563,40],[-60,-104,40],[476,96,50]];
export async function loadGeo(){const ab=await buf('assets/tokyo.bin'),dv=new DataView(ab),jl=dv.getUint32(4,true),n=[0,1,2,3].map(i=>dv.getUint32(8+i*4,true)),H=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,24,jl)));
  let o=24+jl,r=o+n[0],p=r+n[1],e=p+n[2],pi=p;const pts=c=>{const a=new Float32Array(c*2);for(let i=0;i<c*2;i++){a[i]=dv.getInt16(pi,true)/10;pi+=2;}return a;};
  const [X0,Z0,X1,Z1]=H.box,W=Math.ceil((X1-X0)/RES),D=Math.ceil((Z1-Z0)/RES),hm=new Uint16Array(W*D),id=new Int32Array(W*D).fill(-1),b=[],G={X0,Z0,X1,Z1,W,D,RES,hm,id,b,H,roads:[],rails:[],areas:[],landmarks:H.landmarks};
  const scan=(P,f)=>{let z0=1e9,z1=-1e9;for(let i=1;i<P.length;i+=2){z0=Math.min(z0,P[i]);z1=Math.max(z1,P[i]);}const m=P.length/2,X=[];for(let j=Math.max(0,Math.ceil((z0-Z0)/RES-.5));j<D;j++){const z=Z0+(j+.5)*RES;if(z>z1)break;X.length=0;for(let i=0,k=m-1;i<m;k=i++){const a=P[i*2+1],c=P[k*2+1];if(a>z!==c>z)X.push(P[i*2]+(z-a)/(c-a)*(P[k*2]-P[i*2]));}X.sort((u,v)=>u-v);
      for(let q=0;q+1<X.length;q+=2)for(let i=Math.max(0,Math.ceil((X[q]-X0)/RES-.5));i<W&&X0+(i+.5)*RES<=X[q+1];i++)f(j*W+i);}};G.scan=scan;
  for(let i=0;i<H.nb;i++){const c=dv.getUint8(o),k=dv.getUint8(o+1),h=dv.getUint16(o+2,true)/10;o+=4;const P=pts(c),B={i,p:P,e:new Uint8Array(ab,e,c),h,k:k&127,gz:k>>7,name:H.names[i]||'',x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,cx:0,cz:0,a:0};e+=c;
    for(let j=0,q=c-1;j<c;q=j++){const x=P[j*2],z=P[j*2+1];B.x0=Math.min(B.x0,x);B.x1=Math.max(B.x1,x);B.z0=Math.min(B.z0,z);B.z1=Math.max(B.z1,z);B.cx+=x/c;B.cz+=z/c;B.a+=(P[q*2]*z-x*P[q*2+1])/2;}B.a=Math.abs(B.a);
    // the scale of the streets: the real plan, but blocks of flats and offices rise half as high again and more, so a street is a canyon (owner, December). Houses, named buildings and the towers keep their height
    if(!KEEP.some(q=>(B.cx-q[0])**2+(B.cz-q[1])**2<q[2]*q[2])&&!B.name&&B.k!==4&&B.k!==5&&B.k<7&&h>=11&&h<58){const q=((i*2654435761)>>>0)/4294967296;B.h=Math.round(Math.min(84,h*(1.35+q*q*1.05))*10)/10;}
    b.push(B);}
  for(let i=0;i<H.nr+H.nt+H.na;i++){const c=dv.getUint16(r,true),k=dv.getUint8(r+4),w=dv.getUint8(r+5)/10,s=dv.getUint16(r+6,true);r+=8;const P=pts(c);if(i<H.nr)G.roads.push({p:P,c:H.classes[k&15],w,name:H.streets[s],br:!!(k&16),ow:!!(k&32)});else if(i<H.nr+H.nt)G.rails.push({p:P,c:['standard_gauge','narrow_gauge','monorail'][k&15],n:s});else G.areas.push({p:P,k});}
  // towers along the streets one flies in, low old houses round them (canyon.js); then the height map
  clearLot(b);G.canyon=sites(G,KEEP,new Set([9096,9097,9100,9065,9066,9064,9063,9041,9125]));for(const B of b){if(B.dead){B.h=0;continue;}const hh=Math.round(B.h*10),i=B.i;scan(B.p,t=>{if(hh>hm[t]){hm[t]=hh;id[t]=i;}});}
  const ix=x=>Math.floor((x-X0)/RES),iz=z=>Math.floor((z-Z0)/RES);
  G.at=(x,z)=>{const i=ix(x),j=iz(z);return i<0||j<0||i>=W||j>=D?0:hm[j*W+i]/10;};G.inside=(x,z)=>{const i=ix(x),j=iz(z);return i<0||j<0||i>=W||j>=D?-1:id[j*W+i];};
  G.top=(x,z,r=0)=>{let h=0;const a=Math.max(0,ix(x-r)),c=Math.min(W-1,ix(x+r)),u=Math.max(0,iz(z-r)),v=Math.min(D-1,iz(z+r));for(let j=u;j<=v;j++)for(let i=a;i<=c;i++){const t=hm[j*W+i];if(t>h)h=t;}return h/10;};
  G.los=(a,c,m=0)=>{const d=Math.hypot(c.x-a.x,c.z-a.z),n=Math.ceil(d/RES);for(let i=1;i<n;i++){const t=i/n;if(G.at(a.x+(c.x-a.x)*t,a.z+(c.z-a.z)*t)>a.y+(c.y-a.y)*t-m)return false;}return true;};
  const CS=64,CW=Math.ceil((X1-X0)/CS),cells=new Map(),put=(M,x0,x1,z0,z1,v)=>{for(let i=Math.floor((x0-X0)/CS);i<=Math.floor((x1-X0)/CS);i++)for(let j=Math.floor((z0-Z0)/CS);j<=Math.floor((z1-Z0)/CS);j++){const k=j*CW+i;let l=M.get(k);if(!l)M.set(k,l=[]);l.push(v);}};for(const B of b)if(!B.dead)put(cells,B.x0,B.x1,B.z0,B.z1,B);
  let tick=0;G.near=(x,z,r,f)=>{tick++;for(let i=Math.floor((x-r-X0)/CS);i<=Math.floor((x+r-X0)/CS);i++)for(let j=Math.floor((z-r-Z0)/CS);j<=Math.floor((z+r-Z0)/CS);j++)for(const B of cells.get(j*CW+i)||[])if(B.t!==tick){B.t=tick;if(B.x1>x-r&&B.x0<x+r&&B.z1>z-r&&B.z0<z+r)f(B);}};
  // one more building: {p,e,h,k,gz,name}; the rest is worked out here
  G.add=B=>{const P=B.p,c=P.length/2;Object.assign(B,{i:b.length,x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,cx:0,cz:0,a:0});for(let j=0,q=c-1;j<c;q=j++){const x=P[j*2],z=P[j*2+1];B.x0=Math.min(B.x0,x);B.x1=Math.max(B.x1,x);B.z0=Math.min(B.z0,z);B.z1=Math.max(B.z1,z);B.cx+=x/c;B.cz+=z/c;B.a+=(P[q*2]*z-x*P[q*2+1])/2;}B.a=Math.abs(B.a);b.push(B);put(cells,B.x0,B.x1,B.z0,B.z1,B);const hh=Math.round(B.h*10);scan(P,t=>{if(hh>hm[t]){hm[t]=hh;id[t]=B.i;}});return B;};
  const rc=new Map();G.roads.forEach((R,q)=>{for(let i=0;i+3<R.p.length;i+=2)put(rc,Math.min(R.p[i],R.p[i+2]),Math.max(R.p[i],R.p[i+2]),Math.min(R.p[i+1],R.p[i+3]),Math.max(R.p[i+1],R.p[i+3]),[q,i]);});
  G.road=(x,z,max=60,cls=null)=>{let best=null,bd=max;for(let i=Math.floor((x-max-X0)/CS);i<=Math.floor((x+max-X0)/CS);i++)for(let j=Math.floor((z-max-Z0)/CS);j<=Math.floor((z+max-Z0)/CS);j++)for(const [q,s] of rc.get(j*CW+i)||[]){const R=G.roads[q];if(cls?!cls.includes(R.c):R.c==='motorway')continue;const P=R.p,ax=P[s],az=P[s+1],dx=P[s+2]-ax,dz=P[s+3]-az,l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<bd){bd=d;const L=Math.sqrt(l);best={r:R,q,s,t,d,x:ax+dx*t,z:az+dz*t,dx:dx/L,dz:dz/L};}}return best;};
  return G;}
