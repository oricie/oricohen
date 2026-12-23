// Enemy attack helicopter, Cobra class: narrow, black, two broad red-tipped blades, one glowing eye. Shares the airframe material and file with the Apache.
// It can lose its tail: cut(true) stops drawing everything behind CUT, and createWrecks() draws that same tail as a loose piece, and burnt hulls on the ground.
import * as T from 'three';import {U} from './world.js';import {loadAir,airMat,blurDisc} from './airframe.js';import {EHUB,ETAIL} from './heli-mats.js';
const CUT=2.5;let mat,proto;const blank=()=>{const t=new T.DataTexture(new Uint8Array([128,128,0,255]),1,1);t.needsUpdate=true;return t;};let bl;
// uCut: side of the cut that is thrown away (1 behind, -1 in front, 0 none), and how charred the skin is
const skin=()=>{bl=bl||blank();const m=airMat(bl,'e',9,3,1);m.userData.u.uCone.value=.04;for(const i of[7,8])m.userData.u.uB.value[i].makeScale(0,0,0);const c=m.userData.cut={value:new T.Vector2(0,0)},p=m.onBeforeCompile,k=m.customProgramCacheKey;
  m.onBeforeCompile=(s,r)=>{p(s,r);s.uniforms.uCut=c;s.fragmentShader='uniform vec2 uCut;\n'+s.fragmentShader.replace('#include <color_fragment>','{float j=vL.z-'+CUT.toFixed(2)+'+sin(vL.x*17.)*.07+sin(vL.y*23.)*.09;if(j*uCut.x>0.)discard;}\n#include <color_fragment>').replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,outgoingLight*vec3(.10,.085,.075),uCut.y);{float e=n3(vL*vec3(3.,4.,2.)+vec3(0.,0.,uCut.x));outgoingLight+=vec3(1.,.17,.02)*uCut.y*smoothstep(.60,.78,e)*step(uCut.y,.99)*1.6;\n  // black on black is no fight: the glow of the city runs along the edges of her, more the further off she is\n  float rm=1.-abs(dot(normalize(normal),normalize(vViewPosition))),far=smoothstep(15.,110.,length(vViewPosition));outgoingLight+=(vec3(.30,.36,.52)*pow(rm,2.2)*(.35+.9*far)+vec3(.030,.034,.050)*(.4+far))*(1.-uCut.y);}\n#include <opaque_fragment>');};
  m.customProgramCacheKey=()=>k()+'cut';return m;};
export function createGunship(){
  const g=new T.Group(),rot=new T.Group(),tail=new T.Group();rot.position.set(...EHUB);tail.position.set(...ETAIL);g.add(rot,tail);
  if(!mat){mat=skin();proto={d:blurDisc({n:2,r0:.95,r1:7,chord:.84,arc:.46,cone:.04,tip:[1.6,.05,.03]}),t:blurDisc({n:2,r0:.25,r1:1.3,chord:.29,arc:1.1,tip:[1,.05,.03]})};}
  const own=skin(),d=proto.d.clone(),t=proto.t.clone();t.rotation.z=Math.PI/2;rot.add(d);tail.add(t);
  loadAir().then(A=>{const b=new T.Mesh(A.foe,own);b.castShadow=true;g.add(b);rot.add(new T.Mesh(A.foeRotor,mat));tail.add(new T.Mesh(A.foeTail,mat));});
  const m={g,rot,tail,k:1,update(dt){rot.rotation.y-=27*dt*m.k;tail.rotation.x+=70*dt;},cut(on){own.userData.cut.value.x=on?1:0;tail.scale.setScalar(on?.0001:1);},burn(v){own.userData.cut.value.y=v;}};return m;}
// loose tails and burnt hulls: a few meshes made once, same program
export function createWrecks(scene,n=3){const mk=(k,ch)=>{const g=new T.Group(),m=skin();m.userData.cut.value.set(k,ch);g.visible=false;scene.add(g);const w={g,m,on:false};loadAir().then(A=>{const b=new T.Mesh(A.foe,m);b.castShadow=true;g.add(b);if(k<0){const t=new T.Mesh(A.foeTail,m);t.position.set(...ETAIL);g.add(t);w.t=t;}});return w;};
  return{tails:[0,1].map(()=>mk(-1,.35)),hulls:Array.from({length:n},()=>mk(1,.93))};}
