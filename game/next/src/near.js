// What only shows from close by, built cell by cell ahead of the camera within a time budget per frame: goods and stands at the shops,
// poles and cables, railings, ladders, legs of tanks, washing, stairs on the back walls, street furniture.
import * as T from 'three';import {SHOPS} from './signs.js';import {loadProps,Pool} from './props.js';import {Solids,K,cut} from './kit.js';import {wireMesh} from './air.js';import {inPoly,rng} from './tokyo.js';
const CH=165,PI=Math.PI,BIKES=['#8a1c22','#2a4a7a','#d8d8d0','#3a5a40','#c8a020'],CARS=['#e8e8e4','#b8bcc0','#1c1e22','#5b1418','#28324a','#d8d4c8'];
export class Near{
  static async create(scene,geo,o){const tex=await loadProps(),n=new Near();Object.assign(n,o,{scene,geo,live:new Map(),jobs:[],reach:310,last:new T.Vector3(1e9,0,0),used:0});
    n.batch=n.pool=new Pool(tex,18000,['train0','train1','xdeck','xpier','rdeck','rpier','rgantry','steelframe','crane','helipad','guide']);scene.add(n.pool.B);n.props=n.pool;
    n.grid=new Map();const put=(x,z,k,v)=>{const i=Math.floor(x/CH)+'_'+Math.floor(z/CH);let c=n.grid.get(i);if(!c)n.grid.set(i,c={b:[],r:[],z:[],t:[]});c[k].push(v);};for(const D of o.Ds)if(D&&!o.own.has(D.B.i))put(D.B.cx,D.B.cz,'b',D);
    for(const q of geo.roads){if(q.br||q.k===9)continue;for(let s=0;s<q.L;s+=30){const [x,z]=o.plan.at(q,Math.min(q.L,s+15));put(x,z,'r',[q,s,Math.min(q.L,s+30)]);}}o.plan.zebras.forEach(q=>put(q[0],q[1],'z',q));o.plan.TR.forEach(q=>put(q[0],q[1],'t',q));return n;}
  *build(key,c){const {pool,geo,plan,u}=this,S=new Solids(),W=[],H=[],r=rng(key.length*991+[...key].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)),rr=(a,b)=>a+r()*(b-a),pick=a=>a[r()*a.length|0],P=(...a)=>{const k=pool.add(...a);if(k>=0)H.push(k);};let cnt=0;
    for(const D of c.b){this.building(D,S,P,r,rr,pick);if(++cnt%2===0)yield;}
    for(const [x,z,s,w,k] of c.t){const e=s*rr(.95,1.15)*w/3.1;P(k?r()<.5?'ginkgo':'ginkgo2':'green',x,0,z,r()*6,[e,s,e]);if(++cnt%30===0)yield;}
    for(const [q,a,b] of c.r){this.street(q,a,b,S,P,W,r,rr,pick);if(++cnt%3===0)yield;}
    for(const [x,z,dx,dz,w,qi,s] of c.z)for(const sd of [-1,1]){const X=x-dz*(w+.7)*sd,Z=z+dx*(w+.7)*sd;if(plan.kerb(X,Z)<.2||geo.inside(X,Z)>=0)continue;P(Math.abs(dz)>Math.abs(dx)?'sigz':'sigx',X,0,Z,Math.atan2(dx*sd,dz*sd));}
    yield;const o={H,m:[]};const {sm,sd}=this;for(const m of S.meshes(sm,sd)){m.frustumCulled=false;o.m.push(m);}if(W.length){const w=wireMesh(W);w.frustumCulled=false;o.m.push(w);}const [i,j]=key.split('_').map(Number);o.box=new T.Box3(new T.Vector3(i*CH-15,-1,j*CH-15),new T.Vector3((i+1)*CH+15,90,(j+1)*CH+15));for(const m of o.m){m.visible=false;this.scene.add(m);}return o;}
  building(D,S,P,r,rr,pick){const {geo}=this,ry=Math.atan2(-D.uz,D.ux),W=(x,z,a,b)=>[x+a*D.ux-b*D.uz,z+a*D.uz+b*D.ux],G=[112,116,114];
    if(D.items)for(const [n,x,y,z,w,d,t] of D.items){
      if(n==='house'){const [a,b]=W(x,z,-w*.15,d/2+.02);P('roofdoor',a,y,b,ry);const [e,f]=W(x,z,w/2+.03,0);for(let i=0;i<Math.floor(t/.35);i++)S.box(e,y+.2+i*.35,f,.05,.03,.4,ry,G);for(const s of [-.2,.2]){const [p,q]=W(x,z,w/2+.05,s);S.box(p,y,q,.04,t+.8,.04,ry,G);}}
      else if(n==='tankc'||n==='tankb'){for(const i of [-1,1])for(const j of [-1,1]){const [a,b]=W(x,z,i*w*.38,j*d*.38);S.box(a,y,b,.12,t,.12,ry,G);}S.box(x,y+t-.1,z,w,.12,d,ry,G);const [a,b]=W(x,z,w/2+.1,0);S.box(a,y,b,.05,t+w,.35,ry,G,K.lattice);S.cyl(a,y,b,.09,t+.4,.09,0,[150,150,146]);}
      else if(n==='mast')P('antenna',x,y,z,r()*6,rr(.9,1.3));
      else if(n==='laundry'){const [a,b]=W(x,z,0,.5),[e,f]=W(x,z,0,-.5);P('laundry',a,y,b,ry);P('laundry',e,y,f,ry);}
      else if(n==='ctower'){for(const i of [-1,1])for(const j of [-1,1]){const [a,b]=W(x,z,i*w*.3,j*w*.3);S.box(a,y,b,.1,.5,.1,ry,G);}S.cyl(x,y+.42,z,w*1.04,.12,w*1.04,0,[120,124,120]);}
      else if(n==='acrow'){for(let i=0;i<t;i++){const [a,b]=W(x,z,(i-(t-1)/2)*.98,.2);S.cyl(a,y+.3,b-.0,.46,.02,.46,0,[70,72,70]);}const [a,b]=W(x,z,0,-.3);S.box(a,y+.08,b,w,.09,.09,ry,[196,190,176]);S.box(x,y+.06,z,w,.14,.08,ry,G);}
      else if(n==='duct'){S.box(x,y,z,.1,.4,.5,ry,G);}
      else if(n==='shrine'){const [a,b]=W(x,z,0,1.3);for(const s of [-.5,.5]){const [e,f]=W(a,b,s,0);S.cyl(e,y,f,.1,1.7,.1,0,[190,50,30]);}S.box(a,y+1.7,b,1.5,.12,.14,ry,[190,50,30]);S.box(a,y+1.4,b,1.1,.08,.1,ry,[190,50,30]);}
      else if(n==='beer')for(const i of [-1,0,1])for(let k=0;k<3;k++){const [a,b]=W(x,z,(k-1)*2.6+rr(-.3,.3),i*2+.9);P('stool',a,y,b,r()*6);}}
    // railing on the parapet, pipes along the roof, vents
    const Q=D.TP||null;if(Q&&!D.house){const n=Q.length/2,rail=D.par<1.1&&r()<.7,h=D.h;for(let i=0;i<n;i++){const k=(i+1)%n,dx=Q[k*2]-Q[i*2],dz=Q[k*2+1]-Q[i*2+1],l=Math.hypot(dx,dz);if(l<1.5)continue;const nx=-dz/l,nz=dx/l,a=Math.atan2(-dz,dx),mx=(Q[i*2]+Q[k*2])/2-nx*.14,mz=(Q[i*2+1]+Q[k*2+1])/2-nz*.14;if(rail){S.box(mx,h+.42,mz,l-.3,.045,.045,a,[168,172,168]);S.box(mx,h+.2,mz,l-.3,.03,.03,a,[168,172,168]);for(let s=.3;s<l;s+=2.2)S.box(Q[i*2]+dx/l*s-nx*.14,h,Q[i*2+1]+dz/l*s-nz*.14,.045,.44,.045,a,[168,172,168]);}
        if(r()<.4)S.box(mx-nx*.5,D.y+.1,mz-nz*.5,l*.8,.1,.1,a,[186,180,164]);}
      for(let i=0;i<Math.min(6,1+D.B.a/90);i++){const a=rr(D.u0+1,D.u1-1),b=rr(D.v0+1,D.v1-1),x=a*D.ux-b*D.uz,z=a*D.uz+b*D.ux;if(inPoly(Q,x,z))P('vent',x,D.y,z,r()*6,rr(.7,1.3));}}
    // back walls: steel stairs, pipes
    const E=D.E,pp=D.P,n=E.length;if(!D.house)for(let i=0;i<n;i++){if(E[i]!==1)continue;const k=(i+1)%n,dx=pp[k*2]-pp[i*2],dz=pp[k*2+1]-pp[i*2+1],l=Math.hypot(dx,dz);if(l<4.6||r()>.45)continue;const tx=dx/l,tz=dz/l,nx=-tz,nz=tx,a=Math.atan2(nx,nz),o=l*rr(.3,.7),x=pp[i*2]+tx*o,z=pp[i*2+1]+tz*o;if(geo.inside(x+nx*1.5,z+nz*1.5)>=0||geo.inside(x+tx*1.8+nx*1.4,z+tz*1.8+nz*1.4)>=0||D.h>40||D.h<8)continue;for(let y=0;y<D.h-2;y+=D.fh)P('stairs',x,y,z,a,[1,D.fh,1]);}
    // in front of the shops
    if(D.slots)for(const [X,Z,nx,nz,bw,ti,kk,a] of D.slots){const t=SHOPS[ti]||'none',tx=nz,tz=-nx,w=Math.max(2.4,bw-.34),hot=D.zone===0,put=(m,o,d,q=0,s=1,c=null,y=0)=>{const x=X+tx*o+nx*d,z=Z+tz*o+nz*d;if(d>.6&&(this.plan.kerb(x,z)<.1||this.plan.kerb(x,z,1)<-1.1))return;P(m,x,y,z,a+q,s,c);};
        if(t==='greengrocer'||t==='florist'||((t==='kissa'||t==='boutique'||t==='restaurant'||t==='books'||t==='pharmacy')&&r()<.45))put('awning',0,.05,0,[w,1,t==='greengrocer'?1.7:1.15],pick(['#c8342a','#2a5a9a','#2f7d4a','#d8a020','#7a2438','#e8e2d0']),3.0);
        if(t==='pharmacy'||t==='electronics'){put('goods',-w*.27,.55);if(r()<.7)put('goods',w*.28,.55);if(r()<.4)put('nobori0',w*.47,.8);}
        else if(t==='greengrocer'){put('fruit',-w*.25,.8);put('fruit',w*.2,.8);put('crates',w*.42,.5);put('cartons',-w*.47,.6,.3);}
        else if(t==='conveni'){put('crates',w*.4,.45);put('bin',-w*.42,.4);if(r()<.5)put('bike',w*.1,.75,1.2);}
        else if(t==='ramen'){put('stand3',w*.42,.8,rr(-.3,.3));if(r()<.6)put('nobori1',-w*.45,.9);if(r()<.5)put('crates',-w*.3,.4);}
        else if(t==='izakaya'){put(r()<.5?'crates':'wcrate',w*.38,.42);put('stand3',-w*.44,.85,rr(-.3,.3));for(let k=0;k<4;k++)put(k%2?'lant1':'lant0',(k-1.5)*w*.24,.55,0,.9,null,3.0);if(r()<.5)put('nobori3',w*.47,.9);}
        else if(t==='stairwell'){put(pick(['stand0','stand1','stand2','stand5','stand4']),w*.4,.8,rr(-.4,.4));if(r()<.6)put(pick(['stand0','stand5']),w*.22,1.05,rr(-.4,.4));if(r()<.4)put('meter',-w*.48,.02);}
        else if(t==='restaurant'){put('pot',w*.36,.45);if(r()<.5)put('nobori2',-w*.47,.85);}
        else if(t==='florist'){put('pot',-w*.3,.7);put('pot',w*.1,.65);put('planter',w*.36,.6);}
        else if(t==='kissa'){put('stand2',w*.42,.7,rr(-.3,.3));put('planter',-w*.35,.45);}
        else if(t==='books'){if(r()<.5)put('goods',w*.25,.55);}
        else if(t==='pachinko'||t==='arcade'){put('nobori0',-w*.47,.9);put('nobori'+(t==='arcade'?2:0),w*.47,.9);if(r()<.6)put('bike',w*.2,1.1,1.3);}
        else if(ti===-2||t==='shutter'){const q=r();if(q<.3)put('bag',-w*.3,.45,rr(0,3));else if(q<.5)put('cartons',w*.25,.45,rr(-.3,.3));else if(q<.75){put('bike',0,.6,1.45,1,pick(BIKES));put('bike',.65,.6,1.5,1,pick(BIKES));}else put('crates',.3,.4);}
        else if(t==='boutique'||t==='lobby'){put('pot',-w*.42,.5);}
        else if(ti===-1){if(r()<.6)put('pot',w*.4,.5);if(r()<.4)put('planter',-w*.4,.5);}
        if(r()<(hot?.07:.16))put(pick(['vend1','vend2','vend1','vend2','vend3']),w*.5-.6,.46);if(r()<.08)put('litter',rr(-1.5,1.5),rr(.6,1.6),r()*6);}
    if(D.house&&D.front>=2&&r()<.7){const i=D.me,k=(i+1)%n,t=rr(.2,.8),x=pp[i*2]+(pp[k*2]-pp[i*2])*t+(-D.uz)*.5,z=pp[i*2+1]+(pp[k*2+1]-pp[i*2+1])*t+D.ux*.5;P(pick(['pot','planter','bike','lpg','pot','bin','bag']),x,0,z,r()*6);}}
  street(q,a,b,S,P,W,r,rr,pick){const {plan,geo}=this,at=s=>plan.at(q,s),side=(s,o)=>{const [x,z,dx,dz]=at(s);return[x-dz*o,z+dx*o,Math.atan2(-dz,dx),dx,dz];},ok=(x,z,m=.15)=>plan.kerb(x,z)>m&&plan.kerb(x,z,1)>-.35&&geo.inside(x,z)<0;
    if(q.lp&&q.w<4.2){ // poles where the lamps are, and what hangs between them
      const L=q.lp;for(let i=0;i<L.length;i++){const p=L[i],[x,z,dx,dz]=p;if(p.s===undefined){let bs=1e9;for(let s=0;s<q.L;s+=4){const [e,f]=at(s),d=(e-x)**2+(f-z)**2;if(d<bs){bs=d;p.s=s;}}}if(p.s<a||p.s>=b)continue;const yaw=Math.atan2(dx,dz);P('pole'+(i%3),x,0,z,yaw);const n=L[i+1];const line=(o,y,r2,sag)=>{const X0=x-dz*o,Z0=z+dx*o,X1=n[0]-n[3]*o,Z1=n[1]+n[2]*o;let p=null;for(let k=0;k<=6;k++){const t=k/6,c=[X0+(X1-X0)*t,y-Math.sin(t*PI)*sag,Z0+(Z1-Z0)*t];if(p)W.push([...p,...c,r2]);p=c;}};
          if(n&&Math.hypot(n[0]-x,n[1]-z)<48){for(const o of [-.9,-.3,.3,.9])line(o,11.2,.012,.5);for(const o of [-.9,.3,.9])line(o,10.2,.013,.6);line(-.1,7.35,.036,.75);line(.12,7.1,.028,.95);line(.02,6.75,.046,.8);line(-.14,6.45,.022,1.1);}
          for(let k=0;k<4;k++){const s=(r()<.5?-1:1),o=rr(-10,10),y0=rr(6.4,8),y1=rr(4.8,8.2),X=x+dx*o-dz*s*(s*(q.w+.25)>0?1:1)*rr(1,q.w*2+1),Z=z+dz*o+dx*s*rr(1,q.w*2+1);let p=null;for(let i=0;i<=5;i++){const t=i/5,c=[x+(X-x)*t,y0+(y1-y0)*t-Math.sin(t*PI)*.4,z+(Z-z)*t];if(p)W.push([...p,...c,.014]);p=c;}}}}
    if(q.k>=3){for(const sd of [-1,1]){for(let s=a+1.3;s<b;s+=2.6){const i=Math.round(s/2.6),[x,z,ry]=side(s,(q.w+.28)*sd);if(!ok(x,z,.05)||q.X.some(c=>c[2]>=2&&Math.abs(c[0]-s)<c[1]+3))continue;const [x2,z2]=side(s,(q.w+.95)*sd),yaw=ry+(sd>0?PI:0);if(q.w>5&&i%5&&!(i%10===7))P('rail',x,0,z,yaw);else if(i%5===0&&q.w<=5)P('bollard',x,0,z);
          if(i%23===8)P('phone',x2,0,z2,yaw);if(i%31===12)P('bus',x2,0,z2,yaw);if(i%17===6)for(let k=0;k<4;k++){const [e,f]=side(s+k*.55,(q.w+1.05)*sd);if(ok(e,f))P('bike',e,0,f,yaw+rr(-.12,.12),1,pick(BIKES));}if(i%19===3)P('ubox',x2,0,z2,yaw);if(i%13===2)P('bin',x2,0,z2,yaw);if(i%7===4&&r()<.5)P('fallen',x2,0,z2,r()*6);if(r()<.05)P('drain',...((v)=>[v[0],.02,v[1]])(side(s,(q.w-.3)*sd)),ry);if(i%29===11)P(pick(['s_noentry','s_sp40','s_stop','s_park']),x,0,z,ry+PI/2*sd);}}}
    else for(let s=a+rr(0,6);s<b;s+=rr(3.5,9)){const sd=r()<.5?-1:1,[x,z,ry]=side(s,(q.w+rr(.15,.6))*sd),n=r();if(plan.kerb(x,z)<.4||geo.inside(x,z)>=0||plan.kerb(x,z,1)<.05)continue;if(n<.2)P('bike',x,0,z,ry+rr(-.2,.2)+PI/2*(r()<.3?1:0),1,pick(BIKES));else if(n<.28)P('bag',x,0,z,r()*6);else if(n<.36)P('crates',x,0,z,ry);else if(n<.42)P('cartons',x,0,z,r()*6);else if(n<.54)P('pot',x,0,z);else if(n<.6)P('bin',x,0,z);else if(n<.66)P('planter',x,0,z,ry);else if(n<.70)P(pick(['s_noentry','s_sp40','s_stop','s_park']),x,0,z,ry+PI/2);else if(n<.76)P(pick(['vend1','vend2','vend3']),x,0,z,ry+(sd>0?PI:0));else if(n<.80&&q.w>2.4){const [e,f]=side(s,(q.w-.95)*sd);if(plan.kerb(e,f)>2)P('xcar',e,0,f,ry+PI/2*sd,1,pick(CARS));}else if(n<.83)P('litter',x,0,z,r()*6);}
    if(r()<.8){const s=rr(a,b),[x,z]=side(s,rr(-.6,.6)*q.w);P('manhole',x,.004,z,r()*6);}}
  update(eye,dt){const e=this.last;if(this.job||this.want&&this.want.length||e.distanceToSquared(eye)>144){if(e.distanceToSquared(eye)>144){const v=this.vel||(this.vel=new T.Vector3());v.subVectors(eye,e);if(v.length()>120)v.set(0,0,0);e.copy(eye);const ax=eye.x+v.x*4,az=eye.z+v.z*4,R=this.reach,L=[];const alt=Math.max(0,eye.y-60);for(let i=Math.floor((eye.x-R-60)/CH);i<=(eye.x+R+60)/CH;i++)for(let j=Math.floor((eye.z-R-60)/CH);j<=(eye.z+R+60)/CH;j++){const k=i+'_'+j,x=(i+.5)*CH,z=(j+.5)*CH,d=Math.hypot(Math.min(Math.hypot(x-eye.x,z-eye.z),Math.hypot(x-ax,z-az)),alt);if(d<R&&!this.live.has(k)&&this.grid.has(k))L.push([d,k]);}L.sort((a,b)=>a[0]-b[0]);this.want=L.map(l=>l[1]);
          for(const [k,o] of this.live){const [i,j]=k.split('_').map(Number);if(Math.hypot((i+.5)*CH-eye.x,(j+.5)*CH-eye.z,alt)>R+160)this.kill(k,o);}}
      const t0=performance.now(),lim=window.__shot||!this.warm?1e9:2.2;while(performance.now()-t0<lim){if(!this.job){let k;while((k=this.want.shift())&&this.live.has(k));if(!k){this.warm=true;break;}this.job={k,g:this.build(k,this.grid.get(k))};}const s=this.job.g.next();if(s.done){s.value.a=this.warm?0:1;this.live.set(this.job.k,s.value);this.job=null;}}}
    this.tk=(this.tk||0)+1;if(this.tk%8===0||window.__shot)this.pool.update(eye,this.reach>300?.62:.42);}
  kill(k,o){for(const h of o.H)this.pool.drop(h);for(const m of o.m){this.scene.remove(m);for(const g of m.userData.lod||[m.geometry])g.dispose();if(m.name==='wires')m.material.dispose();}this.live.delete(k);}
  cull(f,opt){const c=this.last;for(const o of this.live.values()){const v=(!opt)&&f.intersectsBox(o.box),d=v?o.box.distanceToPoint(c):0;for(const m of o.m){m.visible=v;if(v&&m.userData.size)m.visible=d<230&&cut(m,Math.max(1,d*1.6))>0;}}}
}
