import * as T from 'three';import {U,lit,SX,SZ,R,Inst,loadImage} from './world.js';import {buf,vcol} from './util.js';
export async function buildHeli(scene){
  const d=JSON.parse(new TextDecoder().decode(await buf('assets/heli.json')));const H=new T.Group(),geo=k=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.G[k].p,3));g.setAttribute('normal',new T.Float32BufferAttribute(d.G[k].n,3));g.setAttribute('color',new T.Float32BufferAttribute(d.G[k].c,3));return g;};
  const wear=lit(new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.52,metalness:.25,envMapIntensity:1.9}),{k:3,fall:26,key:'h',spec:.8});
  vcol(wear,s=>{s.vertexShader='varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;');
    s.fragmentShader='varying vec3 vL;float hq(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1);a+=hq(i+o)*mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)*mix(1.-f.z,f.z,o.z);}return a;}\nfloat wq;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 g=vec2(vL.z,vL.y*1.0);vec2 c=abs(fract(g/vec2(.78,.52))-.5);vec2 aw=fwidth(g/vec2(.78,.52));float seam=1.-min(smoothstep(.0,.012+aw.x,.5-c.x),smoothstep(.0,.016+aw.y,.5-c.y));
       vec2 rv=fract(g/.065)-.5;float riv=(1.-smoothstep(.12,.2,length(rv)))*(1.-smoothstep(.02,.05,min(.5-c.x,.5-c.y)))*(1.-smoothstep(.1,.3,aw.x*8.));
       wq=n3(vL*vec3(2.,2.5,1.1))*.6+n3(vL*vec3(9.,14.,3.))*.4;diffuseColor.rgb*=mix(.72,1.35,wq)*(1.-.55*seam)*(1.+.5*riv);diffuseColor.rgb*=mix(1.,.45,smoothstep(2.,5.,vL.z)*smoothstep(-.2,.7,vL.y)*n3(vL*3.));}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness+(.5-wq)*.45,.18,1.);');});wear.customProgramCacheKey=()=>'heli';
  const b=new T.Mesh(geo('body'),wear);b.castShadow=true;H.add(b);
  const gl=new T.Mesh(geo('glass'),new T.MeshPhysicalMaterial({color:0x0a1214,roughness:.04,metalness:.1,transparent:true,opacity:.72,envMapIntensity:3,side:T.DoubleSide}));H.add(gl);
  const rot=new T.Group();rot.position.set(...d.rotor);const rm=new T.MeshStandardMaterial({color:0x111312,roughness:.6,transparent:true,opacity:.34,depthWrite:false});rot.add(new T.Mesh(geo('rotor'),rm));H.add(rot);
  const disc=new T.Mesh(new T.RingGeometry(.9,7.3,72,1).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float r=length(p.xz)/7.3;gl_FragColor=vec4(vec3(.02,.022,.025),.10+.12*smoothstep(.8,.98,r));}'}));disc.position.copy(rot.position);H.add(disc);
  const tr=new T.Group();tr.position.set(...d.tail);tr.add(new T.Mesh(geo('tail'),new T.MeshStandardMaterial({color:0x101211,transparent:true,opacity:.6})));H.add(tr);
  const nav=(p,c,s=.09)=>{const m=new T.Mesh(new T.SphereGeometry(s,8,6),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(8)}));m.position.set(...p);H.add(m);return m;};nav(d.navR,'#ff1408');nav(d.navG,'#10ff50');const st=nav(d.strobe,'#ff2010',.1);
  const spot=new T.SpotLight(0xfff0d8,900,120,.26,.55,1.7);spot.position.set(0,-.9,-3.4);spot.target.position.set(0,-14,-26);H.add(spot,spot.target);
  const fill=new T.PointLight(0xbfd0ff,7,16,1.6);fill.position.set(0,5,5);H.add(fill);
  scene.add(H);return{g:H,rot,tr,st,spot,t:0};}
