// The one place where the cockpit reads the game. Everything the panels and the visor show comes from here; each field has a fallback,
// so an older or newer game.js (three weapons or five, one marker or a list) works the same. ctx: {S,I,hud,H,U,buildings,SX,SZ,au}
export const STEPS=[0,11,19,27,37];   // metres a second at each speed step (pilot.js)
const FULL=[1,38,8,14,6];
export function pitState(ctx){const{S,I,hud}=ctx,game=()=>window.G3&&window.G3.game;
  const W=[['30 MM','GUN','gun'],['ROCKETS','RKT','rocket'],['HELLFIRE','HF','hell'],['NAILS','NAIL','nail'],['FIREWORK','FIRE','fire']].map(([name,short,kind],i)=>({n:i+1,name,short,kind,have:i<3,count:i?0:Infinity,full:FULL[i]}));
  const s={weps:W,wp:1,w:W[0],G:null,sel:null,lock:0,heat:0,over:false,hp:100,foes:[],mark:null,places:[],course:null,home:null,armed:true,gear:3,flares:-1,phase:'',free:false,hoist:false,kmh:0,gnd:0,hdg:0,aimed:null,title:'',msl:0,friends:0,t:0};let slow=0,heat=0,dry=0;
  s.read=(G,dt)=>{s.G=G;s.t+=dt;const g=game();const c=[Infinity,G.rk,G.hf,G.nl,G.fw];
    for(let i=0;i<W.length;i++){const w=W[i];w.have=G.have?!!G.have[i+1]:i<3;w.count=c[i]===undefined?0:c[i];if(w.count!==Infinity&&w.count>w.full)w.full=w.count;}
    s.wp=I.wep||G.wp||1;s.w=W[s.wp-1]||W[0];s.sel=G.sel;s.gear=I.gear??3;s.lock=G.lock||0;heat=Math.max(0,Math.min(1,heat+(I.fire?.16:-.3)*dt));s.heat=G.gh===undefined?heat:G.gh;s.over=!!G.over;s.hp=G.hp;s.foes=G.foes;s.mark=G.mark;s.flares=G.fl===undefined?-1:Math.floor(G.fl);
    s.hoist=!!G.hoistOn;s.msl=G.msl!==undefined&&G.msl<150?G.msl:0;s.kmh=Math.hypot(S.v,S.vx||0)*3.6;s.gnd=Math.max(0,S.p.y-(S.gnd||0)-2);s.hdg=((-S.yaw*57.29578)%360+360)%360;s.friends=G.rescued?G.rescued.size:0;
    let a=null;for(let i=0;i<s.foes.length;i++){const e=s.foes[i];if(e.hp>0&&!e.gone&&(e.st==='aim'||e.st==='fire')){a=e;break;}}s.aimed=a;
    if((slow-=dt)<=0){slow=.8;s.phase=g?g.phase:'';s.home=g&&g.HOME;s.free=s.phase==='free';s.places=g&&g.targets&&s.free?g.targets():G.marks||s.places;if(!s.free&&!G.marks)s.places=[];s.course=G.course;}};
  s.arm=n=>{const g=game(),w=W[n-1];if(!w||!w.have)return false;if(g&&g.arm)g.arm(n);else{I.wep=n;hud.weapon(n);}return true;};
  s.shift=d=>{if(s.G.mode!=='play'||S.hold)return;const n=Math.max(0,Math.min(4,(I.gear??3)+d));I.gear=n;if(hud.gear)hud.gear(n);};
  // where to go when a rack is empty
  s.rearm=0;s.empty=(dt,bot)=>{s.rearm=Math.max(0,s.rearm-dt);if(s.wp>1&&s.w.count===0){dry+=dt;if(dry>.75&&!bot){dry=0;s.rearm=9;s.arm(1);return true;}}else dry=0;return false;};
  s.next=()=>{for(let k=1;k<=W.length;k++){const n=(s.wp-1+k)%W.length+1;if(s.arm(n))return;}};
  s.choose=p=>{const g=game();if(p&&p.id!==undefined&&g&&g.set&&s.free){g.set(p.id);slow=0;return true;}return false;};
  return s;}
