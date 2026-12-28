// The light of the whole city as a volume: 768 x 768 columns of 4 m, 12 heights from the pavement to 100 m. Every lamp, shop, sign and lit front is put in where it really
// hangs, then the light is passed on from cell to cell; houses stop it and throw some of it back. So a street fills with its own light, a yard behind it stays dark,
// and a wall gets less of it with height because it really is further from the light. lit() in world.js reads it for every surface.
import * as T from 'three';import {U} from './world.js';
export const VS=3072,VH=110,VN=12,VX=768,yOf=i=>VH*Math.pow((i+.5)/VN,1/.55);
export const LVGLSL=`uniform highp sampler3D uLV;vec3 lightAt(vec3 p){return textureLod(uLV,vec3(p.xz/${VS.toFixed(1)}+.5,pow(clamp(p.y/${VH.toFixed(1)},0.,1.),.55)),0.).rgb;}\n`;
export function bakeVolume(ren,L,geo,{coarse=7,fine=2}={}){
  const o=ren.getRenderTarget(),mk=(N=VX)=>{const t=new T.WebGL3DRenderTarget(N,N,VN,{type:T.UnsignedInt101111Type,format:T.RGBFormat,internalFormat:'R11F_G11F_B10F',depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});t.texture.wrapS=t.texture.wrapT=t.texture.wrapR=T.ClampToEdgeWrapping;return t;};
  const D=mk(),C=[mk(VX/2),mk(VX/2)],F=[mk(),mk()];let A=null;
  const H=new Float32Array(VX*VX),c=VS/VX;for(let j=0;j<VX;j++)for(let i=0;i<VX;i++)H[j*VX+i]=geo.at((i+.5)*c-VS/2,(j+.5)*c-VS/2);const tH=new T.DataTexture(H,VX,VX,T.RedFormat,T.FloatType);tH.needsUpdate=true;
  // ---- what shines
  const ib=new T.InstancedInterleavedBuffer(L.a.subarray(0,L.n*9),9),g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aA',new T.InterleavedBufferAttribute(ib,3,0));g.setAttribute('aC',new T.InterleavedBufferAttribute(ib,4,3));g.setAttribute('aH',new T.InterleavedBufferAttribute(ib,2,7));g.instanceCount=L.n;
  const m=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:{y:{value:0}},
    vertexShader:`attribute vec3 aA;attribute vec4 aC;attribute vec2 aH;uniform float y;varying vec2 q;varying vec3 c;flat varying float dy,R;void main(){R=max(aA.z*1.15,6.5);float h=max(aH.x,2.5);dy=(y-h)/R;q=position.xy;vec3 k=aC.rgb;float ns=max(k.r,max(k.g,k.b))-min(k.r,min(k.g,k.b));c=mix(vec3(dot(k,vec3(.33))),k,mix(.50,.80,step(6.,aH.x)*smoothstep(.35,.8,ns)))*aC.a*(1.+1.1*step(6.,aH.x)*smoothstep(.35,.8,ns));vec2 p=(aA.xy+position.xy*R)/${(VS/2).toFixed(1)};gl_Position=abs(dy)>1.?vec4(2.,2.,2.,1.):vec4(p,0.,1.);}`,
    fragmentShader:'varying vec2 q;varying vec3 c;flat varying float dy,R;void main(){float d=dot(q,q)+dy*dy;if(d>1.)discard;float w=1.-d;gl_FragColor=vec4(c*w*w/(1.+d*9.),1.);}'});
  const s1=new T.Scene(),q=new T.Mesh(g,m),cam=new T.Camera();q.frustumCulled=false;s1.add(q);ren.setClearColor(0,1);
  for(let i=0;i<VN;i++){m.uniforms.y.value=yOf(i);ren.setRenderTarget(D,i);ren.clear();ren.render(s1,cam);}
  // ---- how it spreads: the long way in cells of 8 m, one such step standing for two of the small ones, then the last few steps in cells of 4 m
  const f=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tD:{value:D.texture},tP:{value:D.texture},sc:{value:1},tH:{value:tH},l:{value:0},fin:{value:0}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp sampler3D;uniform sampler3D tD,tP;uniform highp sampler2D tH;uniform int l,sc;uniform float fin;const float Y[12]=float[12](${[...Array(VN)].map((_,i)=>yOf(i).toFixed(2)).join(',')});
      float hi(ivec2 p){return texelFetch(tH,clamp(p*sc+sc-1,ivec2(0),ivec2(${VX-1})),0).r;}
      vec3 at(sampler3D t,ivec2 p,int y){return textureLod(t,vec3((vec2(p)+.5)*float(sc)/${VX.toFixed(1)},(float(y)+.5)/12.),0.).rgb;}
      void main(){ivec2 p=ivec2(gl_FragCoord.xy);float y=Y[l],h=hi(p);bool sol=h>y+.5;vec3 me=at(tP,p,l),s=vec3(0.);float n=0.;
        for(int k=0;k<8;k++){ivec2 d=k<4?ivec2(k<2?k*2-1:0,k<2?0:k*2-5):ivec2((k&1)*2-1,(k&2)-1);ivec2 q=p+d;float w=k<4?1.:.6;if(hi(q)>y+.5){if(!sol){s+=me*.45*w;n+=w;}}else{s+=at(tP,q,l)*w;n+=w;}}
        if(sol){gl_FragColor=vec4(n>0.?s/n:vec3(0.),1.);return;}
        if(l>0){if(h>Y[l-1]+.5)s+=me*.3*1.6;else s+=at(tP,p,l-1)*1.6;}else s+=me*.35*1.6;n+=1.6;
        s+=l<11?at(tP,p,l+1)*.9:vec3(0.);n+=.9;
        gl_FragColor=vec4(sc>1?at(tD,p,l)*.612+s/n*.64:at(tD,p,l)*.34+s/n*.80,1.);}`});
  const s2=new T.Scene(),fq=new T.Mesh(new T.PlaneGeometry(2,2),f);fq.frustumCulled=false;s2.add(fq);
  for(let k=0;k<coarse+fine;k++){const c=k<coarse,R=(c?C:F)[k&1];f.uniforms.sc.value=c?2:1;for(let i=0;i<VN;i++){f.uniforms.l.value=i;ren.setRenderTarget(R,i);ren.render(s2,cam);}A=R;f.uniforms.tP.value=A.texture;}
  ren.setRenderTarget(o);U.lv.value=A.texture;for(const t of [D,...C,...F])if(t!==A)t.dispose();tH.dispose();g.dispose();m.dispose();f.dispose();return A;}
