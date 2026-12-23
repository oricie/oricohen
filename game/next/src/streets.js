// Traffic and crowds as the game sees them: two small doors, whatever stands behind them.
//   createTraffic(scene,C,ctx) -> {update(dt,cam), list [{X,Z,yaw,v,len}] cars near the eye, hit(p,r) the car there, scare(p), cab(x,z,yaw,on) a taxi of our own {X,Z,yaw,ang,on,at()}, parked []}
//   createCrowd(scene,C,ctx)   -> {update(dt,cam), list, hit(p,r), scare(p), P the people one can place, hole {x,z,r} a circle kept free}
import * as T from 'three';import {U} from './world.js';import {PEOPLE} from './people.js';
const fr=x=>x-Math.floor(x);
export function createTraffic(scene,C){const L=C.life,F=L.F,O=new Float64Array(5),pool=Array.from({length:70},()=>({X:0,Z:0,yaw:0,v:0,len:4.4})),list=[],own=[],RED=new T.Color(.62,.045,.02);let next=0;
  const cab=(X,Z,yaw,on)=>{const c={X,Z,yaw,ang:0,on,v:0,len:4.6,k:'taxi',ind:0,at(){}};own.push(c);return c;};
  L.extra=l=>{const w=U.view||U.eye.value,K=l.B.K.taxi;for(const c of own){const d=(c.X-w.x)**2+(c.Z-w.z)**2;if(d>9e4||!U.vis(c.X,c.Z,4))continue;l.put(K,c.X,c.Z,c.yaw,d+w.y*w.y,RED,RED,(c.on?8:0)|(c.ind===1?6:0),c.ang/(K.r||.3),c.X,c.Z,8,c.yaw);}};
  return{list,parked:[],cab,scare(){},hit(p,r){if(p.y<3)for(const c of list)if(Math.hypot(c.X-p.x,c.Z-p.z)<r+1.6)return c;},
    update(dt,cam){if((next-=dt)>0)return;next=.12;const w=U.eye.value,t=U.time.value,I=F.IA,R=150;list.length=0;for(let j=0;j<F.paths.length&&list.length<70;j++){const p=F.paths[j],b=p.b;if(b[0]>w.x+R||b[1]<w.x-R||b[2]>w.z+R||b[3]<w.z-R)continue;for(let i=p.i0;i<p.i1&&list.length<70;i+=6){const oz=I[i+2],q=I[i+3],v=7.6+fr(j*.61+Math.floor(oz*1.7)*.37)*2.2;F.along(F.D,F.N,j,fr(I[i+1]+t*v/q),O);const x=O[0]-O[3]*oz,z=O[1]+O[2]*oz;if((x-w.x)**2+(z-w.z)**2>R*R)continue;const c=pool[list.length];c.X=x;c.Z=z;c.yaw=Math.atan2(-O[2],-O[3]);c.v=v;list.push(c);}}}};}
export function createCrowd(scene,C){const P=PEOPLE;return{P,list:[],hit(){},scare(){},update(){},get hole(){return C.life.hole;},set hole(h){C.life.hole=h;}};}
