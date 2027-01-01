// Picture quality: three tiers plus auto. Auto picks a start from the graphics card's name and a short benchmark behind the loading screen,
// then holds still. It steps down when frames are late, in an order that keeps the picture sharp, and climbs back rarely.
// Sharpness is not for sale: the scene has as many pixels as the window (px is a ceiling for very large ones), with multisampled edges and nothing carried over from frame to frame.
export const TIERS={
  high:  {px:8.6e6,samples:4,fmt:'11',aoScale:.5,aoTaps:11,contact:9,air:10,ssr:12,probe:128,pEvery:2,bloomDiv:2,sharp:.10,mirror:.5,mEvery:1,mFar:700,shadow:2048,sExt:130,sEvery:2,detail:520,ao:true},
  medium:{px:4.0e6,samples:4,fmt:'11',aoScale:.5,aoTaps:8, contact:7,air:6, ssr:8, probe:64, pEvery:3,bloomDiv:2,sharp:.10,mirror:.40,mEvery:2,mFar:520,shadow:2048,sExt:130,sEvery:2,detail:400,ao:true},
  low:   {px:2.4e6,samples:2,fmt:'11',aoScale:.5,aoTaps:6, contact:0,air:0, ssr:0, probe:64, pEvery:6,bloomDiv:4,sharp:.10,mirror:.30,mEvery:3,mFar:450,shadow:1024,sExt:95, sEvery:3,detail:240,ao:false}};
const ORDER=['low','medium','high'];
// steps inside a tier, mildest first; every entry keeps the ones before it. Sharpness goes last.
const STEPS=[{},{aoTaps:6},{mEvery:1,mirror:.75},{sEvery:2,pEvery:2},{contact:0,air:6},{ssr:0},{ao:false},{bloomDiv:4,air:0},{mEvery:1,mirror:.75,detail:.9},{s:.95},{s:.90}];   // the picture never falls under 90% of its tier: effects go first, and before any pixel is given up the next tier's lighter effects are tried
// on a computer light goes last (owner, 31 Dec: "it is all light"; and it has to be fast): small savings, then pixels, and only then shadows and reflections
const DESK=[{},{aoTaps:7},{mEvery:1,mirror:.75},{px:4.8e6},{sEvery:2,pEvery:2,air:7},{px:3.6e6},{px:2.8e6},{aoTaps:6,contact:6,ssr:9},{px:2.2e6},{contact:0,detail:.85},{px:1.7e6},{ssr:0,air:5},{ao:false},{px:1.3e6,bloomDiv:4,air:0}];
export class Quality{
  constructor(ren,apply){this.ren=ren;this.apply=apply;this.tier='high';this.auto=true;this.L=0;this.s=1;this.hold=0;this.good=0;this.bad=0;this.wait=16;this.cap=99;this.t=new Float32Array(36);this.k=0;this.ms=0;this.gpu=0;this.fails=0;this.qs=[];this.qi=0;this.active=null;
    const g=this.g=ren.getContext();this.ext=g.getExtension('EXT_disjoint_timer_query_webgl2');const d=g.getExtension('WEBGL_debug_renderer_info');this.name=String((d&&g.getParameter(d.UNMASKED_RENDERER_WEBGL))||g.getParameter(g.RENDERER));
    const url=new URLSearchParams(location.search).get('q');let sv=null;try{sv=localStorage.getItem('ont.q');if(this.desk&&sv&&!localStorage.getItem('ont.q9')){localStorage.removeItem('ont.q');sv=null;}localStorage.setItem('ont.q9','1');}catch(e){}const want=TIERS[url]?url:TIERS[sv]?sv:null;
    if(want){this.tier=want;this.auto=false;}else this.tier=window.__shot?'high':this.guess();if(window.__shot)this.auto=false;if(this.desk&&this.auto)try{const v=(localStorage.getItem('ont.L')||'').split('|');if(v[0]===this.name&&v[1]>=0){this.L=Math.min(DESK.length-1,+v[1]);this.known=true;}}catch(e){}this.set();}   // what this card settled on last time is where it starts
  // on a computer the picture is always HIGH, at the full pixels of the screen (owner, December). When frames are late only things that nobody sees are taken away: rays, soft extras, how often a mirror is drawn
  get desk(){return!/mali|adreno|powervr|videocore|swiftshader|llvmpipe|software|basic render/i.test(this.name)&&(Math.min(screen.width,screen.height)>=900||matchMedia('(pointer:fine)').matches&&!/android|iphone|ipad/i.test(navigator.userAgent));}
  guess(){if(this.desk)return'high';const n=this.name,px=innerWidth*innerHeight*Math.min(4,(devicePixelRatio||1)**2);
    if(/swiftshader|llvmpipe|software|basic render|mali|adreno|powervr|videocore/i.test(n))return'low';
    if(/nvidia|geforce|quadro|rtx|gtx|radeon (rx|pro)|\barc\b.*(a|b)\d|apple m\d/i.test(n))return'high';
    if(/intel/i.test(n))return/iris|arc|xe/i.test(n)?'medium':px>4e6?'low':'medium';return'medium';}
  set(){const c={...TIERS[this.tier]};let s=1;const D=this.desk&&this.auto,ST=D?DESK:STEPS;c.bays=this.tier==='low'?40:this.tier==='medium'?55:this.L>(D?8:5)?52:66;/* solid bays past this give a pixel or two and cost a quarter million triangles */for(let i=1;i<=this.L;i++){const q=ST[i];if(q.px)c.px=Math.min(c.px,q.px);if(q.ssr&&c.ssr)c.ssr=Math.min(c.ssr,q.ssr);if(q.contact&&c.contact)c.contact=Math.min(c.contact,q.contact);if(q.s)s=q.s;if(q.aoTaps)c.aoTaps=Math.min(c.aoTaps,q.aoTaps);if(q.ao===false)c.ao=false;if(q.mirror){c.mirror*=q.mirror;c.mEvery+=q.mEvery;}if(q.sEvery)c.sEvery*=q.sEvery;if(q.pEvery)c.pEvery*=q.pEvery;if(q.ssr===0)c.ssr=0;if(q.detail)c.detail*=q.detail;if(q.contact===0)c.contact=0;if(q.air!==undefined)c.air=Math.min(c.air,q.air);if(q.bloomDiv)c.bloomDiv=q.bloomDiv;}
    if(/mali|adreno|powervr|videocore|apple gpu/i.test(this.name)&&Math.min(screen.width,screen.height)<900){c.px*=.5;}   // small screens in the hand
    if(D&&this.sure)try{localStorage.setItem('ont.L',this.name+'|'+this.L);}catch(e){}
    this.s=s;this.c=c;this.k=0;this.good=this.bad=0;this.hold=.7;this.apply(c,s);}
  label(){return(this.auto?'AUTO ':'')+this.tier.toUpperCase();}
  cycle(){const o=['auto','high','medium','low'],i=o.indexOf(this.auto?'auto':this.tier),n=o[(i+1)%4];this.L=0;this.fails=0;this.wait=16;this.cap=99;this.ref=0;this.justUp=false;if(n==='auto'){this.auto=true;this.tier=this.best||this.guess();}else{this.auto=false;this.tier=n;}try{n==='auto'?localStorage.removeItem('ont.q'):localStorage.setItem('ont.q',n);}catch(e){}this.set();return this.label();}
  rank(){return ORDER.indexOf(this.tier)*10+9-this.L;}
  down(n=1){if(this.desk&&this.auto){const was=this.L;this.L=Math.min(DESK.length-1,this.L+n);if(this.L!==was)this.set();return;}this.L+=n;const top=STEPS.length-1;if(this.L>top||(this.L>8&&this.tier!=='low')){const i=ORDER.indexOf(this.tier);if(i>0){this.cap=i*10;this.tier=ORDER[i-1];this.L=0;}else this.L=top;}this.set();}
  up(){ // never back to something that has already failed tonight
    if(this.L>0){if(this.rank()+1>=this.cap)return false;this.L--;}else{const i=ORDER.indexOf(this.tier);if(i>=2||(i+1)*10+7>=this.cap)return false;this.tier=ORDER[i+1];this.L=2;}this.set();return true;}
  // cost of one finished frame, read back so the card cannot defer it
  async benchmark(draw){if(!this.auto)return;if(this.known){draw();this.best=this.tier;this.hold=2;this.sure=true;return;}const px=new Uint8Array(4),g=this.g,t0=performance.now();const one=async()=>{draw();if(g.isGPU){g.flush(true);await g.q.onSubmittedWorkDone();}else g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);};
    for(let guard=0;guard<6&&performance.now()-t0<(this.desk?700:1100);guard++){await one();const a=[];const t1=performance.now();while(a.length<5&&performance.now()-t1<200){const t=performance.now();await one();a.push(performance.now()-t);}a.sort((x,y)=>x-y);const m=a[a.length>>1];this.bench=m;await new Promise(r=>setTimeout(r,0));
      if(m>45&&this.tier!=='low'&&!this.desk){this.tier='low';this.L=0;this.set();}else if(m>13.5)this.down(this.desk?(m>45?5:m>32?3:m>22?2:1):m>26?3:m>18?2:1);else if(m<6&&this.tier!=='high'){this.tier=ORDER[ORDER.indexOf(this.tier)+1];this.L=0;this.set();}else break;}
    this.best=this.tier;this.hold=2;this.sure=true;if(this.desk)this.set();}
  begin(){if(!this.ext||!this.auto)return;if(this.qi++%6)return;const g=this.g,q=g.createQuery();g.beginQuery(this.ext.TIME_ELAPSED_EXT,q);this.active=q;}
  end(){const g=this.g;if(this.active){g.endQuery(this.ext.TIME_ELAPSED_EXT);this.qs.push(this.active);this.active=null;}
    while(this.qs.length&&g.getQueryParameter(this.qs[0],g.QUERY_RESULT_AVAILABLE)){const q=this.qs.shift();if(!g.getParameter(this.ext.GPU_DISJOINT_EXT)){const v=g.getQueryParameter(q,g.QUERY_RESULT)/1e6;if(v>0&&v<400)this.gpu=this.gpu?this.gpu+(v-this.gpu)*.15:v;}g.deleteQuery(q);}}
  frame(ms){if(ms>240)return;if(this.hold>0){this.hold-=ms/1000;return;}this.t[this.k++]=ms;if(this.k<36)return;this.k=0;this.t.sort();this.ms=this.t[18];if(!this.auto)return;
    const g=this.gpu,late=g?(g>15.2&&this.ms>17.6):this.ms>19.2,room=g?g<(this.desk?11.8:8.2):this.ms<17.4;
    if(late){this.good=0;if(++this.bad>=2||this.ms>27){ // three steps without any gain: the card is not the limit, so give the picture back and stop trying
        if(this.ref&&this.steps>=3&&this.ms>this.ref*.93){this.tier=this.rt;this.L=this.rl;this.ref=0;this.steps=0;this.set();this.hold=900;return;}
        if(!this.ref){this.ref=this.ms;this.rt=this.tier;this.rl=this.L;this.steps=0;}this.steps++;if(this.justUp){this.cap=this.rank();this.wait*=2;this.justUp=false;this.ref=0;this.down(this.tier!==this.upFrom?99:1);return;}this.down(this.desk?(this.ms>45?5:this.ms>30?3:this.ms>22?2:1):this.ms>45?3:this.ms>27?2:1);}}
    else{this.bad=0;this.ref=0;if(this.justUp&&this.good>=15)this.justUp=false;if(room&&(this.L>0||this.tier!=='high')){if(++this.good>=this.wait*2.5){this.good=0;this.upFrom=this.tier;if(this.up())this.justUp=true;}}else this.good=0;}}
}
