// What moves on the maps (TAB chart and the small one in the panel): lights of cars along the avenues, trains on the Yamanote, the sweep of the sight.
// flow(town) -> each(t,f): f(x,z,kind) for every light, kind 0 car coming, 1 car going, 2 train
const make=(L,gap,v,k,side)=>L.map((p,j)=>{const D=[0];for(let i=2;i<p.length;i+=2)D.push(D[D.length-1]+Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]));const len=D[D.length-1];return{p,D,len,n:Math.max(1,Math.round(len/gap)),v,k,side,j};}).filter(o=>o.len>60);
export function flow(town){const G=town.geo,A=G.roads.filter(r=>r.w>5&&!(r.br&&r.c!=='motorway')).map(r=>r.p),T=[...make(A,150,13,0,2.6),...make(A,170,-12,1,-2.6),...make(G.rails.map(r=>r.p),620,17,2,0)];
  return(t,f)=>{for(const o of T){for(let i=0;i<o.n;i++){for(let c=0;c<(o.k===2?4:1);c++){let s=(o.v*t+(i+.37*(o.j*7%5))*o.len/o.n-c*20*Math.sign(o.v))%o.len;if(s<0)s+=o.len;let q=1;while(q<o.D.length-1&&o.D[q]<s)q++;const a=q*2-2,l=o.D[q]-o.D[q-1]||1,u=(s-o.D[q-1])/l,dx=(o.p[a+2]-o.p[a])/l,dz=(o.p[a+3]-o.p[a+1])/l;f(o.p[a]+dx*l*u-dz*o.side,o.p[a+1]+dz*l*u+dx*o.side,o.k);}}}};}
export const CARS=['#f3f4f6','#ffffff','#c6ccd6'];
// a wedge of light that turns, as on the pause page
export function sweep(g,cx,cy,r,t,al=.2){const a=t*1.15%6.283-1.57,q=g.createConicGradient(a-1.1,cx,cy);q.addColorStop(0,'rgba(159,170,186,0)');q.addColorStop(.174,`rgba(159,170,186,${al})`);q.addColorStop(.1751,'rgba(159,170,186,0)');q.addColorStop(1,'rgba(159,170,186,0)');g.fillStyle=q;g.fillRect(cx-r,cy-r,r*2,r*2);}
