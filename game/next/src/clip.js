// The way into the flight: two seconds behind her, down into the avenue (owner, 1 Jan 2027: no long film, only two seconds of flying).
// It ends exactly in the chase camera of flight.js, at the speed flight begins with, so nothing jumps when the stick goes live.
import * as T from 'three';
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),mix=(a,b,k)=>a+(b-a)*k;
export const TOTAL=2,V1=8;   // slow out of it (owner, 31 Dec: the flight began too fast)
export function createClip({S,START,snap}){
  const fx=-Math.sin(START.yaw),fz=-Math.cos(START.yaw),rx=Math.cos(START.yaw),rz=-Math.sin(START.yaw),P=new T.Vector3(),L=new T.Vector3(),q=new T.Vector3(),V0=18,UP=11;
  const at=(o,f,r,y)=>o.set(START.x+fx*f+rx*r,y,START.z+fz*f+rz*r),D=(V0+V1)/2*TOTAL,run=t=>V0*t-(V0-V1)*t*t/(2*TOTAL);
  return{TOTAL,V1,
    fly(t){const k=t/TOTAL;S.yaw=START.yaw;at(S.p,run(t)-D,0,mix(START.y+UP,START.y,sm(k)));S.pitch=-.10*(1-sm(k*1.3))+.06*Math.sin(Math.PI*sm((k-.45)/.55))-.03*sm(k);S.roll=.08*Math.sin(Math.PI*k)*(1-k);S.v=V0-(V0-V1)*k;},
    look(cam,t){const k=t/TOTAL,b=sm((k-.1)/.9),v=S.v;cam.up.set(0,1,0);snap(k);P.copy(S.cam);L.copy(S.look);const f1=cam.fov;at(q,run(t)-D-mix(19,16.5,k),mix(3.4,1.2,k),S.p.y+mix(6.8,6.2,k));P.lerp(q,1-b);at(q,run(t)-D+9,0,S.p.y-2.5);L.lerp(q,1-b);S.v=v;cam.position.copy(P);cam.lookAt(L);const fov=mix(48,f1,b);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix();}}};}
