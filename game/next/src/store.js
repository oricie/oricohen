// How the city is drawn cheaply. All boxes of Tokyo lie in one texture, all walls in another, and so on; a pass draws one list of numbers per kind.
// A block of 150 m gives its biggest pieces first, as many as can be seen from where the eye is, and nothing at all when the houses in front hide it.
//   Store(kind, geometry, far geometry|null)   add(chunk box, sizes, words)... then build(); mesh(material, depth)   select(pass, fn) fills the list of a pass
//   Batch     surfaces with their own triangles (roofs, road paint), one draw with a part per block
//   Horizon   what the houses round the eye hide: hidden(box)
import * as T from 'three';
const TW=4096;
const DEC=`uniform highp usampler2D tSto;attribute uint aId;uvec4 rd(uint i){return texelFetch(tSto,ivec2(int(i&4095u),int(i>>12u)),0);}vec4 u4(uint v){return vec4(float(v&255u),float(v>>8u&255u),float(v>>16u&255u),float(v>>24u));}\n`;
const KIND={
  solid:{w:2,vp:'attribute vec3 aP,aQ;attribute vec2 aR;attribute vec4 aC;\n',dec:DEC+'vec3 aP,aQ;vec2 aR;vec4 aC;void pull(){uvec4 a=rd(aId*2u),b=rd(aId*2u+1u);aP=uintBitsToFloat(a.xyz);aQ=vec3(uintBitsToFloat(a.w),uintBitsToFloat(b.xy));aR=unpackSnorm2x16(b.z);aC=u4(b.w);}\n'},
  wall:{w:3,vp:'attribute vec4 aA;attribute vec2 aB;attribute vec4 aI,aT,aW,aP,aE;attribute vec2 aS;',vd:'attribute vec4 aA;attribute vec2 aB;\n',dec:DEC+'vec4 aA,aI,aT,aW,aP,aE;vec2 aB,aS;void pull(){uvec4 a=rd(aId*3u),b=rd(aId*3u+1u),c=rd(aId*3u+2u);aA=uintBitsToFloat(a);aB=uintBitsToFloat(b.xy);aI=u4(b.z);aT=u4(b.w);aW=u4(c.x);aP=u4(c.y);aE=u4(c.z);aS=vec2(float(c.w&65535u),float(c.w>>16u));}\n'},
  sign:{w:3,vp:'attribute vec4 aR;attribute vec2 aK;',dec:DEC+'vec3 aP,aQ;vec2 aO,aK;vec4 aR;void pull(){uvec4 a=rd(aId*3u),b=rd(aId*3u+1u),c=rd(aId*3u+2u);aP=uintBitsToFloat(a.xyz);aQ=vec3(uintBitsToFloat(a.w),uintBitsToFloat(b.xy));aO=unpackSnorm2x16(b.z);aR=vec4(unpackUnorm2x16(b.w),unpackUnorm2x16(c.x));aK=uintBitsToFloat(c.yz);}\n'}};
// Of a box the eye sees its top and two sides, never more: three faces are drawn, turned in the vertex shader to the sides that look at the eye (a turn, not a mirror image, so the winding stays).
// The shadow keeps the whole shape: it is cast by the far sides
export const threeFaces=(()=>{const g=new T.BufferGeometry(),P=[],N=[],I=[];for(const [n,q] of [[[1,0,0],[[.5,0,.5],[.5,0,-.5],[.5,1,-.5],[.5,1,.5]]],[[0,0,1],[[-.5,0,.5],[.5,0,.5],[.5,1,.5],[-.5,1,.5]]],[[0,1,0],[[-.5,1,.5],[.5,1,.5],[.5,1,-.5],[-.5,1,-.5]]]]){const o=P.length/3;for(const p of q){P.push(...p);N.push(...n);}I.push(o,o+1,o+2,o,o+2,o+3);}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);return g;})();
const TURN=`vec3 bP,bN;void turn(){vec2 d=cameraPosition.xz-aP.xz,e=vec2(d.x*aR.x-d.y*aR.y,d.x*aR.y+d.y*aR.x);float s=normal.y>.5?1.:normal.x>.5?(e.x<0.?-1.:1.):(e.y<0.?-1.:1.);bP=vec3(position.x*s,position.y,position.z*s);bN=vec3(normal.x*s,normal.y,normal.z*s);}
#define position bP
#define normal bN
`;
// a material written for attributes reads the texture instead; faces3: its geometry is threeFaces
export function pulled(m,kind,tex,faces3){const K=KIND[kind],p=m.onBeforeCompile,k=m.customProgramCacheKey.bind(m);m.onBeforeCompile=(s,r)=>{p.call(m,s,r);s.uniforms.tSto=tex;let v=s.vertexShader;const vp=v.includes(K.vp)?K.vp:K.vd;if(!vp||!v.includes(vp))throw Error('store: '+kind);v=v.replace(vp,K.dec+(faces3?TURN:''));
    if(kind==='sign')v=v.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(normal.x*aO.x+normal.z*aO.y,normal.y,normal.z*aO.x-normal.x*aO.y);').replace('#include <begin_vertex>','vec3 q0=position*aQ;vec3 transformed=aP+vec3(q0.x*aO.x+q0.z*aO.y,q0.y,q0.z*aO.x-q0.x*aO.y);');
    s.vertexShader=v.replace(/void main\(\)\s*\{/,'void main(){pull();'+(faces3?'turn();':''));};m.customProgramCacheKey=()=>k()+'pull'+kind+(faces3?'3':'');return m;}
export class Store{
  constructor(kind,geo,far=null,o={}){Object.assign(this,{kind,w:KIND[kind].w,geo,far,o,chunks:[],n:0,slots:[]});}
  // words: Uint32Array of 4*w numbers a piece, sorted by size (largest first); size may be null
  add(box,size,words){const n=words.length/(4*this.w),c={start:this.n,n,box,size,words,on:true};this.n+=n;this.chunks.push(c);return c;}
  // room for pieces that come and go: k slots of `per` pieces
  build(k=0,per=0){const w=this.w,row=TW/w|0,base=Math.ceil(this.n*w/TW)*TW/w;this.per=per;this.base=Math.ceil(base);const total=this.base+k*per+(w===3?TW:0),H=Math.max(1,Math.ceil(total*w/TW)),D=new Uint32Array(TW*H*4);for(const c of this.chunks){D.set(c.words,c.start*w*4);c.words=null;}
    for(let i=k-1;i>=0;i--)this.slots.push(this.base+i*per);const t=this.tex=new T.DataTexture(D,TW,H,T.RGBAIntegerFormat,T.UnsignedIntType);t.internalFormat='RGBA32UI';t.minFilter=t.magFilter=T.NearestFilter;t.unpackAlignment=1;t.onUpdate=()=>{this.up=true;};t.needsUpdate=true;this.uni={value:t};this.D=D;
    return this;}
  // a set of pieces that is born in flight. Returns a chunk, or null when there is no room
  put(box,size,words){const n=words.length/(4*this.w);if(n>this.per||!this.slots.length)return null;const s=this.slots.pop(),o=s*this.w*4;this.D.set(words,o);if(this.up){ /* before the first upload a range would leave the rest of the texture empty */const row=TW*4;for(let a=o,e=o+words.length;a<e;){const b=Math.min(e,(Math.floor(a/row)+1)*row);this.tex.addUpdateRange(a,b-a);a=b;}}this.tex.needsUpdate=true;const c={start:s,n,box,size,on:true,live:true};this.chunks.push(c);return c;}
  drop(c){const i=this.chunks.indexOf(c);if(i>=0)this.chunks.splice(i,1);this.slots.push(c.start);}
  meshes(m,dm){const out=[];const mk=(g0,g1=g0)=>{const o=new T.Mesh(g0,m);o.frustumCulled=false;o.matrixAutoUpdate=false;o.receiveShadow=true;o.name=this.o.name||this.kind;if(dm)o.customDepthMaterial=dm;o.geos=[g1,g1,g0].map(G=>{const g=new T.InstancedBufferGeometry();g.index=G.index;for(const k of ['position','normal','uv'])if(G.attributes[k])g.setAttribute(k,G.attributes[k]);const a=new T.InstancedBufferAttribute(new Uint32Array(1024),1);a.gpuType=T.IntType;a.setUsage(T.DynamicDrawUsage);g.setAttribute('aId',a);g.instanceCount=0;return g;});o.sig=[-1,-1,-1];o.geometry=o.geos[0];out.push(o);return o;};this.near=mk(this.geo,this.o.seen);this.farM=this.far?mk(this.far):null;return out;}
  // a second mesh that always draws what the first one draws, with another material
  twin(m,order){const a=this.near,o=new T.Mesh(a.geometry,m);o.frustumCulled=false;o.matrixAutoUpdate=false;o.renderOrder=order;o.name=a.name+' first';for(const k of ['geometry','visible'])Object.defineProperty(o,k,{get:()=>a[k],set(){}});return this.first=o;}
  hold(){for(const m of [this.near,this.farM])if(m){m.g0=m.geometry;m.v0=m.visible;}}
  back(){for(const m of [this.near,this.farM])if(m){m.geometry=m.g0;m.visible=m.v0;}}
  // count(c) -> how many of a chunk; lod(c) -> true for the plain shape
  select(p,count,lod){const M=[this.near,this.farM],N=[0,0],S=[7,7],L=this.chunks;for(const c of L){let n=count(c);if(n>0&&n<c.n)n=Math.min(c.n,(n+15)&~15);c.k=n;const f=c.f=n>0&&this.farM&&lod(c)?1:0;if(n>0){N[f]+=n;S[f]=Math.imul(S[f]^c.start+1,16777619)^n;}}
    for(let f=0;f<2;f++){const m=M[f];if(!m)continue;const g=m.geos[p];m.geometry=g;m.visible=N[f]>0;if(m.sig[p]===S[f]){g.instanceCount=N[f];continue;}m.sig[p]=S[f];let a=g.attributes.aId;if(a.array.length<N[f]){const b=new T.InstancedBufferAttribute(new Uint32Array(Math.ceil(N[f]*1.4)),1);b.gpuType=T.IntType;b.setUsage(T.DynamicDrawUsage);g.dispose();g.setAttribute('aId',a=b);}const A=a.array;let o=0;for(const c of L)if(c.k>0&&c.f===f)for(let i=c.start,e=i+c.k;i<e;i++)A[o++]=i;a.clearUpdateRanges();a.addUpdateRange(0,o);a.needsUpdate=true;g.instanceCount=o;}}
}
// how many of the sorted sizes are above t
export const above=(s,t)=>{let a=0,b=s.length;while(a<b){const m=a+b>>1;if(s[m]>t)a=m+1;else b=m;}return a;};
const fb=new Float32Array(1),fu=new Uint32Array(fb.buffer);
// ---------- packing ----------
export function packSolids(q,sorted=true){const n=q.n,ix=new Uint32Array(n),w=new Float32Array(n);for(let i=0;i<n;i++){ix[i]=i;const a=q.f[i*6+3],b=q.f[i*6+4],c=q.f[i*6+5];w[i]=Math.sqrt(Math.max(a*b,b*c,a*c))*(q.c[i*4+3]>=200?4:1);}if(sorted)ix.sort((a,b)=>w[b]-w[a]);
  const U=new Uint32Array(n*8),F=new Float32Array(U.buffer),B=new Int16Array(U.buffer),C=new Uint8Array(U.buffer),box=new T.Box3(),v=new T.Vector3();for(let i=0;i<n;i++){const j=ix[i];for(let e=0;e<6;e++)F[i*8+e]=q.f[j*6+e];B[i*16+12]=q.b[j*2];B[i*16+13]=q.b[j*2+1];for(let e=0;e<4;e++)C[i*32+28+e]=q.c[j*4+e];const r=(q.f[j*6+3]+q.f[j*6+5])*.5,x=q.f[j*6],y=q.f[j*6+1],z=q.f[j*6+2];box.expandByPoint(v.set(x-r,y,z-r));box.expandByPoint(v.set(x+r,y+q.f[j*6+4],z+r));}return{box,size:Float32Array.from(ix,i=>w[i]),words:U,n};}
export function packWalls(W){const n=W.n,U=new Uint32Array(n*12),F=new Float32Array(U.buffer),C=new Uint8Array(U.buffer),S=new Uint16Array(U.buffer),box=new T.Box3(),v=new T.Vector3();for(let i=0;i<n;i++){const f=i*6;for(let e=0;e<6;e++)F[i*12+e]=W.f[f+e];for(let e=0;e<20;e++)C[i*48+24+e]=W.b[i*20+e];S[i*24+22]=W.s[i*2];S[i*24+23]=W.s[i*2+1];box.expandByPoint(v.set(W.f[f],W.f[f+4],W.f[f+1]));box.expandByPoint(v.set(W.f[f+2],W.f[f+5],W.f[f+3]));}return{box,size:null,words:U,n};}
export function packSigns(G){const n=G.length,U=new Uint32Array(n*12),F=new Float32Array(U.buffer),B=new Int16Array(U.buffer),R=new Uint16Array(U.buffer),box=new T.Box3(),v=new T.Vector3();G.sort((a,b)=>b[3]*b[4]-a[3]*a[4]);G.forEach((q,i)=>{const o=i*12;F[o]=q[0];F[o+1]=q[1];F[o+2]=q[2];F[o+3]=q[3];F[o+4]=q[4];F[o+5]=q[5];B[o*2+12]=Math.cos(q[6])*32767;B[o*2+13]=Math.sin(q[6])*32767;for(let e=0;e<4;e++)R[o*2+14+e]=Math.round(Math.max(0,Math.min(1,q[7].r[e]))*65535);F[o+9]=q[8];F[o+10]=q[9];const r=(q[3]+q[5])*.5;box.expandByPoint(v.set(q[0]-r,q[1],q[2]-r));box.expandByPoint(v.set(q[0]+r,q[1]+q[4],q[2]+r));});return{box,size:Float32Array.from(G,q=>Math.sqrt(q[3]*q[4])*1.6),words:U,n};}
// ---------- one draw for surfaces that have their own triangles ----------
export class Batch{constructor(list,m,name){ // list: [{geometry, box}], every geometry with the same attributes
    let nv=0,ni=0;for(const q of list){nv+=q.geometry.attributes.position.count;ni+=q.geometry.index.count;}const B=this.mesh=new T.BatchedMesh(list.length,nv,ni,m);B.perObjectFrustumCulled=false;B.sortObjects=false;B.frustumCulled=false;B.matrixAutoUpdate=false;B.name=name;B.receiveShadow=true;const I=new T.Matrix4();this.list=list.map(q=>{const id=B.addInstance(B.addGeometry(q.geometry));B.setMatrixAt(id,I);q.geometry.dispose();return{box:q.box,id,on:true};});this.seen=new Set();}
  select(see){let any=0;for(const q of this.list){const v=see(q.box);if(v!==q.on){q.on=v;this.mesh.setVisibleAt(q.id,v);}if(v)any++;}this.mesh.visible=any>0;}}
export const plainGeo=g=>{const o=new T.BufferGeometry();for(const k in g.attributes){const a=g.attributes[k];if(!a.isInterleavedBufferAttribute){o.setAttribute(k,a);continue;}const n=a.count,s=a.itemSize,A=new a.data.array.constructor(n*s);for(let i=0;i<n;i++)for(let e=0;e<s;e++)A[i*s+e]=a.data.array[i*a.data.stride+a.offset+e];o.setAttribute(k,new T.BufferAttribute(A,s,a.normalized));}o.setIndex(g.index);return o;};
// ---------- what the houses round the eye hide ----------
const NB=216,NR=2,RG=26,R0=9,RQ=1.2;
export class Horizon{constructor(geo,tall){ // tall: metres of solid house per texel of geo.id, 0 where there is none
    this.g=geo;this.h=tall;this.t=[new Float32Array(NB*RG),new Float32Array(NB*RG)];this.r=new Float32Array(RG);for(let i=0;i<RG;i++)this.r[i]=R0*Math.pow(RQ,i);this.at=new T.Vector3(1e9,0,0);this.on=false;this.hid=0;
    const D=[];for(let d=2;d<this.r[RG-1];d+=Math.max(1.9,d*.035))D.push(d);this.d=Float32Array.from(D);this.k=Uint8Array.from(D,d=>{let k=0;while(k<RG-1&&this.r[k]<d)k++;return k;});this.sn=new Float32Array(NB*NR);this.cs=new Float32Array(NB*NR);for(let i=0;i<NB*NR;i++){const a=(i+.5)/(NB*NR)*Math.PI*2;this.sn[i]=Math.sin(a);this.cs[i]=Math.cos(a);}}
  look(x,y,z){this.on=y<150&&y>-150;if(!this.on)return;const e=this.at;if((e.x-x)**2+(e.z-z)**2<4&&Math.abs(e.y-y)<.4)return;e.set(x,Math.abs(y),z);const{g,h,d,k,sn,cs}=this,W=g.W,H=g.D,n=d.length,ya=Math.abs(y);
    for(const t of this.t)t.fill(9);const A=this.t[0],B=this.t[1];
    for(let i=0;i<NB*NR;i++){const s=sn[i],c=cs[i],b=(i/NR|0)*RG;let pa=-9,pb=-9,last=0,j=0;const px=(x-g.X0)/g.RES,pz=(z-g.Z0)/g.RES,qs=s/g.RES,qc=c/g.RES;
      for(let r=0;r<n;r++){const q=k[r];while(j<q){if(pa<A[b+j])A[b+j]=pa;if(pb<B[b+j])B[b+j]=pb;j++;}const D=d[r],u=px+qs*D|0,v=pz+qc*D|0;if(u<0||v<0||u>=W||v>=H)break;const f=h[v*W+u];if(f>0){const m=f<last?f:last;if(m>0){const a=(m-ya)/D,o=(m+ya)/D;if(a>pa)pa=a;if(o>pb)pb=o;}}last=f;}
      while(j<RG){if(pa<A[b+j])A[b+j]=pa;if(pb<B[b+j])B[b+j]=pb;j++;}}}
  // e: the eye (y below ground for the mirrored one)
  hidden(b,e){if(!this.on)return false;const x0=b.min.x-e.x,x1=b.max.x-e.x,z0=b.min.z-e.z,z1=b.max.z-e.z;if(x0<=0&&x1>=0&&z0<=0&&z1>=0)return false;const dx=x0>0?x0:x1<0?-x1:0,dz=z0>0?z0:z1<0?-z1:0,dn=Math.hypot(dx,dz);if(dn<R0+3)return false;
    let k=Math.floor(Math.log((dn-2)/R0)/Math.log(RQ));if(k<0)return false;if(k>=RG)k=RG-1;const y=b.max.y+1-e.y,df=y>0?dn:Math.hypot(Math.max(-x0,x1),Math.max(-z0,z1)),t=y/df+.004+2/Math.max(dn,20)*.35,A=this.t[e.y<0?1:0];
    let a0=9,a1=-9;const m=Math.atan2((x0+x1)/2,(z0+z1)/2);for(let i=0;i<4;i++){let a=Math.atan2(i&1?x1:x0,i&2?z1:z0)-m;a-=Math.PI*2*Math.round(a/(Math.PI*2));if(a<a0)a0=a;if(a>a1)a1=a;}const f=NB/(Math.PI*2),i0=Math.floor((m+a0)*f)-1,i1=Math.floor((m+a1)*f)+1;for(let i=i0;i<=i1;i++){const q=((i%NB)+NB)%NB;if(A[q*RG+k]<t)return false;}this.hid++;return true;}
}
