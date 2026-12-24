// What makes the city Tokyo: the tower, the viaduct and its trains, the expressway, water and parks, the famous fronts, the horizon.
//   const L=await buildLandmarks(scene,geo,{ren,cam});  L.update(dt,t) every frame; L.solids for collision; L.mask building indices the fabric leaves out; see the end of this file for the rest
import * as T from 'three';import {loadImage} from './world.js';import {M,Builder,Sticks,solidMaterial,stickUniforms} from './lm-kit.js';import {Glow,Pools} from './lm-glow.js';import {buildTower,towerHaze} from './lm-tower.js';import {buildRail} from './lm-rail.js';import {buildTrains,monorailTrack} from './lm-trains.js';import {HoleMap} from './lm-ground.js';import {buildXway,buildTraffic} from './lm-xway.js';import {buildWater} from './lm-water.js';import {buildParks} from './lm-parks.js';import {loadHeroes,buildHeroes} from './lm-heroes.js';import {buildHorizon} from './lm-horizon.js';import {buildSmoke} from './lm-smoke.js';
// left out of the mirror picture; gives back the visibility it found
const quiet=m=>{let v=true;return{set visible(q){if(!q){v=m.visible;m.visible=false;}else m.visible=v;}};};
export async function buildLandmarks(scene,geo,ctx){const mask=new Set(),solids=[],glow=new Glow(),B=new Builder(),sets=[],signs=new T.Texture(await loadImage('assets/lm-signs.webp')),pools=new Pools();signs.flipY=false;signs.colorSpace=T.SRGBColorSpace;signs.anisotropy=8;signs.generateMipmaps=true;signs.minFilter=T.LinearMipmapLinearFilter;signs.needsUpdate=true;
  const hole=new HoleMap(),mat=solidMaterial(signs,hole);
  const tS=new Sticks(),tw=buildTower(B,tS);for(const p of tw.red)glow.add(p[0],p[1],p[2],[1,.05,.02],1.5,9,.1+(p[1]%7)*.03);solids.push(...tw.solids);sets.push(...tS.build(scene,{tower:true,reach:900}));towerHaze(scene);
  geo.near(-846,622,46,b=>{if(b.x1>-890&&b.x0<-802&&b.z1>578&&b.z0<666)mask.add(b.i);});
  for(const a of geo.areas)if(a.k===10)hole.poly(a.p);const xS=new Sticks(),xw=buildXway(geo,B,xS,glow,pools,mask,solids,hole);sets.push(...xS.build(scene,{reach:420,cell:600}));const trf=buildTraffic(scene,xw.routes).mesh;
  const hS=new Sticks(),smoke=[];buildHeroes(geo,await loadHeroes(),B,hS,glow,pools,mask,solids,smoke);sets.push(...hS.build(scene,{reach:260,cell:800}));
  const rS=new Sticks(),rail=buildRail(geo,B,rS,glow,pools,smoke,mask,solids),trains=buildTrains(scene,rail,geo);monorailTrack(trains.mono,B,M,rS,mask,solids,geo);sets.push(...rS.build(scene,{reach:380,cell:800}));buildSmoke(scene,smoke);
  hole.finish();const wS=new Sticks(),water=buildWater(scene,geo,B,wS,glow,pools,hole,mask,mat),parks=buildParks(scene,geo,B,wS,glow,pools,hole,mask);sets.push(...wS.build(scene,{reach:260,cell:800}));
  const meshes=B.build(scene,mat);const gl=glow.build(scene);const pl=pools.build(scene);
  const hz=buildHorizon(scene),v=new T.Vector3();
  return{water,parks,hide:[water.mesh,...sets.map(s=>s.near),pl,trf,parks.near,hz.plain].map(quiet),rail,xway:xw,hole,trains:trains.list,solids,mask:[...mask],meshes,update(dt,t){stickUniforms.uPx.value=1/Math.max(200,ctx.ren.domElement.height*.5);const e=ctx.cam.matrixWorld.elements;v.set(e[12],e[13],e[14]);trains.update(dt,t,ctx.cam);parks.update(v);water.update(dt,t);hz.update();for(const s of sets)s.near.visible=s.box.distanceToPoint(v)<s.reach;}};}
// What comes back:
//   update(dt,t)   every frame, after the camera's matrixWorld is up to date
//   solids         [{x0,x1,z0,z1,h,y0,road?}] boxes from y0 (0 when missing) to h; decks have y0 above the street, so one can fly under them
//   mask           indices into geo.b that the fabric must neither draw nor collide with
//   hole           {uniform,glsl}: the fabric's ground shader needs  uniform sampler2D uHole;  + glsl, and  if(holed(worldPosition.xz))discard;
//   hide           objects (or stand-ins with a visible setter) for the hide list of Mirror
//   trains         [{x,y,z,v,d,kind}] the nearest car of every train, for the sound
