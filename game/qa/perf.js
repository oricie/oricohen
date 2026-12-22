// Relative cost: draw calls, triangles, JS time per frame and GPU-ish time per frame (software renderer: compare builds, ignore absolute fps).
//   node game/qa/perf.js <index.html> [more.html ...]
const {launch,open,start,frames}=require('./lib');
(async()=>{const b=await launch();for(const f of process.argv.slice(2)){
  const p=await open(b,f,{vp:{width:960,height:540}});await start(p);await frames(p,5);
  const r=await p.evaluate(()=>new Promise(res=>{let calls=0,tris=0,ren=0,gpu=0;const o=renderer.render.bind(renderer);
    renderer.render=(s,c)=>{const t=performance.now();o(s,c);gpu+=performance.now()-t;calls+=renderer.info.render.calls;tris+=renderer.info.render.triangles;ren++;};
    const R=[],t0=performance.now();let n=0;const tick=()=>{R.push([calls,tris,ren,gpu]);calls=tris=ren=gpu=0;if(++n<24)requestAnimationFrame(tick);else{renderer.render=o;R.shift();
      const m=i=>R.reduce((a,x)=>a+x[i],0)/R.length;const gl=renderer.getContext();gl.finish();
      res({drawCalls:Math.round(m(0)),maxCalls:Math.max(...R.map(x=>x[0])),kTris:Math.round(m(1)/1000),renders:+m(2).toFixed(1),submitMs:+m(3).toFixed(1),frameMs:Math.round((performance.now()-t0)/n),
        textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,programs:renderer.info.programs.length,pixelRatio:renderer.getPixelRatio()});}};requestAnimationFrame(tick);}));
  console.log(f,JSON.stringify(r),p.errs.length?p.errs.slice(0,2):'');await p.context().close();}
 await b.close();})().catch(e=>{console.error(e);process.exit(1);});
