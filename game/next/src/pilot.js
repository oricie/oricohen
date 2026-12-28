// The easy way to fly: arrows only. Left and right turn, up and down change height. The aircraft flies forward by itself,
// eases off for the marker, stops over it, drifts to its centre, and climbs over a roof that is in the way.
//   assist(S, {turn, lift, stop, dash, boost}, {mark, sel, van, top}, dt)  writes S.in
export const CRUISE=19,GEARS=[0,8,13,CRUISE,27],NORMAL=3;   // what the pilot sets with X (slower) and Z (faster); 0 is a hover

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),cl=(v,a,b)=>v<a?a:v>b?b:v;let park=0,hands=9;
export function assist(S,c,o,dt){const u=S.in,p=S.p,m=o.mark,fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);let G0=c.spd??GEARS[c.gear??NORMAL];if(c.spd!==undefined&&G0<1.2)c.gear=0;
  // a long way to go and nobody shooting: she stretches out a little by herself, never beyond what the pilot has set by more than a breath
  if(m&&!m.moving&&G0>=CRUISE&&!o.sel&&!o.busy){const dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz);if(d>220&&Math.abs(wrap(S.yaw-Math.atan2(-dx,-dz)))<.7)G0=Math.min(G0+4,G0+(d-220)*.03);}let want=G0,lift=c.lift,auto=false;
  if(m&&m.moving){park=0;const d=(m.x-p.x)*fx+(m.z-p.z)*fz;want=cl(16+(d-44)*.35,0,46);}
  else if(m&&m.r){const dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz),a=Math.abs(wrap(S.yaw-Math.atan2(-dx,-dz)));auto=d<34;
    if(d<16)park=1;else if(d>26)park=0;if(c.dash)park=0;
    if(d<85){want=cl((d-1)*.5,0,G0);if(a>.5)want*=cl(1.7-a*1.35,0,1);if(a>1&&d>20&&hands>1.5)want=Math.max(want,Math.min(G0,16));}   // nobody turned to it: she flies on
    if(park){want=0;const f=dx*fx+dz*fz,s=dx*-fz+dz*fx;                       // over it: hold there, pull gently to the middle
      const e=1-Math.exp(-2.6*dt);S.v+=(cl(f*.75,-6,6)-S.v)*e;S.vx+=(cl(s*.75,-6,6)-S.vx)*e;}}
  else park=0;if(!m&&o.sel&&o.sel.d<55)want=Math.min(want,13);                                          // do not overrun what you are shooting at
  if(m&&!m.r&&!m.moving&&Math.hypot(m.x-p.x,m.z-p.z)<70)want=Math.min(want,14);
  // hands off between two rows of houses: she keeps to the middle of the street and follows its bends
  hands=c.turn?0:hands+dt;let turn=c.turn;if(o.at&&!park&&hands>.5&&p.y>4&&S.v>5&&!(m&&!m.moving&&Math.hypot(m.x-p.x,m.z-p.z)<130&&Math.abs(wrap(S.yaw-Math.atan2(p.x-m.x,p.z-m.z)))<.5)){
    const side=(r,s)=>{const x=p.x+fx*r,z=p.z+fz*r;for(let q=2;q<27;q+=2)if(o.at(x-fz*q*s,z+fx*q*s)>p.y-3)return q;return 0;};
    let k=0,sum=0;for(const r of [14,30,48]){const R=side(r,1),L=side(r,-1);if(!R||!L)continue;sum+=(R-L)/2/r;k++;}if(k>1)turn=cl(-sum/k*2.6,-.4,.4);}
  // a wall ahead: climb over it, or stop short of it while the pilot holds the nose down
  if(!park){const v=Math.max(9,S.v);let h=0,near=0;for(let k=1;k<=5;k++){const r=k*v*.42+4,t=o.top(p.x+fx*r,p.z+fz*r,5,p.y);if(t>h)h=t;if(k<=2&&t>near)near=t;}
    const need=h+6-p.y,nn=near+3.5-p.y;if(need>0&&c.lift>=0){lift=Math.max(lift,cl(need*.22,.25,1));}if(nn>0)want=Math.min(want,c.lift<0?0:cl(12-nn*.8,1.5,12));else if(need>14)want=Math.min(want,cl(30-need*.55,10,Math.max(10,G0)));}
  if(c.gear===0)want=0;if(c.dash&&!park)want=30;
  const e=want-S.v;u.thr=park&&c.gear!==0?0:cl(e*.16+(want>1&&Math.abs(e)<3?want*.02:0),-1,1);u.turn=turn;u.lift=lift;u.boost=(c.dash&&!park&&want>12?1.6:1)*c.boost;return park;}
