// Screenshots of the same seeded city from fixed views.
//   node game/qa/shot.js <index.html> <outDir> [--tag=x] [--tod=0..1] [--seed=n] [--views=a,b] [--size=1280x720]
// Views: menu descent chase chaseFast streetEye crowd tower towerUp high skyline barrel heliSide heliFront palace station
//        cockpit fullhud interior phone
const {launch,open,start,frames,T}=require('./lib');const fs=require('fs');
const [file,out,...rest]=process.argv.slice(2);const A=Object.fromEntries(rest.map(s=>s.replace(/^--/,'').split('=')));
const views=(A.views||'menu,chase,streetEye,tower,high,heliSide').split(',');
const [w,h]=(A.size||'1280x720').split('x').map(Number);
const CLEAN='#hud,.hud,.tbtn,#tacwrap,#cmdStack,#intelLog,#help,#steps,#actPrompt,#objLine,#fireBtn,#wpnBtn,#stopBtn,#camBtn{display:none!important}';
// Free-camera views run in the page and return nothing; F() pins the aircraft, C() places the camera.
const V={
 streetEye:`C(SPAWN.x+R.x*7-D.x*6,1.65,SPAWN.z+R.z*7-D.z*6,SPAWN.x+R.x*3+D.x*40,5,SPAWN.z+R.z*3+D.z*40,60);F(SPAWN.x+D.x*38,17,SPAWN.z+D.z*38)`,
 crowd:`{const m=typeof pedBodyMesh!=='undefined'&&pedBodyMesh;C(SPAWN.x+R.x*9,2.2,SPAWN.z+R.z*9,SPAWN.x+R.x*9+D.x*20,1.2,SPAWN.z+R.z*9+D.z*20,42);F(SPAWN.x+D.x*60,20,SPAWN.z+D.z*60)}`,
 tower:`{const t=TW;const s=t.w/2+15;F(t.x+s,t.h*.45,t.z);C(t.x+s+13,t.h*.45+5,t.z+11,t.x+t.w/2,t.h*.45,t.z-4,58)}`,
 towerUp:`{const t=TW;C(t.x+t.w/2+26,1.7,t.z+t.d/2+20,t.x,t.h*.62,t.z,66);F(t.x+t.w/2+18,t.h*.35,t.z+30)}`,
 high:`C(SPAWN.x-D.x*160,190,SPAWN.z-D.z*160,SPAWN.x+D.x*160,20,SPAWN.z+D.z*160,55);F(SPAWN.x,120,SPAWN.z)`,
 skyline:`C(180,46,700,-60,70,0,50);F(140,52,640)`,
 barrel:`{const f=window.__fires[0];C(f.x+7,2.4,f.z+8,f.x,1.6,f.z,52);F(f.x-30,24,f.z-30)}`,
 heliSide:`F(SPAWN.x,60,SPAWN.z);yaw=SPAWN.yaw;C(SPAWN.x-R.x*13+D.x*7,59,SPAWN.z-R.z*13+D.z*7,SPAWN.x-D.x*1.2,60.2,SPAWN.z-D.z*1.2,44)`,
 heliFront:`F(SPAWN.x,60,SPAWN.z);yaw=SPAWN.yaw;C(SPAWN.x+D.x*13+R.x*3,60,SPAWN.z+D.z*13+R.z*3,SPAWN.x,60.2,SPAWN.z,36)`,
 palace:`C(PALACE.x+230,75,PALACE.z+230,PALACE.x,6,PALACE.z,55);F(PALACE.x+170,60,PALACE.z+170)`,
 station:`{const s=(typeof YAMANOTE_ST!=='undefined'&&YAMANOTE_ST[0])||[SPAWN.x,SPAWN.z];const a=Array.isArray(s)?s:[s.x,s.z];const n=a.filter(v=>typeof v==='number');C(n[0]+42,16,n[1]+42,n[0],8,n[1],55);F(n[0]+80,40,n[1]+80)}`,
};
(async()=>{
  fs.mkdirSync(out,{recursive:true});const b=await launch();const q=A.tod!==undefined?'?tod='+A.tod:'';const tag=A.tag?A.tag+'_':'';
  const snap=async(p,n)=>{await p.screenshot({path:`${out}/${tag}${n}.png`,timeout:T});console.log(`${out}/${tag}${n}.png`);};
  const main=views.filter(v=>v!=='phone');
  if(main.length){
    const p=await open(b,file,{vp:{width:w,height:h},q,seed:+A.seed||1989});
    if(main.includes('menu')){await frames(p,6);await snap(p,'menu');}
    if(main.includes('descent')){await p.evaluate(()=>{startRun();window.__intro.dur=1e9;window.__intro.t0=performance.now()-.35e9;});await frames(p,14);await snap(p,'descent');}
    await start(p);
    for(const v of main){
      if(v==='menu'||v==='descent')continue;
      await p.evaluate(()=>{window.__RS=null;window.__RC=null;clearInterval(window.__pin);gameOver=false;hp=100;if(typeof cockpitMode!=='undefined')cockpitMode=false;
        document.getElementById('__clean')?.remove();document.body.classList.toggle('hud-min',true);});
      if(V[v]){
        const e=await p.evaluate(([code,css])=>{try{
          const st=document.createElement('style');st.id='__clean';st.textContent=css;document.head.appendChild(st);
          const D={x:-Math.sin(SPAWN.yaw),z:-Math.cos(SPAWN.yaw)},R={x:-D.z,z:D.x};
          const TW=buildings.map(o=>({x:o.m.position.x,z:o.m.position.z,w:o.w,d:o.d,h:o.h})).filter(t=>t.h>90&&t.h<170&&Math.hypot(t.x,t.z)<520).sort((a,b)=>b.w*b.d-a.w*a.d)[0];
          const F=(x,y,z)=>{const s=()=>{heli.position.set(x,y,z);window.__throttleTarget=0;window.__throttle=0;vSpeed=0;};s();window.__pin=setInterval(s,8);};
          const C=(x,y,z,tx,ty,tz,f)=>{const c=new THREE.PerspectiveCamera(f,innerWidth/innerHeight,.3,3200);c.position.set(x,y,z);c.lookAt(tx,ty,tz);c.updateMatrixWorld();window.__RS=scene;window.__RC=c;cam.position.copy(c.position);};
          eval(code);return null;}catch(e){return String(e);}},[V[v],CLEAN]);
        if(e){console.log('VIEW FAILED',v,e);continue;}
        await frames(p,7);
      }else if(v==='chase'||v==='chaseFast'){
        await p.evaluate(f=>{heli.position.set(SPAWN.x,SPAWN.y,SPAWN.z);yaw=SPAWN.yaw;window.__throttleTarget=f?1:0;window.__throttle=f?1:0;},v==='chaseFast');await frames(p,v==='chaseFast'?25:14);
      }else if(v==='cockpit'){await p.evaluate(()=>{heli.position.set(SPAWN.x,SPAWN.y+8,SPAWN.z);cockpitMode=true;window.__throttleTarget=0;});await frames(p,10);}
      else if(v==='fullhud'){await p.evaluate(()=>{heli.position.set(SPAWN.x,SPAWN.y,SPAWN.z);document.body.classList.remove('hud-min');if(typeof HUD_FULL!=='undefined')HUD_FULL=true;});await frames(p,10);}
      else if(v==='interior'){await p.evaluate(()=>{enterVenue(activeVenue()||VENUES[0]);});await frames(p,10);await snap(p,v);await p.evaluate(()=>exitVenue());continue;}
      else{console.log('unknown view',v);continue;}
      await snap(p,v);
    }
    console.log('errors:',p.errs.length?p.errs.slice(0,5):'none');await p.context().close();
  }
  if(views.includes('phone')){const p=await open(b,file,{vp:{width:844,height:390},touch:true,q});await snap(p,'phone_menu');await start(p);await frames(p,8);await snap(p,'phone_flight');console.log('phone errors:',p.errs.length?p.errs.slice(0,5):'none');}
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
