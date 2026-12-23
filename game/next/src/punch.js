// The weight of the fight: recoil, slow motion, exposure, pressure and hot air on the picture, what the city does when it is hit, and the news others draw.
//   G.kick(amount, dir)   dir 'gun', 'left', 'right' (which wing), 'up', or a world Vector3 the push comes along. Adds to a damped spring.
//   G.rec {p, y, r, z}    the spring now: pitch, yaw, roll in radians and metres of push back. Any camera adds it once per frame; pit cameras scale to taste.
//   G.on(name, fn)        kill(kind,x,y,z)  hit(kind,x,y,z)  combo(n)  close(kind)  hurt(bearing,big)  shot(weapon)  slow(on). G.emit sends.
//   G.set {shake, flash, slow}   the player's settings, kept in localStorage
import * as T from 'three';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,rnd=(a,b)=>a+Math.random()*(b-a),V=()=>new T.Vector3();
export function createPunch({S,G,fx,au,scene,world,TR,top,post}){
  // ---------- settings ----------
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,set=G.set={shake:calm?.25:1,flash:calm?.35:1,slow:calm?0:1};try{Object.assign(set,JSON.parse(localStorage.getItem('ont.feel')||'{}'));}catch(e){}
  const NAME={shake:['SHAKE',[[1,'FULL'],[.35,'LIGHT'],[0,'OFF']]],flash:['FLASHES',[[1,'FULL'],[.35,'SOFT']]],slow:['SLOW MOTION',[[1,'ON'],[0,'OFF']]]};
  const near=(L,v)=>L.reduce((b,q,i)=>Math.abs(q[0]-v)<Math.abs(L[b][0]-v)?i:b,0);{const at=document.getElementById('pzn');if(at)for(const k in NAME){const b=document.createElement('button'),[n,L]=NAME[k],show=()=>{b.textContent=n+' '+L[near(L,set[k])][1];};b.id='pz-'+k;b.onclick=()=>{set[k]=L[(near(L,set[k])+1)%L.length][0];show();try{localStorage.setItem('ont.feel',JSON.stringify(set));}catch(e){}};show();at.before(b);}}
  // ---------- news ----------
  const H={};G.on=(n,f)=>{(H[n]=H[n]||[]).push(f);return()=>{H[n]=H[n].filter(q=>q!==f);};};G.emit=(n,a,b,c,d)=>{const l=H[n];if(l)for(let i=0;i<l.length;i++)l[i](a,b,c,d);};
  // ---------- recoil: one damped spring for every camera ----------
  const R=G.rec={p:0,y:0,r:0,z:0},v={p:0,y:0,r:0,z:0};
  G.kick=(a,dir='gun')=>{a*=set.shake;if(!a)return;if(dir==='gun'){v.p+=a*(.10+Math.random()*.05);v.y+=a*rnd(-.075,.075);v.r+=a*rnd(-.09,.09);v.z+=a*1.5;}else if(dir==='left'||dir==='right'){const s=dir==='left'?1:-1;v.p+=a*.16;v.y+=s*a*.20;v.r+=s*a*.34;v.z+=a*2.4;}else if(dir==='up'){v.p+=a*.3;v.z+=a*1.2;}
    else{const c=Math.cos(S.yaw),n=Math.sin(S.yaw),x=dir.x*c-dir.z*n,z=dir.x*n+dir.z*c;v.r-=x*a*.55;v.y-=x*a*.14;v.z+=z*a*3.4;v.p+=(z*.32+dir.y*.25)*a;}};
  const spring=dt=>{const n=Math.max(1,Math.ceil(dt*120)),h=Math.min(.05,dt)/n;for(let i=0;i<n;i++)for(const k in R){v[k]+=(-R[k]*(k==='z'?210:300)-v[k]*(k==='z'?17:20))*h;R[k]+=v[k]*h;}};
  // ---------- slow motion: rarely, and it snaps back ----------
  let slT=0,slK=1,slL=-99,real=0;const slow=(k,d,gap=13)=>{if(!set.slow||real-slL<gap||G.mode!=='play')return false;slL=real;slT=d;slK=k;G.emit('slow',true);return true;};
  // ---------- exposure, rings of pressure, hot air ----------
  let ex=0;const RG=[0,1].map(()=>({p:V(),t:9,d:.5,s:1})),HA=[0,1].map(()=>({p:V(),r:0,t:0}));let rg=0,ha=0;
  const ring=(p,s)=>{const r=RG[rg=(rg+1)%2];r.p.copy(p);r.t=0;r.s=s;r.d=.34+s*.012;},heat=(p,r,t)=>{const h=HA[ha=(ha+1)%2];h.p.copy(p);h.r=r;h.t=t;};
  const d0=V(),blast=(p,z,d)=>{const k=clamp(1-d/(60+z*13),0,1);ex=Math.min(.85,ex+k*k*z*.055*set.flash);if(z>=7&&d<260&&d>4)ring(p,z);if(z>=5)heat(p.clone?d0.copy(p).setY(p.y+z*.4):p,z*.9,z>9?3.4:1.6);if(k>0&&d>.1){d0.subVectors(S.p,p).multiplyScalar(1/d);G.kick(k*k*Math.min(2.6,z*.16),d0);S.shake=Math.max(S.shake,Math.min(.75,k*z*.05));}};
  const pv=V(),proj=(cam,p)=>{pv.copy(p).applyMatrix4(cam.matrixWorldInverse);const z=-pv.z;if(z<1)return 0;pv.applyMatrix4(cam.projectionMatrix);return z;};
  // called on the final camera
  const picture=(cam,dt)=>{const u=post&&post.mG&&post.mG.uniforms;if(!u||!u.hz)return;u.ex.value=1+ex*.55;u.bK.value=.52+ex*.42;u.tm.value=(u.tm.value+dt)%600;const f=1/Math.tan(cam.fov*Math.PI/360)*.5;let i=0;
    for(const r of RG){const h=u.hz.value[i++];h.w=0;if(r.t>r.d)continue;r.t+=dt;const q=r.t/r.d,z=proj(cam,r.p);if(!z)continue;h.set(pv.x*.5+.5,pv.y*.5+.5,Math.max(.004,r.s*4.2*(1-Math.pow(1-q,2.2))*f/z),.030*(1-q)*(1-q)*Math.min(1,r.s*4/z)*Math.max(.3,set.flash));}
    for(const r of HA){const h=u.hz.value[i++];h.w=0;if(r.t<=0)continue;r.t-=dt;const z=proj(cam,r.p);if(!z||z>170)continue;h.set(pv.x*.5+.5,pv.y*.5+.5,-Math.min(.5,r.r*f/z),.0021*Math.min(1,r.t));}};
  // ---------- the city takes it: signs, tanks, cables, parked cars. Found by name in whatever district was built ----------
  const CS=20,cell=(x,z)=>(Math.floor(x/CS)+64)*128+Math.floor(z/CS)+64,M=new Map(),put=(o,x,z)=>{const k=cell(x,z);(M.get(k)||M.set(k,[]).get(k)).push(o);},around=(x,z,r,f)=>{for(let i=Math.floor((x-r)/CS);i<=Math.floor((x+r)/CS);i++)for(let j=Math.floor((z-r)/CS);j<=Math.floor((z+r)/CS);j++){const l=M.get((i+64)*128+j+64);if(l)for(let k=0;k<l.length;k++)f(l[k]);}};
  let ready=false;const index=()=>{ready=true;const m=new T.Matrix4();scene.traverse(o=>{if(!o.isInstancedMesh||o.name!=='signs'||!o.geometry.attributes.aK)return;const a=o.instanceMatrix.array,K=o.geometry.attributes.aK.array;for(let i=0;i<o.count;i++){const j=i*16,x=a[j+12],z=a[j+14];if(Math.abs(x)>470||Math.abs(z)>470||K[i*2]<.3)continue;const h=Math.hypot(a[j+4],a[j+5],a[j+6]),w=Math.max(Math.hypot(a[j],a[j+1],a[j+2]),Math.hypot(a[j+8],a[j+9],a[j+10]));if(h<.8||a[j+13]<2.6)continue;put({k:'sign',m:o,i,x,y:a[j+13]+(o.geometry.boundingBox&&o.geometry.boundingBox.min.y>-.1?h/2:0),z,h,w,hp:3,k0:K[i*2],f0:K[i*2+1],t:0,fall:0},x,z);}});
    const P=world&&world.props;if(P&&P.L&&P.B)P.L.forEach((l,i)=>{const n=l[0];if((n==='wtank'||n==='ptank')&&l[2]>4)put({k:'tank',P,i,x:l[1],y:l[2]+1.4,z:l[3],ry:l[4],s:typeof l[5]==='number'?l[5]:1,hp:3,t:0},l[1],l[3]);else if(/^pole/.test(n))put({k:'pole',x:l[1],y:l[2]+10.6,z:l[3],hp:1,t:0},l[1],l[3]);});for(const c of TR.parked||[])if(c.k!=='bike')put({k:'car',c,x:c.X,y:1,z:c.Z,t:0},c.X,c.Z);};
  const live=[],wake=o=>{if(!live.includes(o))live.push(o);},glow=(o,k,f)=>{const a=o.m.geometry.attributes.aK;a.array[o.i*2]=k;a.array[o.i*2+1]=f;a.needsUpdate=true;};
  const m4=new T.Matrix4(),m5=new T.Matrix4(),q4=new T.Quaternion(),e4=new T.Euler(),p4=V(),s4=V();
  const hitSign=(o,d,nx,nz)=>{if(o.hp<=0)return;o.hp-=d;au.from(o).zap();if(o.hp>0){glow(o,o.k0,.99);o.t=rnd(1.5,4);wake(o);return;}glow(o,.02,0);fx.impact('neon',o.x+nx*.4,o.y,o.z+nz*.4,nx,0,nz,1.6);au.from(o).glass();o.t=0;if(o.w<4&&o.h>1.6&&Math.random()<.6){o.fall=.001;o.vy=0;o.dy=0;o.a=0;o.va=rnd(.3,.8)*(Math.random()<.5?-1:1);if(!o.m0)o.m0=new T.Matrix4().fromArray(o.m.instanceMatrix.array,o.i*16);}wake(o);};
  const burst=(o,nx,nz)=>{if(o.hp<=0)return;o.hp=0;o.t=5.5;o.nx=nx||rnd(-1,1);o.nz=nz||rnd(-1,1);wake(o);au.from(o).splash();fx.impact('metal',o.x+o.nx,o.y,o.z+o.nz,o.nx,0,o.nz,1);for(let i=0;i<10;i++)fx.gush(o.x+rnd(-1,1),o.y+rnd(-.8,.8),o.z+rnd(-1,1),rnd(-1,1),rnd(-1,1),1.4);
    o.P.B.setMatrixAt(o.i,m4.compose(p4.set(o.x,o.y-1.75,o.z),q4.setFromEuler(e4.set(.24*o.nz,o.ry,-.24*o.nx)),s4.setScalar(o.s)));};
  // one round of the gun that ends at p: true when it met something of the city's own
  const round=(p)=>{if(!ready)index();let b=null,q=4;around(p.x,p.z,3,o=>{if(o.k==='car'||o.k==='pole')return;const d=Math.max(0,Math.abs(p.y-o.y)-(o.h||2)/2)+Math.hypot(o.x-p.x,o.z-p.z)-(o.k==='tank'?1.1:Math.min(1.4,o.w*.45));if(d<.9&&d<q&&(o.k==='tank'||o.hp>0)){q=d;b=o;}});if(!b)return false;const dx=S.p.x-b.x,dz=S.p.z-b.z,l=Math.hypot(dx,dz)||1;
    if(b.k==='sign'){fx.impact('neon',p.x+dx/l*.3,p.y,p.z+dz/l*.3,dx/l,0,dz/l,.55);hitSign(b,1,dx/l,dz/l);return true;}if(b.hp>0){b.hp--;fx.impact('metal',p.x,p.y,p.z,dx/l,0,dz/l,.7);fx.impact('water',p.x,p.y,p.z,dx/l,0,dz/l,.6);if(b.hp<=0)burst(b,dx/l,dz/l);b.t=Math.max(b.t,3);b.nx=dx/l;b.nz=dz/l;wake(b);}else fx.impact('water',p.x,p.y,p.z,dx/l,0,dz/l,1);return true;};
  let alarms=0;const hit=(p,z)=>{if(!ready)index();let n=0;around(p.x,p.z,8+z*3,o=>{const d=Math.hypot(o.x-p.x,o.y-p.y,o.z-p.z);if(o.k==='car'){if(d<z*3.4&&!o.t&&alarms<7){o.t=rnd(7,12);o.was=o.c.on;alarms++;wake(o);}}else if(o.k==='sign'){if(o.hp<=0)return;const l=d||1;if(d<z*.72)hitSign(o,9,(p.x-o.x)/l,(p.z-o.z)/l);else if(d<z*3&&n++<26){glow(o,o.k0,.99);o.t=rnd(.5,2.8);wake(o);}}else if(o.k==='tank'){if(d<z*.8+1.5)burst(o,(p.x-o.x)/(d||1),(p.z-o.z)/(d||1));}else if(o.k==='pole'&&d<z*1.7+3){o.t=rnd(1.2,3);wake(o);}});};
  const city=dt=>{let ch=false;for(let i=live.length;i--;){const o=live[i];o.t-=dt;
      if(o.k==='sign'){if(o.hp>0){if(o.t<=0){glow(o,o.k0,o.f0);live.splice(i,1);}else if(Math.random()<dt*2)fx.arc(o.x,o.y,o.z,.5);continue;}if(!o.fall){if(Math.random()<dt*1.6)fx.arc(o.x,o.y,o.z,.5);if(o.t<-4)live.splice(i,1);continue;}
        // hangs by one bracket, swings, then lets go
        o.fall+=dt;o.va+=(-Math.sin(o.a-.5*Math.sign(o.va||1))*9-o.va*.8)*dt;o.a+=o.va*dt;if(o.fall>1.1){o.vy-=13*dt;o.dy+=o.vy*dt;}if(o.fall<1.3&&Math.random()<dt*14)fx.arc(o.x,o.y+o.h/2,o.z,.45);const a=o.m.instanceMatrix.array,y=o.y+o.dy,gr=fx.roof(o.x,o.z)<o.y-o.h?fx.roof(o.x,o.z):0;if(y-o.h/2<gr+.1){fx.impact('neon',o.x,gr+.6,o.z,0,1,0,2);fx.impact('glass',o.x,gr+.6,o.z,0,1,0,1.2);au.from(o).glass();au.from(o).metal();for(let k=0;k<11;k++)a[o.i*16+k]=0;o.m.instanceMatrix.needsUpdate=true;live.splice(i,1);continue;}
        m4.makeTranslation(-o.x,-(o.y+o.h/2),-o.z);m5.makeRotationAxis(p4.set(o.m0.elements[8],0,o.m0.elements[10]).normalize(),o.a);m4.premultiply(m5);m5.makeTranslation(o.x,o.y+o.h/2+o.dy,o.z);m4.premultiply(m5).multiply(o.m0);m4.toArray(a,o.i*16);o.m.instanceMatrix.needsUpdate=true;}
      else if(o.k==='tank'){if(o.t<=0){live.splice(i,1);continue;}o.g=(o.g||0)+dt*(o.hp>0?14:34);while(o.g>1){o.g-=1;fx.gush(o.x+o.nx*1.05,o.y+(o.hp>0?0:-.3),o.z+o.nz*1.05,o.nx,o.nz,.35+.65*Math.min(1,o.t/3));}}
      else if(o.k==='pole'){if(Math.random()<dt*7){fx.arc(o.x+rnd(-.8,.8),o.y,o.z+rnd(-.8,.8),1);if(Math.random()<.4)au.from(o).zap();}if(o.t<=0)live.splice(i,1);}
      else{const c=o.c;ch=true;c.ind=(o.t*1.5%1)<.5?1:2;c.on=true;au.from(o).carAlarm();if(o.t<=0){c.ind=0;c.on=o.was;o.t=0;alarms--;live.splice(i,1);}}}};
  // ---------- combo: kills close together. Close calls pay ----------
  let cb=0,cbT=0,clT=-9;const kill=(kind,p,score)=>{cb=cbT>0?cb+1:1;cbT=10;G.combo=cb;au.kill();G.emit('kill',kind,p.x,p.y,p.z);if(cb>1){G.emit('combo',cb);au.combo(cb);return Math.min(5,cb-1)*150;}return 0;},close=kind=>{if(real-clT<4)return 0;clT=real;G.emit('close',kind);return kind==='missile'?250:60;};
  // ---------- where it came from: the side of the frame burns ----------
  const dv=document.createElement('div');dv.style.cssText='position:absolute;left:50%;top:50%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;opacity:0;pointer-events:none;background:radial-gradient(34% 24% at 50% 17%,rgba(232,57,29,.95),rgba(180,30,8,.45) 45%,transparent 100%)';document.getElementById('hud').prepend(dv);let dvK=0,dvS='';
  const from=(b,big)=>{dvK=Math.min(1,dvK+(big?.95:.5));dv.style.transform='rotate('+b.toFixed(2)+'rad)';G.emit('hurt',b,big);};
  let lt=0;return{blast,slow,ring,heat,picture,round,hit,kill,close,from,index:()=>ready||index(),signNear:(p,r)=>{if(!ready)index();let b=null,q=1e9;around(p.x,p.z,60,o=>{if(o.k!=='sign'||o.hp<=0||o.h<3||o.w>3||o.y<p.y-6||o.y>p.y+12)return;const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<q){q=d;b=o;}});return b;},
    update(dt){const rd=dt/(S.tm||1);real+=rd;lt+=rd;if(slT>0){slT-=rd;if(slT<=0)G.emit('slow',false);}const t=slT>0?slK:1,tm=S.tm||1;S.tm=t<tm?tm+(t-tm)*Math.min(1,rd*26):Math.min(1,tm+(t-tm)*Math.min(1,rd*8)+rd*.12);if(S.tm>.995)S.tm=1;
      spring(dt);ex=ex*Math.exp(-rd*5.5);if(ex<.002)ex=0;S.shake=Math.min(S.shake,Math.max(.0001,set.shake));if(cbT>0){cbT-=dt;if(cbT<=0)cb=G.combo=0;}city(dt);dvK=Math.max(0,dvK-rd*1.7);const o=(dvK*(.4+.6*set.flash)).toFixed(2);if(o!==dvS){dvS=o;dv.style.opacity=o;}},
    reset(){ex=0;slT=0;S.tm=1;dvK=0;for(const k in R)R[k]=v[k]=0;}};}
