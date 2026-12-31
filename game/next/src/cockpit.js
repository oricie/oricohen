// First person, two ways, both from inside a flight helmet. S.seat: 0 the aircraft from behind, 1 the open view with the kit of rig.js at its lower edge, 2 the pilot's seat; C goes round.
// S.cockpit is true in the seat only, and may still be written (true sits you down, false stands you up).
// The pilot's seat of the AH-64A. The room is one mesh modelled and lit offline (tools/pit.py); the town's own light, muzzle flashes and
// explosions move across it at run time. Live screens: panels.js. Helmet symbols: visor.js. What the game knows: pitstate.js.
// Four draws and four programs, on layer 5 so that the street mirror and the shadows never see them. Pit axes: x right, y up, z back, eye at 0, metres.
import * as T from 'three';import {unzlibSync} from 'three/examples/jsm/libs/fflate.module.js';import {U,loadImage} from './world.js';import {buf,readPx} from './util.js';import {ENV,SURF,relief} from './surface.js';
import {pitState,STEPS} from './pitstate.js';import {createPanels,altK} from './panels.js';import {createVisor} from './visor.js';import {createKit,createChart} from './rig.js';
const LOW=()=>{const q=window.G3&&window.G3.Q;return!!q&&q.tier==='low';},KT=1/1.852,FT=3.281;   // the game counts in km/h and metres, the instruments show knots and feet
const LAYER=5,SC=2.2,FOV0=68,T0=Math.tan(FOV0*Math.PI/360),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=t=>t*t*(3-2*t),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),RAD=Math.PI/180;
const CSS=`.pitc,.pitc #c{cursor:pointer}`;
// front of the depth range: the room is always nearer than the town, and the screen space occlusion leaves it alone
const NEAR='gl_Position.z=gl_Position.z*.01-gl_Position.w*.99;';
async function model(file='assets/pit.bin',rounds=false){const z=unzlibSync(new Uint8Array(await buf(file))),n=new DataView(z.buffer,z.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(z.subarray(4,4+n)));let o=4+n;const nv=h.nv,nt=h.nt/3;
  const p16=(m,s,q,k)=>{let v=0;for(let i=0;i<m;i++){v=v+z[o+i]+z[o+m+i]*256&65535;q[i*s+k]=v;}o+=2*m;},p8=(m,s,q,k)=>{let v=0;for(let i=0;i<m;i++){v=v+z[o+i]&255;q[i*s+k]=v<<24>>24;}o+=m;};
  const p=new Uint16Array(nv*3),u=new Uint16Array(nv*2),k=new Int8Array(nv*4),m=new Uint8Array(nv),cc=rounds?null:new Uint8Array(nv*3),a=new Uint32Array(nt),b=new Uint16Array(nt),c=new Uint16Array(nt),ix=new(rounds?Uint16Array:Uint32Array)(nt*3);for(let i=0;i<3;i++)p16(nv,3,p,i);for(let i=0;i<2;i++)p16(nv,2,u,i);for(let i=0;i<3;i++)p8(nv,4,k,i);for(let i=0;i<nv;i++)k[i*4+3]=z[o+i];o+=nv;m.set(z.subarray(o,o+nv));o+=nv;let x=null;if(rounds){x=z.slice(o,o+nv);o+=nv;}if(cc)for(let i=0;i<3;i++){let v=0;for(let j=0;j<nv;j++){v=v+z[o+j]&255;cc[j*3+i]=v;}o+=nv;}if(rounds)p16(nt,1,a,0);else{let v=0;for(let i=0;i<nt;i++){v=v+z[o+i]+z[o+nt+i]*256+z[o+2*nt+i]*65536&16777215;a[i]=v;}o+=3*nt;}p16(nt,1,b,0);p16(nt,1,c,0);for(let i=0;i<nt;i++){ix[i*3]=a[i];ix[i*3+1]=a[i]+b[i]-32768;ix[i*3+2]=a[i]+c[i]-32768;}
  return{h,p,u,k,m,x,ix,cc};}
// the street light map as bytes, read back once
async function lightBytes(ren,N,src){const rt=new T.WebGLRenderTarget(N,N,{depthBuffer:false}),o=ren.getRenderTarget(),a=new Uint8Array(N*N*4),q=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:src},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;void main(){vec4 a=texture2D(t,u);gl_FragColor=vec4(pow(a.rgb,vec3(1./2.2)),a.a);}'})),s=new T.Scene();q.frustumCulled=false;s.add(q);ren.setRenderTarget(rt);ren.render(s,new T.Camera());ren.setRenderTarget(o);await readPx(ren,rt,N,N,a);rt.dispose();q.geometry.dispose();q.material.dispose();return a;}
export async function createCockpit(scene,ctx){const{S,I,au,H,ren,cam:view0,town}=ctx,st=pitState(ctx),pan=createPanels(ctx,st),vis=createVisor(),chart=createChart(ctx,st);const css=document.createElement('style');css.textContent=CSS;document.head.append(css);
  const g=new T.Group();g.visible=false;scene.add(g);view0.layers.enable(LAYER);
  const[D,im_,iv,ig]=await Promise.all([model(),loadImage('assets/pit-m.webp'),loadImage('assets/pit-v.webp'),loadImage('assets/pit-g.webp')]),h=D.h,PN={};h.parts.forEach((p,i)=>{PN[p.n]=i;});
  const tm=(i,srgb)=>{const t=new T.Texture(i);t.flipY=false;t.anisotropy=8;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t;};
  // ---------- the room ----------
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(D.p,3,true));geo.setAttribute('uv',new T.BufferAttribute(D.u,2,true));geo.setAttribute('nk',new T.BufferAttribute(D.k,4,false));geo.setAttribute('mt',new T.BufferAttribute(D.m,1,false));const u2=new Uint16Array(h.nv*2),q16=v=>Math.round(cl(v,0,1)*65535);
  const bc=pan.ball();for(const d of [...h.dec].sort((a,b)=>pan.size(b)-pan.size(a))){const c=pan.place(d.n,d.w,d.h);d.i.forEach((v,j)=>{u2[v*2]=q16((c.x+(j%2?c.w-.5:.5))/pan.PA);u2[v*2+1]=q16((c.y+(j>1?.5:c.h-.5))/pan.PA);});}
  {const c=bc,b=h.parts[PN.ball],nz=V(...b.a),nx=V(0,1,0).cross(nz).normalize(),ny=nz.clone().cross(nx),d=V();for(let i=0;i<h.nv;i++)if(D.m[i]===7){d.set(...[0,1,2].map(k=>D.p[i*3+k]/65535*(h.hi[k]-h.lo[k])+h.lo[k]-b.p[k]));const x=d.dot(nx),y=d.dot(ny),z=d.dot(nz)*1.3,l=Math.hypot(x,y,z)||1;u2[i*2]=q16((c.x+(.5+x/l*.42)*c.w)/pan.PA);u2[i*2+1]=q16((c.y+cl(.5-Math.asin(cl(y/l,-1,1))/Math.PI,.02,.98)*c.h)/pan.PA);}}
  geo.setAttribute('uv2',new T.BufferAttribute(u2,2,true));geo.setIndex(new T.BufferAttribute(D.ix,1));
  // every dial knows its own face: place across and up in radii, and its number, for the post lights and the shadows of the needles
  const ND=h.gls.length,dq=new Float32Array(h.nv*3).fill(9),NS=Array.from({length:ND},()=>new T.Vector4(0,0,0,0)),NW=[];{const q=V(),a=V(),x=V(),y=V(),n=V();for(let g_=0;g_<ND;g_++){const G_=h.gls[g_];a.set(...G_.c);x.set(...G_.x);y.set(...G_.y);const R=x.length();n.copy(x).cross(y).normalize();for(let i=0;i<h.nv;i++){for(let k=0;k<3;k++)q.setComponent(k,D.p[i*3+k]/65535*(h.hi[k]-h.lo[k])+h.lo[k]-a.getComponent(k));const u=q.dot(x)/R/R,v=q.dot(y)/R/R,w=q.dot(n)/R;if(w>-.45&&w<.4&&Math.abs(u)<1.75&&Math.abs(v)<1.75&&(D.k[i*4+3]===0||D.m[i]===7)){dq[i*3]=u;dq[i*3+1]=v;dq[i*3+2]=g_;}}
      for(const e of h.ndl){const p=h.parts[PN[e.p]].p;if(Math.hypot(p[0]-a.x,p[1]-a.y,p[2]-a.z)<R*.5)NW.push({n:PN[e.p],g:g_,i:e.i,l:e.l/R});}}}
  geo.setAttribute('dq',new T.BufferAttribute(dq,3));geo.setAttribute('cc',new T.BufferAttribute(D.cc,3,true));
  const NP=h.parts.length,B=h.parts.map(()=>new T.Matrix4()),uL=V(),uR=V(),uB_=V(),uF=V(),uFd=V(0,.2,-1),uP={value:0},time={value:0},dmg={value:0};const L3={uL:{value:uL},uR:{value:uR},uF:{value:uF},uFd:{value:uFd},uP};
  const tg=tm(ig);tg.wrapS=tg.wrapT=T.RepeatWrapping;tg.anisotropy=8;const dt_={uniforms:{},vertexShader:'',fragmentShader:''};relief(dt_,{key:'c'});
  const uSc=Array.from({length:4},()=>V()),uSp=['A','B','C','T'].map(n=>V(...h.scr.find(q=>q.s===n).c)),uSl={value:V()},uSd={value:V(0,-1,0)};
  // what every surface in the seat shares: the city's probe seen through the frame of the canopy
  const LIVE={...ENV,uSl,uSd,uBl:{value:uB_}},CAB=`
    #define LFOG
    varying vec3 vWp;
${SURF}
    uniform vec3 uL,uR,uF,uFd,uBl,uSl,uSd;uniform float uP;varying mat3 vM;
    // does a ray from here reach a pane, or does it end on a post, the roof frame, the seat? sf: how soft
    float win(vec3 p,vec3 r,float sf){vec3 a=max(abs(r),1e-4),t=(vec3(.80,r.y>0.?.76:.55,r.z>0.?1.05:1.0)*sign(r)-p)/(sign(r)*a);t=max(t,0.);float m=min(t.x,min(t.y,t.z));vec3 q=p+r*m;float b=smoothstep(.035-sf,.045+sf,abs(q.z+.74))*smoothstep(.03-sf,.04+sf,abs(q.z-.33));
      if(m==t.y)return r.y<0.?0.:b*smoothstep(.030-sf,.040+sf,abs(abs(q.x)-.42));if(m==t.x)return b*smoothstep(-.29-sf*3.,-.25+sf*3.,q.y);return r.z>0.?0.:smoothstep(-.02-sf*3.,.02+sf*3.,q.y);}
    vec3 city(vec3 p,vec3 r,float rough){return min(cityProbe(vM*r,uPl*rough*(2.-rough)*.86),vec3(16.))*win(p,r,rough*.30);}`;
  const VCAB='varying vec3 vWp;varying mat3 vM;',VSET='vM=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));';
  const room=new T.Mesh(geo,new T.ShaderMaterial({defines:{NP,ND},uniforms:{...L3,...LIVE,tC:{value:tm(im_)},tV:{value:tm(iv)},tG:{value:tg},uDet:dt_.uniforms.uDet,tP:{value:pan.ptex},uB:{value:B},lo:{value:V(...h.lo)},sz:{value:V(...h.hi).sub(V(...h.lo))},uW:{value:V()},uSc:{value:uSc},uSp:{value:uSp},uN_:{value:NS}},
    vertexShader:`uniform mat4 uB[NP];uniform vec3 lo,sz;attribute vec4 nk;attribute float mt;attribute vec2 uv2;attribute vec3 dq,cc;varying vec2 u,w;varying vec3 n,nr,p,o,c0,dl;varying float m;${VCAB}void main(){mat4 b=uB[int(nk.w+.5)];o=position*sz+lo;vec4 q=b*vec4(o,1.);p=q.xyz;nr=nk.xyz;n=mat3(b)*nk.xyz;m=mt;u=vec2(uv.x,1.-uv.y);w=uv2;c0=cc*cc;dl=dq;${VSET}vWp=(modelMatrix*q).xyz;gl_Position=projectionMatrix*modelViewMatrix*q;${NEAR}}`,
    fragmentShader:`precision highp sampler2DArray;uniform sampler2D tC,tV,tG,tP;uniform sampler2DArray uDet;uniform vec3 uW,uSc[4],uSp[4];uniform vec4 uN_[ND];varying vec2 u,w;varying vec3 n,nr,p,o,c0,dl;varying float m;${CAB}
      float aa(float x,float w_){return clamp(x/max(w_,1e-4)+.5,0.,1.);}
      float seg(vec2 q,float a,float l,float hw){vec2 d=vec2(sin(a),cos(a));float t=clamp(dot(q,d),-.24*l,l);return length(q-d*t)-hw*(1.-.75*max(t,0.)/max(l,.01));}
      void main(){vec3 N=normalize(n),V=normalize(transpose(vM)*(cameraPosition-vWp));if(dot(N,V)<0.)N=reflect(N,V);
        vec3 M=texture2D(tC,u).rgb,l=texture2D(tV,u).rgb;l*=l;vec4 k=texture2D(tP,w);
        // the scans lie on the part itself, from the side it faces
        vec3 an=abs(nr),X=dFdx(o),Y=dFdy(o),Tx,Ty;vec2 g,gx,gy;if(an.z>=an.x&&an.z>=an.y){g=o.xy;gx=X.xy;gy=Y.xy;Tx=vec3(1,0,0);Ty=vec3(0,1,0);}else if(an.y>an.x){g=o.xz+.13;gx=X.xz;gy=Y.xz;Tx=vec3(1,0,0);Ty=vec3(0,0,1);}else{g=o.zy+.29;gx=X.zy;gy=Y.zy;Tx=vec3(0,0,1);Ty=vec3(0,1,0);}
        const float S=2.85;vec3 G=textureGrad(tG,g*S,gx*S,gy*S).rgb;float far=1./(1.+length(gx+gy)*900.);
        vec3 c=c0;float ro=.55,me=0.,em=0.,ao=mix(.30,1.,M.g),hand=M.b,ink=0.;vec2 bp=vec2(0.);
        if(m<.5){ // crinkle paint over chromate primer over aluminium
          float e=M.r*1.15+hand*.11+.02,h0=e+(G.r-.5)*1.05,gx1=textureGrad(tG,g*S+vec2(1./1024.,0.),gx*S,gy*S).r-G.r,gy1=textureGrad(tG,g*S+vec2(0.,1./1024.),gx*S,gy*S).r-G.r,fw=fwidth(h0)*.9+.012,pr=aa(h0-.475,fw),ba=aa(h0-.510,fw),rim=pr*(1.-aa(h0-.500,fw*1.6+.03));
          vec4 d=textureGrad(uDet,vec3(g*15.,1.),gx*15.,gy*15.);bp=(d.xy-.5)*2.3*(1.-pr);bp-=vec2(gx1,gy1)*rim*14.;
          float worn=hand*.55+M.r*.35;c*=.80+.55*(d.a-.5)+G.b*.22;c=mix(c,c*1.5+.012,worn*.6);ro=mix(.56,.34,worn)+(d.b-.5)*.18-G.b*.10;
          float sc_=aa(G.g-mix(.80,.40,hand),.10);c=mix(c,vec3(.16,.165,.155),sc_*.55);ro=mix(ro,.36,sc_*.6);
          c=mix(c,vec3(.19,.20,.045)*(.7+.6*G.b),pr);ro=mix(ro,.62,pr);c=mix(c,vec3(.56,.57,.57)*(.72+.35*G.g+.2*d.a),ba);me=ba;ro=mix(ro,.33+.18*(1.-G.g)*d.b,ba);}
        else if(m<1.5){vec4 d=textureGrad(uDet,vec3(g*16.,4.),gx*16.,gy*16.);me=1.;c=c*1.55*(.72+.5*d.a);ro=.33+(d.b-.5)*.30+G.b*.16-G.g*.08;bp=(d.xy-.5)*.35+vec2(G.g-.1,0.)*.25;float du=(1.-M.g)*.8;c*=1.-.55*du;ro=mix(ro,.85,du*.6);me=1.-du*.5;}
        else if(m<2.5){vec4 d=textureGrad(uDet,vec3(g*30.,1.),gx*30.,gy*30.);bp=(d.xy-.5)*.45;ro=.50+(d.b-.5)*.2-hand*.16-M.r*.10;c*=.85+.4*(d.a-.5)+M.r*.9+G.b*.35;c+=aa(G.g-.62,.12)*.018*M.g;}
        else if(m<3.5){vec4 d=textureGrad(uDet,vec3(g*22.,3.),gx*22.,gy*22.),d2=textureGrad(uDet,vec3(g*3.4,3.),gx*3.4,gy*3.4);bp=(d.xy-.5)*2.2*(1.-k.a);ro=.84;c*=.66+1.5*(d.a-.5)+.36*d2.a+M.r*.6;c*=mix(.28,1.,M.g*M.g)*(1.-.22*aa(G.b-.42,.12));}
        else if(m<4.5){vec4 d=textureGrad(uDet,vec3(g*17.,5.),gx*17.,gy*17.),e=textureGrad(uDet,vec3(g*3.1+.37,5.),gx*3.1,gy*3.1);vec3 G2=textureGrad(tG,g*S*1.7+.31,gx*S*1.7,gy*S*1.7).rgb;bp=(d.xy-.5)*2.6+(e.xy-.5)*.7;float cr=aa(G2.g-.42,.14)*(.35+.45*G.r);c*=.62+.62*(d.a-.5)+.30*(e.a-.5)+M.r*.6;c=mix(c,vec3(.052,.044,.034),aa(M.r*.8+(G.r-.5)*1.1-.62,.10)*.6);c*=(1.-.45*cr)*mix(.35,1.,M.g*M.g);ro=.43+(d.b-.5)*.34+(1.-M.g)*.2-hand*.12+G.b*.10;}
        else ro=.4;
        // engraved and filled with paint: the upper lip is dark, the lower one catches the light
        float q1=0.;if(m<5.5){vec2 tx=vec2(0.,1./float(${pan.PA}));float up=texture2D(tP,w-tx).a,dn=texture2D(tP,w+tx).a;ink=k.a;vec3 kc=k.rgb*.80*(.62+.55*G.r);if(m<.5)ink*=1.-.75*aa(G.r-.70,.05);c=mix(c,kc,ink);ro=mix(ro,.7,ink);me*=1.-ink;em=ink*step(m,3.5)*.55;if(m<.5)N=normalize(N+Ty*(up-dn)*.55);}
        else if(m<6.5){c=k.rgb*.85*(.86+.22*G.b);ro=.62;em=0.;ink=smoothstep(.1,.5,max(k.r,max(k.g,k.b)));}else if(m<7.5){c=k.rgb*.62;ro=.42;ao=1.-.75*smoothstep(.50,.86,length(dl.xy))-.25*smoothstep(.1,.7,dl.y);l=vec3(.10,.10,.16);}else{ro=.45;}
        // dust in the corners and on what faces up, grease where it is touched
        float up_=clamp(N.y,0.,1.),dust=clamp((1.-M.g)*.60*(.4+G.b*1.3)+up_*up_*(.16+.55*G.b)*.55,0.,.75)*step(m,4.5);dust*=1.-.7*hand;if(m>3.5&&m<4.5)dust*=.30;c=mix(c,vec3(.115,.100,.078),dust*.62);ro=mix(ro,.92,dust*.8);me*=1.-dust*.7;
        N=normalize(N+(Tx*bp.x+Ty*bp.y)*far);ro=clamp(ro,.12,1.);{vec3 a=dFdx(N),b=dFdy(N);ro=sqrt(clamp(ro*ro+min(.18,.35*(dot(a,a)+dot(b,b))),0.,1.));}
        // ---- light: left and right windows, the sky through the roof, the street from below; all of it from the map that lights the town
        vec3 sky=vec3(.060,.078,.120)+(uL+uR)*.12;float wl=.45+.75*clamp(-N.x*.8+N.y*.35+.2,0.,1.),wr=.45+.75*clamp(N.x*.8+N.y*.35+.2,0.,1.);
        vec3 I=(uL*l.r*wl+uR*l.g*wr)*4.6+sky*l.b*(.5+.8*up_)*4.2+uBl*(l.r+l.g)*.7*clamp(.5-N.y,0.,1.);
        // the dim flood under the glare shield, cold green
        vec3 fd=vec3(clamp(p.x,-.62,.62),-.150,-.600)-p;float fr=dot(fd,fd);vec3 fn=fd/sqrt(fr);vec3 fl=vec3(.16,.62,.44)*uP*.034/(fr+.012)*clamp(dot(N,fn)*.8+.2,0.,1.)*step(p.y,-.128)*step(p.z,-.55);I+=fl*ao;
        vec3 sp=vec3(0.),F0=mix(vec3(.045),c,me);float a2=ro*ro;a2*=a2;
        // each screen lights its own frame and whatever stands near it
        for(int i=0;i<4;i++){vec3 d=uSp[i]-p;d.z+=.012;float r2=dot(d,d);if(r2>.12)continue;vec3 L=d/sqrt(r2);float nl=clamp(dot(N,L),0.,1.),fo=.0075/(r2+.0035);I+=uSc[i]*uP*fo*nl*ao;vec3 H=normalize(L+V);float nh=clamp(dot(N,H),0.,1.),b_=nh*nh*(a2-1.)+1.;sp+=uSc[i]*uP*fo*nl*min(a2/(b_*b_)*.25,8.);}
        // the two utility lamps clipped under the canopy rails, behind the shoulders, one on each side of the panel
        {float sd=p.x<0.?-1.:1.;vec3 d=vec3(sd*.66,-.02,-.30)-p;float r2=dot(d,d);vec3 L=d/sqrt(r2);float co=smoothstep(.76,.95,dot(L,vec3(sd*.423,.719,.550)));
          if(co>0.){float dn=dot(N,L),e=.36*co/(r2+.03)*(m>5.5&&m<7.5?.22:1.);vec3 E=vec3(.72,1.,.84)*uP*e;I+=E*clamp(dn*.92+.08,0.,1.);
            vec3 H=normalize(L+V);float nh=clamp(dot(N,H),0.,1.),b_=nh*nh*(a2-1.)+1.;sp+=E*max(dn,0.)*min(a2/(b_*b_)*.25,5.)*ao;}}
        // post lights and the ring of a dial, and the needles' shadows under them
        if(dl.x<5.&&(m<6.5||m>7.5)){vec2 q=dl.xy,a=q-vec2(-.86,1.30),b=q-vec2(.86,1.30);float pl=1./(1.+dot(a,a)*1.5)+1./(1.+dot(b,b)*1.5),sh=1.;if(m>5.5&&m<6.5){vec4 z=uN_[int(dl.z+.5)];vec2 s=q+vec2(.0,.075);float e=min(seg(s,z.x,z.y,.055),z.w>0.?seg(s+vec2(0.,.03),z.z,z.w,.05):9.);sh=.28+.72*smoothstep(-.015,.030,e);sh*=.35+.65*smoothstep(1.06,.80,length(q+vec2(0.,.06)));I*=mix(1.,sh,.6);ao=1.;}
          I+=vec3(.46,1.,.74)*uP*pl*sh*(m>5.5?1.5:.60)*mix(ao,1.,step(5.5,m));}
        // one hard light: the street comes in over the shoulder, cut by the posts and the roof frame, and lies across the panel in a strip that travels as the aircraft turns
        for(int i=0;i<2;i++){float sd=i==0?1.:-1.;vec3 L=vec3(sd*.70,.46,.545);float dn=dot(N,L),se=i==0?l.g:l.r;if(dn<=0.||se<.01)continue;vec3 E=(i==0?uR:uL)*(i==0?8.:4.5)*win(p,L,.012)*smoothstep(.015,.10,se)*ao*ao;{float q=p.z+L.z*(.80-p.x*sd)/.70+.45*(p.y+.46*(.80-p.x*sd)/.70)-.02-.22*sin(vM[2].x*2.6+vM[2].z*1.3);E*=.14+smoothstep(.105,.090,abs(q))+.45*smoothstep(.022,.012,abs(q-.150));}I+=E*dn;vec3 H=normalize(L+V);float nh=clamp(dot(N,H),0.,1.),b_=nh*nh*(a2-1.)+1.;sp+=E*dn*min(a2/(b_*b_)*.25,6.);}
        // muzzle fire and explosions, where they are; the searchlight when it has you
        float vs=clamp(l.r+l.g+l.b,0.,1.2);I+=uF*(max(dot(N,uFd),0.)*1.1+.14)*(vs+.06);I+=uSl*(max(dot(N,uSd),0.)+.08)*(vs+.03);
        for(int i=0;i<2;i++){vec3 L=i==0?uFd:uSd,E=i==0?uF:uSl;if(E.x+E.y<.002)continue;vec3 H=normalize(L+V);float nh=clamp(dot(N,H),0.,1.),b_=nh*nh*(a2-1.)+1.;sp+=E*max(dot(N,L),0.)*min(a2/(b_*b_)*.25,14.)*vs*win(p,L,.05);}
        // the city itself in paint, metal and leather
        float nv=max(dot(N,V),0.),fz=pow(1.-nv,5.);vec3 Fr=F0+(max(vec3(1.-ro),F0)-F0)*fz;vec3 R=reflect(-V,N);float so=clamp(mix(vs*1.35,1.,.10),0.,1.);
        sp+=city(p,R,ro)*so*mix(ao,1.,.25)*2.6+(uL*l.r+uR*l.g)*.9*ro;
        sp+=vec3(.16,.62,.44)*uP*.06*ao*step(p.y,-.12);
        vec3 r_=c*(1.-me)*I*mix(ao*ao,1.,.12)+sp*Fr;
        r_+=c*em*uP*vec3(.62,1.,.70)*.9;if(m>4.5&&m<5.5)r_=c0*uP*1.7;if(m>5.5&&m<6.5)r_+=c*ink*uP*vec3(.62,1.,.80)*.24;
        r_+=(c*.9+Fr*.4)*uW*(.25+ao);
        gl_FragColor=vec4(r_,1.);}`}));
  room.renderOrder=-100;g.add(room);
  // ---------- the screens ----------
  const SL={A:0,B:1,C:2,T:3,L:4,L0:5,L1:6,N0:7},AUX={3:[0,0,256,256],4:[256,0,256,96],5:[258,104,124,36],6:[386,104,124,36],7:[258,150,102,34]},pos=[],suv=[],slt=[],six=[];
  for(const s of h.scr){const id=SL[s.s],[nx,ny]=s.n,b=pos.length/3,a=AUX[id];pos.push(...s.p);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let x=i/(nx-1),y=j/(ny-1);suv.push(x,y);slt.push(id,a?(a[0]+x*a[2])/512:x,a?1-(a[1]+(1-y)*a[3])/256:y);}
    for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const o=b+j*nx+i;six.push(o,o+1,o+nx+1,o,o+nx+1,o+nx);}}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(pos,3));sg.setAttribute('uv',new T.Float32BufferAttribute(suv,2));sg.setAttribute('sl',new T.Float32BufferAttribute(slt,3));sg.setIndex(six);
  const srt=new T.WebGLRenderTarget(...(LOW()?[384,340]:[576,512]),{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:4}),uS={value:-1},uM={value:0},uG={value:1},uN={value:0};
  sg.setAttribute('sn',new T.Float32BufferAttribute(h.scr.flatMap(q=>{const[nx,ny]=q.n,P=(i,j)=>V(q.p[(j*nx+i)*3],q.p[(j*nx+i)*3+1],q.p[(j*nx+i)*3+2]),o=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=P(Math.min(i+1,nx-1),j).sub(P(Math.max(i-1,0),j)),b=P(i,Math.min(j+1,ny-1)).sub(P(i,Math.max(j-1,0)));a.cross(b).normalize();o.push(a.x,a.y,a.z);}return o;}),3));
  const scr=new T.Mesh(sg,new T.ShaderMaterial({uniforms:{...L3,...LIVE,tG:{value:tg},tA:{value:pan.tx[0]},tB:{value:pan.tx[1]},tD:{value:pan.tx[2]},tX:{value:pan.tx[3]},tS:{value:srt.texture},tM:{value:chart.tex},uM,uS,uG,uN,t:time},vertexShader:`attribute vec3 sl,sn;varying vec2 u,w;varying float s;varying vec3 n,p;${VCAB}void main(){u=uv;w=sl.yz;s=sl.x;n=sn;p=position;${VSET}vWp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${NEAR}}`,
    fragmentShader:`uniform sampler2D tA,tB,tD,tX,tS,tM,tG;uniform float uM,uS,uG,uN,t;varying vec2 u,w;varying float s;varying vec3 n,p;${CAB}float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      float hx(vec3 c){return dot(c,vec3(.32,.6,.12));}
      void main(){vec3 N=normalize(n),V=normalize(transpose(vM)*(cameraPosition-vWp));bool crt=s<2.5,rnd=s>2.5&&s<3.5;vec2 q=u*2.-1.;if(rnd&&length(q)>1.)discard;
        // the picture lies on the phosphor, under a thick plate of glass: it shifts a little as the head moves
        vec3 vt=refract(-V,N,.66);vec2 sh=crt?vec2(vt.x,vt.y+.22*0.)/max(.4,-vt.z)*vec2(.020,.026):vec2(0.);vec2 x=clamp(u+sh*.9,0.,1.);vec3 c;
        if(crt){vec3 a=texture2D(tA,x).rgb,b=texture2D(tB,x).rgb,d=texture2D(tD,x).rgb,a1=texture2D(tA,x,3.).rgb,b1=texture2D(tB,x,3.).rgb,d1=texture2D(tD,x,3.).rgb,h=s<.5?a1:s<1.5?b1:d1;c=s<.5?a:s<1.5?b:d;if(abs(s-uM)<.1){c=texture2D(tM,x).rgb*1.05;h=vec3(0.);}
          // the gunner's tube: the strokes stand on the picture in a thin dark edge of their own
          if(abs(s-uS)<.1){float l=hx(texture2D(tS,x).rgb);l=1.-exp(-l*uG);l=pow(l,.66);l=l*l*(1.6-.6*l);l+=(hs(gl_FragCoord.xy+uN)-.5)*(.018+.05*l);l*=1.-.30*dot(q,q)*.5;l*=mix(.16,1.,smoothstep(.745,.735,abs(q.y)));l*=1.-.80*clamp(hx(h)*3.2,0.,1.);c+=max(l,0.)*mix(vec3(.07,.52,.22),vec3(.50,1.,.64),l*l)*.80;}
          c+=h*.16; // light spreads in the glass of the tube
          vec2 z=abs(q);float e=length(max(z-vec2(.90,.88),0.)/vec2(.10,.12));c*=1.-smoothstep(.86,1.,e);c+=vec3(.0014,.0034,.0024)*uP;c*=(.62+.62*uP)*(1.-.12*dot(q,q));
          // the frame stands over the tube: its edge lies on the glass as a soft shadow
          c*=.45+.55*smoothstep(0.,.055,1.-max(z.x,z.y));}
        else if(rnd){float r=length(q);c=texture2D(tX,w).rgb+texture2D(tX,w,2.6).rgb*.20;c+=vec3(.0010,.0036,.0022)*uP;c*=(1.-smoothstep(.95,1.,r))*(.62+.62*uP)*(.35+.65*smoothstep(1.,.84,r));}
        else{ // caps: a printed film behind frosted plastic, two grains of wheat behind the film
          bool pn=s<4.5,num=s>6.5;vec2 k=pn?fract(u*vec2(5.,2.)):u,z=min(k,1.-k)*(pn?vec2(40.4,25.):num?vec2(25.2,8.4):vec2(56.,15.5));c=texture2D(tX,w).rgb;vec3 h=texture2D(tX,w,3.4).rgb;
          float e=min(z.x,z.y),lamp=exp(-dot((k-vec2(.27,.5))*vec2(3.2,1.7),(k-vec2(.27,.5))*vec2(3.2,1.7)))+exp(-dot((k-vec2(.73,.5))*vec2(3.2,1.7),(k-vec2(.73,.5))*vec2(3.2,1.7)));
          if(num){c=(c*1.5+h*.35)*(.55+.75*uP);}else{c=c*(.50+.75*lamp)*(.55+1.05*uP)+h*(pn?.30:.05)*uP;
          // the cap is a cushion with a broad chamfer
          vec2 bv=(k-.5)*2.;vec2 ed=smoothstep(vec2(2.6),vec2(.2),z)*sign(bv);N=normalize(N+vec3(bv*.05+ed*.55,0.));float up=clamp(ed.y,0.,1.),lo=clamp(-ed.y,0.,1.);c*=1.-.45*max(abs(ed.x),lo)+.25*up;c+=((uL+uR)*.020+vec3(.004,.006,.005)*uP)*(1.+2.2*up);c*=smoothstep(.0,.35,e);}}
        // the glass itself: city, posts and roof in it, stronger at a flat angle; finger marks and hair scratches answer only near a light
        vec3 G=texture2D(tG,p.xy*2.85+.4).rgb;float nv=max(dot(N,V),0.),f=.045+.955*pow(1.-nv,5.);vec3 R=reflect(-V,N),m0=city(p,R,.04),m1=city(p,R,.45);float gr=crt||rnd?1.:.30;
        c+=(m0*f+m1*(G.b*.030+smoothstep(.35,.9,G.g)*.10))*gr*1.1;
        c+=(uF*.10+uSl*.08)*(G.b*.25+smoothstep(.4,.9,G.g)*.5+.02);
        gl_FragColor=vec4(c*1.10,1.);}`}));
  // ---------- glass over the dials ----------
  const dg=new T.BufferGeometry();{const a=[],b=[],ix=[],nn=[];h.gls.forEach((g_,i)=>{const c=V(...g_.c),x=V(...g_.x),y=V(...g_.y),n=x.clone().cross(y).normalize();for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=c.clone().addScaledVector(x,u).addScaledVector(y,v);a.push(q.x,q.y,q.z);b.push(u,v,i);nn.push(n.x,n.y,n.z);}ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);});dg.setAttribute('position',new T.Float32BufferAttribute(a,3));dg.setAttribute('gu',new T.Float32BufferAttribute(b,3));dg.setAttribute('sn',new T.Float32BufferAttribute(nn,3));dg.setIndex(ix);}
  const lids=new T.Mesh(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{...L3,...LIVE,tG:{value:tg}},vertexShader:`attribute vec3 gu,sn;varying vec3 u,n,p;${VCAB}void main(){u=gu;n=sn;p=position;${VSET}vWp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${NEAR}}`,
    fragmentShader:`uniform sampler2D tG;varying vec3 u,n,p;${CAB}
      void main(){float r=length(u.xy),w=fwidth(r);float ed=1.-smoothstep(1.-w,1.,r);if(ed<=0.)discard;vec3 V=normalize(transpose(vM)*(cameraPosition-vWp)),n0=normalize(n);
        // a shallow lens that catches the side windows, each one set a hair differently in its ring, with a ground edge
        float bv=smoothstep(.90,.97,r);vec3 N=normalize(n0+vec3(sin(u.z*2.3)*.035+u.x*(.36+bv*.40),cos(u.z*3.1)*.030+u.y*(.36+bv*.40),0.));float nv=max(dot(N,V),0.),f=.07+.93*pow(1.-nv,5.);vec3 R=reflect(-V,N),G=texture2D(tG,p.xy*2.85+u.z*.37).rgb;
        vec3 m0=city(p,R,.03),m1=city(p,R,.40);float sc=smoothstep(.35,.9,G.g);vec2 a=u.xy-vec2(-.86,1.30),b=u.xy-vec2(.86,1.30);
        // hair scratches run round the lamp's reflection and nowhere else
        float la=uP*(exp(-dot(a,a)*3.2)+exp(-dot(b,b)*3.2));vec3 c=(m0*f+m1*(G.b*.035+sc*.12))*1.15+vec3(.46,1.,.74)*la*(sc*.55+G.b*.05+bv*.20)+(uF*.12+uSl*.10)*(G.b*.3+sc*.6+bv*.2);
        float d=smoothstep(.80,1.,r)*(.10+.35*G.b)+G.b*.035;c+=(uL+uR)*d*.030;gl_FragColor=vec4(c,d*.5+f*.6)*ed;}`}));lids.renderOrder=-98;g.add(lids);
  scr.renderOrder=-99;g.add(scr);
  // ---------- the panes: three flat plates with water, scratches, cracks and the town sliding over them ----------
  const gp=[],gu=[],gi=[];{const q=(a,b,c,d,id,w,hh)=>{const o=gp.length/3;gp.push(...a,...b,...c,...d);gu.push(-w,0,id,w,0,id,w,hh,id,-w,hh,id);gi.push(o,o+1,o+2,o,o+2,o+3);};q([-1.0,-.30,-.99],[1.0,-.30,-.99],[.80,.75,-.74],[-.80,.75,-.74],0,.9,1.08);for(const s of [-1,1])q([s*.868,-.30,-.99],[s*.86,-.30,.35],[s*.69,.70,.35],[s*.68,.70,-.735],s,.62,1.02);}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(gp,3));gg.setAttribute('gu',new T.Float32BufferAttribute(gu,3));gg.setIndex(gi);
  const gm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{...L3,...LIVE,tG:{value:tg},t:time,dm:dmg,go:{value:0},vl:{value:0}},vertexShader:`attribute vec3 gu;varying vec3 u,p;${VCAB}void main(){u=gu;p=position;${VSET}vWp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${NEAR}}`,
    fragmentShader:`uniform float t,dm,go,vl;uniform sampler2D tG;varying vec3 u,p;${CAB}
      vec4 hs(vec2 q){vec4 a=fract(vec4(q.xyxy)*vec4(.1031,.1030,.0973,.1099));a+=dot(a,a.wzxy+33.33);return fract((a.xxyz+a.yzzw)*a.zywx);}
      float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(vec2(i,3.)).x,hs(vec2(i+1.,3.)).x,f);}
      // a bead is a tiny lens: the bright street sits upside down in its lower half
      vec4 bead(vec2 q,float c,float dens,float sz){vec2 i=floor(q/c),f=fract(q/c)-.5;vec4 r=hs(i);if(r.x>dens)return vec4(0.);vec2 d=f-(r.yz-.5)*.6;d.x*=1.12;float R=sz*(.35+.65*r.w),l=length(d)/R;if(l>1.)return vec4(0.);float e=1.-smoothstep(.78,1.,l);vec2 k=d/R;float lo=smoothstep(.15,-.85,k.y);return vec4(lo,k.x,smoothstep(.38,.0,length(k-vec2(-.30,.42)))*r.w,e);}
      void main(){float sd=u.z;vec2 q=u.xy;vec3 A=sd<-.5?uL:sd>.5?uR:mix(uL,uR,smoothstep(-.55,.55,q.x));float x=abs(sd)<.5?abs(p.x/p.z):9.;vec3 o=vec3(0.);float al=0.;
        // the town in the pane: slow broad bands that travel with the aircraft, strongest towards the posts
        float ed=abs(sd)<.5?smoothstep(.35,1.05,x):.8;vec3 V=normalize(transpose(vM)*(cameraPosition-vWp)),pn=normalize(sd<-.5?vec3(1.,.18,0.):sd>.5?vec3(-1.,.18,0.):vec3(0.,.24,1.)),G=texture2D(tG,q*1.9).rgb;float nv=abs(dot(pn,V)),fz=.035+.75*pow(1.-nv,4.);vec3 R=reflect(-V,pn);
        // seen in the inner face: the far side of the street, and the glow it leaves on dust and hair scratches
        vec3 m1=min(cityProbe(vM*R,uPl*.10),vec3(9.));o+=m1*fz*(.30+.70*ed)*smoothstep(-.25,.10,R.y);o+=(A*.05+uF*.10+uSl*.12)*(G.b*G.b*.22+smoothstep(.55,1.,G.g)*.20)*(.25+.75*ed);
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
  for(const m of [room,scr,lids,glass,vis.mesh,kit.mesh,kit.lens]){m.layers.set(8);m.frustumCulled=false;}
  for(const m of [room,kit.mesh]){const a=m.material,s=a.vertexShader,k=new T.ShaderMaterial({defines:{...a.defines},uniforms:a.uniforms,vertexShader:s.replace('gl_Position=projectionMatrix*modelViewMatrix*',(m===room?'q.xyz':'p')+'-=normalize(n)*.005;gl_Position=projectionMatrix*modelViewMatrix*'),fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'}),o=new T.Mesh(m.geometry,k);o.name='kit mask';o.layers.set(LAYER);o.frustumCulled=false;o.renderOrder=m.renderOrder;m.parent.add(o);}
  // our own shadow stays on the street while the hull is out of the picture: the mesh answers only when the shadow map asks
  {const b=H.body,L=b.layers,t0=L.test.bind(L);L.test=l=>inside?!!(window.G3&&window.G3.moon.shadow.map&&ren.getRenderTarget()===window.G3.moon.shadow.map):t0(l);}
  // ---------- light: what the street throws in from either side, read from the same map that lights the walls ----------
  const lw=1024,lf=await lightBytes(ren,lw,U.lf),lh=U.lfs.value.y>0&&U.lfh.value?await lightBytes(ren,lw,U.lfh):null,SIZE=1/U.lfs.value.x;const wash=(o,sx,sz,e)=>{let r=0,gg_=0,b=0;for(let i=0;i<3;i++){const d=6+i*8,x=cl(((S.p.x+sx*d)/SIZE+.5)*lw|0,0,lw-1),z=cl(((S.p.z+sz*d)/SIZE+.5)*lw|0,0,lw-1),k=(z*lw+x)*4,f=1/(1+i*.35);r+=lf[k]*f;gg_+=lf[k+1]*f;b+=lf[k+2]*f;if(lh){const w=Math.exp(-Math.abs(S.p.y-lh[k+3]/255*64)/13)*.55*f;r+=lh[k]*w;gg_+=lh[k+1]*w;b+=lh[k+2]*w;}}
    const hf=Math.exp(-Math.max(S.p.y-6,0)/34)/255*.92;r*=hf;gg_*=hf;b*=hf;const l=(r*.3+gg_*.5+b*.2),q=v=>(l+(v-l)*1.35);const X=Math.max(0,q(r))+.115,Y=Math.max(0,q(gg_))+.125,Z=Math.max(0,q(b))+.185;o.x+=(X-o.x)*e;o.y+=(Y-o.y)*e;o.z+=(Z-o.z)*e;};
  // screens as lamps: the colour each one throws; the searchlight that has found you
  const TI=[[.20,.62,.34],[.16,.80,.36],[.30,.85,.46]],sl0=V();let slk=0;
  const live=(dt,G)=>{for(let i=0;i<3;i++){const a=TI[pan.page[i]],f=i===0?1.5:1;uSc[i].set(a[0]*f,a[1]*f,a[2]*f);}const al=st.msl||st.aimed?(Math.sin(tt*25)>0?1:.35):0;uSc[3].set(.10+al*1.4,.50-al*.4,.22-al*.15);
    slk+=((G.lit?1:0)-slk)*(1-Math.exp(-14*dt));if(slk>.01){let b=null,q=1e9;for(const e of G.foes)if(e.k==='lamp'&&e.hp>0&&e.d<q){q=e.d;b=e;}if(b)sl0.copy(b.p);d1.copy(sl0).sub(eye).normalize();qa.copy(pq).invert();uSd.value.copy(d1.applyQuaternion(qa));uSl.value.set(2.6,2.7,2.5).multiplyScalar(slk);}else uSl.value.set(0,0,0);
    for(const v of NS)v.w=v.y=0;for(const q of NW){const E=B[q.n].elements,v=NS[q.g],a=NA[q.n]||0;if(q.i===0){v.x=a;v.y=q.l;}else{v.z=a;v.w=q.l;}}},NA=[];
  // ---------- small motions ----------
  const m4=new T.Matrix4(),turnPart=(name,th,par,tx=0,ty=0,tz=0)=>{const i=PN[name],p=h.parts[i];if(i===undefined)return;NA[i]=-th;const[ax,ay,az]=p.a,c=Math.cos(th),s=Math.sin(th),k=1-c,[x,y,z]=p.p,e=B[i].elements;e[0]=c+ax*ax*k;e[4]=ax*ay*k-az*s;e[8]=ax*az*k+ay*s;e[1]=ay*ax*k+az*s;e[5]=c+ay*ay*k;e[9]=ay*az*k-ax*s;e[2]=az*ax*k-ay*s;e[6]=az*ay*k+ax*s;e[10]=c+az*az*k;e[12]=x+tx-e[0]*x-e[4]*y-e[8]*z;e[13]=y+ty-e[1]*x-e[5]*y-e[9]*z;e[14]=z+tz-e[2]*x-e[6]*y-e[10]*z;if(par)B[i].premultiply(B[PN[par]]);};
  const eul=new T.Euler(),qa=new T.Quaternion(),qb=new T.Quaternion(),pb=h.parts[PN.ball];const nz=(t,s)=>Math.sin(t*23.1+s)*.5+Math.sin(t*37.7+s*2.3)*.32+Math.sin(t*61.3+s*4.1)*.18;const N={};const ease=(n,v,e)=>N[n]=(N[n]===undefined?v:N[n]+(v-N[n])*e);
  const ndl=(n,v,e,a=0)=>turnPart(n,(135-270*cl(ease(n,v,e)+a,-.02,1.04))*RAD);
  let slp=0,k01=0,don=0,v0=0,kx=0,kv=0,rx_=0,rv=0,yx=0,yv=0,gh0=0,c0=1,w0=1,sel0=null,hp0_=1,tvT=0,chT=0,warnA=0,k=0,inside=false,night=0,tt=0,armed=1,cover=0,hx=0,hy=0,hr=0,hyaw=0,hp0=0,py=0,pvy=0,vy0=0,chx=0,chv=0,chy=0,chw=0,go=0,lastHp=100,hit=0,shotT=9,lum=1,safeT=0,spin=0,aim0=null,lampK=1;st.lampOn=true;st.ack=false;const flash=V(),sideL=V(),sideR=V(),fd=V(),eye=V(),d1=V(),pq=new T.Quaternion(),cq=new T.Quaternion(),cp=V(),up=V(0,1,0);
  st.sight={kind:'none',name:'',d:0,x:1,hp:1};
  // ---------- the gunner's picture ----------
  const sc=new T.PerspectiveCamera(8,288/256,1,700),sp=V(),sl=V(),wr=V();let sT=0,near=1,shown=0;const off=[];st.sightCalls=0;
  function sight(dt,idle){const s=st.sight,e=st.sel,m=st.mark,W=window.G3;let kind='none',size=9;if(st.hoist&&m){kind='hoist';wr.set(m.x,(m.y||0)+.5,m.z);size=17;}else if(e&&!e.gone&&e.hp>0){kind='foe';wr.copy(e.p);if(e.k!=='heli')wr.y+=1.2;size=(e.size||9)*1.7;}else if(m){kind='way';wr.set(m.x,(m.y||0)+3,m.z);size=34;}else{wr.set(S.p.x-Math.sin(S.yaw)*200,8,S.p.z-Math.cos(S.yaw)*200);size=70;}
    const d=wr.distanceTo(S.p);if(kind!==s.kind||sl.distanceToSquared(wr)>900)sl.copy(wr);else sl.lerp(wr,1-Math.exp(-dt*14));s.kind=kind;s.d=Math.round(d);if(kind==='foe'){s.name=(e.name||{heli:'GUNSHIP',truck:'GUN TRUCK',van:'VAN',lamp:'SEARCHLIGHT',light:'LIGHT HELO',armour:'ARMOUR',part:'WEAK POINT',boss:'KUROTATSU'}[e.k]||'TARGET').toUpperCase();s.hp=e.hp/e.max;}else s.name=kind==='hoist'?'HOIST':kind==='way'?(st.title||'NEXT POINT'):'NO TARGET';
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
  const tape=()=>({x:0,v:0}),tS_=tape(),tH_=tape(),run=(o,to,dt)=>{const q=Math.min(dt,.05);o.v+=((to-o.x)*90-o.v*14)*q;o.x+=o.v*q;if(Math.abs(to-o.x)>400){o.x=to;o.v=0;}return o.x;};let mz=0;
  function symbols(cam,dt,tv){const v=vis,G=st.G,lu=kit.lu,R=216;v.k=document.body.classList.contains('touch')?1.42:1;v.begin(cam.aspect);v.gc.set(lu.gc.value.x,lu.gc.value.y,lu.gc.value.z,cam.aspect);v.free(true);rounds(cam,dt,G,room01>.5?14:4);
    if(mz>0&&room01<.5){const m=kit.muzzle,f=360/tv/-m.z,x=m.x*f,y=-m.y*f;mz-=dt;v.rgb(5,2.6,.8,1);v.disc(x,y,34+Math.random()*22);v.rgb(2.2,.9,.2,.8);v.disc(x,y-8,96);for(let i=0;i<5;i++){const a=-1.57+(i-2)*.62+Math.random()*.3,l=40+Math.random()*46;v.rgb(6,2.6,.6,1);v.line(x,y,x+Math.cos(a)*l,y+Math.sin(a)*l,3.4);}}v.free(false);
    // the open view is clean: the words of the page (kneeboard, arms, mission) serve it, the same as from outside
    if(room01<.5){v.free(true);for(const q of PX){if(q.t<=0)continue;q.t-=dt;q.vy+=900*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;v.rgb(7*q.t*2,2.4*q.t*2,.5,Math.min(1,q.t*4));v.line(q.x,q.y,q.x-q.vx*.018,q.y-q.vy*.018,2);}v.free(false);v.end();return;}
    const wd=Math.min(146,v.W-64),X=v.W<250?0:lu.gc.value.x*360,Y=-lu.gc.value.y*360;
    // heading along the top of the glass
    const hy=Y-158,hw=96,hd=st.hdg;for(let a=Math.ceil((hd-28)/5)*5;a<=hd+28;a+=5){const x=X+(a-hd)/28*hw,q=((a%360)+360)%360;v.ink(0,.75);v.line(x,hy,x,hy-(q%10?5:9),1.6);if(q%30===0&&Math.abs(x-X)>20)v.text(CARD[q/30],x,hy-19,16,.5);}v.ink(0);v.tri(X,hy+8,5,0,1.6);v.num(hd%360,X,hy-20,19,.5,3);
    const m=st.mark;let mb=0;if(m){mb=Math.atan2(-(m.x-S.p.x),-(m.z-S.p.z));mb=Math.atan2(Math.sin(S.yaw-mb),Math.cos(S.yaw-mb));v.ink(1);v.tri(X+cl(mb/RAD/28,-1,1)*hw,hy+9,7,Math.PI,2.6);}
    // the horizon, true to the world outside
    eul.setFromQuaternion(cam.quaternion,'YXZ');const f=360/tv,h0=Math.tan(eul.x)*f,cr=Math.cos(eul.z),sr=Math.sin(eul.z),hz=(x0,x1)=>v.line(x0*cr+h0*sr,h0*cr-x0*sr,x1*cr+h0*sr,h0*cr-x1*sr,1.6);v.ink(0,.5);hz(-118,-70);hz(70,118);
    // speed in knots on the left, height in feet on the right: running tapes with a window
    for(let s_=-1;s_<2;s_+=2){const L=s_<0,val=L?run(tS_,st.kmh*KT,dt):run(tH_,S.p.y*FT,dt),st_=L?5:20,px=L?2.3:.72,md=L?4:5,x=X+s_*wd,n=Math.round(val/st_);for(let i=n-6;i<=n+6;i++){if(i<0)continue;const y=Y+(val-i*st_)*px;if(Math.abs(y-Y)>66||Math.abs(y-Y)<13)continue;v.ink(0,.8*(1-Math.abs(y-Y)/90));v.line(x,y,x+s_*(i%md?6:11),y,1.6);if(i%md===0&&wd>140)v.num(i*st_,x+s_*15,y+1,13,L?1:0);}
      v.ink(0,.7);v.line(x,Y-66,x,Y-13,1.4);v.line(x,Y+13,x,Y+66,1.4);v.ink(!L&&st.gnd<5&&S.vy<-3&&tt*8%2<1?0:3);v.num(val,x+s_*(L?-6:-6)+(L?-2:2),Y+1,24,L?1:0);}
    for(let i=0;i<4;i++){v.ink(0,i<st.gear?1:.3);v.line(X-wd-40+i*13,Y+82,X-wd-31+i*13,Y+82,i<st.gear?5:1.6);}{const q=cl(S.vy/12,-1,1)*52;v.ink(3,.9);if(Math.abs(q)>3)v.line(X+wd-5,Y,X+wd-5,Y-q,3);v.tri(X+wd-9,Y-q,4,Math.PI/2,1.8);}
    // what is in hand, at the foot of the glass
    {const w=st.w,c=w.count===Infinity;v.ink(0);if(st.rearm>0){if(tt*3%2<1.3)v.text('REARM AT HOME',X,Y+152,17,.5);}else if(!st.armed)v.text('SAFE',X,Y+152,18,.5);else if(st.over){if(tt*7%2<1.2)v.text('TOO HOT',X,Y+152,18,.5);}else{v.text(w.short,X-(c?0:7),Y+152,17,c?.5:1);if(!c)v.num(w.count,X+3,Y+152,19,0);}const b=w.kind==='gun'?st.heat:w.kind==='hell'?st.lock:c?1:w.count/(w.full||1);v.ink(0,.35);v.line(X-30,Y+167,X+30,Y+167,1.4);v.ink(0,1);v.line(X-30,Y+167,X-30+60*cl(b,0,1),Y+167,4);}
    // the next place: a diamond on it, or a double chevron on the rim of the glass that says which way to turn
    if(m){proj(cam,m.x,(m.y||0)+2.6,m.z);const q=Math.hypot(sx-X,sy-Y);if(!back&&q<R*.84){const s=10+1.5*Math.sin(tt*5);v.ink(1);v.line(sx,sy-s,sx+s,sy,2.4);v.line(sx+s,sy,sx,sy+s,2.4);v.line(sx,sy+s,sx-s,sy,2.4);v.line(sx-s,sy,sx,sy-s,2.4);v.num(m.d||0,sx,sy+23,15,.5);}
      else{const a=back?(pr.x>0?0:Math.PI):Math.atan2(sy-Y,sx-X),c=Math.cos(a),s=Math.sin(a);v.free(true);for(let i=0;i<2;i++){const r=R*1.05-i*12+3*Math.sin(tt*6),x=X+c*r,y=Y+s*r;v.ink(1,1-i*.35);v.line(x-c*9+s*13,y-s*9-c*13,x,y,3);v.line(x,y,x-c*9-s*13,y-s*9+c*13,3);}v.num(m.d||0,X+c*(R*1.05+34),Y+s*(R*1.05+24),17,.5);v.free(false);}}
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
  const FC=[{n:'speed'}],pick=(e,g0=1)=>{hitc.c=null;const nx=e.clientX/innerWidth*2-1,ny=1-e.clientY/innerHeight*2;if(S.seat===1){const tv=Math.tan(view0.fov*Math.PI/360),x=nx*360*view0.aspect,y=-ny*360;if(Math.abs(x+165)<34&&Math.abs(y-45)<56){hitc.c=FC[0];hitc.u=x<-165?-1:1;hitc.v=0;return hitc;}return null;}im.copy(g.matrixWorld).invert();const cam=view0;o0.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(im);dr.set(nx,ny,.5).unproject(cam).applyMatrix4(im).sub(o0);let bt=1e9;for(const c of C){const q=dr.dot(c.n3);if(Math.abs(q)<1e-6)continue;const t=((c.c.x-o0.x)*c.n3.x+(c.c.y-o0.y)*c.n3.y+(c.c.z-o0.z)*c.n3.z)/q;if(t<=0||t>=bt)continue;const x=o0.x+dr.x*t-c.c.x,y=o0.y+dr.y*t-c.c.y,z=o0.z+dr.z*t-c.c.z,u=(x*c.x.x+y*c.x.y+z*c.x.z)/c.x.lengthSq(),v=(x*c.y.x+y*c.y.y+z*c.y.z)/c.y.lengthSq();if(Math.abs(u)<=g0&&Math.abs(v)<=g0){bt=t;hitc.c=c;hitc.u=cl(u,-1,1);hitc.v=cl(v,-1,1);}}return hitc;};
  const open=e=>inside&&!bl&&k>.95&&!S.hold&&e.target&&(e.target.closest?!!e.target.closest('#c,#tc,#sz'):true)&&!(e.target.classList&&e.target.classList.contains('tb'));
  addEventListener('pointerdown',e=>{if(e.button||!open(e))return;const t=pick(e,e.pointerType==='mouse'?1:1.12);if(!t.c)return;e.stopPropagation();e.preventDefault();act(t.c.n,t.u,t.v);},true);
  addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const on=open(e)&&!e.buttons&&!!pick(e).c;document.body.classList.toggle('pitc',on);});
  addEventListener('keydown',e=>{if(e.repeat||!inside||S.hold||e.target.tagName==='INPUT')return;const n={KeyV:'swap',KeyH:'zoom',KeyB:'arm',KeyL:'lamp',KeyN:'light'}[e.code];if(n)act(n);});
  // ---------- one frame ----------
  let seat=0,room01=0;try{seat=cl(+(localStorage.getItem('onit-view2')||0)|0,0,2);}catch(e){}if(window.__shot||window.__bot)seat=window.__seat||0;
  Object.defineProperty(S,'seat',{get:()=>seat,set:v=>{seat=v;}});Object.defineProperty(S,'cockpit',{configurable:true,get:()=>seat===2,set:v=>{seat=v?2:seat===2?0:seat;}});
  const cycle=()=>{seat=(seat+1)%3;click();try{localStorage.setItem('onit-view2',seat);}catch(e){}return seat;};
  // while the picture looks down past the hook the room and the visor are out of the way; the seat itself goes on living
  let bl=false;const blind=on=>{if(on===bl)return;bl=on;const B=document.body.classList;vis.mesh.visible=inside&&!on;g.visible=inside&&!on&&room01>.02;B.toggle('fp',inside&&!on);B.toggle('pit',g.visible);if(on)B.remove('pitc');};
  function enter(on){inside=on;vis.mesh.visible=on&&!bl;document.body.classList.toggle('fp',on&&!bl);if(on){night=.15;don=0;lastHp=st.G?st.G.hp:100;st.read(st.G,0);pan.all();}else{g.visible=kg.visible=kit.lens.visible=false;document.body.classList.remove('pitc','pit');st.armed=true;if(sp0)sp0.intensity=900;H.body.visible=true;}}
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
    const now=k>.42;if(now!==inside)enter(now);if(!now)return false;H.body.visible=true;const pit_=room01>.02&&!bl;if(g.visible!==pit_){g.visible=pit_;document.body.classList.toggle('pit',pit_);}k01=cl((k-.5)*2,0,1)*(1-rm);kg.visible=false;kit.lens.visible=false;cam.updateMatrixWorld();g.updateMatrixWorld();
    // ---- light ----
    night+=(1-night)*e(1.1);const fz=Math.random()<.03&&st.hp<30?.4:1;uP.value=lum*night*fz*(.92+.08*q)*.96;const cy=Math.cos(S.yaw),sy_=Math.sin(S.yaw);wash(sideL,-cy,sy_,e(9));wash(sideR,cy,-sy_,e(9));uL.copy(sideL);uR.copy(sideR);wash(uB_,0,0,e(9));live(dt,G);
    flash.multiplyScalar(Math.exp(-26*dt));fd.set(0,.15,-.4);if(U.fln.value)for(let i=0;i<4;i++){const f=U.fl.value[i],w=U.flc.value[i];if(w.x+w.y<=0)continue;d1.set(f.x-eye.x,f.y-eye.y,f.z-eye.z);const r2=d1.lengthSq(),a=.55/(1+r2*f.w*.6);if(a<.002)continue;qa.copy(pq).invert();d1.applyQuaternion(qa).multiplyScalar(1/Math.sqrt(r2+.1));flash.x=Math.max(flash.x,w.x*a);flash.y=Math.max(flash.y,w.y*a);flash.z=Math.max(flash.z,w.z*a);fd.addScaledVector(d1,a*w.x);}
    if(I.fire&&st.armed&&!st.over)shotT=0;else shotT+=dt;uF.copy(flash).multiplyScalar(.34);uF.x=Math.min(uF.x,3);uF.y=Math.min(uF.y,1.9);uF.z=Math.min(uF.z,1.2);uFd.copy(fd).normalize();
    if(st.hp<lastHp-2.5){hit=1;sparks();st.ack=false;const q=Math.min(1,(lastHp-st.hp)/14),sd=Math.random()<.5?-1:1;kv+=.55*q;rv+=sd*.9*q;yv+=-sd*.5*q;kit.jolt(sd*.35*q,-.45*q);}lastHp=st.hp;hit*=Math.exp(-3*dt);const al=st.hp<30?Math.max(0,Math.sin(tt*6))*.10:0;room.material.uniforms.uW.value.set(al+hit*.5,al*.05+hit*.12,0);dmg.value+=(cl((78-st.hp)/70,0,1)-dmg.value)*e(9);go+=st.kmh/3.6*dt*.25+yr*dt*6;gm.uniforms.go.value=go%4000;gm.uniforms.vl.value=sp01;
    // ---- controls and needles ----
    const T1=cl(u.thr,-1,1),cx=ease('cx',u.turn,e(9)),cz=ease('cz',T1,e(7)),lf=ease('lf',u.lift,e(7));eul.set(-cz*.040-.012*nz(tt*.2,4),0,cx*.050,'XYZ');qa.setFromEuler(eul);{const i=PN.cyclic,p=h.parts[i].p,E=B[i].makeRotationFromQuaternion(qa).elements;d1.set(p[0],p[1],p[2]).applyQuaternion(qa);E[12]=p[0]-d1.x;E[13]=p[1]-d1.y;E[14]=p[2]-d1.z;}
    turnPart('trigger',shotT<.1?-.10:0,'cyclic',0,0,shotT<.1?.003:0);turnPart('coll',lf*.046+.004*nz(tt*.23,2),null);turnPart('throttle',ease('th',S.dash*.7+T1*.2,e(6)),'coll');
    cover=ease('cv',st.armed?1:0,e(14));turnPart('guard',(1-cover)*1.75);turnPart('arm',st.armed?-.25:.55);turnPart('lamp',st.lampOn?0:.75);turnPart('swap',-ease('sw',pan.page[0]*1.05,e(16)));turnPart('light',-ease('li',spin*1.05,e(16)));turnPart('zoom',0);
    // charm: a pendulum in a moving room
    const ax=-yr*S.v*.05-S.vx*.3,hd=Math.min(dt,.03);chv+=((-Math.sin(chx+rol)*60+cl(ax,-9,9)*3)-chv*1.4)*hd;chx=cl(chx+chv*hd,-1.1,1.1);turnPart('charm',chx);
    // the slip ball lies to the side the aircraft is pushed to; the bank pointer hangs with the ball behind it
    turnPart('slip',cl(slp=slp+(cl(S.vx*.035+yr*.10,-1,1)-slp)*e(4),-1,1)*.20);turnPart('bank',-S.roll);
    const e6=e(6),tq=.60+.16*T1+.14*u.lift+.10*S.dash-.05*Math.sin(tt*.7);ndl('speed',st.kmh*KT/200,e6);ndl('gear',STEPS[st.gear]*3.6*KT/200,e(12));ndl('alt2',altK(S.p.y*FT),e6);ndl('tq1',tq*.83,e(3),nz(tt*.3,1)*.004);ndl('tq2',tq*.80,e(2.6),nz(tt*.3,5)*.004);ndl('hull',st.hp/100,e(5),st.hp<40?nz(tt,3)*.01:0);ndl('nr',.845+.02*Math.sin(tt*.4)-(st.hp<20?.12:0),e6);{const w=17*60+41+tt/60;turnPart('hr',-w/720*6.28319);turnPart('mn',-w/60*6.28319);}
    {const i=PN.ball;d1.set(...[0,0,0]);const E=B[i];qb.setFromAxisAngle(d1.set(pb.a[0],pb.a[1],pb.a[2]),-S.roll);qa.setFromAxisAngle(o0.set(Math.cos(24*RAD),0,-Math.sin(24*RAD)),cl(S.pitch*1.3,-.7,.7));qb.multiply(qa);E.makeRotationFromQuaternion(qb);d1.set(pb.p[0],pb.p[1],pb.p[2]);o0.copy(d1).applyQuaternion(qb);E.elements[12]=d1.x-o0.x;E.elements[13]=d1.y-o0.y;E.elements[14]=d1.z-o0.z;}
    if(sp0){const w=st.lampOn?1:0;lampK+=(w-lampK)*e(12);sp0.intensity=900*lampK;}
    // safe means safe; but a beginner who holds the trigger gets the switch thrown for him
    if(!st.armed&&(I.fire||I.rkt||I.hf||I.nl||I.fw)){if(safeT===0)snd('dry');safeT+=dt;I.fire=I.rkt=I.hf=I.nl=I.fw=0;if(safeT>.7){st.armed=true;click();}}else if(st.armed)safeT=0;
    if(st.aimed!==aim0){aim0=st.aimed;if(aim0&&aim0.volley)snd('alarm');}
    if(st.hoist&&!shown){shown=1;pan.show(2);}else if(!st.hoist&&shown){shown=0;pan.show(0);}
    // what just happened: rounds out, hits, kills, an empty rack
    const sg_=st.sight,open_=rm<.5;if(G.gh!==undefined?G.gh>gh0+.012:shotT===0&&tbT>.09){mz=.045;kit.shot();kit.belt=(kit.belt||0)+.0098;kv+=.052;rv+=(Math.random()-.5)*.10;yv+=(Math.random()-.5)*.05;}gh0=G.gh||0;
    if(st.wp===w0&&st.wp>1&&st.w.count<c0){const sd=st.w.count%2?1:-1,q=st.wp===3?1.5:1;kv+=.16*q;rv+=sd*.26*q;kit.jolt(-sd*.10*q,.10*q);}if(st.wp!==w0){kit.jolt(.05,-.10);snd('thump');}w0=st.wp;c0=st.w.count;
    if(st.sel&&st.sel===sel0&&st.sel.hp<hp0_-.5){sg_.hit=1;}if(sel0&&sel0.hp<=0&&hp0_>0){sg_.kill=1.3;tvT=1.5;}sel0=st.sel&&st.sel.hp>0?st.sel:null;hp0_=sel0?sel0.hp:0;sg_.hit=Math.max(0,(sg_.hit||0)-dt*5);sg_.kill=Math.max(0,(sg_.kill||0)-dt);
    if(st.empty(dt,window.__bot||I.bot)){snd('dry');pan.all();}chart.home=st.rearm;
    if(sg_.kind==='foe'||sg_.kind==='hoist')tvT=Math.max(tvT,.5);tvT-=dt;const tvOn=tvT>0;sight(dt,open_&&!tvOn);uS.value=pan.sightSlot;uM.value=pan.page.indexOf(0);pan.tick(dt,open_?4|(tvOn?0:1):8);
    const low=window.G3.Q&&(window.G3.Q.tier==='low'||window.G3.Q.L>4);if((chT-=dt)<=0){const q=low?.12:.055;chart.draw(Math.min(.3,q-chT),pan.fade,seat===2);chT=q;}
    // the kit rides with the head's own frame, a little behind it
    const tv2=Math.tan(cam.fov*Math.PI/360),lu=kit.lu;don=Math.min(1,don+dt/.55);warnA+=((st.msl?1:st.aimed&&st.aimed.st==='fire'?.45:0)-warnA)*e(8);
    if(kg.visible){kg.position.copy(cam.position);kg.quaternion.copy(cam.quaternion);kg.updateMatrixWorld();let ax_=0,ay_=0;if(G.aim){pr.copy(G.aim).applyMatrix4(cam.matrixWorldInverse);if(pr.z<-1){ax_=Math.atan2(pr.x,-pr.z);ay_=Math.atan2(pr.y,-pr.z);}}
      kit.un.go.value=go*.6%4000;kit.un.ht.value=st.heat;kit.un.hit.value=Math.max(sg_.hit*.5,sg_.kill>1?1:0);kit.un.tO.value=pan.tx[pan.sightSlot];kit.update(dt,{asp:cam.aspect,tv:tv2,yr,roll:S.roll,acc:py*1.4,vib:nz(tt,7)*vb*900*.10,on:sm(k01),touch:document.body.classList.contains('touch'),tt,tv_:tvOn,aimX:ax_,aimY:ay_});}
    lu.asp.value=cam.aspect;lu.lg.value.set(cl(-yx*.55-yr*.012+nz(tt,3)*vb*.8,-.08,.08),cl(-kx*.7+py*1.5+bth*2+nz(tt,8)*vb*.8,-.06,.06));lu.gc.value.set(lu.lg.value.x*.6,lu.lg.value.y*.6+sm(rm)*.17,.6);lu.sd.value=sm(rm);lu.on.value=sm(cl(don*1.2,0,1));lu.wa.value=warnA*(.55+.45*Math.sin(tt*17));lu.br.value=Math.max(0,Math.sin(tt*1.35))*(.35+.5*cl((55-st.hp)/40,0,1)+.25*warnA);lu.vl.value=sp01;lu.rt.value=.5+.5*Math.sin(tt*41);
    vis.mesh.visible=don>.8&&!bl;symbols(cam,dt,tv2);return true;}
  const api={g,mats:{room,scr,lids,glass},view:viewer,blind,st,pan,act,cycle,kit,chart,rounds:TB,hit:()=>({n:hitc.c&&hitc.c.n,u:hitc.u,v:hitc.v}),ctl:C,scr:h.scr,get k(){return k;},skip(){k=1;room01=seat===2?1:0;}};if(window.G3)window.G3.pit=api;return api;}
