// Enemy attack helicopter, Cobra class: narrow, black, two broad red-tipped blades, one glowing eye. Shares the airframe material and file with the Apache.
import * as T from 'three';import {U} from './world.js';import {loadAir,airMat,blurDisc} from './airframe.js';import {EHUB,ETAIL} from './heli-mats.js';
let mat,proto;const blank=()=>{const t=new T.DataTexture(new Uint8Array([128,128,0,255]),1,1);t.needsUpdate=true;return t;};
export function createGunship(){
  const g=new T.Group(),rot=new T.Group(),tail=new T.Group();rot.position.set(...EHUB);tail.position.set(...ETAIL);g.add(rot,tail);
  if(!mat){mat=airMat(blank(),'e',9,3,1);mat.userData.u.uCone.value=.04;for(const i of[7,8])mat.userData.u.uB.value[i].makeScale(0,0,0);proto={d:blurDisc({n:2,r0:.95,r1:7,chord:.84,arc:.46,cone:.04,tip:[1.6,.05,.03]}),t:blurDisc({n:2,r0:.25,r1:1.3,chord:.29,arc:1.1,tip:[1,.05,.03]})};}
  const d=proto.d.clone(),t=proto.t.clone();t.rotation.z=Math.PI/2;rot.add(d);tail.add(t);
  loadAir().then(A=>{const b=new T.Mesh(A.foe,mat);b.castShadow=true;g.add(b);rot.add(new T.Mesh(A.foeRotor,mat));tail.add(new T.Mesh(A.foeTail,mat));});
  return{g,rot,tail,update(dt){rot.rotation.y-=27*dt;tail.rotation.x+=70*dt;}};}
