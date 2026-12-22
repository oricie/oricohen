// What makes the city Tokyo: the tower, the viaduct and its trains, the expressway, water and parks, the famous fronts, the horizon.
//   const L=await buildLandmarks(scene,geo,{ren,cam});  L.update(dt,t) every frame; L.solids for collision; L.mask building indices the fabric leaves out; see the end of this file for the rest
import * as T from 'three';import {loadImage} from './world.js';import {M,Builder,Sticks,solidMaterial,stickUniforms} from './lm-kit.js';import {Glow,Pools} from './lm-glow.js';import {buildTower,towerHaze} from './lm-tower.js';import {buildRail} from './lm-rail.js';import {buildTrains,monorailTrack} from './lm-trains.js';import {buildSmoke} from './lm-smoke.js';
export async function buildLandmarks(scene,geo,ctx){const mask=new Set(),solids=[],glow=new Glow(),B=new Builder(),sets=[],signs=new T.Texture(await loadImage('assets/lm-signs.webp')),pools=new Pools();signs.flipY=false;signs.colorSpace=T.SRGBColorSpace;signs.anisotropy=8;signs.generateMipmaps=true;signs.minFilter=T.LinearMipmapLinearFilter;signs.needsUpdate=true;
  const mat=solidMaterial(signs);
  const tS=new Sticks(),tw=buildTower(B,tS);for(const p of tw.red)glow.add(p[0],p[1],p[2],[1,.05,.02],1.5,9,.1+(p[1]%7)*.03);solids.push(...tw.solids);sets.push(tS.build(scene,{tower:true,reach:900}));towerHaze(scene);
  geo.near(-846,622,46,b=>{if(b.x1>-890&&b.x0<-802&&b.z1>578&&b.z0<666)mask.add(b.i);});
  const smoke=[],rS=new Sticks(),rail=buildRail(geo,B,rS,glow,pools,smoke,mask,solids),trains=buildTrains(scene,rail,geo);monorailTrack(trains.mono,B,M,rS,mask,solids,geo);sets.push(rS.build(scene,{reach:380}));buildSmoke(scene,smoke);
  const meshes=B.build(scene,mat);const gl=glow.build(scene);pools.build(scene);
  const v=new T.Vector3();
  return{rail,trains:trains.list,solids,mask:[...mask],meshes,update(dt,t){stickUniforms.uPx.value=1/Math.max(200,ctx.ren.domElement.height*.5);const e=ctx.cam.matrixWorld.elements;v.set(e[12],e[13],e[14]);trains.update(dt,t,ctx.cam);for(const s of sets)s.near.visible=s.box.distanceToPoint(v)<s.reach;}};}
