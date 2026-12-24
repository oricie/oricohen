// The real city as something to fly in, shoot at and stand on. Walls are the true outlines of the buildings (geo.js), not boxes; roofs, landing squares, bridges and rails come with them.
//   top(x,z,r,y)   highest thing within r. With a height y, bridges and decks that pass over y do not count: one flies under them
//   floor(x,z,y)   what one would stand on there, not higher than y+1: street, roof, landing square, bridge deck
//   los(a,b,m)     clear line. hit(p,r) what a ball touches. wall(x,y,z,R) nearest wall {a,nx,nz,x,z,d}. clear(a,b,r) free part 0..1 of a line grown by r
//   push(p,vel,h)  keeps the aircraft out of everything, gently. add({x0,x1,z0,z1,h,y0}) one more solid box. deck({x,z,y,s,yaw}) one more landing square
const CS=40,key=(i,j)=>(i+512)*2048+j+512,cl=(v,a,b)=>v<a?a:v>b?b:v;
export const EDGE={x:1470,z:1320};   // past this the aircraft turns round by itself
export const HULL=4.2,BODY=2.4;
export function createTown(C,geo){
  const LM=C.landmarks,gone=new Uint8Array(geo.b.length+4),out=new Int8Array(geo.b.length+4),roofY=new Float32Array(geo.b.length+4),stepped=new Uint8Array(geo.b.length+4),SG=new Map(),decks=[];
  for(const i of LM&&LM.mask||[])gone[i]=1;
  geo.b.forEach((B,i)=>{let a=0;const P=B.p,n=P.length;for(let j=0,q=n-2;j<n;q=j,j+=2)a+=P[q]*P[j+1]-P[j]*P[q+1];out[i]=a>0?1:-1;const D=C.Ds[i];roofY[i]=D&&D.y||B.h;stepped[i]=D&&D.set&&D.set.length?1:0;if(!D)gone[i]=1;});
  const add=s=>{for(let i=Math.floor((s.x0-6)/CS);i<=Math.floor((s.x1+6)/CS);i++)for(let j=Math.floor((s.z0-6)/CS);j<=Math.floor((s.z1+6)/CS);j++){const k=key(i,j);(SG.get(k)||SG.set(k,[]).get(k)).push(s);}return s;},NONE=[];if(LM)for(const s of LM.solids)add(s);
  const boxes=(x,z)=>SG.get(key(Math.floor(x/CS),Math.floor(z/CS)))||NONE;
  const top=(x,z,r=0,y)=>{let h=geo.top(x,z,r);const l=boxes(x,z);for(let i=0;i<l.length;i++){const s=l[i];if(s.h<=h||x<s.x0-r||x>s.x1+r||z<s.z0-r||z>s.z1+r)continue;if(s.y0>.5&&(y===undefined?s.road:y<s.y0-3))continue;h=s.h;}return h;};
  const onDeck=(x,z,m=0)=>{for(const d of decks){const a=x-d.x,b=z-d.z,h=d.s/2+m;if(Math.abs(a*d.ux+b*d.uz)<h&&Math.abs(b*d.ux-a*d.uz)<h)return d;}return null;};
  const floor=(x,z,y=1e9)=>{const d=onDeck(x,z);let f=0;if(d&&d.y<y+1)return d.y;const D=C.api.padAt(x,z),t=D?D.y:geo.at(x,z);if(t<y+1)f=t;const l=boxes(x,z);for(let i=0;i<l.length;i++){const s=l[i];if(s.h<y+1&&s.h>f&&x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1)f=s.h;}return f;};
  // nearest point of the outline of B: Q.x, Q.z, Q.d (minus inside), Q.nx, Q.nz outward
  const Q={x:0,z:0,d:0,nx:0,nz:0};const edge=(B,x,z)=>{const P=B.p,n=P.length;let bd=1e18,inn=false,ei=0;for(let j=0,q=n-2;j<n;q=j,j+=2){const ax=P[q],az=P[q+1],dx=P[j]-ax,dz=P[j+1]-az;if(az>z!==P[j+1]>z&&x<dx*(z-az)/dz+ax)inn=!inn;const l=dx*dx+dz*dz||1,t=cl(((x-ax)*dx+(z-az)*dz)/l,0,1),cx=ax+dx*t,cz=az+dz*t,d=(x-cx)**2+(z-cz)**2;if(d<bd){bd=d;Q.x=cx;Q.z=cz;ei=q;}}
    const d=Math.sqrt(bd);if(d>.02){const s=(inn?-1:1)/d;Q.nx=(x-Q.x)*s;Q.nz=(z-Q.z)*s;}else{const j=(ei+2)%n,dx=P[j]-P[ei],dz=P[j+1]-P[ei+1],l=(Math.hypot(dx,dz)||1)*out[B.i];Q.nx=dz/l;Q.nz=-dx/l;}Q.d=inn?-d:d;return Q;};
  const los=(a,b,m=0)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dy,dz)/3);for(let i=1;i<n;i++){const k=i/n,x=a.x+dx*k,z=a.z+dz*k,y=a.y+dy*k;if(geo.at(x,z)>y-m)return false;const l=boxes(x,z);for(let q=0;q<l.length;q++){const s=l[q];if(y<s.h&&y>(s.y0||0)&&x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1)return false;}}return true;};
  // the bridge or deck right over a point
  const under=p=>{const l=boxes(p.x,p.z);for(let i=0;i<l.length;i++){const s=l[i];if(s.y0>4&&s.y0<40&&p.y<s.y0&&p.x>s.x0&&p.x<s.x1&&p.z>s.z0&&p.z<s.z1)return s;}return null;};
  // is this point inside something solid? for rounds and rockets
  const solid=(x,y,z)=>{const D=onDeck(x,z)||C.api.padAt(x,z);if((D?D.y:geo.at(x,z))>y)return true;const l=boxes(x,z);for(let q=0;q<l.length;q++){const s=l[q];if(y<s.h&&y>(s.y0||0)&&x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1)return true;}return false;};
  const inBox=(s,p,r)=>p.x>s.x0-r&&p.x<s.x1+r&&p.z>s.z0-r&&p.z<s.z1+r&&p.y<s.h+r*.5&&p.y>(s.y0||-9)-r*.5;
  const hit=(p,r)=>{const l=boxes(p.x,p.z);for(let i=0;i<l.length;i++)if(inBox(l[i],p,r))return l[i];let g;geo.near(p.x,p.z,r,B=>{if(!g&&!gone[B.i]&&p.y<roofY[B.i]+r*.5&&edge(B,p.x,p.z).d<r&&(!stepped[B.i]||geo.top(p.x,p.z,r)>p.y-r*.5))g=B;});return g;};
  const W={a:0,nx:0,nz:0,x:0,z:0,d:0,dist:0},wall=(x,y,z,R)=>{W.a=0;W.dist=R;W.nx=W.nz=0;geo.near(x,z,R,B=>{if(gone[B.i]||y>B.h)return;const e=edge(B,x,z);if(e.d>-R*.7&&Math.abs(e.d)<W.dist){W.dist=Math.abs(e.d);W.a=1;W.nx=e.nx;W.nz=e.nz;W.x=e.x;W.z=e.z;}});
    const l=boxes(x,z);for(let i=0;i<l.length;i++){const s=l[i];if(y>s.h||y<(s.y0||0)||x<s.x0-R||x>s.x1+R||z<s.z0-R||z>s.z1+R)continue;const a=[s.x0-x,x-s.x1,s.z0-z,z-s.z1];let k=0;for(let q=1;q<4;q++)if(a[q]>a[k])k=q;const d=Math.abs(a[k]);if(a[k]>-R*.7&&d<W.dist){W.dist=d;W.a=1;W.nx=k===0?-1:k===1?1:0;W.nz=k===2?-1:k===3?1:0;W.x=k===0?s.x0:k===1?s.x1:x;W.z=k===2?s.z0:k===3?s.z1:z;}}
    W.d=W.x*W.nx+W.z*W.nz;return W;};
  // how far a line of sight grown by r gets before it goes through a wall. Exact, so the camera does not tremble along slanting fronts
  const clear=(a,b,r)=>{let best=1;const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,R=Math.hypot(dx,dz)/2+r;
    geo.near(mx,mz,R,B=>{const i=B.i;if(gone[i]||roofY[i]+1+r<Math.min(a.y,b.y))return;const P=B.p,n=P.length,s=out[i],H=roofY[i]+1.1+r;for(let j=0,q=n-2;j<n;q=j,j+=2){const ex=P[j]-P[q],ez=P[j+1]-P[q+1],l=Math.hypot(ex,ez);if(l<.05)continue;const nx=ez/l*s,nz=-ex/l*s,v=dx*nx+dz*nz;if(v>=-1e-6)continue;const d0=(a.x-P[q])*nx+(a.z-P[q+1])*nz;if(d0<0)continue;const t=Math.max(0,(d0-r)/-v);if(t>=best)continue;const u=((a.x+dx*t-P[q])*ex+(a.z+dz*t-P[q+1])*ez)/l;if(u<-r||u>l+r||a.y+dy*t>H)continue;if(stepped[i]&&geo.at(a.x+dx*t-nx*(r+1.5),a.z+dz*t-nz*(r+1.5))<a.y+dy*t-1)continue;best=t;}});
    for(let L=0;L<2;L++){const l=boxes(L?b.x:mx,L?b.z:mz);for(let i=0;i<l.length;i++){const q=l[i];let t0=0,t1=best;for(let k=0;k<3;k++){const o=k===0?a.x:k===1?a.y:a.z,d=k===0?dx:k===1?dy:dz,lo=k===0?q.x0-r:k===1?(q.y0>.5?q.y0-r*.6:-9):q.z0-r,hi=k===0?q.x1+r:k===1?q.h+r*.6:q.z1+r;if(Math.abs(d)<1e-6){if(o<lo||o>hi){t0=2;break;}}else{let u=(lo-o)/d,w=(hi-o)/d;if(u>w){const s=u;u=w;w=s;}if(u>t0)t0=u;if(w<t1)t1=w;}}if(t0<=t1&&t0>0&&t0<best)best=t0;}}return best;};
  // ---------- the aircraft against the city. on(x,y,z,nx,ny,nz,speed) is called for a knock
  let glide=0,glT=0;   // pressed against a wall she slides along it, and keeps to the side she once chose
  const push=(S,vel,h,on)=>{glT-=h;const p=S.p,x0=p.x,z0=p.z;let any=false;const d0=onDeck(p.x,p.z,.5)||C.api.padAt(p.x,p.z);
    const up=(t,k)=>{const v=S.vy;p.y+=k?Math.min(t,k*h):t;if(v<0){if(v<-7)on(p.x,p.y-BODY,p.z,0,1,0,-v);S.vy*=-.12;}};
    const side=(nx,nz,pen,cx,cz)=>{any=true;p.x+=nx*pen;p.z+=nz*pen;const vn=vel.x*nx+vel.z*nz;if(vn<0){const sp=-vn;if(sp>.02){if(glT<=0||!glide)glide=vel.z*nx-vel.x*nz<0?-1:1;glT=1.2;const q=glide*7*h;p.x-=nz*q;p.z+=nx*q;}vel.x-=nx*vn*1.28;vel.z-=nz*vn*1.28;const f=1-Math.min(.3,sp*.012);vel.x*=f;vel.z*=f;if(sp>4)on(cx,p.y,cz,nx,0,nz,sp);}};
    const each=B=>{const i=B.i;if(gone[i])return;const D=d0&&(d0.B?d0.B.i===i:d0.b===i)?d0:null,t=(D?D.y+1.95:roofY[i]+3.1)-p.y;if(t<=0)return;const e=edge(B,p.x,p.z),pen=HULL-e.d;if(pen<=0)return;if(t<Math.min(pen,1.6)+.4||e.d<0&&t<3.2){up(t,D?0:26);if(e.d>0&&S.vy<=.5){const q=Math.min(pen,5*h);p.x+=e.nx*q;p.z+=e.nz*q;}return;}if(stepped[i]&&geo.at(e.x-e.nx*1.8,e.z-e.nz*1.8)+3<p.y)return;side(e.nx,e.nz,Math.min(pen,3),e.x,e.z);};
    for(let it=0;it<3;it++){any=false;geo.near(p.x,p.z,HULL,each);
      const l=boxes(p.x,p.z);for(let i=0;i<l.length;i++){const s=l[i],R=s.y0>.5?HULL*.7:HULL;if(p.x<s.x0-R||p.x>s.x1+R||p.z<s.z0-R||p.z>s.z1+R)continue;const t=s.h+(s.y0>.5?2.2:3)-p.y;if(t<=0)continue;
        if(s.y0>.5){const u=p.y-(s.y0-1.9);if(u<=0)continue;if(s.road||t<2||u<1.2){if(t<u||s.y0<4.5)up(t,30);else{p.y-=Math.min(u,24*h);if(S.vy>0)S.vy=0;}continue;}}
        const cx=cl(p.x,s.x0,s.x1),cz=cl(p.z,s.z0,s.z1);let dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);if(d>=R)continue;if(t<Math.min(R-d,1.6)+.4||d<1e-3&&t<3){up(t,26);continue;}if(d>1e-3)side(dx/d,dz/d,R-d,cx,cz);else{const a=[p.x-s.x0,s.x1-p.x,p.z-s.z0,s.z1-p.z];let k=0;for(let q=1;q<4;q++)if(a[q]<a[k])k=q;side(k===0?-1:k===1?1:0,k===2?-1:k===3?1:0,Math.min(3,a[k]+R),cx,cz);}}
      if(!any)break;}
    // a gap too narrow for the rotor carries you up and out of it
    if(any){p.x=(p.x+x0)/2;p.z=(p.z+z0)/2;p.y+=7*h;S.vy=Math.max(S.vy,4);}
    // what stands on the roofs (boards, tanks, upper storeys set back): lifted over the low ones, eased round the high ones. Never a hard stop
    if(!d0){
      // seen a moment ahead, so that she is over it when she gets there. What is still too high stops her in the air: she never goes in, at any speed or frame rate
      if(geo.at(p.x,p.z)>3)for(let k=1;k<4;k++){const q=k*.16,n=geo.at(p.x+vel.x*q,p.z+vel.z*q)+1.6-p.y;if(n>0&&n<9)up(n,Math.min(26,n/q*.9));}
      let t=geo.at(p.x,p.z)+1.6-p.y;if(t>.7){const bx=p.x-vel.x*h,bz=p.z-vel.z*h;if(geo.at(bx,bz)+1<p.y){p.x=bx;p.z=bz;vel.x*=.86;vel.z*=.86;up(t,26);t=geo.at(bx,bz)+1.6-p.y;}}
      if(t>0){if(t<9)up(t,t<.8?0:26);else{let gx=0,gz=0;for(let k=0;k<8;k++){const a=k*.7854,c=Math.cos(a),s=Math.sin(a);for(let r=3;r<13;r+=3)if(geo.at(p.x+c*r,p.z+s*r)+1<p.y){gx+=c/r;gz+=s/r;break;}}const l=Math.hypot(gx,gz);if(l>.02)side(gx/l,gz/l,Math.min(1.2,40*h),p.x,p.z);else up(t,30);}}}};
  const deck=d=>{d.ux=Math.cos(d.yaw||0);d.uz=-Math.sin(d.yaw||0);if(d.b===undefined)d.b=geo.inside(d.x,d.z);d.at=(u,v)=>({x:d.x+d.ux*u-d.uz*v,z:d.z+d.uz*u+d.ux*v});decks.push(d);return d;};
  // landing squares near a point, the closest first of those that pass
  const roofs=C.places().roofs,roof=(x,z,R,h0,h1,ok)=>{let b=null,q=R;for(const r of roofs){if(r.y<h0||r.y>h1)continue;const d=Math.hypot(r.x-x,r.z-z);if(d<q&&(!ok||ok(r))){q=d;b=r;}}return b;};
  // every building as a turned box, six numbers each: x, z, width, depth, turn, height
  let BK=null;const blocks=()=>{if(BK)return BK;const L=[];for(const B of geo.b){const D=C.Ds[B.i];if(gone[B.i]||!D||B.h<3)continue;const c=D.ux,s=D.uz,P=B.p;let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(let i=0;i<P.length;i+=2){const a=P[i]*c+P[i+1]*s,b=P[i+1]*c-P[i]*s;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b);}const a=(a0+a1)/2,b=(b0+b1)/2;L.push(a*c-b*s,a*s+b*c,a1-a0,b1-b0,Math.atan2(s,c),B.h);}if(LM)for(const s of LM.solids)if(!s.road&&!(s.y0>.5)&&s.h>12)L.push((s.x0+s.x1)/2,(s.z0+s.z1)/2,s.x1-s.x0,s.z1-s.z0,0,s.h);return BK=new Float32Array(L);};
  return{geo,C,blocks,under,top,floor,los,hit,solid,wall,edge,clear,push,add,deck,decks,roofs,roof,at:geo.at,roofY,gone,near:(x,z,r,f)=>geo.near(x,z,r,B=>{if(!gone[B.i])f(B);}),road:geo.road};}
