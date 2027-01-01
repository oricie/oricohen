// Real bays near the camera. Far walls are one flat quad whose shader draws the storeys; inside a radius each bay is the model itself (tools/tokyo/bays3d.py):
// sills, frames, balconies, coolers and pipes with true edges and true depth. Both use one shader and one hash, so nothing changes but the shape when the camera comes near.
import * as T from 'three';import {uh,wallMaterial,bayDepth} from './facade.js';import {buf} from './util.js';
const G=64,uf=(a,b)=>(uh(a,b)&0xFFFF)/65536,STR=15,FN=[[0,0,1],[-1,0,0],[1,0,0],[0,-1,0],[0,1,0]];
function model(D,o,n,w,h){const P=[],N=[],C=[],I=[];let back=.2;const B=[];
  for(let i=0;i<n;i++){const q=[];for(let e=0;e<6;e++)q.push(D.getInt16(o+i*16+e*2,true)/1000);B.push([...q,D.getUint8(o+i*16+12),D.getUint8(o+i*16+13),D.getUint8(o+i*16+14),D.getUint8(o+i*16+15)]);back=Math.max(back,q[5]);}
  // the hollow behind the bay is closed, at the back and at both ends
  const d=back+.02;B.push([0,w,0,h,d,d,46,46,48,170],[0,0,0,h,0,d,150,150,150,0],[w,w,0,h,0,d,150,150,150,0]);
  const quad=(v,f,c)=>{const k=P.length/3;for(const p of v){P.push(p[0]/w,p[1]/h,p[2]);N.push(...FN[f]);C.push(...c);}I.push(k,k+1,k+2,k,k+2,k+3);};
  B.forEach(([a,b,e,f,m,t,...c],i)=>{if(b<a||f<e)return;const last=i-n,E=1e-3;
    if(last<0||last===0){if(!(last<0&&B.some((s,j)=>j<n&&j!==i&&s[4]<m-E&&s[0]<=a+E&&s[1]>=b-E&&s[2]<=e+E&&s[3]>=f-E)))quad([[a,e,m],[b,e,m],[b,f,m],[a,f,m]],0,c);}
    if(last===1)quad([[0,e,m],[0,e,t],[0,f,t],[0,f,m]].reverse(),2,c);else if(last===2)quad([[w,e,m],[w,e,t],[w,f,t],[w,f,m]],1,c);
    if(last>=0||c[3]===255||t-m<.012)return;
    if(a>E)quad([[a,e,t],[a,e,m],[a,f,m],[a,f,t]],1,c);if(b<w-E)quad([[b,e,m],[b,e,t],[b,f,t],[b,f,m]],2,c);if(e>E)quad([[a,e,t],[b,e,t],[b,e,m],[a,e,m]],3,c);if(f<h-E)quad([[a,f,m],[b,f,m],[b,f,t],[a,f,t]],4,c);});
  return{P:new Float32Array(P),N:new Int8Array(N.map(v=>v*127)),C:new Uint8Array(C),I:new Uint16Array(I),d};}
export class Bays{
  static async load(){return buf('assets/bays.bin');}
  constructor(scene,u,ab,max=7000){this.u=u.uBay;this.w=[];this.g=new Map();this.R=0;this.max=max;this.at=new T.Vector3(1e9,0,0);this.job=null;const m=this.mat=wallMaterial(u,true),pm=bayDepth(),D=new DataView(ab);let o=4;this.m=[];this.tri=0;
    for(let k=0,n=D.getUint32(0,true);k<n;k++){const c=D.getUint32(o,true),w=D.getUint16(o+4,true)/1000,h=D.getUint16(o+6,true)/1000,q=model(D,o+8,c,w,h);o+=8+c*16;const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(q.P,3));g.setAttribute('normal',new T.BufferAttribute(q.N,3,true));g.setAttribute('aM',new T.BufferAttribute(q.C,4,true));g.setIndex(new T.BufferAttribute(q.I,1));g.instanceCount=0;
      const s=new T.Mesh(g,m);s.frustumCulled=false;s.matrixAutoUpdate=false;s.receiveShadow=true;s.name='bay3d';s.visible=false;const d=new T.Mesh(g,pm);d.frustumCulled=false;d.matrixAutoUpdate=false;d.renderOrder=-50;d.name='bay3d depth';d.visible=false;scene.add(s,d);this.m.push({g,s,d,cap:0,n:0,t:q.I.length/3});}}
  add(W){for(let i=0;i<W.n;i++){const f=W.f.subarray(i*6,i*6+6),b=W.b.subarray(i*20,i*20+20),code=b[2]&15;if(!code||code===15||b[3]===6)continue;const r={f:f.slice(),b:b.slice(),s:W.s.slice(i*2,i*2+2)},k=Math.floor((f[0]+f[2])/2/G)+'_'+Math.floor((f[1]+f[3])/2/G);(this.g.get(k)||this.g.set(k,[]).get(k)).push(r);}}
  grow(e,n){if(n<=e.cap)return;e.cap=Math.ceil(n*1.4/64)*64;const ab=new ArrayBuffer(e.cap*STR*4);e.F=new Float32Array(ab);e.B=new Uint8Array(ab);e.S=new Uint16Array(ab);const F=new T.InstancedInterleavedBuffer(e.F,STR).setUsage(T.DynamicDrawUsage),B=new T.InstancedInterleavedBuffer(e.B,STR*4).setUsage(T.DynamicDrawUsage),S=new T.InstancedInterleavedBuffer(e.S,STR*2).setUsage(T.DynamicDrawUsage);e.bufs=[F,B,S];
    const g=e.g;g.dispose();g.setAttribute('aA',new T.InterleavedBufferAttribute(F,4,0));g.setAttribute('aB',new T.InterleavedBufferAttribute(F,2,4));g.setAttribute('aN',new T.InterleavedBufferAttribute(F,3,12));['aI','aT','aW','aP','aE'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(B,4,24+i*4)));g.setAttribute('aS',new T.InterleavedBufferAttribute(S,2,22));}
  *build(c,R){const L=this.m.map(()=>[]),q=Math.ceil((R+40)/G),ci=Math.floor(c.x/G),cj=Math.floor(c.z/G),R2=(R+.05)**2;let t=0;
    for(let i=ci-q;i<=ci+q;i++)for(let j=cj-q;j<=cj+q;j++){const a=this.g.get(i+'_'+j);if(!a)continue;for(const r of a){const f=r.f,b=r.b,dx=f[2]-f[0],dz=f[3]-f[1],wl=Math.hypot(dx,dz);if(wl<.5)continue;const tx=dx/wl,tz=dz/wl,px=c.x-f[0],pz=c.z-f[1],out=-px*tz+pz*tx;if(Math.abs(out)>R||out<-14)continue; // seen from behind for longer than one rebuild: left out
        const fh=b[12]/50,gf=b[14]/40,cols=Math.max(1,Math.floor(wl/(b[13]/40)+.5)),bw=wl/cols,top=f[5]-b[15]/50,sE=r.s[1],v=b[2]>>4;
        for(let y=Math.max(0,Math.floor((f[4]-gf)/fh+.001));gf+y*fh<top-.05;y++){const dy=gf+(y+.5)*fh-c.y;if(gf<=0&&0)continue;for(let x=0;x<cols;x++){const s=(x+.5)*bw,ax=f[0]+tx*s-c.x,az=f[1]+tz*s-c.z;if(ax*ax+az*az+dy*dy>R2)continue;
          let l=b[0];if(b[1]!==b[0]&&uf(sE+31,x)<b[16]/255)l=b[1];else if(v>1)l=b[0]+Math.floor(uf(sE+y*57,x+3)*v);if(!L[l])continue;L[l].push(r,x,y);}}
        if(++t%160===0)yield;}}
    yield;let tri=0,left=this.max;L.forEach((a,k)=>{const e=this.m[k],n=Math.min(left,a.length/3);left-=n;this.grow(e,n);for(let i=0;i<n;i++){const r=a[i*3],o=i*STR;e.F.set(r.f,o);e.B.set(r.b,o*4+24);e.S.set(r.s,o*2+22);e.F[o+12]=a[i*3+1];e.F[o+13]=a[i*3+2];e.F[o+14]=k;}e.n=n;tri+=n*e.t;if(n)for(const q of e.bufs){q.clearUpdateRanges();q.addUpdateRange(0,n*q.stride);q.needsUpdate=true;}e.g.instanceCount=n;e.s.visible=e.d.visible=n>0;});
    this.tri=tri;this.n=this.max-left;this.u.value.set(c.x,c.y,c.z,left>0?R:0);if(left<=0)this.over=true;}
  // a new set is made while the old one stands, then both walls and bays change in the same frame
  update(p,now){if(!this.R){if(this.u.value.w){this.u.value.w=0;for(const e of this.m)e.s.visible=e.d.visible=false;this.at.x=1e9;}return;}if(!this.job&&(this.r0!==this.R||p.distanceToSquared(this.at)>64)){this.at.copy(p);this.r0=this.R;this.job=this.build(p.clone(),this.R);}
    if(this.job){const t=performance.now();do{if(this.job.next().done){this.job=null;break;}}while(now||performance.now()-t<1.2);}}
}
