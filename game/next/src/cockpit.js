// First person, two ways, both from inside a flight helmet. S.seat: 0 the aircraft from behind, 1 the open view with the kit of rig.js at its lower edge, 2 the pilot's seat; C goes round.
// S.cockpit is true in the seat only, and may still be written (true sits you down, false stands you up).
// The pilot's seat of the AH-64A. The room is one mesh modelled and lit offline (tools/pit.py); the town's own light, muzzle flashes and
// explosions move across it at run time. Live screens: panels.js. Helmet symbols: visor.js. What the game knows: pitstate.js.
// Four draws and four programs, on layer 5 so that the street mirror and the shadows never see them. Pit axes: x right, y up, z back, eye at 0, metres.
import * as T from 'three';import {unzlibSync} from 'three/examples/jsm/libs/fflate.module.js';import {U,loadImage} from './world.js';import {buf} from './util.js';
import {pitState,STEPS} from './pitstate.js';import {createPanels} from './panels.js';import {createVisor} from './visor.js';import {createKit,createChart} from './rig.js';
const KT=1/1.852,FT=3.281;   // the game counts in km/h and metres, the instruments show knots and feet
const LAYER=5,SC=2.2,FOV0=68,T0=Math.tan(FOV0*Math.PI/360),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=t=>t*t*(3-2*t),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),RAD=Math.PI/180;
const CSS=`.fp #ret,.fp .mk,.fp .br,.fp .th{display:none!important}.pitc,.pitc #c{cursor:pointer}`;
// front of the depth range: the room is always nearer than the town, and the screen space occlusion leaves it alone
const NEAR='gl_Position.z=gl_Position.z*.01-gl_Position.w*.99;';
async function model(file='assets/pit.bin',rounds=false){const z=unzlibSync(new Uint8Array(await buf(file))),n=new DataView(z.buffer,z.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(z.subarray(4,4+n)));let o=4+n;const nv=h.nv,nt=h.nt/3;
  const p16=(m,s,q,k)=>{let v=0;for(let i=0;i<m;i++){v=v+z[o+i]+z[o+m+i]*256&65535;q[i*s+k]=v;}o+=2*m;},p8=(m,s,q,k)=>{let v=0;for(let i=0;i<m;i++){v=v+z[o+i]&255;q[i*s+k]=v<<24>>24;}o+=m;};
  const p=new Uint16Array(nv*3),u=new Uint16Array(nv*2),k=new Int8Array(nv*4),m=new Uint8Array(nv),a=new Uint16Array(nt),b=new Uint16Array(nt),c=new Uint16Array(nt),ix=new Uint16Array(nt*3);for(let i=0;i<3;i++)p16(nv,3,p,i);for(let i=0;i<2;i++)p16(nv,2,u,i);for(let i=0;i<3;i++)p8(nv,4,k,i);for(let i=0;i<nv;i++)k[i*4+3]=z[o+i];o+=nv;m.set(z.subarray(o,o+nv));o+=nv;let x=null;if(rounds){x=z.slice(o,o+nv);o+=nv;}p16(nt,1,a,0);p16(nt,1,b,0);p16(nt,1,c,0);for(let i=0;i<nt;i++){ix[i*3]=a[i];ix[i*3+1]=a[i]+b[i]-32768;ix[i*3+2]=a[i]+c[i]-32768;}
  return{h,p,u,k,m,x,ix};}
// the street light map as bytes, read back once
function lightBytes(ren,N){const rt=new T.WebGLRenderTarget(N,N,{depthBuffer:false}),o=ren.getRenderTarget(),a=new Uint8Array(N*N*4),q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:U.lf},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=vec4(pow(texture2D(t,u).rgb,vec3(1./2.2)),1.);}'})),s=new T.Scene();q.frustumCulled=false;s.add(q);ren.setRenderTarget(rt);ren.render(s,new T.Camera());ren.readRenderTargetPixels(rt,0,0,N,N,a);ren.setRenderTarget(o);rt.dispose();q.geometry.dispose();q.material.dispose();return a;}
export async function createCockpit(scene,ctx){await Promise.race([Promise.all(['600','700'].map(w=>document.fonts.load(w+' 20px "Barlow Semi Condensed"'))),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});const{S,I,au,H,ren,cam:view0,town}=ctx,st=pitState(ctx),pan=createPanels(ctx,st),vis=createVisor(),chart=createChart(ctx,st);const css=document.createElement('style');css.textContent=CSS;document.head.append(css);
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
  const srt=new T.WebGLRenderTarget(288,256,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter}),uS={value:-1},uM={value:0},uG={value:1},uN={value:0};
  const scr=new T.Mesh(sg,new T.ShaderMaterial({uniforms:{...L3,tA:{value:pan.tx[0]},tB:{value:pan.tx[1]},tD:{value:pan.tx[2]},tX:{value:pan.tx[3]},tS:{value:srt.texture},tM:{value:chart.tex},uM,uS,uG,uN,t:time},vertexShader:`attribute vec3 sl;varying vec2 u,w;varying float s;void main(){u=uv;w=sl.yz;s=sl.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${NEAR}}`,
    fragmentShader:`uniform sampler2D tA,tB,tD,tX,tS,tM;uniform float uM,uS,uG,uN,uP,t;uniform vec3 uL,uR;varying vec2 u,w;varying float s;float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      void main(){vec3 a=texture2D(tA,u).rgb,b=texture2D(tB,u).rgb,d=texture2D(tD,u).rgb,x=texture2D(tX,w).rgb,c=s<.5?a:s<1.5?b:s<2.5?d:x;float k=1.;vec2 q=u*2.-1.;if(abs(s-uM)<.1){float e=pow(abs(q.x),14.)+pow(abs(q.y),14.),r=smoothstep(.25,1.,q.y*.6-q.x*.55),v=smoothstep(.25,1.,q.y*.6+q.x*.55);gl_FragColor=vec4(texture2D(tM,u).rgb*vec3(1.05,.88,.64)*uP*(1.05-.2*dot(q,q))*max(0.,1.-e)+(uL*r+uR*v)*.022,1.);return;}
        if(s<2.5||s<3.5&&s>2.5){float ln=s<.5?150.:120.,fw=fwidth(u.y*ln);k=1.-.30*(1.-smoothstep(.25,.6,fw))*(.5+.5*cos(u.y*ln*6.2832));
          if(abs(s-uS)<.1){vec3 e=texture2D(tS,u).rgb;float l=dot(e,vec3(.32,.6,.12));l=1.-exp(-l*uG);l=pow(l,.62);l+=(hs(floor(u*vec2(288.,256.))+uN)-.5)*(.05+.10*l);l*=1.-.35*dot(q,q)*.5;l*=abs(q.y)>.74?.22:1.;c+=max(l,0.)*mix(vec3(.10,.62,.24),vec3(.55,1.,.68),l*l)*.78;}
          float e=s<2.5?pow(abs(q.x),14.)+pow(abs(q.y),14.):smoothstep(.94,1.,length(q))*1.2;c=c*k*(1.-.18*dot(q,q)*.5)*max(0.,1.-e);
          // curved glass: a soft shine of the street on its shoulder
          float r=smoothstep(.25,1.,q.y*.6-q.x*.55)*.5,v=smoothstep(.25,1.,q.y*.6+q.x*.55)*.5;c=c*(.62+.62*uP)+(uL*r+uR*v)*.028+vec3(.0012,.0022,.0016);}
        else c*=.55+.95*uP;
        
        if(s>2.5&&s<3.5&&length(q)>1.)discard;gl_FragColor=vec4(c*1.12,1.);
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
  // ---------- the open view and the helmet: rig.js ----------
  const kit=await createKit(ctx,st,L3,model,NEAR,{tM:{value:chart.tex},tS:{value:srt.texture},tX:{value:pan.tx[3]},t:time,uG,uN}),kg=new T.Group();kg.add(kit.mesh);kg.visible=kit.lens.visible=vis.mesh.visible=false;scene.add(kg,kit.lens,vis.mesh);
  for(const m of [room,scr,glass,vis.mesh,kit.mesh,kit.lens]){m.layers.set(8);m.frustumCulled=false;}
  for(const m of [room,kit.mesh]){const a=m.material,s=a.vertexShader,k=new T.ShaderMaterial({defines:{...a.defines},uniforms:a.uniforms,vertexShader:s.replace('gl_Position=projectionMatrix*modelViewMatrix*',(m===room?'q.xyz':'p')+'-=normalize(n)*.005;gl_Position=projectionMatrix*modelViewMatrix*'),fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'}),o=new T.Mesh(m.geometry,k);o.name='kit mask';o.layers.set(LAYER);o.frustumCulled=false;o.renderOrder=m.renderOrder;m.parent.add(o);}
  // our own shadow stays on the street while the hull is out of the picture: the mesh answers only when the shadow map asks
  {const b=H.body,L=b.layers,t0=L.test.bind(L);L.test=l=>inside?!!(window.G3&&window.G3.moon.shadow.map&&ren.getRenderTarget()===window.G3.moon.shadow.map):t0(l);}
  // ---------- light: what the street throws in from either side, read from the same map that lights the walls ----------
  const lw=1024,lf=lightBytes(ren,lw),SIZE=1/U.lfs.value.x;const wash=(o,sx,sz,e)=>{let r=0,gg_=0,b=0;for(let i=0;i<3;i++){const d=6+i*8,x=cl(((S.p.x+sx*d)/SIZE+.5)*lw|0,0,lw-1),z=cl(((S.p.z+sz*d)/SIZE+.5)*lw|0,0,lw-1),k=(z*lw+x)*4,f=1/(1+i*.35);r+=lf[k]*f;gg_+=lf[k+1]*f;b+=lf[k+2]*f;}
    const hf=Math.exp(-Math.max(S.p.y-6,0)/34)/255*.92;r*=hf;gg_*=hf;b*=hf;const l=(r*.3+gg_*.5+b*.2),q=v=>(l+(v-l)*1.35);const X=Math.max(0,q(r))+.115,Y=Math.max(0,q(gg_))+.125,Z=Math.max(0,q(b))+.185;o.x+=(X-o.x)*e;o.y+=(Y-o.y)*e;o.z+=(Z-o.z)*e;};
  // ---------- small motions ----------
  const m4=new T.Matrix4(),turnPart=(name,th,par,tx=0,ty=0,tz=0)=>{const i=PN[name],p=h.parts[i];if(i===undefined)return;const[ax,ay,az]=p.a,c=Math.cos(th),s=Math.sin(th),k=1-c,[x,y,z]=p.p,e=B[i].elements;e[0]=c+ax*ax*k;e[4]=ax*ay*k-az*s;e[8]=ax*az*k+ay*s;e[1]=ay*ax*k+az*s;e[5]=c+ay*ay*k;e[9]=ay*az*k-ax*s;e[2]=az*ax*k-ay*s;e[6]=az*ay*k+ax*s;e[10]=c+az*az*k;e[12]=x+tx-e[0]*x-e[4]*y-e[8]*z;e[13]=y+ty-e[1]*x-e[5]*y-e[9]*z;e[14]=z+tz-e[2]*x-e[6]*y-e[10]*z;if(par)B[i].premultiply(B[PN[par]]);};
  const eul=new T.Euler(),qa=new T.Quaternion(),qb=new T.Quaternion(),pb=h.parts[PN.ball];const nz=(t,s)=>Math.sin(t*23.1+s)*.5+Math.sin(t*37.7+s*2.3)*.32+Math.sin(t*61.3+s*4.1)*.18;const N={};const ease=(n,v,e)=>N[n]=(N[n]===undefined?v:N[n]+(v-N[n])*e);
  const ndl=(n,v,e,a=0)=>turnPart(n,(135-270*cl(ease(n,v,e)+a,-.02,1.04))*RAD);
  let k01=0,don=0,v0=0,kx=0,kv=0,rx_=0,rv=0,yx=0,yv=0,gh0=0,c0=1,w0=1,sel0=null,hp0_=1,tvT=0,chT=0,warnA=0,k=0,inside=false,night=0,tt=0,armed=1,cover=0,hx=0,hy=0,hr=0,hyaw=0,hp0=0,py=0,pvy=0,vy0=0,chx=0,chv=0,chy=0,chw=0,go=0,lastHp=100,hit=0,shotT=9,lum=1,safeT=0,spin=0,aim0=null,lampK=1;st.lampOn=true;st.ack=false;const flash=V(),sideL=V(),sideR=V(),fd=V(),eye=V(),d1=V(),pq=new T.Quaternion(),cq=new T.Quaternion(),cp=V(),up=V(0,1,0);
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
  // The monocle: green strokes that live inside its glass and nowhere else. Tapes have mass: they run on and settle.
  const tape=()=>({x:0,v:0}),tS_=tape(),tH_=tape(),run=(o,to,dt)=>{const q=Math.min(dt,.05);o.v+=((to-o.x)*90-o.v*14)*q;o.x+=o.v*q;if(Math.abs(to-o.x)>400){o.x=to;o.v=0;}return o.x;};let bloom=0,hitK=0,killK=0,lockA=0,mz=0;
  function symbols(cam,dt,tv){const v=vis,G=st.G,lu=kit.lu,R=216;v.k=document.body.classList.contains('touch')?1.42:1;v.begin(cam.aspect);v.gc.set(lu.gc.value.x,lu.gc.value.y,lu.gc.value.z,cam.aspect);v.free(true);rounds(cam,dt,G,room01>.5?14:4);
    if(mz>0&&room01<.5){const m=kit.muzzle,f=360/tv/-m.z,x=m.x*f,y=-m.y*f;mz-=dt;v.rgb(5,2.6,.8,1);v.disc(x,y,34+Math.random()*22);v.rgb(2.2,.9,.2,.8);v.disc(x,y-8,96);for(let i=0;i<5;i++){const a=-1.57+(i-2)*.62+Math.random()*.3,l=40+Math.random()*46;v.rgb(6,2.6,.6,1);v.line(x,y,x+Math.cos(a)*l,y+Math.sin(a)*l,3.4);}}v.free(false);
    const wd=Math.min(146,v.W-64),X=v.W<250?0:lu.gc.value.x*360,Y=-lu.gc.value.y*360;
    // heading along the top of the glass
    const hy=Y-158,hw=96,hd=st.hdg;for(let a=Math.ceil((hd-28)/5)*5;a<=hd+28;a+=5){const x=X+(a-hd)/28*hw,q=((a%360)+360)%360;v.ink(0,.75);v.line(x,hy,x,hy-(q%10?5:9),1.6);if(q%30===0&&Math.abs(x-X)>20)v.text(CARD[q/30],x,hy-19,16,.5);}v.ink(0);v.tri(X,hy+8,5,0,1.6);v.num(hd%360,X,hy-20,19,.5,3);
    const m=st.mark;let mb=0;if(m){mb=Math.atan2(-(m.x-S.p.x),-(m.z-S.p.z));mb=Math.atan2(Math.sin(S.yaw-mb),Math.cos(S.yaw-mb));v.ink(3);v.tri(X+cl(mb/RAD/28,-1,1)*hw,hy+9,7,Math.PI,2.6);}
    // the horizon, true to the world outside
    eul.setFromQuaternion(cam.quaternion,'YXZ');const f=360/tv,h0=Math.tan(eul.x)*f,cr=Math.cos(eul.z),sr=Math.sin(eul.z),hz=(x0,x1)=>v.line(x0*cr+h0*sr,h0*cr-x0*sr,x1*cr+h0*sr,h0*cr-x1*sr,1.6);v.ink(0,.5);hz(-118,-70);hz(70,118);
    // speed in knots on the left, height in feet on the right: running tapes with a window
    for(let s_=-1;s_<2;s_+=2){const L=s_<0,val=L?run(tS_,st.kmh*KT,dt):run(tH_,S.p.y*FT,dt),st_=L?5:20,px=L?2.3:.72,md=L?4:5,x=X+s_*wd,n=Math.round(val/st_);for(let i=n-6;i<=n+6;i++){if(i<0)continue;const y=Y+(val-i*st_)*px;if(Math.abs(y-Y)>66||Math.abs(y-Y)<13)continue;v.ink(0,.8*(1-Math.abs(y-Y)/90));v.line(x,y,x+s_*(i%md?6:11),y,1.6);if(i%md===0&&wd>140)v.num(i*st_,x+s_*15,y+1,13,L?1:0);}
      v.ink(0,.7);v.line(x,Y-66,x,Y-13,1.4);v.line(x,Y+13,x,Y+66,1.4);v.shade(x+s_*17,Y,31,14);v.ink(!L&&st.gnd<5&&S.vy<-3&&tt*8%2<1?0:3);v.num(val,x+s_*(L?-6:-6)+(L?-2:2),Y+1,24,L?1:0);}
    for(let i=0;i<4;i++){v.ink(0,i<st.gear?1:.3);v.line(X-wd-40+i*13,Y+82,X-wd-31+i*13,Y+82,i<st.gear?5:1.6);}{const q=cl(S.vy/12,-1,1)*52;v.ink(3,.9);if(Math.abs(q)>3)v.line(X+wd-5,Y,X+wd-5,Y-q,3);v.tri(X+wd-9,Y-q,4,Math.PI/2,1.8);}
    // what is in hand, at the foot of the glass
    {const w=st.w,c=w.count===Infinity;v.ink(0);if(st.rearm>0){if(tt*3%2<1.3)v.text('REARM AT HOME',X,Y+152,17,.5);}else if(!st.armed)v.text('SAFE',X,Y+152,18,.5);else if(st.over){if(tt*7%2<1.2)v.text('TOO HOT',X,Y+152,18,.5);}else{v.text(w.short,X-(c?0:7),Y+152,17,c?.5:1);if(!c)v.num(w.count,X+3,Y+152,19,0);}const b=w.kind==='gun'?st.heat:w.kind==='hell'?st.lock:c?1:w.count/(w.full||1);v.ink(0,.35);v.line(X-30,Y+167,X+30,Y+167,1.4);v.ink(0,1);v.line(X-30,Y+167,X-30+60*cl(b,0,1),Y+167,4);}
    // the next place: a diamond on it, or a double chevron on the rim of the glass that says which way to turn
    if(m){proj(cam,m.x,(m.y||0)+2.6,m.z);const q=Math.hypot(sx-X,sy-Y);if(!back&&q<R*.84){const s=10+1.5*Math.sin(tt*5);v.ink(3);v.line(sx,sy-s,sx+s,sy,2.4);v.line(sx+s,sy,sx,sy+s,2.4);v.line(sx,sy+s,sx-s,sy,2.4);v.line(sx-s,sy,sx,sy-s,2.4);v.num(m.d||0,sx,sy+23,15,.5);}
      else{const a=back?(pr.x>0?0:Math.PI):Math.atan2(sy-Y,sx-X),c=Math.cos(a),s=Math.sin(a);v.free(true);for(let i=0;i<2;i++){const r=R*1.05-i*12+3*Math.sin(tt*6),x=X+c*r,y=Y+s*r;v.ink(3,1-i*.35);v.line(x-c*9+s*13,y-s*9-c*13,x,y,3);v.line(x,y,x-c*9-s*13,y-s*9+c*13,3);}v.num(m.d||0,X+c*(R*1.05+34),Y+s*(R*1.05+24),17,.5);v.free(false);}}
    // gunmen: a caret on each; brackets close on the one you point at; one that aims at you beats on the rim
    let nb=0;for(let i=0;i<st.foes.length;i++){const e=st.foes[i];if(e.hp<=0||e.gone||e.leave||e.k==='van'&&e.hold)continue;const am=e.st==='aim'||e.st==='fire';proj(cam,e.p.x,e.p.y,e.p.z);const q=Math.hypot(sx-X,sy-Y),on=!back&&q<R*.95;if(on&&e.d<340){const r=cl((e.size||9)*360/Math.max(6,e.d)*.75,14,70);if(e===st.sel){const L=st.lock,g_=r*(1.9-.9*sm(L))+(L>=1?Math.sin(tt*22)*1.4:0);v.ink(L>=1?3:0);v.corners(sx,sy,g_,g_*.42,L>=1?3:2.2);v.num(e.d,sx+g_+6,sy-g_+7,14,0);if(L>=1&&tt*7%2<1.4)v.circle(sx,sy,g_+7,2.2,28);if(st.wp===3&&L<1&&L>0)v.circle(sx,sy,g_+12,2,28,L);
          // where he will be: the lead mark that the cross must cover
          if(e.v&&st.wp===1){const t=e.d/460,ax=sx,ay=sy;proj(cam,e.p.x+e.v.x*t,e.p.y+e.v.y*t,e.p.z+e.v.z*t);v.ink(3,.9);v.circle(sx,sy,6,1.8,12);if(Math.hypot(sx-ax,sy-ay)>r+8){const k=(r+4)/Math.hypot(sx-ax,sy-ay);v.ink(0,.5);v.line(ax+(sx-ax)*k,ay+(sy-ay)*k,sx,sy,1.3);}sx=ax;sy=ay;}}else{v.ink(3,.9);v.tri(sx,sy-r-10,6.5,Math.PI,2.2);}if(am&&tt*9%2<1.2){v.ink(3);v.corners(sx,sy,r+8,r*.5,3.4);}}
      else if(nb<5&&e.d<260){nb++;const b=G.bearing(e),r=R*(am?.80:.88),a=Math.sin(b),c=-Math.cos(b),x=X+a*r,y=Y+c*r;v.ink(3,am?1:.8);if(!am||tt*9%2<1.2){const k=am?15:8;v.line(x-c*k-a*k,y+a*k-c*k,x,y,am?4:2.4);v.line(x+c*k-a*k,y-a*k-c*k,x,y,am?4:2.4);}}}
    if((st.aimed||st.msl)&&tt*6%2<1.5){const b=st.aimed?G.bearing(st.aimed):0;v.ink(3);v.shade(X,Y+121,92,16);v.text(st.msl?'MISSILE':b>0?'BREAK LEFT':'BREAK RIGHT',X,Y+121,24,.5);}
    // the cross sits on the line of the gun; it opens with every round and shuts when you let go
    bloom*=Math.exp(-7*dt);hitK=Math.max(0,hitK-dt*5);killK=Math.max(0,killK-dt*1.5);if(G.aim&&!G.noRet){proj(cam,G.aim.x,G.aim.y,G.aim.z);if(!back){const o=7+bloom*13+(st.over?6:0),l=17,x=sx,y=sy;v.ink(3,st.armed?1:.45);v.line(x-o-l,y,x-o,y,2.4);v.line(x+o,y,x+o+l,y,2.4);v.line(x,y-o-l,x,y-o,2.4);v.line(x,y+o,x,y+o+l,2.4);v.line(x-1.2,y,x+1.2,y,2.8);
      if(st.wp===2){v.ink(0,.9);v.line(x-24,y-30,x-24,y+30,2);v.line(x+24,y-30,x+24,y+30,2);}v.free(true);if(hitK>0){const a=9+(1-hitK)*7;v.rgb(3,2.8,2.2,hitK);for(let p=-1;p<2;p+=2)for(let q=-1;q<2;q+=2)v.line(x+p*a,y+q*a,x+p*(a+10),y+q*(a+10),3);}if(killK>0){const a=14+(1-killK)*26;v.rgb(3.4,.36,.08,Math.min(1,killK*2));for(let p=-1;p<2;p+=2)for(let q=-1;q<2;q+=2)v.line(x+p*a,y+q*a,x+p*(a+17),y+q*(a+17),5);}v.free(false);}}
    // sparks from the panel when you are hit
    v.free(true);for(const q of PX){if(q.t<=0)continue;q.t-=dt;q.vy+=900*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;v.rgb(7*q.t*2,2.4*q.t*2,.5,Math.min(1,q.t*4));v.line(q.x,q.y,q.x-q.vx*.018,q.y-q.vy*.018,2);}
    v.free(false);v.end();}
  const sparks=()=>{const s=Math.random()<.5?-1:1,x=s*(260+Math.random()*220),y=150+Math.random()*60;let n=0;for(const q of PX)if(q.t<=0&&n++<11){q.t=.35+Math.random()*.4;q.x=x;q.y=y;q.vx=(Math.random()-.5)*620;q.vy=-120-Math.random()*380;}};
  // ---------- hands on the panel ----------
  const click=()=>au.tick&&au.tick(),snd=n=>{if(au[n])au[n]();};
  const act=(n,u=0,v=0)=>{if(S.seat===1){kit.press(n);if(n[0]==='k'&&n.length===2){if(st.arm(+n[1])){if(!window.G3.game.arm)click();}else snd('dry');return;}if(n==='bay'){st.next();return;}if(n==='zin'||n==='zout'){chart.zoom(n==='zin'?1:-1);click();return;}if(n==='zoom'||n==='swap'){chart.zoom();click();return;}if(n==='M'){const p=chart.near(u,v);if(!p||!st.choose(p))chart.zoom();click();return;}if(n==='S'){near=near===1?2:1;click();return;}if(n==='mc'){st.ack=true;click();return;}}
    if(n==='zoom'){chart.zoom();click();if(pan.page.indexOf(0)>0)pan.show(0);return;}const s={A:0,B:1,C:2}[n];if(s!==undefined){if(pan.page[s]===0){const p=chart.near(u,v);if(u>.6&&v<-.7){chart.zoom(u>.8?1:-1);click();return;}if(p&&st.choose(p)){click();return;}if(!s){chart.zoom();click();return;}}const r=pan.press(s,u,v);if(r==='swap')pan.swap(s);else if(r==='near')near=near===1?2:1;if(r==='no')snd('dry');else if(r!=='arm'||!window.G3.game.arm)click();pan.all();return;}
    click();if(n==='arm'){st.armed=!st.armed;safeT=0;}else if(n==='light'){lum=lum>1.2?.45:lum>.8?1.5:1;spin++;}else if(n==='zoom'){pan.zoom();if(pan.page[0]!==0&&pan.page[1]!==0)pan.show(0);}else if(n==='swap'){pan.cycle();pan.all();}else if(n==='lamp')st.lampOn=!st.lampOn;else if(n==='T')pan.scope();else if(n==='speed')st.shift(u<0?-1:1);else if(n[0]==='c')st.ack=!st.ack;};
  const im=new T.Matrix4(),o0=V(),dr=V(),C=h.ctl.map(c=>({n:c.n,c:V(...c.c),x:V(...c.x),y:V(...c.y),n3:V(...c.x).cross(V(...c.y)).normalize()})),_=(()=>{const p=h.parts[PN.speed],n=V(...p.a),x=V(0,1,0).cross(n).normalize(),y=n.clone().cross(x);C.push({n:'speed',c:V(...p.p),x:x.multiplyScalar(.044),y:y.multiplyScalar(.044),n3:n});})(),hitc={c:null,u:0,v:0};
  const FC=[{n:'speed'}],pick=(e,g0=1)=>{hitc.c=null;const nx=e.clientX/innerWidth*2-1,ny=1-e.clientY/innerHeight*2;if(S.seat===1){const tv=Math.tan(view0.fov*Math.PI/360),x=nx*360*view0.aspect,y=-ny*360;if(Math.abs(x+165)<34&&Math.abs(y-45)<56){hitc.c=FC[0];hitc.u=x<-165?-1:1;hitc.v=0;return hitc;}return kit.pick(nx,ny,view0.aspect,tv,hitc);}im.copy(g.matrixWorld).invert();const cam=view0;o0.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(im);dr.set(nx,ny,.5).unproject(cam).applyMatrix4(im).sub(o0);let bt=1e9;for(const c of C){const q=dr.dot(c.n3);if(Math.abs(q)<1e-6)continue;const t=((c.c.x-o0.x)*c.n3.x+(c.c.y-o0.y)*c.n3.y+(c.c.z-o0.z)*c.n3.z)/q;if(t<=0||t>=bt)continue;const x=o0.x+dr.x*t-c.c.x,y=o0.y+dr.y*t-c.c.y,z=o0.z+dr.z*t-c.c.z,u=(x*c.x.x+y*c.x.y+z*c.x.z)/c.x.lengthSq(),v=(x*c.y.x+y*c.y.y+z*c.y.z)/c.y.lengthSq();if(Math.abs(u)<=g0&&Math.abs(v)<=g0){bt=t;hitc.c=c;hitc.u=cl(u,-1,1);hitc.v=cl(v,-1,1);}}return hitc;};
  const open=e=>inside&&k>.95&&!S.hold&&e.target&&(e.target.closest?!!e.target.closest('#c,#tc,#sz'):true)&&!(e.target.classList&&e.target.classList.contains('tb'));
  addEventListener('pointerdown',e=>{if(e.button||!open(e))return;const t=pick(e,e.pointerType==='mouse'?1:1.12);if(!t.c)return;e.stopPropagation();e.preventDefault();act(t.c.n,t.u,t.v);},true);
  addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const on=open(e)&&!e.buttons&&!!pick(e).c;document.body.classList.toggle('pitc',on);});
  addEventListener('keydown',e=>{if(e.repeat||!inside||S.hold||e.target.tagName==='INPUT')return;const n={KeyV:'swap',KeyH:'zoom',KeyB:'arm',KeyL:'lamp',KeyN:'light'}[e.code];if(n)act(n);});
  // ---------- one frame ----------
  let seat=0,room01=0;try{seat=cl(+(localStorage.getItem('onit-view')||0)|0,0,2);}catch(e){}if(window.__shot||window.__bot)seat=window.__seat||0;
  Object.defineProperty(S,'seat',{get:()=>seat,set:v=>{seat=v;}});Object.defineProperty(S,'cockpit',{configurable:true,get:()=>seat===2,set:v=>{seat=v?2:seat===2?0:seat;}});
  const cycle=()=>{seat=(seat+1)%3;click();try{localStorage.setItem('onit-view',seat);}catch(e){}return seat;};
  function enter(on){inside=on;vis.mesh.visible=on;document.body.classList.toggle('fp',on);if(on){night=.15;don=0;lastHp=st.G?st.G.hp:100;st.read(st.G,0);pan.all();}else{g.visible=kg.visible=kit.lens.visible=false;document.body.classList.remove('pitc','pit');st.armed=true;if(sp0)sp0.intensity=900;H.body.visible=true;}}
  let sp0=H.spot||null;const VW=[0,1.08,-1.72],VC=[0,.42,-3.1];
  function viewer(cam,dt,G,ok,hoist){const want=ok&&seat>0;st.G=G;k=cl(k+(want?dt/.62:-dt/.45),0,1);if(!want&&(G.mode!=='play'||S.free))k=0;if(k<=0){if(inside)enter(false);return false;}
    if(want)room01=cl(room01+(seat===2?dt:-dt)/.5,0,1);if(!inside&&want)room01=seat===2?1:0;const rm=sm(room01);st.read(G,dt);tt+=dt;time.value=tt%600;const e=x=>1-Math.exp(-x*dt),u=S.in,sp01=cl(st.kmh/300,0,1);
    // the airframe swings less for the eyes than it does outside: the neck takes up the rest
    const op=1-rm,yr=S.yr||0,av=dt>0?cl((S.v-v0)/dt,-30,30):0;v0=S.v;const pit=S.pitch*(.46+.10*op)-.052,rol=S.roll*(.60+.18*op);eul.set(pit,S.yaw,rol,'YXZ');pq.setFromEuler(eul);
    const lk=window.G3.flight&&window.G3.flight.look,lx=lk?cl(lk.x,-2.2,2.2):0,ly=lk?cl(lk.y,-.55,1):0;hx+=(-yr*.016-hx)*e(3.2);hyaw+=(yr*.075-hyaw)*e(2.6);hr+=(yr*.022-hr)*e(3);const acc=dt>0?(S.vy-vy0)/dt:0;vy0=S.vy;pvy+=((-acc*.00055-py)*70-pvy*10)*Math.min(dt,.04);py=cl(py+pvy*Math.min(dt,.04),-.008,.010);
    const sh=S.shake*S.shake,vb=.00022+.0005*sp01*sp01+sh*.006+(shotT<.12?.0011:0)+op*(.0004+.0011*sp01*sp01*sp01+(shotT<.12?.0012:0));
    // the head has weight: it is thrown by the gun, by hits and by the pull of the aircraft, and comes back on a spring
    {const q=Math.min(dt,.03);kv+=((av*-.0011*op-kx)*95-kv*13)*q;kx=cl(kx+kv*q,-.07,.07);rv+=((-yr*.030*op-rx_)*80-rv*11)*q;rx_=cl(rx_+rv*q,-.12,.12);yv+=((yr*.035*op-yx)*42-yv*9)*q;yx=cl(yx+yv*q,-.12,.12);}const bth=Math.sin(tt*1.35)*.0016+Math.sin(tt*.53)*.0011;
    eye.set(0,VC[1]+(VW[1]-VC[1])*rm,VC[2]+(VW[2]-VC[2])*rm).applyMatrix4(H.g.matrixWorld);const asp=cam.aspect,fv=(asp>1.78?2*Math.atan(T0*Math.pow(1.78/asp,.55))/RAD:FOV0)+S.dash*2.5,tv=Math.tan(fv*Math.PI/360);
    const q=sm(cl((k-.45)/.55,0,1))*rm;g.position.copy(eye);g.quaternion.copy(pq);g.scale.setScalar(SC);
    // the room keeps its edge on the same line of the picture whatever the screen; it rises into view when you sit down, and lags a little behind the head
    d1.set(hx*-.9+nz(tt,1)*vb,.705*.2385*(1-tv/T0)+py+nz(tt,5)*vb-(1-q)*.42,nz(tt,9)*vb*.5).multiplyScalar(SC).applyQuaternion(pq);g.position.add(d1);
    eul.set(-hoist*.10+ly*-.9+kx+bth+nz(tt*.31,3)*.0012+nz(tt,2)*vb*.6,hyaw+lx+yx+nz(tt*.27,8)*.0012,hr*-.4+rx_+nz(tt,6)*vb*.8,'YXZ');cq.copy(pq).multiply(qa.setFromEuler(eul));
    const c=sm(cl(k/.55,0,1));if(c<1){cam.position.lerp(eye,c);cam.quaternion.slerp(cq,c);}else{cam.position.copy(eye);cam.quaternion.copy(cq);}const fo=cam.fov+(fv-cam.fov)*c;if(Math.abs(cam.fov-fo)>.01){cam.fov=fo;cam.updateProjectionMatrix();}
    const now=k>.42;if(now!==inside)enter(now);if(!now)return false;H.body.visible=true;const pit_=room01>.02;if(g.visible!==pit_){g.visible=pit_;document.body.classList.toggle('pit',pit_);}k01=cl((k-.5)*2,0,1)*(1-rm);kg.visible=k01>.02;kit.lens.visible=true;cam.updateMatrixWorld();g.updateMatrixWorld();
    // ---- light ----
    night+=(1-night)*e(1.1);const fz=Math.random()<.03&&st.hp<30?.4:1;uP.value=lum*night*fz*(.92+.08*q)*.96;const cy=Math.cos(S.yaw),sy_=Math.sin(S.yaw);wash(sideL,-cy,sy_,e(9));wash(sideR,cy,-sy_,e(9));uL.copy(sideL);uR.copy(sideR);
    flash.multiplyScalar(Math.exp(-26*dt));fd.set(0,.15,-.4);if(U.fln.value)for(let i=0;i<4;i++){const f=U.fl.value[i],w=U.flc.value[i];if(w.x+w.y<=0)continue;d1.set(f.x-eye.x,f.y-eye.y,f.z-eye.z);const r2=d1.lengthSq(),a=.55/(1+r2*f.w*.6);if(a<.002)continue;qa.copy(pq).invert();d1.applyQuaternion(qa).multiplyScalar(1/Math.sqrt(r2+.1));flash.x=Math.max(flash.x,w.x*a);flash.y=Math.max(flash.y,w.y*a);flash.z=Math.max(flash.z,w.z*a);fd.addScaledVector(d1,a*w.x);}
    if(I.fire&&st.armed&&!st.over)shotT=0;else shotT+=dt;uF.copy(flash).multiplyScalar(.34);uF.x=Math.min(uF.x,3);uF.y=Math.min(uF.y,1.9);uF.z=Math.min(uF.z,1.2);uFd.copy(fd).normalize();
    if(st.hp<lastHp-2.5){hit=1;sparks();st.ack=false;const q=Math.min(1,(lastHp-st.hp)/14),sd=Math.random()<.5?-1:1;kv+=.55*q;rv+=sd*.9*q;yv+=-sd*.5*q;kit.jolt(sd*.35*q,-.45*q);}lastHp=st.hp;hit*=Math.exp(-3*dt);const al=st.hp<30?Math.max(0,Math.sin(tt*6))*.10:0;room.material.uniforms.uW.value.set(al+hit*.5,al*.05+hit*.12,0);dmg.value+=(cl((78-st.hp)/70,0,1)-dmg.value)*e(9);go+=st.kmh/3.6*dt*.25+yr*dt*6;gm.uniforms.go.value=go%4000;gm.uniforms.vl.value=sp01;
    // ---- controls and needles ----
    const T1=cl(u.thr,-1,1),cx=ease('cx',u.turn,e(9)),cz=ease('cz',T1,e(7)),lf=ease('lf',u.lift,e(7));eul.set(-cz*.040-.012*nz(tt*.2,4),0,cx*.050,'XYZ');qa.setFromEuler(eul);{const i=PN.cyclic,p=h.parts[i].p,E=B[i].makeRotationFromQuaternion(qa).elements;d1.set(p[0],p[1],p[2]).applyQuaternion(qa);E[12]=p[0]-d1.x;E[13]=p[1]-d1.y;E[14]=p[2]-d1.z;}
    turnPart('trigger',shotT<.1?-.10:0,'cyclic',0,0,shotT<.1?.003:0);turnPart('coll',lf*.046+.004*nz(tt*.23,2),null);turnPart('throttle',ease('th',S.dash*.7+T1*.2,e(6)),'coll');turnPart('lthumb',S.dash*.10,'coll');
    cover=ease('cv',st.armed?1:0,e(14));turnPart('guard',(1-cover)*1.75);turnPart('arm',st.armed?-.25:.55);turnPart('lamp',st.lampOn?0:.75);turnPart('swap',-ease('sw',pan.page[0]*1.05,e(16)));turnPart('light',-ease('li',spin*1.05,e(16)));turnPart('zoom',0);
    // charm: a pendulum in a moving room
    const ax=-yr*S.v*.05-S.vx*.3,hd=Math.min(dt,.03);chv+=((-Math.sin(chx+rol)*60+cl(ax,-9,9)*3)-chv*1.4)*hd;chx=cl(chx+chv*hd,-1.1,1.1);turnPart('charm',chx);
    const e6=e(6),tq=.60+.16*T1+.14*u.lift+.10*S.dash-.05*Math.sin(tt*.7);ndl('speed',st.kmh*KT/200,e6);ndl('gear',STEPS[st.gear]*3.6*KT/200,e(12));ndl('alt2',S.p.y*FT/800,e6);ndl('alt1',st.gnd*FT/800,e6);ndl('tq1',tq*.83,e(3),nz(tt*.3,1)*.004);ndl('tq2',tq*.80,e(2.6),nz(tt*.3,5)*.004);ndl('hull',st.hp/100,e(5),st.hp<40?nz(tt,3)*.01:0);ndl('nr',.845+.02*Math.sin(tt*.4)-(st.hp<20?.12:0),e6);{const w=17*60+41+tt/60;turnPart('hr',-w/720*6.28319);turnPart('mn',-w/60*6.28319);}
    {const i=PN.ball;d1.set(...[0,0,0]);const E=B[i];qb.setFromAxisAngle(d1.set(pb.a[0],pb.a[1],pb.a[2]),-S.roll);qa.setFromAxisAngle(o0.set(Math.cos(24*RAD),0,-Math.sin(24*RAD)),cl(S.pitch*1.3,-.7,.7));qb.multiply(qa);E.makeRotationFromQuaternion(qb);d1.set(pb.p[0],pb.p[1],pb.p[2]);o0.copy(d1).applyQuaternion(qb);E.elements[12]=d1.x-o0.x;E.elements[13]=d1.y-o0.y;E.elements[14]=d1.z-o0.z;}
    if(sp0){const w=st.lampOn?1:0;lampK+=(w-lampK)*e(12);sp0.intensity=900*lampK;}
    // safe means safe; but a beginner who holds the trigger gets the switch thrown for him
    if(!st.armed&&(I.fire||I.rkt||I.hf||I.nl||I.fw)){if(safeT===0)snd('dry');safeT+=dt;I.fire=I.rkt=I.hf=I.nl=I.fw=0;if(safeT>.7){st.armed=true;click();}}else if(st.armed)safeT=0;
    if(st.aimed!==aim0){aim0=st.aimed;if(aim0&&aim0.volley)snd('alarm');}
    if(st.hoist&&!shown){shown=1;pan.show(2);}else if(!st.hoist&&shown){shown=0;pan.show(0);}
    // what just happened: rounds out, hits, kills, an empty rack
    const sg_=st.sight,open_=rm<.5;if(G.gh!==undefined?G.gh>gh0+.012:shotT===0&&tbT>.09){bloom=Math.min(1.25,bloom+.34);mz=.045;kit.shot();kit.belt=(kit.belt||0)+.0098;kv+=.052;rv+=(Math.random()-.5)*.10;yv+=(Math.random()-.5)*.05;}gh0=G.gh||0;
    if(st.wp===w0&&st.wp>1&&st.w.count<c0){const sd=st.w.count%2?1:-1,q=st.wp===3?1.5:1;bloom=1;kv+=.16*q;rv+=sd*.26*q;kit.jolt(-sd*.10*q,.10*q);}if(st.wp!==w0){kit.jolt(.05,-.10);snd('thump');}w0=st.wp;c0=st.w.count;
    if(st.sel&&st.sel===sel0&&st.sel.hp<hp0_-.5){hitK=1;sg_.hit=1;}if(sel0&&sel0.hp<=0&&hp0_>0){killK=1;hitK=0;sg_.kill=1.3;tvT=1.5;}sel0=st.sel&&st.sel.hp>0?st.sel:null;hp0_=sel0?sel0.hp:0;sg_.hit=Math.max(0,(sg_.hit||0)-dt*5);sg_.kill=Math.max(0,(sg_.kill||0)-dt);
    if(st.empty(dt,window.__bot||I.bot)){snd('dry');pan.all();}chart.home=st.rearm;
    if(sg_.kind==='foe'||sg_.kind==='hoist')tvT=Math.max(tvT,.5);tvT-=dt;const tvOn=tvT>0;sight(dt,open_&&!tvOn);uS.value=pan.sightSlot;uM.value=pan.page.indexOf(0);pan.tick(dt,open_?4|(tvOn?0:1):8);
    const low=window.G3.Q&&(window.G3.Q.tier==='low'||window.G3.Q.L>4);if((chT-=dt)<=0){const q=low?.12:.055;chart.draw(Math.min(.3,q-chT),pan.fade,seat===2);chT=q;}
    // the kit rides with the head's own frame, a little behind it
    const tv2=Math.tan(cam.fov*Math.PI/360),lu=kit.lu;don=Math.min(1,don+dt/.55);warnA+=((st.msl?1:st.aimed&&st.aimed.st==='fire'?.45:0)-warnA)*e(8);
    if(kg.visible){kg.position.copy(cam.position);kg.quaternion.copy(cam.quaternion);kg.updateMatrixWorld();let ax_=0,ay_=0;if(G.aim){pr.copy(G.aim).applyMatrix4(cam.matrixWorldInverse);if(pr.z<-1){ax_=Math.atan2(pr.x,-pr.z);ay_=Math.atan2(pr.y,-pr.z);}}
      kit.un.go.value=go*.6%4000;kit.un.ht.value=st.heat;kit.un.hit.value=Math.max(sg_.hit*.5,sg_.kill>1?1:0);kit.un.tO.value=pan.tx[pan.sightSlot];kit.update(dt,{asp:cam.aspect,tv:tv2,yr,roll:S.roll,acc:py*1.4,vib:nz(tt,7)*vb*900*.10,on:sm(k01),touch:document.body.classList.contains('touch'),tt,tv_:tvOn,aimX:ax_,aimY:ay_});}
    lu.asp.value=cam.aspect;lu.lg.value.set(cl(-yx*.55-yr*.012+nz(tt,3)*vb*.8,-.08,.08),cl(-kx*.7+py*1.5+bth*2+nz(tt,8)*vb*.8,-.06,.06));lu.gc.value.set(lu.lg.value.x*.6,lu.lg.value.y*.6+sm(rm)*.17,.6);lu.sd.value=sm(rm);lu.on.value=sm(cl(don*1.2,0,1));lu.wa.value=warnA*(.55+.45*Math.sin(tt*17));lu.br.value=Math.max(0,Math.sin(tt*1.35))*(.35+.5*cl((55-st.hp)/40,0,1)+.25*warnA);lu.vl.value=sp01;lu.rt.value=.5+.5*Math.sin(tt*41);
    vis.mesh.visible=don>.8;symbols(cam,dt,tv2);return true;}
  const api={g,view:viewer,st,pan,act,cycle,kit,chart,rounds:TB,hit:()=>({n:hitc.c&&hitc.c.n,u:hitc.u,v:hitc.v}),ctl:C,scr:h.scr,get k(){return k;},skip(){k=1;room01=seat===2?1:0;}};if(window.G3)window.G3.pit=api;return api;}
