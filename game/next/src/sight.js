// The sight: everything that has to do with aiming, the same in all three views. One batch of strokes (visor.js) on the finished picture, sharp at any size and bright enough to bloom.
// Its roots are the symbols of the AH-64: the gapped cross of the line of sight, the rocket steering beam, the missile box that is broken while it searches and closed when it may fire.
// One family of colours: green is ours, vermilion is theirs, amber is the task, a warm white flash is a hit. Nothing fades in: things slam, snap and kick.
//   createSight(scene,{S,I,au,H,hud})  ->  draw(cam,dt,G) once a frame after the camera is final; off() in every other mode
import * as T from 'three';import {createVisor} from './visor.js';
const TAU=6.28319,cl=(x,a,b)=>x<a?a:x>b?b:x,back=k=>{k=cl(k,0,1)-1;return 1+2.7*k*k*k+1.7*k*k;},RAD=Math.PI/180;
const SPEED=[0,460,155,128,200,60];
export function createSight(scene,{S,I,au,H,hud}){
  const v=createVisor(false,1100),m=v.mesh;m.name='sight';m.renderOrder=86;v.case.renderOrder=85;scene.add(m);m.visible=false;v.gc.set(0,0,99,1);
  const own=(a=1)=>v.rgb(.10,1.12,.34,a),foe=(a=1)=>v.rgb(1.75,.105,.03,a),task=(a=1)=>v.rgb(1.5,.58,.03,a),hot=(a=1)=>v.rgb(3,2.7,2,a);
  const w=new T.Vector3(),w2=new T.Vector3(),bp=new T.Vector3(),P={x:0,y:0,b:false,z:1};let f=600,tt=0;
  const proj=(cam,p)=>{w.copy(p).applyMatrix4(cam.matrixWorldInverse);P.b=w.z>-.5;P.z=Math.max(.5,-w.z);P.x=w.x*f/P.z;P.y=-w.y*f/P.z;return P;};
  // state: every value that moves has a cause
  let sel=null,age=0,shut=0,lk0=0,lead=0,snapT=1,gh0=0,rk0=0,hf0=0,nl0=0,fw0=0,wp0=0,swT=1,kick=0,kx=0,ky=0,kvx=0,kvy=0,open=0,hit=0,hit0=0,kill=0,hp0=0,yaw0=0,yr=0,beam=0,bv=0,sync=0,skx=0,sky=0;const kp=new T.Vector3(),sp=new T.Vector3();
  // splinters: a hit knocks them off the brackets, a kill breaks the brackets to pieces
  const SH=Array.from({length:44},()=>({t:0,n:1,x:0,y:0,u:0,v:0,a:0,s:0,l:0,w:2,h:false}));let shi=0,gain=0,sc0=0,tr0=30;const shard=(x,y,a,u,l,w,n,h)=>{const o=SH[shi=(shi+1)%44];o.x=x;o.y=y;o.u=Math.cos(a)*u;o.v=Math.sin(a)*u;o.a=Math.random()*6.3;o.s=(Math.random()-.5)*22;o.l=l;o.w=w;o.t=o.n=n;o.h=h;};
  const FLY=Array.from({length:4},()=>({t:0,n:1,hf:false}));const fly=(t,hf)=>{let b=FLY[0];for(const q of FLY)if(q.t<b.t)b=q;b.t=b.n=t;b.hf=hf;};
  const dec=(d,x,y,h,u)=>{const n=Math.floor(d);let e=v.num(n,x,y,h,0);v.text('.',e,y,h);e+=h*.30*v.k;e=v.num(Math.floor(d*10)%10,e,y,h,0);if(u)v.text(u,e+3,y,h*.8);return e;};
  const box=(x,y,r,l,t)=>v.corners(x,y,r,r*l,t),dash=(x,y,r,t,k)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){const a=-1+((j+k)%4)*.5,b=Math.min(1,a+.26),c=i&1?1:-1;if(i<2)v.line(x+a*r,y+c*r,x+b*r,y+c*r,t);else v.line(x+c*r,y+a*r,x+c*r,y+b*r,t);}};
  const cross=(x,y,o,l,t)=>{v.line(x-o-l,y,x-o,y,t);v.line(x+o,y,x+o+l,y,t);v.line(x,y-o-l,x,y-o,t);v.line(x,y+o,x,y+o+l,t);};
  function draw(cam,dt,G){tt+=dt;m.visible=true;const fp=S.seat>0,tan=Math.tan(cam.fov*RAD/2);f=360/tan;v.k=document.body.classList.contains('touch')?1.35:1;v.begin(cam.aspect);v.free(true);
    const wp=I.wep||G.wp||1,armed=!(window.G3&&window.G3.pit&&fp&&window.G3.pit.st.armed===false),e=G.sel&&G.sel.hp>0&&!G.sel.gone?G.sel:null,q=Math.min(dt,.05);
    // ---------- what happened since the last picture ----------
    if(e!==sel){if(sel&&sel.hp<=0){kill=1;hit=0;kp.copy(sel.p);gain=Math.max(0,G.score-sc0);proj(cam,kp);if(!P.b){for(let i=0;i<4;i++){const i1=i&1?1:-1,j1=i&2?1:-1,a=Math.atan2(j1,i1);for(let k=0;k<2;k++)shard(P.x+i1*tr0,P.y+j1*tr0,a+(k-.5)*.7,230+Math.random()*160,tr0*.36,4.2,.62,false);}for(let i=0;i<12;i++)shard(P.x,P.y,Math.random()*TAU,150+Math.random()*420,5+Math.random()*9,2.6,.3+Math.random()*.35,true);}}if(e){age=0;snapT=1;lead=0;shut=0;au.tick();}sel=e;hp0=e?e.hp:0;lk0=0;}age+=dt;shut=Math.min(1,shut+dt/.17);
    if(e){if(e.hp<hp0-.4){hit=1;const n=hp0-e.hp>30?9:3;proj(cam,e.p);if(!P.b)for(let i=0;i<n;i++){const a=Math.random()*TAU;shard(P.x+Math.cos(a)*tr0,P.y+Math.sin(a)*tr0,a,120+Math.random()*200,4+Math.random()*7,2.4,.22+Math.random()*.2,i%3===0);}}hp0=e.hp;}sc0=G.score;if(G.hitT>hit0+.01)hit=1;hit0=G.hitT;
    const pushed=(a,x)=>{kick=Math.min(1.5,kick+a);kvx+=x*a*150;kvy-=a*170;};
    if((G.gh||0)>gh0+.012)pushed(.30,(Math.random()-.5)*1.6);gh0=G.gh||0;if(G.rk<rk0){pushed(.8,G.rk&1?1:-1);fly(e?e.d/150+.2:1.5,false);}rk0=G.rk;if(G.hf<hf0){pushed(1.1,G.hf&1?1:-1);fly(e?e.d/125+.6:2.5,true);}hf0=G.hf;if(G.nl<nl0){pushed(1,0);fly(e?e.d/190+.1:1.1,false);}nl0=G.nl;if(G.fw<fw0){pushed(1.2,0);fly(1.05,false);}fw0=G.fw;
    if(wp!==wp0){wp0=wp;swT=0;}swT=Math.min(1,swT+dt/.16);
    kick*=Math.exp(-8*dt);kvx+=(-kx*420-kvx*24)*q;kvy+=(-ky*420-kvy*24)*q;kx+=kvx*q;ky+=kvy*q;hit=Math.max(0,hit-dt*4.6);kill=Math.max(0,kill-dt*1.45);
    let dy=S.yaw-yaw0;yaw0=S.yaw;if(dy>3)dy-=TAU;if(dy<-3)dy+=TAU;yr+=(dy/Math.max(.004,dt)-yr)*Math.min(1,dt*9);const mv=Math.min(1,Math.hypot(S.v||0,S.vx||0)/42*.55+Math.abs(yr)*.6+Math.abs(S.vy||0)/16*.4);open+=(mv-open)*Math.min(1,dt*6);
    const breath=1+.9*Math.sin(tt*1.7)+.4*Math.sin(tt*2.9);
    // ---------- the others: a hard caret on each, heavier when it aims ----------
    const cy=fp?0:-8,Rr=fp?204:214,warn=wp===3?166:122;let nb=0;for(let i=0;i<G.foes.length;i++){const o=G.foes[i];if(o.hp<=0||o.gone||o.leave||o.k==='van'&&o.hold)continue;const am=o.st==='aim'||o.st==='fire',bl=tt*9%1<.62;proj(cam,o.p);const x=P.x,y=P.y,on=!P.b&&Math.abs(x)<v.W-14&&Math.abs(y)<346;
      if(on){if(o===e||o.d>340)continue;if(S.seat===2&&y>96&&Math.abs(x)>230)continue;const r=cl((o.size||9)*f/Math.max(6,o.d)*.36,11,64),s=am?11:7.5,a=am?1:cl(1.25-o.d/340,.45,1);foe(a);
        v.line(x-s,y-r-8-s,x,y-r-8,am?4.2:2.8);v.line(x+s,y-r-8-s,x,y-r-8,am?4.2:2.8);if(am){if(bl){box(x,y,r+5,.5,3.4);v.line(x-s,y-r-17-s,x,y-r-17,3);v.line(x+s,y-r-17-s,x,y-r-17,3);}v.num(o.d,x+r+11,y-r+4,16,0);}else if(o.d<200)v.num(o.d,x+s+7,y-r-13,15,0);}
      else if(o.d<270&&nb<6){nb++;const b=G.bearing(o),n=cl(1.15-o.d/270,.15,1),h=am?1:n*.7,s=Math.sin(b),c=-Math.cos(b),r=Rr+(am?6*Math.sin(tt*20):0),wd=.07+.13*h;if(am&&!bl)foe(.45);else foe(.55+.45*h);
        // a piece of rim that thickens with the danger, and a blade that points the way
        v.arc(0,cy,r,b-wd,b+wd,2.4+5*h,6);const k=17+17*h,z=r+9+k;v.blade(s*z,cy+c*z,s,c,k,8+8*h);if(h>.45)v.num(o.d,s*(z+22),cy+c*(z+15),16,.5);}}
    // ---------- a missile on its way to you: four jaws that close as it comes ----------
    if(G.msl!==undefined&&G.msl<150){const k=G.msl/150,r=64+150*k,a=tt*2.4;foe(tt*(5+9*(1-k))%1<.7?1:.35);for(let i=0;i<4;i++)v.arc(0,cy,r,a+i*TAU/4-.34,a+i*TAU/4+.34,5+5*(1-k),6);foe(1);v.text('MISSILE',-8,cy+warn,22,1);v.num(G.msl,2,cy+warn,22,0);if(G.fl>=1){own(1);v.text(fp?'FLARES':'G  FLARES',0,cy+147,16,.5);}}
    else{let o=null;for(const z of G.foes)if(z.hp>0&&!z.gone&&!z.leave&&(z.st==='aim'||z.st==='fire')&&z.d<330){o=z;break;}if(o&&tt*6%2<1.5){foe(1);v.text(G.bearing(o)>0?'BREAK LEFT':'BREAK RIGHT',0,cy+warn,20,.5);}}
    // ---------- the one in the sight ----------
    let tx=0,ty=0,tr=0,seen=false;const lock=G.lock||0;if(e){proj(cam,e.p);tx=P.x;ty=P.y;seen=!P.b;tr=cl((e.size||9)*f/Math.max(6,e.d)*.36,17,92);tr0=tr;
      if(seen){const s=1+(1-back(shut))*1.9,done=wp===3&&lock>=1;if(done&&lk0<1)sync=1;sync=Math.max(0,sync-dt*4);const am=e.st==='aim'||e.st==='fire',g=tr*s+sync*sync*16+(hit>.6?3:0);if(!am||tt*9%1<.7)foe(1);else foe(.5);box(tx,ty,g,.36,done||am?4:3);if(shut<1||sync>0){const k=shut<1?1-shut:sync,o=g*1.16,l=g*(.25+1.1*k);for(let i=0;i<4;i++){const a=i&1?1:-1,b=i&2?1:-1;v.line(tx+a*o,ty+b*o,tx+a*(o+l),ty+b*(o+l),1.4+3*k);}}
        // what is left of him: a bar cut in ten, the last hit still white on it
        const n=10,bw=Math.max(44,g*2),p=e.hp/(e.max||e.hp),by=ty+g+9;for(let i=0;i<n;i++){const a=i/n<p;if(!a)foe(.28);else if(hit>.5&&(i+1)/n>=p)hot(1);else foe(1);const c=bw/n;v.line(tx-bw/2+i*c+1.4,by,tx-bw/2+(i+1)*c-1.4,by,a?5:2);}
        foe(1);if(e.name&&(e.boss||e.k==='part'))v.text(e.name.toUpperCase(),tx,ty-g-15,16,.5);own(1);const ex=tx+g+10+(wp===3?15:0);let z=v.num(e.d,ex,ty-g+9,18,0);v.text('M',z+4,ty-g+10,15);dec(e.d/SPEED[wp]+(wp===3?.5:0),ex,ty-g+31,16,'S');}}
    // ---------- the cross and the weapon behind it ----------
    if(!G.noRet){proj(cam,G.aim);if(!P.b){const x=P.x+kx,y=P.y+ky,al=armed?1:.42,z=1+(1-back(swT))*.8,spr=(e?.011:.006)*f*.72;own(al);
      if(wp===1){// gun: the gap is the true spread; heat runs round under it
        const o=(spr+3+open*7+breath+kick*15)*z,l=15+kick*5;cross(x,y,o,l,2.8);v.line(x-1.6,y,x+1.6,y,3.2);const h=cl(G.gh||0,0,1),r=(o+l)*.5+26;if(h>.02||G.over){const n=14;for(let i=0;i<n;i++){const a=Math.PI*(1.36-i/n*.72),on=i/n<h;if(G.over){if(tt*8%1<.55)foe(1);else foe(.35);}else if(!on)own(.25);else if(i/n>.68)foe(1);else own(1);v.arc(x,y,r,a-.062,a+.062,on?5:2,1);}if(G.over){foe(1);v.text('TOO HOT',x,y+r+17,17,.5);}}
        // where he will be: the mark hunts, finds him, snaps shut
        if(e&&e.v&&seen){lead=Math.min(1,lead+dt/.42);const t=e.d/460,j=(1-lead)*(1-lead);bp.copy(e.p).addScaledVector(e.v,t);proj(cam,bp);const ax=P.x+Math.sin(age*31)*46*j,ay=P.y+Math.cos(age*23)*34*j,near=Math.hypot(ax-x+kx,ay-y+ky)<8&&lead>=1;if(near&&snapT>=1&&snapT<2){snapT=2;au.lockBeep();}if(!near&&snapT>=2&&Math.hypot(ax-x,ay-y)>26)snapT=1;if(snapT>=2)snapT=Math.min(3,snapT+dt*6);const s=snapT>=2?7+(3-snapT)*9:9+j*8;own(1);if(snapT>=2){v.line(ax,ay-s,ax+s,ay,2.8);v.line(ax+s,ay,ax,ay+s,2.8);v.line(ax,ay+s,ax-s,ay,2.8);v.line(ax-s,ay,ax,ay-s,2.8);}else for(let i=0;i<4;i++)v.arc(ax,ay,s,i*TAU/4+tt*5-.4,i*TAU/4+tt*5+.4,2.6,3);const L=Math.hypot(ax-tx,ay-ty);if(L>tr+10){own(.6);v.line(tx+(ax-tx)*tr/L,ty+(ay-ty)*tr/L,ax-(ax-tx)*s/L,ay-(ay-ty)*s/L,1.8);}}}
      else if(wp===2){// rockets: the steering beam. It leans to the side you must turn to; in line it stands on the cross and closes
        const b=e?G.bearing(e):0,ok=e&&Math.abs(b)<.075&&e.d<250,to=ok?0:cl(b*170-yr*16,-58,58);bv+=((to-beam)*260-bv*22)*q;beam+=bv*q;const h=(31+breath+kick*9)*z,wd=17,X=x+beam;own(al);cross(x,y,7,8,2.6);if(ok){v.line(X-wd,y-h,X+wd,y-h,3.4);v.line(X-wd,y+h,X+wd,y+h,3.4);v.line(X,y-h,X,y-18,2.8);v.line(X,y+18,X,y+h,2.8);}else{for(const s of [-1,1]){v.line(X-wd,y+s*h,X-5,y+s*h,2.8);v.line(X+5,y+s*h,X+wd,y+s*h,2.8);v.line(X,y+s*h,X,y+s*(h-5),2.4);v.line(X,y+s*(h-9),X,y+s*(h-13),2.4);}}
        const n=G.salvo?G.salvo:Math.min(4,G.rk);for(let i=0;i<4;i++){const yy=y-13.5+i*9;own(i<n?1:.25);v.line(x-38,yy,x-(i<n?50:46),yy,i<n?4.6:2);}}
      else if(wp===3){// missile: a ring you hold him in, and a box that leaves its middle, hunts, and slams shut on him
        const r=126+breath,R=fp?0:cy;own(.8);for(let i=0;i<4;i++)v.arc(0,R,r,i*TAU/4+.16,(i+1)*TAU/4-.16,2,16);for(let i=0;i<4;i++){const a=i*TAU/4,s=Math.sin(a),c=-Math.cos(a);v.line(s*(r-8),R+c*(r-8),s*(r+8),R+c*(r+8),2.8);}if(lock>0){own(1);v.arc(0,R,r+9,-Math.PI/2-lock*Math.PI,-Math.PI/2+lock*Math.PI,lock>=1?6:4.6,Math.max(2,60*lock|0));}
        if(e&&seen){const k=1-(1-lock)**3,j=(1-lock)*(1-lock)*30,jx=Math.sin(tt*13)*j+Math.sin(tt*29)*j*.4,jy=Math.cos(tt*17)*j;skx=tx*k+jx;sky=R+(ty-R)*k+jy;if(lock>=1){const s=tr+11+sync*sync*34,on=tt*6%1<.8;own(on?1:.55);v.line(tx-s,ty-s,tx+s,ty-s,4);v.line(tx+s,ty-s,tx+s,ty+s,4);v.line(tx+s,ty+s,tx-s,ty+s,4);v.line(tx-s,ty+s,tx-s,ty-s,4);own(1);v.text('LOCK',tx-s-9,ty,20,1);}else{own(1);dash(skx,sky,(tr+14)*(1.7-.7*k),2.8,(tt*5|0)%2*.5);own(.7);cross(skx,sky,3,6,2);}}else{skx*=Math.exp(-6*dt);sky+=(R-sky)*Math.min(1,dt*6);own(.75);dash(skx,sky,34,2.4,0);}
        if(lock<1){own(al);cross(x,y,6,7,2.4);}}
      else if(wp===4){// nails: the true width of the cone where it bursts, as a ring of nails that point in
        const d=Math.max(12,e?e.d:120),r=cl(17*f/d,30,140)*z+kick*16,n=16;own(al);v.line(x-1.6,y,x+1.6,y,3.4);for(let i=0;i<n;i++){const a=(i+.5)/n*TAU+yr*.06,s=Math.sin(a),c=-Math.cos(a),k=i&1?.80:.68;v.line(x+s*r*k,y+c*r*k,x+s*r,y+c*r,3);v.line(x+s*r-c*5,y+c*r+s*5,x+s*r+c*5,y+c*r-s*5,3.4);}if(e&&seen&&Math.hypot(tx-x,ty-y)<r){own(1);v.arc(x,y,r+8,-.5,.5,3.4,5);v.arc(x,y,r+8,Math.PI-.5,Math.PI+.5,3.4,5);}}
      else{// fireworks: the way the shell climbs, and the flower where it will open
        bp.set(-Math.sin(S.yaw)*.8,.75,-Math.cos(S.yaw)*.8).normalize().multiplyScalar(62);bp.x+=-Math.sin(S.yaw)*(S.v||0)*.5;bp.z+=-Math.cos(S.yaw)*(S.v||0)*.5;w2.set(0,-.75,-1.2).applyMatrix4(H.g.matrixWorld);sp.copy(w2);own(al);let px=0,py=0,ok=false;for(let i=1;i<=9;i++){const t=i/9*1.05;w2.copy(sp).addScaledVector(bp,t);w2.y-=3.5*t*t;proj(cam,w2);if(P.b)continue;if(ok&&i>2){const k=.42;v.line(px+(P.x-px)*(1-k)*.5,py+(P.y-py)*(1-k)*.5,px+(P.x-px)*(1+k)*.5,py+(P.y-py)*(1+k)*.5,2.8);}px=P.x;py=P.y;ok=true;}
        if(ok){const X=px,Y=Math.max(fp?-126:-196,py),r=(40+breath*1.5)*z+kick*20,n=12;for(let i=0;i<n;i++){const a=i/n*TAU+tt*.25,s=Math.sin(a),c=Math.cos(a),o=i&1?.72:1;v.line(X+s*13,Y+c*13,X+s*r*o,Y+c*r*o,2.4);v.arc(X+s*(r*o+6),Y+c*(r*o+6),2.4,0,TAU,2,6);}v.arc(X,Y,6,0,TAU,2.8,12);if(py<(fp?-126:-196)){v.line(X-8,Y-r-14,X,Y-r-22,3);v.line(X+8,Y-r-14,X,Y-r-22,3);}}}
      // ---------- time until the round arrives ----------
      let nx=null,ny=0;for(const b of FLY){if(b.t<=0)continue;b.t-=dt;if(b.t<=0)continue;ny++;if(!nx||b.t<nx.t)nx=b;}if(nx){const Y=y+Math.max(66,seen?ty-y+tr+50:0,wp===1&&G.over?96:0),k=nx.t/nx.n;own(.3);v.line(x-34,Y,x+34,Y,1.6);own(1);v.line(x-34,Y,x-34+68*k,Y,nx.hf?6:4.4);dec(nx.t,x+42,Y,17,'');for(let i=1;i<ny;i++)v.line(x-34+(i-1)*9,Y+9,x-29+(i-1)*9,Y+9,3);}
      // ---------- hit ----------
      if(hit>0){const a=10+(1-hit)*(1-hit)*16,l=9+hit*6;hot(Math.min(1,hit*2.2));for(let i=-1;i<2;i+=2)for(let j=-1;j<2;j+=2)v.line(x-kx+i*a,y-ky+j*a,x-kx+i*(a+l),y-ky+j*(a+l),2.4+hit*2.4);}}}
    if(e)lk0=lock;
    // ---------- kill: a cross that comes down like a stamp where he was ----------
    if(kill>0){proj(cam,kp);if(!P.b&&Math.abs(P.x)<v.W&&Math.abs(P.y)<360){const k=1-kill,s=k<.14?1+(1-k/.14)*1.7:1,r=25*s,a=Math.min(1,kill*3),X=P.x,Y=P.y;foe(a);v.line(X-r,Y-r,X+r,Y+r,8);v.line(X+r,Y-r,X-r,Y+r,8);if(k>.12){const o=30+(k-.12)*74;hot(cl(1.1-k*1.7,0,1));v.arc(X,Y,o,0,TAU,cl(5-k*7,.8,5),36);for(let i=0;i<8;i++){const b=i/8*TAU+.39;v.line(X+Math.sin(b)*(o+6),Y+Math.cos(b)*(o+6),X+Math.sin(b)*(o+18*(1-k)+6),Y+Math.cos(b)*(o+18*(1-k)+6),3);}}}}
    for(const o of SH){if(o.t<=0)continue;o.t-=dt;const k=Math.max(0,o.t/o.n),d=Math.exp(-3.2*dt);o.u*=d;o.v*=d;o.v+=260*dt;o.x+=o.u*dt;o.y+=o.v*dt;o.a+=o.s*dt;if(o.h)hot(Math.min(1,k*2));else foe(Math.min(1,k*2));const c=Math.cos(o.a)*o.l*.5,s=Math.sin(o.a)*o.l*.5;v.line(o.x-c,o.y-s,o.x+c,o.y+s,o.w);}
    if(kill>0&&gain>0){proj(cam,kp);if(!P.b){const k=1-kill;task(Math.min(1,kill*4));const h=26*(k<.12?1+(1-k/.12):1),X=P.x+44,Y=P.y-30-26*k,L=v.num(gain,X+13,Y,h,0);v.text('+',X,Y,h*.9,.5);}}
    // ---------- the task: an amber diamond, or a blade on the edge that shows the way (chase; in the helmet the monocle does it) ----------
    const g=hud.way,gx=g?(g.x/g.W*2-1)*v.W:0,gy=g?(g.y/g.H*2-1)*360:0,same=seen&&g&&!g.edge&&Math.abs(g.d-e.d)<25&&Math.hypot(gx-tx,gy-ty)<tr+20;
    // when the one in the sight is the task, his brackets say it all
    if(S.seat<2&&g&&g.on&&!same){const x=gx,y=gy;task(1);if(g.edge){const s=Math.sin(g.a),c=Math.cos(g.a),k=17+2*Math.sin(tt*6);for(let i=0;i<2;i++){const X=x+c*(9-i*13),Y=y+s*(9-i*13);task(i?.55:1);v.line(X-c*k*.7+s*k,Y-s*k*.7-c*k,X,Y,5.5-i);v.line(X-c*k*.7-s*k,Y-s*k*.7+c*k,X,Y,5.5-i);}task(1);}else{const s=11+1.4*Math.sin(tt*5);v.line(x,y-s,x+s,y,3);v.line(x+s,y,x,y+s,3);v.line(x,y+s,x-s,y,3);v.line(x-s,y,x,y-s,3);v.line(x-1.5,y,x+1.5,y,3);}const r=x>v.W-90,l=x<90-v.W,X=r?x-22:l?x+22:x,Y=g.edge&&(r||l)?y+30:y+(g.edge?34:28),z=v.num(g.d,X-(r||l?0:7),Y,18,r?1:l?0:.5);v.text('M',z+4,Y+1,15);}
    v.end();}
  return{draw,off(){m.visible=false;sel=null;hit=kill=0;for(const o of SH)o.t=0;for(const b of FLY)b.t=0;},mesh:m,v};}
