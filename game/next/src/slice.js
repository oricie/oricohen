// One stretch of Chuo-dori at Ginza 4-chome built in Blender (tools/slice): real depth, real shops, and light that was really computed there.
//  - light map: direct and bounced light of every sign, window, lamp and shop, worked out by Cycles (slice-l), and the same for the street seen from above (slice-f)
//  - the cage: 45 x 16 x 14 light meters of six sides (slice-g). They give the grain of the walls its shading; whatever moves may read them too
//  - three pictures of the street all round, taken in the game when it starts, read as if painted on the inside of the street's own box: reflections stand where the things stand
//  - flashes, rounds and the aircraft's lamps come on top, as everywhere
import * as T from 'three';import {U,loadImage} from './world.js';import {buf} from './util.js';
export const OWN=new Set([9096,9097,9100,9065,9066,9064,9063,9041,9125]);
const OX=966.7,OZ=-826.4,AX=[.6515,-.7586],AN=[.7586,.6515],MAX=16,LAYERS=14,SZ=768;
export const at=(u,v)=>[OX+AX[0]*u+AN[0]*v,OZ+AX[1]*u+AN[1]*v],inSlice=(x,z,m=0)=>{const a=x-OX,b=z-OZ,u=a*AX[0]+b*AX[1],v=a*AN[0]+b*AN[1];return u>-36-m&&u<52+m&&v>-14.7-m&&v<13.3+m;};
const px=async(p,w,h)=>{const i=await loadImage(p),c=document.createElement('canvas');c.width=w=w||i.width;c.height=h=h||i.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,w,h);return{d:g.getImageData(0,0,w,h).data,w,h};};
const FRAME=`const vec2 SU=vec2(${AX}),SN=vec2(${AN}),SO=vec2(${OX},${OZ});vec3 dec(vec3 c){return c*c*c*${MAX}.;}`;
// light meters: the light that arrives on a face turned towards n
const CAGE=`uniform highp sampler3D sG;vec3 cage(vec3 w,vec3 n){vec2 q=w.xz-SO;vec3 p=vec3((dot(q,SU)+36.)/2.,(dot(q,SN)+13.6)/1.75,(w.y-.5)/3.);p=clamp(p,vec3(.0),vec3(44.,15.,13.));vec3 a=n*n,s=vec3((p.x+.5)/45.,(p.y+.5)/16.,0.);float z=(p.z+.5);
  vec3 f=vec3(n.x>0.?0.:1.,n.y>0.?2.:3.,n.z>0.?4.:5.);
  #define CG(k) dec(textureLod(sG,vec3(s.xy,(k*14.+clamp(z,.5,13.5))/84.),0.).rgb)
  return CG(f.x)*a.x+CG(f.y)*a.y+CG(f.z)*a.z;}`;
const U3={sG:{value:null},sF:{value:null},sOn:{value:0},c0:{value:null},c1:{value:null},c2:{value:null},sP:{value:0},tA:{value:null}};
// the street of the game (plan.js) and whatever else is lit from the light field may take the computed light of the slice instead
export const floorLight={head:FRAME+'uniform sampler2D sF;uniform float sOn;vec4 floorLight(vec2 w){vec2 q=w-SO,p=vec2((dot(q,SU)+36.)/88.,(dot(q,SN)+14.7)/28.);vec2 e=smoothstep(vec2(0.),vec2(.05,.012),p)*smoothstep(vec2(0.),vec2(.05,.012),1.-p);return vec4(dec(textureLod(sF,p,0.).rgb),e.x*e.y*sOn);}\n',uniforms:{sF:U3.sF,sOn:U3.sOn}};
export async function buildSlice(scene,ren,AT){
  const [ab,L,F,Gd,C,N,D,Ro]=await Promise.all([buf('assets/slice.bin'),loadImage('assets/slice-l.webp'),loadImage('assets/slice-f.webp'),px('assets/slice-g.webp'),px('assets/slice-c.webp'),px('assets/slice-n.webp'),loadImage('assets/slice-d.webp'),loadImage('assets/rooms.webp')]);
  const tex=(i,srgb,rep)=>{const t=new T.Texture(i);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;return t;};
  const arr=(d,srgb)=>{const t=new T.DataArrayTexture(new Uint8Array(d.d.buffer),SZ,SZ,LAYERS);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;};
  const lm=tex(L);lm.generateMipmaps=false;lm.minFilter=T.LinearFilter;lm.anisotropy=1;const fl=tex(F);fl.flipY=false;fl.generateMipmaps=false;fl.minFilter=T.LinearFilter;U3.sF.value=fl;
  {const o=new Uint8Array(45*16*84*4);for(let y=0;y<14;y++)for(let v=0;v<16;v++)for(let s=0;s<6;s++)for(let u=0;u<45;u++){const i=((y*16+v)*270+s*45+u)*4,j=(((s*14+y)*16+v)*45+u)*4;for(let q=0;q<4;q++)o[j+q]=Gd.d[i+q];}
   // the picture holds x+ x- y+ y- z+ z- of the game's axes
   const t=new T.Data3DTexture(o,45,16,84);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;U3.sG.value=t;}
  const rooms=tex(Ro,true);rooms.generateMipmaps=true;U3.tA.value=AT.tex;
  // ---------- quads ----------
  const [n,ng,ns]=new Uint32Array(ab,0,4);let o=16;const P=new Float32Array(ab,o,n*12);o+=n*48;const uv=new Float32Array(ab,o,n*8);o+=n*32;const l2=new Uint16Array(ab,o,n*8);o+=n*16;const A=new Uint8Array(ab,o,n*4);o+=n*4;const Tn=new Uint8Array(ab,o,n*3);o+=n*3;o+=(4-n*7%4)%4;const SP=new Float32Array(ab,o,ns*12);o+=ns*48;const SK=new Uint8Array(ab,o,ns*2);
  const mk=(a,b)=>{const m=b-a,g=new T.BufferGeometry(),nr=new Int8Array(m*16),ka=new Uint8Array(m*16),ti=new Uint8Array(m*16),ix=new Uint32Array(m*6);
    for(let i=0;i<m;i++){const q=(a+i)*12,e=[0,1,2].map(k=>P[q+3+k]-P[q+k]),f=[0,1,2].map(k=>P[q+9+k]-P[q+k]);let x=e[1]*f[2]-e[2]*f[1],y=e[2]*f[0]-e[0]*f[2],z=e[0]*f[1]-e[1]*f[0];let l=Math.hypot(x,y,z);if(l<1e-9){const h=[0,1,2].map(k=>P[q+6+k]-P[q+k]);x=e[1]*h[2]-e[2]*h[1];y=e[2]*h[0]-e[0]*h[2];z=e[0]*h[1]-e[1]*h[0];l=Math.hypot(x,y,z)||1;}
      for(let k=0;k<4;k++){const j=(i*4+k)*4;nr[j]=x/l*127;nr[j+1]=y/l*127;nr[j+2]=z/l*127;for(let c=0;c<4;c++)ka[j+c]=A[(a+i)*4+c];for(let c=0;c<3;c++)ti[j+c]=Tn[(a+i)*3+c];}ix.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);}
    g.setAttribute('position',new T.BufferAttribute(P.subarray(a*12,b*12),3));g.setAttribute('normal',new T.BufferAttribute(nr,4,true));g.setAttribute('uv',new T.BufferAttribute(uv.subarray(a*8,b*8),2));g.setAttribute('aL',new T.BufferAttribute(l2.subarray(a*8,b*8),2,true));g.setAttribute('aK',new T.BufferAttribute(ka,4));g.setAttribute('aT',new T.BufferAttribute(ti,4,true));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();return g;};
  const PRE=FRAME+CAGE+`varying vec3 vWp;varying vec2 vU,vL;flat varying vec4 vK;varying vec3 vT;uniform sampler2D sL,sR,tA;uniform mediump sampler2DArray sC,sN;uniform samplerCube c0,c1,c2;uniform float sP,uTm;uniform vec4 uFl[4];uniform vec3 uFlc[4];uniform float uFln;
    float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
    // a picture taken at C, read as if painted on the walls of the street
    vec3 room3(samplerCube t,float cu,vec3 w,vec3 r,float lod){vec2 q=w.xz-SO;vec3 p=vec3(dot(q,SU),w.y,dot(q,SN)),d=vec3(dot(r.xz,SU),r.y,dot(r.xz,SN));d+=step(abs(d),vec3(1e-4))*1e-4;vec3 a=(vec3(-90.,-.1,-14.6)-p)/d,b=(vec3(100.,34.,13.2)-p)/d,m=max(a,b);float k=max(min(m.x,min(m.y,m.z)),0.);vec3 h=p+d*k-vec3(cu,5.5,-.7);return textureLod(t,vec3(SU*h.x+SN*h.z,h.y).xzy,lod).rgb;}
    vec3 street(vec3 w,vec3 r,float ro){if(sP<.5)return vec3(.02);float lod=7.*ro*(2.-ro)*.8,u=dot(w.xz-SO,SU);if(u<8.){float k=smoothstep(-16.,4.,u);vec3 a=k<1.?room3(c0,-22.,w,r,lod):vec3(0.),b=k>0.?room3(c1,8.,w,r,lod):vec3(0.);return mix(a,b,k);}float k=smoothstep(12.,32.,u);vec3 a=k<1.?room3(c1,8.,w,r,lod):vec3(0.),b=k>0.?room3(c2,37.,w,r,lod):vec3(0.);return mix(a,b,k);}
    // a room behind the pane: walk the ray to the walls of a box four metres deep, then look the place up in a picture taken from one depth in front
    vec3 inside(vec2 c,vec3 v,float id){vec2 p=fract(c);vec3 d=vec3(v.xy/vec2(4.2,2.9),max(-v.z,.05)/3.6);vec2 k=(step(0.,d.xy)-p)/(d.xy+step(abs(d.xy),vec2(1e-5))*1e-5);float t=min(1./d.z,min(k.x,k.y));vec3 h=vec3(p,0.)+d*t;vec2 q=.5+(h.xy-.5)/(1.+clamp(h.z,0.,1.));vec2 g=vec2(mod(id,4.),3.-floor(id/4.));return textureGrad(sR,(g+clamp(q,.004,.996))/4.,dFdx(c)*.12,dFdy(c)*.12).rgb;}
`,SIZE=[2.4,2.,2.4,1.1,1,1.4,2.4,3,1.6,2,2,2.6,3.4,1.2,1];
  const un={...U3,sL:{value:lm},sR:{value:rooms},sC:{value:arr(C,1)},sN:{value:arr(N)},uTm:U.time,uFl:U.fl,uFlc:U.flc,uFln:U.fln};
  const wall=new T.MeshStandardMaterial({roughness:.7,metalness:0});wall.onBeforeCompile=s=>{Object.assign(s.uniforms,un);
    s.vertexShader='attribute vec2 aL;attribute vec4 aK;attribute vec3 aT;varying vec3 vWp;varying vec2 vU,vL;flat varying vec4 vK;varying vec3 vT;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;vU=uv;vL=aL;vK=aK;vT=aT;');
    s.fragmentShader='precision highp sampler2DArray;\n'+PRE+`const float SZ[15]=float[15](${SIZE.map(v=>v.toFixed(2))});vec3 gN,gE=vec3(0.);float gR=.6,gM=0.,gS=1.;
`+s.fragmentShader
      .replace('#include <map_fragment>',`{vec3 nw=normalize((vec4(vNormal,0.)*viewMatrix).xyz);gN=nw;int kd=int(vK.y+.5),la=int(vK.x+.5);vec3 V=normalize(vWp-cameraPosition),tx=abs(nw.y)>.7?vec3(SU.x,0.,SU.y):normalize(vec3(nw.z,0.,-nw.x)),ty=cross(nw,tx);vec3 al=vT*vT;
        vec3 E=dec(textureLod(sL,vL,0.).rgb)*2.4;
        if(kd==0){float z=SZ[la];vec2 q=vU/z;if(la<14){vec4 c=texture(sC,vec3(q,la)),k=texture(sN,vec3(q,la));float big=ns(vWp.xz*.35+vWp.y*.27)*.6+ns(vWp.xz*1.7+vWp.y*1.3)*.4;al*=c.rgb*mix(.72,1.18,big);gR=clamp(k.b*mix(1.,.8,big),.12,1.);vec2 b=k.xy*2.-1.;float near=1.-smoothstep(25.,70.,length(vWp-cameraPosition));gN=normalize(nw+(tx*b.x+ty*b.y)*.9*near);}
          else{gR=mix(.30,.55,ns(vU*3.));gM=.45;al*=mix(.7,1.1,ns(vU*vec2(9.,2.)));al=mix(al,vec3(.10,.045,.02),smoothstep(.68,.86,ns(vU*2.3+7.)*.7+ns(vU*11.)*.3)*.8);}
          vec3 a=cage(vWp+nw*.8,nw),b=cage(vWp+nw*.8,gN);E*=clamp((b+.004)/(a+.004),.45,1.9);}
        else if(kd==1){vec3 c=texture2D(tA,vU).rgb;float f=1.;if(vK.w>.5){f=.93+.07*sin(uTm*97.+vK.w*3.);float g=fract(uTm*.07+vK.w*.137);if(vK.w<14.&&g<.05)f*=step(.45,fract(g*170.));}gE=c*vK.z/40.*f*mix(.86,1.05,ns(vWp.xz*2.+vWp.y*1.7));al=vec3(.05);gR=.22;}
        else if(kd==2){vec3 v=vec3(dot(V,tx),V.y,dot(V,nw));float st=floor(vK.w/40.),sd=vK.w-st*40.,on=vK.z/255.;vec3 r=inside(vU,v,vK.x);vec2 p=fract(vU);
          vec3 cl=mix(vec3(.80,.78,.70),vec3(.62,.70,.66),fract(sd*.37));float lv=.5+.5*sin(vU.y*2.9*6.2832/.05),fw=fwidth(vU.y)*58.;lv=mix(lv,.5,smoothstep(.5,1.6,fw));
          if(st==1.||st==2.){float dn=st==1.?.35+.013*sd:.9;if(p.y>1.-dn)r=mix(r*.55,cl*(on>0.?.42:.1),.55+.45*lv);}else if(st==3.){float e=.18+.2*fract(sd*.61);if(p.x<e||p.x>1.-e*.8)r=cl*.5*(.65+.35*sin(p.x*140.));}else if(st==4.)r=cl*.62*(.9+.1*sin(p.y*30.))*(.75+.25*r);
          gE=r*(on*1.15+.012);al=vec3(.03);gR=.05;}
        else if(kd==3){gE=al*vK.z*.25;gR=.4;}
        else{al=texture2D(tA,vU).rgb*(.6+.3*ns(vWp.xz*9.+vWp.y*8.));gR=.55;}
        diffuseColor.rgb=al;vec3 rd=reflect(V,gN);float cs=clamp(-dot(V,gN),0.,1.),F0=mix(.04,.5,gM),fr=F0+(1.-F0)*pow(1.-cs,5.)*(1.-gR*.7);if(kd==2)fr=.07+.93*pow(1.-cs,5.);
        float le=dot(E,vec3(.33)),oc=kd==0?clamp(le*9.+.12,0.,1.):1.;gE+=al*(1.-gM*.6)*E+street(vWp,rd,gR)*fr*oc;
        if(uFln>0.)for(int i=0;i<4;i++){vec3 d=uFl[i].xyz-vWp;float q2=dot(d,d);vec3 l=d/sqrt(q2+.01);float w=1./(1.+q2*uFl[i].w);gE+=uFlc[i]*w*(al*max(dot(gN,l)*.85+.15,0.)+fr*2.5*pow(max(dot(rd,l),0.),mix(90.,8.,gR)));}}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse=reflectedLight.indirectSpecular=vec3(0.);')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;').replace('#include <opaque_fragment>','if(any(isnan(outgoingLight)))outgoingLight=vec3(0.);\n#include <opaque_fragment>');};
  const pane=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:un,vertexShader:'varying vec3 vWp,vN;void main(){vN=normal;vWp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWp,1.);}',
    fragmentShader:'precision highp sampler2DArray;\n'+PRE+'varying vec3 vN;void main(){vec3 V=normalize(vWp-cameraPosition),n=normalize(vN);n=normalize(n+(vec3(ns(vWp.xz*.9+vWp.y),ns(vWp.xz*.9-vWp.y),ns(vWp.zx*.8))-.5)*.02);float f=.05+.95*pow(1.-clamp(-dot(V,n),0.,1.),5.),d=ns(vWp.xz*3.+vWp.y*2.3)*.05;gl_FragColor=vec4(street(vWp,reflect(V,n),.03)*f+vec3(.02)*d,f*.8+d);}'});
  const g=new T.Group(),W=new T.Mesh(mk(0,n-ng),wall),Gl=new T.Mesh(mk(n-ng,n),pane);g.position.set(OX,0,OZ);W.name='slice';Gl.name='slice glass';Gl.renderOrder=3;W.receiveShadow=true;g.add(W,Gl);
  {const dg=new T.BufferGeometry(),u=new Float32Array(ns*8),k=new Float32Array(ns*4),ix=new Uint32Array(ns*6);for(let i=0;i<ns;i++){const a=SK[i*2]/8,b=a+.125;u.set([a,0,b,0,b,1,a,1],i*8);k.fill(SK[i*2+1]/255,i*4,i*4+4);ix.set([0,1,2,0,2,3].map(v=>v+i*4),i*6);}dg.setAttribute('position',new T.BufferAttribute(SP,3));dg.setAttribute('uv',new T.BufferAttribute(u,2));dg.setAttribute('aD',new T.BufferAttribute(k,1));dg.setIndex(new T.BufferAttribute(ix,1));
   const m=new T.Mesh(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{t:{value:tex(D)}},vertexShader:'attribute float aD;varying float k;varying vec2 u;void main(){k=aD;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D t;varying float k;varying vec2 u;void main(){gl_FragColor=vec4(0.,0.,0.,texture2D(t,u).r*k*.92);}'}));m.name='slice dirt';m.renderOrder=1;g.add(m);}
  g.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix();});scene.add(g);g.updateMatrixWorld(true);U3.sOn.value=1;
  const S={g,near:p=>Math.hypot(p.x-OX,p.z-OZ)<700,done:false,
    // the pictures all round: once, with everything standing where it stands. hide: what must not be in them
    shoot(city,hide=[]){S.done=true;const old=ren.getRenderTarget(),h=hide.map(o=>{const v=o.visible;o.visible=false;return v;}),rt=[-22,8,37].map((u,i)=>{const t=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter}),c=new T.CubeCamera(.3,600,t),[x,z]=at(u,-.7);c.position.set(x,5.5,z);c.updateMatrixWorld(true);if(city)city.all(true);c.update(ren,scene);return t;});
      hide.forEach((o,i)=>{o.visible=h[i];});ren.setRenderTarget(old);[U3.c0,U3.c1,U3.c2].forEach((c,i)=>{c.value=rt[i].texture;});U3.sP.value=1;}};
  const blank=new T.WebGLCubeRenderTarget(4,{type:T.HalfFloatType}).texture;for(const c of [U3.c0,U3.c1,U3.c2])c.value=blank;return S;}
