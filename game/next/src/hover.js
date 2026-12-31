// Behind the start screen: the aircraft herself, live, holding a hover between the towers while the lens drifts round her. She stands right of the middle; the words have the left.
import * as T from 'three';
export function createHover({S,START,scene}){const f=[-Math.sin(START.yaw),-Math.cos(START.yaw)],r=[Math.cos(START.yaw),-Math.sin(START.yaw)],C=new T.Vector3(),L=new T.Vector3(),V=new T.Vector3();let base=null,key=null,rim=null,was=null;
  // her own two lamps light her for the portrait: one becomes a cool key from the lens side, the other a warm sign behind her. No lamp is added: that would rebuild every shader
  const lamps=on=>{if(!key){scene.traverse(q=>{if(q.isPointLight&&q.distance===16)key=q;else if(q.isSpotLight&&q.distance===120)rim=q;});if(!key||!rim){key=null;return;}was=[key,rim].map(q=>[q.intensity,q.distance,q.decay,q.color.getHex(),q.position.clone()]).concat([rim.target.position.clone(),rim.angle]);}
    if(on){key.color.setHex(o.keyC);key.intensity=o.key;key.distance=46;key.position.set(...o.keyP);rim.color.setHex(o.rimC);rim.intensity=o.rim;rim.angle=.5;rim.position.set(...o.rimP);rim.target.position.set(0,0,0);}
    else{[key,rim].forEach((q,i)=>{const w=was[i];q.intensity=w[0];q.distance=w[1];q.decay=w[2];q.color.setHex(w[3]);q.position.copy(w[4]);});rim.target.position.copy(was[2]);rim.angle=was[3];}};
  
  const o={ahead:20,side:-11,y:44,dist:22,az:.34,low:-1.7,fov:32,turn:2.5,shift:.17,rise:.1,key:620,keyC:0xbfd4ff,keyP:[-4.5,9,-15],rim:1700,rimC:0xff7a4a,rimP:[12,7,14]};
  const plan=()=>{const x=START.x+f[0]*o.ahead+r[0]*o.side,z=START.z+f[1]*o.ahead+r[1]*o.side;base=new T.Vector3(x,o.y,z);};
  return{o,plan,off(){if(key)lamps(false);},
    fly(t){if(!base)plan();lamps(true);const w=(a,b,c)=>Math.sin(t*a+b)*c;S.p.set(base.x+w(.31,0,.45)+w(.83,2,.12),base.y+w(.47,1,.38)+w(1.13,0,.10),base.z+w(.27,3,.45));S.yaw=START.yaw+o.turn+w(.19,0,.07);S.pitch=.035+w(.61,1,.018)+w(1.7,0,.005);S.roll=w(.43,2,.028)+w(1.3,1,.007);S.v=S.vx=S.vy=0;},
    look(cam,t){const a=START.yaw+o.az*Math.sin(t*.055),wide=cam.aspect>1,d=o.dist*(wide?1:1.5),e=[-Math.sin(a),-Math.cos(a)];cam.up.set(0,1,0);C.set(S.p.x-e[0]*d,base.y+o.low+Math.sin(t*.083)*1.1,S.p.z-e[1]*d);
      // aimed beside her, so that she is off the middle: left of her on a wide window, below her on an upright one
      const h=2*Math.tan(o.fov*Math.PI/360)*d;V.set(-e[1],0,e[0]);L.copy(base).lerp(S.p,.5);if(wide){L.addScaledVector(V,-h*cam.aspect*o.shift);L.y-=h*o.rise;}else L.y+=h*.03;
      cam.position.copy(C);cam.lookAt(L);if(Math.abs(cam.fov-o.fov)>.01){cam.fov=o.fov;cam.updateProjectionMatrix();}}};}
