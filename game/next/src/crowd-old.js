// The crowd of the old grid city (main.js until it moves onto the true plan). To be deleted with it; the real one is crowd.js.
// The crowd: people keep to the pavements, wait at the kerb, cross on the walk signal, go round corners, shop, talk, look up, and run.
import * as T from 'three';import {U,SX,SZ,R} from './world.js';import {loadPeople} from './people.js';import {phase,crossing,onZebra,turning,riders,blob} from './traffic-old.js';
const TAU=6.2832,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export async function buildCrowd(scene){const P=await loadPeople(scene),H=P.H,B=P.by,ped=[],crew=[];
  const N=H.length,tot=H.reduce((a,h)=>a+h.w,0),COL=H.map(h=>h.pal.map(c=>new T.Color(c))),W=new T.Color(1,1,1);const pickK=()=>{let r=R()*tot,k=0;while((r-=H[k].w)>0&&k<N-1)k++;return k;};
  const own=(k,o)=>{o.k=k;o.c=COL[k].length?COL[k][R()*COL[k].length|0]:W;o.s=.96+R()*.08;o.ph=R();o.q=R();o.walk=H[k].clips.walk;o.run=H[k].clips.run;return o;};
  const S=(ax,i)=>(ax==='z'?SX:SZ)[i],O=ax=>ax==='z'?SZ:SX,lo=(s)=>s.s>3?2.15:.95,hi=s=>s.s-.75,lane=(s,q)=>lo(s)+(hi(s)-lo(s))*q;
  const add=(ax,si,side,o,st)=>{const s=S(ax,si),p=own(pickK(),{ax,si,side,o,dir:R()<.5?1:-1,mode:st||'walk',t:R()*20,yaw:0,fear:0,up:0,turn:0,seen:-1,lead:null,off:0});p.lt=p.lat=lane(s,R());p.v0=1.0+R()*.55-(/oldman|obasan|kimono/.test(H[k_(p)].n)?.3:0);p.v=0;ped.push(p);return p;};const k_=p=>p.k;
  // walkers, a quarter of them with company
  const fill=(ax,si,n)=>{for(let i=0;i<n;i++){const s=S(ax,si),p=add(ax,si,R()<.5?1:-1,-385+R()*770);if(s.s>3&&R()<.27){const m=R()<.7?1:2;for(let j=0;j<m;j++){const f=own(pickK(),{lead:p,off:(j?-1:1)*(.62+R()*.1),back:R()*.35,mode:'with',fear:0,up:0,yaw:0,t:0});ped.push(f);}}}};
  SX.forEach((s,i)=>fill('z',i,s.p===0?235:s.w>5?44:16));SZ.forEach((s,i)=>fill('x',i,s.w>5?38:14));
  const free=(ax,o)=>O(ax).every(q=>Math.abs(o-q.p)>q.w+q.s+1.5);
  // standing people: at windows, in talking circles, shopkeepers calling from their doors
  for(const [ax,L] of [['z',SX],['x',SZ]])L.forEach((s,i)=>{const n=s.p===0&&ax==='z'?60:s.w>5?12:5;for(let j=0;j<n;j++){const o=-380+R()*760,side=R()<.5?1:-1;if(!free(ax,o))continue;const r=R();
    if(r<.45){const p=add(ax,i,side,o,'window');p.lat=p.lt=s.s-.7;p.t=8+R()*40;}
    else if(r<.62){const p=add(ax,i,side,o,'call');own([B.a12_shopman,B.a11_chef,B.a13_obasan][R()*2.4|0],p);p.lat=p.lt=s.s-.55;}
    else if(s.s>3){const m=2+R()*2.6|0,c=lane(s,.35+R()*.4),a0=R()*TAU;for(let k=0;k<m;k++){const a=a0+k*TAU/m,p=add(ax,i,side,o+Math.cos(a)*.62,'talk');p.lat=p.lt=c+Math.sin(a)*.62;p.face=ax==='z'?Math.atan2(-side*Math.sin(a),-Math.cos(a)):Math.atan2(-Math.cos(a),-side*Math.sin(a));}}}});
  const f={},CELL=1.4,G=64,head=new Int32Array(G*G),next=new Int32Array(ped.length),heli=U.heli.value;
  const pos=p=>{const s=S(p.ax,p.si),l=s.p+p.side*(s.w+p.lat);if(p.ax==='z'){p.X=l;p.Z=p.o;}else{p.X=p.o;p.Z=l;}};
  const heading=p=>p.ax==='z'?(p.dir>0?0:Math.PI):(p.dir>0?Math.PI/2:-Math.PI/2),toShop=p=>p.ax==='z'?(p.side>0?Math.PI/2:-Math.PI/2):(p.side>0?0:Math.PI);
  for(const p of ped)if(!p.lead){pos(p);p.yaw=heading(p);}
  // round the corner into the other street. dir2: +1 or -1 along the new axis
  const corner=(p,j,q,dir2)=>{const s=S(p.ax,p.si),x=s.p+p.side*(s.w+p.lat),l=Math.abs(p.o-q.p)-q.w,side=Math.sign(p.o-q.p)||1;p.ax=p.ax==='z'?'x':'z';p.si=j;p.side=side;p.o=x;p.lat=l;p.dir=dir2;p.lt=lane(q,Math.random());p.seen=-1;};
  function think(p,dt){const s=S(p.ax,p.si),Q=O(p.ax),run=p.fear>0;let v=run?3.3+p.q:p.v0;
    if(p.mode==='window'||p.mode==='talk'||p.mode==='call'){if(run){p.mode='walk';p.lt=lane(s,Math.random());}else{if(p.mode==='window'&&(p.t-=dt)<0){p.mode='walk';p.lt=lane(s,Math.random());}p.v=0;return;}}
    // nearest cross street ahead
    let j=-1,d=1e9;for(let i=0;i<Q.length;i++){const e=(Q[i].p-p.o)*p.dir;if(e>-(Q[i].w)&&e<d){d=e;j=i;}}
    p.zeb=-1;let want=p.lt;
    if(j<0||Math.abs(p.o)>402){if((p.o>0)===(p.dir>0))p.dir*=-1;}
    else{const q=Q[j],i1=p.ax==='z'?p.si:j,j1=p.ax==='z'?j:p.si;
      if(d>q.w+q.s+.5){p.seen=-1;if(p.mode==='wait')p.mode='walk';
        if(!run&&p.mode==='walk'&&s.s>1.7&&Math.random()<dt*.012){p.mode='window';p.t=6+Math.random()*25;p.lt=s.s-.7;}}
      else if(d>q.w){ // at the corner: decide once
        if(p.seen!==j){p.seen=j;const r=Math.random();p.turn=run?(r<.8?1:0):r<.60?0:r<.88?1:2;p.cl=Math.min(hi(q),Math.max(lo(q),lane(q,Math.random())));}
        if(p.turn&&d-q.w<=p.cl){corner(p,j,q,p.turn===1?p.side:-p.side);return;}
        if(!p.turn){want=Math.max(2.4,Math.min(5,p.lt+.8));const edge=.55+p.q*1.5;
          if(p.mode==='wait'||d-q.w<edge+.25){const lit=s.w>5||q.w>5;let go=true;if(lit){phase(p.ax,i1,j1,f);go=f.main===2&&f.left+2.5>2*q.w/(p.v0*1.12)&&!turning[crossing(i1,j1,p.ax,p.side)];}if(run)go=true;if(!go){if(p.mode!=='wait'){p.mode='wait';p.t=0;}p.t+=dt;p.v+=(0-p.v)*Math.min(1,dt*8);p.lat+=(want-p.lat)*Math.min(1,dt*1.2);pos(p);return;}p.mode='walk';}}}
      else{want=Math.max(2.4,Math.min(5,p.lt+.8));p.zeb=crossing(i1,j1,p.ax,p.side);if(onZebra[p.zeb]<250)onZebra[p.zeb]++;v*=1.12;}}
    // room for others: slow behind, slip past
    if(p.near){const cx=p.X/CELL|0,cz=p.Z/CELL|0,hx=p.ax==='z'?0:p.dir,hz=p.ax==='z'?p.dir:0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let i=head[(cx+a&63)*64+(cz+b&63)];i>=0;i=next[i]){const o=ped[i];if(o===p||o.lead===p)continue;const dx=o.X-p.X,dz=o.Z-p.Z,fw=dx*hx+dz*hz;if(fw<-.1||fw>1.5||dx*dx+dz*dz>2.2)continue;const sd=p.ax==='z'?dx*p.side:dz*p.side;if(Math.abs(sd)<.62){p.lat+=(sd>0?-1:1)*dt*.7;if(fw<.75&&Math.abs(sd)<.4)v*=.45;}}
      const m=Math.min(lo(s),want)-.25;p.lat=Math.max(m,Math.min(Math.max(hi(s),want)+.1,p.lat));}
    p.v+=(v-p.v)*Math.min(1,dt*5);p.o+=p.v*p.dir*dt;p.lat+=(want-p.lat)*Math.min(1,dt*(run?1.6:.7));pos(p);}
  const api={P,ped,hole:null,room:()=>P.room(),
    // everyone within r of (x,z) runs from it; a few just drop where they stand
    panic(x,z,r=30){for(const p of ped){const q=p.lead||p,dx=q.X-x,dz=q.Z-z,d=dx*dx+dz*dz;if(d>r*r)continue;if(p.lead){p.fear=4;continue;}if(p.fear<2){const u=p.ax==='z'?dz:dx;if(Math.abs(u)>1)p.dir=u>0?1:-1;}p.fear=Math.max(p.fear,5+p.q*5);p.up=0;}},
    // a crewman on the ground or on the hook: set x,y,z,ry,pose ('idle' 'wave' 'wave2' 'hang' 'gun' 'run' 'walk' 'crouch'), call remove() when done
    spawnCrew(kind='DUSTY'){const n=H.findIndex(h=>h.crew&&h.n.endsWith(kind.toLowerCase())),o={k:n<0?B.c1_dusty:n,x:0,y:0,z:0,ry:0,pose:'wave2',t:0,remove(){const i=crew.indexOf(o);if(i>=0)crew.splice(i,1);}};crew.push(o);return o;},
    update(dt){const c=U.view||U.eye.value,low=heli.y<15;onZebra.fill(0);P.begin();head.fill(-1);for(let i=0;i<ped.length;i++){const p=ped[i];if(p.lead){p.near=0;continue;}const d=(p.X-c.x)**2+(p.Z-c.z)**2;p.near=d<2500;if(p.near){const h=((p.X/CELL|0)&63)*64+((p.Z/CELL|0)&63);next[i]=head[h];head[h]=i;}}
      for(let i=0;i<ped.length;i++){const p=ped[i];if(p.fear>0)p.fear-=dt;if(!p.lead){const dx=heli.x-p.X,dz=heli.z-p.Z,hd=dx*dx+dz*dz;if(low&&hd<290&&p.fear<1)api.panic(heli.x,heli.z,17);
            if(p.up>0){p.up-=dt;p.v=0;p.yaw+=wrap(Math.atan2(dx,dz)-p.yaw)*Math.min(1,dt*3);}
            else{if(p.fear<=0&&hd<2600&&heli.y<70&&p.zeb<0&&Math.random()<dt*(p.mode==='walk'?.05:.12)*(p.q<.6?1:.2))p.up=2.5+p.q*6;think(p,dt);
              const y=p.mode==='window'?toShop(p):p.mode==='call'?toShop(p)+Math.PI:p.mode==='talk'?p.face:heading(p);const w=p.v>.3?Math.atan2(0,1):0;p.yaw+=wrap(y+w-p.yaw)*Math.min(1,dt*6);}}
        else{const q=p.lead,x=Math.cos(q.yaw)*p.off-Math.sin(q.yaw)*p.back,z=-Math.sin(q.yaw)*p.off-Math.cos(q.yaw)*p.back;p.X=q.X+x;p.Z=q.Z+z;p.yaw=q.yaw+(q.mode==='wait'||q.up>0?Math.sign(p.off)*-.5:0);p.v=q.v;p.up=q.up;p.mode=q.mode;p.fear=q.fear;p.t=q.t;p.zeb=q.zeb;}
        const d=(p.X-c.x)**2+(p.Z-c.z)**2;let cl,r;if(p.fear>0&&p.q<.14&&p.v<9&&!p.lead){cl='crouch';p.v=0;r=.3;}else if(p.v>2.2){cl='run';r=p.v/((p.run[3]||3)*p.run[2]);}else if(p.v>.25){cl='walk';r=p.v/((p.walk[3]||1.25)*p.walk[2]);}else{cl=p.up>0?'up':p.mode==='talk'&&p.q<.75?'talk':p.mode==='call'?(H[p.k].clips.wave&&p.q<.6?'wave':'look'):p.mode==='window'||p.mode==='wait'&&p.q<.4?'look':'idle';r=1/H[p.k].clips[cl][2];}p.ph+=r*dt;
        if(d>32000||(U.vis&&!U.vis(p.X,p.Z,2))||n0()>=720)continue;const o=api.hole;if(o&&(p.X-o.x)**2+(p.Z-o.z)**2<o.r*o.r)continue;const y=p.zeb>=0?.02:.16;P.put(p.k,p.X,y,p.Z,p.yaw,cl,p.ph,p.c,p.s);if(d<1300)blob(p.X,y,p.Z,p.yaw);}
      for(const b of riders){const d=(b.X-c.x)**2+(b.Z-c.z)**2;if(d>32000||(U.vis&&!U.vis(b.X,b.Z,2)))continue;const bk=b.k==='bike',k=bk?(b.seed<.4?B.a13_obasan:b.seed<.75?B.a17_youth:B.a10_gakuran):b.seed<.5?B.a12_shopman:B.a17_youth,h=H[k];if(k===undefined)continue;const a=bk?.0:.1;P.put(k,b.X+Math.sin(b.yaw)*a,bk?.135:.29,b.Z+Math.cos(b.yaw)*a,b.yaw+Math.PI,bk?'ride':'scoot',bk?-b.ang/13.8:0,COL[k][b.seed*37%Math.max(1,COL[k].length)|0]||W);}
      for(const o of crew){o.t+=dt;const q=H[o.k].clips[o.pose]||H[o.k].clips.idle;P.put(o.k,o.x,o.y,o.z,o.ry,o.pose,o.t/q[2],null,1,2);}
      P.crowdDone(!dt);}};
  const n0=()=>P.count();api.update(0);return api;}
