// Plays the whole night as a pilot would, at speed: virtual clock, no rendering, a simple bot on the real controls.
// Reports how long each leg takes, how much damage it costs, what the radio said, and where the bot got stuck.
//   node game/qa/play.js <index.html> [--skill=0..1] [--runs=n]
const {launch,open}=require('./lib');const [file,...rest]=process.argv.slice(2);const A=Object.fromEntries(rest.map(s=>s.replace(/^--/,'').split('=')));
(async()=>{const b=await launch();let bad=0;
 for(let run=0;run<(+A.runs||1);run++){
  const p=await open(b,file,{vp:{width:480,height:270},seed:1989+run});
  const r=await p.evaluate(async skill=>{
    // virtual time
    let vt=performance.now();const q=[];let id=1e6;
    window.requestAnimationFrame=()=>0;performance.now=()=>vt;
    window.setTimeout=(f,ms,...a)=>{q.push({id:++id,t:vt+(ms||0),f:()=>f(...a)});return id;};window.clearTimeout=i=>{const k=q.findIndex(x=>x.id===i);if(k>=0)q.splice(k,1);};
    renderPost=()=>{};drawDashMFD=()=>{};drawTacMap=()=>{};updateRevealLights=()=>{};
    const log=[],radio=[];const cr=comRadio;comRadio=(t,u)=>{radio.push([Math.round((vt-T0)/1000),t]);cr(t,u);};
    const T0=vt;startRun();
    const step=()=>{vt+=33.4;for(let i=0;i<q.length;i++)if(q[i].t<=vt){const f=q.splice(i,1)[0].f;i--;f();}loop(vt);if(Math.random()<.17)radioPump();};
    const K=(k,v)=>{keys[k]=!!v;};const legs=[];let cur=null,minHp=100,shots=0,stuck=0,lastProg=vt,lastStage=-1,collisions=0,lastHp=100,dmg=0;
    const fm=flashMsg;flashMsg=(t,c)=>{if(/COLLISION/.test(t))collisions++;fm(t,c);};
    for(let n=0;n<30*60*20&&!document.getElementById('medal');n++){
      step();
      if(hp<lastHp-0.5)dmg+=lastHp-hp;lastHp=hp;
      if(stage!==lastStage){if(cur){cur.t=Math.round((vt-cur.t0)/1000);cur.dmg=Math.round(dmg);cur.kills=gunshipKills-cur.k0;cur.downs=downs-cur.d0;legs.push(cur);}cur={leg:stage+1,t0:vt,k0:gunshipKills,d0:downs};dmg=0;lastStage=stage;lastProg=vt;}
      if(vt-lastProg>240000){log.push('STUCK in leg '+(stage+1)+' at '+[heli.position.x,heli.position.y,heli.position.z].map(Math.round)+' aboard '+aboard.length+' '+(winch.fail||'')+' '+window.__deckState);break;}
      ['KeyA','KeyD','KeyW','KeyS','Space','KeyE','KeyF'].forEach(k=>K(k,0));
      if(interiorMode){if(!dlgLines&&!pendingGive&&!curVenue.visited){const I=getInterior(curVenue.key);fp.x=I.talk.x;fp.z=I.talk.z;}
        if(pendingGive&&!dlgLines){const I=getInterior(curVenue.key);fp.x=I.mapPos.x;fp.z=I.mapPos.z+0.6;}
        if(curVenue.visited&&!dlgLines)K('KeyX',1);else if(n%40===0)K('KeyF',1);
        continue;}
      if(window.__down||window.__intro)continue;
      const v=activeVenue(),c=stagePendingCrew()[0];let T=null,y=0,R=0,land=false;
      if(aboard.length){const D=nearestDrop();T=D.pos;y=D.pos.y+4;R=D.ship?9:4;land=true;}
      else if(c){T={x:c.x,z:c.z};y=(c.y||0)+13;R=5;}
      else if(v){T=v;y=7;R=7;if(nearestVenue())K('KeyE',1);}
      if(!T)continue;
      const dx=T.x-heli.position.x,dz=T.z-heli.position.z,d=Math.hypot(dx,dz);
      let want=Math.atan2(-dx,-dz);
      const e=enemies.filter(e=>e.hp>0&&!e.fall&&!e.leaving).sort((a,b)=>a.m.position.distanceTo(heli.position)-b.m.position.distanceTo(heli.position))[0];
      const fight=e&&skill>0.3&&!(winch.crew)&&hp>45&&e.kind!=='boat'&&e.m.position.distanceTo(heli.position)<200&&!(LEG.clock>0);
      if(fight)want=Math.atan2(-(e.m.position.x-heli.position.x),-(e.m.position.z-heli.position.z));
      const aim=enemies.find(e=>e.st==='aim');if(aim&&!winch.crew&&Math.random()<0.98&&skill>0.5&&aim.stT<0.35)want+=1.0;
      let da=want-yaw;da=Math.atan2(Math.sin(da),Math.cos(da));
      if(Math.abs(da)>0.06)K(da>0?'KeyA':'KeyD',1);
      if(d>R)window.__throttleTarget=fight?0.7:(Math.abs(da)>0.7?0.25:d>70?1:d>25?0.5:0.22);else window.__throttleTarget=0;
      if(d>R&&d<40&&window.__throttleTarget>.22&&Math.abs(da)>0.35)window.__throttleTarget=0;
      const fx=-Math.sin(yaw),fz=-Math.cos(yaw),s=30*window.__throttle;let top=0;for(const k of [0,.5,1,1.6,2.3])top=Math.max(top,bldTop(heli.position.x+fx*s*k,heli.position.z+fz*s*k,7));
      let wy=d<28&&!fight?y:Math.max(y,top+10,fight?Math.min(120,e.m.position.y-2):28);
      if(d<28&&!fight&&top>y&&bldTop(heli.position.x,heli.position.z,4)>y)wy=Math.max(y,bldTop(heli.position.x,heli.position.z,4)+6);
      const dy=wy-heli.position.y;if(Math.abs(dy)>1.2)K(dy>0?'KeyW':'KeyS',1);
      if(e){let a=Math.atan2(-(e.m.position.x-heli.position.x),-(e.m.position.z-heli.position.z))-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)<1&&e.m.position.distanceTo(heli.position)<(200)){K('Space',Math.random()<0.4+skill);}}
      minHp=Math.min(minHp,hp);
    }
    return {legs,log,radio,downs,score,gunshipKills,collisions,total:Math.round((vt-T0)/1000),done:missionDone,roofs:CREW.map(c=>c.roof),lz:window.__LZs.length};
  },A.skill===undefined?0.8:+A.skill);
  console.log('RUN',run,JSON.stringify({done:r.done,total:r.total,downs:r.downs,kills:r.gunshipKills,score:r.score,collisions:r.collisions,roofs:r.roofs,lz:r.lz}));
  r.legs.forEach(l=>console.log('  leg',l.leg,l.t+'s','damage',l.dmg,'kills',l.kills,'downs',l.downs));r.log.forEach(l=>console.log('  !!',l));
  if(A.radio)r.radio.forEach(l=>console.log('   ',l[0]+'s',l[1]));
  if(p.errs.length)console.log('  errors',p.errs.slice(0,4));if(!r.done||p.errs.length)bad++;await p.context().close();}
 await b.close();process.exit(bad?1:0);})().catch(e=>{console.error(e);process.exit(1);});
