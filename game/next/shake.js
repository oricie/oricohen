// node shake.js [folder of another build]: does the picture tremble at speed? Flies at 60 pictures a second over the roofs and down the avenue, at cruise, full gas and sprint.
// Prints the camera's turning that is not smooth (second difference, in pixels of a 1080 screen) and the jumps in what the engine gives
const P=require('./play.js'),{chromium}=require('playwright');P.server.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:P.args}),p=await b.newPage({viewport:{width:320,height:180}});p.setDefaultTimeout(300000);
 await p.addInitScript('window.__shot=1');await p.goto(`http://127.0.0.1:${P.server.address().port}/index.html`);await p.waitForFunction(()=>window.__ready||window.__err);
 console.log(JSON.stringify(await p.evaluate(()=>{const g=G3.game,out={};g.start('Pilot',true);g.jump('free');const q=g.AT.START;
  for(const place of ['roofs','avenue'])for(const [n,key,held] of [['cruise',null,0],['full','KeyX',150],['sprint','ShiftLeft',1e9]]){S.p.set(q.x,place==='roofs'?230:22,q.z);S.yaw=q.yaw;S.v=S.vx=S.vy=0;S.shake=0;g.I.spd=17;let pa=null,pd=null,sum=0,mx=0,c=0,pt=null,pdt=0,flip=0;
   const K=(k,d)=>k&&dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:k,bubbles:true}));K(key,1);
   for(let i=0;i<720;i++){if(i===held)K(key,0);g.G.hp=100;if(place==='roofs'){S.p.y=230;S.vy=0;}G3.tick(1/60);if(i<360)continue;const e=G3.cam.matrixWorld;G3.cam.updateMatrixWorld();const v=[-e.elements[8],-e.elements[9],-e.elements[10],e.elements[1]];
    if(pa){const d=v.map((x,k)=>x-pa[k]);if(pd){const a=Math.hypot(...d.map((x,k)=>x-pd[k]))*1000;sum+=a*a;mx=Math.max(mx,a);c++;}pd=d;}pa=v;const th=S.in.thr;if(pt!==null){const d=th-pt;if(d*pdt<0&&Math.abs(d-pdt)>.08)flip++;pdt=d;}pt=th;}
   K(key,0);out[place+' '+n]={v:+S.v.toFixed(1),px:+Math.sqrt(sum/c).toFixed(3),worst:+mx.toFixed(2),flips:flip};}return out;}),null,1).replace(/\n\s{2,}/g,' '));await b.close();process.exit(0);});
