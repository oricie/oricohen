// Fire, smoke, sparks, debris, scorch, tracers, rockets, rotor wash and street steam.
// createFX(scene,cam) -> {tracer(from,to), muzzle(pos,dir), rocket(pos,dir,opts)->handle, explode(pos,size), smoke(pos,size), beam(pos,color,on,id), update(dt)}
//   rocket opts {speed=170, accel=0, life=3, size=5, target=Vector3|{position}|{pos}, turn=1.8, collide=true, onHit(pos,handle), drop=0}; handle {pos,vel,alive,stop(),detonate()}
// Everything is pooled and instanced: 5 draws when busy, none when idle. The smoke is a baked fluid simulation (tools/bake-smoke.py) relit per particle.
// town (town.js) says where walls and roofs are. Softness against ground and walls is analytic (one wall plane a puff), and explosions light every lit() surface through U.fl instead of adding lights.
import * as T from 'three';import {U,lit,loadImage} from './world.js';
const NP=1500,NS=1500,ND=420,NK=170,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),rs=k=>(Math.random()-.5)*2*k;
const quad=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;return g;};
const ia=(g,n,N,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(N*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a.array;};
export function createFX(scene,cam,town){const fx={onShell:null,gain:1};
  // ---------- smoke atlas: six grey sheets in one image -> two RGBA textures
  const blank=()=>{const t=new T.DataTexture(new Uint8Array(4),1,1);t.needsUpdate=true;return t;},uA={value:blank()},uB={value:blank()};let ready=false;
  loadImage('assets/smoke.webp').then(im=>{const c=document.createElement('canvas');const W=c.width=im.width,H=c.height=im.height,S=W/2,g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,W,H).data,A=new Uint8Array(S*S*4),B=new Uint8Array(S*S*4);
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){const o=((S-1-y)*S+x)*4,p=(X,Y)=>d[((y+Y*S)*W+x+X*S)*4];A[o+3]=p(0,0);A[o+2]=p(1,0);A[o]=p(0,1);A[o+1]=p(1,1);B[o]=p(0,2);B[o+1]=p(1,2);B[o+3]=255;}
    const mk=a=>{const t=new T.DataTexture(a,S,S);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};uA.value=mk(A);uB.value=mk(B);ready=true;});
  // ---------- puffs: fire and smoke in one premultiplied, back-to-front batch
  const pg=quad(),aP=ia(pg,'aP',NP,4),aQ=ia(pg,'aQ',NP,4),aT=ia(pg,'aT',NP,4),aW=ia(pg,'aW',NP,2);
  const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{tA:uA,tB:uB,uLF:U.lf,uLFs:U.lfs,uFl:U.fl,uFlc:U.flc,uFln:U.fln},
    vertexShader:`attribute vec4 aP,aQ,aT;attribute vec2 aW;uniform sampler2D uLF;uniform vec3 uLFs;uniform vec4 uFl[4];uniform vec3 uFlc[4];uniform float uFln;varying vec2 q;varying vec3 cR,cL,cT,cB,w;varying vec4 vQ,vT;varying vec2 vW;varying float vS,vZ;
      void add(vec3 dv,vec3 c,float cs,float sn){vec2 d=vec2(cs*dv.x+sn*dv.y,-sn*dv.x+cs*dv.y);float z=.30+.35*max(dv.z,0.);cR+=c*(max(d.x,0.)+z*.5);cL+=c*(max(-d.x,0.)+z*.5);cT+=c*(max(d.y,0.)+z*.5);cB+=c*(max(-d.y,0.)+z*.5);}
      void main(){q=position.xy;vQ=aQ;vT=aT;vW=aW;vS=aP.w;float cs=cos(aQ.x),sn=sin(aQ.x);vec4 v=viewMatrix*vec4(aP.xyz,1.);vZ=-v.z;v.xy+=mat2(cs,sn,-sn,cs)*position.xy*aP.w;w=(vec4(v.xyz-viewMatrix[3].xyz,0.)*viewMatrix).xyz;
        cR=cL=cT=cB=vec3(0.);vec3 L=textureLod(uLF,aP.xz*uLFs.x+.5,0.).rgb;L=mix(vec3(dot(L,vec3(.3,.5,.2))),L,.55);L=L*(L*1.5+.5)*2.8*exp(-max(aP.y-2.,0.)/20.);
        add((viewMatrix*vec4(0.,-1.,0.,0.)).xyz,L*1.25+vec3(.022,.017,.008),cs,sn);add((viewMatrix*vec4(0.,1.,0.,0.)).xyz,vec3(.045,.10,.105)+L*.25,cs,sn);
        float fl=min(1.,.35+aT.r*2.6);if(uFln>0.)for(int i=0;i<4;i++){vec3 d=uFl[i].xyz-aP.xyz;float r2=dot(d,d);add((viewMatrix*vec4(d/sqrt(r2+.5),0.)).xyz,uFlc[i]*vec3(.42,.34,.30)*fl/(1.+r2*uFl[i].w),cs,sn);}
        gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 q;varying vec3 cR,cL,cT,cB,w;varying vec4 vQ,vT;varying vec2 vW;varying float vS,vZ;uniform sampler2D tA,tB;
      float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 u=q*.5+.5;vec2 s=q*3.2+vQ.w*37.;float n1=ns(s+vQ.y*.045),n2=ns(s*2.7-vQ.y*.06+9.);u+=(vec2(n1,n2)-.5)*.05+(vec2(ns(s*5.3),ns(s*5.3+31.))-.5)*.018;u=clamp(u,.01,.99);
        float f=clamp(vQ.y,0.,62.99),f0=floor(f),k=f-f0,f1=f0+1.;vec2 a=vec2(mod(f0,8.),7.-floor(f0/8.)),b=vec2(mod(f1,8.),7.-floor(f1/8.));vec2 ua=(a+u)/8.,ub=(b+u)/8.;vec2 dx=dFdx(q)/16.,dy=dFdy(q)/16.;
        vec4 A=mix(textureGrad(tA,ua,dx,dy),textureGrad(tA,ub,dx,dy),k),B=mix(textureGrad(tB,ua,dx,dy),textureGrad(tB,ub,dx,dy),k);
        float d=A.a;d=clamp((d-(1.-d)*(n1*.35+n2*.35)*.7)*1.15,0.,1.);d*=1.-smoothstep(.82,1.,max(abs(q.x),abs(q.y)));
        // analytic softness: ground, one wall, and the lens
        float sf=vS*.38;float soft=smoothstep(0.,sf,w.y+.02);if(vW.x!=0.)soft*=smoothstep(0.,sf,dot(w.xz,vec2(cos(vW.x),sin(vW.x)))-vW.y);soft*=smoothstep(.6,3.5+vS*.5,vZ);
        float al=d*vQ.z*soft;if(al<.003)discard;float fine=.72+.56*n2*n1+.15*n1;
        vec3 c=vT.rgb*(A.r*cR+A.g*cL+B.r*cT+B.g*cB)*fine;
        float h=A.b*vT.w*(.35+.9*n2*n1+.35*n1);vec3 fire=mix(vec3(1.,.13,.018),vec3(1.,.36,.055),smoothstep(.10,.75,h))*pow(h,1.45)*4.9+vec3(.95,.52,.15)*pow(max(h-.32,0.),2.)*9.+vec3(.55,.48,.34)*pow(max(h-.88,0.),2.)*20.;
        gl_FragColor=vec4((c+fire)*al,al);}`});
  const puffs=new T.Mesh(pg,pm);puffs.frustumCulled=false;puffs.renderOrder=6;puffs.visible=false;scene.add(puffs);
  // ---------- the big fire ball: a film of a real fuel fire (tools/slice/blast.py), one upright picture a blast, relit from four sides and from within
  const NB=6,bg=quad(),bP=ia(bg,'aP',NB,4),bQ=ia(bg,'aQ',NB,4),tC={value:blank()},tD={value:blank()};let film=false;
  loadImage('assets/blast.webp').then(im=>{const S0=im.width/2,S=matchMedia('(pointer:coarse)').matches?S0/2:S0,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true}),A=new Uint8Array(S*S*4),B=new Uint8Array(S*S*4).fill(255);
    [[A,3],[A,2],[A,0],[A,1],[B,0],[B,1],[B,2]].forEach(([D,o],k)=>{g.setTransform(1,0,0,-1,0,S);g.drawImage(im,k%2*S0,(k>>1)*S0,S0,S0,0,0,S,S);const d=g.getImageData(0,0,S,S).data;for(let i=0;i<S*S;i++)D[i*4+o]=d[i*4];});
    const mk=a=>{const t=new T.DataTexture(a,S,S);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};tC.value=mk(A);tD.value=mk(B);film=true;});
  const bm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{tA:tC,tB:tD,uLF:U.lf,uLFs:U.lfs,uFl:U.fl,uFlc:U.flc,uFln:U.fln},
    // aP: middle, half width. aQ: frame, strength, seed, mirrored
    vertexShader:pm.vertexShader.slice(0,pm.vertexShader.indexOf('void main'))+`void main(){q=position.xy;vQ=aQ;vT=vec4(0.);vW=vec2(0.);vS=aP.w;float cs=1.,sn=0.;vec3 e=cameraPosition-aP.xyz;float D=length(e),pull=min(aP.w*.45,D*.4);vec3 up=vec3(0.,1.,0.),rt=normalize(cross(up,e)+vec3(1e-4,0.,0.)),tu=normalize(mix(up,cross(e/D,rt),.8*abs(e.y/D)));
        w=aP.xyz+e/D*pull+(rt*q.x+tu*q.y)*aP.w*(1.-pull/D);vec4 v=viewMatrix*vec4(w,1.);vZ=-v.z;w=aP.xyz+vec3(0.,q.y*aP.w,0.);
        `+pm.vertexShader.slice(pm.vertexShader.indexOf('cR=cL=cT=cB'))
        .replace('min(1.,.35+aT.r*2.6)','.5'),
    fragmentShader:pm.fragmentShader.slice(0,pm.fragmentShader.indexOf('void main'))+`void main(){vec2 u=q*.5+.5;if(vQ.w>.5)u.x=1.-u.x;vec2 s=q*5.+vQ.z*37.;float n1=ns(s-vec2(0.,vQ.x*.03)),n2=ns(s*2.9-vec2(0.,vQ.x*.05)),n3=ns(s*7.3+n1*3.);u+=(vec2(n1,n2)-.5)*.010+(vec2(n3,ns(s*7.3+31.))-.5)*.006;u=clamp(u,.004,.996);
        float f=clamp(vQ.x,0.,62.99),f0=floor(f),k=f-f0,f1=f0+1.;vec2 a=vec2(mod(f0,8.),7.-floor(f0/8.)),b=vec2(mod(f1,8.),7.-floor(f1/8.));vec2 ua=(a+u)/8.,ub=(b+u)/8.;vec2 dx=dFdx(q)/16.,dy=dFdy(q)/16.;
        vec4 A=mix(textureGrad(tA,ua,dx,dy),textureGrad(tA,ub,dx,dy),k),B=mix(textureGrad(tB,ua,dx,dy),textureGrad(tB,ub,dx,dy),k);if(vQ.w>.5)A.rg=A.gr;
        float ed=(1.-smoothstep(.86,1.,max(abs(q.x),abs(q.y))))*smoothstep(.8,4.,vZ),d=clamp((A.a-(1.-A.a)*(n2*.5+n3*.5)*.45)*1.2,0.,1.)*ed,al=d*vQ.y;if(al<.003)discard;
        float fine=.66+.42*n2+.26*n3,h=A.b*A.b/(1.02-A.b*A.b)*mix(1.,fine,.8),g=B.b*B.b/(1.02-B.b*B.b);
        vec3 c=vec3(.040,.036,.034)*(A.r*cR+A.g*cL+B.r*cT+B.g*cB)*1.3*fine+vec3(1.,.17,.02)*g*.07*fine;
        vec3 fire=mix(vec3(1.,.075,.004),vec3(1.,.42,.030),smoothstep(.10,.8,h))*pow(h,1.6)*5.+vec3(1.,.60,.10)*max(h-.45,0.)*7.+vec3(.8,.85,.8)*max(h-2.2,0.)*5.;
        gl_FragColor=vec4((c+fire*ed)*al,al);}`});
  const blasts=new T.Mesh(bg,bm);blasts.frustumCulled=false;blasts.renderOrder=6.5;blasts.visible=false;scene.add(blasts);const Bl=[];
  const TB=t=>63*Math.pow(clamp01((t-.02)/4.2),1/1.7),clamp01=v=>v<0?0:v>1?1:v;
  function blastTick(dt){let n=0;for(let i=Bl.length-1;i>=0;i--){const b=Bl[i];b.t+=dt*b.sp;if(b.t>10)Bl.splice(i,1);}Bl.sort((a,b)=>(b.x-cam.position.x)**2+(b.z-cam.position.z)**2-(a.x-cam.position.x)**2-(a.z-cam.position.z)**2);
    for(const b of Bl){const o=n++*4,l=Math.max(0,b.t-3.4),W=b.w*(1+l*.10);bP[o]=b.x+b.wx*l*.7;bP[o+1]=b.y+W*.8+l*b.w*.10;bP[o+2]=b.z+b.wz*l*.7;bP[o+3]=W;bQ[o]=TB(b.t);bQ[o+1]=1-clamp01((b.t-4.2)/5.8)**1.2;bQ[o+2]=b.seed;bQ[o+3]=b.mir;}
    bg.instanceCount=n;blasts.visible=n>0;if(n){bg.attributes.aP.needsUpdate=true;bg.attributes.aQ.needsUpdate=true;}}
  const P=Array.from({length:NP},()=>({on:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,t:0,life:1,s0:1,s1:1,r:0,vr:0,f0:0,f1:63,a:1,cr:.1,cg:.1,cb:.1,h:0,drag:1,up:0,wx:0,wd:0,seed:0,light:0,fin:.1}));let pi=0;
  // nearest wall for the softness test and for scorch marks: returns signed axis (1 x, 2 z) and plane
  const wall=town.wall;
  const puff=(x,y,z,vx,vy,vz,life,s0,s1,f0,f1,a,c,h,o)=>{let k=0;while(P[pi].on&&k++<40)pi=(pi+1)%NP;const p=P[pi];pi=(pi+1)%NP;p.on=1;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.t=0;p.life=life;p.s0=s0;p.s1=s1;p.r=rnd(6.28);p.vr=rs(.25);p.f0=f0;p.f1=f1;p.a=a;p.cr=p.cg=p.cb=c;p.h=h;p.drag=1.2;p.up=0;p.seed=rnd();p.light=0;p.dh=0;p.now=0;p.fin=.08;p.wx=0;p.pow=.45;if(o)for(const q in o)p[q]=o[q];if(p.t<0){}if(s1>.8&&!p.now){const w=wall(x,y,z,s1*1.1);p.wx=w.a?Math.atan2(w.nz,w.nx)+7:0;p.wd=w.d;}return p;};
  // ---------- streaks: sparks, tracers, flame tongues, glows and the shock ring, all additive
  const sg=quad(),a0=ia(sg,'a0',NS,4),a1=ia(sg,'a1',NS,4),aC=ia(sg,'aC',NS,3);
  const sm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,vertexShader:`attribute vec4 a0,a1;attribute vec3 aC;varying vec2 q;varying vec3 c;varying float k;void main(){q=position.xy;c=aC;k=a1.w;vec4 A=viewMatrix*vec4(a0.xyz,1.),B=viewMatrix*vec4(a1.xyz,1.);float W=a0.w;vec4 v;
      if(k>.5){v=A;v.xyz+=normalize(-A.xyz)*min(W*.4,1.5)*step(k,1.5);v.xy+=position.xy*W;}else{A.z=min(A.z,-.5);B.z=min(B.z,-.5);float t=position.x*.5+.5;v=mix(A,B,t);vec2 d=B.xy/-B.z-A.xy/-A.z;d=length(d)>1e-5?normalize(d):vec2(1.,0.);float px=-v.z*.0011;float ww=max(W,px);c*=W/ww;v.xy+=vec2(-d.y,d.x)*position.y*ww+d*position.x*ww*.5;}
      c*=exp(v.z*.0022);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 q;varying vec3 c;varying float k;void main(){float a;if(k<.5){float t=q.x*.5+.5;float y=abs(q.y);a=(exp(-y*y*7.)*.55+exp(-y*y*60.)*1.6)*(1.-y)*smoothstep(0.,.55,t)*(1.-smoothstep(.93,1.,t));}else if(k<1.5){float r=length(q);if(r>1.)discard;float e=1.-r;a=e*e*e*.35+exp(-r*r*40.)*1.4;}else{float r=length(q);if(r>1.)discard;a=smoothstep(.90,.975,r)*(1.-smoothstep(.975,1.,r))*.16;}gl_FragColor=vec4(c*a,0.);}`});
  const streaks=new T.Mesh(sg,sm);streaks.frustumCulled=false;streaks.renderOrder=7;streaks.visible=false;scene.add(streaks);
  // kinds: 0 spark, 1 glow, 2 ring, 3 tracer, 4 droplet
  const Sx=Array.from({length:NS},()=>({on:0,k:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,t:0,life:1,w:.02,r:1,g:1,b:1,len:.03,gr:9.8,drag:1,tx:0,ty:0,tz:0,d:0,s1:0,bounce:0}));let si=0;
  const streak=(k,x,y,z,vx,vy,vz,life,w,r,g,b,len=.03,gr=9.8,drag=1)=>{let n=0;while(Sx[si].on&&n++<30)si=(si+1)%NS;const s=Sx[si];si=(si+1)%NS;s.on=1;s.k=k;s.x=x;s.y=y;s.z=z;s.vx=vx;s.vy=vy;s.vz=vz;s.t=0;s.life=life;s.w=w;s.r=r;s.g=g;s.b=b;s.len=len;s.gr=gr;s.drag=drag;s.s1=0;s.bounce=.35;s.pure=0;s.em=0;return s;};
  // ---------- solids: masonry, glass, metal, paper and rocket bodies
  const dg=new T.IcosahedronGeometry(.5,0);{const p=dg.attributes.position;const J=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();if(!J.has(k))J.set(k,.65+Math.random()*.7);const s=J.get(k);p.setXYZ(i,p.getX(i)*s,p.getY(i)*s,p.getZ(i)*s);}dg.computeVertexNormals();}
  const dm=new T.InstancedMesh(dg,lit(new T.MeshStandardMaterial({roughness:.7,metalness:.1}),{k:3.2,fall:20,key:'db'}),ND);dm.instanceMatrix.setUsage(T.DynamicDrawUsage);dm.instanceColor=new T.InstancedBufferAttribute(new Float32Array(ND*3),3);dm.frustumCulled=false;dm.count=0;dm.visible=false;scene.add(dm);
  const Dd=Array.from({length:ND},()=>({on:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,q:new T.Quaternion(),ax:new T.Vector3(),w:0,sx:1,sy:1,sz:1,t:0,life:1,paper:0,smoke:0,c:[0,0,0],rk:null}));let di=0;
  const solid=(x,y,z,vx,vy,vz,sx,sy,sz,life,r,g,b,paper=0,smoke=0)=>{let n=0;while((Dd[di].rk||Dd[di].on)&&n++<ND)di=(di+1)%ND;const d=Dd[di];di=(di+1)%ND;d.on=1;d.x=x;d.y=y;d.z=z;d.vx=vx;d.vy=vy;d.vz=vz;d.sx=sx;d.sy=sy;d.sz=sz;d.life=life;d.t=0;d.paper=paper;d.smoke=smoke;d.rk=null;d.fl=0;d.ring=0;d.c[0]=r;d.c[1]=g;d.c[2]=b;d.ax.set(rs(1),rs(1),rs(1)).normalize();d.w=paper?rs(5):rs(14);d.q.setFromAxisAngle(d.ax,rnd(6));return d;};
  // ---------- scorch marks
  const kg=quad(),kP=ia(kg,'aP',NK,4),kN=ia(kg,'aN',NK,4),kK=ia(kg,'aK',NK,1);const km=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:'attribute vec4 aP,aN;attribute float aK;varying vec2 q;varying vec2 s;varying float kd;void main(){q=position.xy;kd=aK;s=vec2(fract(aP.x*.37+aP.z*.71),aN.w);vec3 n=aN.xyz,t=abs(n.y)>.5?vec3(1.,0.,0.):vec3(0.,1.,0.),b=cross(n,t);gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+(t*q.x+b*q.y)*aP.w,1.);}',
    fragmentShader:`varying vec2 q,s;varying float kd;float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){float r=length(q),a=atan(q.y,q.x);vec2 u=q*4.+s.x*50.;if(kd>.5){float w=ns(vec2(a*2.6+s.x*40.,2.)),F=1.-smoothstep(70.,90.,s.y);if(kd<1.5){float hole=1.-smoothstep(.16,.34,r+(w-.5)*.2),chip=1.-smoothstep(.42,.80,r+(w-.5)*.55);float A=max(hole*.96,chip*.72)*F;gl_FragColor=vec4(mix(vec3(.17,.16,.14),vec3(.006),max(hole,smoothstep(.5,.1,r)*.6))*A*(.6+.5*ns(u*3.)),A);}else{float hole=1.-smoothstep(.10,.16,r+(w-.5)*.1),ln=smoothstep(.93,1.,abs(sin(a*4.5+w*5.)))*(1.-smoothstep(.2,1.,r))+smoothstep(.94,1.,sin(r*17.+w*3.))*.4*(1.-r),A=max(hole*.96,ln*.55)*F*step(r,1.);gl_FragColor=vec4(mix(vec3(.34,.42,.42),vec3(.003),hole)*A,A);}return;}float n=ns(u)*.6+ns(u*3.1)*.4,ray=ns(vec2(a*5.+s.x*30.,r*1.5));float d=1.-smoothstep(.12,1.,r+(n-.5)*.45+(ray-.5)*.5*r);float fade=1.-smoothstep(70.,90.,s.y);float A=d*.9*fade;float em=smoothstep(.62,.72,n)*d*exp(-s.y*.55)*step(r,.75);gl_FragColor=vec4(vec3(.004,.0035,.003)*A+vec3(1.,.22,.03)*em*2.2,A);}`});
  const marks=new T.Mesh(kg,km);marks.frustumCulled=false;marks.renderOrder=1;marks.visible=false;scene.add(marks);let ki=0,kc=0;
  const mark=(x,y,z,nx,ny,nz,s,kd=0)=>{const i=ki*4;kK[ki]=kd;kg.attributes.aK.needsUpdate=true;kP[i]=x+nx*.04;kP[i+1]=y+ny*.04;kP[i+2]=z+nz*.04;kP[i+3]=s;kN[i]=nx;kN[i+1]=ny;kN[i+2]=nz;kN[i+3]=0;ki=(ki+1)%NK;kc=Math.min(NK,kc+1);kg.instanceCount=kc;marks.visible=true;kg.attributes.aP.needsUpdate=true;};
  // ---------- flashes on the city
  const F=[0,1,2,3].map(()=>({t:1,life:0,r:0,g:0,b:0,fl:0}));
  const flash=(x,y,z,r,g,b,rad,life,fl=0)=>{r*=fx.gain;g*=fx.gain;b*=fx.gain;let k=0,m=-1;for(let i=0;i<4;i++){const q=F[i].t/Math.max(F[i].life,1e-3);if(q>m){m=q;k=i;}}const f=F[k];f.t=0;f.life=life;f.r=r;f.g=g;f.b=b;f.fl=fl;U.fl.value[k].set(x,y,z,1/(rad*rad));};
  // ---------- effects
  const V=new T.Vector3(),V2=new T.Vector3(),Q=new T.Quaternion(),M4=new T.Matrix4(),S3=new T.Vector3(),ZX=new T.Vector3(0,0,-1);
  const O_FIRE={drag:2.2,up:1.4,fin:.02,pow:.33},O_SMOKE={drag:1.1,up:.9,fin:.25},O_DUST={drag:1.7,up:.12,fin:.12},O_TRAIL={drag:1.6,up:.35,fin:.04,now:1},O_STEAM={drag:.35,up:0,fin:.35,light:1,pow:.7},O_SPRAY={drag:1.5,up:.05,fin:.2,light:1,pow:.6};
  function explode(pos,size=6){const s=size,{x,y,z}=pos,gr=roof(x,z,y+1),g=y-gr<s*.75,W=wall(x,y,z,s*.9);const wa=W.a,wx=W.x,wz=W.z,nx=W.nx,nz=W.nz;
    const bx=nx*s*.35,bz=nz*s*.35,by=g?Math.max(s*.35-y+gr,0):0;const slow=Math.pow(s/6,.35);
    const H=film&&s>3.4;if(H){if(Bl.length>=NB)Bl.splice(0,1);Bl.push({x:x+bx*1.2,y:(g?gr:y-s*.35),z:z+bz*1.2,w:s*1.3,t:0,sp:1/slow,seed:Math.random(),mir:Math.random()<.5?1:0,wx:rs(1)+.6,wz:rs(1)});}
    flash(x+bx,y+by+s*.35,z+bz,58,24,7,s*1.35,(H?2.1:1.5)*slow,1);streak(1,x+bx,y+by,z+bz,0,0,0,.10,s*2.6,9,6,3.6);streak(1,x+bx,y+by,z+bz,0,0,0,.45,s*2.4,.5,.17,.045);
    for(let i=0;i<(H?0:6);i++){const p=puff(x+bx+rs(s*.32),y+by+rs(s*.24),z+bz+rs(s*.32),rs(s*.6)+nx*s*.5,rnd(s*.2,s*.8),rs(s*.6)+nz*s*.5,rnd(2.1,3)*slow,s*.55,s*rnd(1.35,1.8),0,52,1,.045,rnd(1.25,1.6),O_FIRE);p.t=-i*.022;}
    for(let i=0;i<(H?g?2:4:7);i++){const a=rnd(6.28),e=rnd(g?.1:-.6,.9),c=Math.cos(e);puff(x+bx,y+by,z+bz,Math.cos(a)*c*s*rnd(2.2,3.6)+nx*s,Math.sin(e)*s*2.6,Math.sin(a)*c*s*rnd(2.2,3.6)+nz*s,rnd(.8,1.5)*slow,s*.22,s*rnd(.6,.95),2,46,.95,.05,1.7,O_FIRE);}
    for(let i=0;i<(H?3:8);i++){const p=puff(x+bx+rs(s*.45),y+by+rnd(-.1,.6)*s,z+bz+rs(s*.45),rs(s*.25)+nx*s*.25,rnd(.25,.7)*s*.7,rs(s*.25)+nz*s*.25,rnd(4.5,8)*slow,s*.7,s*rnd(1.7,2.6),20,63,.88,rnd(.014,.035),.42,O_SMOKE);p.t=-rnd(.12,.55)-(H?1.6:0);}
    if(g){for(let i=0;i<14;i++){const a=i/14*6.28+rs(.2);puff(x+Math.cos(a)*s*.3,gr+.5+rnd(.4),z+Math.sin(a)*s*.3,Math.cos(a)*s*rnd(2.4,3.6),rnd(.4),Math.sin(a)*s*rnd(2.4,3.6),rnd(1.8,3.4),s*.25,s*rnd(.75,1.1),28,63,.34,.30,0,O_DUST);}mark(x,gr,z,0,1,0,s*.85);}
    if(wa)mark(wx,y,wz,nx,0,nz,s*.8);
    for(let i=0;i<110;i++){const a=rnd(6.28),e=rnd(g?0:-1,1.35),c=Math.cos(e),v=s*rnd(1.8,6.2),q=rnd(.5,1.3);streak(0,x+bx,y+by,z+bz,Math.cos(a)*c*v+nx*v*.5,Math.sin(e)*v,Math.sin(a)*c*v+nz*v*.5,rnd(.5,2.1),rnd(.02,.05),14*q,5.6*q*q,1.2*q*q,.035,11,1.1);}
    const nd=Math.min(16,6+s);for(let i=0;i<nd;i++){const a=rnd(6.28),v=s*rnd(1.1,3),k=rnd(.10,.42)*Math.sqrt(s/6),q=rnd(.03,.14);solid(x+bx,y+by,z+bz,Math.cos(a)*v+nx*v,rnd(.8,2.6)*s,Math.sin(a)*v+nz*v,k*rnd(.5,1.8),k*rnd(.3,1),k,rnd(4,7),q,q*.95,q*.88,0,i<4?1.6:0);}
    for(let i=0;i<9;i++)solid(x+bx+rs(2),y+by+rs(2),z+bz+rs(2),rs(s*1.6),rnd(.6,1.6)*s,rs(s*1.6),.21,.004,.297,rnd(6,10),.6,.58,.5,1);
    // embers ride the hot air and die slowly
    const ne=s>8?46:s>4.5?20:8;for(let i=0;i<ne;i++){const q=streak(0,x+bx+rs(s*.5),y+by+rnd(s*.6),z+bz+rs(s*.5),rs(s*.7)+1.2,rnd(.5,1.7)*s*.7,rs(s*.7)+.5,rnd(2.2,5),rnd(.025,.05),9,2.7,.35,.03,-.5,1.1);q.pure=1;q.em=1;}
    // the hot heart that keeps rolling inside the smoke
    if(s>6&&!H)for(let i=0;i<5;i++){const p=puff(x+bx+rs(s*.4),y+by+rnd(s*.3,s*.9),z+bz+rs(s*.4),rs(s*.3),rnd(.5,1)*s*.8,rs(s*.3),rnd(2.6,3.8)*slow,s*.5,s*rnd(1.1,1.5),4,44,.9,.03,rnd(.8,1.1),O_FIRE);p.t=-rnd(.15,.4);}}
  function smoke(pos,size=2,c){const p=puff(pos.x,pos.y,pos.z,rs(.4)+.5,rnd(.8,1.6),rs(.4),rnd(4,7),size*.5,size*rnd(1.5,2.2),24,63,.62,rnd(.05,.10),0,O_SMOKE);if(c&&p){p.cr=c[0];p.cg=c[1];p.cb=c[2];}}
  const flame=(x,y,z,s)=>puff(x,y,z,rs(.5),rnd(2.2,4)*s*.5,rs(.5),rnd(.6,.95),s*.55,s*rnd(.9,1.3),2,24,1,.05,rnd(2,2.6),O_FIRE);
  const fd=new T.Vector3();
  function muzzle(pos,dir,k=1){fd.copy(dir).normalize();const{x,y,z}=pos,big=k>1.3;flash(x+fd.x*1.5,y+fd.y*1.5,z+fd.z*1.5,(big?6.5:3)*k,(big?3:1.5)*k,(big?.8:.45)*k,big?5.5:4,big?.07:.05);streak(1,x+fd.x*.4*k,y+fd.y*.4*k,z+fd.z*.4*k,0,0,0,.05,.85*k,6,3,.9);if(big)streak(1,x+fd.x*1.6,y+fd.y*1.6,z+fd.z*1.6,0,0,0,.06,7.5,1.5,.62,.13);
    for(let i=0;i<(big?9:5);i++){const l=rnd(.3,i>1?.7:1.7)*k,w_=i>1?.75:.08,sx=rs(w_),sy=rs(w_),sz=rs(w_);const s=streak(3,x+(fd.x+sx)*l,y+(fd.y+sy)*l,z+(fd.z+sz)*l,0,0,0,.045,rnd(.06,.13)*k,9,3.8,.8);s.tx=x;s.ty=y;s.tz=z;s.d=-1;}
    if(big){for(let i=0;i<3;i++){const v=rnd(20,46);streak(0,x+fd.x,y+fd.y,z+fd.z,(fd.x+rs(.35))*v,(fd.y+rs(.35))*v,(fd.z+rs(.35))*v,rnd(.12,.3),.016,12,5,1,.03,8,2);}const p=puff(x+fd.x*.7,y+fd.y*.7,z+fd.z*.7,fd.x*7+rs(1),fd.y*7+.6,fd.z*7+rs(1),rnd(.9,1.7),.3,rnd(1.4,2.3),24,62,.27,.24,.25,O_TRAIL);p.now=1;}
    else puff(x+fd.x*.5,y+fd.y*.5,z+fd.z*.5,fd.x*3,fd.y*3+.3,fd.z*3,rnd(.5,.9),.18,rnd(.7,1.1),30,60,.20,.22,0,O_TRAIL);}
  function tracer(from,to,o){const d=V.copy(to).sub(from).length();if(d<.5)return;V.multiplyScalar(1/d);const v=(o&&o.speed)||820,s=streak(3,from.x,from.y,from.z,V.x*v,V.y*v,V.z*v,d/v,(o&&o.w)||.045,(o&&o.r)||9,(o&&o.g)||2.6,(o&&o.b)||.7,.016,0,0);s.tx=to.x;s.ty=to.y;s.tz=to.z;s.d=d;s.len=Math.min((o&&o.len)||.016,d/v*.7);s.hit=!(o&&o.miss);}
  // a spent case: thrown out to the right, turning, and it rings where it lands
  function shell(p,vx,vy,vz){const d=solid(p.x,p.y,p.z,vx+rs(.8),vy+rnd(.8),vz+rs(.8),.075,.075,.34,3.2,.95,.55,.16);d.w=rs(26);d.fl=p.y<60?roof(p.x+vx*.7,p.z+vz*.7):0;if(d.fl>p.y)d.fl=0;d.ring=2;}
  // what a round does depends on what it meets. k scales it up for rockets
  const C=(n,x,y,z,nx,ny,nz,v0,v1,sp,l0,l1,w,r,g,b,gr=11,len=.022)=>{for(let i=0;i<n;i++){const v=rnd(v0,v1);streak(0,x,y,z,(rs(sp)+nx)*v,(rs(sp)+ny+.25)*v,(rs(sp)+nz)*v,rnd(l0,l1),w,r,g,b,len,gr,1.6);}};
  // the round itself is a small shell: a knuckle of fire, then a black knot of smoke that drifts
  const pop=(x,y,z,nx,ny,nz,k)=>{for(let i=0;i<2;i++){const q=puff(x+nx*.3+rs(.2),y+ny*.3+rs(.2),z+nz*.3+rs(.2),nx*rnd(1,4)+rs(1.5),ny*2+rnd(.3,1.6),nz*rnd(1,4)+rs(1.5),rnd(.34,.6),.35*k,rnd(1,1.5)*k,1,34,1,.035,rnd(1.7,2.2),O_FIRE);q.now=1;}puff(x+nx*.4,y+ny*.3+.2,z+nz*.4,nx*1.6+rs(.6),ny+rnd(.6,1.4),nz*1.6+rs(.6),rnd(1.3,2.4),.4*k,rnd(1.2,1.9)*k,26,63,.55,.035,0,O_SMOKE);};
  function impact(kind,x,y,z,nx,ny,nz,k=1,col){
    if(kind==='glass'){streak(1,x+nx*.3,y,z+nz*.3,0,0,0,.09,1.1*k,3,3.4,3.2);mark(x,y,z,nx,ny,nz,rnd(.8,1.3)*k,2);C(6,x,y,z,nx,ny,nz,4,13,.7,.12,.3,.014,7,4.2,1.6);
      for(let i=0;i<9*k;i++){const q=rnd(.10,.34);const d=solid(x+nx*.2+(nz?rs(.9):0),y+rs(.8),z+nz*.2+(nx?rs(.9):0),nx*rnd(1,5)+rs(1.6),rnd(-1,2.6),nz*rnd(1,5)+rs(1.6),q,q*rnd(.6,1.5),.018,rnd(2.5,4.5),.42,.60,.58);d.w=rs(17);}
      for(let i=0;i<7*k;i++){const q=streak(0,x+nx*.3+(nz?rs(.8):0),y+rs(.7),z+nz*.3+(nx?rs(.8):0),nx*rnd(1,4)+rs(1.4),rnd(-1,2),nz*rnd(1,4)+rs(1.4),rnd(.5,1.4),.016,2.2,2.9,2.8,.012,11,.4);q.pure=1;q.em=1;}
      puff(x+nx*.3,y,z+nz*.3,nx*1.5,.2,nz*1.5,rnd(.6,1),.25,rnd(.9,1.4)*k,30,63,.20,.45,0,O_DUST);return;}
    if(kind==='neon'){const c=col||NEO;flash(x+nx*2,y,z+nz*2,9,5,1.6,6,.10);streak(1,x+nx*.4,y,z+nz*.4,0,0,0,.12,2*k,6,6.4,5.2);C(20*k,x,y,z,nx,ny,nz,3,15,.9,.35,1.25,.017,13,6.5,1.7,12,.03);for(let i=0;i<5*k;i++)solid(x,y+rs(.5),z,nx*rnd(1,5)+rs(2),rnd(0,3),nz*rnd(1,5)+rs(2),rnd(.08,.3),rnd(.05,.22),.02,rnd(3,5),c[0],c[1],c[2]);puff(x+nx*.3,y,z+nz*.3,nx,.8,nz,rnd(1,1.7),.2,rnd(.9,1.5)*k,22,62,.42,.06,0,O_SMOKE);return;}
    if(kind==='metal'){flash(x,y,z,9,4.4,1.2,4,.06);streak(1,x,y,z,0,0,0,.08,2.6*k,11,5.4,1.3);streak(1,x,y,z,0,0,0,.2,1.5*k,3,.9,.15);C(20*k,x,y,z,nx,ny,nz,9,38,.8,.2,.75,.034,17,7.4,1.5,9,.034);for(let i=0;i<2*k;i++)solid(x,y,z,nx*3+rs(6),rnd(5),nz*3+rs(6),rnd(.1,.34),.03,rnd(.1,.3),rnd(2,4),.06,.06,.055);pop(x,y,z,nx,ny,nz,k);return;}
    if(kind==='water'){for(let i=0;i<14*k;i++){const v=rnd(3,10);streak(4,x,y+.05,z,(rs(.35)+nx*.8)*v,rnd(.7,1)*v,(rs(.35)+nz*.8)*v,rnd(.4,.9),rnd(.02,.04),1.3,1.7,1.7,.04,11,.7);}for(let i=0;i<2;i++)puff(x+nx*.3,y+.2,z+nz*.3,nx*2+rs(.5),rnd(2.5,5),nz*2+rs(.5),rnd(.7,1.2),.22,rnd(.9,1.6)*k,24,60,.45,.62,0,O_SPRAY);return;}
    // concrete, tile, asphalt: a bright chip of a flash, a fist of dust that jumps off the wall, chips that fall
    const st=ny>.5;if(k>1.1)pop(x,y,z,nx,ny,nz,k*.8);C(st?11:9,x,y,z,nx,ny,nz,5,22,.75,.14,.55,.024,13,5.6,1.2);streak(1,x+nx*.2,y+ny*.2,z+nz*.2,0,0,0,.07,1.5*k,9,4.6,1.3);mark(x,y,z,nx,ny,nz,rnd(.5,.85)*k,1);
    for(let i=0;i<3+k;i++){const v=rnd(2.5,7.5)*(i?1:1.5);puff(x+nx*.15,y+ny*.1,z+nz*.15,nx*v+rs(1.2),ny*v*1.15+rs(.6)+.4,nz*v+rs(1.2),rnd(1.1,2.6),.22,rnd(1.2,2.4)*k,28,63,.62,rnd(.26,.40),0,O_DUST);}
    for(let i=0;i<5*k;i++){const q=rnd(.05,.2);solid(x+nx*.1,y+ny*.1,z+nz*.1,nx*rnd(2,8)+rs(2.4),ny*rnd(2,6)+rnd(3.4),nz*rnd(2,8)+rs(2.4),q,q*.7,q*1.2,rnd(2,3.6),.20,.19,.165);}}
  const NEO=[.7,.12,.05];
  // where a point on a wall is glass and where it is a pier: floors of about 3.4 m, bays of about 2.6 m
  const surface=(x,y,z)=>{const w=wall(x,y,z,1.6);if(!w.a)return'ground';if(y<3)return'glass';const u=w.x*-w.nz+w.z*w.nx,f=((y%3.4)+3.4)%3.4/3.4,g=((u%2.6)+2.6)%2.6/2.6;return f>.26&&f<.80&&g>.16&&g<.84?'glass':'concrete';};
  const gush=(x,y,z,nx,nz,k)=>{for(let i=0;i<3;i++){const v=rnd(4,7.5)*k;streak(4,x,y,z,nx*v+rs(.6),rnd(.4,1.6),nz*v+rs(.6),rnd(.9,1.7),rnd(.07,.13),.32,.46,.47,.055,11,.15);}if(Math.random()<.45)puff(x+nx*.4,y-.2,z+nz*.4,nx*3.5*k,rnd(-1,.4),nz*3.5*k,rnd(.9,1.4),.3,rnd(1,1.8),24,60,.34,.6,0,O_SPRAY);};
  const arc=(x,y,z,k=1)=>{C(14*k,x,y,z,0,.3,0,2,11,1,.3,1.1,.016,12,7.5,3,12,.03);streak(1,x,y,z,0,0,0,.10,1.8*k,5,7,7);flash(x,y,z,4,5,4,7,.10);};
  const at=(x,y,z,k,kind)=>{const w=wall(x,y,z,1.6),nx=w.nx,nz=w.nz;if(w.a){x=w.x;z=w.z;}kind=kind||(w.a?surface(x,y,z):'ground');impact(kind,x,y,z,nx,w.a?0:1,nz,k);return kind;};
  const spatter=(x,y,z)=>{const w=wall(x,y,z,1),nx=w.nx,nz=w.nz,ny=w.a?.2:1;for(let i=0;i<6;i++){const v=rnd(3,11);streak(0,x,y,z,(rs(.8)+nx)*v,(rnd(.7)+ny*.4)*v,(rs(.8)+nz)*v,rnd(.15,.5),.012,8,3.6,1,.02,10,2);}puff(x+nx*.2,y+ny*.2,z+nz*.2,nx*2+rs(.6),1+ny,nz*2+rs(.6),rnd(.7,1.3),.15,rnd(.6,1),32,63,.42,.24,0,O_DUST);};
  // ---------- rockets
  const RK=Array.from({length:32},()=>{const h={next:new T.Vector3(),set(p,v){h.next.copy(p);if(v)h.vel.copy(v);},end(){h.stop();},pos:new T.Vector3(),vel:new T.Vector3(),alive:false,t:0,o:null,em:0,sp:0,body:null,stop(){if(h.alive){h.alive=false;if(h.body){h.body.on=0;h.body.rk=null;h.body=null;}}},detonate(){if(!h.alive)return;h.stop();explode(h.pos,h.o.size||5);}};return h;});let ri=0;const NO={};
  function rocket(pos,dir,o=NO){let h=RK[ri],n=0;while(h.alive&&n++<32){ri=(ri+1)%32;h=RK[ri];}if(h.alive)h.stop();ri=(ri+1)%32;h.o=o;h.alive=true;h.t=0;h.em=0;h.sp=o.speed||170;h.pos.copy(pos);h.next.copy(pos);h.vel.copy(dir).normalize().multiplyScalar(h.sp);const d=solid(pos.x,pos.y,pos.z,0,0,0,.15,.15,1.7,99,.07,.075,.05);d.rk=h;h.body=d;
    h.cold=!!o.big;h.trail=0;if(!o.big)ignite(h);return h;}
  // the motor lights: a white slap of light, a ring, smoke thrown back past the tail
  const ignite=h=>{h.cold=false;const p=h.pos,b=h.o.big,k=b?1.7:1;V.copy(h.vel).normalize();flash(p.x-V.x,p.y,p.z-V.z,9,4.1,1.1,6,.12);streak(1,p.x-V.x*.6,p.y-V.y*.6,p.z-V.z*.6,0,0,0,.11,1.9*k,10,5.4,1.8);for(let i=0;i<(b?8:4);i++){const v=rnd(4,13)*k;const q=puff(p.x-V.x*.8,p.y-V.y*.8,p.z-V.z*.8,-V.x*v+rs(2.2),-V.y*v+rs(1.6),-V.z*v+rs(2.2),rnd(.6,1.3),.25*k,rnd(.9,1.6)*k,24,62,.30,.16,0,O_TRAIL);q.now=1;}for(let i=0;i<9;i++){const v=rnd(8,26);streak(0,p.x,p.y,p.z,-V.x*v+rs(4),-V.y*v+rs(4),-V.z*v+rs(4),rnd(.2,.6),.02,13,5.5,1.2,.03,9,1.4);}};
  const stepRocket=(h,dt)=>{const o=h.o;h.t+=dt;if(o.ext){V.copy(h.next).sub(h.pos);const L=V.length(),b=o.big,st=b?1.6:2.1;if(!h.cold){h.trail+=L;while(h.trail>st){h.trail-=st;const u=L>0?1-h.trail/L:1,q=puff(h.pos.x+V.x*u,h.pos.y+V.y*u,h.pos.z+V.z*u,rs(.55)-h.vel.x*.02,rs(.5),rs(.55)-h.vel.z*.02,rnd(2.4,4.2),b?.4:.3,rnd(1.3,2.0)*(b?1.5:1),20,62,b?.62:.52,.27,.42,O_TRAIL);q.now=1;q.dh=1;}}h.pos.copy(h.next);return;}
    if(h.t>(o.life||3)){h.detonate();return;}
    if(o.target){const q=o.target.position||o.target.pos||o.target;V.copy(q).sub(h.pos);const D=V.length();if(D<2.2){h.pos.copy(q);o.onHit&&o.onHit(h.pos,h);h.detonate();return;}V.multiplyScalar(1/D);V2.copy(h.vel).normalize();V2.lerp(V,Math.min(1,(o.turn||1.8)*dt)).normalize();h.vel.copy(V2).multiplyScalar(h.sp);}
    if(o.accel){h.sp+=o.accel*dt;h.vel.setLength(h.sp);}if(o.drop)h.vel.y-=o.drop*dt;const L=h.vel.length()*dt,n=Math.max(1,Math.ceil(L/1.4));
    for(let i=0;i<n;i++){h.pos.addScaledVector(h.vel,dt/n);h.em+=L/n;if(o.collide!==false){let hit=h.pos.y<.15;if(!hit)hit=town.solid(h.pos.x,h.pos.y,h.pos.z);if(hit){h.pos.addScaledVector(h.vel,-1.5*dt/n);h.pos.y=Math.max(h.pos.y,.1);o.onHit&&o.onHit(h.pos,h);h.detonate();return;}}
      if(h.em>1.35){h.em=0;puff(h.pos.x,h.pos.y,h.pos.z,rs(.7)-h.vel.x*.02,rs(.7),rs(.7)-h.vel.z*.02,rnd(1.5,2.6),.22,rnd(1.0,1.5),24,62,.55,.26,0,O_TRAIL);}}};
  // ---------- signal beam
  const beams=[];function beam(pos,color,on=true,id=0){let b=beams[id];if(!on){if(b)b.visible=false;return;}if(!b){b=beams[id]=new T.Mesh(new T.CylinderGeometry(.75,.95,1,28,1,true).translate(0,.5,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,premultipliedAlpha:true,uniforms:{c:{value:new T.Color()},t:U.time},vertexShader:'varying vec3 n,v,w;varying float h;void main(){h=position.y;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;vec4 e=viewMatrix*a;v=-e.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*e;}',
      fragmentShader:'varying vec3 n,v,w;varying float h;uniform vec3 c;uniform float t;float hh(float p){return fract(sin(p*91.3)*4371.);}float ns(float p){float i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(hh(i),hh(i+1.),f);}void main(){float f=abs(dot(normalize(n),normalize(v)));float m=.65+.5*ns(w.y*.25-t*.7)*ns(w.y*.9-t*1.6+w.x);vec3 q=c*pow(f,3.2)*m*(pow(1.-h,2.2)*.26+exp(-h*30.)*.5);gl_FragColor=vec4(q/(1.+max(q.r,max(q.g,q.b))*1.6),0.);}'}));b.scale.set(1,70,1);b.frustumCulled=false;b.renderOrder=5;scene.add(b);}
    b.visible=true;b.position.copy(pos);b.material.uniforms.c.value.set(color);}
  // ---------- street life: steam from manholes, rotor wash on the wet road
  const holes=[],HZ=town.C.plan&&town.geo.roads||[];for(let q=0;q<HZ.length;q++){const r=HZ[q];if(r.br||r.w<4||!r.L)continue;for(let i=0;i+3<r.p.length;i+=2){const x=r.p[i]*.37+r.p[i+2]*.63,z=r.p[i+1]*.37+r.p[i+3]*.63,s=Math.sin(x*3.1+z*7.7)*43758,f=s-Math.floor(s);if(f<.13)holes.push({x:x+(f-.17)*r.w*2,z,e:f});}}
  let wE=0,wD=0,wL=0;const roof=town.floor;
  function ambient(dt){const c=cam.position,H=U.heli.value;for(let i=0;i<holes.length;i++){const h=holes[i],d=Math.hypot(h.x-c.x,h.z-c.z);if(d>115||c.y>90)continue;h.e+=dt*(2.4+3*(Math.sin(U.time.value*.7+i)*.5+.5));while(h.e>1){h.e-=1;puff(h.x+rs(.25),.12,h.z+rs(.25),rs(.25)+.35,rnd(1.3,2.1),rs(.25),rnd(3.2,5.2),.28,rnd(1.5,2.6),30,63,.11,.55,0,O_STEAM);}}
    const g=roof(H.x,H.z,H.y),h=H.y-1.9-g;if(h>13||h<-1)return;const k=Math.pow(1-Math.max(h,0)/13,1.3);wE+=dt*k*14;while(wE>1){wE-=1;const a=rnd(6.28),r=rnd(3.5,7.5),v=rnd(7,14)*(.5+k*.6),ca=Math.cos(a),sa=Math.sin(a);puff(H.x+ca*r,g+.35,H.z+sa*r,ca*v-sa*2,rnd(.3,1.3),sa*v+ca*2,rnd(.6,1.2),.4,rnd(1.3,2.3),26,63,.15*k+.02,.62,0,O_SPRAY);}
    if(g===0){wD+=dt*k*150;while(wD>1){wD-=1;const a=rnd(6.28),r=rnd(3,9),v=rnd(8,17)*(.4+k*.6),ca=Math.cos(a),sa=Math.sin(a);streak(4,H.x+ca*r,.06,H.z+sa*r,ca*v,rnd(.8,3.4),sa*v,rnd(.25,.6),rnd(.010,.024),.9,.95,1.1,.03,9.8,1);}
      wL+=dt*k*5;while(wL>1){wL-=1;const a=rnd(6.28),r=rnd(3,8),v=rnd(5,10);const q=rnd();solid(H.x+Math.cos(a)*r,.12,H.z+Math.sin(a)*r,Math.cos(a)*v,rnd(1.5,4.5)*k+.5,Math.sin(a)*v,q<.5?.21:.09,q<.5?.004:.02,q<.5?.297:.07,rnd(3,6),q<.5?.55:.16,q<.5?.53:.10,q<.5?.46:.04,1);}}}
  // ---------- frame
  const key=new Float32Array(NP),ord=new Uint16Array(NP);const GAPS=[701,301,132,57,23,10,4,1];
  function update(dt){if(!(dt>0))return;dt=Math.min(dt,.1);ambient(dt);blastTick(dt);const H=U.heli.value;
    for(let i=0;i<RK.length;i++)if(RK[i].alive)stepRocket(RK[i],dt);
    let n=0;const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;
    for(let i=0;i<NP;i++){const p=P[i];if(!p.on)continue;p.t+=dt;if(p.t<0)continue;if(p.t>=p.life){p.on=0;continue;}const e=Math.exp(-p.drag*dt);p.vx*=e;p.vy=p.vy*e+p.up*dt;p.vz*=e;
      if(p.light){const dx=p.x-H.x,dz=p.z-H.z,r2=dx*dx+dz*dz,hh=H.y-p.y;if(r2<170&&hh<20&&hh>-2){const r=Math.sqrt(r2)+.5,f=dt*34*(1-r2/170)*(1-Math.max(hh,0)/20);p.vx+=dx/r*f;p.vz+=dz/r*f;p.vy-=f*.12;}}
      {const w=dt*Math.min(1,p.t*.8);p.x+=p.vx*dt+w*1.25;p.y+=p.vy*dt;p.z+=p.vz*dt+w*.55;}if(p.y<.08){p.y=.08;if(p.vy<0)p.vy*=-.1;}p.r+=p.vr*dt*e;const dx=p.x-cx,dy=p.y-cy,dz=p.z-cz;key[i]=dx*dx+dy*dy+dz*dz;ord[n++]=i;}
    for(let g=0;g<8;g++){const G=GAPS[g];for(let i=G;i<n;i++){const o=ord[i],k=key[o];let j=i;while(j>=G&&key[ord[j-G]]<k){ord[j]=ord[j-G];j-=G;}ord[j]=o;}}
    for(let i=0;i<n;i++){const p=P[ord[i]],q=p.t/p.life,g=p.s0+(p.s1-p.s0)*Math.pow(q,p.pow),j=i*4;aP[j]=p.x;aP[j+1]=p.y;aP[j+2]=p.z;aP[j+3]=g;aQ[j]=p.r;aQ[j+1]=p.f0+(p.f1-p.f0)*q;aQ[j+2]=p.a*Math.min(1,p.t/p.fin)*(q>.45?1-Math.pow((q-.45)/.55,1.5):1);aQ[j+3]=p.seed;aT[j]=p.cr;aT[j+1]=p.cg;aT[j+2]=p.cb;aT[j+3]=p.dh?p.h*Math.max(0,1-p.t*3.2):p.h;aW[i*2]=p.wx;aW[i*2+1]=p.wd;}
    pg.instanceCount=n;puffs.visible=n>0&&ready;if(n)for(const k of PK){const a=pg.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}
    let m=0;for(let i=0;i<NS;i++){const s=Sx[i];if(!s.on)continue;s.t+=dt;if(s.t>=s.life+(s.k===3&&s.d>0?s.len:0)){if(s.k===3&&s.d>0&&s.hit)spatter(s.tx,s.ty,s.tz);s.on=0;continue;}const q=s.t/s.life,j=m*4,c=m*3;let f=1;
      if(s.k===0||s.k===4){const e=Math.exp(-s.drag*dt);s.vx*=e;s.vz*=e;s.vy=s.vy*e-s.gr*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;if(s.y<.05){if(s.k===4){s.on=0;continue;}s.y=.05;s.vy=Math.abs(s.vy)*s.bounce;s.vx*=.6;s.vz*=.6;}f=s.k===4?.5:(1-q)*(1-q*.4)*(s.em?.25+Math.random()*1.1:.7+Math.random()*.6);a0[j]=s.x-s.vx*s.len;a0[j+1]=s.y-s.vy*s.len;a0[j+2]=s.z-s.vz*s.len;a0[j+3]=s.w;a1[j]=s.x;a1[j+1]=s.y;a1[j+2]=s.z;a1[j+3]=0;}
      else if(s.k===3){if(s.d<0){f=1-q;a0[j]=s.tx;a0[j+1]=s.ty;a0[j+2]=s.tz;a1[j]=s.x;a1[j+1]=s.y;a1[j+2]=s.z;}else{const h=Math.min(s.t,s.life),b=Math.max(0,s.t-s.len);a0[j]=s.x+s.vx*b;a0[j+1]=s.y+s.vy*b;a0[j+2]=s.z+s.vz*b;a1[j]=s.x+s.vx*h;a1[j+1]=s.y+s.vy*h;a1[j+2]=s.z+s.vz*h;}a0[j+3]=s.w;a1[j+3]=0;}
      else{const e=1-Math.pow(1-q,2.2);a0[j]=a1[j]=s.x;a0[j+1]=a1[j+1]=s.y;a0[j+2]=a1[j+2]=s.z;a0[j+3]=s.k===2?s.w+(s.s1-s.w)*e:s.w*(1-.25*q);a1[j+3]=s.k===2?2:1;f=(1-q)*(1-q);}
      aC[c]=s.r*f;aC[c+1]=s.g*f*(s.k===0&&!s.pure?1-q*.55:1);aC[c+2]=s.b*f*(s.k===0&&!s.pure?1-q*.8:1);m++;}
    // rocket motors: white core, orange plume, glow
    for(let i=0;i<RK.length;i++){const h=RK[i];if(!h.alive||h.cold||m>NS-3)continue;V.copy(h.vel).normalize();const fl=.8+Math.random()*.4;for(let k=0;k<3;k++){const j=m*4,c=m*3,l=(k?1.1:3.4)*fl;a0[j]=h.pos.x-V.x*(.8+l);a0[j+1]=h.pos.y-V.y*(.8+l);a0[j+2]=h.pos.z-V.z*(.8+l);a0[j+3]=k===2?1.7:k?.10:.20;a1[j]=h.pos.x-V.x*.7;a1[j+1]=h.pos.y-V.y*.7;a1[j+2]=h.pos.z-V.z*.7;a1[j+3]=k===2?1:0;if(k===2){a0[j]=a1[j];a0[j+1]=a1[j+1];a0[j+2]=a1[j+2];}aC[c]=k===1?16:k?1.5:8;aC[c+1]=k===1?12:k?.62:3;aC[c+2]=k===1?7:k?.2:.7;m++;}}
    sg.instanceCount=m;streaks.visible=m>0;if(m)for(const k of SK){const a=sg.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,m*a.itemSize);a.needsUpdate=true;}
    let r=0;for(let i=0;i<ND;i++){const d=Dd[i];if(!d.on)continue;if(d.rk){const h=d.rk;V.copy(h.vel).normalize();Q.setFromUnitVectors(ZX,V);M4.compose(h.pos,Q,S3.set(d.sx,d.sy,d.sz));}
      else{d.t+=dt;if(d.t>d.life){d.on=0;continue;}const e=Math.exp(-(d.paper?2.4:.25)*dt);d.vx*=e;d.vz*=e;d.vy=d.vy*e-(d.paper?2.2:12)*dt;if(d.paper&&d.y>.1){d.vx+=Math.sin(d.t*5+i)*dt*5;d.vz+=Math.cos(d.t*4.3+i*2)*dt*5;const ox=d.x-H.x,oz=d.z-H.z,r2=ox*ox+oz*oz;if(r2<150&&H.y-d.y<16){const q=Math.sqrt(r2)+.5;d.vx+=ox/q*dt*22;d.vz+=oz/q*dt*22;}}
        d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;const lo=d.fl+d.sy*.4+.02;if(d.y<lo){if(d.ring){if(d.ring===2)fx.onShell&&fx.onShell(d);d.ring=d.ring===2?1:0;}d.y=lo;d.vy=Math.abs(d.vy)*(d.paper?0:.32);d.vx*=.7;d.vz*=.7;d.w*=.6;}Q.setFromAxisAngle(d.ax,d.w*dt);d.q.premultiply(Q);if(d.smoke>0){d.smoke-=dt;if(d.t<1.6)puff(d.x,d.y,d.z,rs(.3),rs(.3)+.3,rs(.3),rnd(1.2,2.2),.2,rnd(.8,1.2),14,60,.5,.06,.8*(1-d.t/1.6),O_TRAIL);}
        const f=Math.min(1,(d.life-d.t)*2);M4.compose(V.set(d.x,d.y,d.z),d.q,S3.set(d.sx*f,d.sy*f,d.sz*f));}
      dm.setMatrixAt(r,M4);dm.instanceColor.array.set(d.c,r*3);r++;}
    dm.count=r;dm.visible=r>0;if(r){dm.instanceMatrix.needsUpdate=true;dm.instanceColor.needsUpdate=true;}
    if(kc){for(let i=0;i<kc;i++)kN[i*4+3]+=dt;kg.attributes.aN.needsUpdate=true;}
    let any=0;for(let i=0;i<4;i++){const f=F[i],c=U.flc.value[i];if(f.t>=f.life){c.set(0,0,0);continue;}f.t+=dt;const q=Math.min(1,f.t/f.life);let k=f.fl?Math.exp(-q*5)*(1-q)*(.85+Math.random()*.3):1-q;c.set(f.r*k,f.g*k*(1-q*.35),f.b*k*(1-q*.6));any=1;}U.fln.value=any;}
  const PK=['aP','aQ','aT','aW'],SK=['a0','a1','aC'];
  // compile everything while the loading screen is up
    const all=[puffs,streaks,dm,marks];for(const m of all)m.visible=true;const warm=()=>{for(const m of all)m.visible=false;};setTimeout(warm,1500);
  return Object.assign(fx,{clear(){for(const p of P)p.on=0;for(const s of Sx)s.on=0;for(const d of Dd)if(!d.rk)d.on=0;for(const f of F)f.t=f.life;},flame,puff,solid,mark,wall,impact,at,surface,shell,ignite,gush,arc,roof,embers(x,y,z,n,s=1){for(let i=0;i<n;i++){const q=streak(0,x+rs(s),y+rnd(s),z+rs(s),rs(1.2)+1.2,rnd(1.5,4.5),rs(1.2)+.5,rnd(1.4,3.6),rnd(.02,.04),9,2.6,.3,.03,-.5,.9);q.pure=1;q.em=1;}},star:streak,spark:p=>spatter(p.x,p.y,p.z),tracer,muzzle,rocket,explode,smoke,beam,update,flash,steam:holes});}
