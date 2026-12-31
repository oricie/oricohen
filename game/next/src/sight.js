// The sight: everything that has to do with aiming, the same in all three views. One batch of strokes (visor.js) on the finished picture, sharp at any size and bright enough to bloom.
// Redrawn 29 Dec 2026 (owner: "many triangles that move", "the sights look like nothing"): fine lines, one idea for each weapon, nothing that shakes or flies apart.
// White is the sight, green says now, vermilion is theirs, amber is the task. A thing moves only when what it measures moves.
//   createSight(scene,{S,I,au,H,hud})  ->  draw(cam,dt,G) once a frame after the camera is final; off() in every other mode
import * as T from 'three';import {createVisor} from './visor.js';
const TAU=6.28319,cl=(x,a,b)=>x<a?a:x>b?b:x,RAD=Math.PI/180;
const SPEED=[0,460,155,128,200,60];
export function createSight(scene,{S,I,au,H,hud}){
  const v=createVisor(false,1100),m=v.mesh;m.name='sight';m.renderOrder=86;v.case.renderOrder=85;scene.add(m);m.visible=false;v.gc.set(0,0,99,1);
  const ink=(a=1)=>v.rgb(.92,1.06,.98,a),own=(a=1)=>v.rgb(.22,1.25,.62,a),foe=(a=1)=>v.rgb(1.75,.105,.03,a),task=(a=1)=>v.rgb(1.5,.58,.03,a),hot=(a=1)=>v.rgb(3,2.7,2,a);
  const w=new T.Vector3(),w2=new T.Vector3(),bp=new T.Vector3(),P={x:0,y:0,b:false,z:1};let f=600,tt=0;
  const proj=(cam,p)=>{w.copy(p).applyMatrix4(cam.matrixWorldInverse);P.b=w.z>-.5;P.z=Math.max(.5,-w.z);P.x=w.x*f/P.z;P.y=-w.y*f/P.z;return P;};
  // state: every value that moves has a cause
  let sel=null,age=0,shut=0,lk0=0,lead=0,snapT=1,gh0=0,rk0=0,hf0=0,nl0=0,fw0=0,wp0=0,swT=1,kick=0,kx=0,ky=0,kvx=0,kvy=0,open=0,hit=0,hit0=0,kill=0,hp0=0,yaw0=0,yr=0,beam=0,bv=0,sync=0,skx=0,sky=0;const kp=new T.Vector3(),sp=new T.Vector3();
  let gain=0,sc0=0,tr0=30;
  const FLY=Array.from({length:4},()=>({t:0,n:1,hf:false}));const fly=(t,hf)=>{let b=FLY[0];for(const q of FLY)if(q.t<b.t)b=q;b.t=b.n=t;b.hf=hf;};
  const box=(x,y,r,l,t)=>v.corners(x,y,r,r*l,t),ease=k=>1-(1-cl(k,0,1))**3;
  function draw(cam,dt,G){tt+=dt;m.visible=true;const fp=S.seat>0,tan=Math.tan(cam.fov*RAD/2);f=360/tan;v.k=document.body.classList.contains('touch')?1.35:1;v.begin(cam.aspect);v.free(true);
    const wp=I.wep||G.wp||1,armed=!(window.G3&&window.G3.pit&&fp&&window.G3.pit.st.armed===false),e=G.sel&&G.sel.hp>0&&!G.sel.gone?G.sel:null,q=Math.min(dt,.05);
    // ---------- what happened since the last picture ----------
    if(e!==sel){if(sel&&sel.hp<=0){kill=1;hit=0;kp.copy(sel.p);gain=Math.max(0,G.score-sc0);}if(e){age=0;snapT=1;lead=0;shut=0;au.tick();}sel=e;hp0=e?e.hp:0;lk0=0;}age+=dt;shut=Math.min(1,shut+dt/.17);
    if(e){if(e.hp<hp0-.4){hit=1;}hp0=e.hp;}sc0=G.score;if(G.hitT>hit0+.01)hit=1;hit0=G.hitT;
    const pushed=(a,x)=>{kick=Math.min(1.5,kick+a);kvx+=x*a*150;kvy-=a*170;};
    if((G.gh||0)>gh0+.012)pushed(.30,(Math.random()-.5)*1.6);gh0=G.gh||0;if(G.rk<rk0){pushed(.8,G.rk&1?1:-1);fly(e?e.d/150+.2:1.5,false);}rk0=G.rk;if(G.hf<hf0){pushed(1.1,G.hf&1?1:-1);fly(e?e.d/125+.6:2.5,true);}hf0=G.hf;if(G.nl<nl0){pushed(1,0);fly(e?e.d/190+.1:1.1,false);}nl0=G.nl;if(G.fw<fw0){pushed(1.2,0);fly(1.05,false);}fw0=G.fw;
    if(wp!==wp0){wp0=wp;swT=0;}swT=Math.min(1,swT+dt/.16);
    kick*=Math.exp(-8*dt);kvx+=(-kx*420-kvx*24)*q;kvy+=(-ky*420-kvy*24)*q;kx+=kvx*q;ky+=kvy*q;hit=Math.max(0,hit-dt*4.6);kill=Math.max(0,kill-dt*1.45);
    let dy=S.yaw-yaw0;yaw0=S.yaw;if(dy>3)dy-=TAU;if(dy<-3)dy+=TAU;yr+=(dy/Math.max(.004,dt)-yr)*Math.min(1,dt*9);const mv=Math.min(1,Math.hypot(S.v||0,S.vx||0)/42*.55+Math.abs(yr)*.6+Math.abs(S.vy||0)/16*.4);open+=(mv-open)*Math.min(1,dt*6);
    // ---------- the others: one small red dot over each. Off the picture only the one that is about to shoot shows: a red bow on the side he is on (in the seat it stays above the panel) ----------
    const cy=fp?0:-8,bow=(a,r,l,t)=>v.arc(0,cy,r,a-l,a+l,t,9);let nb=0;for(let i=0;i<G.foes.length;i++){const o=G.foes[i];if(o.hp<=0||o.gone||o.leave||o.k==='van'&&o.hold)continue;const am=o.st==='aim'||o.st==='fire';proj(cam,o.p);const x=P.x,y=P.y,on=!P.b&&Math.abs(x)<v.W-14&&Math.abs(y)<346;
      if(on){if(o===e||o.d>340)continue;if(S.seat===2&&y>96&&Math.abs(x)>230)continue;const r=cl((o.size||9)*f/Math.max(6,o.d)*.36,11,64);foe(cl(1.25-o.d/340,.4,1));v.disc(x,y-r-9,am?5:3.4);if(am){foe(.8);v.circle(x,y-r-9,9,1.5,16);}}
      else if(am&&o.d<340&&nb<2){nb++;let b=-G.bearing(o);if(S.seat===2){const q=Math.atan2(Math.sin(b),Math.cos(b));b=Math.sign(q||1)*Math.min(Math.abs(q),1.86);}foe(.9);bow(b,172,.16,3);}}
    // ---------- a missile on its way: said in words, with the one key that helps, and a line that runs out as it comes ----------
    if(G.msl!==undefined&&G.msl<150){const k=cl(G.msl/150,0,1),Y=cy+(wp===3?168:128);foe(1);v.text('MISSILE',0,Y,20,.5);foe(.25);v.line(-60,Y+15,60,Y+15,1.4);foe(1);v.line(-60*k,Y+15,60*k,Y+15,2.6);if(G.fl>=1){ink(1);v.text(fp?'FLARES':'G  FLARES',0,Y+31,15,.5);}}
    // ---------- the one in the sight ----------
    let tx=0,ty=0,tr=0,seen=false;const lock=G.lock||0;if(e){proj(cam,e.p);tx=P.x;ty=P.y;seen=!P.b;tr=cl((e.size||9)*f/Math.max(6,e.d)*.36,17,92);tr0=tr;
      if(seen){if(wp===3&&lock>=1&&lk0<1)sync=1;sync=Math.max(0,sync-dt*4);const g=tr*(1+(1-ease(shut))*.45)+(hit>.6?2:0),am=e.st==='aim'||e.st==='fire';foe(ease(shut));box(tx,ty,g,.24,am?2.8:2);
        // what is left of him: a hairline and the part that still stands
        const bw=Math.max(40,g*1.5),p=cl(e.hp/(e.max||e.hp),0,1),by=ty+g+9;foe(.3);v.line(tx-bw/2,by,tx+bw/2,by,1.4);if(hit>.5)hot(1);else foe(1);v.line(tx-bw/2,by,tx-bw/2+bw*p,by,3);
        if(e.name&&(e.boss||e.k==='part')){ink(.95);v.text(e.name.toUpperCase(),tx,ty-g-13,14,.5);}ink(.9);const z=v.num(e.d,tx+bw/2+8,by,14,0);v.text('m'.toUpperCase(),z+3,by,12);}}
    // ---------- the sight itself: a point, fine lines round it, and only what this weapon needs ----------
    if(!G.noRet){proj(cam,G.aim);if(!P.b){const x=P.x+kx,y=P.y+ky,al=armed?1:.42,z=1+(1-ease(swT))*.35,spr=(e?.011:.006)*f*.72;ink(al);v.disc(x,y,2.6);
      if(wp===1){// gun: two bows as wide as the true spread, three ticks. The heat fills a third bow under them
        const r=(spr+17+open*6+kick*10)*z;ink(al*.95);v.arc(x,y,r,TAU*.25-.62,TAU*.25+.62,1.9,9);v.arc(x,y,r,TAU*.75-.62,TAU*.75+.62,1.9,9);v.line(x-r-7,y,x-r,y,1.9);v.line(x+r,y,x+r+7,y,1.9);v.line(x,y-r-4,x,y-r+3,1.9);
        const h=cl(G.gh||0,0,1);if(h>.04||G.over){const R=r+1,a0=TAU*.5+.72,a1=TAU*.5-.72;ink(.25);v.arc(x,y,R,a1,a0,1.4,12);if(h>.68||G.over)foe(1);else task(1);v.arc(x,y,R,a0,a0+(a1-a0)*h,3,12);if(G.over)v.text('TOO HOT',x,y+r+18,15,.5);}
        // where he will be when the round gets there: fly the point into the small ring
        if(e&&e.v&&seen){lead=Math.min(1,lead+dt/.25);bp.copy(e.p).addScaledVector(e.v,e.d/460);proj(cam,bp);const ax=P.x,ay=P.y,on=Math.hypot(ax-x+kx,ay-y+ky)<10,L=Math.hypot(ax-tx,ay-ty);if(L>tr*.6){if(on&&snapT<2){snapT=2;au.lockBeep();}if(!on)snapT=1;if(on)own(1);else ink(.85*lead);v.circle(ax,ay,on?8:6.5,on?2.6:1.8,18);if(L>tr+14){ink(.35);v.line(tx+(ax-tx)*tr/L,ty+(ay-ty)*tr/L,ax-(ax-tx)*8/L,ay-(ay-ty)*8/L,1.2);}}}}
      else if(wp===2){// rockets: a ring; in line with him it turns green and closes, before that a small blade shows which way to turn. Under it a point for every rocket of the next salvo
        const b=e?G.bearing(e):0,ok=e&&Math.abs(b)<.075&&e.d<250,r=(ok?23:29)*z+kick*6;beam+=((ok?1:0)-beam)*Math.min(1,dt*12);if(ok)own(1);else ink(al*.95);v.circle(x,y,29*z-6*beam+kick*6,ok?2.6:1.9,36);for(const s of[-1,1])v.line(x+s*(r+3),y,x+s*(r+11),y,1.9);if(e&&!ok&&Math.abs(b)>.075){const s=b>0?-1:1;ink(1);v.blade(x+s*(r+25),y,s,0,11,6);}
        const n=G.salvo?G.salvo:Math.min(4,G.rk);for(let i=0;i<4;i++){ink(i<n?al:.25);v.disc(x-13.5+i*9,y+r+13,i<n?3:2);}}
      else if(wp===3){// missile: a wide, quiet ring to hold him in; it fills while the head listens. A lozenge glides on to him and closes
        const r=126,R=fp?0:cy;ink(.38);v.circle(0,R,r,1.4,60);if(lock>0){own(1);v.arc(0,R,r,-lock*Math.PI,lock*Math.PI,lock>=1?3.4:2.8,Math.max(3,60*lock|0));}
        const loz=(X,Y,s,t)=>{v.line(X,Y-s,X+s,Y,t);v.line(X+s,Y,X,Y+s,t);v.line(X,Y+s,X-s,Y,t);v.line(X-s,Y,X,Y-s,t);};
        if(e&&seen){const k=1-(1-lock)**3;if(lock>=1){own(1);loz(tx,ty,tr*1.35+8+sync*14,2.8);v.text('LOCK',tx,ty-tr*1.35-22,16,.5);}else if(lock>0){ink(1);loz(tx*k,R+(ty-R)*k,(tr*1.35+8)*(1.6-.6*k),1.9);}}}
      else if(wp===4){// nails: the true width of the cone where it bursts
        const d=Math.max(12,e?e.d:120),r=cl(17*f/d,30,140)*z+kick*10,n=24,ok=e&&seen&&Math.hypot(tx-x,ty-y)<r;if(ok)own(1);else ink(al*.9);v.circle(x,y,r,ok?2.4:1.7,48);for(let i=0;i<n;i++){const a=i/n*TAU,s=Math.sin(a),c=-Math.cos(a),q=i%6?5:10;v.line(x+s*(r-q),y+c*(r-q),x+s*r,y+c*r,1.5);}}
      else{// fireworks: the way the shell climbs as a row of points, and the ring where it opens
        bp.set(-Math.sin(S.yaw)*.8,.75,-Math.cos(S.yaw)*.8).normalize().multiplyScalar(62);bp.x+=-Math.sin(S.yaw)*(S.v||0)*.5;bp.z+=-Math.cos(S.yaw)*(S.v||0)*.5;w2.set(0,-.75,-1.2).applyMatrix4(H.g.matrixWorld);sp.copy(w2);let px=0,py=0,ok=false;for(let i=1;i<=12;i++){const t=i/12*1.05;w2.copy(sp).addScaledVector(bp,t);w2.y-=3.5*t*t;proj(cam,w2);if(P.b)continue;if(i>2&&i<12){ink(.35+.5*i/12);v.disc(P.x,P.y,1.6+i*.08);}px=P.x;py=P.y;ok=true;}
        if(ok){const top=fp?-126:-196,Y=Math.max(top,py),r=36*z+kick*14;ink(al);v.circle(px,Y,r,1.9,36);for(let i=0;i<8;i++){const a=i/8*TAU;v.disc(px+Math.sin(a)*r*.62,Y+Math.cos(a)*r*.62,2);}if(py<top)v.blade(px,Y-r-18,0,-1,10,6);}}
      // ---------- on its way: a hairline that runs out ----------
      let nx=null;for(const b of FLY){if(b.t<=0)continue;b.t-=dt;if(b.t>0&&(!nx||b.t<nx.t))nx=b;}if(nx){const Y=y+58,k=nx.t/nx.n;ink(.25);v.line(x-26,Y,x+26,Y,1.3);ink(1);v.line(x-26,Y,x-26+52*k,Y,2.4);}
      // ---------- hit ----------
      if(hit>0){const a=8+(1-hit)*5,l=6;hot(Math.min(1,hit*2.2));for(let i=-1;i<2;i+=2)for(let j=-1;j<2;j+=2)v.line(x-kx+i*a,y-ky+j*a,x-kx+i*(a+l),y-ky+j*(a+l),2.2);}}}
    if(e)lk0=lock;
    // ---------- kill: one ring that opens where he was, and what he was worth ----------
    if(kill>0){proj(cam,kp);if(!P.b&&Math.abs(P.x)<v.W&&Math.abs(P.y)<360){const k=1-kill,a=Math.min(1,kill*2.5);ink(a*.9);v.circle(P.x,P.y,tr0*.8+34*ease(k*1.6),2.2,36);if(gain>0){const Y=P.y-tr0-18-14*ease(k),L=v.num(gain,P.x+6,Y,21,.5);v.text('+',P.x+6-(L-P.x-6)-9,Y,18,.5);}}}
    // ---------- the task: an amber lozenge with its distance; off the picture one blade on the edge that shows the way ----------
    const g=hud.way,gx=g?(g.x/g.W*2-1)*v.W:0,gy=g?(g.y/g.H*2-1)*360:0,same=seen&&g&&!g.edge&&Math.abs(g.d-e.d)<25&&Math.hypot(gx-tx,gy-ty)<tr+20;
    // when the one in the sight is the task, his brackets say it all
    if(S.seat<2&&g&&g.on&&!same){const x=gx,y=gy;task(1);if(g.edge)v.blade(x+Math.cos(g.a)*10,y+Math.sin(g.a)*10,Math.cos(g.a),Math.sin(g.a),20,11);else{const s=10;v.line(x,y-s,x+s,y,2.2);v.line(x+s,y,x,y+s,2.2);v.line(x,y+s,x-s,y,2.2);v.line(x-s,y,x,y-s,2.2);v.disc(x,y,2.4);}const r=x>v.W-90,l=x<90-v.W,X=r?x-22:l?x+22:x,Y=g.edge&&(r||l)?y+28:y+(g.edge?30:25),z=v.num(g.d,X-(r||l?0:7),Y,16,r?1:l?0:.5);v.text('M',z+4,Y+1,13);if(G.mark&&G.mark.n)v.text(G.mark.n,X,Y+20,15,r?1:l?0:.5);}
    v.end();}
  return{draw,off(){m.visible=false;sel=null;hit=kill=0;for(const b of FLY)b.t=0;},mesh:m,v};}
