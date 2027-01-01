// Shared helpers for the QA scripts. Headless Chromium on a software renderer: slow, so every wait is generous.
//   NODE_PATH=/opt/node22/lib/node_modules node game/qa/<script>.js ...
const path=require('path'),{chromium}=require('playwright');
const EXE=process.env.CHROME||'/opt/pw-browsers/chromium';
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'];
const T=600000;
// Pages are served over http, not file://, so scanned textures are same-origin and WebGL may read them.
const http=require('http'),fs=require('fs');const MIME={html:'text/html; charset=utf-8',js:'text/javascript',jpg:'image/jpeg',png:'image/png',webp:'image/webp',glb:'model/gltf-binary',json:'application/json'};
const serve=()=>new Promise(res=>{const s=http.createServer((q,r)=>{const f=decodeURIComponent(q.url.split('?')[0]);fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':MIME[f.split('.').pop()]||'application/octet-stream'});r.end(e?'':d);});}).listen(0,'127.0.0.1',()=>res(s));});
let server=null;
const launch=async()=>{server=server||await serve();server.unref();return chromium.launch({executablePath:EXE,args:ARGS});};
// Seeds Math.random before any game code runs, so two builds draw the same city and shots compare 1:1.
const seedScript=seed=>`(()=>{let a=${seed}>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};})();`;
async function open(b,file,o={}){
  const ctx=await b.newContext({viewport:o.vp||{width:1280,height:720},deviceScaleFactor:o.dsf||1,hasTouch:!!o.touch,isMobile:!!o.touch});
  const p=await ctx.newPage();p.setDefaultTimeout(T);p.errs=[];
  p.on('pageerror',e=>p.errs.push('page: '+(e.stack||e.message).slice(0,500)));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_|CERT|Failed to load resource/.test(m.text()))p.errs.push('console: '+m.text().slice(0,500));});
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());                       // fonts etc: never wait on the network
  await p.addInitScript(seedScript(o.seed||1989));
  await p.goto(`http://127.0.0.1:${server.address().port}`+path.resolve(file)+(o.q||''),{waitUntil:'domcontentloaded',timeout:T});
  await p.waitForFunction(()=>!!document.getElementById('startBtn')&&typeof loop==='function',null,{timeout:T});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  return p;
}
const frames=(p,n)=>p.evaluate(n=>new Promise(r=>{const f=()=>n--<=0?r():requestAnimationFrame(f);f();}),n);
async function start(p){               // take off and skip the opening descent
  await p.evaluate(()=>{startRun();window.__intro=null;heli.position.set(SPAWN.x,SPAWN.y,SPAWN.z);yaw=SPAWN.yaw;window.__throttleTarget=0;window.__throttle=0;});
  await frames(p,3);
}
module.exports={launch,open,start,frames,T};
