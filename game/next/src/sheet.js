// The true street plan, drawn in two dimensions for everything that shows a map: the folded paper, the ring in the corner, the panels, the chart on the knee.
//   paint(g,town,style,x0,z0,x1,z1)  a generator that draws the part of the plan in that box, g already in metres; it yields now and then so that the work can be spread
//   new Sheet(town,{span,px,style})  a square piece of plan that follows you: at(x,z) -> {canvas,x,z,span,n}; the next piece is painted a little each frame and n counts the changes
// style {land, park, water, temple, ground, road:[lane,street,main,avenue], xway, rail, tie, edge, bld(h)->colour or null, line(h)->colour or null, lw}
const inn=(p,a,b,c,d,m)=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<p.length;i+=2){if(p[i]<x0)x0=p[i];if(p[i]>x1)x1=p[i];if(p[i+1]<z0)z0=p[i+1];if(p[i+1]>z1)z1=p[i+1];}return x1>a-m&&x0<c+m&&z1>b-m&&z0<d+m;};
const path=(g,p,close)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);if(close)g.closePath();};
export function* paint(g,town,st,x0,z0,x1,z1){const G=town.geo;let n=0;g.lineJoin='round';g.lineCap='butt';g.setLineDash([]);g.fillStyle=st.land;g.fillRect(x0,z0,x1-x0,z1-z0);
  for(const a of G.areas){if(!inn(a.p,x0,z0,x1,z1,0))continue;path(g,a.p,1);g.fillStyle=a.k===10?st.water:a.k===0?st.park:a.k===3||a.k===1?st.temple:st.ground;g.fill();if(a.k===10&&st.shore){g.strokeStyle=st.shore;g.lineWidth=st.lw||1;g.stroke();}if(++n%30===0)yield;}
  const R=[];for(const r of G.roads){if(r.br&&r.c!=='motorway'||!inn(r.p,x0,z0,x1,z1,20))continue;const c=r.c==='motorway'?4:r.w>6?3:r.w>5?2:r.w>3.4?1:0;R.push([c,r]);}R.sort((a,b)=>a[0]-b[0]);yield;
  // on the ground first: a dark edge under every street, then the street
  g.lineCap='round';for(const pass of st.edge?[0,1]:[1])for(const [c,r] of R){if(c>3)continue;path(g,r.p);g.strokeStyle=pass?st.road[c]:st.edge;g.lineWidth=(r.w*2+(c>1?3:1))*(st.wide||1)+(pass?0:st.ew||2);g.stroke();if(++n%60===0)yield;}
  for(const b of G.b){if(town.gone[b.i]&&!b.name||b.x1<x0||b.x0>x1||b.z1<z0||b.z0>z1)continue;const f=st.bld&&st.bld(b.h),l=st.line&&st.line(b.h);if(!f&&!l)continue;path(g,b.p,1);if(f){g.fillStyle=f;g.fill();}if(l){g.strokeStyle=l;g.lineWidth=(b.h>95?2:1)*(st.lw||1);g.stroke();}if(++n%90===0)yield;}
  g.lineCap='butt';if(st.rail)for(const r of G.rails){if(!inn(r.p,x0,z0,x1,z1,10))continue;path(g,r.p);g.strokeStyle=st.rail;g.lineWidth=st.rw||3;g.stroke();if(st.tie){g.strokeStyle=st.tie;g.lineWidth=(st.rw||3)*.55;g.setLineDash([12,12]);g.stroke();g.setLineDash([]);}}
  if(st.xway)for(const pass of st.xedge?[0,1]:[1])for(const [c,r] of R)if(c>3){path(g,r.p);g.strokeStyle=pass?st.xway:st.xedge;g.lineWidth=r.w*2+(pass?0:st.ew||2);g.stroke();}
  // the Tower and its feet
  const T=[-846,622];if(st.tower&&T[0]>x0&&T[0]<x1&&T[1]>z0&&T[1]<z1){g.save();g.translate(T[0],T[1]);g.rotate(.5);g.fillStyle=st.tower;g.fillRect(-13,-13,26,26);g.strokeStyle=st.tower;g.lineWidth=5;g.beginPath();g.moveTo(-36,-36);g.lineTo(36,36);g.moveTo(36,-36);g.lineTo(-36,36);g.stroke();g.restore();}}
export class Sheet{constructor(town,o){this.t=town;this.o=o;this.a=this.mk();this.b=this.mk();this.n=0;this.job=null;this.k=o.px/o.span;}
  mk(){const canvas=document.createElement('canvas');canvas.width=canvas.height=this.o.px;return{canvas,g:canvas.getContext('2d'),x:1e9,z:1e9,span:this.o.span,n:0};}
  start(s,x,z){s.x=x;s.z=z;const h=this.o.span/2,g=s.g,k=this.o.px/this.o.span;g.setTransform(k,0,0,k,-(x-h)*k,-(z-h)*k);return paint(g,this.t,this.o.style,x-h,z-h,x+h,z+h);}
  at(x,z){const a=this.a,d=Math.max(Math.abs(x-a.x),Math.abs(z-a.z)),h=this.o.span/2;
    if(d>h){this.job=null;for(const _ of this.start(a,x,z));a.n=++this.n;return a;}   // first time, or carried somewhere else
    if(!this.job&&d>h*(this.o.slack||.22))this.job=this.start(this.b,x,z);
    if(this.job){const t=performance.now();while(performance.now()-t<1.2){if(this.job.next().done){this.job=null;const b=this.b;this.b=a;this.a=b;b.n=++this.n;return b;}}}return a;}}
