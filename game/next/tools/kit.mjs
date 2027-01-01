// Modelling kit for the aircraft: chamfered solids, lofts, lathes and sweeps with creased, area-weighted normals, baked occlusion, compact binary out.
import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';
export const V=(x,y,z)=>new T.Vector3(x,y,z),D=Math.PI/180;
const ar=v=>Array.isArray(v)?v:[v.x,v.y,v.z];
export class Kit{
  constructor(){this.O=[];this.mat=0;this.bone=0;this.st=[new T.Matrix4()];}
  M(m){this.mat=m;return this;}
  at(p,r,fn,sc){const m=new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...(r||[0,0,0]))),V(...(sc||[1,1,1])));this.st.push(this.st.at(-1).clone().multiply(m));fn();this.st.pop();}
  // f: list of [a,b,c,edge]; closed solids are oriented outward by signed volume
  put(f,o={}){let vol=0;const a=V(),b=V(),c=V();for(const t of f){a.set(...t[0]);b.set(...t[1]);c.set(...t[2]);vol+=a.dot(b.cross(c));}
    for(const t of o.vf||[]){a.set(...t[0]);b.set(...t[1]);c.set(...t[2]);vol+=a.dot(b.cross(c));}   // caps that only close the volume of a shell
    const m=this.st.at(-1),fl=(o.flip?!(vol<0&&!o.open):(vol<0&&!o.open))!==(m.determinant()<0);const P=[],E=[];
    for(const t of f){const q=(fl?[t[0],t[2],t[1]]:t.slice(0,3)).map(v=>V(...v).applyMatrix4(m));if(q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).length()<1e-9)continue;q.forEach(v=>P.push(v.x,v.y,v.z));E.push(t[3]||0);}
    this.O.push({P,E,mat:o.mat??this.mat,bone:o.bone??this.bone,cr:o.cr??40,glass:o.glass||0,lean:o.lean||0});}
  sym(fn,both){const n=this.O.length;fn(1);const k=this.O.length;for(let i=n;i<k;i++){const o=this.O[i],P=[];for(let j=0;j<o.P.length;j+=9)for(const c of [0,6,3])P.push(-o.P[j+c],o.P[j+c+1],o.P[j+c+2]);this.O.push({...o,P,mat:both&&both[o.mat]!==undefined?both[o.mat]:o.mat});}}
  box(p,d,c=.01,r,o={}){const sd=[...d].sort((a,b)=>b-a);if(sd[1]<.115||sd[2]<.011||(this.lite&&sd[1]<.2))c=0;   // small parts: plain boxes, the chamfer would be under a pixel
    const [w,h,l]=d.map(v=>v/2),F=[];c=Math.min(c,w*.9,h*.9,l*.9);const vx=(x,y,z)=>[x*w,y*(h-c),z*(l-c)],vy=(x,y,z)=>[x*(w-c),y*h,z*(l-c)],vz=(x,y,z)=>[x*(w-c),y*(h-c),z*l];
    const q=(a,b,c,d,e)=>{const n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))),m=V(...a).add(V(...c));n.dot(m)<0?F.push([a,c,b,e],[a,d,c,e]):F.push([a,b,c,e],[a,c,d,e]);};
    for(const s of[-1,1]){q(vx(s,-1,-1),vx(s,1,-1),vx(s,1,1),vx(s,-1,1),0);q(vy(-1,s,-1),vy(1,s,-1),vy(1,s,1),vy(-1,s,1),0);q(vz(-1,-1,s),vz(1,-1,s),vz(1,1,s),vz(-1,1,s),0);
      if(c)for(const t of[-1,1]){q(vx(s,t,-1),vx(s,t,1),vy(s,t,1),vy(s,t,-1),1);q(vx(s,-1,t),vx(s,1,t),vz(s,1,t),vz(s,-1,t),1);q(vy(-1,s,t),vy(1,s,t),vz(1,s,t),vz(-1,s,t),1);
        for(const u of[-1,1]){const a=vx(s,t,u),b=vy(s,t,u),d=vz(s,t,u),n=V(...b).sub(V(...a)).cross(V(...d).sub(V(...a)));F.push(n.dot(V(s,t,u))<0?[a,d,b,1]:[a,b,d,1]);}}}
    this.at(p,r,()=>this.put(F,{cr:50,...o}));}
  // chamfered bar between two points
  bar(a,b,w,h,c=.006,o={}){a=V(...a);b=V(...b);const l=a.distanceTo(b),m=new T.Matrix4(),z=b.clone().sub(a).normalize(),up=o.up?V(...o.up):Math.abs(z.y)>.95?V(1,0,0):V(0,1,0),x=up.clone().cross(z).normalize(),y=z.clone().cross(x);m.makeBasis(x,y,z).setPosition(a.add(b).multiplyScalar(.5));this.st.push(this.st.at(-1).clone().multiply(m));this.box([0,0,0],[w,h,l],c,null,o);this.st.pop();}
  loft(S,o={}){const F=[],n=S[0].length;S=S.map(s=>s.map(ar));for(let i=0;i<S.length-1;i++)for(let j=0;j<n-(o.openRing?1:0);j++){const k=(j+1)%n,a=S[i][j],b=S[i][k],c=S[i+1][k],d=S[i+1][j],e=o.edge?o.edge(i,j):0;
      // split along the shorter diagonal
      if(V(...a).distanceTo(V(...c))<=V(...b).distanceTo(V(...d)))F.push([a,b,c,e],[a,c,d,e]);else F.push([a,b,d,e],[b,c,d,e]);}
    // caps: side walls run each end ring forwards at S[0] and backwards at the far end, so caps run the other way
    const cap=(s,far)=>{const q=[0,1,2].map(i=>Math.max(...s.map(p=>p[i]))-Math.min(...s.map(p=>p[i]))),k=q.indexOf(Math.min(...q)),u=(k+1)%3,v=(k+2)%3,co=s.map(p=>new T.Vector2(p[u],p[v])),sg=Math.sign(T.ShapeUtils.area(co));
      for(const f of T.ShapeUtils.triangulateShape(co.map(p=>p.clone()),[])){const g=Math.sign(T.ShapeUtils.area(f.map(i=>co[i])));if(!g)continue;const t=f.map(i=>s[i]);F.push((g===sg)===!!far?[...t,0]:[t[0],t[2],t[1],0]);}};
    let vf;if(!o.openRing){if(o.capA!==false)cap(S[0],0);if(o.capB!==false)cap(S.at(-1),1);if(o.shell){const n0=F.length;if(o.capA===false)cap(S[0],0);if(o.capB===false)cap(S.at(-1),1);vf=F.splice(n0);}}this.put(F,{cr:42,open:!o.shell&&(o.capA===false||o.capB===false)?o.open??1:0,...o,vf});}
  // polygon plate with chamfered rim. ax: thickness axis. poly: [[u,v]] -> x:(z,y) y:(x,z) z:(x,y)
  plate(poly,ax,c0,th,c=.006,o={}){const n=poly.length,A=T.ShapeUtils.area(poly.map(p=>new T.Vector2(...p)))>0?1:-1;const off=d=>poly.map((p,i)=>{const a=poly[(i+n-1)%n],b=poly[(i+1)%n];let u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]];const lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1;const n1=[-u[1]/lu*A,u[0]/lu*A],n2=[-v[1]/lv*A,v[0]/lv*A];const k=1+n1[0]*n2[0]+n1[1]*n2[1];return[p[0]+(n1[0]+n2[0])/Math.max(k,.35)*d,p[1]+(n1[1]+n2[1])/Math.max(k,.35)*d];});
    const f={x:(q,t)=>[t,q[1],q[0]],y:(q,t)=>[q[0],t,q[1]],z:(q,t)=>[q[0],q[1],t]}[ax],h=th/2,I=off(c);this.loft([I.map(q=>f(q,c0-h)),poly.map(q=>f(q,c0-h+c)),poly.map(q=>f(q,c0+h-c)),I.map(q=>f(q,c0+h))],{cr:50,edge:i=>i!==1,...o});}
  // profile [[r,t]] revolved round the axis a->b (t in metres from a) or +z
  lathe(pr,n=16,o={}){const S=pr.map(([r,t])=>Array.from({length:n},(_,i)=>{const a=(i+(o.ph||0))/n*Math.PI*2;return[Math.cos(a)*r,Math.sin(a)*r,t];}));const F=[];for(let i=0;i<S.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n;F.push([S[i][j],S[i][k],S[i+1][k],o.edge&&o.edge(i)?1:0],[S[i][j],S[i+1][k],S[i+1][j],o.edge&&o.edge(i)?1:0]);}const cl=pr[0][0]<1e-6&&pr.at(-1)[0]<1e-6;if(o.shell){const vf=[];for(const[s,b]of[[S[0],1],[S.at(-1),0]])for(let j=1;j<n-1;j++)vf.push(b?[s[0],s[j+1],s[j]]:[s[0],s[j],s[j+1]]);this.put(F,{cr:38,...o,vf,open:0});return;}this.put(F,{cr:38,open:!cl,...o});}
  axis(a,b,fn){a=V(...a);const z=V(...b).sub(a),l=z.length();z.normalize();const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),z);this.st.push(this.st.at(-1).clone().multiply(new T.Matrix4().compose(a,q,V(1,1,1))));fn(l);this.st.pop();}
  cyl(a,b,r0,r1=r0,n=12,c=.006,o={}){if(Math.max(r0,r1)<.03){this.axis(a,b,l=>this.lathe([[0,0],[r0,0],[r1,l],[0,l]],Math.min(n,r0<.02?5:7),o));return;}n=Math.min(n,Math.max(r0,r1)<.06?8:Math.max(r0,r1)<.1?10:n);this.axis(a,b,l=>this.lathe([[0,0],[r0-c,0],[r0,c],[r1,l-c],[r1-c,l],[0,l]],n,{edge:i=>i===1||i===3,...o}));}
  ball(p,r,n=14,o={},sq=[1,1,1]){const m=Math.max(4,n>>1);this.at(p,o.rot,()=>this.lathe(Array.from({length:m+1},(_,i)=>[Math.sin(i/m*Math.PI)*r+(i===0||i===m?0:0),-Math.cos(i/m*Math.PI)*r].map((v,k)=>k===0&&(i===0||i===m)?0:v)),n,{cr:80,...o}),sq);}
  tube(pts,r,n=8,o={}){if(typeof r==='number'&&r<.013)n=4;pts=pts.map(p=>V(...p));if(o.sm){const c=new T.CatmullRomCurve3(pts,false,'centripetal');pts=c.getPoints(o.sm);}const S=[];let x=null;for(let i=0;i<pts.length;i++){const t=(pts[i+1]||pts[i]).clone().sub(pts[i-1]||pts[i]).normalize();if(!x)x=Math.abs(t.y)<.9?V(0,1,0):V(1,0,0);x.sub(t.clone().multiplyScalar(x.dot(t))).normalize();const y=t.clone().cross(x);const R=typeof r==='function'?r(i/(pts.length-1)):r;S.push(Array.from({length:n},(_,j)=>{const a=j/n*Math.PI*2;return ar(pts[i].clone().addScaledVector(x,Math.cos(a)*R).addScaledVector(y,Math.sin(a)*R));}));}this.loft(S,{cr:60,...o});}
}
// polygon with rounded corners: [x,y,r], every corner gets n+1 points so sections of one loft always match
export const rp=(pts,n=3)=>{const o=[],N=pts.length;pts.forEach((p,i)=>{const a=pts[(i+N-1)%N],b=pts[(i+1)%N],r=p[2]??0;const la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),ra=Math.min(r,la*.48),rb=Math.min(r,lb*.48),A=[p[0]+(a[0]-p[0])/la*ra,p[1]+(a[1]-p[1])/la*ra],B=[p[0]+(b[0]-p[0])/lb*rb,p[1]+(b[1]-p[1])/lb*rb];for(let k=0;k<=n;k++){const t=k/n,u=1-t,w=1.0;// near-circular rational quad
    const W=u*u+2*u*t*.75+t*t;o.push([(A[0]*u*u+p[0]*2*u*t*.75+B[0]*t*t)/W,(A[1]*u*u+p[1]*2*u*t*.75+B[1]*t*t)/W]);}});return o;};
// monotone cubic interpolation of station tables [[s,a,b,...]]
export const stations=(tab,step)=>{const n=tab.length,m=tab[0].length,at=s=>{let i=0;while(i<n-2&&s>tab[i+1][0])i++;const h=tab[i+1][0]-tab[i][0],t=(s-tab[i][0])/h,r=[s];const sl=(k,c)=>k<0||k>n-2?null:(tab[k+1][c]-tab[k][c])/(tab[k+1][0]-tab[k][0]);const tn=(k,c)=>{const a=sl(k-1,c),b=sl(k,c);return a===null?b:b===null?a:a*b<=0?0:2*a*b/(a+b);};
    for(let c=1;c<m;c++){const a=tab[i][c],b=tab[i+1][c],d=tn(i,c)*h,e=tn(i+1,c)*h,t2=t*t,t3=t2*t;r.push((2*t3-3*t2+1)*a+(t3-2*t2+t)*d+(3*t2-2*t3)*b+(t3-t2)*e);}return r;};
  const S=new Set(tab.map(t=>t[0]));for(let i=0;i<n-1;i++){const k=Math.max(1,Math.round((tab[i+1][0]-tab[i][0])/step));for(let j=1;j<k;j++)S.add(tab[i][0]+(tab[i+1][0]-tab[i][0])*j/k);}return[...S].sort((a,b)=>a-b).map(at);};
// symmetric airfoil, chord 0..1, returned as closed ring [u(chord),v(thickness)]
export const foil=(n=7,th=1,te=.04)=>{const up=[];for(let i=0;i<=n;i++){const x=(1-Math.cos(i/n*Math.PI))/2;up.push([x,(2.969*Math.sqrt(x)-1.26*x-3.516*x*x+2.843*x**3-1.036*x**4)*th*.5+te*th*.5*x]);}return[...up,...up.slice(1).reverse().map(p=>[p[0],-p[1]])];};
// ---------- finishing: normals, occlusion, indexing ----------
export function finish(parts,occluders,name,{rays=+process.env.RAYS||72,dist=2.2,bend=0}={}){
  const all=[];for(const o of occluders)for(const v of o.P)all.push(v);const bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(new Float32Array(all),3));const bvh=new MeshBVH(bg),ray=new T.Ray();
  const dirs=[];for(let i=0;i<rays;i++){const u=(i+.5)/rays,ph=i*2.399963;const r=Math.sqrt(u);dirs.push([r*Math.cos(ph),r*Math.sin(ph),Math.sqrt(1-u)]);}
  const map=new Map(),pos=[],nor=[],ao=[],mt=[],bn=[],ed=[],idx=[];let tris=0;const aoC=new Map();
  for(const o of parts){const n=o.P.length/9;tris+=n;const N=[],A=[],H=new Map();const key=i=>Math.round(o.P[i]*5e3)+','+Math.round(o.P[i+1]*5e3)+','+Math.round(o.P[i+2]*5e3);
    for(let f=0;f<n;f++){const p=o.P.slice(f*9,f*9+9),a=V(p[0],p[1],p[2]),c=V(p[3],p[4],p[5]).sub(a).cross(V(p[6],p[7],p[8]).sub(a)),l=c.length();A.push(l);N.push(c.divideScalar(l||1));for(let k=0;k<3;k++){const q=key(f*9+k*3);(H.get(q)||H.set(q,[]).get(q)).push(f);}}
    const cc=Math.cos(o.cr*D);for(let f=0;f<n;f++)for(let k=0;k<3;k++){const i=f*9+k*3,q=key(i),s=V();for(const g of H.get(q))if(N[g].dot(N[f])>cc)s.addScaledVector(N[g],A[g]);s.normalize();
      const nq=[s.x,s.y,s.z].map(v=>Math.round(v*127)),K=q+'|'+nq+'|'+o.mat+'|'+o.bone+'|'+o.E[f];let id=map.get(K);
      if(id===undefined){id=pos.length/3;map.set(K,id);pos.push(o.P[i],o.P[i+1],o.P[i+2]);nor.push(...nq);mt.push(o.mat);bn.push(o.bone);ed.push(o.E[f]*255);
        const t=V(Math.abs(s.x)<.9?1:0,Math.abs(s.x)<.9?0:1,0).cross(s).normalize(),b=s.clone().cross(t),bt=V();let h=0;ray.origin.set(o.P[i],o.P[i+1],o.P[i+2]).addScaledVector(s,.006);// nudge toward the face so seams are not self-occluded
        const g=V((o.P[f*9]+o.P[f*9+3]+o.P[f*9+6])/3,(o.P[f*9+1]+o.P[f*9+4]+o.P[f*9+7])/3,(o.P[f*9+2]+o.P[f*9+5]+o.P[f*9+8])/3);ray.origin.lerp(g.addScaledVector(s,.006),.06);
        for(const d of dirs){ray.direction.set(0,0,0).addScaledVector(t,d[0]).addScaledVector(b,d[1]).addScaledVector(s,d[2]);const r=bvh.raycastFirst(ray,T.DoubleSide),c=r&&r.distance<dist?1-(r.distance/dist)**1.0:0;h+=c;bt.addScaledVector(ray.direction,1-c);}ao.push(Math.round(255*(1-h/rays)));
        // shading normal leans to the open side by as much as the place is shut in: a lamp behind the hull no longer draws a line of light along an inner ledge
        if(bend&&bt.length()>1e-6){bt.normalize();const kk=bend*Math.max(0,Math.min(1,(h/rays-.30)*2.6));s.multiplyScalar(1-kk).addScaledVector(bt,kk).normalize();if(o.lean&&s.y>.3){s.x+=Math.sign(o.P[i])*o.lean;s.normalize();}const j=nor.length-3;nor[j]=Math.round(s.x*127);nor[j+1]=Math.round(s.y*127);nor[j+2]=Math.round(s.z*127);}}
      idx.push(id);}}
  console.log(name,tris,'triangles',pos.length/3,'vertices');return{name,pos,nor,ao,mt,bn,ed,idx};}
export function pack(ms){const M=[],B=[];let o=0;const add=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);const p=(4-b.length%4)%4;B.push(b,Buffer.alloc(p));const r=o;o+=b.length+p;return r;};
  for(const m of ms){const n=m.pos.length/3;M.push({k:m.name,n,i:m.idx.length,w:n>65535?4:2,o:[add(Int16Array.from(m.pos.map(v=>Math.round(v*2048)))),add(Int8Array.from(m.nor)),add(Uint8Array.from(m.ao)),add(Uint8Array.from(m.mt)),add(Uint8Array.from(m.bn)),add(Uint8Array.from(m.ed)),add(n>65535?Uint32Array.from(m.idx):Uint16Array.from(m.idx))]});}
  let h=Buffer.from(JSON.stringify(M));h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]);const l=Buffer.alloc(4);l.writeUInt32LE(h.length);return Buffer.concat([l,h,...B]);}
