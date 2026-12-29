// DUSTY's street is shut for the night (owner, 29 Dec: "a little more deserted, one cannot see where the trucks are"): no walkers, no cars, no loose things, no signs over the road.
// The block on its avenue side has been pulled down, as so many were in 1989: a bare lot, and the four gun trucks stand in it in the open, each in a pool of light.
export const QUIET={x:673,z:-563,dx:.652,dz:-.758,l:62,w:7.5,lot:[44,34]};
const at=(x,z)=>{const a=x-QUIET.x,b=z-QUIET.z;return[a*QUIET.dx+b*QUIET.dz,b*QUIET.dx-a*QUIET.dz];};
export const P=(s,o)=>({x:QUIET.x+QUIET.dx*s-QUIET.dz*o,z:QUIET.z+QUIET.dz*s+QUIET.dx*o});
export const quiet=(x,z)=>{const [s,o]=at(x,z);return Math.abs(s)<QUIET.l&&Math.abs(o)<QUIET.w||Math.abs(s)<QUIET.lot[0]&&o>0&&o<QUIET.lot[1];};
// the fenced yard inside the lot (ref/city/I): along the street s0..s1, away from it o0..o1; four trucks; lamp posts [s, o, which way the arm looks]
export const YARD=[-41,41,8.6,31.4],GUNS=[[-16,14.5,.35],[-6,24,-.25],[11,15,.15],[21,24.5,-.4]].map(([s,o,a])=>({...P(s,o),a})),POSTS=[[-27,31,-1],[4,31,-1],[34,31,-1],[-22,9,1],[14,9,1],[37,9.4,1]];
// where she sets down in the yard, and the mouth of the lane in the hoarding on the quiet side: DUSTY is in there (owner, 29 Dec: not up to a roof and down again)
export const SPOT={...P(-26,20.6),y:0,s:-26,o:20.6},MOUTH={...P(-41.8,20.6),y:0,s:-41,o:20.6};
// houses of the lot: gone before the city is laid out; and nothing is built there again (infill.js)
export const clearLot=b=>{let n=0;for(const B of b){const [s,o]=at(B.cx,B.cz);if(!B.name&&Math.abs(s)<QUIET.lot[0]&&o>2&&o<QUIET.lot[1]){B.dead=1;n++;}}return n;};
export const LOT=[P(-QUIET.lot[0]+17,17),P(QUIET.lot[0]-17,17)];
// men between the trucks, in talk and at the gate: s, o, heading
export const GUARDS=[[-4.6,17.6,.6],[-3.7,18.4,3.9],[-3.4,17.2,5.2],[3.2,21,2.2],[4.1,20.4,5.0],[1.2,9.8,2.4],[-1.4,10.1,3.2],[15.5,19.5,1.1]];
