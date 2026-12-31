import {pic} from './util.js';
// What every lit surface of the game shares: it mirrors the city that really stands around it, and it keeps small bright glints calm.
//  - a probe: a small cube picture of the street around the camera, taken anew all the time (one side per frame), read at the depth of blur the roughness asks for
//  - reflections walked through last frame's finished picture (screen space), for wet roofs, glass, paint and metal; the probe answers where that picture has nothing
//  - specular anti-aliasing: normals that change within a pixel count as roughness
// lit() in world.js hands the uniforms over; the shader text goes into three's own chunks, so every standard material has it.
import * as T from 'three';
const none=[],blank=new T.DataTexture(new Uint16Array(4),1,1,T.RGBAFormat,T.HalfFloatType);blank.needsUpdate=true;const face=()=>{const t=new T.WebGLCubeRenderTarget(4,{type:T.HalfFloatType}).texture;none.push(t);return t;};
export const ENV={uPA:{value:face()},uPB:{value:face()},uPk:{value:0},uPa:{value:new T.Vector4(0,20,0,1/60)},uPb:{value:new T.Vector4(0,20,0,1/60)},uPl:{value:0},tPrev:{value:blank},uPrevM:{value:new T.Matrix4()},uSsr:{value:new T.Vector4(0,0,0,0)}};
export const SURF=`#ifdef LFOG
uniform samplerCube uPA,uPB;uniform float uPk,uPl;uniform vec4 uPa,uPb;
#ifndef OWNGLASS
uniform vec4 uSsr;uniform sampler2D tPrev;uniform mat4 uPrevM;
#endif
// the probe stands at one point; bend the ray as if the houses stood on a drum of 60 m around it, so reflections slide along as one flies
vec3 cityProbe(vec3 r,float lod){vec3 d=(vWp-uPa.xyz)*uPa.w;d*=min(1.,.75/max(length(d),1e-3));vec3 c=textureLod(uPA,r+d,lod).rgb;if(uPk>0.){d=(vWp-uPb.xyz)*uPb.w;d*=min(1.,.75/max(length(d),1e-3));c=mix(c,textureLod(uPB,r+d,lod).rgb,uPk);}return c;}
// uSsr: steps, reach in metres, frame, on. Steps grow with the distance; what lies behind a thing by more than a step is not hit
vec4 walkPicture(vec3 P,vec3 r,float rough){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSsr.z*5.588,vec2(.06711056,.00583715))))*.3+.35,n=uSsr.x,t0=0.,t=0.;vec4 a=uPrevM*vec4(P,1.),b=uPrevM*vec4(r,0.);
  for(float i=0.;i<n;i++){t0=t;float f=(i+.3+.7*j)/n;t=uSsr.y*f*f*f+.05+f*.5;vec4 q=a+b*t;if(q.w<.5)break;vec2 u=q.xy/q.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float d=q.w-textureLod(tPrev,u,0.).a;
    if(d>0.){if(d>(t-t0)*1.3+.25)continue;for(int k=0;k<4;k++){float m=(t0+t)*.5;q=a+b*m;u=q.xy/q.w*.5+.5;if(q.w-textureLod(tPrev,u,0.).a>0.)t=m;else t0=m;}q=a+b*t;u=q.xy/q.w*.5+.5;
      vec2 e=smoothstep(vec2(0.),vec2(.10,.14),u)*smoothstep(vec2(0.),vec2(.10,.14),1.-u);return vec4(min(textureLod(tPrev,u,0.).rgb,vec3(14.)),e.x*e.y);}}
  return vec4(0.);}
vec3 cityMirror(vec3 r,vec3 wn,vec3 V,float rough){
#ifdef OWNGLASS
  if(rough<.34)return vec3(0.);   // the panes of the houses carry their own mirror (facade.js)
#endif
  vec3 c=cityProbe(r,uPl*rough*(2.-rough)*.86);
  if(uSsr.w>.5&&rough<.34){float up=smoothstep(.6,.9,wn.y),fr=pow(1.-clamp(dot(V,wn),0.,1.),3.);if(up+fr>.12){vec4 s=walkPicture(vWp+wn*.03,r,rough);c=mix(c,s.rgb,s.a*smoothstep(.34,.18,rough));}}return c;}
vec3 cityGloss(vec3 r,vec3 n,float rough){return uPl>0.?cityMirror(r,n,normalize(cameraPosition-vWp),rough):vec3(-1.);}
#endif
`;
// ---------- fine relief ----------
// One sheet of eight scans shared by everything (assets/detail.webp): 0 concrete 1 plaster 2 chipped paint 3 cloth 4 fine metal 5 skin and leather 6 rust 7 weathered steel.
// Per material of lit(): layer, metres per tile, depth of the relief, change of roughness, change of light and dark, own: 1 = the pattern is fixed to the moving thing, not to the world.
// Not here, because they bring their own at the same or finer scale or have no surface to speak of: ground, glass, water, shop windows, leaves, far walkers and far cars.
const DET={c:[1,1.7,.30,.20,.14,0],tw:[0,2.3,.16,.12,.10,0],tr:[7,3.1,.5,.5,.45,0],sol:[2,1.9,.3,.25,.14,0],lm:[0,2.6,.6,.3,.28,0],deck:[0,2.2,.6,.4,.3,0],prop:[2,1.3,.5,.35,.24,0],s:[7,2.1,.4,.35,.30,0],st:[6,.9,.5,.3,.3,0],
  a:[4,.55,.16,.22,.07,1],car:[4,.9,.10,.10,.05,1],ppl:[3,.24,.8,.15,.25,1],act:[2,1.1,.5,.3,.2,1],db:[6,1.2,.9,.4,.4,1]};
const det=o=>o.det||DET[o.key]||DET[(o.key||'').replace(/^(st|tw).*/,'$1')];
const DT={value:null};{const d=new Uint8Array(32).fill(128),t=new T.DataArrayTexture(d,1,1,8);t.needsUpdate=true;DT.value=t;}
export async function loadDetail(ren){const im=new Image();im.src=await pic('assets/detail.webp');await im.decode();const S=256,c=document.createElement('canvas');c.width=S*4;c.height=S*8;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const p=g.getImageData(0,0,S*4,S*8).data,o=new Uint8Array(S*S*32);
  for(let l=0;l<8;l++)for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=((l*S+S-1-y)*S+x)*4,sx=l%4*S+x,sy=(l>>2)*S+y;for(let q=0;q<4;q++)o[i+q]=p[((q*S*2+sy)*S*4+sx)*4];}
  const t=new T.DataArrayTexture(o,S,S,8);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(4,ren.capabilities.getMaxAnisotropy());t.needsUpdate=true;DT.value.dispose();DT.value=t;}
// the pattern lies on the flat of each triangle (walls: along the wall and up; the rest: along the two axes it faces), and is read a second time, larger and turned, so that no tile is seen to repeat
export const relief=(s,o)=>{const d=det(o);if(!d)return'';s.uniforms.uDet=DT;const own=d[5],f=x=>x.toFixed(3);if(own){s.vertexShader='varying vec3 vOp;\n'+s.vertexShader.replace('#include <begin_vertex>','vOp=position;\n#include <begin_vertex>');}
  s.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray uDet;'+(own?'varying vec3 vOp;':'')+'\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`{vec3 P=${own?'vOp':'vWp'},px=dFdx(P),py=dFdy(P),fn=cross(px,py);float w=smoothstep(.16,.34,roughnessFactor),fp=max(length(px),length(py))/${f(d[1])};
      if(fp<.45&&w>0.){fn/=max(length(fn),1e-12);
      #ifndef FLAT_SHADED
      ${own?'':'{vec3 nw=normalize((vec4(vNormal,0.)*viewMatrix).xyz),k=fwidth(nw);if(k.x+k.y+k.z<2e-5)fn=nw;}   // near a wall the differences of world positions are too coarse to tell its direction: every block of four pixels would read another place'}
      #endif
      vec3 au,av=vec3(0.,1.,0.);${own?'vec3 a=abs(fn);if(a.y>a.x&&a.y>a.z){au=vec3(1.,0.,0.);av=vec3(0.,0.,1.);}else au=a.x>a.z?vec3(0.,0.,1.):vec3(1.,0.,0.);':'if(abs(fn.y)>.8){au=vec3(1.,0.,0.);av=vec3(0.,0.,1.);}else au=normalize(vec3(-fn.z,0.,fn.x));'}
        vec2 q=vec2(dot(P,au),dot(P,av))*${f(1/d[1])},qx=vec2(dot(px,au),dot(px,av))*${f(1/d[1])},qy=vec2(dot(py,au),dot(py,av))*${f(1/d[1])};const mat2 R=mat2(.164,.091,-.091,.164);
        vec4 m=textureGrad(uDet,vec3(q,${f(d[0])}),qx,qy)-.5${own?'':`,m2=textureGrad(uDet,vec3(R*q+.37,${f(d[0])}),R*qx,R*qy)-.5;m.xy+=m2.xy*.5;m.zw=m.zw*.7+m2.zw*.8`};
        w*=1.-smoothstep(.2,.45,fp);roughnessFactor=clamp(roughnessFactor+m.z*w*${f(d[3])},.05,1.);diffuseColor.rgb*=1.+m.w*w*${f(d[4]*2)};
        vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition),c1=cross(vy,normal),c0=cross(normal,vx),tu=c1*qx.x+c0*qy.x,tv=c1*qx.y+c0*qy.y;float k=max(dot(tu,tu),dot(tv,tv));k=k>0.?inversesqrt(k):0.;normal=normalize(normal+(tu*m.x+tv*m.y)*k*w*${f(d[2]*2)});}}
      #include <emissivemap_fragment>`);return'';};
// what lit() puts on top of a material's fragment shader. The street has its own mirror and takes no second one
export const head=o=>/^(tg|g[01])$/.test(o.key||'')?'#define NOMIRROR\n':'';
const C=T.ShaderChunk;
C.envmap_physical_pars_fragment=C.envmap_physical_pars_fragment.replace('#ifdef USE_ENVMAP',SURF+'#ifdef USE_ENVMAP')
  .replace(/vec4 envMapColor = textureLod\( envMap, envMapRotation \* reflectVec, roughnessToMip\( roughness \) \);/,`#ifdef NOMIRROR
			return vec3( 0. ); // the street has its own mirror
			#elif defined( LFOG )
			if ( uPl > 0. ) return cityMirror( reflectVec, transformNormalByInverseViewMatrix( normal, viewMatrix ), normalize( cameraPosition - vWp ), roughness ) * envMapIntensity;
			#endif
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );`);
C.lights_physical_fragment=C.lights_physical_fragment.replace(/material\.roughness \+= geometryRoughness;/,`material.roughness += geometryRoughness;
{vec3 ax=dFdx(normal),ay=dFdy(normal);float vr=min(.5*(dot(ax,ax)+dot(ay,ay)),.18);material.roughness=sqrt(sqrt(min(1.,pow(material.roughness,4.)+vr)));}`);
// cars came with a painted street in their paint and glass (canyon in traffic.js); now that the real one is at hand they mirror that. Done from here so that their file stays as it is
const swap=(f,rough)=>f.replace(/vec3 canyon\(vec3 (\w+),\s*vec3 (\w+),\s*vec4 (\w+)\)\s*\{/,(m,P,r)=>`vec3 cityGloss(vec3 r,vec3 n,float rough);${m}{vec3 g=cityGloss(${r},vec3(0.,1.,0.),${rough});if(g.r>=0.)return g;}`);
export function dress(scene){scene.traverse(o=>{const m=o.material;if(!m||!m.userData||m.userData.dressed)return;
  if(o.name==='traffic'){m.userData.dressed=1;const p=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{p.call(m,s,r);s.fragmentShader=swap(s.fragmentShader,'.10');};}
  if(o.name==='car glass'){m.userData.dressed=1;const h=m.fragmentShader.indexOf('void main()');Object.assign(m.uniforms,ENV);m.fragmentShader='#define LFOG\n'+swap(m.fragmentShader.slice(0,h),'.03')+'\n'+SURF+m.fragmentShader.slice(h);}});}
export class Probe{ // the rolling picture of the surroundings: one is shown while the other is taken, then they change over softly
  constructor(ren,scene,city,hide=[]){Object.assign(this,{r:ren,s:scene,city,hide,n:0,every:3,far:520,size:0,ready:0});dress(scene);this.cc=null;this.p=new T.Vector3();this.v=new T.Vector3();this.l=new T.Vector3(1e9,0,0);}
  setup(size,every){this.every=every;if(size===this.size)return;this.size=size;if(this.rt)for(const t of this.rt)t.dispose();this.rt=[0,1].map(()=>{const t=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});t.texture.mipmapsAutoUpdate=false;return t;});
    this.cc=new T.CubeCamera(.6,this.far,this.rt[0]);this.cc.coordinateSystem=this.r.coordinateSystem;this.cc.updateCoordinateSystem();this.cam=[...this.cc.children];for(const c of this.cam){c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false;c.updateMatrix();}this.n=0;this.side=0;this.ready=0;this.k=0;ENV.uPl.value=0;ENV.uPA.value=this.rt[0].texture;ENV.uPB.value=this.rt[1].texture;}
  shot(){const{r,s,rt}=this,i=this.side,c=this.cam[i],t=rt[this.ready?1:0];if(i===0)this.p.copy(this.eye);c.matrixWorld.copy(c.matrix).setPosition(this.p);c.matrixWorldInverse.copy(c.matrixWorld).invert();this.city.cull(c,true);const B=this.city.bays,bw=B?B.u.value.w:0,bv=B?B.m.map(e=>e.s.visible):0;if(B){B.u.value.w=0;for(const e of B.m)e.s.visible=e.d.visible=false;}/* a picture of 128 pixels: the flat walls are enough, a million triangles a side saved */const h=this.hide.map(o=>{const v=o.visible;o.visible=false;return v;}),o=r.getRenderTarget(),on=ENV.uSsr.value.w;ENV.uSsr.value.w=0;t.texture.mipmapsAutoUpdate=i===5;const w=this.ready?ENV.uPB:ENV.uPA,q=w.value;w.value=none[0];r.setRenderTarget(t,i);r.clear();r.render(s,c);r.setRenderTarget(o);w.value=q;ENV.uSsr.value.w=on;this.hide.forEach((o,j)=>{o.visible=h[j];});if(B){B.u.value.w=bw;B.m.forEach((e,j)=>{e.s.visible=e.d.visible=bv[j];});}
    if(++this.side===6){this.side=0;if(!this.ready){this.ready=1;ENV.uPa.value.set(this.p.x,this.p.y,this.p.z,1/60);ENV.uPl.value=Math.log2(this.size);}else{ENV.uPb.value.set(this.p.x,this.p.y,this.p.z,1/60);this.k=1e-3;}}}
  // called once a frame before the picture; a still camera needs a new probe only now and then
  update(cam,dt){this.eye=this.eye||new T.Vector3();cam.getWorldPosition(this.eye);if(!this.ready||this.eye.distanceToSquared(ENV.uPa.value)>40000){this.ready=0;this.side=0;this.k=0;ENV.uPk.value=0;for(let i=0;i<6;i++)this.shot();return;}
    if(this.k>0){this.k+=dt/.9;ENV.uPk.value=Math.min(1,this.k);if(this.k>=1){this.rt.reverse();ENV.uPA.value=this.rt[0].texture;ENV.uPB.value=this.rt[1].texture;ENV.uPa.value.copy(ENV.uPb.value);this.k=0;ENV.uPk.value=0;}return;}
    if(this.side===0&&this.eye.distanceToSquared(ENV.uPa.value)<16)return;if(++this.n%this.every===0)this.shot();}
}
