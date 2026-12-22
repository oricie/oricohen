// First person, two ways. S.seat: 0 the aircraft from behind, 1 an open view with only the live panels at its edges, 2 the pilot's seat; C goes round.
// S.cockpit is true in the seat only, and may still be written (true sits you down, false stands you up).
// The pilot's seat of the AH-64A. The room is one mesh modelled and lit offline (tools/pit.py); the town's own light, muzzle flashes and
// explosions move across it at run time. Live screens: panels.js. Helmet symbols: visor.js. What the game knows: pitstate.js.
// Four draws and four programs, on layer 5 so that the street mirror and the shadows never see them. Pit axes: x right, y up, z back, eye at 0, metres.
import * as T from 'three';import {unzlibSync} from 'three/examples/jsm/libs/fflate.module.js';import {U,loadImage,SIZE} from './world.js';import {buf} from './util.js';
import {pitState,STEPS} from './pitstate.js';import {createPanels} from './panels.js';import {createVisor} from './visor.js';
const LAYER=5,SC=2.2,FOV0=68,T0=Math.tan(FOV0*Math.PI/360),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=t=>t*t*(3-2*t),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),RAD=Math.PI/180;
const CSS=`.fp #mn,.fp #st,.fp #wp,.fp #ax,.fp #ret,.fp .mk,.fp .br,.fp .th,.fp #help{display:none!important}.fp #obj::before{opacity:.55}.fp #rad{left:18px;bottom:auto;top:14px;transform:none;max-width:min(400px,31vw)}.pit #ho{bottom:39%}.pit #kp{top:55%}.touch.fp #rad{top:10px;max-width:30vw}.touch.fp #obj{top:12px}.pitc,.pitc #c{cursor:pointer}`;
// front of the depth range: the room is always nearer than the town, and the screen space occlusion leaves it alone
const NEAR='gl_Position.z=gl_Position.z*.01-gl_Position.w*.99;';
async function model(){const z=unzlibSync(new Uint8Array(await buf('assets/pit.bin'))),n=new DataView(z.buffer,z.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(z.subarray(4,4+n)));let o=4+n;const nv=h.nv,nt=h.nt/3;
  const p16=(m,s,q,k)=>{let v=0;for(let i=0;i<m;i++){v=v+z[o+i]+z[o+m+i]*256&65535;q[i*s+k]=v;}o+=2*m;},p8=(m,s,q,k)=>{let v=0;for(let i=0;i<m;i++){v=v+z[o+i]&255;q[i*s+k]=v<<24>>24;}o+=m;};
  const p=new Uint16Array(nv*3),u=new Uint16Array(nv*2),k=new Int8Array(nv*4),m=new Uint8Array(nv),a=new Uint16Array(nt),b=new Uint16Array(nt),c=new Uint16Array(nt),ix=new Uint16Array(nt*3);for(let i=0;i<3;i++)p16(nv,3,p,i);for(let i=0;i<2;i++)p16(nv,2,u,i);for(let i=0;i<3;i++)p8(nv,4,k,i);for(let i=0;i<nv;i++)k[i*4+3]=z[o+i];o+=nv;m.set(z.subarray(o,o+nv));o+=nv;p16(nt,1,a,0);p16(nt,1,b,0);p16(nt,1,c,0);for(let i=0;i<nt;i++){ix[i*3]=a[i];ix[i*3+1]=a[i]+b[i]-32768;ix[i*3+2]=a[i]+c[i]-32768;}
  return{h,p,u,k,m,ix};}
export async function createCockpit(scene,ctx){await Promise.race([Promise.all(['600','700'].map(w=>document.fonts.load(w+' 20px "Barlow Semi Condensed"'))),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});const{S,I,au,H,ren,cam:view0,buildings}=ctx,st=pitState(ctx),pan=createPanels(ctx,st),vis=createVisor();const css=document.createElement('style');css.textContent=CSS;document.head.append(css);
  const g=new T.Group();g.visible=false;scene.add(g);view0.layers.enable(LAYER);
  const[D,ic,il]=await Promise.all([model(),loadImage('assets/pit-c.webp'),loadImage('assets/pit-l.webp')]),h=D.h,PN={};h.parts.forEach((p,i)=>{PN[p.n]=i;});
  const tm=(i,srgb)=>{const t=new T.Texture(i);t.flipY=false;t.anisotropy=4;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t;};
  // ---------- the room ----------
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(D.p,3,true));geo.setAttribute('uv',new T.BufferAttribute(D.u,2,true));geo.setAttribute('nk',new T.BufferAttribute(D.k,4,false));geo.setAttribute('mt',new T.BufferAttribute(D.m,1,false));const u2=new Uint16Array(h.nv*2),q16=v=>Math.round(cl(v,0,1)*65535);
  const bc=pan.ball();for(const d of [...h.dec].sort((a,b)=>pan.size(b)-pan.size(a))){const c=pan.place(d.n,d.w,d.h);d.i.forEach((v,j)=>{u2[v*2]=q16((c.x+(j%2?c.w-.5:.5))/pan.PA);u2[v*2+1]=q16((c.y+(j>1?.5:c.h-.5))/pan.PA);});}
  {const c=bc,b=h.parts[PN.ball],nz=V(...b.a),nx=V(0,1,0).cross(nz).normalize(),ny=nz.clone().cross(nx),d=V();for(let i=0;i<h.nv;i++)if(D.m[i]===7){d.set(...[0,1,2].map(k=>D.p[i*3+k]/65535*(h.hi[k]-h.lo[k])+h.lo[k]-b.p[k]));const x=d.dot(nx),y=d.dot(ny),z=d.dot(nz)*1.3,l=Math.hypot(x,y,z)||1;u2[i*2]=q16((c.x+(.5+x/l*.42)*c.w)/pan.PA);u2[i*2+1]=q16((c.y+cl(.5-Math.asin(cl(y/l,-1,1))/Math.PI,.02,.98)*c.h)/pan.PA);}}
  geo.setAttribute('uv2',new T.BufferAttribute(u2,2,true));geo.setIndex(new T.BufferAttribute(D.ix,1));
  const NP=h.parts.length,B=h.parts.map(()=>new T.Matrix4()),uL=V(),uR=V(),uF=V(),uFd=V(0,.2,-1),uP={value:0},time={value:0},dmg={value:0};const L3={uL:{value:uL},uR:{value:uR},uF:{value:uF},uFd:{value:uFd},uP};
  const room=new T.Mesh(geo,new T.ShaderMaterial({defines:{NP},uniforms:{...L3,tC:{value:tm(ic,1)},tL:{value:tm(il)},tP:{value:pan.ptex},uB:{value:B},lo:{value:V(...h.lo)},sz:{value:V(...h.hi).sub(V(...h.lo))},uW:{value:V()}},
    vertexShader:`uniform mat4 uB[NP];uniform vec3 lo,sz;attribute vec4 nk;attribute float mt;attribute vec2 uv2;varying vec2 u,w;varying vec3 n,p,o;varying float m;void main(){mat4 b=uB[int(nk.w+.5)];o=position*sz+lo;vec4 q=b*vec4(o,1.);p=q.xyz;n=mat3(b)*nk.xyz;m=mt;u=vec2(uv.x,1.-uv.y);w=uv2;gl_Position=projectionMatrix*modelViewMatrix*q;${NEAR}}`,
    fragmentShader:`uniform sampler2D tC,tL,tP;uniform vec3 uL,uR,uF,uFd,uW;uniform float uP;varying vec2 u,w;varying vec3 n,p,o;varying float m;
      float h3(vec3 q){q=fract(q*.3183+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
      float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 N=normalize(n),E=normalize(-p);if(dot(N,E)<0.)N=reflect(N,E);vec3 c=texture2D(tC,u).rgb,l=texture2D(tL,u).rgb;l*=l;vec4 k=texture2D(tP,w);
        float gl=14.,sp=.05,em=0.;if(m<.5){gl=22.;sp=.055;}else if(m<1.5){gl=46.;sp=.42;}else if(m<2.5){gl=34.;sp=.06;}else if(m<3.5){gl=5.;sp=.012;}else if(m<4.5){gl=16.;sp=.05;}else{gl=60.;sp=.05;}
        if(m>5.5&&m<6.5){c=k.rgb*.8;em=1.;}else if(m>6.5&&m<7.5){c=k.rgb*.9;em=.8;}else if(m>7.5){em=1.3;}else{c=mix(c,k.rgb*.75,k.a);em=k.a*.55*step(m,3.5);}
        // painted steel has a fine crinkle: it breaks the highlights up
        if(m<.5||m>3.5&&m<4.5){vec3 q=o*(m<.5?620.:380.);float f=1./(1.+length(fwidth(q))*1.2);vec3 b=vec3(ns(q),ns(q+7.),ns(q+13.))-.5;N=normalize(N+b*f*.75);}
        vec3 A=l.r*uL+l.g*uR,dl=normalize(vec3(-.80,.50,-.34)),dr=normalize(vec3(.80,.50,-.34)),dp=normalize(vec3(0.,.93,.36));
        vec3 r=c*(A*1.95+l.b*uP*vec3(.34,1.,.62)*1.25);
        float f=.35+.65*pow(1.-max(dot(N,E),0.),4.)*3.;float gn=(gl+8.)*.125;
        r+=sp*f*gn*(uL*sqrt(l.r)*pow(max(dot(N,normalize(dl+E)),0.),gl)+uR*sqrt(l.g)*pow(max(dot(N,normalize(dr+E)),0.),gl)+uP*vec3(.3,1.,.6)*.35*l.b*pow(max(dot(N,normalize(dp+E)),0.),gl));
        float fl=max(dot(N,uFd),0.);r+=uF*(c*(fl*.9+.10)+sp*f*gn*pow(max(dot(N,normalize(uFd+E)),0.),gl))*(l.r+l.g+.04);
        r+=c*em*uP*vec3(.62,1.,.70)*.95+c*uW*(.3+l.b);
        gl_FragColor=vec4(r,1.);}`}));
  room.renderOrder=-100;g.add(room);
  // ---------- the screens ----------
  const SL={A:0,B:1,C:2,T:3,L:4,L0:5,L1:6},AUX={3:[0,0,256,256],4:[256,0,256,96],5:[258,104,124,36],6:[384,104,126,36]},pos=[],suv=[],slt=[],six=[];
  for(const s of h.scr){const id=SL[s.s],[nx,ny]=s.n,b=pos.length/3,a=AUX[id];pos.push(...s.p);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let x=i/(nx-1),y=j/(ny-1);suv.push(x,y);slt.push(id,a?(a[0]+x*a[2])/512:x,a?1-(a[1]+(1-y)*a[3])/256:y);}
    for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const o=b+j*nx+i;six.push(o,o+1,o+nx+1,o,o+nx+1,o+nx);}}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(pos,3));sg.setAttribute('uv',new T.Float32BufferAttribute(suv,2));sg.setAttribute('sl',new T.Float32BufferAttribute(slt,3));sg.setIndex(six);
  const srt=new T.WebGLRenderTarget(288,256,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter}),uS={value:-1},uG={value:1},uN={value:0};
  const scr=new T.Mesh(sg,new T.ShaderMaterial({uniforms:{...L3,tA:{value:pan.tx[0]},tB:{value:pan.tx[1]},tD:{value:pan.tx[2]},tX:{value:pan.tx[3]},tS:{value:srt.texture},uS,uG,uN,t:time},vertexShader:`attribute vec3 sl;varying vec2 u,w;varying float s;void main(){u=uv;w=sl.yz;s=sl.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${NEAR}}`,
    fragmentShader:`uniform sampler2D tA,tB,tD,tX,tS;uniform float uS,uG,uN,uP,t;uniform vec3 uL,uR;uniform vec4 fa;varying vec2 u,w;varying float s;float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      void main(){vec3 a=texture2D(tA,u).rgb,b=texture2D(tB,u).rgb,d=texture2D(tD,u).rgb,x=texture2D(tX,w).rgb,c=s<.5?a:s<1.5?b:s<2.5?d:x;float k=1.;vec2 q=u*2.-1.;
        if(s<2.5||s<3.5&&s>2.5){float ln=s<.5?150.:120.,fw=fwidth(u.y*ln);k=1.-.30*(1.-smoothstep(.25,.6,fw))*(.5+.5*cos(u.y*ln*6.2832));
          if(abs(s-uS)<.1){vec3 e=texture2D(tS,u).rgb;float l=dot(e,vec3(.32,.6,.12));l=1.-exp(-l*uG);l=pow(l,.62);l+=(hs(floor(u*vec2(288.,256.))+uN)-.5)*(.05+.10*l);l*=1.-.35*dot(q,q)*.5;l*=abs(q.y)>.74?.22:1.;c+=max(l,0.)*mix(vec3(.10,.62,.24),vec3(.55,1.,.68),l*l)*.78;}
          float e=s<2.5?pow(abs(q.x),14.)+pow(abs(q.y),14.):smoothstep(.94,1.,length(q))*1.2;c=c*k*(1.-.18*dot(q,q)*.5)*max(0.,1.-e);
          // curved glass: a soft shine of the street on its shoulder
          float r=smoothstep(.25,1.,q.y*.6-q.x*.55)*.5,v=smoothstep(.25,1.,q.y*.6+q.x*.55)*.5;c=c*(.62+.62*uP)+(uL*r+uR*v)*.028+vec3(.0012,.0022,.0016);}
        else c*=.55+.95*uP;
        
        #ifdef FLAT
        float al=1.;if(s>2.5){float l=length(q);if(l>1.)discard;al=.95*fa.y*(1.-smoothstep(.97,1.,l));}else{vec2 z=1./max(fwidth(q),vec2(1e-5)),d=max(abs(q)*z-z+9.,0.);float ed=length(d);if(ed>9.)discard;float ln=max(smoothstep(-1.8,-1.,max(abs(q.x)*z.x-z.x,abs(q.y)*z.y-z.y)),smoothstep(7.2,8.,ed));c+=vec3(.05,.20,.10)*ln;if(abs(s-fa.z)<.1)al*=fa.x;}
        gl_FragColor=vec4(c*1.12,al);
        #else
        if(s>2.5&&s<3.5&&length(q)>1.)discard;gl_FragColor=vec4(c*1.12,1.);
        #endif
        }`}));scr.renderOrder=-99;g.add(scr);
  // ---------- the panes: three flat plates with water, scratches, cracks and the town sliding over them ----------
  const gp=[],gu=[],gi=[];{const q=(a,b,c,d,id,w,hh)=>{const o=gp.length/3;gp.push(...a,...b,...c,...d);gu.push(-w,0,id,w,0,id,w,hh,id,-w,hh,id);gi.push(o,o+1,o+2,o,o+2,o+3);};q([-1.0,-.30,-.99],[1.0,-.30,-.99],[.80,.75,-.74],[-.80,.75,-.74],0,.9,1.08);for(const s of [-1,1])q([s*.868,-.30,-.99],[s*.86,-.30,.35],[s*.69,.70,.35],[s*.68,.70,-.735],s,.62,1.02);}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(gp,3));gg.setAttribute('gu',new T.Float32BufferAttribute(gu,3));gg.setIndex(gi);
  const gm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{...L3,t:time,dm:dmg,go:{value:0},vl:{value:0}},vertexShader:`attribute vec3 gu;varying vec3 u,p;void main(){u=gu;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${NEAR}}`,
    fragmentShader:`uniform float t,dm,go,vl,uP;uniform vec3 uL,uR,uF;varying vec3 u,p;
      vec4 hs(vec2 q){vec4 a=fract(vec4(q.xyxy)*vec4(.1031,.1030,.0973,.1099));a+=dot(a,a.wzxy+33.33);return fract((a.xxyz+a.yzzw)*a.zywx);}
      float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(vec2(i,3.)).x,hs(vec2(i+1.,3.)).x,f);}
      // a bead is a tiny lens: the bright street sits upside down in its lower half
      vec4 bead(vec2 q,float c,float dens,float sz){vec2 i=floor(q/c),f=fract(q/c)-.5;vec4 r=hs(i);if(r.x>dens)return vec4(0.);vec2 d=f-(r.yz-.5)*.6;d.x*=1.12;float R=sz*(.35+.65*r.w),l=length(d)/R;if(l>1.)return vec4(0.);float e=1.-smoothstep(.78,1.,l);vec2 k=d/R;float lo=smoothstep(.15,-.85,k.y);return vec4(lo,k.x,smoothstep(.38,.0,length(k-vec2(-.30,.42)))*r.w,e);}
      void main(){float sd=u.z;vec2 q=u.xy;vec3 A=sd<-.5?uL:sd>.5?uR:mix(uL,uR,smoothstep(-.55,.55,q.x));float x=abs(sd)<.5?abs(p.x/p.z):9.;vec3 o=vec3(0.);float al=0.;
        // the town in the pane: slow broad bands that travel with the aircraft, strongest towards the posts
        float ed=abs(sd)<.5?smoothstep(.35,1.05,x):.8,s=n1(q.x*2.3+q.y*1.1+go*.05)*n1(q.x*5.+q.y*2.6-go*.09+4.);o+=A*s*s*(.012+.085*ed);
        o+=uP*vec3(.10,1.,.42)*.010*smoothstep(.34,.0,q.y)*(1.-ed*.6);                          // the green of the panel, low in the glass
        // rain: small beads that sit, larger ones that run back with the wind; a wiper keeps the middle nearly clean
        float cl=abs(sd)<.5?mix(.10,1.,smoothstep(.42,.80,x)):1.;vec4 b=bead(q,.0230,.40*cl,.21);if(b.w==0.)b=bead(q*1.13+3.1,.0110,.20*cl,.26);
        vec2 w=q;float col=floor(w.x/.030);vec4 cr=hs(vec2(col,7.));w.y+=(cr.x*3.+t*(.03+.12*cr.y+vl*.35));w.x+=sin(w.y*21.+cr.z*9.)*.0035;vec4 d=bead(w*vec2(1.,.52),.030,.16*cl,.105);if(d.w>0.)b=d;
        if(b.w>0.){vec3 z=mix(uL,uR,.5+.5*b.y);o+=(z*(.02+.20*b.x*b.x)+(uL+uR)*.16*b.z+uF*.12*b.x)*b.w;al+=.30*b.w*(1.-b.x*.5);}
        // hits star the glass near its edges
        if(dm>0.&&abs(sd)<.5)for(int i=0;i<3;i++){float fi=float(i),k=clamp(dm*3.-fi,0.,1.);if(k<=0.)break;vec2 c=i==0?vec2(.66,.20):i==1?vec2(-.64,.44):vec2(-.70,.13),v=q-c;float r=length(v),R=(.09+.17*k);if(r>R)continue;float an=atan(v.y,v.x)*1.9099+fi*2.+sin(r*70.+fi)*.05,ia=floor(an);vec4 hh=hs(vec2(ia,fi+11.));float lp=R*(.4+.6*hh.x),dl=abs(fract(an)-.5-(hh.y-.5)*.7)*r*.52,ln=(1.-smoothstep(.0003,.0011,dl))*step(r,lp);
          float rr=r*(1.+.08*sin(an*3.1)),rg=min(abs(rr-.022),abs(rr-.055*(.8+.4*hh.z)));ln=max(ln,(1.-smoothstep(.0003,.0010,rg))*step(hh.w,.75)*.8);ln=max(ln,(1.-smoothstep(.006,.011,r)));ln*=1.-r/R*.6;o+=(A*.5+.06+uF*.4)*ln;al+=ln*.45;}
        o+=uF*.012;gl_FragColor=vec4(o,min(al,.85));}`});
  const glass=new T.Mesh(gg,gm);glass.renderOrder=60;glass.frustumCulled=false;g.add(glass);
  // ---------- the open view: the same screens as plates of dark glass on the lens, units of a 720 line picture ----------
  const fp=new T.BufferAttribute(new Float32Array(48),3),fu=[],fs=[],fi=[];for(let i=0;i<4;i++){for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){fu.push(x,y);fs.push(i,i>2?x*.5:x,y);}fi.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);}fp.setUsage(T.DynamicDrawUsage);const fg=new T.BufferGeometry(),fsl=new T.Float32BufferAttribute(fs,3);fg.setAttribute('position',fp);fg.setAttribute('uv',new T.Float32BufferAttribute(fu,2));fg.setAttribute('sl',fsl);fg.setIndex(fi);
  const fa=new T.Vector4(1,1,0,0),flat=new T.Mesh(fg,new T.ShaderMaterial({defines:{FLAT:1},transparent:true,depthTest:false,depthWrite:false,uniforms:{...scr.material.uniforms,uP:{value:.9},fa:{value:fa}},vertexShader:'attribute vec3 sl;varying vec2 u,w;varying float s;void main(){u=uv;w=sl.yz;s=sl.x;gl_Position=vec4(position.xy,-.998,1.);}',fragmentShader:scr.material.fragmentShader}));flat.renderOrder=80;flat.visible=vis.mesh.visible=false;scene.add(flat,vis.mesh);
  const TL=[0,1,2,3].map(()=>({x:0,y:0,w:0,h:0,a:0,on:false}));let flip=false;   // tiles by page: map, weapons, sight, threat; centre and half size
  const tiles=(asp,e,dt)=>{const W=360*asp,tc=document.body.classList.contains('touch'),k=tc?720/innerHeight:1,P=TL[0],Q=TL[1],R=TL[2],D=TL[3],si=flip?-1:1,lim=W*.4;const ar=p=>{const c=pan.tx[pan.page.indexOf(p)].image;return c.width/c.height;};
    const hh=Math.min(tc?54*k:97,(lim-(tc?12*k:18))/ar(0)/2),m=tc?12*k:18;P.h=hh;P.w=hh*ar(0);Q.h=tc?hh*.94:hh;Q.w=Q.h*ar(1);P.x=si*(-W+m+P.w);Q.x=si*(W-m-Q.w);P.y=Q.y=360-m-hh;if(tc){P.x=-W+m+P.w;Q.x=W-68*k-Q.w;P.y=-360+102*k+hh;Q.y=-360+104*k+Q.h;}
    P.on=Q.on=true;R.on=st.sight.kind==='foe'||st.sight.kind==='hoist';D.on=false;for(let i=0;i<st.foes.length;i++){const q=st.foes[i];if(q.hp>0&&!q.gone&&!q.leave&&q.d<300&&!(q.hold&&q.k==='van'))D.on=true;}if(st.msl)D.on=true;
    R.h=tc?31*k:70;R.w=R.h*ar(2);R.x=tc?P.x+P.w-R.w:Q.x+si*(Q.w-R.w);R.y=tc?P.y+P.h+6*k+R.h:Q.y-Q.h-10-R.h;D.h=D.w=tc?31*k:54;D.x=tc?P.x-P.w+D.w:P.x-si*(P.w-D.w);D.y=tc?R.y:P.y-P.h-10-D.h;const g=sm(cl(k01,0,1));
    for(let i=0;i<4;i++){const t=TL[i];t.a+=((t.on?1:0)-t.a)*e(9);const s=t.a<.02?0:.86+.14*t.a,sl=i<3?pan.page.indexOf(i):3,o=i*12,y0=t.y+(1-g)*(i<2?260:0),w=t.w*s*(g>0?1:0),h=t.h*s,ox=(i&1?1:-1)*0+lagx,P_=fp.array;P_[o]=P_[o+9]=(t.x-w+ox)/W;P_[o+3]=P_[o+6]=(t.x+w+ox)/W;P_[o+1]=P_[o+4]=-(y0+h+lagy)/360;P_[o+7]=P_[o+10]=-(y0-h+lagy)/360;for(let j=0;j<4;j++)fsl.array[(i*4+j)*3]=sl;}
    fa.set(TL[2].a,TL[3].a,pan.page.indexOf(2),0);fp.needsUpdate=fsl.needsUpdate=true;};let k01=0,lagx=0,lagy=0;
  for(const m of [room,scr,glass,vis.mesh,flat]){m.layers.set(LAYER);m.frustumCulled=false;}
  // our own shadow stays on the street while the hull is out of the picture: the mesh answers only when the shadow map asks
  {const b=H.body,L=b.layers,t0=L.test.bind(L);L.test=l=>inside?!!(window.G3&&window.G3.moon.shadow.map&&ren.getRenderTarget()===window.G3.moon.shadow.map):t0(l);}
  // ---------- light: what the street throws in from either side, read from the same map that lights the walls ----------
  const LF=U.lf.value.image,lw=LF.width,lf=LF.getContext('2d').getImageData(0,0,lw,lw).data;const wash=(o,sx,sz,e)=>{let r=0,gg_=0,b=0;for(let i=0;i<3;i++){const d=6+i*8,x=cl(((S.p.x+sx*d)/SIZE+.5)*lw|0,0,lw-1),z=cl(((S.p.z+sz*d)/SIZE+.5)*lw|0,0,lw-1),k=(z*lw+x)*4,f=1/(1+i*.35);r+=lf[k]*f;gg_+=lf[k+1]*f;b+=lf[k+2]*f;}
    const hf=Math.exp(-Math.max(S.p.y-6,0)/34)/255*.92;r*=hf;gg_*=hf;b*=hf;const l=(r*.3+gg_*.5+b*.2),q=v=>(l+(v-l)*1.35);const X=Math.max(0,q(r))+.115,Y=Math.max(0,q(gg_))+.125,Z=Math.max(0,q(b))+.185;o.x+=(X-o.x)*e;o.y+=(Y-o.y)*e;o.z+=(Z-o.z)*e;};
  // ---------- small motions ----------
  const m4=new T.Matrix4(),turnPart=(name,th,par,tx=0,ty=0,tz=0)=>{const i=PN[name],p=h.parts[i];if(i===undefined)return;const[ax,ay,az]=p.a,c=Math.cos(th),s=Math.sin(th),k=1-c,[x,y,z]=p.p,e=B[i].elements;e[0]=c+ax*ax*k;e[4]=ax*ay*k-az*s;e[8]=ax*az*k+ay*s;e[1]=ay*ax*k+az*s;e[5]=c+ay*ay*k;e[9]=ay*az*k-ax*s;e[2]=az*ax*k-ay*s;e[6]=az*ay*k+ax*s;e[10]=c+az*az*k;e[12]=x+tx-e[0]*x-e[4]*y-e[8]*z;e[13]=y+ty-e[1]*x-e[5]*y-e[9]*z;e[14]=z+tz-e[2]*x-e[6]*y-e[10]*z;if(par)B[i].premultiply(B[PN[par]]);};
  const eul=new T.Euler(),qa=new T.Quaternion(),qb=new T.Quaternion(),pb=h.parts[PN.ball];const nz=(t,s)=>Math.sin(t*23.1+s)*.5+Math.sin(t*37.7+s*2.3)*.32+Math.sin(t*61.3+s*4.1)*.18;const N={};const ease=(n,v,e)=>N[n]=(N[n]===undefined?v:N[n]+(v-N[n])*e);
  const ndl=(n,v,e,a=0)=>turnPart(n,(135-270*cl(ease(n,v,e)+a,-.02,1.04))*RAD);
  let k=0,inside=false,night=0,tt=0,armed=1,cover=0,hx=0,hy=0,hr=0,hyaw=0,hp0=0,py=0,pvy=0,vy0=0,chx=0,chv=0,chy=0,chw=0,go=0,lastHp=100,hit=0,shotT=9,lum=1,safeT=0,spin=0,aim0=null,lampK=1;st.lampOn=true;st.ack=false;const flash=V(),sideL=V(),sideR=V(),fd=V(),eye=V(),d1=V(),pq=new T.Quaternion(),cq=new T.Quaternion(),cp=V(),up=V(0,1,0);
  st.sight={kind:'none',name:'',d:0,x:1,hp:1};
  // ---------- the gunner's picture ----------
  const sc=new T.PerspectiveCamera(8,288/256,1,700),sp=V(),sl=V(),wr=V();let sT=0,near=1,shown=0;const off=[];st.sightCalls=0;
  function sight(dt,idle){const s=st.sight,e=st.sel,m=st.mark,W=window.G3;let kind='none',size=9;if(st.hoist&&m){kind='hoist';wr.set(m.x,(m.y||0)+.5,m.z);size=17;}else if(e&&!e.gone&&e.hp>0){kind='foe';wr.copy(e.p);if(e.k!=='heli')wr.y+=1.2;size=(e.size||9)*1.7;}else if(m){kind='way';wr.set(m.x,(m.y||0)+3,m.z);size=34;}else{wr.set(S.p.x-Math.sin(S.yaw)*200,8,S.p.z-Math.cos(S.yaw)*200);size=70;}
    const d=wr.distanceTo(S.p);if(kind!==s.kind||sl.distanceToSquared(wr)>900)sl.copy(wr);else sl.lerp(wr,1-Math.exp(-dt*14));s.kind=kind;s.d=Math.round(d);if(kind==='foe'){s.name=(e.name||{heli:'GUNSHIP',truck:'GUN TRUCK',van:'VAN',lamp:'SEARCHLIGHT',light:'LIGHT HELO',armour:'ARMOUR',part:'WEAK POINT',boss:'BLACK DRAGON'}[e.k]||'TARGET').toUpperCase();s.hp=e.hp/e.max;}else s.name=kind==='hoist'?'HOIST':kind==='way'?(st.title||'NEXT POINT'):'NO TARGET';
    const f=cl(2*Math.atan(size/near/Math.max(8,d))/RAD,1.6,46);s.x=Math.max(1,Math.round(FOV0/f));if((sT-=dt)>0||idle||!W||!W.city||pan.sightSlot<0)return;const q=W.Q,low=q&&(q.tier==='low'||q.L>4);sT=pan.sightSlot===0?(low?.2:.085):(low?.33:.14);
    sp.set(0,-1.75,-4.6).applyMatrix4(H.g.matrixWorld);if(kind==='hoist')sp.set(S.p.x,S.p.y-2,S.p.z);sc.position.copy(sp);sc.up.set(0,1,0);if(kind==='hoist')sc.up.set(-Math.sin(S.yaw),0,-Math.cos(S.yaw));sc.lookAt(sl);sc.fov=f;sc.far=cl(d*2.2+60,160,700);sc.near=kind==='hoist'?1:2;sc.updateProjectionMatrix();sc.updateMatrixWorld(true);
    // only what the gunner needs: no own hull, no far extras; blocks by the narrow frustum
    const det=W.city.detail;W.city.detail=d<90?det*.5:60;W.city.cull(sc);W.city.detail=det;H.g.visible=false;off.length=0;for(const o of scene.children)if(o.visible&&o.isPoints){o.visible=false;off.push(o);}
    const old=ren.getRenderTarget(),c0=ren.info.render.calls;ren.setRenderTarget(srt);ren.clear();ren.render(scene,sc);ren.setRenderTarget(old);st.sightCalls=ren.info.render.calls-c0;H.g.visible=true;for(const o of off)o.visible=true;uN.value=(uN.value+7.31)%97;uG.value=kind==='hoist'?3.2:2.2;}
  // ---------- what the helmet shows ----------
  const pr=V();let sx=0,sy=0,back=false;const proj=(cam,x,y,z)=>{pr.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);back=pr.z>-.5;const f=1/Math.tan(cam.fov*Math.PI/360),d=Math.max(.5,Math.abs(pr.z));sx=pr.x*f/d*360;sy=-pr.y*f/d*360;};
  const CARD=['N','03','06','E','12','15','S','21','24','W','30','33'],PX=Array.from({length:22},()=>({t:0,x:0,y:0,vx:0,vy:0}));
  // our own tracers seen from the nose: they climb from under the chin to the cross. The ones in the world are thinner than a pixel from here.
  const TB=Array.from({length:6},()=>({t:9,x:0,y:0,z:0,dx:0,dy:0,dz:0,d:0}));let tbT=0,tbN=0;
  const seg=(cam,b,a,c,w,k)=>{proj(cam,b.x+b.dx*a,b.y+b.dy*a,b.z+b.dz*a);if(back)return;const x=sx,y=sy;proj(cam,b.x+b.dx*c,b.y+b.dy*c,b.z+b.dz*c);if(back)return;vis.rgb(5,1.9,.5,k);vis.line(x,y,sx,sy,w);};
  function rounds(cam,dt,G,low){tbT-=dt;if(I.fire&&st.wp===1&&st.armed&&!G.over&&G.aim&&tbT<=0){tbT=.1;const b=TB[tbN=(tbN+1)%6],m=H.g.matrixWorld.elements;b.t=0;b.x=m[12]-m[4]*1.55-m[8]*3.4;b.y=m[13]-m[5]*1.55-m[9]*3.4;b.z=m[14]-m[6]*1.55-m[10]*3.4;const x=G.aim.x-b.x,y=G.aim.y-b.y,z=G.aim.z-b.z;b.d=Math.hypot(x,y,z)||1;b.dx=x/b.d;b.dy=y/b.d;b.dz=z/b.d;}
    for(let i=0;i<6;i++){const b=TB[i];if(b.t>1)continue;const u=low+6+b.t*240,h=Math.min(b.d,u),q=Math.max(low,u-14);b.t+=dt;if(q>=b.d-1){b.t=9;continue;}const m=q+(h-q)*.35,f=Math.min(1,.45+b.t*6);seg(cam,b,q,m,cl(22/q,1.2,4),f*.45);seg(cam,b,m,h,cl(44/m,1.8,4),f);}}
  function symbols(cam,dt){const v=vis,G=st.G;v.begin(cam.aspect);rounds(cam,dt,G,room01>.5?14:4);const W=v.W,EX=innerHeight<500?350:Math.min(W-34,W*.93),wide=Math.min(1,W/520);
    // heading
    const hy=innerHeight<500?-203:-250,hw=170*wide,hd=st.hdg;for(let a=Math.ceil((hd-28)/5)*5;a<=hd+28;a+=5){const x=(a-hd)/28*hw,q=((a%360)+360)%360,f=1-Math.abs(x/hw)**3;v.ink(0,.9*f);v.line(x,hy,x,hy-(q%10?5:9),1.5);if(q%30===0)v.text(CARD[q/30],x,hy-20,18,.5);}v.ink(0);v.tri(0,hy+9,6,0,1.6);v.shade(0,hy+26,26,14);v.ink(3);v.num(hd%360,0,hy+26,18,.5,3);
    const m=st.mark;if(m){const b=Math.atan2(Math.sin(S.yaw-Math.atan2(-(m.x-S.p.x),-(m.z-S.p.z))),Math.cos(S.yaw-Math.atan2(-(m.x-S.p.x),-(m.z-S.p.z)))),x=cl(b/RAD/28,-1,1)*hw;v.ink(1);v.tri(x,hy+8,7,Math.PI,2.4);}
    // horizon and flight path, true to the world outside
    eul.setFromQuaternion(cam.quaternion,'YXZ');const f=360/Math.tan(cam.fov*Math.PI/360),h0=Math.tan(eul.x)*f,cr=Math.cos(eul.z),sr=Math.sin(eul.z),hz=(a,b)=>{const x0=a,x1=b;v.line(x0*cr+h0*sr,h0*cr-x0*sr,x1*cr+h0*sr,h0*cr-x1*sr,1.5);};if(Math.abs(h0)<230){v.ink(0,.55);const i=130*wide,j=205*wide;hz(-j,-i);hz(i,j);v.ink(0,.35);for(let q=0;q<4;q++){hz(i-14-q*16,i-6-q*16);hz(-i+6+q*16,-i+14+q*16);}}
    // speed left, height right
    const X=252*wide,sY=-6;v.shade(-X-26,sY+14,46,38);v.shade(X+16,sY+8,38,34);v.ink(0);v.num(st.kmh,-X,sY,25,1);v.ink(0,.7);v.text('KM/H',-X,sY+21,12.5,1);for(let i=0;i<4;i++){v.ink(1,i<st.gear?1:.25);v.line(-X-56+i*14.5,sY+34,-X-45+i*14.5,sY+34,i<st.gear?4:1.6);}v.ink(st.gnd<5&&S.vy<-3?1:0);v.num(S.p.y,X,sY,25,0);v.ink(0,.7);v.text('M',X,sY+21,12.5,0);
    if(S.seat===1){const q=cl(st.hp/100,0,1);v.ink(q<.35?2:0,.8);v.line(-X-58,sY+52,-X,sY+52,1.2);v.line(-X-58,sY+48,-X-58+58*q,sY+48,5);v.text('HULL',-X-64,sY+49,12.5,1);}const tx=X+62,tb=70;v.line(tx,-tb,tx,tb,1.2);for(let i=0;i<=5;i++)v.line(tx,tb-i*28,tx+6,tb-i*28,1.2);v.ink(3);const gy=tb-cl(st.gnd/50,0,1)*140;v.line(tx-5,gy,tx+5,gy,3.4);v.ink(0,.8);const vq=cl(S.vy/15,-1,1)*50;if(Math.abs(vq)>3)v.line(tx-9,0,tx-9,-vq,2.4);
    // the next step: a diamond on it, or a chevron on the edge that says which way to turn
    const top=-196,bot=70;if(m){proj(cam,m.x,(m.y||0)+2.6,m.z);v.ink(1);const p=1+.12*Math.sin(tt*5);if(!back&&Math.abs(sx)<EX-30&&sy>top&&sy<330){const s=9*p;v.line(sx,sy-s,sx+s,sy,2);v.line(sx+s,sy,sx,sy+s,2);v.line(sx,sy+s,sx-s,sy,2);v.line(sx-s,sy,sx,sy-s,2);if(sy<150)v.shade(sx,sy+24,30,12);v.ink(1);if(sy<150)v.num(m.d||0,sx-6,sy+24,16,.5);if(sy<150)v.text('M',sx+16,sy+24,12,0);}
      else{const s=(back?pr.x:sx)>0?1:-1,y=cl(back?0:sy,top+30,bot);if(back||Math.abs(sx)>EX-30){const q=EX-4+4*Math.sin(tt*6);for(let i=0;i<3;i++){v.ink(1,1-i*.28);const a=s*(q-i*12);v.line(a-s*10,y-15,a,y,2.8);v.line(a,y,a-s*10,y+15,2.8);}v.ink(1);v.num(m.d||0,s*(q-42),y-1,19,s>0?1:0);}else{v.tri(cl(sx,-EX+40,EX-40),top,10,0,2.4);}}}
    // every gunman gets a caret; the one you point at gets the box; one that aims at you calls for a break turn
    for(let i=0;i<st.foes.length;i++){const e=st.foes[i];if(e.hp<=0||e.gone||e.leave||e.k==='van'&&e.hold)continue;const am=e.st==='aim'||e.st==='fire';proj(cam,e.p.x,e.p.y,e.p.z);const on=!back&&Math.abs(sx)<W&&Math.abs(sy)<345;if(on&&e.d<340){const r=cl((e.size||9)*360/Math.max(6,e.d)*.75,13,70);if(e===st.sel){v.ink(st.lock>=1?2:3);v.corners(sx,sy,r,r*.42,2.1);v.num(e.d,sx+r+7,sy-r+7,15,0);if(st.lock>0&&st.lock<1){v.ink(0);v.circle(sx,sy,r+8+(1-st.lock)*46,1.6,32);}else if(st.lock>=1&&tt*7%2<1.4){v.ink(2);v.circle(sx,sy,r+9,2.2,32);}}else{v.ink(2,.9);v.tri(sx,sy-r-10,6.5,Math.PI,2);}if(am&&tt*9%2<1.2){v.ink(2);v.corners(sx,sy,r+7,r*.5,3);}}
      if(am&&tt*9%2<1.2){const b=G.bearing(e),R=150*wide,a=Math.sin(b),c=Math.cos(b);v.ink(2);v.line(a*R-c*13,-c*R-a*13+0,a*(R+16),-c*(R+16),3);v.line(a*(R+16),-c*(R+16),a*R+c*13,-c*R+a*13,3);}}
    if(st.aimed||st.msl){const b=st.aimed?G.bearing(st.aimed):0;if(tt*6%2<1.5){v.ink(2);v.text(st.msl?'MISSILE! TURN':b>0?'BREAK LEFT':'BREAK RIGHT',0,-150,26,.5);}}
    // the gun cross sits on the lead point
    if(G.aim&&!G.noRet){proj(cam,G.aim.x,G.aim.y,G.aim.z);if(!back){const s=G.hitT>0?.78:1,x=sx,y=cl(sy,-300,150);v.ink(!st.armed?1:G.hitT>0?1:3);v.line(x-26*s,y,x-8*s,y,2);v.line(x+8*s,y,x+26*s,y,2);v.line(x,y-26*s,x,y-8*s,2);v.line(x,y+8*s,x,y+26*s,2);v.line(x-1,y,x+1,y,2.4);if(!st.armed)v.text('SAFE',x,y+40,17,.5);else if(st.over){v.ink(2);v.text('TOO HOT',x,y+40,15,.5);}}}
    // sparks from the panel when you are hit
    v.rgb(6,2.2,.5,1);for(const q of PX){if(q.t<=0)continue;q.t-=dt;q.vy+=900*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;v.rgb(7*q.t*2,2.4*q.t*2,.5,Math.min(1,q.t*4));v.line(q.x,q.y,q.x-q.vx*.018,q.y-q.vy*.018,2);}
    v.end();}
  const sparks=()=>{const s=Math.random()<.5?-1:1,x=s*(260+Math.random()*220),y=150+Math.random()*60;let n=0;for(const q of PX)if(q.t<=0&&n++<11){q.t=.35+Math.random()*.4;q.x=x;q.y=y;q.vx=(Math.random()-.5)*620;q.vy=-120-Math.random()*380;}};
  // ---------- hands on the panel ----------
  const click=()=>au.tick&&au.tick(),snd=n=>{if(au[n])au[n]();};
  const act=(n,u=0,v=0)=>{if(S.seat===1&&n==='swap'){flip=!flip;click();return;}const s={A:0,B:1,C:2}[n];if(s!==undefined){const r=pan.press(s,u,v,S.seat===1);if(r==='swap')pan.swap(s);else if(r==='near')near=near===1?2:1;if(r==='no')snd('dry');else if(r!=='arm'||!window.G3.game.arm)click();pan.all();return;}
    click();if(n==='arm'){st.armed=!st.armed;safeT=0;}else if(n==='light'){lum=lum>1.2?.45:lum>.8?1.5:1;spin++;}else if(n==='zoom'){pan.zoom();if(pan.page[0]!==0&&pan.page[1]!==0)pan.show(0);}else if(n==='swap'){pan.cycle();pan.all();}else if(n==='lamp')st.lampOn=!st.lampOn;else if(n==='T')pan.scope();else if(n==='speed')st.shift(u<0?-1:1);else if(n[0]==='c')st.ack=!st.ack;};
  const im=new T.Matrix4(),o0=V(),dr=V(),C=h.ctl.map(c=>({n:c.n,c:V(...c.c),x:V(...c.x),y:V(...c.y),n3:V(...c.x).cross(V(...c.y)).normalize()})),_=(()=>{const p=h.parts[PN.speed],n=V(...p.a),x=V(0,1,0).cross(n).normalize(),y=n.clone().cross(x);C.push({n:'speed',c:V(...p.p),x:x.multiplyScalar(.044),y:y.multiplyScalar(.044),n3:n});})(),hitc={c:null,u:0,v:0};
  const FC=['A','B','C','T','speed'].map(n=>({n})),pick=(e,g0=1)=>{hitc.c=null;const nx=e.clientX/innerWidth*2-1,ny=1-e.clientY/innerHeight*2;if(S.seat===1){const X=nx*360*view0.aspect,Y=-ny*360,sx=-252*Math.min(1,360*view0.aspect/520)-29;if(Math.abs(X-sx)<42&&Math.abs(Y-8)<36){hitc.c=FC[4];hitc.u=(X-sx)/42;hitc.v=0;return hitc;}for(let i=0;i<4;i++){const t=TL[i];if(t.a<.5)continue;const a=(X-t.x)/t.w,b=(t.y-Y)/t.h;if(Math.abs(a)<1&&Math.abs(b)<1){hitc.c=FC[i<3?pan.page.indexOf(i):3];hitc.u=a;hitc.v=b;return hitc;}}return hitc;}im.copy(g.matrixWorld).invert();const cam=view0;o0.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(im);dr.set(nx,ny,.5).unproject(cam).applyMatrix4(im).sub(o0);let bt=1e9;for(const c of C){const q=dr.dot(c.n3);if(Math.abs(q)<1e-6)continue;const t=((c.c.x-o0.x)*c.n3.x+(c.c.y-o0.y)*c.n3.y+(c.c.z-o0.z)*c.n3.z)/q;if(t<=0||t>=bt)continue;const x=o0.x+dr.x*t-c.c.x,y=o0.y+dr.y*t-c.c.y,z=o0.z+dr.z*t-c.c.z,u=(x*c.x.x+y*c.x.y+z*c.x.z)/c.x.lengthSq(),v=(x*c.y.x+y*c.y.y+z*c.y.z)/c.y.lengthSq();if(Math.abs(u)<=g0&&Math.abs(v)<=g0){bt=t;hitc.c=c;hitc.u=cl(u,-1,1);hitc.v=cl(v,-1,1);}}return hitc;};
  const open=e=>inside&&k>.95&&!S.hold&&e.target&&(e.target.closest?!!e.target.closest('#c,#tc,#sz'):true)&&!(e.target.classList&&e.target.classList.contains('tb'));
  addEventListener('pointerdown',e=>{if(e.button||!open(e))return;const t=pick(e,e.pointerType==='mouse'?1:1.12);if(!t.c)return;e.stopPropagation();e.preventDefault();act(t.c.n,t.u,t.v);},true);
  addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const on=open(e)&&!e.buttons&&!!pick(e).c;document.body.classList.toggle('pitc',on);});
  addEventListener('keydown',e=>{if(e.repeat||!inside||S.hold||e.target.tagName==='INPUT')return;const n={KeyV:'swap',KeyH:'zoom',KeyB:'arm',KeyL:'lamp',KeyN:'light'}[e.code];if(n)act(n);});
  // ---------- one frame ----------
  let seat=0,room01=0;try{seat=cl(+(localStorage.getItem('onit-view')||0)|0,0,2);}catch(e){}if(window.__shot||window.__bot)seat=window.__seat||0;
  Object.defineProperty(S,'seat',{get:()=>seat,set:v=>{seat=v;}});Object.defineProperty(S,'cockpit',{configurable:true,get:()=>seat===2,set:v=>{seat=v?2:seat===2?0:seat;}});
  const cycle=()=>{seat=(seat+1)%3;click();try{localStorage.setItem('onit-view',seat);}catch(e){}return seat;};
  function enter(on){inside=on;vis.mesh.visible=on;document.body.classList.toggle('fp',on);if(on){night=.15;lastHp=st.G?st.G.hp:100;st.read(st.G,0);pan.all();}else{g.visible=flat.visible=false;document.body.classList.remove('pitc','pit');st.armed=true;if(sp0)sp0.intensity=900;H.body.visible=true;}}
  let sp0=H.spot||null;const VW=[0,1.08,-1.72],VC=[0,.42,-3.1];
  function viewer(cam,dt,G,ok,hoist){const want=ok&&seat>0;st.G=G;k=cl(k+(want?dt/.62:-dt/.45),0,1);if(!want&&(G.mode!=='play'||S.free))k=0;if(k<=0){if(inside)enter(false);return false;}
    if(want)room01=cl(room01+(seat===2?dt:-dt)/.5,0,1);if(!inside&&want)room01=seat===2?1:0;const rm=sm(room01);st.read(G,dt);tt+=dt;time.value=tt%600;const e=x=>1-Math.exp(-x*dt),u=S.in,sp01=cl(st.kmh/300,0,1);
    // the airframe swings less for the eyes than it does outside: the neck takes up the rest
    const yr=S.yr||0,pit=S.pitch*.46-.052,rol=S.roll*.60;eul.set(pit,S.yaw,rol,'YXZ');pq.setFromEuler(eul);
    const lk=window.G3.flight&&window.G3.flight.look,lx=lk?cl(lk.x,-2.2,2.2):0,ly=lk?cl(lk.y,-.55,1):0;hx+=(-yr*.016-hx)*e(3.2);hyaw+=(yr*.075-hyaw)*e(2.6);hr+=(yr*.022-hr)*e(3);const acc=dt>0?(S.vy-vy0)/dt:0;vy0=S.vy;pvy+=((-acc*.00055-py)*70-pvy*10)*Math.min(dt,.04);py=cl(py+pvy*Math.min(dt,.04),-.008,.010);
    const sh=S.shake*S.shake,vb=.00022+.0005*sp01*sp01+sh*.006+(shotT<.12?.0011:0);
    eye.set(0,VC[1]+(VW[1]-VC[1])*rm,VC[2]+(VW[2]-VC[2])*rm).applyMatrix4(H.g.matrixWorld);const asp=cam.aspect,fv=(asp>1.78?2*Math.atan(T0*Math.pow(1.78/asp,.55))/RAD:FOV0)+S.dash*2.5,tv=Math.tan(fv*Math.PI/360);
    const q=sm(cl((k-.45)/.55,0,1))*rm;g.position.copy(eye);g.quaternion.copy(pq);g.scale.setScalar(SC);
    // the room keeps its edge on the same line of the picture whatever the screen; it rises into view when you sit down, and lags a little behind the head
    d1.set(hx*-.9+nz(tt,1)*vb,.705*.2385*(1-tv/T0)+py+nz(tt,5)*vb-(1-q)*.42,nz(tt,9)*vb*.5).multiplyScalar(SC).applyQuaternion(pq);g.position.add(d1);
    eul.set(-hoist*.10+ly*-.9+nz(tt*.31,3)*.0012+nz(tt,2)*vb*.6,hyaw+lx+nz(tt*.27,8)*.0012,hr*-.4+nz(tt,6)*vb*.8,'YXZ');cq.copy(pq).multiply(qa.setFromEuler(eul));
    const c=sm(cl(k/.55,0,1));if(c<1){cam.position.lerp(eye,c);cam.quaternion.slerp(cq,c);}else{cam.position.copy(eye);cam.quaternion.copy(cq);}const fo=cam.fov+(fv-cam.fov)*c;if(Math.abs(cam.fov-fo)>.01){cam.fov=fo;cam.updateProjectionMatrix();}
    const now=k>.42;if(now!==inside)enter(now);if(!now)return false;H.body.visible=true;const pit_=room01>.02;if(g.visible!==pit_){g.visible=pit_;document.body.classList.toggle('pit',pit_);}k01=cl((k-.5)*2,0,1)*(1-rm);flat.visible=k01>.02;if(flat.visible){lagx+=(-yr*9+nz(tt,4)*sh*5-lagx)*e(5);lagy+=(cl(S.vy*.35,-5,5)-lagy)*e(5);tiles(cam.aspect,e,dt);}cam.updateMatrixWorld();g.updateMatrixWorld();
    // ---- light ----
    night+=(1-night)*e(1.1);const fz=Math.random()<.03&&st.hp<30?.4:1;uP.value=lum*night*fz*(.92+.08*q)*.96;const cy=Math.cos(S.yaw),sy_=Math.sin(S.yaw);wash(sideL,-cy,sy_,e(9));wash(sideR,cy,-sy_,e(9));uL.copy(sideL);uR.copy(sideR);
    flash.multiplyScalar(Math.exp(-26*dt));fd.set(0,.15,-.4);if(U.fln.value)for(let i=0;i<4;i++){const f=U.fl.value[i],w=U.flc.value[i];if(w.x+w.y<=0)continue;d1.set(f.x-eye.x,f.y-eye.y,f.z-eye.z);const r2=d1.lengthSq(),a=.55/(1+r2*f.w*.6);if(a<.002)continue;qa.copy(pq).invert();d1.applyQuaternion(qa).multiplyScalar(1/Math.sqrt(r2+.1));flash.x=Math.max(flash.x,w.x*a);flash.y=Math.max(flash.y,w.y*a);flash.z=Math.max(flash.z,w.z*a);fd.addScaledVector(d1,a*w.x);}
    if(I.fire&&st.armed&&!st.over)shotT=0;else shotT+=dt;uF.copy(flash).multiplyScalar(.34);uF.x=Math.min(uF.x,3);uF.y=Math.min(uF.y,1.9);uF.z=Math.min(uF.z,1.2);uFd.copy(fd).normalize();
    if(st.hp<lastHp-2.5){hit=1;sparks();st.ack=false;}lastHp=st.hp;hit*=Math.exp(-3*dt);const al=st.hp<30?Math.max(0,Math.sin(tt*6))*.10:0;room.material.uniforms.uW.value.set(al+hit*.5,al*.05+hit*.12,0);dmg.value+=(cl((78-st.hp)/70,0,1)-dmg.value)*e(9);go+=st.kmh/3.6*dt*.25+yr*dt*6;gm.uniforms.go.value=go%4000;gm.uniforms.vl.value=sp01;
    // ---- controls and needles ----
    const T1=cl(u.thr,-1,1),cx=ease('cx',u.turn,e(9)),cz=ease('cz',T1,e(7)),lf=ease('lf',u.lift,e(7));eul.set(-cz*.040-.012*nz(tt*.2,4),0,cx*.050,'XYZ');qa.setFromEuler(eul);{const i=PN.cyclic,p=h.parts[i].p,E=B[i].makeRotationFromQuaternion(qa).elements;d1.set(p[0],p[1],p[2]).applyQuaternion(qa);E[12]=p[0]-d1.x;E[13]=p[1]-d1.y;E[14]=p[2]-d1.z;}
    turnPart('trigger',shotT<.1?-.10:0,'cyclic',0,0,shotT<.1?.003:0);turnPart('coll',lf*.046+.004*nz(tt*.23,2),null);turnPart('throttle',ease('th',S.dash*.7+T1*.2,e(6)),'coll');turnPart('lthumb',S.dash*.10,'coll');
    cover=ease('cv',st.armed?1:0,e(14));turnPart('guard',(1-cover)*1.75);turnPart('arm',st.armed?-.25:.55);turnPart('lamp',st.lampOn?0:.75);turnPart('swap',-ease('sw',pan.page[0]*1.05,e(16)));turnPart('light',-ease('li',spin*1.05,e(16)));turnPart('zoom',0);
    // charm: a pendulum in a moving room
    const ax=-yr*S.v*.05-S.vx*.3,hd=Math.min(dt,.03);chv+=((-Math.sin(chx+rol)*60+cl(ax,-9,9)*3)-chv*1.4)*hd;chx=cl(chx+chv*hd,-1.1,1.1);turnPart('charm',chx);
    const e6=e(6),tq=.60+.16*T1+.14*u.lift+.10*S.dash-.05*Math.sin(tt*.7);ndl('speed',st.kmh/350,e6);ndl('gear',STEPS[st.gear]*3.6/350,e(12));ndl('alt2',S.p.y/250,e6);ndl('alt1',st.gnd/250,e6);ndl('tq1',tq*.83,e(3),nz(tt*.3,1)*.004);ndl('tq2',tq*.80,e(2.6),nz(tt*.3,5)*.004);ndl('hull',st.hp/100,e(5),st.hp<40?nz(tt,3)*.01:0);ndl('nr',.845+.02*Math.sin(tt*.4)-(st.hp<20?.12:0),e6);{const w=17*60+41+tt/60;turnPart('hr',-w/720*6.28319);turnPart('mn',-w/60*6.28319);}
    {const i=PN.ball;d1.set(...[0,0,0]);const E=B[i];qb.setFromAxisAngle(d1.set(pb.a[0],pb.a[1],pb.a[2]),-S.roll);qa.setFromAxisAngle(o0.set(Math.cos(24*RAD),0,-Math.sin(24*RAD)),cl(S.pitch*1.3,-.7,.7));qb.multiply(qa);E.makeRotationFromQuaternion(qb);d1.set(pb.p[0],pb.p[1],pb.p[2]);o0.copy(d1).applyQuaternion(qb);E.elements[12]=d1.x-o0.x;E.elements[13]=d1.y-o0.y;E.elements[14]=d1.z-o0.z;}
    if(sp0){const w=st.lampOn?1:0;lampK+=(w-lampK)*e(12);sp0.intensity=900*lampK;}
    // safe means safe; but a beginner who holds the trigger gets the switch thrown for him
    if(!st.armed&&(I.fire||I.rkt||I.hf||I.nl||I.fw)){if(safeT===0)snd('dry');safeT+=dt;I.fire=I.rkt=I.hf=I.nl=I.fw=0;if(safeT>.7){st.armed=true;click();}}else if(st.armed)safeT=0;
    if(st.aimed!==aim0){aim0=st.aimed;if(aim0&&aim0.volley)snd('alarm');}
    if(seat===1)shown=0;else if(st.hoist&&!shown){shown=1;pan.show(2);}else if(!st.hoist&&shown){shown=0;pan.show(0);}
    const vw=seat===1&&rm<.5;sight(dt,vw&&!TL[2].on);vis.mesh.visible=Math.abs(ly)<.32&&Math.abs(lx)<.6;uS.value=pan.sightSlot;pan.tick(dt,vw?(TL[2].on?0:1)|(TL[3].on?0:2):0);symbols(cam,dt);return true;}
  const api={g,view:viewer,st,pan,act,cycle,tiles:TL,rounds:TB,hit:()=>({n:hitc.c&&hitc.c.n,u:hitc.u,v:hitc.v}),ctl:C,scr:h.scr,get k(){return k;},skip(){k=1;room01=seat===2?1:0;}};if(window.G3)window.G3.pit=api;return api;}
