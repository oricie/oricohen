// node tools/heli-import.mjs <glb> -> tools/heli-real.bin.gz : the airframe of "AH-64 Helicopter" by Arion Digital (CC BY 4.0,
// sketchfab.com/3d-models/56f54d3865d247c78b49c2b47454da86), laid on our own measured side view (tilt 7.6 degrees, 12.2 mm a unit),
// cut into loose parts, rotors and radar dome left out, rocket pods thinned. heli-model.mjs puts crew, cockpit, rotors and paint on it.
import fs from 'fs';import zlib from 'zlib';import * as T from 'three';import {MeshoptSimplifier as S} from 'meshoptimizer';await S.ready;
const b=fs.readFileSync(process.argv[2]),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),o=28+n;
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],c={SCALAR:1,VEC3:3}[a.type],w={5126:4,5125:4,5123:2}[a.componentType],st=v.byteStride||c*w,out=new Float64Array(a.count*c),d=o+(v.byteOffset||0)+(a.byteOffset||0);for(let i=0;i<a.count;i++)for(let k=0;k<c;k++){const q=d+i*st+k*w;out[i*c+k]=a.componentType===5126?b.readFloatLE(q):w===4?b.readUInt32LE(q):b.readUInt16LE(q);}return out;};
const A=-.1325,K=.0122,TY=-.425,TZ=8.2125,c=Math.cos(A),s=Math.sin(A),raw=[];
const go=(i,M,nm)=>{const N=j.nodes[i],m=new T.Matrix4();if(N.matrix)m.fromArray(N.matrix);else m.compose(new T.Vector3(...(N.translation||[0,0,0])),new T.Quaternion(...(N.rotation||[0,0,0,1])),new T.Vector3(...(N.scale||[1,1,1])));m.premultiply(M);
  if(N.mesh!==undefined)for(const p of j.meshes[N.mesh].primitives){const P=acc(p.attributes.POSITION),I=acc(p.indices),v=new T.Vector3(),W=[];for(let k=0;k<P.length;k+=3){v.set(P[k],P[k+1],P[k+2]).applyMatrix4(m);const x=-(v.x+9),y=v.y,z=-v.z;W.push(x*K,(y*c+z*s)*K+TY,(-y*s+z*c)*K+TZ);}raw.push({mesh:+(nm.match(/^Mesh(\d+)/)||[0,0])[1],mat:j.materials[p.material].name,P:W,I:[...I]});}
  (N.children||[]).forEach(q=>go(q,m,N.name||nm));};j.scenes[0].nodes.forEach(i=>go(i,new T.Matrix4(),''));
const out=[];
for(const r of raw){if(!r.mesh||(r.mesh>=20&&r.mesh<=29&&/diffuse|back_panel|Material/.test(r.mat)))continue;
  // weld, then loose parts
  const H=new Map(),id=[],V=[];for(let i=0;i<r.P.length;i+=3){const k=[0,1,2].map(q=>Math.round(r.P[i+q]*4000)).join();let q=H.get(k);if(q===undefined){q=V.length/3;H.set(k,q);V.push(r.P[i],r.P[i+1],r.P[i+2]);}id.push(q);}
  let I=[];for(let i=0;i<r.I.length;i+=3){const a=id[r.I[i]],d=id[r.I[i+1]],e=id[r.I[i+2]];if(a!==d&&d!==e&&a!==e)I.push(a,d,e);}
  if(r.mesh>=70){const [q]=S.simplifySloppy?S.simplify(new Uint32Array(I),new Float32Array(V),3,Math.round(I.length*.12/3)*3,.02):[I];I=[...q];}
  const U=Array.from({length:V.length/3},(_,i)=>i),f=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i;};for(let i=0;i<I.length;i+=3){U[f(I[i])]=f(I[i+1]);U[f(I[i+1])]=f(I[i+2]);}
  const G=new Map();for(let i=0;i<I.length;i+=3){const k=r.mesh>=70?0:f(I[i]);(G.get(k)||G.set(k,[]).get(k)).push(I[i],I[i+1],I[i+2]);}
  for(const q of G.values()){const mp=new Map(),p=[],x=q.map(i=>{if(!mp.has(i)){mp.set(i,p.length/3);p.push(V[i*3],V[i*3+1],V[i*3+2]);}return mp.get(i);});out.push({mesh:r.mesh,mat:r.mat,p,x});}}
const h=Buffer.from(JSON.stringify(out.map(q=>[q.mesh,q.mat,q.p.length,q.x.length]))),B=[Buffer.alloc(4),h];B[0].writeUInt32LE(h.length);for(const q of out){B.push(Buffer.from(Float32Array.from(q.p).buffer),Buffer.from(Uint32Array.from(q.x).buffer));}
fs.writeFileSync(new URL('./heli-real.bin.gz',import.meta.url),zlib.gzipSync(Buffer.concat(B),{level:9}));
const by={};for(const q of out){const k=q.mesh+' '+q.mat;by[k]=by[k]||[0,0];by[k][0]++;by[k][1]+=q.x.length/3;}console.log(out.length,'parts',out.reduce((a,q)=>a+q.x.length/3,0),'triangles');
const bx=q=>{const l=[9e9,9e9,9e9],u=[-9e9,-9e9,-9e9];q.p.forEach((v,i)=>{l[i%3]=Math.min(l[i%3],v);u[i%3]=Math.max(u[i%3],v);});return[...l,...u].map(v=>+v.toFixed(2));};
if(process.argv[3])for(const q of out)if(q.x.length/3>=+process.argv[3])console.log(q.mesh,q.mat,q.x.length/3,bx(q).join(' '));
