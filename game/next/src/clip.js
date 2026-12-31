// The opening clip: three framed shots with real cuts between them, then one unbroken move into play. Aircraft and lens both follow set paths, checked against the roofs once at the start.
//   1  head on, long lens, low: she comes at you over the roofs          2  close on turret, gun and glass, the city sliding past          3  over the shoulder, down into the avenue
// Shot 3 ends exactly in the chase camera of flight.js, at the speed flight begins with, so nothing jumps when the stick goes live.
import * as T from 'three';
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),mix=(a,b,k)=>a+(b-a)*k;
export const LEN=[2.7,2.5,3.7],TOTAL=LEN[0]+LEN[1]+LEN[2],V1=8;   // she comes out of the clip slowly (owner, 31 Dec: the flight began too fast)
export function createClip({S,START,top,snap,onCut}){
  const fx=-Math.sin(START.yaw),fz=-Math.cos(START.yaw),rx=Math.cos(START.yaw),rz=-Math.sin(START.yaw);   // ahead and right
  const P=new T.Vector3(),L=new T.Vector3(),q=new T.Vector3();let last=-1,H1=0,H2=0;
  const at=(o,f,r,y)=>o.set(START.x+fx*f+rx*r,y,START.z+fz*f+rz*r);
  // the highest roof in a strip ahead of START, so that neither she nor the lens ever goes through a building
  const roof=(a,b,w)=>{let h=0;for(let f=a;f<=b;f+=6)for(let r=-w;r<=w;r+=6)h=Math.max(h,top(START.x+fx*f+rx*r,START.z+fz*f+rz*r,3));return h;};
  const A1=-420,A2=-220,V0=30,U1=46,U2=44;   // where shots 1 and 2 begin on the line of flight, and their speeds
  const plan=()=>{H1=roof(A1-20,A1+240,24)+17;H2=roof(A2-20,A2+130,22)+13;};
  const shot=t=>t<LEN[0]?0:t<LEN[0]+LEN[1]?1:2,local=(t,n)=>t-(n>0?LEN[0]:0)-(n>1?LEN[1]:0);
  const sway=(t,a)=>a*(Math.sin(t*1.7)*.6+Math.sin(t*2.9+1)*.4);
  // speed falls evenly from V0 to V1 in shot 3; where she is follows from that
  const D3=(V0+V1)/2*LEN[2],run=t=>V0*t-(V0-V1)*t*t/(2*LEN[2]);
  return{plan,TOTAL,V1,
    fly(t){const n=shot(t),u=local(t,n);if(n!==last){if(last>=0||n===0)onCut&&onCut(n);last=n;}S.yaw=START.yaw;
      if(n===0){at(S.p,A1+U1*u,0,H1+sway(u,.25));S.pitch=-.13;S.roll=.10-.05*u;}
      else if(n===1){at(S.p,A2+U2*u,0,H2+sway(u,.15));S.pitch=-.07;S.roll=-.03-.035*u;S.yaw+=.02*u;}
      else{const k=u/LEN[2],d=sm(k*1.12);at(S.p,run(u)-D3,sway(u,.2)*(1-k),mix(START.y+46,START.y,d));S.pitch=-.20*(1-sm(k*1.3))+.13*Math.sin(Math.PI*sm((k-.45)/.55))-.03*sm(k);S.roll=.16*Math.sin(Math.PI*k)*(1-k);S.v=V0-(V0-V1)*k;}},
    look(cam,t){const n=shot(t),u=local(t,n);let fov;cam.up.set(0,1,0);
      if(n===0){const d=mix(50,21,Math.pow(u/LEN[0],.8));at(P,A1+U1*u+d,mix(-7,-4.2,u/LEN[0]),H1-3.6+u*.5);L.copy(S.p);L.y+=.5;L.addScaledVector(q.set(rx,0,rz),-1.2);fov=mix(20,25,u/LEN[0]);}
      else if(n===1){const k=u/LEN[1];at(P,A2+U2*u+mix(10.6,8.6,k),mix(5.6,6.4,k),H2+mix(-.9,.5,k));at(L,A2+U2*u+mix(2.4,1.0,k),mix(-.5,-.2,k),H2+.35);fov=mix(36,33,k);}
      else{const k=u/LEN[2],b=sm((k-.18)/.82);const v=S.v;snap(k);P.copy(S.cam);L.copy(S.look);const f1=cam.fov;at(q,run(u)-D3-mix(20,16.5,k),mix(4.6,1.5,k),S.p.y+mix(7.5,6.6,k));P.lerp(q,1-b);q.copy(S.p).addScaledVector(at(new T.Vector3(),1,0,0).sub(at(new T.Vector3(),0,0,0)),9);q.y=S.p.y-2.5;L.lerp(q,1-b);fov=mix(46,f1,b);S.v=v;}
      cam.position.copy(P);cam.lookAt(L);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix();}},
    reset(){last=-1;}};}
