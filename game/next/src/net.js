// The road network that everything on wheels and on foot obeys, made once from the true plan: lanes on the left, junctions with the curves through them,
// which curves cannot be used at the same time, signals, zebras. No drawing here; tools can run it in node.
//   net.lanes [{L,x,z,y,s (points and length along), node, conns, link}]   a lane from the end of one junction to the stop line of the next
//   net.curves [{L,.., from, out, node, turn:0 straight 1 left 2 right, foes:[curve], zeb:[zebra], sib:Map(curve -> metres until it parts)}]
//   net.nodes [{x,z,signal,ax (heading of the first group),T,g0,g1,off,occ:[curves in use]}]      net.state(node,group,t,o) what its lights show
//   net.zebras [{x,z,dx,dz,w,node,group,cars,n}]   people cross along (-dz,dx) from -w to w; cars: vehicles that hold it, n: people on it
import {lanesOf} from './plan.js';
const PI=Math.PI,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),half=a=>{a=Math.abs(wrap(a));return a>PI/2?PI-a:a;};
class Line{ // a measured polyline; at(s,o) writes x,y,z and the direction dx,dz
  constructor(p){const n=p.length;this.n=n;this.x=new Float32Array(n);this.y=new Float32Array(n);this.z=new Float32Array(n);this.s=new Float32Array(n);p.forEach((q,i)=>{this.x[i]=q[0];this.y[i]=q[1];this.z[i]=q[2];if(i)this.s[i]=this.s[i-1]+Math.max(1e-3,Math.hypot(q[0]-p[i-1][0],q[2]-p[i-1][2]));});this.L=this.s[n-1];this.last=this.first=null;}
  at(s,o){const S=this.s,n=this.n;let i=0;if(n>2){if(n<9){while(i<n-2&&S[i+1]<s)i++;}else{let b=n-1;while(b-i>1){const m=i+b>>1;if(S[m]<=s)i=m;else b=m;}}}const l=S[i+1]-S[i],t=(s-S[i])/l,X=this.x,Y=this.y,Z=this.z;o.dx=(X[i+1]-X[i])/l;o.dz=(Z[i+1]-Z[i])/l;o.x=X[i]+(X[i+1]-X[i])*t;o.y=Y[i]+(Y[i+1]-Y[i])*(t<0?0:t>1?1:t);o.z=Z[i]+(Z[i+1]-Z[i])*t;return o;}
}
// a curve that leaves a along its heading and arrives at b along its own
const bend=(a,b)=>{const d=Math.hypot(b.x-a.x,b.z-a.z),k=Math.max(d,.05)*(.36+.10*Math.abs(wrap(Math.atan2(b.dx,b.dz)-Math.atan2(a.dx,a.dz)))/PI),n=Math.max(2,Math.min(22,Math.round(d/1.6)))+1,p=[];if(d<.6)return[[a.x,a.y,a.z],[a.x+b.dx*Math.max(d,.06),b.y,a.z+b.dz*Math.max(d,.06)]];for(let i=0;i<n;i++){const t=i/(n-1),u=1-t,A=u*u*u,B=3*u*u*t,C=3*u*t*t,D=t*t*t;p.push([A*a.x+B*(a.x+a.dx*k)+C*(b.x-b.dx*k)+D*b.x,a.y+(b.y-a.y)*t,A*a.z+B*(a.z+a.dz*k)+C*(b.z-b.dz*k)+D*b.z]);}return p;};
const WIDE=2.25;   // two paths nearer than this cannot be driven side by side
export function buildNet(geo,at,xway=null,decks=[]){const R=geo.roads,lanes=[],curves=[],nodes=[],zebras=[],links=[],h2=(a,b=0)=>{let h=Math.imul(a+17,374761393)^Math.imul(b+5,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
  // height of the bridges
  const dk=new Map();for(const d of decks)d.p.forEach((q,i)=>{const k=Math.floor(q[0]/16)*4096+Math.floor(q[1]/16);(dk.get(k)||dk.set(k,[]).get(k)).push([q[0],q[1],d.W,.09+(d.big?1.3*Math.sin(PI*i/(d.p.length-1)):0)]);});
  const hy=(x,z)=>{let b=1e9,y=0;const i=Math.floor(x/16),j=Math.floor(z/16);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const q of dk.get((i+a)*4096+j+c)||[]){const d=Math.hypot(q[0]-x,q[1]-z);if(d<b&&d<q[2]+1.6){b=d;y=q[3];}}return y;};
  const use=q=>q.L>4&&(q.k>=3&&q.k<9||q.k===2&&q.c!=='pedestrian'&&q.c!=='living_street'&&!q.br&&q.w>=2.15);
  // ---------- junctions: gaps that touch are one place ----------
  const par=[],find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;},mk=()=>par.push(par.length)-1,join=(a,b)=>{a=find(a);b=find(b);if(a!==b)par[a]=b;},ends=new Map(),key=(x,z)=>Math.round(x/1.5)+'_'+Math.round(z/1.5);
  for(const q of R){if(!use(q))continue;q.M=q.M||[];q.free=q.free||[[0,q.L]];q.gid=q.M.map(mk);}
  const gap=(q,s)=>{for(let i=0;i<q.M.length;i++)if(s>=q.M[i][0]-.5&&s<=q.M[i][1]+.5)return q.gid[i];return -1;};
  const joins=[];for(const q of R){if(!use(q))continue;q.M.forEach((m,i)=>{for(const c of m[3]){const o=R[c[3]];if(!use(o))continue;const g=gap(o,c[4]);if(g>=0)join(q.gid[i],g);else if(o.k>=3&&q.k===2)joins.push([q,i,o,c[4]]);}});
    const n=q.p.length;for(const e of [0,1]){const s=e?q.L:0;let g=gap(q,s);if(g<0){g=mk();(q.ge||(q.ge=[-1,-1]))[e]=g;}const x=q.p[e?n-2:0],z=q.p[e?n-1:1];for(const k of [key(x,z)]){const o=ends.get(k);if(o!==undefined)join(o,g);else ends.set(k,g);}}}
  const byG=new Map(),node=g=>{g=find(g);let n=byG.get(g);if(!n){n={i:nodes.length,x:0,z:0,in:[],out:[],occ:[],signal:false,T:0,ax:0,wide:0,zeb:[]};byG.set(g,n);nodes.push(n);}return n;};
  // ---------- zebras, the same places as the paint in plan.js ----------
  const zk=new Map();for(const q of R){if(!q.M||q.br||q.k<3||q.k===9)continue;for(const m of q.M)if(m[2]>=3)for(const [e,d] of [[m[0],1],[m[1],-1]]){if(e<2||e>q.L-2)continue;const [x,z,dx,dz]=at(q,e+d*4.2),Z={i:zebras.length,x,z,dx,dz,w:q.w,q:q.i,node:null,group:0,cars:0,n:0};zebras.push(Z);zk.set(q.i+'_'+e.toFixed(2),Z);}}
  // ---------- lanes ----------
  const P={};for(const q of R){if(!use(q))continue;const small=q.k===2,N=small?1:lanesOf(q),dirs=q.ow?[1]:small?[h2(q.i)>.5?1:-1]:[1,-1];q.links=[];
    q.free.forEach(([a,b],fi)=>{if(b-a<1)return;let g0=gap(q,a-1),g1=gap(q,b+1);if(a<.5)g0=q.ge?q.ge[0]:-1;if(b>q.L-.5)g1=q.ge?q.ge[1]:-1;if(g0<0||g1<0)return;
      for(const d of dirs){const A=node(d>0?g0:g1),B=node(d>0?g1:g0),k={i:links.length,q,a,b,d,A,B,lanes:[],w:q.w,k:q.k,big:!small,z0:zk.get(q.i+'_'+(d>0?a:b).toFixed(2)),z1:zk.get(q.i+'_'+(d>0?b:a).toFixed(2))};
        const nm=[...q.name||''].reduce((h,c)=>h*31+c.charCodeAt(0)|0,q.k*7);k.park=!small&&N>=3&&q.ow&&b-a>46&&!q.br&&h2(nm)<.6;   // the kerb lane of some avenues belongs to those who stop
        for(let l=k.park?1:0;l<N;l++){const o=small?0:q.ow?-q.w+(l+.5)*2*q.w/N:-q.w+(l+.5)*q.w/N,p=[],S=d>0?[a,...q.S.filter(s=>s>a+.4&&s<b-.4),b]:[b,...q.S.filter(s=>s>a+.4&&s<b-.4).reverse(),a],V=S.map(s=>{const v=at(q,s);return[v[0],v[1],v[2]*d,v[3]*d];});
          // a point where the street bends: along the bisector
          S.forEach((s,i)=>{const v=V[i];let ax=v[2],az=v[3],m=1;if(i>0&&i<S.length-1){const e=at(q,s-d*.05),f=at(q,s+d*.05);ax=(e[2]+f[2])*d;az=(e[3]+f[3])*d;const l=Math.hypot(ax,az)||1;ax/=l;az/=l;m=1/Math.max(.6,ax*f[2]*d+az*f[3]*d);}else{const e=at(q,s+(i?-d:d)*.05);ax=e[2]*d;az=e[3]*d;}p.push([v[0]-az*o*m,0,v[1]+ax*o*m]);});
          const L=[];for(let i=0;i<p.length;i++){if(i){const e=p[i-1],f=p[i],n=q.br?Math.ceil(Math.hypot(f[0]-e[0],f[2]-e[2])/6):1;for(let j=1;j<n;j++)L.push([e[0]+(f[0]-e[0])*j/n,0,e[2]+(f[2]-e[2])*j/n]);}L.push(p[i]);}for(const v of L)v[1]=hy(v[0],v[2]);
          const ln=new Line(L);Object.assign(ln,{i:lanes.length,kind:0,link:k,l,o,node:B,conns:[],v:small?6:q.k===4?12.5:10.5,off:[]});lanes.push(ln);k.lanes.push(ln);}
        links.push(k);q.links.push(k);A.out.push(k);B.in.push(k);k.at0=k.lanes[0].at(0,{});k.at1=k.lanes[0].at(k.lanes[0].L,{});k.h0=Math.atan2(k.at0.dx,k.at0.dz);k.h1=Math.atan2(k.at1.dx,k.at1.dz);k.nl=N;}});}
  // ---------- curves through the junctions ----------
  const pa={},pb={},curve=(a,s0,b,s1,n,turn)=>{a.at(s0,pa);b.at(s1,pb);const c=new Line(bend({...pa},{...pb}));Object.assign(c,{i:curves.length,kind:1,from:a,out:b,node:n,turn,foes:[],zeb:[],sib:new Map(),v:turn===0?12:turn===1?(b.link.big?5:3.6):6.4,s0,s1});curves.push(c);return c;};
  for(const n of nodes){let c=0;for(const k of [...n.in.map(k=>k.at1),...n.out.map(k=>k.at0)]){n.x+=k.x;n.z+=k.z;c++;}n.x/=c||1;n.z/=c||1;
    const B=n.in.filter(k=>k.big),big=B.length>0;if(big){const m=B.reduce((a,b)=>b.w+b.k*2>a.w+a.k*2?b:a);n.ax=m.h1;for(const k of [...n.in,...n.out])k.group=half((k.B===n?k.h1:k.h0)-n.ax)<PI/4?0:1;n.signal=n.in.some(k=>k.big&&k.z1)&&new Set([...B,...n.out.filter(k=>k.big)].map(k=>k.B===n?half(k.h1-n.ax)<PI/4:half(k.h0-n.ax)<PI/4)).size>1;}
    for(const i of n.in){i.cs=[];for(const o of n.out){if(o.q===i.q&&o.d!==i.d&&n.in.length+n.out.length>2)continue;const a=wrap(o.h0-i.h1),far=Math.hypot(o.at0.x-i.at1.x,o.at0.z-i.at1.z);if(Math.abs(a)>2.62)continue;
          // is it ahead at all?
          const fx=(o.at0.x-i.at1.x)*i.at1.dx+(o.at0.z-i.at1.z)*i.at1.dz;if(fx<-1&&far>2)continue;const side=Math.atan2(o.at0.x-i.at1.x,o.at0.z-i.at1.z),bear=far>2?wrap(side-i.h1):0;const turn=Math.abs(a)<.62?0:a>0?1:2;   // z runs south: a growing heading is a turn to the left
          if(turn===0&&Math.abs(bear)>1.0&&far>6)continue;if(!i.big&&o.big)continue;i.cs.push([o,turn]);}}
    for(const i of n.in){const st=i.cs.filter(c=>c[1]===0),N=i.lanes.length;if(st.length>1)st.sort((a,b)=>Math.abs(wrap(a[0].h0-i.h1))+Math.abs(a[0].w-i.w)*.12-Math.abs(wrap(b[0].h0-i.h1))-Math.abs(b[0].w-i.w)*.12);
      for(const [o,t] of i.cs){const M=o.lanes.length;if(t===1&&(o.big||!i.big))curve(i.lanes[0],i.lanes[0].L,o.lanes[0],0,n,1).way=o;else if(t===2&&(o.big||!i.big))curve(i.lanes[N-1],i.lanes[N-1].L,o.lanes[M-1],0,n,2).way=o;else if(t===0&&o===st[0][0])for(let l=0;l<N;l++){const m=l<M?l:M-1;if(l>=M&&i.cs.some(c=>c[1]===2&&c[0].big))continue;curve(i.lanes[l],i.lanes[l].L,o.lanes[m],0,n,0).way=o;}
        else if(t===0)curve(i.lanes[wrap(o.h0-i.h1)>0?0:N-1],i.lanes[0].L*0+i.lanes[wrap(o.h0-i.h1)>0?0:N-1].L,o.lanes[wrap(o.h0-i.h1)>0?0:M-1],0,n,0).way=o;}}}
  // lanes that would run through a house are shut
  if(geo.inside)for(const l of lanes){let n=0;for(let i=0;i+1<l.n;i++){const d=l.s[i+1]-l.s[i],m=Math.ceil(d/2.5);for(let j=0;j<m;j++)if(geo.inside(l.x[i]+(l.x[i+1]-l.x[i])*j/m,l.z[i]+(l.z[i+1]-l.z[i])*j/m)>=0)n++;}l.shut=n>3;}
  // no hairpins and nothing through a wall, unless it is the only way on
  if(geo.inside){const bad=c=>{if(c.from.shut||c.out.shut)return true;const d=Math.hypot(c.x[c.n-1]-c.x[0],c.z[c.n-1]-c.z[0]);if(d>.6&&c.L>d*1.75)return true;for(let i=0;i<c.n;i++)if(geo.inside(c.x[i],c.z[i])>=0)return true;return false;},cnt=new Map();for(const c of curves)c.bad=bad(c);let w=0;for(const c of curves)if(!c.bad)curves[c.i=w++]=c;curves.length=w;}
  // small streets open into the big ones: always to the left, over the pavement, when there is room
  const sj=new Set();for(const [q,mi,o,s] of joins){const n=node(q.gid[mi]);for(const k of o.links||[]){if(s<k.a+14||s>k.b-14)continue;const sd=k.d>0?s-k.a:k.b-s;
      for(const i of n.in){if(i.big)continue;const id='i'+i.i+'_'+k.i;if(sj.has(id))continue;const L=k.lanes[0];L.at(sd*L.L/(k.b-k.a),pa);const cr=i.at1.dx*pa.dz-i.at1.dz*pa.dx,r=(i.at1.x-pa.x)*-pa.dz+(i.at1.z-pa.z)*pa.dx;if(k.park||Math.abs(cr)<.6||r>-1||Math.hypot(i.at1.x-pa.x,i.at1.z-pa.z)>q.w+o.w+14)continue;const s1=sd*L.L/(k.b-k.a)+7;if(s1>L.L-10)continue;sj.add(id);const c=curve(i.lanes[0],i.lanes[0].L,L,s1,n,1);c.way=k;c.merge=true;n.side=true;}
      for(const i of n.out){if(i.big)continue;const id='o'+i.i+'_'+k.i;if(sj.has(id))continue;const L=k.lanes[0];L.at(sd*L.L/(k.b-k.a),pa);const r=(i.at0.x-pa.x)*-pa.dz+(i.at0.z-pa.z)*pa.dx,cr=Math.abs(i.at0.dx*pa.dz-i.at0.dz*pa.dx);if(k.park||r>-1||cr<.6||Math.hypot(i.at0.x-pa.x,i.at0.z-pa.z)>q.w+o.w+14)continue;const s0=sd*L.L/(k.b-k.a)-7;if(s0<12)continue;sj.add(id);const c=curve(L,s0,i.lanes[0],0,n,1);c.way=i;c.exit=true;L.off.push(c);}}}
  for(const l of lanes)l.off.sort((a,b)=>a.s0-b.s0);
  // the expressway: its own places, 12 m up or down in the cutting
  if(xway){const X=new Map(),xn=o=>{let n=X.get(o);if(!n)X.set(o,n={i:nodes.length,x:o.x,z:o.z,in:[],out:[],occ:[],signal:false,T:0,ax:0,zeb:[],high:true}),nodes.push(n);return n;};const o={};
    for(const e of xway.E){const p=e.path;if(p.len<22)continue;const A=xn(e.a),B=xn(e.b),k={i:links.length,q:null,A,B,lanes:[],w:e.w,k:9,big:true,high:true};for(const [l,off] of [-1.62,1.62].entries()){const t0=e.a.out.length+e.a.inn.length>2?9:2,t1=e.b.out.length+e.b.inn.length>2?9:2,m=Math.max(2,Math.ceil((p.len-t0-t1)/7)),pt=[];for(let i=0;i<=m;i++){p.pos(t0+(p.len-t0-t1)*i/m,o);pt.push([o.x-o.dz*off,o.y+.02,o.z+o.dx*off]);}const ln=new Line(pt);Object.assign(ln,{i:lanes.length,kind:0,link:k,l,o:off,node:B,conns:[],v:l?19:16.5,off:[]});lanes.push(ln);k.lanes.push(ln);}links.push(k);A.out.push(k);B.in.push(k);}
    for(const n of X.values())for(const i of n.in)for(const u of n.out)for(let l=0;l<2;l++){const c=curve(i.lanes[l],i.lanes[l].L,u.lanes[l],0,n,0);c.way=u;c.v=16;}
    {const K=xway.K,o={};for(const d of [1,-1]){const n=[0,1].map(()=>{const n={i:nodes.length,x:0,z:0,in:[],out:[],occ:[],zeb:[],high:true};nodes.push(n);return n;}),pt=[],m=Math.ceil(K.len/7);for(let i=0;i<=m;i++){const s=K.len*i/m;K.pos(d>0?s:K.len-s,o);pt.push([o.x+o.dz*d*3.4,o.y+.02,o.z-o.dx*d*3.4]);}const k={i:links.length,q:null,A:n[0],B:n[1],lanes:[],w:4,k:9,big:true,high:true},ln=new Line(pt);Object.assign(ln,{i:lanes.length,kind:0,link:k,l:0,o:0,node:n[1],conns:[],v:14,off:[]});lanes.push(ln);k.lanes.push(ln);links.push(k);n[0].out.push(k);n[1].in.push(k);}}}
  // ---------- which curves cross, and which zebras they cross ----------
  const byN=new Map();for(const c of curves){(byN.get(c.node)||byN.set(c.node,[]).get(c.node)).push(c);if(!c.exit)c.from.conns.push(c);c.bx=[1e9,-1e9,1e9,-1e9];for(let i=0;i<c.n;i++){c.bx[0]=Math.min(c.bx[0],c.x[i]);c.bx[1]=Math.max(c.bx[1],c.x[i]);c.bx[2]=Math.min(c.bx[2],c.z[i]);c.bx[3]=Math.max(c.bx[3],c.z[i]);}}
  const apart=(a,b,c,d)=>Math.min(c,d)-Math.max(a,b)>WIDE||Math.min(a,b)-Math.max(c,d)>WIDE;
  const segD=(a,i,b,j)=>{if(apart(a.x[i],a.x[i+1],b.x[j],b.x[j+1])||apart(a.z[i],a.z[i+1],b.z[j],b.z[j+1]))return 1e6; // distance between two short pieces, exact only below WIDE
    const pt=(x,z,l,j)=>{const ax=l.x[j],az=l.z[j],dx=l.x[j+1]-ax,dz=l.z[j+1]-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(ax+dx*t-x,az+dz*t-z);},x1=a.x[i],z1=a.z[i],x2=a.x[i+1],z2=a.z[i+1],x3=b.x[j],z3=b.z[j],x4=b.x[j+1],z4=b.z[j+1],o=(x,z,u,v,p,q)=>(u-x)*(q-z)-(v-z)*(p-x);
    if(o(x1,z1,x2,z2,x3,z3)*o(x1,z1,x2,z2,x4,z4)<0&&o(x3,z3,x4,z4,x1,z1)*o(x3,z3,x4,z4,x2,z2)<0)return 0;return Math.min(pt(x1,z1,b,j),pt(x2,z2,b,j),pt(x3,z3,a,i),pt(x4,z4,a,i));};
  for(const [n,C] of byN){n.curves=C;for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j];if(a.bx[0]>b.bx[1]+3||b.bx[0]>a.bx[1]+3||a.bx[2]>b.bx[3]+3||b.bx[2]>a.bx[3]+3)continue;
        if(a.from===b.from){let s=0;for(let p=0;p+1<a.n;p++){let d=1e9;for(let q=0;q+1<b.n;q++)d=Math.min(d,segD(a,p,b,q));if(d<WIDE)s=a.s[p+1];else break;}a.sib.set(b,s);b.sib.set(a,s);if(a.out!==b.out)continue;}
        let hit=false;for(let p=0;p+1<a.n&&!hit;p++)for(let q=0;q+1<b.n;q++)if(segD(a,p,b,q)<WIDE){hit=true;break;}if(hit){a.foes.push(b);b.foes.push(a);}}
    for(const c of C){const a=c.from.link,b=c.out.link,Z=[];if(a.z1&&!c.exit)Z.push(a.z1);if(b.z0&&!c.merge)Z.push(b.z0);c.zeb=Z;for(const z of Z){z.node=n;}
      c.wait=c.turn===2&&n.signal?n.in.filter(k=>k!==a&&k.big&&k.group===a.group&&Math.abs(wrap(k.h1-a.h1))>2):[];}}
  for(const n of nodes){for(const k of n.in)if(k.z1){k.z1.node=n;k.z1.group=k.group||0;n.zeb.push(k.z1);}for(const k of n.out)if(k.z0){k.z0.node=n;k.z0.group=k.group||0;if(!n.zeb.includes(k.z0))n.zeb.push(k.z0);}
    if(n.signal){const w=[4,4];let r=[0,0];for(const k of n.in)if(k.big)w[k.group]=Math.max(w[k.group],k.w+k.k);for(const c of n.curves||[])if(c.turn===2&&c.from.link.big)r[c.from.link.group]=1;const cross=[0,0];for(const z of n.zeb)cross[1-z.group]=Math.max(cross[1-z.group],z.w*2/1.25+5);n.g=[Math.max(20,cross[0],w[0]*1.7),Math.max(15,cross[1],w[1]*1.35)];n.a=[r[0]?6:0,r[1]?5:0];n.T=n.g[0]+n.a[0]+n.g[1]+n.a[1]+4*3+2*2;n.off=((n.x*Math.sin(n.ax)+n.z*Math.cos(n.ax))/11%n.T+n.T)%n.T;}}
  // main 2 green 1 amber 0 red; arrow: right turn; left: seconds of green that remain (for people on foot); next: seconds until green
  const state=(n,g,t,o)=>{const u0=(t+n.off)%n.T,s0=n.g[0]+3+n.a[0]+(n.a[0]?3:0)+2,u=g?((u0-s0)+n.T)%n.T:u0,G=n.g[g],A=n.a[g];o.main=u<G?2:u<G+3?1:0;o.arrow=A>0&&u>=G+3&&u<G+3+A;o.left=u<G?G-u:0;o.next=u<G?0:n.T-u;return o;};
  for(const n of nodes)if(n.signal){n.T=n.g[0]+n.a[0]+(n.a[0]?3:0)+n.g[1]+n.a[1]+(n.a[1]?3:0)+10;n.off=((n.off%n.T)+n.T)%n.T;}
  for(const l of lanes)l.end=!l.conns.length;
  // the part of the net where every place can be reached from every other (links; lanes of a street count as one)
  {const reach=(k0,back)=>{const S=new Set([k0]),Q=[k0];while(Q.length){const k=Q.pop(),N=back?k.prev:k.next;for(const o of N)if(!S.has(o)){S.add(o);Q.push(o);}}return S;};for(const k of links){k.next=new Set();k.prev=new Set();}for(const c of curves)if(!c.merge&&!c.exit&&c.from.link.big&&c.out.link.big){c.from.link.next.add(c.out.link);c.out.link.prev.add(c.from.link);}let best=new Set();for(const k of links.filter(k=>k.big&&!k.high&&k.B.signal).sort((a,b)=>Math.hypot(a.B.x,a.B.z)-Math.hypot(b.B.x,b.B.z)).slice(0,6)){const a=reach(k,0),b=reach(k,1),c=new Set([...a].filter(x=>b.has(x)));if(c.size>best.size)best=c;}for(const k of links)k.main=best.has(k);}
  return{lanes,curves,nodes,zebras,links,state,hy,h2};}
// ---------- the way from one place to another along the lanes ----------
export function way(net,a,b,o={}){const p={},near=(x,z,out)=>{let B=null,bd=1e9;for(const l of net.lanes){if(l.shut||!l.link.main)continue;for(let i=0;i+1<l.n;i++){const ax=l.x[i],az=l.z[i],dx=l.x[i+1]-ax,dz=l.z[i+1]-az,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/L)),d=Math.hypot(ax+dx*t-x,az+dz*t-z)+(l.l?0:.5);if(d<bd){bd=d;B=[l,l.s[i]+Math.sqrt(L)*t];}}}return B;};
  const A=near(a.x,a.z),Z=near(b.x,b.z);if(!A||!Z)return null;const cost=new Map([[A[0],-A[1]]]),from=new Map(),Q=[[0,A[0]]],done=new Set();
  while(Q.length){let m=0;for(let i=1;i<Q.length;i++)if(Q[i][0]<Q[m][0])m=i;const l=Q[m][1];Q[m]=Q.at(-1);Q.pop();if(done.has(l)||l.shut)continue;done.add(l);if(l===Z[0]&&(l!==A[0]||Z[1]>A[1]))break;const g=cost.get(l)+l.L;
    // the other lanes of the same street are as good as this one
    for(const s of l.link.lanes)for(const c of s.conns){if(c.merge||c.out.link.high!==l.link.high||!c.out.link.main)continue;const k=g+c.L+(s===l?0:6)+(c.turn?14:0);if(k<(cost.get(c.out)??1e9)){cost.set(c.out,k);from.set(c.out,[l,s,c]);Q.push([k+Math.hypot(c.out.x[0]-b.x,c.out.z[0]-b.z),c.out]);}}}
  if(!done.has(Z[0]))return null;const seq=[];let l=Z[0],g=0;while(l!==A[0]||!seq.length&&Z[1]<A[1]){const f=from.get(l);if(!f||g++>900)break;seq.unshift([f,l]);l=f[0];if(l===A[0])break;}
  const pts=[],used=[],run=(l,m,s0,s1)=>{ // along a lane, changing to lane m over the last stretch
      used.push(l);if(m!==l)used.push(m);const n=Math.max(1,Math.ceil((s1-s0)/5)),q={};for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,t=m===l?0:Math.max(0,Math.min(1,(i/n-.15)/.6)),k=t*t*(3-2*t);l.at(s,p);m.at(Math.min(m.L,s*m.L/l.L),q);pts.push([p.x+(q.x-p.x)*k,p.y,p.z+(q.z-p.z)*k]);}};let s=A[1],cur=A[0];
  for(const [f,to] of seq){run(cur,f[1],Math.min(s,cur.L-1),cur.L);const c=f[2];for(let i=1;i<c.n-1;i++)pts.push([c.x[i],c.y[i],c.z[i]]);used.push(c);cur=to;s=0;}run(cur,cur,Math.min(s,Z[1]-.5),Z[1]);
  // even steps of 3 m, nothing that goes back, corners eased
  const o1=[pts[0]];for(const v of pts){const e=o1.at(-1),d=Math.hypot(v[0]-e[0],v[2]-e[2]);if(d<1.2)continue;if(o1.length>1){const f=o1.at(-2);if((v[0]-e[0])*(e[0]-f[0])+(v[2]-e[2])*(e[2]-f[2])<-.2*d*Math.hypot(e[0]-f[0],e[2]-f[2])){if(o1.length>2)o1.pop();if(Math.hypot(v[0]-o1.at(-1)[0],v[2]-o1.at(-1)[2])<1.2)continue;const g=o1.at(-1),h=o1.at(-2);if(h&&(v[0]-g[0])*(g[0]-h[0])+(v[2]-g[2])*(g[2]-h[2])<0)continue;}}o1.push(v);}
  const L1=new Line(o1),n=Math.max(2,Math.round(L1.L/3)),e=[];for(let i=0;i<=n;i++){L1.at(L1.L*i/n,p);e.push([p.x,p.y,p.z]);}for(let k=0;k<4;k++)for(let i=1;i<n;i++)for(const j of [0,2])e[i][j]=e[i][j]*.5+(e[i-1][j]+e[i+1][j])*.25;
  const r=new Line(e);r.used=used;return r;}
