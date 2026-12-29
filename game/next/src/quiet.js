// DUSTY's street is shut for the night (owner, 29 Dec: "a little more deserted, one cannot see where the trucks are"): no walkers, no cars, no loose things, no signs over the road.
// The block on its avenue side has been pulled down, as so many were in 1989: a bare lot, and the two gun trucks stand in it in the open, each in a pool of light.
export const QUIET={x:673,z:-563,dx:.652,dz:-.758,l:62,w:7.5,lot:[44,34]};
const at=(x,z)=>{const a=x-QUIET.x,b=z-QUIET.z;return[a*QUIET.dx+b*QUIET.dz,b*QUIET.dx-a*QUIET.dz];},P=(s,o)=>({x:QUIET.x+QUIET.dx*s-QUIET.dz*o,z:QUIET.z+QUIET.dz*s+QUIET.dx*o});
export const quiet=(x,z)=>{const [s,o]=at(x,z);return Math.abs(s)<QUIET.l&&Math.abs(o)<QUIET.w||Math.abs(s)<QUIET.lot[0]&&o>0&&o<QUIET.lot[1];};
export const GUNS=[P(-21,17),P(21,17)];
// houses of the lot: gone before the city is laid out; and nothing is built there again (infill.js)
export const clearLot=b=>{let n=0;for(const B of b){const [s,o]=at(B.cx,B.cz);if(!B.name&&Math.abs(s)<QUIET.lot[0]&&o>2&&o<QUIET.lot[1]){B.dead=1;n++;}}return n;};
export const LOT=[P(-QUIET.lot[0]+17,17),P(QUIET.lot[0]-17,17)];
