// Regression suite: plays the whole campaign through the game's own functions, then checks the light and the HUD layout.
//   node game/qa/regress.js <index.html>      exit 0 + "ALL CLEAN" when everything passes
const {launch,open,start,frames}=require('./lib');const file=process.argv[2];
(async()=>{
  const b=await launch(),fail=[];
  {const p=await open(b,file,{vp:{width:640,height:360}});await start(p);
   const r=await p.evaluate(async()=>{
     const fail=[],log=[],wait=ms=>new Promise(r=>setTimeout(r,ms));let hold=null;
     const pin=(x,y,z)=>{hold=[x,y,z];heli.position.set(x,y,z);window.__throttleTarget=0;window.__throttle=0;vSpeed=0;};
     const iv=setInterval(()=>{if(hold)heli.position.set(...hold);hp=100;},5);
     const tick=(n,d)=>{for(let i=0;i<n;i++){heli.position.set(...hold);updateCrewRescue(d);updateCrewDelivery();}};
     for(let st=0;st<5;st++){
       const v=activeVenue();if(!v){fail.push('stage '+st+': no active shop');break;}
       if(CREW.some(c=>c.found&&!c.rescued&&!c.aboard))fail.push('stage '+st+': crew revealed before the shop');
       pin(v.x,9,v.z);if(nearestVenue()!==v){fail.push('stage '+st+': cannot enter '+v.name);break;}
       enterVenue(v);await wait(50);startDialog(curVenue);for(let i=0;i<20&&dlgLines;i++)advanceDialog();if(pendingGive)takeGive();exitVenue();
       if(!v.visited){fail.push('stage '+st+': shop not completed');break;}
       const c=CREW.find(m=>m.found&&!m.rescued);if(!c){fail.push('stage '+st+': nobody revealed');break;}
       pin(c.x,60,c.z);tick(120,.05);if(c.aboard)fail.push(c.call+' hoisted from 60 m');
       pin(c.x,12,c.z);tick(4,.05);tick(140,.05);if(!c.aboard){fail.push(c.call+': hoist failed ('+winch.fail+')');break;}
       const L=dropSites()[st%dropSites().length];pin(L.pos.x,L.pos.y+3,L.pos.z);tick(6,.05);
       if(!c.rescued){fail.push(c.call+': delivery to '+L.label+' failed ('+window.__deckState+')');break;}
       log.push(`${v.name} -> ${c.call} -> ${L.label}`);await wait(30);
     }
     clearInterval(iv);if(!missionDone)fail.push('mission did not complete');return {fail,log,home:CREW.filter(c=>c.rescued).length};});
   console.log(r.log.join('\n'),'\nhome',r.home+'/5');fail.push(...r.fail);
   await p.waitForFunction(()=>!!document.getElementById('medal'),null,{timeout:120000}).catch(()=>fail.push('no medal ceremony'));
   if(p.errs.length)fail.push('errors: '+p.errs.slice(0,3).join(' | '));await p.context().close();}
  {const get=async t=>{const p=await open(b,file,{vp:{width:480,height:270},q:'?tod='+t});await start(p);const v=await p.evaluate(()=>({win:TOD.cur.win,exp:TOD.cur.exp}));if(p.errs.length)fail.push('tod '+t+': '+p.errs[0]);await p.context().close();return v;};
   const a=await get(.3),z=await get(.62);console.log('window light: dusk',a.win,'night',z.win);if(!(z.win>a.win+.12))fail.push('windows do not come on at night');}
  for(const [w,h] of [[1280,720],[1024,600],[844,390]]){const p=await open(b,file,{vp:{width:w,height:h}});
   const r=await p.evaluate(()=>{const f=[],b=document.getElementById('startBtn').getBoundingClientRect();if(b.width<40)f.push('no TAKE OFF button');if(innerWidth>1000&&b.bottom>innerHeight+2)f.push('TAKE OFF below the fold');if(document.documentElement.scrollWidth>innerWidth+2)f.push('page scrolls sideways');return f;});
   await start(p);
   r.push(...await p.evaluate(()=>{const f=[],B=['camBtn','stopBtn','wpnBtn','fireBtn','tacwrap'].map(i=>document.getElementById(i)).filter(e=>e&&getComputedStyle(e).display!=='none').map(e=>[e.id,e.getBoundingClientRect()]);
     for(const [i,r] of B)if(r.left<-2||r.top<-2||r.right>innerWidth+2||r.bottom>innerHeight+2)f.push(i+' off screen');
     for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i][1],c=B[j][1];if(a.left<c.right-2&&c.left<a.right-2&&a.top<c.bottom-2&&c.top<a.bottom-2)f.push(B[i][0]+' overlaps '+B[j][0]);}return f;}));
   console.log(`${w}x${h}:`,r.length?r:'clean');fail.push(...r.map(s=>`${w}x${h} ${s}`));if(p.errs.length)fail.push(p.errs[0]);await p.context().close();}
  console.log(fail.length?'\nFAILURES:\n  '+fail.join('\n  '):'\nALL CLEAN');await b.close();process.exit(fail.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
