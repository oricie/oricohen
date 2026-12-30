// Runs once in a browser (gpu/export.js): takes the Ginza stretch out of the game's own files and writes gpu/street.bin + pictures for the WebGPU trial.
import {build,paintAtlas} from '../src/vehicles.js';import {signAtlas} from '../src/signs.js';import {buf} from '../src/util.js';import {loadImage} from '../src/world.js';
const AX=[.6515,-.7586],AN=[.7586,.6515];
const cv=(w,h,s)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d',{willReadFrequently:true}).drawImage(s,0,0,w,h);return c;},pic=(c,q)=>c.toDataURL('image/webp',q);
window.__export=async()=>{
  const ab=await buf('assets/slice.bin'),[n,ng]=new Uint32Array(ab,0,4);let o=16;const P=new Float32Array(ab,o,n*12);o+=n*48;const uv=new Float32Array(ab,o,n*8);o+=n*32+n*16;const A=new Uint8Array(ab,o,n*4);o+=n*4;const Tn=new Uint8Array(ab,o,n*3);
  const V=[],I=[],box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];let nv=0;const f32=new Float32Array(1),u32=new Uint32Array(f32.buffer),F=x=>{f32[0]=x;return u32[0];},s8=x=>Math.round(Math.max(-1,Math.min(1,x))*127)&255;
  const vert=(p,nr,u,v,m,t)=>{V.push(F(p[0]),F(p[1]),F(p[2]),s8(nr[0])|s8(nr[1])<<8|s8(nr[2])<<16,F(u),F(v),(m[0]|m[1]<<8|m[2]<<16|m[3]<<24)>>>0,(t[0]|t[1]<<8|t[2]<<16|255<<24)>>>0);return nv++;};
  // to the street's own axes: x along, y up, z across
  const loc=(x,y,z)=>[x*AX[0]+z*AX[1],y,x*AN[0]+z*AN[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const AT=signAtlas(),sc=AT.tex.image,sm=cv(512,768,sc),sg=sm.getContext('2d').getImageData(0,0,512,768).data,rooms=await loadImage('assets/rooms.webp'),rm=cv(4,4,rooms).getContext('2d').getImageData(0,0,4,4).data,lin=v=>Math.pow(v/255,2.2);
  const lights=[];const flat={};
  for(let i=0;i<n-ng;i++){const c=[0,1,2,3].map(k=>loc(P[i*12+k*3],P[i*12+k*3+1],P[i*12+k*3+2]));let nr=cr(sub(c[1],c[0]),sub(c[3],c[0])),l=Math.hypot(...nr);if(l<1e-9){nr=cr(sub(c[1],c[0]),sub(c[2],c[0]));l=Math.hypot(...nr)||1;}nr=nr.map(x=>x/l);
    const m=[A[i*4],A[i*4+1],A[i*4+2],A[i*4+3]],t=[Tn[i*3],Tn[i*3+1],Tn[i*3+2]],a=[0,1,2,3].map(k=>vert(c[k],nr,uv[i*8+k*2],uv[i*8+k*2+1],m,t));I.push(a[0],a[1],a[2],a[0],a[2],a[3]);for(const p of c)for(let q=0;q<3;q++){box[q]=Math.min(box[q],p[q]);box[q+3]=Math.max(box[q+3],p[q]);}
    if(nr[1]>.9&&l>3&&c[0][1]<1){const k=c[0][1].toFixed(2)+':'+m[1];flat[k]=(flat[k]||0)+l;flat[k+' z']=[...(flat[k+' z']||[99,-99])];flat[k+' z'][0]=Math.min(flat[k+' z'][0],...c.map(p=>p[2]));flat[k+' z'][1]=Math.max(flat[k+' z'][1],...c.map(p=>p[2]));}
    let e=null;if(m[1]===1){const u0=Math.min(uv[i*8],uv[i*8+4]),u1=Math.max(uv[i*8],uv[i*8+4]),v0=Math.min(uv[i*8+1],uv[i*8+5]),v1=Math.max(uv[i*8+1],uv[i*8+5]);const r=[0,0,0];let w=0;for(let y=0;y<8;y++)for(let x=0;x<8;x++){const X=Math.min(511,(u0+(u1-u0)*(x+.5)/8)*512|0),Y=Math.min(767,(1-(v0+(v1-v0)*(y+.5)/8))*768|0),j=(Y*512+X)*4;for(let q=0;q<3;q++)r[q]+=lin(sg[j+q]);w++;}e=r.map(x=>x/w*m[2]/40);}
    else if(m[1]===2&&m[2]>20){const j=((m[0]>>2)*4+(m[0]&3))*4;e=[0,1,2].map(q=>lin(rm[j+q])*m[2]/255*1.15);}else if(m[1]===3)e=t.map(x=>(x/255)**2*m[2]*.25);
    if(e){const E=Math.max(...e);if(E*l>.004)lights.push([c[0],sub(c[1],c[0]),sub(c[3],c[0]),nr,e,l]);}}
  const stat={v:nv,i:I.length};
  // loose things standing about
  {const pb=await buf('assets/slice-p.bin'),h=new Uint32Array(pb,0,8),K=h[0],cn=[...h.subarray(1,1+K)],ni=new Uint32Array(pb,4+K*4,1)[0];let o=8+K*4;const M=cn.map(c=>{const v=new Float32Array(pb,o,c*8);o+=c*32;return v;}),Q=new Float32Array(pb,o,ni*6);
   for(let i=0;i<ni;i++){const [x,y,z,ry,s,k]=Q.subarray(i*6,i*6+6),v=M[k],c=Math.cos(ry),n=Math.sin(ry),N=v.length/8;for(let j=0;j<N;j++){const q=j*8,X=v[q]*c+v[q+2]*n,Z=-v[q]*n+v[q+2]*c,A=v[q+3]*c+v[q+5]*n,B=-v[q+3]*n+v[q+5]*c;I.push(vert(loc(X*s+x-966.7,v[q+1]*s+y,Z*s+z+826.4),loc(A,v[q+4],B),(Math.max(.002,Math.min(.998,v[q+6]))+k)/K,v[q+7],[0,6,0,0],[255,255,255]));}}stat.props=[ni,I.length];}
  // cars: near for the eye, far for the rays
  const ca=paintAtlas(),B=build(),cars={};for(const k of Object.keys(B)){const out={};for(const l of ['near','far']){const g=B[k][l],p=g.attributes.position,nr=g.attributes.normal,u=g.attributes.uv,q=g.attributes.aQ,v0=nv,i0=I.length;for(let j=0;j<p.count;j++)vert([p.getZ(j),p.getY(j),-p.getX(j)],[nr.getZ(j),nr.getY(j),-nr.getX(j)],u.getX(j),u.getY(j),[Math.round(q.getX(j)),8,0,0],[255,255,255]);for(const j of g.index.array)I.push(v0+j);out[l]=[i0,I.length-i0];}cars[k]=out;}
  const ci=ca.image;
  const head={box,stat,cars,nv,ni:I.length,statics:stat.props[1],lights:lights.length,flat,names:Object.keys(B),uvflip:[AT.tex.flipY,ca.flipY]};
  const Lf=new Float32Array(lights.length*16);lights.forEach((l,i)=>Lf.set([...l[0],l[5],...l[1],0,...l[2],0,...l[4],0],i*16));
  const b64=a=>{let s='';const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);};
  return{head,v:b64(new Uint32Array(V)),i:b64(new Uint32Array(I)),l:b64(Lf),sign:pic(cv(2048,3072,sc),.82),car:pic(cv(ci.width,ci.height,ci),.85)};};
