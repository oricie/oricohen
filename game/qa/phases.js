// Screenshots of the game itself: the HUD in every mission phase, all five interiors, the briefing, the phone.
//   node game/qa/phases.js <index.html> <outDir> [--only=a,b] [--size=1280x720]
// Phases: fly chase roof lights clock finale down medal · in_<shop> talk_<shop> · brief1280 brief1024 brief844 · phone
const {launch,open,start,frames,T}=require('./lib');const fs=require('fs');
const [file,out,...rest]=process.argv.slice(2);const A=Object.fromEntries(rest.map(s=>s.replace(/^--/,'').split('=')));
const SH=['sushi','fish','denki','laund','sword'];
const ALL=['fly','hoist','chase','roof','lights','clock','finale','down','medal',...SH.map(s=>'in_'+s),...SH.map(s=>'talk_'+s),'brief1280','brief1024','brief844','phone'];
const only=A.only?A.only.split(','):ALL,want=n=>only.some(o=>n===o||(o.endsWith('*')&&n.startsWith(o.slice(0,-1))));
const [w,h]=(A.size||'1280x720').split('x').map(Number);
// done(n): shops and crew before stage n are finished; pin(x,y,z,yaw): hold the aircraft there
const HELP=`window.__iv0=setInterval(()=>{},1e6);window.done=n=>{legReset();[...enemies].forEach(e=>scene.remove(e.m));enemies.length=0;aboard.length=0;intercepting=false;window.__bossAlive=false;CREW.forEach((c,i)=>{c.rescued=i<n;c.aboard=c.found=false;if(c.marker){scene.remove(c.marker);c.marker=null;}});VENUES.forEach((v,i)=>v.visited=i<n);stage=n;TOD.t=TOD.target=todForStage(n);refreshStageMarkers();hp=100;RADIO.q.length=0;RADIO.until=0;};
 window.lead=()=>{const v=activeVenue();curVenue=v;talkToOwner();curVenue=null;document.getElementById('msg').style.display='none';return stagePendingCrew()[0];};
 window.pin=(x,y,z,ya)=>{clearInterval(window.__pin);const s=()=>{heli.position.set(x,y,z);yaw=ya;window.__throttle=window.__throttleTarget=0;vSpeed=0;hp=Math.max(hp,70);};s();cam.position.set(x+Math.sin(ya)*15,y+4.5,z+Math.cos(ya)*15);window.__pin=setInterval(s,4);};
 window.face=(x,z,t)=>Math.atan2(x-t.x,z-t.z);
 window.clearA=(t,d)=>{let b=0,bh=1e9;for(let k=0;k<16;k++){const a=k*Math.PI/8;let m=0;for(let r=6;r<=d+18;r+=4)m=Math.max(m,bldTop(t.x+Math.sin(a)*r,t.z+Math.cos(a)*r,3));if(m<bh){bh=m;b=a;}}return b;};`;
const P={
 fly:`{const v=activeVenue(),a=clearA(v,70);pin(v.x+Math.sin(a)*70,26,v.z+Math.cos(a)*70,a)}`,
 hoist:`{done(0);const c=lead(),a=clearA(c,10);pin(c.x,c.y+13,c.z,a);const iv=setInterval(()=>{winch.t=Math.min(winch.t,2.9)},4)}`,
 chase:`{done(0);const c=lead();c.aboard=true;aboard.push(c);scene.remove(c.marker);const D=nearestDrop();const a=1;pin(-330,70,60,a);const e=spawnEnemyHeli({x:-330-Math.sin(a)*60,z:60-Math.cos(a)*60});e.spd=0;e.m.position.set(-330-Math.sin(a)*60,78,60-Math.cos(a)*60);e.hp=150;setInterval(()=>{if(e.hp>0){e.m.position.set(-330-Math.sin(a)*60,78,60-Math.cos(a)*60);e.st='aim';e.aimT=1;e.stT=.45;}},4);intercepting=true}`,
 roof:`{done(1);const c=lead(),a=clearA(c,40);pin(c.x+Math.sin(a)*38,c.y+17,c.z+Math.cos(a)*38,a)}`,
 lights:`{done(2);const c=lead(),a=clearA(c,60);pin(c.x+Math.sin(a)*66,30,c.z+Math.cos(a)*66,a);setInterval(()=>{LEG.heat=Math.min(LEG.heat,.5)},4)}`,
 clock:`{done(3);const c=lead(),a=clearA(c,60);pin(c.x+Math.sin(a)*60,24,c.z+Math.cos(a)*60,a);LEG.clock=19}`,
 trucks:`{done(3);const c=lead(),a=clearA(c,34);pin(c.x+Math.sin(a)*30,16,c.z+Math.cos(a)*30,a);LEG.clock=.05}`,
 finale:`{done(4);const c=lead();c.aboard=true;aboard.push(c);scene.remove(c.marker);startInterception();enemies.forEach(e=>{if(e.boss)e.m.position.x=-170});pin(-120,38,560,face(-120,560,{x:-160,z:690}))}`,
 down:`{done(1);lead();pin(180,50,-200,0);clearInterval(window.__pin);endRun();const iv=setInterval(()=>{if(window.__down)window.__down.t=Math.min(window.__down.t,1.3)},4)}`,
 medal:`{done(5);missionDone=true;score=41250;gunshipKills=7;showMedal()}`};
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await launch();let errs=[];
 const snap=async(p,n)=>{await p.screenshot({path:`${out}/${n}.png`,timeout:T});console.log(`${out}/${n}.png`);};
 for(const [n,s] of [['brief1280',[1280,720]],['brief1024',[1024,600]],['brief844',[844,390]]])if(want(n)){const p=await open(b,file,{vp:{width:s[0],height:s[1]}});await frames(p,3);await snap(p,n);errs.push(...p.errs);await p.context().close();}
 const ph=[...Object.keys(P)].filter(want),ins=SH.filter(s=>want('in_'+s)||want('talk_'+s));
 for(const grp of [ph.map(x=>['p',x]),ins.map(x=>['i',x])]){if(!grp.length)continue;
  const p=await open(b,file,{vp:{width:w,height:h}});await start(p);await p.evaluate(HELP);
  for(const [k,n] of grp){
   if(k==='p'){await p.evaluate(c=>{for(let i=setInterval(()=>{},1e6);i>window.__iv0;i--)clearInterval(i);eval(c);},P[n]).catch(e=>errs.push(n+' '+e.message));await frames(p,n==='medal'?4:12);await snap(p,n);}
   else{const i=SH.indexOf(n);await p.evaluate(i=>{done(i);enterVenue(VENUES[i]);},i);await frames(p,4);
    if(want('in_'+n))await snap(p,'in_'+n);
    if(want('look_'+n)){for(const [j,y] of [[0,1.1],[1,-1.1],[2,3.14]]){await p.evaluate(y=>{fp.yaw=y;const I=getInterior(curVenue.key);fp.x=0;fp.z=0.2;},y);await frames(p,3);await snap(p,'look_'+n+j);}}
    if(want('talk_'+n)){await p.evaluate(()=>{const I=getInterior(curVenue.key);fp.x=I.talk.x;fp.z=I.talk.z;fp.yaw=0;startDialog(curVenue);});await p.waitForTimeout(1500);await frames(p,8);await snap(p,'talk_'+n);}
    await p.evaluate(()=>{dlgLines=null;exitVenue();});}
  }
  errs.push(...p.errs);await p.context().close();}
 if(want('phone')){const p=await open(b,file,{vp:{width:844,height:390},touch:true});await snap(p,'phone_brief');await start(p);await p.evaluate(HELP);await p.evaluate(P.roof);await frames(p,10);await snap(p,'phone_roof');
  await p.evaluate(()=>{clearInterval(window.__pin);done(0);enterVenue(VENUES[0]);const I=getInterior('sushi');fp.x=I.talk.x;fp.z=I.talk.z;});await frames(p,6);await snap(p,'phone_shop');errs.push(...p.errs);await p.context().close();}
 console.log('errors:',errs.length?errs.slice(0,6):'none');await b.close();})().catch(e=>{console.error(e);process.exit(1);});
