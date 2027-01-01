// The bystanders: each one has a script of their own, a small plan of intentions with random lengths, and nobody knows what the next one is.
// Underneath is recorded movement (Microsoft Rocketbox, MIT: acts_pack.mjs); on top: feet that stay where they stand and step when they must, weight on one hip, breath,
// eyes first, then head, then chest, and hands that go to a place (a cigarette to the lips, a pocket) with the wrist and fingers last. Nothing is allocated in the frame loop.
const rnd=(a,b)=>a+Math.random()*(b-a),chance=p=>Math.random()<p,cl=(x,a,b)=>x<a?a:x>b?b:x,mj=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(6*x-15)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),one=a=>a[Math.random()*a.length|0];
export const unpack=(B,CL,n)=>{const hl=new DataView(B).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(B,4,hl))),U=new Uint8Array(B,4+hl);
  const get=([o,l],F)=>{const out=new Float32Array(l),K=l/F;for(let j=0;j<K;j++){let s=0;for(let k=0;k<F;k++){const i=j*F+k,v=U[o+i]|U[o+l+i]<<8;s+=(v>>1)^-(v&1);out[k*K+j]=s;}}return out;};
  for(const[k,c]of Object.entries(J)){const r=get(c.r,c.f);for(let i=0;i<r.length;i++)r[i]*=1e-4;CL[k]={f:c.f,d:c.d,q:get(c.q,c.f),r};}};
const CLIP=0,MOUTH=1,CHEST=2,ASH=3,POCKET=4;

// a hand is on the face in these: the head stays with the hand, only the eyes wander
const TOUCH=new Set(['scratch1','scratch2','scratch3','face1','think','chin','cough1','cough2','yawn','fhair','laugh1','dust']);
// ---------- the scripts ----------
const idle=function*(a,t=rnd(3,8)){a.rest();yield t;},clip=(n,o)=>function*(a){yield a.play(n,o);a.rest();yield rnd(.4,2.5);},near=a=>a.pal&&!a.alert;
const smoke=(st)=>function*(a){a.lock=true;if(a.cur.c!==a.base)a.rest();yield rnd(.1,.6);if(chance(.35)){a.look('hand',.9);yield .25;}
  const up=st.up*rnd(.85,1.25);a.arm(0,MOUTH,up);yield up+rnd(.1,.3);a.draw=1;a.inh=1;yield st.draw*rnd(.7,1.35);a.draw=0;yield rnd(.05,.25);
  const next=chance(st.hold)?CHEST:CLIP;a.arm(0,next,rnd(.8,1.25));yield rnd(.5,1.3);a.tip=rnd(-.22,.02);if(chance(.6))a.look(chance(.5)?'sky':'lane',rnd(1.5,2.6));yield rnd(.15,.3);a.inh=0;a.exh=1;yield st.out*rnd(.8,1.3);a.exh=0;a.tip=0;yield rnd(.4,1.6);
  if(chance(st.ash)){if(chance(.7))a.look('hand',1.1);a.arm(0,ASH,rnd(.6,.9));yield .85;a.flick=1;yield rnd(.5,.9);a.arm(0,chance(.5)?CLIP:next,rnd(.7,1.1));yield 1.1;}
  a.lock=false;if(next===CHEST){yield rnd(1,5);if(a.R_.b===CHEST)a.arm(0,CLIP,rnd(.8,1.2));}yield rnd(.8,3);};
const sky=function*(a){a.look('sky',rnd(2,4.5));yield rnd(2,4);},bow=(d)=>function*(a){a.look('pal',.5);yield .2;a.bow=d*rnd(.8,1.2);yield rnd(.9,1.4);a.bow=0;yield rnd(.9,1.6);},
  nods=function*(a){a.nod=1+(Math.random()*3|0);yield rnd(1,1.8);},pockets=function*(a){const t=rnd(7,17),b=chance(.6);a.rest();if(b||chance(.5))a.arm(1,POCKET,rnd(.8,1.1));yield rnd(.1,.35);if(b||a.L_.b!==POCKET)a.arm(0,POCKET,rnd(.8,1.15));yield t;a.arm(0,CLIP,rnd(.7,1));yield rnd(.05,1.2);a.arm(1,CLIP,rnd(.7,1));yield 1.1;},
  hands=function*(a){if(a.R_.b!==CLIP&&!a.lock)a.arm(0,CLIP,.7);if(a.L_.b!==CLIP)a.arm(1,CLIP,.7);yield .25;};
const watch=n=>function*(a){yield*hands(a);a.up=1;yield .5;const d=a.play(n,{rate:rnd(.9,1.1)});yield 1.6;a.look('wrist',rnd(1.6,2.6));yield 2.6;if(chance(.6))a.look('lane',2);yield d-4.3;a.rest();yield rnd(1,2);a.up=0;};
const w=(name,p,g)=>({name,p,g}),act=(n,p,o)=>w(n,p,function*(a){yield*hands(a);yield*clip(n,o)(a);});
// one line for each thing this person does, and how much they like to do it
export const CAST={
  // smokes long and slow, hears the helicopter, laughs at his friend's stories
  smoker:{idles:['i2','il','ir'],talks:['tr1','tn2'],home:.5,smoker:1,lazy:1.1,pool:[w('smoke',9,smoke({up:1.05,draw:1.5,out:2,hold:.55,ash:.6})),w('sky',2,sky),w('idle',3,idle),act('roll',1),act('face1',1.2),act('fidget',1.2),act('leg',.7)],hear:['laugh1','yes1','nod']},
  // cannot stand still: a T-shirt, hands in pockets and out again, neck, hair, a loud laugh
  friend:{idles:['i5','iw','ir'],talks:['tr2','tx','tr1'],home:-.6,lazy:.7,pool:[w('pockets',5,pockets),act('scratch1',1.6),act('scratch2',1.6),act('scratch3',1),act('kick',1.6),act('hips',1.3),act('belly',1),act('laugh2',.5),w('idle',2,idle),act('step',1.2)],hear:['laugh2','yes2','nod','nod']},
  // leans on the wall, waits for somebody who is late, and has a bad chest
  old:{idles:['i9','iw','i2'],talks:[],home:.2,lean:1,lazy:1.5,pool:[w('watch1',3.2,watch('watch1')),w('watch2',2,watch('watch2')),act('cough1',2),act('cough2',2),act('hips2',1),w('idle',5,idle),act('yawn',.8),act('dust',1),act('chin',1.2),w('up',1.2,function*(a){a.up=1;yield rnd(5,10);a.up=0;yield 2;})],hear:[]},
  // arms folded, looks over her shoulder, hair, nails; makes room for whoever passes
  woman:{idles:['f5','f8','fl','fw'],talks:['ftalk1','ftalk2'],home:-.8,shy:1,lazy:1,pool:[act('fold',3.2),w('back',2.2,function*(a){a.look('back',rnd(1.2,2.6));yield rnd(1.5,3);}),act('fhair',2.2),act('fnail',1.8),act('fhips',1.5),act('fhip1',1.5),act('fhips2',1),act('fleg',1),w('idle',2.5,idle)],hear:['fyes','fno','flaugh','fshrug','nod']},
  // does most of the talking, with his hands; bows a little; short quick puffs in between
  charmer:{idles:['il','i9','i5'],talks:['tn3','tx','tr2','tn3'],home:.9,smoker:1,lazy:.9,pool:[w('smoke',4,smoke({up:.75,draw:.85,out:1.2,hold:.25,ash:.35})),w('bow',1.6,bow(.26)),w('nods',1.2,nods),act('think',1.4),act('dust',1),act('shrug',1.4),w('idle',2,idle),act('scratch2',.6)],hear:['yes1','yes2','bow','nod','laugh1']}};
// two who know each other: who talks, for how long, what the other makes of it, and the silences
export function*chat(a,b){let s=chance(.5)?a:b;yield rnd(.5,2);for(;;){if(a.alert||b.alert||!a.on||!b.on){a.say=b.say=0;yield .5;continue;}
  let n=1+(Math.random()*4|0);while(n-->0){let o=s===a?b:a;if(s.lock){if(o.lock){yield .6;n++;continue;}s=o;o=s===a?b:a;}
    const t=rnd(2.2,7.5);s.cue(function*(x){yield*hands(x);x.look('pal',t*.7);x.play(one(x.S.talks),{dur:t+.6,amp:rnd(.85,1)});yield .25;x.say=1;yield t;x.say=0;x.rest();yield rnd(.2,1);});yield rnd(.25,.6);o.look('pal',t*rnd(.6,1));yield t*rnd(.5,.9);if(a.alert)break;if(!o.lock&&chance(.75)){const k=one(o.S.hear);o.cue(k==='nod'?nods:k==='bow'?bow(.18):function*(x){yield*hands(x);yield x.play(k,{dur:rnd(3,7)});x.rest();});}else if(chance(.6))o.nod=2;yield t*.25+rnd(.3,1.6);if(chance(.72))s=o;}
  a.say=b.say=0;yield rnd(3,11);}}

// ---------- the body ----------
export function actor(A,S){const{T,wq,wp,lq,lp,bq,root,st,I,FING,ORD,PA,NB,BODY,LOOSE,CL,turn,reach,ix}=A,V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),X=S.idles[0],UP=new T.Vector3(0,1,0),EU=new T.Euler(0,0,0,'YXZ'),M4=new T.Matrix4();
  const v0=V(),v1=V(),v2=V(),f=V(),p=V(),z=V(),pa=V(),pb=V(),pole=V(),mouth=V(),q0=Q(),q1=Q(),qa=Q(),qb=Q(),qi=Q();
  const B={pel:1,sp:ix('Spine'),s1:ix('Spine1'),s2:ix('Spine2'),nk:ix('Neck'),hd:ix('Head'),cl:[ix('R_Clavicle'),ix('L_Clavicle')],th:[ix('R_Thigh'),ix('L_Thigh')],ca:[ix('R_Calf'),ix('L_Calf')],ft:[ix('R_Foot'),ix('L_Foot')],to:[ix('R_Toe0'),ix('L_Toe0')],ey:[ix('REye'),ix('LEye')],lip:[ix('MUpperLip'),ix('MBottomLip')],cor:[ix('RMouthCorner'),ix('LMouthCorner')],wr:ix('L_Hand')},ARM=[I.R.slice(0,3),I.L.slice(0,3)],LEG=[0,1].map(s=>[B.th[s],B.ca[s],B.ft[s]]),DIP=['R_Finger11','R_Finger12','R_Finger21','R_Finger22'].map(ix);
  const raw=V(),CH=[0,1].map(s=>{const o=[];for(let i=B.ft[s];i>=0;i=PA[i])o.unshift(i);return o;});
  const XQ=Array(NB).fill(null);for(const i of[B.pel,B.s1,B.s2,B.nk,B.hd,...B.cl])XQ[i]=Q();
  const nt=Float32Array.from({length:64},()=>Math.random()*2-1),no=(c,t)=>{t+=c*17.31;const i=Math.floor(t),x=t-i;const a=nt[(i*7+c*13)&63],b=nt[((i+1)*7+c*13)&63];return a+(b-a)*x*x*(3-2*x);};
  // ---- recorded movement: what plays now over what played before
  const layer=()=>({c:null,t:0,r:1}),cur=layer(),old=layer(),fz=new Float32Array(BODY.length*4),fr=new Float32Array(3);let w=1,wd=1,wm=1,left=1e9;
  const samp=(l,k,first)=>{const c=l.c,x=cl(l.t/c.d,0,.99999)*(c.f-1),i=x|0,u=x-i,n=BODY.length,a0=i*n*4,b0=a0+n*4,qd=c.q;for(let b=0;b<n;b++){const a=a0+b*4,e=b0+b*4,L=lq[BODY[b]];let X=qd[a]+(qd[e]-qd[a])*u,Y=qd[a+1]+(qd[e+1]-qd[a+1])*u,Z=qd[a+2]+(qd[e+2]-qd[a+2])*u,W=qd[a+3]+(qd[e+3]-qd[a+3])*u,m=1/Math.sqrt(X*X+Y*Y+Z*Z+W*W);if(first)L.set(X*m,Y*m,Z*m,W*m);else{if(L.x*X+L.y*Y+L.z*Z+L.w*W<0)m=-m;m*=k;const h=1-k;L.set(L.x*h+X*m,L.y*h+Y*m,L.z*h+Z*m,L.w*h+W*m).normalize();}}
    const r=c.r,j=i*3;for(let x=0;x<3;x++){const y=r[j+x]+(r[j+3+x]-r[j+x])*u;root.setComponent(x,first?y:root.getComponent(x)*(1-k)+y*k);}};
  const frozen=()=>{for(let b=0;b<BODY.length;b++)lq[BODY[b]].fromArray(fz,b*4);root.fromArray(fr);},bodyNow=()=>{if(old.c&&w*wm<1){samp(old,1,true);samp(cur,mj(w)*wm,false);}else if(w<1){frozen();samp(cur,mj(w),false);}else samp(cur,1,true);};
  const start=(n,t,rate,fade,amp)=>{if(cur.c){if(w<1||wm<1){bodyNow();for(let b=0;b<BODY.length;b++)lq[BODY[b]].toArray(fz,b*4);root.toArray(fr);old.c=null;amp=1;}else{old.c=cur.c;old.t=cur.t;old.r=cur.r;}w=0;}else w=1;wd=fade;wm=amp;cur.c=CL[n];cur.t=t;cur.r=rate;left=1e9;};
  // ---- where the feet stand (in the lane), and how they step
  const F=[0,1].map(()=>({x:0,z:0,y:0,k:1,d:.5,fx:0,fz:0,fy:0,ox:0,oz:0,oy:0,nx:0,ny:0,nz:0,q:Q(),rq:Q(),w:0,dx:0,dy:0,dz:0,mx:0,mz:0})),ar=()=>({a:CLIP,b:CLIP,t:1,d:1,o:V()}),Rr=ar(),Ll=ar();
  let ready=false,T0=Math.random()*99,br=Math.random(),brr=rnd(.2,.29),fill=0,ws=0,wsT=0,wsV=0,mx=0,mz=0,drop=0,gap=0,hd=0,hv=0,pace=0,
    gk='front',gt=0,gw=0,gd=0,cd=0,ty=0,tp=0,hy=0,hp=0,cy=0,ay=0,av=0,ap=0,apv=0,chy=0,chv=0,my=0,mp=0,ex=0,ey=0,sx=0,sy=0,st_=0,seen=0,cool=rnd(0,2),px=0,py=0,pz=0,bowA=0,bowV=0,nodT=0,tipA=0,ln=0,lnv=0,jw=0,smile=0,fl=0,out=0,main=null,mainT=0,l1='',l2='',stT=rnd(0,3),gzT=rnd(0,2),aside=0;
  const a={S,on:true,alert:false,pal:null,lock:false,say:0,draw:0,inh:0,exh:0,tip:0,bow:0,nod:0,flick:0,up:0,cur,get base(){return bs;},R_:Rr,L_:Ll,x:0,u:0,ry:0,cigP:V(),cigD:V(),mouth,head:V(),ember:0,name:''};let bs=null;
  a.play=(n,{rate=rnd(.9,1.12),dur=0,amp=1,fade=rnd(.5,.9)}={})=>{const c=CL[n];let t=0;if(dur&&dur<c.d-.5){t=rnd(0,c.d-dur);}start(n,t,rate,t?rnd(.7,1.1):fade,amp);a.name=n;const d=dur?Math.min(dur,(c.d-t)/rate):c.d/rate;left=d;return Math.max(.2,d-.5);};
  a.rest=()=>{const n=one(S.idles),c=CL[n];start(n,rnd(0,c.d*.7),rnd(.85,1.1),rnd(.7,1.4),1);bs=c;a.name=n;};
  a.arm=(s,to,d)=>{const r=s?Ll:Rr;if(r.b===to)return;r.a=r.t<1&&mj(r.t)<.5?r.a:r.b;r.b=to;r.t=0;r.d=d;r.o.set(rnd(.0,.05)*(s?1:-1),rnd(-.01,.03),rnd(.03,.09));};
  a.look=(k,t)=>{if(a.alert&&k!=='player')return;gk=k;gzT=t;gd=rnd(.09,.24);cd=gd+rnd(.12,.3);if(k==='sky'){px=rnd(-1.5,1.5);py=rnd(5,8);pz=a.u+rnd(-4,5);}else if(k==='lane'){px=rnd(-.6,.6);py=rnd(1.2,1.9);pz=a.u+(chance(.5)?rnd(4,9):-rnd(4,9));}else if(k==='ground'){px=a.x+rnd(-.8,.8);py=0;pz=a.u+rnd(-1.2,1.2);}else if(k==='lamp'){px=rnd(-1.2,1.2);py=rnd(2.1,2.9);pz=a.u+rnd(-3,3);}else if(k==='back'){const s=chance(.5)?1:-1;px=a.x+Math.sin(a.ry+s*1.75)*3;py=rnd(1.3,1.7);pz=a.u-Math.cos(a.ry+s*1.75)*3;}};
  a.cue=g=>{if(a.lock||a.alert)return;main=g(a);mainT=0;};
  a.place=(x,u,ry)=>{a.x=a.hx=x;a.u=a.hu=u;a.ry=a.hr=ry;hd=ry;ready=false;};
  const spare=()=>{let s=0;for(const o of S.pool)if(o.name!==l1&&o.name!==l2)s+=o.p;s*=Math.random();for(const o of S.pool)if(o.name!==l1&&o.name!==l2&&(s-=o.p)<=0){l2=l1;l1=o.name;return o.g(a);}return idle(a);};
  // shift the weight: a hip, a turned foot, sometimes a small step
  const stance=()=>{const s=ws>0?-1:chance(.75)?1:-1;ws=s;wsT=s*rnd(.45,1);wsV=rnd(1.6,3);const fr_=s>0?0:1,su=1-fr_,o=F[fr_],e=F[su],k=fr_?1:-1;if(chance(.65)){o.ox=k*rnd(-.02,.07);o.oz=S.lean&&!a.up?rnd(.02,.14):rnd(-.07,.11);o.oy=k*rnd(.05,.42);}if(chance(.3)){e.ox=-k*rnd(-.01,.04);e.oz=S.lean&&!a.up?rnd(.05,.1):rnd(-.04,.04);e.oy=-k*rnd(0,.22);}pace=rnd(-.13,.13);};
  const orient=(o)=>{z.crossVectors(f,p).normalize();p.crossVectors(z,f);f.normalize();p.normalize();M4.makeBasis(f,p,z);o.setFromRotationMatrix(M4);};
  const slot=(k,s,P,O,sd)=>{const h=ARM[s][2];if(k===CLIP){P.copy(wp[h]);O.copy(wq[h]);return;}const y=my+ay;
    if(k===MOUTH){f.set(-sd*.42,.88,-.06).applyAxisAngle(UP,y);p.set(-sd*.30,.02,-.95).applyAxisAngle(UP,y);orient(O);v0.copy(off).applyQuaternion(O);P.copy(mouth).sub(v0);}
    else if(k===CHEST){f.set(-sd*.25,.62,.74).applyAxisAngle(UP,chy);p.set(-sd*.93,.1,-.3).applyAxisAngle(UP,chy);orient(O);v0.set(sd*(.235+.012*no(11,T0*.3)),-.14+.016*no(12,T0*.27),.25+.012*no(13,T0*.33)).applyAxisAngle(UP,chy);P.copy(wp[B.s2]).add(v0);}
    else if(k===ASH){const j=Math.sin(Math.min(1,fl)*Math.PI*4)*(fl>0&&fl<1?.22:0);f.set(-sd*.10,-.18+j,.98);p.set(-sd*.62,-.78,-.1);orient(O);P.set(sd*.335+root.x,.985+j*.03,.27+root.z);}
    else{f.set(-sd*.16,-.95,.20);p.set(-sd*.72,-.02,-.69);orient(O);P.copy(wp[B.pel]);P.x+=sd*.178;P.y+=.035+.004*no(14+s,T0*.3);P.z+=.065;}},off=new T.Vector3(.15,.03,0);
  const limb=(r,s)=>{if(r.a===CLIP&&r.b===CLIP)return;const sd=s?1:-1,C=ARM[s],e=mj(r.t),e2=mj((r.t-.10)/.90),wi=(r.a?1-e:0)+(r.b?e:0);slot(r.a,s,pa,qa,sd);slot(r.b,s,pb,qb,sd);qa.slerp(qb,e2);pa.lerp(pb,e).addScaledVector(r.o,Math.sin(Math.PI*e));pole.copy(wp[C[1]]).addScaledVector(wp[C[0]],-.5).addScaledVector(wp[C[2]],-.5).normalize();v1.set(sd*.55,-1,-.28).normalize();pole.lerp(v1,wi).normalize();reach(C,pa,pole);
    // the forearm takes part of the turn of the wrist
    v0.copy(wp[C[2]]).sub(wp[C[1]]).normalize();v1.set(0,1,0).applyQuaternion(wq[C[2]]);v2.set(0,1,0).applyQuaternion(qa);v1.addScaledVector(v0,-v1.dot(v0));v2.addScaledVector(v0,-v2.dot(v0));if(v1.lengthSq()>.02&&v2.lengthSq()>.02){v1.normalize();v2.normalize();const an=Math.atan2(z.crossVectors(v1,v2).dot(v0),v1.dot(v2));turn(C[1],q0.setFromAxisAngle(v0,cl(an,-1.6,1.6)*.6));}
    q0.copy(wq[C[2]]).invert().premultiply(qa);turn(C[2],q0);};
  const CIG=[[.10,.16,.12],[.16,.22,.14],[.55,.75,.5],[.62,.85,.5]],POC=[[.25,.3,.2],[.28,.3,.2],[.3,.3,.2],[.3,.35,.2]],grip=(s,G,k)=>{if(k<=0)return;for(const[i,n,j]of FING[s]){q0.copy(bq[i]).multiply(q1.setFromAxisAngle(z.set(0,0,1),G[n-1][j]+.05*no(20+n,T0*.4)));lq[i].slerp(q0,k);}};
  const ypr=(i,y,x,r)=>XQ[i].setFromEuler(EU.set(x,y,r));
  const mind=(dt,dist,plx,plz)=>{
    if(!main||(mainT-=dt)<=0){for(let g=0;g<4;g++){if(!main)main=a.alert?idle(a):spare();const r=main.next();if(r.done){main=null;continue;}mainT=r.value;break;}}
    if((stT-=dt)<=0){stance();stT=rnd(3.5,13)*S.lazy*(a.alert?1.5:1);}
    // someone walks by: a look, eyes first, and then back to one's own business
    cool-=dt;if(seen>0){seen-=dt;if(seen<=0&&!a.alert){cool=rnd(4,11);a.look(chance(.5)?'ground':a.pal?'pal':'lane',rnd(.7,1.8));}}else if(!a.alert&&cool<=0&&dist<2.9&&!(a.lock&&a.draw)){const q=Math.abs(wrap(Math.atan2(plx,plz)));if(q<1.9&&chance(dt*(2.4-dist*.5)*(S.shy?1.6:1))){seen=rnd(1.2,3.6);a.look('player',seen+.5);}}
    if((gzT-=dt)<=0){if(a.alert){gk='player';gzT=rnd(2,5);}else if(a.pal&&chance(a.say?.6:a.pal.say?.82:.42))a.look('pal',a.say?rnd(1,3):rnd(1.5,5));else{const r=Math.random();a.look(r<.30?'front':r<.55?'lane':r<.72?'ground':r<.85?'lamp':'free',rnd(.7,3.4));}}
    // she makes room
    if(S.shy){aside+=((dist<1.25?1:0)>aside?1:dist>1.9?-1:0)*dt*1.6;aside=cl(aside,0,1);a.x=a.hx+Math.sign(a.hx)*.17*mj(aside);a.u=a.hu+.06*mj(aside);}
    const want=a.alert&&Math.abs(wrap(Math.atan2(a.plX-a.x,a.plZ+a.u)-hd))>.75?Math.atan2(a.plX-a.x,a.plZ+a.u):a.alert?hd:a.hr+pace+(S.shy?aside*.25*Math.sign(-a.hx):0),e=wrap(want-hd);hv+=(e*9-hv*6)*dt;hv=cl(hv,-1.7,1.7);hd+=hv*dt;a.ry=hd;};
  // plX, plZ: where the player stands in the lane
  a.pose=(dt,X0,Z0)=>{dt=Math.min(dt,.05);a.plX=X0;a.plZ=Z0;T0+=dt;{const c0=Math.cos(a.ry),s0=Math.sin(a.ry),dx=X0-a.x,dz=Z0+a.u;mind(dt,Math.hypot(dx,dz),dx*c0-dz*s0,dx*s0+dz*c0);}if(!cur.c)a.rest();
    const c=Math.cos(a.ry),s=Math.sin(a.ry),E=k=>1-Math.exp(-k*dt);
    w=Math.min(1,w+dt/wd);cur.t+=dt*cur.r;if(old.c)old.t=Math.min(old.t+dt*old.r,old.c.d);left-=dt;if(cur.t>cur.c.d-1.1*cur.r&&w>=1)a.rest();bodyNow();for(const i of LOOSE)lq[i].copy(bq[i]);
    if(S.smoker)grip('R',CIG,1);for(const r of[Rr,Ll])if(r.t<1)r.t=Math.min(1,r.t+dt/r.d);
    if(Rr.a===POCKET||Rr.b===POCKET)grip('R',POC,mj(Rr.b===POCKET?Rr.t:1-Rr.t));if(Ll.a===POCKET||Ll.b===POCKET)grip('L',POC,mj(Ll.b===POCKET?Ll.t:1-Ll.t));
    // ---- slow things: weight, breath, lean, bow
    ws+=(wsT-ws)*E(wsV);if(S.lean){lnv+=(((a.up||a.alert?0:1)-ln)*7-lnv*5.2)*dt;ln+=lnv*dt;}bowV+=((a.bow-bowA)*30-bowV*9.5)*dt;bowA+=bowV*dt;tipA+=(a.tip-tipA)*E(4);
    br+=dt*brr;if(br>1){br-=1;brr=rnd(.19,.31);}fill+=((a.inh?1.9:a.exh?-.4:br<.4?mj(br/.4):1-mj((br-.4)/.6))-fill)*E(a.inh||a.exh?2.2:9);
    if(a.nod){nodT+=dt*rnd(1.3,2);if(nodT>a.nod){a.nod=0;nodT=0;}}const nd=a.nod?Math.sin(nodT*2*Math.PI-.6)*.10*(1-nodT/a.nod*.6)*Math.min(1,nodT*4):0;
    const t=T0*.33,roll=ws*.055+no(1,t)*.010;let sumx=0,sumz=0;
    ypr(B.pel,no(2,t)*.03,-ln*.085+bowA*.35,roll);ypr(B.s1,no(3,t*.8)*.02,bowA*.5+no(4,t)*.012+ln*.01,-roll*1.0);ypr(B.s2,chy,-.020*fill+bowA*.25+no(5,t*1.2)*.008-tipA*-.1,-roll*.45+no(6,t)*.008);const hr=ay-chy;ypr(B.nk,hr*.4,ap*.35+nd*.3,no(7,t*1.3)*.02);
    v0.set(Math.cos(my+ay),0,-Math.sin(my+ay));XQ[B.hd].setFromAxisAngle(v0,ap*.65+nd+tipA+no(8,t*1.4)*.018+ln*.06*gw);q0.setFromAxisAngle(UP,hr*.6+no(9,t)*.025);XQ[B.hd].multiply(q0);ypr(B.cl[0],0,0,-.012*fill);ypr(B.cl[1],0,0,.012*fill);
    // ---- feet
    if(!ready){ready=true;samp(cur,1,true);bodyNow();for(const i of ORD){const q=PA[i];if(q<0){wq[i].copy(lq[i]);wp[i].copy(root);}else{wq[i].multiplyQuaternions(wq[q],lq[i]);wp[i].copy(lp[i]).applyQuaternion(wq[q]).add(wp[q]);}}for(let i=0;i<2;i++){const o=F[i],W=wp[B.ft[i]];o.nx=W.x;o.ny=W.y;o.nz=W.z;o.q.copy(wq[B.ft[i]]);}stance();if(S.lean){ln=1;}ws=wsT;for(const o of F){const X=o.nx+o.ox,Z=o.nz+o.oz;o.x=a.x+c*X+s*Z;o.z=-a.u-s*X+c*Z;o.y=a.ry+o.oy;o.k=1;}for(let i=0;i<2;i++){mx+=F[i].ox/2;mz+=F[i].oz/2;}}
    gap-=dt;let bi=-1,bd=1;for(let i=0;i<2;i++){const o=F[i],X=o.nx+o.ox,Z=o.nz+o.oz,dx=a.x+c*X+s*Z,dz=-a.u-s*X+c*Z,dy=a.ry+o.oy;if(o.k<1){o.k=Math.min(1,o.k+dt/o.d);if(o.k<.6){o.tx=dx;o.tz=dz;o.ty=dy;}const e=mj(o.k);o.x=o.fx+(o.tx-o.fx)*e;o.z=o.fz+(o.tz-o.fz)*e;o.y=o.fy+wrap(o.ty-o.fy)*e;if(o.k>=1)gap=rnd(.02,.2);}else{const d=Math.hypot(dx-o.x,dz-o.z)/.055+Math.abs(wrap(dy-o.y))/.24;if(d>bd){bd=d;bi=i;}}
      const ax=o.x-a.x,az=o.z+a.u;o.mx=c*ax-s*az;o.mz=s*ax+c*az;sumx+=(o.mx-o.nx)/2;sumz+=(o.mz-o.nz)/2;}
    if(bi>=0&&gap<=0&&F[0].k>=1&&F[1].k>=1){const o=F[bi];o.fx=o.tx=o.x;o.fz=o.tz=o.z;o.fy=o.ty=o.y;o.k=0;o.d=rnd(.38,.5)+.05*Math.min(4,bd);}
    const lift=(F[1].k<1?-1:0)+(F[0].k<1?1:0);mx+=(cl(sumx,-.3,.3)+ws*.034+lift*.03-mx)*E(5);mz+=(cl(sumz,-.3,.3)-mz)*E(5);
    raw.copy(root);root.x+=mx+no(10,t)*.007;root.z+=mz+no(11,t*.9)*.007-ln*.13;
    const body=()=>{for(const i of ORD){const q=PA[i],e=XQ[i];if(q<0){wq[i].copy(lq[i]);wp[i].copy(root);}else{wq[i].multiplyQuaternions(wq[q],lq[i]);if(e)wq[i].premultiply(e);wp[i].copy(lp[i]).applyQuaternion(wq[q]).add(wp[q]);}}};
    // what the recorded feet do on top of where they stand (a kick, a stretched leg)
    for(let i=0;i<2;i++){const o=F[i],L=LEG[i];qa.identity();v0.set(0,0,0);for(const j of CH[i]){const q=PA[j];if(q<0){qa.copy(lq[j]);v0.copy(raw);}else{v0.add(v1.copy(lp[j]).applyQuaternion(qa));qa.multiply(lq[j]);}}v0.x-=o.nx;v0.y-=o.ny;v0.z-=o.nz;const d=v0.length();o.w=mj((d-.03)/.05);o.dx=v0.x*o.w;o.dy=v0.y*o.w;o.dz=v0.z*o.w;o.rq.copy(qa);}
    root.y-=drop;body();
    // the hips come down as far as the longer leg asks
    let need=0;for(let i=0;i<2;i++){const o=F[i];const L=LEG[i];const H=wp[L[0]],ln_=lp[L[1]].length()+lp[L[2]].length()-.010,h=Math.hypot(H.x-o.mx-o.dx,H.z-o.mz-o.dz),ve=H.y+drop-o.ny-o.dy;need=Math.max(need,ve-Math.sqrt(Math.max(.1,ln_*ln_-h*h)));}drop+=(need-drop)*(need>drop?1:E(8));
    for(let i=0;i<2;i++){const o=F[i],L=LEG[i],W=wp[B.ft[i]],up=o.k<1?Math.sin(Math.PI*o.k):0,ya=o.y-a.ry;v2.set(o.mx+o.dx,o.ny+o.dy+up*.045,o.mz+o.dz);pole.set(Math.sin(ya*.7)+(i?.10:-.10),0,Math.cos(ya*.7));reach(L,v2,pole);q0.setFromAxisAngle(UP,ya);q1.copy(o.q);if(o.w>0)q1.slerp(o.rq,o.w);q1.premultiply(q0);if(up>0){v0.set(Math.cos(ya),0,-Math.sin(ya));q1.premultiply(q0.setFromAxisAngle(v0,o.k<.5?up*.35:-up*.16));}q0.copy(wq[L[2]]).invert().premultiply(q1);turn(L[2],q0);}
    // ---- eyes, then head, then chest
    const H=wp[B.hd];mouth.copy(wp[B.lip[0]]).add(wp[B.lip[1]]).multiplyScalar(.5);v0.set(0,1,0).applyQuaternion(wq[B.hd]);my=Math.atan2(v0.x,v0.z)-ay;mp=-Math.asin(cl(v0.y,-1,1))-ap;
    const free_=TOUCH.has(a.name)&&left>0?.12:1;let on=1,oy=ty;if(gk==='front'||gk==='free'){on=0;ty=my;tp=mp;}else{let gx,gy,gz;if(gk==='player'){gx=X0;gy=1.56;gz=Z0;}else if(gk==='pal'&&a.pal){gx=a.pal.x;gy=1.66;gz=-a.pal.u;}else if(gk==='hand'||gk==='wrist'){const W=wp[gk==='hand'?I.R[2]:B.wr];v1.copy(W);gx=NaN;}else{gx=px;gy=py;gz=-pz;}if(gx===gx){const dx=gx-a.x,dz=gz+a.u;v1.set(dx*c-dz*s,gy,dx*s+dz*c);}v1.sub(H);v1.y-=.09;ty=cl(Math.atan2(v1.x,v1.z),-1.75,1.75);tp=cl(-Math.atan2(v1.y,Math.hypot(v1.x,v1.z)),-.75,.7);}
    if(Math.abs(ty-oy)>.55&&st.blink>.3&&chance(.6))st.blink=.15;
    gw+=((on?free_:0)-gw)*E(4);if(gd>0)gd-=dt;else{hy=ty;hp=tp;}if(cd>0)cd-=dt;else cy=ty;const dy=hy-my,near_=Math.abs(dy)<.2?.45:.84;av+=((cl(dy,-1.25,1.25)*near_*gw-ay)*56-av*13.5)*dt;ay+=av*dt;apv+=((cl(hp-mp,-.6,.6)*.72*gw-ap)*50-apv*13)*dt;ap+=apv*dt;{const q=Math.abs(cy)>.45?cl(cy*.30,-.42,.42)*gw:0;chv+=((q-chy)*14-chv*7)*dt;chy+=chv*dt;}
    st_-=dt;if(st_<0){st_=rnd(.25,1.7);sx=rnd(-.07,.07);sy=rnd(-.045,.045);if(gk==='free'){sx*=4;sy*=3;}}const xe=E(38);ex+=(cl(ty-my-ay+sx,-.52,.52)-ex)*xe;ey+=(cl(tp-mp-ap+sy,-.3,.35)-ey)*xe;v0.set(1,0,0).applyQuaternion(wq[B.hd]);v1.set(0,0,1).applyQuaternion(wq[B.hd]);for(let i=0;i<2;i++){const k=B.ey[i];wq[k].premultiply(q0.setFromAxisAngle(v1,ey)).premultiply(q1.setFromAxisAngle(v0,ex));}
    // ---- mouth: words come in bursts, a laugh pulls the corners
    const lau=a.name.includes('laugh')&&w>.5?1:0;smile+=((lau?1:a.say?.25:0)-smile)*E(4);let jo=0;if(a.say||a.sayx)jo=Math.max(0,no(15,T0*6.5)*.8+no(16,T0*11)*.4+.22)*(no(17,T0*.9)>-.45?1:0);if(lau)jo=Math.max(jo,.45+.35*no(18,T0*7));if(a.exh)jo=.38;if(a.name.startsWith('cough'))jo=Math.max(0,no(18,T0*5))*.6;jw+=(jo-jw)*E(22);if(jw>.01)turn(I.jaw,q0.setFromAxisAngle(v1,jw*.17));
    if(smile>.01)for(let i=0;i<2;i++){const W=wp[B.cor[i]];W.addScaledVector(v0,.005*smile).addScaledVector(v1,(i?.005:-.005)*smile);}
    // ---- hands
    if(a.flick&&Rr.b===ASH&&Rr.t>=1){fl+=dt/.42;if(fl>=1){fl=0;a.flick=0;}}limb(Rr,0);limb(Ll,1);
    if(S.smoker){const h=ARM[0][2];a.cigP.copy(wp[DIP[0]]).add(wp[DIP[1]]).add(wp[DIP[2]]).add(wp[DIP[3]]).multiplyScalar(.25);a.cigD.set(-.08,-1,0).normalize().applyQuaternion(wq[DIP[2]]);v0.copy(a.cigP).addScaledVector(a.cigD,-.026);off.copy(v0).sub(wp[h]).applyQuaternion(qi.copy(wq[h]).invert());a.ember+=((a.draw?1:.22+.12*no(19,T0))-a.ember)*E(a.draw?3.5:2);}
    a.head.set(0,1,0).applyQuaternion(wq[B.hd]);};
  a.state=()=>[a.name,gk,Rr.b,Ll.b,a.say,+ws.toFixed(2),+F[0].k.toFixed(2)];a.feet=F;
  return a;}
// a track that runs by itself (the talk of two)
export const track=g=>{let t=0;return dt=>{if((t-=dt)<=0)t=g.next().value||.1;};};
