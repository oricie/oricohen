import * as T from 'three';import {U,SX,SZ,R} from './world.js';import {loadPeople} from './people.js';
export async function buildCrowd(scene){const P=await loadPeople(scene),H=P.H,ped=[];
  SX.forEach(s=>{const n=s.p===0?330:s.w>5?64:26;for(let i=0;i<n;i++)ped.push({ax:'z',p:s.p+(R()<.5?-1:1)*(s.w+.5+R()*(s.s-.8)),o:-385+R()*770});});SZ.forEach(s=>{for(let i=0;i<(s.w>5?54:22);i++)ped.push({ax:'x',p:s.p+(R()<.5?-1:1)*(s.w+.5+R()*(s.s-.8)),o:-385+R()*770});});
  const tot=H.reduce((a,h)=>a+h.w,0);for(const p of ped){let r=R()*tot,k=0;while((r-=H[k].w)>0)k++;p.k=k;p.st=R()<.8?0:1;p.dir=R()<.5?1:-1;p.v=1.05+R()*.6;p.ph=R();p.yaw=R()*6.28;p.s=.96+R()*.08;p.c=new T.Color(H[k].pal.length?H[k].pal[R()*H[k].pal.length|0]:'#fff');}
  return{P,ped,update(dt){const c=U.eye.value;P.begin();for(const p of ped){if(!p.st){p.o+=p.v*p.dir*dt;if(p.o>390)p.o=-390;if(p.o<-390)p.o=390;p.ph+=dt*p.v/1.25/1.07;}else p.ph+=dt/3.2;
      const X=p.ax==='z'?p.p:p.o,Z=p.ax==='z'?p.o:p.p;if((X-c.x)**2+(Z-c.z)**2>22500||(U.vis&&!U.vis(X,Z,2)))continue;P.put(p.k,X,.16,Z,p.st?p.yaw:p.ax==='z'?(p.dir>0?0:Math.PI):(p.dir>0?Math.PI/2:-Math.PI/2),p.st?'idle':'walk',p.ph,p.c,p.s);}P.end();}};}
