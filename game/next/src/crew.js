// The five of RAVEN 2-1: who they are, what they say, and their Department of the Army photographs.
export const CREW=[
  {id:'DUSTY',name:'HAYES, J.',rank:'WO1',role:'CO-PILOT',face:{skin:'#e8bf9c',hair:'#6a4a2c',iris:'#4a5a66',style:'part',plate:'HAYES',fw:26,jw:18,chin:112,brow:2.2,ribbons:1}},
  {id:'SPARKS',name:'MARTINEZ, R.',rank:'SGT',role:'GUNNER',face:{skin:'#c08a62',hair:'#1a120c',iris:'#2a1a12',style:'buzz',plate:'MARTINEZ',fw:28,jw:21,chin:113,brow:3.4,stache:true,ribbons:2}},
  {id:'BULL',name:"O'BRIEN, T.",rank:'MSGT',role:'CREW CHIEF',face:{skin:'#e8b494',hair:'#9a5a3a',iris:'#5a6a74',style:'recede',plate:"O'BRIEN",fw:29,jw:23,chin:115,brow:2.8,stache:true,age:.8,freckles:true,stubble:true,ribbons:3}},
  {id:'ROSIE',name:'WASHINGTON, D.',rank:'CPL',role:'MEDIC',face:{skin:'#7c5238',hair:'#120a06',iris:'#1e120c',style:'bun',sheen:true,plate:'WASHINGTON',fw:25,jw:16,chin:110,brow:2,female:true,earring:true,ribbons:1}},
  {id:'DOC',name:'KOWALSKI, K.',rank:'SSGT',role:'ENGINEER',face:{skin:'#e6bc9a',hair:'#8a744c',iris:'#6a7a88',style:'flattop',plate:'KOWALSKI',fw:28,jw:22,chin:114,brow:1.8,glasses:true,ribbons:2}},
];
// Painted as black-and-white prints with soft shadows: official photograph, Class A coat, studio sweep, grain.
const _avCache={};
const _hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const _mix=(a,b,t)=>{const A=_hx(a),B=_hx(b);return `rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')})`;};
// a soft-edged shape: the path is drawn far off-canvas and only its blurred shadow lands here
function _soft(g,blur,col,path){g.save();const k=g.getTransform().a;g.shadowColor=col;g.shadowBlur=blur*k;g.shadowOffsetX=2000*k;g.translate(-2000,0);g.fillStyle='#000';g.beginPath();path(g);g.fill();g.restore();}
function _ell(x,y,rx,ry,r){return g=>g.ellipse(x,y,rx,ry,r||0,0,7);}
function crewAvatar(c){
  if(_avCache[c.id])return _avCache[c.id];
  const S=160,cv=document.createElement('canvas');cv.width=cv.height=S;
  const g=cv.getContext('2d'),F=c.face,cx=80;
  const fw=F.fw||27, jw=F.jw||19, chinY=F.chin||113, skin=F.skin;
  // studio sweep, brighter behind the head
  g.fillStyle='#6c7074';g.fillRect(0,0,S,S);
  g.fillStyle=(()=>{const r=g.createRadialGradient(62,50,8,80,80,120);r.addColorStop(0,'#a8acb0');r.addColorStop(1,'#3e4246');return r;})();g.fillRect(0,0,S,S);
  g.save();g.translate(80,70);g.scale(1.32,1.32);g.translate(-80,-70);
  // ---- Class A coat, shirt, tie ----
  const coat='#4c5242';
  g.fillStyle=coat;g.beginPath();g.moveTo(0,S);g.lineTo(0,142);g.quadraticCurveTo(4,128,26,123);g.lineTo(60,116);g.lineTo(100,116);g.lineTo(134,123);g.quadraticCurveTo(156,128,S,142);g.lineTo(S,S);g.closePath();g.fill();
  g.fillStyle='rgba(255,255,255,.07)';g.beginPath();g.moveTo(0,150);g.quadraticCurveTo(8,130,28,125);g.lineTo(40,123);g.lineTo(20,S);g.lineTo(0,S);g.fill();
  // neck, in shadow under the jaw
  g.fillStyle=_mix(skin,'#1a0c06',0.25);g.beginPath();g.moveTo(cx-15,96);g.lineTo(cx+15,96);g.lineTo(cx+16,126);g.lineTo(cx-16,126);g.fill();
  _soft(g,8,'rgba(0,0,0,.45)',_ell(cx+2,112,18,7));
  // shirt collar points and the tie (women wore the black neck tab — same read at this size)
  g.fillStyle='#c4c2a4';
  g.beginPath();g.moveTo(cx-17,114);g.lineTo(cx,131);g.lineTo(cx-9,138);g.lineTo(cx-20,122);g.fill();
  g.beginPath();g.moveTo(cx+17,114);g.lineTo(cx,131);g.lineTo(cx+9,138);g.lineTo(cx+20,122);g.fill();
  g.fillStyle='#141414';g.beginPath();g.moveTo(cx-4,128);g.lineTo(cx+4,128);g.lineTo(cx+3,136);g.lineTo(cx-3,136);g.fill();
  if(!F.female){g.beginPath();g.moveTo(cx-3,136);g.lineTo(cx+3,136);g.lineTo(cx+6,S);g.lineTo(cx-6,S);g.fill();}
  // notched lapels with their edge shadows
  [-1,1].forEach(sd=>{g.fillStyle='#565d4a';g.beginPath();g.moveTo(cx+sd*20,116);g.lineTo(cx+sd*2,150);g.lineTo(cx+sd*6,S);g.lineTo(cx+sd*34,S);
      g.lineTo(cx+sd*28,140);g.lineTo(cx+sd*36,134);g.lineTo(cx+sd*30,124);g.closePath();g.fill();
    g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1.2;g.beginPath();g.moveTo(cx+sd*20,116);g.lineTo(cx+sd*2,150);g.lineTo(cx+sd*6,S);g.stroke();
    // "U.S." disc on the collar, branch disc on the lapel
    g.fillStyle='#d8bd70';g.beginPath();g.arc(cx+sd*24,126,3.6,0,7);g.fill();g.beginPath();g.arc(cx+sd*20,143,3.6,0,7);g.fill();
    g.fillStyle='rgba(60,40,10,.6)';g.fillRect(cx+sd*24-2,125.5,4,1);g.fillRect(cx+sd*20-2,142.5,4,1);});
  // nameplate (subject's right) and ribbon rack (subject's left)
  g.fillStyle='#0c0c0c';g.fillRect(22,146,28,6);g.fillStyle='#e8e8e8';g.font='bold 5px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(F.plate,36,149.2);
  const rib=[['#c8202c','#f0f0f0','#1d3c8a'],['#e0b020','#1d6a3a','#c8202c'],['#1d3c8a','#e0b020','#f0f0f0']];
  for(let r=0;r<(F.ribbons||2);r++)for(let k=0;k<3;k++){const x=108+k*8,y=150-r*4.4;const cs=rib[(r+k+F.plate.length)%3];
    cs.forEach((cc,i)=>{g.fillStyle=cc;g.fillRect(x+i*2.4,y,2.4,3.6);});}
  // ---- ears ----
  [-1,1].forEach(sd=>{g.fillStyle=_mix(skin,'#1a0c06',0.12);g.beginPath();g.ellipse(cx+sd*(fw+2),80,5,9.5,sd*0.12,0,7);g.fill();
    _soft(g,3,'rgba(0,0,0,.35)',_ell(cx+sd*(fw+2.5),80,2.4,5.5));
    if(F.earring){g.fillStyle='#f4f0e0';g.beginPath();g.arc(cx+sd*(fw+2),88.5,1.4,0,7);g.fill();}});
  // ---- the head ----
  const face=gg=>{gg.moveTo(cx-fw,60);gg.bezierCurveTo(cx-fw-1,76,cx-fw+1,90,cx-jw-3,101);gg.quadraticCurveTo(cx-jw*0.55,chinY+1,cx,chinY);
    gg.quadraticCurveTo(cx+jw*0.55,chinY+1,cx+jw+3,101);gg.bezierCurveTo(cx+fw-1,90,cx+fw+1,76,cx+fw,60);gg.bezierCurveTo(cx+fw,40,cx+12,33,cx,33);gg.bezierCurveTo(cx-12,33,cx-fw,40,cx-fw,60);};
  g.fillStyle=skin;g.beginPath();face(g);g.fill();
  g.save();g.beginPath();face(g);g.clip();
  // key light from camera-left: lit cheek, shaded far side, modelling under cheekbones and jaw
  g.fillStyle=(()=>{const l=g.createLinearGradient(cx-fw,0,cx+fw,0);l.addColorStop(0,'rgba(255,244,232,.12)');l.addColorStop(0.42,'rgba(255,244,232,0)');l.addColorStop(0.68,'rgba(30,14,6,.12)');l.addColorStop(1,'rgba(30,14,6,.5)');return l;})();g.fillRect(0,0,S,S);
  g.save();g.shadowColor='rgba(30,12,4,.6)';g.shadowBlur=14;g.fillStyle='#000';g.beginPath();g.rect(-60,-60,280,280);face(g);g.fill('evenodd');g.restore();
  _soft(g,10,F.female?'rgba(255,240,226,.32)':'rgba(255,248,236,.22)',_ell(cx-7,50,13,8));
  _soft(g,8,'rgba(255,248,236,.2)',_ell(cx-15,84,7,6));
  [-1,1].forEach(sd=>_soft(g,7,'rgba(40,18,8,.22)',_ell(cx+sd*17,94,5,7,sd*-0.3)));
  if(F.sheen){_soft(g,6,'rgba(255,236,220,.32)',_ell(cx-6,48,9,4));_soft(g,5,'rgba(255,236,220,.3)',_ell(cx-15,80,5,3.5));_soft(g,5,'rgba(255,236,220,.18)',_ell(cx+15,80,4,3));_soft(g,3,'rgba(255,236,220,.35)',_ell(cx-1,80,1.6,6));}
  _soft(g,9,'rgba(40,18,8,.32)',_ell(cx,chinY+4,22,6));
  if(F.stubble)_soft(g,6,'rgba(30,24,20,.16)',g=>{g.moveTo(cx-jw-2,94);g.quadraticCurveTo(cx,chinY+8,cx+jw+2,94);g.lineTo(cx+jw-4,104);g.quadraticCurveTo(cx,chinY+2,cx-jw+4,104);g.closePath();});
  if(F.age>0.5){g.strokeStyle='rgba(60,30,18,.22)';g.lineWidth=0.9;for(let i=0;i<3;i++){g.beginPath();g.moveTo(cx-14,47+i*4);g.quadraticCurveTo(cx,45+i*4,cx+14,47+i*4);g.stroke();}
    [-1,1].forEach(sd=>{g.beginPath();g.moveTo(cx+sd*8,91);g.quadraticCurveTo(cx+sd*14,97,cx+sd*13,104);g.stroke();
      for(let i=0;i<2;i++){g.beginPath();g.moveTo(cx+sd*21,72+i*2.5);g.lineTo(cx+sd*25,71+i*3.5);g.stroke();}});}
  if(F.freckles){for(let i=0;i<22;i++){g.fillStyle='rgba(120,60,30,.16)';g.beginPath();g.arc(cx+(Math.random()-.5)*36,80+Math.random()*10,0.7,0,7);g.fill();}}
  g.restore();
  // ---- eyes: sockets, whites, iris, lid line, catchlight ----
  const ey=72,ex=F.eyeX||12;
  [-1,1].forEach(sd=>_soft(g,6,sd<0?'rgba(50,24,12,.3)':'rgba(40,18,8,.42)',_ell(cx+sd*ex,ey-1,9,5.5)));
  [-1,1].forEach(sd=>{const x=cx+sd*ex;
    g.fillStyle='#d4ccc4';g.beginPath();g.ellipse(x,ey,5.8,2.5,0,0,7);g.fill();
    g.strokeStyle='rgba(40,18,8,.35)';g.lineWidth=0.8;g.beginPath();g.ellipse(x,ey-1.2,6.2,3.6,0,Math.PI*1.12,Math.PI*1.88);g.stroke();
    g.fillStyle=F.iris||'#3a2a20';g.beginPath();g.arc(x+0.3,ey+0.1,2.3,0,7);g.fill();
    g.fillStyle='#0c0806';g.beginPath();g.arc(x+0.3,ey+0.1,1,0,7);g.fill();
    g.strokeStyle='rgba(20,10,6,.85)';g.lineWidth=1.3;g.beginPath();g.ellipse(x,ey+0.6,5.6,2.9,0,Math.PI*1.08,Math.PI*1.92);g.stroke();
    g.strokeStyle='rgba(40,20,10,.25)';g.lineWidth=0.7;g.beginPath();g.ellipse(x,ey-0.4,5.2,2.6,0,Math.PI*0.15,Math.PI*0.85);g.stroke();
    g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(x-0.6,ey-0.6,0.65,0,7);g.fill();});
  // brows: soft mass plus hair strokes
  [-1,1].forEach(sd=>{const x0=cx+sd*5,x1=cx+sd*20,y=64-(F.browUp||0);
    _soft(g,2,F.hair,g=>{g.moveTo(x0,y+1.5);g.quadraticCurveTo(cx+sd*12,y-(F.brow||2.6),x1,y+1);g.lineTo(x1,y+2);g.quadraticCurveTo(cx+sd*12,y,x0,y+1.5+(F.brow||2.6)*0.8);g.closePath();});
    g.strokeStyle=F.hair;g.lineWidth=0.7;for(let i=0;i<9;i++){const t=i/8,x=x0+(x1-x0)*t;g.beginPath();g.moveTo(x,y+2);g.lineTo(x+sd*1.6,y-0.4+Math.abs(t-0.45)*2);g.stroke();}});
  // nose: bridge shadow on the far side, lit tip, the shadow it casts, nostrils
  _soft(g,3,'rgba(40,18,8,.45)',g=>{g.moveTo(cx+2.5,70);g.lineTo(cx+6,70);g.lineTo(cx+8,91);g.lineTo(cx+3,91);g.closePath();});
  _soft(g,3,'rgba(255,248,236,.35)',_ell(cx-1.5,87,3,2.5));
  _soft(g,3,'rgba(40,18,8,.45)',_ell(cx+1,94.5,7,2.2));
  g.fillStyle=_mix(skin,'#140804',0.6);[-1,1].forEach(sd=>{g.beginPath();g.ellipse(cx+sd*4,93,1.8,1,sd*0.3,0,7);g.fill();});
  g.strokeStyle='rgba(40,18,8,.35)';g.lineWidth=0.9;[-1,1].forEach(sd=>{g.beginPath();g.arc(cx+sd*5.5,90.5,2.6,sd<0?Math.PI*0.45:Math.PI*0.05,sd<0?Math.PI*0.95:Math.PI*0.55);g.stroke();});
  // mouth
  const my=101,mw=F.female?9.5:10,lip=_mix(skin,'#7a2c2a',F.female?0.42:0.3);
  g.fillStyle=_mix(skin,'#3a1410',0.35);g.beginPath();g.moveTo(cx-mw,my);g.quadraticCurveTo(cx-4,my-3,cx,my-1.8);g.quadraticCurveTo(cx+4,my-3,cx+mw,my);g.quadraticCurveTo(cx,my+0.8,cx-mw,my);g.fill();
  g.fillStyle=lip;g.beginPath();g.ellipse(cx,my+2.2,mw*0.8,F.female?3:2.3,0,0,Math.PI);g.fill();
  _soft(g,2,'rgba(255,240,230,.3)',_ell(cx-1,my+2.2,4,0.9));
  g.strokeStyle='rgba(30,10,6,.75)';g.lineWidth=1;g.beginPath();g.moveTo(cx-mw,my);g.quadraticCurveTo(cx,my+1.2,cx+mw,my);g.stroke();
  _soft(g,4,'rgba(40,18,8,.3)',_ell(cx,my+7,6,2));
  // the period Army mustache, trimmed inside the corners of the mouth per AR 670-1
  if(F.stache){g.save();g.globalAlpha=0.85;_soft(g,1.8,F.hair,g=>{g.moveTo(cx-10,my-0.2);g.quadraticCurveTo(cx-7,my-6.2,cx-1,my-5.6);g.lineTo(cx,my-4.6);g.lineTo(cx+1,my-5.6);g.quadraticCurveTo(cx+7,my-6.2,cx+10,my-0.2);g.quadraticCurveTo(cx+5,my-2.6,cx,my-2.4);g.quadraticCurveTo(cx-5,my-2.6,cx-10,my-0.2);});g.restore();
    g.strokeStyle=F.hair;g.lineWidth=0.6;for(let i=0;i<16;i++){const x=cx-9+i*1.2;g.beginPath();g.moveTo(x,my-5.5+Math.abs(x-cx)*0.25);g.lineTo(x+(x<cx?-0.6:0.6),my-1.5);g.stroke();}}
  // ---- hair ----
  const hair=F.hair,hl=_mix(hair,'#ffffff',0.25);
  const top=F.style==='flattop'?30:F.style==='bun'?29:32;
  const hairMass=gg=>{
    if(F.style==='flattop'){gg.moveTo(cx-fw-1,60);gg.lineTo(cx-fw-1,40);gg.quadraticCurveTo(cx-fw,top,cx-18,top);gg.lineTo(cx+18,top);gg.quadraticCurveTo(cx+fw,top,cx+fw+1,40);gg.lineTo(cx+fw+1,60);}
    else{gg.moveTo(cx-fw-1.5,62);gg.bezierCurveTo(cx-fw-3,40,cx-14,top,cx,top);gg.bezierCurveTo(cx+14,top,cx+fw+3,40,cx+fw+1.5,62);}
    // the hairline back across the forehead
    const hy=F.style==='recede'?44:F.style==='bun'?45:47;
    if(F.style==='recede'){gg.lineTo(cx+fw-2,54);gg.quadraticCurveTo(cx+18,40,cx+10,hy);gg.quadraticCurveTo(cx,hy+2,cx-10,hy);gg.quadraticCurveTo(cx-18,40,cx-fw+2,54);}
    else if(F.style==='part'){gg.lineTo(cx+fw-1,56);gg.quadraticCurveTo(cx+14,hy-4,cx+2,hy-1);gg.quadraticCurveTo(cx-10,hy-3,cx-fw+1,57);}
    else{gg.lineTo(cx+fw-1,57);gg.quadraticCurveTo(cx+12,hy-3,cx,hy-2);gg.quadraticCurveTo(cx-12,hy-3,cx-fw+1,57);}
    gg.closePath();};
  g.save();g.globalAlpha=F.style==='buzz'||F.style==='flattop'?0.8:1;_soft(g,1.6,hair,hairMass);g.restore();
  g.save();g.beginPath();hairMass(g);g.clip();
  g.fillStyle=(()=>{const l=g.createLinearGradient(cx-fw,0,cx+fw,0);l.addColorStop(0,'rgba(255,255,255,.12)');l.addColorStop(1,'rgba(0,0,0,.3)');return l;})();g.fillRect(0,0,S,S);
  g.strokeStyle=hl;g.globalAlpha=F.style==='bun'?0.35:0.28;g.lineWidth=0.6;
  for(let i=0;i<220;i++){const x=cx-fw+Math.random()*fw*2,y=top+Math.random()*30;const a=F.style==='part'?(x<cx-12?-2.4:-0.7):F.style==='bun'?(x<cx?-2.6:-0.5):-1.57+(Math.random()-.5)*0.6;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(F.style==='bun'?6:2.5),y+Math.sin(a)*(F.style==='bun'?2:2.5));g.stroke();}
  g.globalAlpha=1;
  if(F.style==='part'){g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=0.8;g.beginPath();g.moveTo(cx-12,top+4);g.lineTo(cx-13,48);g.stroke();}
  if(F.style==='bun')_soft(g,4,'rgba(255,255,255,.22)',_ell(cx-8,top+8,10,3,-0.3));
  g.restore();
  // short tapered sides above the ears (men): the sidewall of a regulation cut
  if(!F.female)[-1,1].forEach(sd=>{g.fillStyle=hair;g.globalAlpha=F.style==='buzz'?0.35:0.5;g.beginPath();g.moveTo(cx+sd*(fw+1.5),56);g.lineTo(cx+sd*(fw+0.5),72);g.lineTo(cx+sd*(fw-2.5),72);g.lineTo(cx+sd*(fw-1.5),56);g.fill();g.globalAlpha=1;});
  // birth-control glasses: the Army-issue S9 frames every enlisted engineer wore in 1989
  if(F.glasses){g.strokeStyle='#1e1a16';g.lineWidth=2.6;[-1,1].forEach(sd=>{const x=cx+sd*ex;g.beginPath();g.roundRect?g.roundRect(x-9,ey-6.5,18,12.5,4):g.rect(x-9,ey-6.5,18,12.5);g.stroke();
      g.fillStyle='rgba(220,230,240,.1)';g.fill();g.beginPath();g.moveTo(x+sd*9,ey-4);g.lineTo(cx+sd*(fw+2),ey-2);g.stroke();});
    g.lineWidth=2;g.beginPath();g.moveTo(cx-3,ey-3);g.quadraticCurveTo(cx,ey-5,cx+3,ey-3);g.stroke();
    g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1;g.beginPath();g.moveTo(cx-18,ey-3);g.lineTo(cx-14,ey-5);g.stroke();}
  g.restore();
  // ---- print it: silver-gelatin black-and-white, a touch of contrast, grain, vignette ----
  const id=g.getImageData(0,0,S,S),d=id.data;
  for(let i=0;i<d.length;i+=4){const p=i/4,x=p%S,y=(p/S)|0;
    let L=(0.3*d[i]+0.59*d[i+1]+0.11*d[i+2])/255;
    L=Math.pow(L,1.22);L=0.5+(L-0.5)*1.12;L*=1-0.35*Math.pow(Math.hypot(x-S/2,y-S*0.45)/(S*0.72),2.2);
    L+= (Math.random()-0.5)*0.07;L=Math.max(0,Math.min(1,L));
    d[i]=L*255*1.03;d[i+1]=L*251;d[i+2]=L*236;}
  g.putImageData(id,0,0);
  _avCache[c.id]=cv;
  return cv;
}
export function crewPhoto(c){
  if(!c._avUrl)c._avUrl=crewAvatar(c).toDataURL();
  return c._avUrl;
}