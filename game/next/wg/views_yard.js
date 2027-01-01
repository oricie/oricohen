// for wg/run.js, EXP=wg/views_yard.js: DUSTY's yard only (ground shader of plan.js, things of lot.js)
const free=(x,h,z,X,H,Z)=>`()=>{const g=G3.game;S.seat=0;S.cockpit=false;S.p.set(${x},${h},${z});S.free=[[${x},${h},${z}],[${X},${H},${Z}],55];for(let i=0;i<8;i++)G3.tick(1/30);return 0;}`;
module.exports={yard:eval(free(701,2,-567.9,714.9,1.4,-571.8)),ring:eval(free(673,3,-544.6,662.2,1.6,-518.2))};
