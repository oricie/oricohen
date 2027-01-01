// Background plates for the cover: the game's own streets without the aircraft.  node tools/start/cover.js <out prefix> <x:y:z:tx:ty:tz:fov[:roll],...> [w=960] [d=1] [boom=x:y:z:size]
const P=require('../../play.js'),{chromium}=require('playwright');const [,,out,vs,...o]=process.argv,opt=(k,d)=>(o.find(a=>a.startsWith(k+'='))||k+'='+d).slice(k.length+1),w=+opt('w',960),bm=opt('boom','');
P.server.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch({args:P.args}),p=await b.newPage({viewport:{width:w,height:Math.round(w*9/16)},deviceScaleFactor:+opt('d',1)});p.on('pageerror',e=>console.log(String(e.stack||e).slice(0,400)));
 await p.addInitScript('window.__bot=1;window.__shot=1;localStorage.setItem("ont.q","high")');await p.goto(`http://127.0.0.1:${P.server.address().port}/index.html`);await p.waitForFunction(()=>window.__ready||window.__err,null,{timeout:110000});
 await p.addStyleTag({content:'#brief,#medal,#hud,#cap,#bars{display:none!important}'});let i=0;
 for(const v of vs.split(',')){const r=await p.evaluate(([v,bm])=>{const g=G3.game;if(!window.__st){window.__st=1;g.start('X',true);for(let i=0;i<30;i++)G3.tick(1/20);}S.cockpit=false;S.hold=true;
   const m=G3.cam,put=()=>{m.position.set(v[0],v[1],v[2]);m.up.set(0,1,0);m.lookAt(v[3],v[4],v[5]);m.fov=v[6];m.rotateZ((v[7]||0)*Math.PI/180);m.updateProjectionMatrix();m.updateMatrixWorld();};
   S.p.set(v[0]-(v[3]-v[0])*.2,v[1]+6,v[2]-(v[5]-v[2])*.2);S.v=S.vy=S.vx=0;put();for(let i=0;i<8;i++)G3.tick(1/30);if(bm)g.fx.explode(S.p.clone().set(bm[0],bm[1],bm[2]),bm[3]);if(bm)for(let i=0;i<6;i++)g.fx.update(1/30);
   G3.H.g.visible=false;for(let k=0;k<8;k++){put();G3.draw(1/60);}return 'ok';},[v.split(':').map(Number),bm&&bm.split(':').map(Number)]);console.log(v,r);await p.screenshot({path:`${out}_${i++}.png`,timeout:300000});}
 await b.close();process.exit();});
