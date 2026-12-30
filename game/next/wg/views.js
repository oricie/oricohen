// for wg/run.js, EXP=wg/views.js: the places where the two pictures are laid side by side
const free=(x,h,z,X,H,Z)=>`()=>{const g=G3.game;S.seat=0;S.cockpit=false;S.p.set(${x},${h},${z});S.free=[[${x},${h},${z}],[${X},${H},${Z}],55];for(let i=0;i<8;i++)G3.tick(1/30);return 0;}`;
module.exports={
 street:eval(free(966,2.2,-800,960,4,-900)),crossing:eval(free(640,6,-420,655,3,-520)),tower:eval(free(-700,60,560,-846,140,622)),bay:eval(free(900,12,1100,700,8,900)),
 boom:()=>{const g=G3.game,q=g.AT.START;S.free=null;S.p.set(q.x,22,q.z);S.yaw=q.yaw;const f=g.G.foes.find(e=>e.hp>0);const p={x:q.x-Math.sin(q.yaw)*60,y:8,z:q.z-Math.cos(q.yaw)*60};let how='none';for(const o of [g.fx,g.FX,G3.fx,g.G.fx])if(o)for(const k of ['hero','boom','blast','explode'])if(typeof o[k]==='function'&&how==='none')try{o[k](new G3.T.Vector3(p.x,p.y,p.z),9);how=k;}catch(e){how=String(e).slice(0,80);}g.I.gun=1;g.I.rktT=1;for(let i=0;i<14;i++)G3.tick(1/30);return how;},
 seat1:()=>{const g=G3.game;g.I.gun=g.I.rktT=0;S.seat=1;for(let i=0;i<10;i++){G3.tick(1/30);S.view(G3.cam,1/30);}return 0;},
 seat2:()=>{S.seat=2;S.cockpit=true;for(let i=0;i<10;i++){G3.tick(1/30);S.view(G3.cam,1/30);}return 0;}};
