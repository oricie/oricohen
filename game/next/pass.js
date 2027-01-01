// node pass.js <dir>: KUROTATSU shown after the first mission, three moments, and that play goes on after it
const P=require('./play.js'),{chromium}=require('playwright');const [,,out]=process.argv;
P.server.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:P.args}),p=await b.newPage({viewport:{width:960,height:540}});p.setDefaultTimeout(200000);const E=[];p.on('pageerror',e=>E.push(String(e.stack||e).slice(0,400)));
 await p.addInitScript('window.__bot=1;window.__shot=1');await p.addInitScript(P.pilot);await p.goto(`http://127.0.0.1:${P.server.address().port}/index.html`);await p.waitForFunction(()=>window.__ready||window.__err);
 await p.evaluate(()=>{const g=G3.game;g.start('Pilot',true);G3.Q.s=.8;g.jump('free');g.G.rescued.add('DUSTY');g.pass(()=>{window.__on=1;});});
 for(const [n,t] of [[1,1],[2,1.5],[3,2]]){await p.evaluate(t=>{for(let i=0;i<t*30;i++)G3.tick(1/30);for(let i=0;i<2;i++){G3.tick(1/60);S.view&&S.view(G3.cam,1/60);G3.draw(1/60);}},t);await p.waitForTimeout(600);await p.screenshot({path:`${out}/pass${n}.png`});}
 console.log(await p.evaluate(()=>{for(let i=0;i<60;i++)G3.tick(1/30);return'went on: '+!!window.__on+', camera free: '+!!S.free+', phase '+G3.game.phase;}));
 console.log(E.join('\n')||'ok');await b.close();process.exit(0);});
