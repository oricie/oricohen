// Walls and roofs of the whole district. A wall is one instanced quad per side of a footprint: the shader lays out storeys and bays, fills each bay
// with a module modelled and baked in Blender (tools/tokyo/facades.py), walks into its relief, and looks through the glass into a rendered room.
import * as T from 'three';import {U,lit,loadImage} from './world.js';import {MIRROR} from './tokyo-air.js';
export const BAYS=['punch','punch2','ribbon','ribbonfin','grid','fins','curtain','bronze','silver','capsule','slit','arch','zakkyo','zakkyo2','louvre','spandrel','glassblock','stonewin','screen','ribs','hotel','balc','balcfuton','balcsteel','balcwash','balcsmoke','corridor','bay','mortar','boards','sheet','shed','back','backduct','smallwin','entry','shutter','kawara'];
export const BI=Object.fromEntries(BAYS.map((n,i)=>[n,i]));
// the same integer hash in script and shader, so goods, awnings and lights outside match the shop that is drawn
export const uh=(a,b)=>{let h=(Math.imul(a>>>0,0x9E3779B1)^Math.imul((b>>>0)+0x7F4A7C15|0,0x85EBCA6B))>>>0;h=Math.imul(h^h>>>15,0xC2B2AE35)>>>0;h=(h^h>>>13)>>>0;return h;};
export const GLSL_HASH=`uint uh(uint a,uint b){uint h=(a*0x9E3779B1u)^((b+0x7F4A7C15u)*0x85EBCA6Bu);h=(h^(h>>15))*0xC2B2AE35u;return h^(h>>13);}float uf(uint a,uint b){return float(uh(a,b)&0xFFFFu)/65536.;}`;
// what kinds of shop open on a street: 0 Ginza and main streets, 1 drinking lanes, 2 ordinary back streets, 3 homes. -1 entrance, -2 shutter or garage, -3 plain wall with a window
export const TRADE=[[3,5,7,8,10,10,11,16,17,2,6,4,5,3,10,-1],[1,0,1,11,1,12,8,1,0,4,12,1,14,11,12,-2],[0,1,3,6,8,9,11,12,-1,-2,17,7,13,-1,-2,-3],[-1,-3,-2,-3,-1,-3,-2,9,-3,-1,6,-3,-2,-3,-1,-3]];
export const slots=L=>Math.max(1,Math.round(L/5.1));
export async function tokyoTextures(ren,shops){const [K,C,N,I,Q,G,DC,DA]=await Promise.all(['assets/skins.webp','assets/bays-c.webp','assets/bays-n.webp','assets/bays-i.webp','assets/rooms.webp','assets/grit.webp','assets/dress.webp','assets/dress-a.webp'].map(loadImage)),S=matchMedia('(pointer:coarse)').matches?256:512,n=BAYS.length,A=Math.min(8,ren.capabilities.getMaxAnisotropy());
  const px=(im,w=im.width,h=im.height,sy=0,sh=im.height)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,sy,im.width,sh,0,0,w,h);return g.getImageData(0,0,w,h).data;};
  const W=8*S,H=5*S,tc=new Uint8Array(S*S*4*n),tn=new Uint8Array(S*S*4*n);   // the sheet of normals is four grey sheets, one above the other: x, up, shade, depth
  const each=(d,f)=>{for(let k=0;k<n;k++){const ox=k%8*S,oy=(k>>3)*S;for(let y=0;y<S;y++){let s=((oy+S-1-y)*W+ox)*4,t=(k*S+y)*S*4;for(let x=0;x<S;x++,s+=4,t+=4)f(d,s,t);}}};
  each(px(C,W,H),(d,s,t)=>{tc[t]=d[s];tc[t+1]=d[s+1];tc[t+2]=d[s+2];});each(px(I,W,H),(d,s,t)=>{tn[t+3]=d[s];});const q4=N.height/4;for(let q=0;q<4;q++)each(px(N,W,H,q*q4,q4),q<3?(d,s,t)=>{tn[t+q]=d[s];}:(d,s,t)=>{tc[t+3]=d[s];});
  const arr=(d,s,n,srgb,w)=>{const t=new T.DataArrayTexture(d,s,s,n);t.format=T.RGBAFormat;t.wrapS=t.wrapT=w?T.RepeatWrapping:T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=A;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
  const Z=1024,KN=8,ts=new Uint8Array(Z*Z*4*KN),t3=new Uint32Array(ts.buffer);{const k=px(K),k32=new Uint32Array(k.buffer);for(let q=0;q<KN;q++)for(let y=0;y<Z;y++){const s=((q>>2)*Z+Z-1-y)*Z*4+(q&3)*Z;t3.set(k32.subarray(s,s+Z),(q*Z+y)*Z);}}
  // sixteen rooms, then sixteen dressed windows (tools/tokyo/windows.py): curtains, blinds, plants, people at the glass, with their cover in alpha
  const RZ=512,tr=new Uint8Array(RZ*RZ*4*32),t32=new Uint32Array(tr.buffer);[Q,DC].forEach((im,h)=>{const r32=new Uint32Array(px(im).buffer);for(let k=0;k<16;k++)for(let y=0;y<RZ;y++){const s=((k>>2)*RZ+RZ-1-y)*RZ*4+(k&3)*RZ;t32.set(r32.subarray(s,s+RZ),((k+h*16)*RZ+y)*RZ);}});{const q=px(DA);for(let k=0;k<16;k++)for(let y=0;y<RZ;y++){let s=(((k>>2)*RZ+RZ-1-y)*RZ*4+(k&3)*RZ)*4,d=(((k+16)*RZ+y)*RZ)*4+3;for(let x=0;x<RZ;x++,s+=4,d+=4)tr[d]=q[s];}}
  const g=new T.Texture(G);g.wrapS=g.wrapT=T.RepeatWrapping;g.anisotropy=A;g.needsUpdate=true;
  return{tK:{value:arr(ts,Z,KN,false,true)},tC:{value:arr(tc,S,n,true,true)},tN:{value:arr(tn,S,n,false,true)},tR:{value:arr(tr,RZ,32,true,false)},tG:{value:g},tS:{value:shops},uShop:{value:TRADE.flat()},uBay:{value:new T.Vector4()},uT:U.time,uQ:{value:1}};}
const QUAD=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),3));g.setIndex([0,1,2,0,2,3]);return g;})();
// growable list of walls: a = x0 z0 x1 z1 y0 y1, then 5 x 4 bytes, then building and side seed
export const QUADG=()=>QUAD;
export class Walls{constructor(){this.n=0;this.f=new Float32Array(6*96);this.b=new Uint8Array(20*96);this.s=new Uint16Array(2*96);}
  // d: {m module, v variants, alt, ap, code, wk, t:[r,g,b], lit, t2:[r,g,b], room, fh, bw, gf, par, zone, seed}
  add(x0,z0,x1,z1,y0,y1,d,es){if((this.n+1)*6>this.f.length)for(const k of ['f','b','s']){const q=new this[k].constructor(this[k].length*2);q.set(this[k]);this[k]=q;}const n=this.n++;this.f.set([x0,z0,x1,z1,y0,y1],n*6);
    this.b.set([d.m,d.alt??d.m,d.code|d.v<<4,d.wk,d.t[0],d.t[1],d.t[2],d.lit*255,d.t2[0],d.t2[1],d.t2[2],d.room|d.zone<<4,d.fh*50,d.bw*40,d.gf*40,d.par*50,(d.ap??0)*255,d.age*255,d.cloth*255,0],n*20);this.s.set([d.seed,es],n*2);}
  mesh(m,dm){const n=this.n,g=new T.InstancedBufferGeometry();g.index=QUAD.index;g.setAttribute('position',QUAD.attributes.position);g.setAttribute('normal',QUAD.attributes.normal);const f=new T.InstancedInterleavedBuffer(this.f.slice(0,n*6),6),b=new T.InstancedInterleavedBuffer(this.b.slice(0,n*20),20);
    g.setAttribute('aA',new T.InterleavedBufferAttribute(f,4,0));g.setAttribute('aB',new T.InterleavedBufferAttribute(f,2,4));['aI','aT','aW','aP','aE'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(b,4,i*4)));g.setAttribute('aS',new T.InstancedBufferAttribute(this.s.slice(0,n*2),2));g.instanceCount=n;
    const o=new T.Mesh(g,m);o.customDepthMaterial=dm;o.matrixAutoUpdate=false;return o;}}
const VTX=`attribute vec4 aA;attribute vec2 aB;attribute vec4 aI,aT,aW,aP,aE;attribute vec2 aS;`;
export function wallDepth(){const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 aA;attribute vec2 aB;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(mix(aA.x,aA.z,position.x),mix(aB.x,aB.y,position.y),mix(aA.y,aA.w,position.x));');};return m;}
// the flat walls as depth only, before everything else: what stands behind a house is then never shaded. Round the camera, where solid bays take over, it leaves a little more open than the wall does
export function wallFirst(u){const m=new T.MeshBasicMaterial({colorWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4});m.onBeforeCompile=s=>{s.uniforms.uBay=u.uBay;s.vertexShader='attribute vec4 aA;attribute vec2 aB;\nvarying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(mix(aA.x,aA.z,position.x),mix(aB.x,aB.y,position.y),mix(aA.y,aA.w,position.x));vQ=transformed;');s.fragmentShader='uniform vec4 uBay;varying vec3 vQ;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(uBay.w>0.&&distance(vQ,uBay.xyz)<uBay.w+6.)discard;');};return m;}
// the same bays as depth only, drawn before everything: whatever stands behind them is then never shaded
export function bayDepth(){const m=new T.MeshBasicMaterial({colorWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4});m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 aA;attribute vec2 aB;attribute vec4 aP;attribute vec3 aN;varying float vT;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec2 dw=aA.zw-aA.xy;float wl=length(dw);float gC=max(1.,floor(wl/(aP.y/40.)+.5)),gW=wl/gC,gX=(aN.x+position.x)*gW,gY=aP.z/40.+(aN.y+position.y)*(aP.x/50.);vec2 gT=dw/max(wl,.001);vec3 transformed=vec3(aA.x+gT.x*gX+gT.y*position.z,gY,aA.y+gT.y*gX-gT.x*position.z);vT=gY-aB.y+aP.w/50.;`);s.fragmentShader='varying float vT;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(vT>0.)discard;');};return m;}
export function wallMaterial(u,solid=false){const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:1});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=VTX+'flat varying vec4 vI,vT,vW,vP,vE;flat varying vec2 vS;varying vec3 vF;flat varying vec3 vLn;flat varying float vH;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','vec2 dw=aA.zw-aA.xy;float wl=length(dw);vec3 objectNormal=vec3(-dw.y,0.,dw.x)/max(wl,.001);')
      .replace('#include <begin_vertex>',`vec3 transformed=vec3(mix(aA.x,aA.z,position.x),mix(aB.x,aB.y,position.y),mix(aA.y,aA.w,position.x));vI=aI;vT=vec4(aT.rgb*aT.rgb/65025.,aT.a/255.);vW=vec4(aW.rgb*aW.rgb/65025.,aW.a);vP=aP/vec4(50.,40.,40.,50.);vE=aE/255.;vS=aS;vH=aB.y;vF=vec3(position.x*wl,transformed.y,wl);vLn=objectNormal;`);
        if(solid){const q=s.vertexShader;s.vertexShader='attribute vec3 aN;attribute vec4 aM;flat varying vec3 vGi;varying vec4 vCm;varying vec3 vGn;varying float vDp;\n'+q.replace(/vec3 transformed=vec3\(mix\(aA\.x[^;]*;/,`float gC=max(1.,floor(wl/(aP.y/40.)+.5)),gW=wl/gC,gX=(aN.x+position.x)*gW,gY=aP.z/40.+(aN.y+position.y)*(aP.x/50.);vec2 gT=dw/max(wl,.001);vec3 transformed=vec3(aA.x+gT.x*gX+gT.y*position.z,gY,aA.y+gT.y*gX-gT.x*position.z);vGi=aN;vCm=vec4(aM.rgb*aM.rgb,aM.a);vGn=normal;vDp=position.z;`).replace(/vF=vec3\([^;]*;/,'vF=vec3(gX,transformed.y,wl);');}
    s.fragmentShader=`precision highp sampler2DArray;flat varying vec4 vI,vT,vW,vP,vE;flat varying vec2 vS;varying vec3 vF;flat varying vec3 vLn;flat varying float vH;uniform highp sampler2DArray tC,tN,tR,tS,tK;uniform sampler2D tG;uniform float uT,uQ;uniform vec4 uBay;`+(solid?'\n#define BAY3D\nflat varying vec3 vGi;varying vec4 vCm;varying vec3 vGn;varying float vDp;\n':'')+`uniform float uShop[64];
      ${GLSL_HASH}
      float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      // the street in the glass. First the ray walks through the finished picture of the last frame (surface.js): what stands in the street is what the pane shows. Where that picture ends, a drawn street answers: houses with their own rhythm of windows, thin upright signs at their corners, a lit band of shops at the foot
      vec3 across(vec3 P,vec3 tX,float sd0){float u=dot(P,tX),bi=floor(u/27.),bu=fract(u/27.)*27.,q1=h2(vec2(bi,3.7)*.317+.11),q2=h2(vec2(bi,9.1)*.291+.23),H=16.+90.*q1*q1,pw=mix(1.5,3.2,q2),fh=3.5;vec2 g=vec2(bu/pw,P.y/fh),fw=min(vec2(fwidth(u)/pw,fwidth(P.y)/fh),vec2(8.)),f=abs(fract(g)-.5);
        float in1=smoothstep(1.,1.6,bu)*smoothstep(26.4,25.8,bu)*step(P.y,H),run=h2(vec2(floor(g.x/3.)+bi*5.,floor(g.y))*.193),one=h2(floor(g)*.371+bi*.77),on=step(.80-.18*q2,run)*step(.25,one),w=smoothstep(.44,.38,f.x)*smoothstep(.34,.28,f.y),k=exp(-max(fw.x,fw.y)*1.6);
        vec3 tint=run>.93?vec3(1.,.70,.36):q2<.45?vec3(.72,.95,1.):vec3(1.,.93,.74);vec3 c=tint*mix(.06,on*w*(.25+.9*one*one),k)*in1*step(4.5,P.y);
        float sy=(P.y-5.)/(7.+15.*q2),si=floor(sy),sh=h2(vec2(bi,si)*.413+.7),sb=smoothstep(.62,.40,abs(bu-1.1))*step(0.,sy)*step(P.y,min(H,46.))*smoothstep(.0,.03,.46-abs(fract(sy)-.5))*step(.35,sh)*(.55+.45*smoothstep(-.3,.5,sin(P.y*4.6+sh*40.)));
        vec3 sc=sh>.88?vec3(.10,.85,1.):sh>.76?vec3(1.,.12,.10):sh>.66?vec3(.12,1.,.42):sh>.56?vec3(1.,.55,.08):vec3(1.,.88,.72);c+=sc*sb*1.5*exp(-fwidth(u)*.5);
        c+=vec3(1.,.80,.55)*.55*smoothstep(4.6,3.6,P.y)*smoothstep(.2,1.2,P.y)*(.4+.6*h2(vec2(floor(u/4.5),1.)*.37));
        vec3 sky=mix(vec3(.030,.050,.088),vec3(.010,.018,.040),smoothstep(20.,240.,P.y));return c+sky*(1.-in1*.72);}

      #ifdef LFOG
      uniform vec4 uSsr;uniform highp sampler2D tPrev;uniform mat4 uPrevM;
      #endif
      vec3 mirrorCity(vec3 N,vec3 V,vec3 wN,vec3 tX,float fogd){vec3 R=reflect(V,N);float rn=max(dot(R,wN),.08);vec3 c=across(vWp+R*min(30./rn,230.),tX,0.);
      #ifdef LFOG
        if(uSsr.w>.5){vec3 P0=vWp+wN*.08;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),n=uSsr.x+3.,t0=0.,t=0.;vec4 a=uPrevM*vec4(P0,1.),b=uPrevM*vec4(R,0.);
          for(float i=0.;i<n;i++){t0=t;float f=(i+.55+.10*j)/n;t=340.*f*f*f+f*4.;vec4 q=a+b*t;if(q.w<.5)break;vec2 u=q.xy/q.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float d=q.w-textureLod(tPrev,u,0.).a;
            if(d>0.){if(d>(t-t0)*1.2+.4)continue;for(int k=0;k<5;k++){float m=(t0+t)*.5;q=a+b*m;u=q.xy/q.w*.5+.5;if(q.w-textureLod(tPrev,u,0.).a>0.)t=m;else t0=m;}
              q=a+b*t;u=q.xy/q.w*.5+.5;vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);c=mix(c,min(textureLod(tPrev,u,0.).rgb,vec3(6.)),e.x*e.y);break;}}}
      #endif
        return c;}
      vec3 gEm;float gRo,gGl;vec3 gNm;float gAo;uint sB,sE;float cols;
      float layer(vec2 c){float m=vI.x;if(vI.y!=vI.x&&uf(sE+31u,uint(max(c.x,0.)))<vE.x)return vI.y;float v=floor(vI.z/16.);if(v>1.)m+=floor(uf(sE+uint(max(c.y,0.))*57u,uint(max(c.x,0.))+3u)*v);return m;}
      vec3 cloth(uint k){float q=float(k&7u);return q<2.?vec3(.95,.86,.66):q<3.?vec3(.9,.58,.50):q<4.?vec3(.62,.74,.55):q<5.?vec3(.55,.66,.85):q<6.?vec3(.92,.72,.40):vec3(.86,.84,.80);}
      // the shop pictures carry depth: walk the ray through the room behind the pane
      vec3 shop(vec2 q,float ly,float mr,float w,vec3 V,vec3 tX,vec3 wN){if(mr<0.)q.x=1.-q.x;vec2 dx=dFdx(q),dy=dFdy(q);dx*=.65;dy*=.65;float pix=max(length(dx*1024.),length(dy*592.));if(pix>6.)return textureGrad(tS,vec3(q,ly),dx,dy).rgb;
        float dz=max(-dot(V,wN),1e-3),kx=dot(V,tX)*mr*5./w/dz,ky=V.y*2.89/2.9/dz;{float g=1./sqrt(1.+kx*kx*.42);kx*=g;ky*=g;}vec2 a=q-.5,b=vec2(kx,ky*1.7301)-a;float X=a.x*5.,sm=kx>0.?(2.5-X)/kx:(-2.5-X)/min(kx,-1e-4),tm=min(.5454,sm/(sm+5.)+.012),t=0.,st=tm/24.,pv=0.,th=st*1.3+.02;bool h=false;
        for(int i=1;i<=24;i++){t=st*float(i);float d=textureLod(tS,vec3(a+t*b+.5,ly),1.6).a*.5454;if(d<=t&&t-d<th){h=true;break;}pv=t;}if(h){float hi=t;for(int i=0;i<4;i++){float md=(pv+hi)*.5,d=textureLod(tS,vec3(a+md*b+.5,ly),1.6).a*.5454;if(d<=md&&md-d<th)hi=md;else pv=md;}t=hi;}else t=tm*.8;t*=1.-smoothstep(3.5,6.,pix);
        vec2 uq=clamp(a+t*b+.5,.002,.998);return textureGrad(tS,vec3(uq,ly),dx,dy).rgb;}
      `+s.fragmentShader.replace('#include <map_fragment>',`{
      gEm=vec3(0.);gGl=0.;gRo=.85;gAo=1.;gNm=vec3(0.,0.,1.);vec3 col;sB=uint(vS.x);sE=uint(vS.y);float code=mod(vI.z,16.),sd=float(sB&1023u)/1023.;
      vec2 px2=fwidth(vF.xy);float fp=max(px2.x,px2.y);vec3 V=normalize(vWp-cameraPosition),wN=vLn,tX=vec3(wN.z,0.,-wN.x);float dn=max(-dot(V,wN),.1);
      float fh=vP.x,gf=vP.z,zone=floor(vW.w/16.),room=mod(vW.w,16.),top=vF.y-(vH-vP.w);
      vec3 g1=texture2D(tG,vF.xy/vec2(4.2,4.2)+sd*7.).rgb,g2=texture2D(tG,vec2(vF.x/15.+sd*3.,vF.y/21.)).rgb,g3=texture2D(tG,vec2(vF.x/14.+sd,vF.y/90.),2.6).rgb;
      float grime=mix(1.,(1.-.42*smoothstep(.55,.25,g3.b)*exp(min(top,0.)*.09)-.12*smoothstep(.5,.3,g3.b))*(.90+.20*g2.r)*(1.-.22*exp(-vF.y*.5)),vE.y);
      // the skin of the solid wall, in true size whatever the bay does
      float wk=vI.w;vec3 skin=vT.rgb*mix(.36,1.02,smoothstep(.04,.75,vT.a));{float sl=dot(skin,vec3(.3,.5,.2));float hu=uf(sB,901u);vec3 hc=hu<.34?vec3(.80,.94,1.12):hu<.60?vec3(.84,1.02,.96):hu<.86?vec3(.95,1.,1.):vec3(1.12,.98,.82);skin=mix(vec3(sl)*hc,skin*hc,.16)*mix(1.10,.62,smoothstep(.05,.7,sl))*(.62+.55*uf(sB,902u));}vec3 sn=vec3(0.,0.,1.);float sr=.82;
      if(wk<.5){skin*=.90+.2*g1.r;sr=.55;}
      else if(wk<3.5)skin*=.94+.12*g1.r;
      else if(wk<4.5){vec2 t=vF.xy/vec2(.9,.6);t.x+=.5*mod(floor(t.y),2.);vec2 ti=floor(t),d=(.5-abs(fract(t)-.5))*vec2(.9,.6);float jn=1.-smoothstep(.004,.012+fp,min(d.x,d.y));skin*=(1.+(h2(ti*.31+sd)-.5)*.22)*(1.-.5*jn/(1.+fp*22.))*(.85+.3*g1.r);sr=.5;}
      else sr=.5;
      // the skin itself, modelled and rendered in true size (tools/tokyo/skins.py): concrete, render, tile, sheet
      // side faces of the near geometry go into the depth, so the grain runs round the corner instead of being drawn out into streaks
      {vec2 wq=vF.xy;
      #ifdef BAY3D
        wq+=vDp*vec2(abs(vGn.x),abs(vGn.y));
      #endif
        float kq=uf(sB,907u),kl=wk<.5?(kq<.5?2.:3.):wk<1.5?(kq<.36?6.:kq<.70?5.:4.):wk<2.5?(kq<.45?2.:kq<.8?3.:0.):wk<3.5?(kq<.6?1.:0.):wk<4.5?3.:7.,ks=kl>6.5?1.6:kl>5.5?1.175:kl>4.5?1.:kl>3.5?.9:kl>2.5?1.2:kl>1.5?1.6:kl>.5?1.8:2.4;vec2 kv=wq/ks;vec4 kk=texture(tK,vec3(kv,kl));
        float lum=dot(skin,vec3(.3,.5,.2)),soft=texture2D(tG,wq/13.+sd*5.,1.5).g;skin=mix(vec3(lum)*vec3(.97,1.,1.03),skin,.32);skin*=max(1.,.105/max(dot(skin,vec3(.3,.5,.2)),.01));skin*=(.16+1.68*kk.r)*(.90+.20*soft);sn=normalize(vec3((kk.gb*2.-1.)*1.7,1.));bool tile=kl>3.5&&kl<6.5;sr=clamp((tile?.42:kl>6.5?.5:.82)+.5*(.5-kk.r),.25,.95);
        if(tile&&fp<.05){vec2 tq=wq/(kl>5.5?vec2(.235,.0652778):kl>4.5?vec2(.05):vec2(.05,.15));if(kl>5.5)tq.x+=.5*mod(floor(17.999-mod(tq.y,18.))+0.,2.);float th=h2(floor(tq)*.137+sd);skin*=1.+(th-.5)*.22*exp(-fp*50.);}}   // no two tiles came from one kiln
      bool blind=code<.5,par=top>0.||code>14.5,low=!blind&&vF.y<gf&&vP.z>0.;
      if(blind||par){ // party walls: mortar or block, rain streaks, ghosts of the neighbour that was pulled down
        col=skin;if(blind){float sc2=uf(sE,77u);col=mix(skin,vec3(.19,.21,.22),wk>.5&&wk<1.5?.30:.12);
          if(sc2<.30){float cy=step(.5,fract(vF.x/.076));col*=mix(1.,.72+.4*cy,exp(-fp*26.));} // corrugated sheet
          else if(sc2<.55){vec2 b=vF.xy/vec2(.40,.20);b.x+=.5*mod(floor(b.y),2.);vec2 bf=(.5-abs(fract(b)-.5))*vec2(.40,.20);col*=(1.+(h2(floor(b)*.21+sd)-.5)*.45*exp(-fp*7.))*(1.-.45*(1.-smoothstep(.004,.014+fp,min(bf.x,bf.y)))/(1.+fp*30.));} // block
          float gh=fh*(1.5+2.*uf(sE,5u)),gx=smoothstep(.0,.05+fp,vF.x-vF.z*.08)*smoothstep(.0,.05+fp,vF.z*(.6+.35*uf(sE,6u))-vF.x)*smoothstep(.05+fp,.0,vF.y-gh-min(vF.x,vF.z*.7-vF.x)*.5);col=mix(col,col.bgr*vec3(.62,.60,.58)+vec3(.02,.03,.03),gx*.75); // the gable of the house that stood here
          float mo=smoothstep(.52,.75,g2.r)*exp(-vF.y*.07);col=mix(col,vec3(.05,.075,.045),mo*.55);}float f=abs(fract((vF.y-gf)/fh)-.5)*fh;if(blind){col*=1.-.25*(1.-smoothstep(0.,.04+fp,fh*.5-f))/(1.+fp*14.);float pt=uf(sE,floatBitsToUint(floor(vF.x/3.7))+uint(vF.y/2.9));col*=pt>.86?1.28:pt<.12?.76:1.;sn=vec3(0.,0.,1.);sr=.88;}
        else if(top>0.&&code<14.5)col*=1.-.5*exp(-top*14.);
        col*=grime*(blind?1.:.95);gNm=sn;gRo=sr;}
      else if(low){ // street level
        float ns=max(1.,floor(vF.z/5.1+.5)),bw=vF.z/ns,s=min(floor(vF.x/bw),ns-1.);uint k=uh(sE,uint(s));float ty=uShop[int(zone)*16+int(k&15u)];float x=vF.x-s*bw,w=max(2.4,bw-.34),a=(x-bw*.5)/w+.5,y=(vF.y-.12)/2.9;
        col=skin*.8*grime;gNm=sn;gRo=sr;if(ty<-1.5&&ty>-2.5||ty<-2.5||ty<0.){vec2 q=vec2(a,vF.y/3.2);float ly=ty<-2.5?(zone>2.5?28.:0.):ty<-1.5?36.:35.;if(q.x>0.&&q.x<1.&&q.y<1.){vec2 dx=dFdx(q),dy=dFdy(q);float rp=floor(w/3.+.5);q.x*=rp;dx.x*=rp;dy.x*=rp;dx*=.65;dy*=.65;vec4 c=textureGrad(tC,vec3(q,ly),dx,dy),e=textureGrad(tN,vec3(q,ly),dx,dy);float gl=smoothstep(.8,.97,e.a);col=mix(skin*c.rgb*1.6*grime,c.rgb,smoothstep(.45,.62,e.a));gAo=e.b;gNm=vec3(e.rg*2.-1.,1.);if(gl>0.){float on=step(.45,uf(k,5u));gEm=(ty>-1.5?vec3(1.,.93,.78):vec3(1.,.78,.5))*gl*on*(ty>-1.5?.8:.35);gRo=mix(gRo,.08,gl);}}}
        else if(a>0.&&a<1.&&y>0.&&y<1.){float sh=ty>12.5&&ty<13.5?.4:1.5;vec3 c=shop(vec2(a,y),ty,1.,w,V,tX,wN);gEm=c*(.7+.5*c)*sh;col=vec3(.02);gRo=.07;}
        else if(y>=1.){col=vec3(.10)+skin*.2;gRo=.4;}}
      else if(wk>5.5){ // a tower of dark blue glass: panes a metre and a half wide, storeys lit in rows by whoever works late, and the city in the skin
        float np=max(1.,floor(vF.z/1.5+.5)),pw=vF.z/np,px=vF.x/pw,py=(vF.y-gf)/fh,f=floor(py),y=fract(py),ax=fwidth(px),ay=fwidth(py),mx=ax*pw,my=ay*fh;uint fi=uint(max(f,0.)),ci=uint(max(floor(px),0.));
        float lx=clamp((.035-min(fract(px),1.-fract(px))*pw)/max(mx,.004)+.5,0.,1.)*min(1.,.07/max(mx,.004)),ly=clamp((.04-min(abs(y-.30),min(y,1.-y))*fh)/max(my,.004)+.5,0.,1.)*min(1.,.08/max(my,.004)),line=max(lx,ly);
        float vis=mix(smoothstep(.30-ay,.30+ay,y)*(1.-smoothstep(.985-ay,.985+ay,y)),.62,smoothstep(.45,1.2,ay));
        float wd=3.+float(uh(sE+fi,7u)&7u),tn=uf(sE*3u+fi,uint(floor(px/wd))+91u),fl=uf(sB,fi+11u),pn=uf(sE+fi*131u,ci+17u),la=.10+.34*vT.a;
        float on=mix(la,step(1.-la,tn*.5+fl*.5)*(.35+.65*step(.14,pn)),smoothstep(1.6,.5,max(ax,ay)));on=max(on,step(.988,pn)*.8*smoothstep(1.2,.4,ax));
        vec3 rd=vec3(dot(V,tX),V.y,max(dn,.05));float tb=9./rd.z,tc=rd.y>0.?(.985-y)*fh/max(rd.y,1e-3):y*fh/max(-rd.y,1e-3),t=min(tb,tc),z=rd.z*t,hx=vF.x+rd.x*t,ab=exp(-mx*7.);float b;
        if(tb<tc){float q=h2(vec2(floor(hx/1.3),f)+sd);b=.30+.45*q*step(.25,q);}
        else if(rd.y>0.){float tu=smoothstep(.10,.04,abs(fract(z/2.2+.1)-.5))*smoothstep(.02,.06,fract(hx/1.8))*smoothstep(1.,.92,fract(hx/1.8));b=.42+mix(.55,5.*tu,ab);}   // the tubes in the ceiling, seen from the street
        else{float q=h2(floor(vec2(hx/1.6,z/2.))+f*3.1+sd);b=.16+.40*q;}
        b*=mix(1.,.6,z/9.);{float bl=uf(sE+ci*77u,fi+400u),dr=bl<.22?1.:bl<.42?.35+.4*fract(bl*37.):0.;b=mix(b,.34,step(1.-y,dr*.69)*.85);}   // blinds, down or half down
        vec3 ti=tn<.60?vec3(.78,.95,1.08):tn<.90?vec3(1.05,.84,.55):tn<.925?vec3(.10,.30,1.4):vec3(.70,1.,.84);float br=uf(sE+fi*7u,uint(floor(px/wd))+5u);
        gEm=b*ti*vis*(1.-line)*on*(.55+.8*br);
        vec2 kq=vec2(ci,f),bw2=vec2(fract(px)-.5,y-.5)*exp(-mx*3.);vec3 N=normalize(wN+tX*((h2(kq*.37+sd)-.5)*.022+bw2.x*.016)+vec3(0.,(h2(kq*.71+sd)-.5)*.018+bw2.y*.014,0.));float fr=min(.10+.90*pow(1.-clamp(-dot(V,N),0.,1.),3.6),.82);
        gEm*=1.-fr*.6;gEm+=mirrorCity(N,V,wN,tX,0.)*vec3(.80,.92,1.06)*fr*(1.-line)*.85+vec3(.0016,.0030,.0060)+vis*(1.-line)*vec3(.018,.032,.058)*(.35+1.5*pn*pn)*(1.-on)*(1.-fr);   // rooms where nobody works still catch a little of the city
        col=mix(mix(vec3(.017,.024,.036),vec3(.007,.011,.018),vis),vec3(.060,.072,.088),line);gNm=sn;gRo=mix(.09,.45,line);gGl=(1.-line)*.9;}
      else{
        cols=max(1.,floor(vF.z/vP.y+.5));float bw=vF.z/cols;vec2 sc=vec2(bw,fh),g=vec2(vF.x,vF.y-gf)/sc,gx=dFdx(g)*.65,gy=dFdy(g)*.65;vec2 id=floor(g);
        // relief: the wall face is at 0, balconies reach 1.2 m in, air conditioners stand out

      #ifdef BAY3D
        if(vF.y>vH-vP.w)discard;id=vGi.xy;vec2 p=id+clamp(g-id,.003,.997);float ly=vGi.z;vec4 c=vec4(vCm.rgb,.25+vDp*.55),e=textureGrad(tN,vec3(p,ly),gx,gy),ct=textureGrad(tC,vec3(p,ly),gx,gy);
        // where the picture of the bay lies on this very face, its small things are drawn on it: joints, hoods, cables, rust
        float on3=step(.5,vGn.z)*(1.-smoothstep(.10,.14,abs(ct.a*1.8-.45-vDp)));c.rgb=mix(c.rgb,ct.rgb,on3);e.a=mix(vCm.a,e.a,on3);e.rg=mix(vec2(.5),e.rg,on3);e.b=mix(mix(.55,1.,exp(-max(vDp,0.)*2.2)),e.b,step(.5,vGn.z));
      #else
        if(uBay.w>0.&&vF.y<vH-vP.w){vec3 bc=vWp+tX*((clamp(id.x,0.,cols-1.)+.5)*bw-vF.x)+vec3(0.,gf+(id.y+.5)*fh-vF.y,0.)-uBay.xyz;if(dot(bc,bc)<uBay.w*uBay.w)discard;}
        vec2 sl=vec2(dot(V,tX),V.y)/dn;sl*=min(1.,1.5/max(length(sl),1e-3));sl/=sc;vec2 hx=gx*1.54,hy=gy*1.54;{float k=max(1.,.0062/max(length(hx),length(hy)));hx*=k;hy*=k;}vec2 p=g;float pixm=fp;if(pixm<.09*uQ){float d=-.42,st=.04,la=d;for(int i=0;i<21;i++){vec2 q=g+sl*d;vec2 c=floor(q);float e=textureGrad(tC,vec3(q,layer(c)),hx,hy).a*1.8-.45;if(e<=d+.012){float lo=la,hi=d;for(int j=0;j<5;j++){float md=(lo+hi)*.5;vec2 r=g+sl*md;float f=textureGrad(tC,vec3(r,layer(floor(r))),hx,hy).a*1.8-.45;if(f<=md+.012)hi=md;else lo=md;}d=hi;break;}la=d;d+=st;st*=1.07;}d=min(d,1.3);p=mix(g+sl*d,g,smoothstep(.05*uQ,.09*uQ,pixm));}
        else p=g+clamp(sl*.12,-.12,.12)*(1.-smoothstep(.1,.5,pixm));
        p.y=max(p.y,.001);p.x=clamp(p.x,.001,cols-.001);id=floor(p);float ly=layer(id);vec4 c=textureGrad(tC,vec3(p,ly),gx,gy),e=textureGrad(tN,vec3(p,ly),gx,gy);
      #endif

        if(abs(ly-13.)<.5&&max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))>.12)c.rgb=cloth(uh(sE+uint(max(id.y,0.))*7u,uint(max(id.x,0.))))*.30;float gl=smoothstep(.78,.96,e.a),fx=smoothstep(.45,.62,e.a),w2=smoothstep(.14,.28,e.a);vec3 k1=c.rgb*1.62;col=mix(mix(skin*k1,vW.rgb*k1*(.8+.3*g1.r),w2),c.rgb,fx)*mix(grime,1.,gl);gAo=mix(1.,e.b,.55+.45*uf(sE+uint(max(id.y,0.))*13u,uint(max(id.x,0.))+61u));gNm=vec3((e.rg*2.-1.)*vec2(1.,1.),1.);gNm=normalize(mix(sn*vec3(1.,1.,1.),gNm,clamp(length(e.rg*2.-1.)*3.+fx,0.,1.)));
      #ifdef BAY3D
        gNm=abs(vGn.z)>.5?normalize(vec3(sn.xy*(1.-fx)+(e.rg*2.-1.)*1.2,1.)):vGn;
      #endif
gRo=mix(mix(sr,.5,fx),.06,gl);
        gGl=gl;col*=mix(1.,.35,gl);
        // who is still at work, who is home: by storey, by tenant, by window
        uint r=uint(max(id.x,0.)),f=uint(max(id.y,0.));float wd=2.+float(uh(sE+f,7u)&3u);float fl=uf(sB,f+11u),tn=uf(sE*3u+f,uint(id.x/wd)+91u),wn=uf(sE+f*131u,r+17u);if(room>.5&&room<1.5)room=uf(sB,f+300u)<.55?9.:0.;bool home=room>3.5&&room<7.5||room>11.5&&room<12.5;
        float bz=uf(sB,903u),la=vT.a*(home?.35+.40*bz:.70+.30*bz);float on=home?step(1.-la,wn):step(1.-la,tn*.6+fl*.4)*step(.10,wn);on=max(on,step(.985,wn));
        float seen=smoothstep(1.5,.6,max(fwidth(g.x),fwidth(g.y)));on=mix(la*.8,on,seen);
        if(gl>.0){vec2 fr=fract(p);uint rk=uh(sB+f*7u,home?r:uint(id.x/wd));float ro=home?4.+float(rk&3u):room>7.5?(room>8.5&&room<9.5?8.+float(rk%4u):room):float(rk&3u);if(room>12.5)ro=room;
          vec3 rd=vec3(dot(V,tX)/sc.x,V.y/sc.y,dn/4.2);vec3 t3=vec3((rd.x>0.?1.-fr.x:fr.x)/max(abs(rd.x),1e-3),(rd.y>0.?1.-fr.y:fr.y)/max(abs(rd.y),1e-3),1./rd.z);float t=min(t3.x,min(t3.y,t3.z));vec2 hp=fr+rd.xy*t;float hz=t*rd.z;vec2 ru=.5+(hp-.5)/(1.+hz);
          vec3 rm=textureLod(tR,vec3(clamp(ru,.004,.996),ro),clamp(log2(fp/bw*680.),0.,7.)).rgb;float w3=uf(rk,uint(r)+5u);float rl=dot(rm,vec3(.3,.5,.2));vec3 em=rm*(1.7+2.2*rl+2.6*rl*rl*rl)*(home?1.5:1.25)*(.65+.7*w3);
          // curtains and blinds, lit from behind
          {uint dk=uh(sE+r*77u,f+400u);float cu=float(dk&255u)/255.;int pk=int(dk>>8)&15;const int HM[16]=int[16](0,1,2,1,6,0,12,15,8,1,2,7,0,1,6,12),OF[16]=int[16](3,4,5,10,3,7,9,4,11,13,10,3,8,5,4,3),BR[16]=int[16](14,8,1,14,3,11,13,14,2,8,14,7,1,3,14,8);bool fun=ro>7.5&&ro<12.5;
          if(cu<(home?.86:fun?.45:.30+vE.z*.5)){int di=home?HM[pk]:fun?BR[pk]:OF[pk];vec2 dq=vec2((dk&4096u)>0u&&di!=11?1.-fr.x:fr.x,fr.y);vec4 dr=textureGrad(tR,vec3(clamp(dq,.003,.997),float(16+di)),gx,gy);vec3 dc=dr.rgb;if(di<3||di==12||di==8){vec3 cc=cloth(dk>>14);dc*=mix(vec3(1.),cc*cc*1.5,di==8?.5:1.);}
            em=mix(em,dc*(di<3||di==6||di==12||di==15?1.8+1.0*fr.y:3.)*(.7+.6*w3),dr.a);col=mix(col,dc*.10,dr.a*gl);}}
          vec3 tint=home?mix(vec3(1.,.74,.40),vec3(.74,1.,.90),step(.62,wn)):tn<.45?vec3(.72,1.,.86):tn<.72?vec3(.76,.93,1.12):tn<.90?vec3(1.,.82,.46):vec3(.96,1.,.98);
          gEm=em*tint*gl*on*(.45+1.15*smoothstep(.1,.9,vT.a));}   // no two houses burn equally bright: some are nearly dark, a few blaze
        if(gl>.5&&!home&&code>1.5&&id.y>.5&&id.y<9.5&&mod(id.x+floor(sd*3.),3.)<.5){vec2 q=(fract(p)-vec2(.36,.66))*sc;float tr=smoothstep(.0,.008+fp,min(q.y+.10,.10-q.y))*smoothstep(.0,.008+fp,(q.y+.10)*.58-abs(q.x));col=mix(col,vec3(.42,.02,.015),tr);gEm=mix(gEm,vec3(.10,.004,.002),tr);gGl*=1.-tr;}
        if(ly>25.5&&ly<26.5)gEm+=vec3(.8,1.,.9)*smoothstep(.0,.9,e.b)*(1.-gl)*c.rgb*.55*smoothstep(.0,.3,c.a-.25);   // gallery lights
      }
      // soot and night above the shop fronts: the paint loses its colour, glass and rooms are not touched (gEm)
      {float up=smoothstep(4.,15.,vF.y);col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(.97,1.,1.04),up*.45)*mix(1.,.80,up);}
      diffuseColor.rgb*=col;}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;')
      .replace('#include <normal_fragment_maps>','{vec3 tx=vec3(vLn.z,0.,-vLn.x);vec3 w=normalize(tx*gNm.x+vec3(0.,1.,0.)*gNm.y+vLn*'+(solid?'gNm.z':'max(gNm.z,.25)')+');normal=normalize((viewMatrix*vec4(w,0.)).xyz);}')
      .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=gEm+diffuseColor.rgb*vec3(.17,.145,.125)*smoothstep(45.,130.,vF.y);   // over the reach of the light volume the towers stand in the glow of the city

        if(gGl>.05){ // dark glass shows the street and the lit fronts across it; no two panes hang quite straight
          vec3 V=normalize(vWp-cameraPosition),tx=vec3(vLn.z,0.,-vLn.x);vec2 pq=vF.xy/vec2(1.5,vP.x)+vec2(0.,-vP.z/vP.x),pn=floor(pq);float a=h2(pn*.37+vS.y*.013)-.5,b=h2(pn*.71+vS.y*.017)-.5;vec3 N=normalize(vLn+tx*(a*.026+(fract(pq.x)-.5)*.014)+vec3(0.,b*.020+(fract(pq.y)-.5)*.012,0.));float f=min(.07+.93*pow(1.-clamp(-dot(V,N),0.,1.),4.),.74);
          totalEmissiveRadiance+=mirrorCity(N,V,vLn,tx,0.)*vec3(.90,.95,1.)*f*gGl*.85;}
#include <emissivemap_fragment>`)
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gAo;totalEmissiveRadiance=gEm+(totalEmissiveRadiance-gEm)*mix(1.,gAo,.8);');
  };m.customProgramCacheKey=()=>'twall'+solid;return lit(m,{k:1.2,fall:10,key:'tw',spec:.16});}
// ---------- roofs: flat polygons and tiled slopes ----------
export class Roofs{constructor(){this.p=[];this.a=[];this.i=[];}
  // tri or quad list; a: [kind, seed, r,g,b, u,v]
  v(x,y,z,nx,ny,nz,k,sd,t,u=x,v=z){this.p.push(x,y,z,nx,ny,nz,u,v);this.a.push(k,sd,0,0,t[0],t[1],t[2],0);return this.p.length/8-1;}
  mesh(m){const g=new T.BufferGeometry(),f=new T.InterleavedBuffer(new Float32Array(this.p),8),b=new T.InterleavedBuffer(new Uint8Array(this.a),8);g.setAttribute('position',new T.InterleavedBufferAttribute(f,3,0));g.setAttribute('normal',new T.InterleavedBufferAttribute(f,3,3));g.setAttribute('aU',new T.InterleavedBufferAttribute(f,2,6));g.setAttribute('aI',new T.InterleavedBufferAttribute(b,2,0));g.setAttribute('aT',new T.InterleavedBufferAttribute(b,3,4,true));g.setIndex(this.p.length/8>65535?new T.BufferAttribute(new Uint32Array(this.i),1):new T.BufferAttribute(new Uint16Array(this.i),1));const o=new T.Mesh(g,m);o.matrixAutoUpdate=false;return o;}}
export const ROOF={gravel:0,green:1,sheet:2,slab:3,silver:4,red:5,kawara:6,copper:7,seam:8,lawn:9,asphalt:10,deck:11};
export function roofMaterial(u){const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:1.1});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tC:u.tC,tN:u.tN,tG:u.tG,tMg:u.tMg,tMs:u.tMs,tSg:u.tSg});
    s.vertexShader='attribute vec2 aU,aI;attribute vec3 aT;flat varying vec2 vI;flat varying vec3 vT;varying vec2 vU;varying vec3 vLn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvI=aI;vT=aT*aT;vU=aU;vLn=normal;');
    s.fragmentShader=`precision highp sampler2DArray;flat varying vec2 vI;flat varying vec3 vT;varying vec2 vU;varying vec3 vLn;uniform highp sampler2DArray tC,tN;uniform sampler2D tG;vec3 gNm;float gRo,gWet;
      //MIRROR
      float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n`+s.fragmentShader.replace('#include <map_fragment>',`{
      float k=vI.x,sd=vI.y/255.;vec2 w=vU;vec3 a=texture2D(tG,w/3.1+sd*5.).rgb,b=texture2D(tG,w/17.+sd*3.).rgb,d=texture2D(tG,w/1.1).rgb;float fp=fwidth(w.x)+fwidth(w.y);vec3 c=mix(vec3(dot(vT,vec3(.34))),vT,.30)*.48;gNm=vec3(0.,0.,1.);gRo=.8;float pond=smoothstep(.66,.72,(a.r-.5)*.12+vn(w*.13+sd*9.)*.7+vn(w*.41+sd*5.)*.3)*.8;
      if(k<.5){c*=.45+1.1*mix(.5,d.g,exp(-fp*6.));gNm=normalize(vec3((d.g-.5)*1.2,(a.g-.5)*1.2,1.));gRo=.9;pond*=.5;}
      else if(k<2.5||k>3.5&&k<5.5){vec2 j=abs(fract(w/vec2(1.02,7.5))-.5)*vec2(1.02,7.5);float jl=max(1.-smoothstep(0.,.03+fp,.51-j.x),1.-smoothstep(0.,.04+fp,3.75-j.y));c*=(.62+.75*a.r)*(1.-.28*jl/(1.+fp*14.));float pt=h2(floor(w/vec2(4.1,3.3))+sd*9.);if(pt>.84)c=mix(c,vec3(.05,.055,.06),.75);else if(pt<.10)c=mix(c,vec3(.36,.35,.36),.65);else if(pt<.17)c=mix(c,vec3(.13,.20,.15),.6);else if(pt>.79)c=mix(c,vec3(.20,.11,.09),.6);c*=.82+.36*h2(floor(w/vec2(1.02,7.5))+sd);c*=.5+1.05*b.r;gRo=k<1.5?.45:.6;
        // a wide roof was never laid or mended in one go: fields of other age, bald concrete, tar along the joints, a trodden path
        vec2 F=w/vec2(12.24,15.),fi=floor(F),ff=(.5-abs(fract(F)-.5))*vec2(12.24,15.);float q=h2(fi*.37+sd*3.),bald=smoothstep(.50,.66,vn(w*.21+sd*7.)*.62+a.r*.38)*step(.35,h2(vec2(sd,3.)));c*=.72+.56*q;if(q>.72)c=mix(c,vec3(dot(c,vec3(.34)))*vec3(1.03,1.,1.02),.8);else if(q<.16)c=mix(c,vec3(.055,.05,.045),.35);c=mix(c,vec3(.44,.42,.43)*(.4+1.1*a.g),bald*.8);
        float tar=1.-smoothstep(.05,.10+fp,min(ff.x,ff.y)+(a.b-.5)*.12);c=mix(c,vec3(.02,.021,.022),tar*.75);float py=abs(w.y-(h2(vec2(sd,8.))-.5)*14.);c=mix(c,c*1.7+.03,(1.-smoothstep(.45,.6+fp,py))*.5*step(.4,h2(vec2(sd,5.))));gRo=mix(gRo,.85,max(bald,.5*tar));}
      else if(k<3.5){vec2 t=w/.5,j=(.5-abs(fract(t)-.5))*.5;float jl=1.-smoothstep(.008,.02+fp,min(j.x,j.y));c*=(1.+(h2(floor(t)*.17+sd)-.5)*.4*exp(-fp*3.))*(1.-.55*jl/(1.+fp*16.))*(.55+.9*b.r);}
      else if(k<7.5){float ly=37.;vec4 q=texture(tC,vec3(w/1.8,ly)),n=texture(tN,vec3(w/1.8,ly));float far=exp(-fp*2.);c*=q.rgb*2.4*mix(1.,n.b,.9)*(.7+.6*b.r);gNm=normalize(vec3((n.rg*2.-1.)*far,1.));gRo=k>6.5?.6:.42;}
      else if(k<8.5){float r=fract(w.x/.42),sm=1.-smoothstep(.03,.06+fp*2.,abs(r-.5));c*=(.7+.6*a.r)*(1.+.5*sm/(1.+fp*9.));gNm=normalize(vec3((r-.5)*sm*4.,0.,1.));gRo=.42;}
      else if(k<9.5){c*=(.5+d.g)*(.6+.8*b.r);gRo=.95;}
      else if(k<10.5){c*=(.6+.8*d.g*exp(-fp*4.)+.2)*(.6+.8*b.r);float ln=1.-smoothstep(.05,.08+fp,abs(fract(w.x/2.5)-.5)*2.5);c=mix(c,vec3(.45),ln*.7*step(.5,fract(w.y/11.)));}
      else{float r=fract(w.x/.14);c*=(.6+.6*h2(vec2(floor(w.x/.14),sd)))*(1.-.5*smoothstep(.4,.48,abs(r-.5))*exp(-fp*10.));}
      gWet=k<5.5?pond*.9:k>9.5?.10:k>5.5&&k<8.5?.12:0.;c*=1.-.45*pond-.16*gWet;gNm=normalize(mix(gNm,vec3(0.,0.,1.),pond));gRo=mix(gRo,.05,pond);c=mix(vec3(dot(c,vec3(.3,.5,.2)))*vec3(.88,1.,1.10),c,.45)*.58;diffuseColor.rgb*=c;}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;')
      .replace('#include <normal_fragment_maps>','{vec3 n=normalize(vLn),tx=abs(n.y)>.985?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),n)),ty=cross(n,tx);vec3 w=normalize(tx*gNm.x+ty*gNm.y+n*gNm.z);normal=normalize((viewMatrix*vec4(w,0.)).xyz);}')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if(gWet>.02){vec3 V=normalize(vWp-cameraPosition),n=normalize(vLn+vec3((vn(vWp.xz*1.7)-.5)*.05,0.,(vn(vWp.xz*1.7+9.)-.5)*.05)),R=reflect(V,n);float f=.05+.95*pow(1.-clamp(-dot(V,n),0.,1.),4.);if(R.y>-.2)totalEmissiveRadiance+=(neonIn(vWp,R)*1.25+textureLod(uLFh,(vWp.xz+R.xz*14.)*uLFs.x+.5,2.).rgb*.30)*f*gWet;}`);
    s.fragmentShader=s.fragmentShader.replace('//MIRROR','//M').replace('void main() {',`${MIRROR}\nvoid main() {`);
  };m.customProgramCacheKey=()=>'troof';return lit(m,{k:2.3,fall:9,key:'tr',spec:1.4});}
