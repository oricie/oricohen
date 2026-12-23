// Shopfronts: path-traced interiors with depth (tools/shops.py). The glass is one flat quad; the shader walks the view ray through the room behind it.
import * as T from 'three';import {U,lit,loadImage} from './world.js';import {SHOPS} from './signs.js';
const W=1024,H=592,N=SHOPS.length;
export async function shopMaterial(ren){const [C,D]=await Promise.all([loadImage('assets/shops-c.webp'),loadImage('assets/shops-d.webp')]);
  // two columns of layers; depth goes into alpha
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';const out=new Uint8Array(W*H*4*N),row=W*4,avg=[],rows=Math.ceil(N/2);
  for(let i=0;i<N;i++){const cx=i%2,cy=i/2|0,cut=q=>{const w=q.width/2,h=q.height/rows;g.drawImage(q,cx*w,cy*h,w,h,0,0,W,H);return g.getImageData(0,0,W,H).data;};const a=cut(C),s=[0,0,0];for(let y=0;y<H;y++)out.set(a.subarray(y*row,y*row+row),(i*H+H-1-y)*row);for(let k=0;k<a.length;k+=1600){s[0]+=a[k];s[1]+=a[k+1];s[2]+=a[k+2];}const n=a.length/1600*255;avg.push(new T.Color(s[0]/n,s[1]/n,s[2]/n).convertSRGBToLinear());
    const d=cut(D);for(let y=0;y<H;y++)for(let x=0;x<W;x++)out[((i*H+H-1-y)*W+x)*4+3]=d[(y*W+x)*4];}
  const t=new T.DataArrayTexture(out,W,H,N);t.format=T.RGBAFormat;t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(16,ren.capabilities.getMaxAnisotropy());t.needsUpdate=true;
  const m=lit(new T.MeshStandardMaterial({color:0x050506,roughness:.06,metalness:0}),{k:1,key:'shop',spec:1.6});const p=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{p(s,r);s.uniforms.tS={value:t};s.uniforms.uTm=U.time;
    s.vertexShader='attribute vec4 aS;attribute vec3 aX;varying vec2 vQ;flat varying vec4 vS4;flat varying vec3 vAx;flat varying vec2 vSz;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=uv;vS4=aS;vAx=aX;vSz=vec2(aS.z,2.9);');
    s.fragmentShader='uniform float uTm;precision highp sampler2DArray;uniform sampler2DArray tS;varying vec2 vQ;flat varying vec4 vS4;flat varying vec3 vAx;flat varying vec2 vSz;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float ly=vS4.x,mr=vS4.y;vec2 q=vQ;if(mr<0.)q.x=1.-q.x;vec2 dx=dFdx(q)*.65,dy=dFdy(q)*.65;
       vec3 v=vWp-cameraPosition,wn=vec3(-vAx.z,0.,vAx.x);float dz=max(-dot(v,wn),1e-3),kx=dot(v,vAx)*mr*5./vSz.x/dz,ky=v.y*2.89/vSz.y/dz;{float g=1./sqrt(1.+kx*kx*.42);kx*=g;ky*=g;}   // glancing rays are bent inward: there is no picture for them
      
       vec2 a=q-.5,b=vec2(kx,ky*1.7301)-a;                       // image position is a+t*b, t=s/(s+5), s metres behind the glass
       float X=a.x*5.,sm=kx>0.?(2.5-X)/kx:(-2.5-X)/min(kx,-1e-4),tm=min(.5454,sm/(sm+5.)+.012),t=0.;
       float pix=max(length(dx*1024.),length(dy*592.));
       float soft=0.;if(pix<7.){const int S=44;float st=tm/float(S),pv=0.,th=st*1.3+.02,go=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uTm*37.1);bool h=false,fr=true;   // a hit counts only when the ray came from in front: the blurred rim of a thing it has passed behind is no surface
         for(int i=1;i<=S;i++){t=st*(float(i)-go);float d=textureLod(tS,vec3(a+t*b+.5,ly),.6).a*.5454;if(d<=t){if(fr&&t-d<th){h=true;break;}fr=false;}else fr=true;pv=t;}
         if(h){float hi=t;for(int i=0;i<4;i++){float md=(pv+hi)*.5;float d=textureLod(tS,vec3(a+md*b+.5,ly),1.6).a*.5454;if(d<=md&&md-d<th)hi=md;else pv=md;}t=hi;}else{t=tm*.8;soft=1.;}t*=1.-smoothstep(4.,7.,pix);}
       vec2 uq=clamp(a+t*b+.5,.002,.998);vec3 c=soft>.5?textureLod(tS,vec3(uq,ly),5.).rgb*.8:textureGrad(tS,vec3(uq,ly),dx,dy).rgb;totalEmissiveRadiance+=c*(.75+.5*c)*vS4.w;}`);};
  m.customProgramCacheKey=()=>"shop";return{m,avg,tex:t};}
// one merged mesh: q = {x,y,z centre bottom, w, nx,nz facing, type, mirror, k}
export function shopMesh(L,m){const n=L.length,P=new Float32Array(n*12),Nn=new Float32Array(n*12),V=new Float32Array(n*8),A=new Float32Array(n*16),X=new Float32Array(n*12),I=[];L.forEach((q,i)=>{const ax=[q.nz,0,-q.nx];for(let k=0;k<4;k++){const u=k===1||k===2?1:0,v=k>1?1:0,j=i*4+k;P.set([q.x+ax[0]*(u-.5)*q.w,q.y+v*2.9,q.z+ax[2]*(u-.5)*q.w],j*3);Nn.set([q.nx,0,q.nz],j*3);V.set([u,v],j*2);A.set([q.t,q.m,q.w,q.k],j*4);X.set(ax,j*3);}const o=i*4;I.push(o,o+1,o+2,o,o+2,o+3);});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Nn,3));g.setAttribute('uv',new T.BufferAttribute(V,2));g.setAttribute('aS',new T.BufferAttribute(A,4));g.setAttribute('aX',new T.BufferAttribute(X,3));g.setIndex(I);const o=new T.Mesh(g,m);o.matrixAutoUpdate=false;o.name='shops';return o;}
