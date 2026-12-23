// The district: streets, blocks, buildings, signs, lamps, cars. Everything repeated is instanced; all facades are one material.
import * as T from 'three';import {ENV,head,relief} from './surface.js';
export const SIZE=1000,SHOP=4.4;
let seed=1989;export const R=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const rr=(a,b)=>a+R()*(b-a),pick=a=>a[Math.floor(R()*a.length)];
// streets: p centre, w carriageway half width, s sidewalk. 0 is the neon avenue.
export const SX=[-392,-300,-205,-118,0,112,196,290,388].map((p,i)=>({p,w:i===4?9:(i%2?3.6:6.4),s:i===4?5:(i%2?1.8:3.2)}));
export const SZ=[-400,-292,-196,-96,14,122,226,322,410].map((p,i)=>({p,w:i%2?4:6.6,s:i%2?2:3.2}));
const load=u=>new Promise((a,e)=>{const i=new Image();i.onload=()=>a(i);i.onerror=()=>e(new Error('asset '+u));i.src=(window.__asset||(p=>p))(u);});
export const loadImage=load;

// ---------- light field: a top-down map of coloured light, splatted by every sign, lamp and shop, that lights all surfaces ----------
const LF=1024;const lf=document.createElement('canvas');lf.width=lf.height=LF;const lg=lf.getContext('2d');lg.fillStyle='#000';lg.fillRect(0,0,LF,LF);lg.globalCompositeOperation='lighter';
export function splat(x,z,r,col,k){const c=new T.Color(col),X=(x/SIZE+.5)*LF,Y=(z/SIZE+.5)*LF,q=r/SIZE*LF,s=`${c.r*255|0},${c.g*255|0},${c.b*255|0}`;const g=lg.createRadialGradient(X,Y,0,X,Y,q);g.addColorStop(0,`rgba(${s},${k})`);g.addColorStop(.35,`rgba(${s},${k*.38})`);g.addColorStop(1,`rgba(${s},0)`);lg.fillStyle=g;lg.fillRect(X-q,Y-q,2*q,2*q);}
const BLACK=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1);BLACK.needsUpdate=true;
// lfs: world to light map scale, height of a light at full alpha, unused. lfh: second map for light up at roof height (signs), alpha = its height / 64 m
export const U={lf:{value:null},lfh:{value:BLACK},lfs:{value:new T.Vector3(1/SIZE,0,0)},time:{value:0},refl:{value:null},reflM:{value:new T.Matrix4()},heli:{value:new T.Vector3(0,40,0)},wet:{value:1},eye:{value:new T.Vector3()},
  fl:{value:[0,1,2,3].map(()=>new T.Vector4(0,0,0,1))},flc:{value:[0,1,2,3].map(()=>new T.Vector3())},fln:{value:0}};   // up to four flashes (fx.js): xyz + falloff, colour, count
// lit(): any material picks up the light field by world position and facing
export function lit(m,o={}){const prev=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{prev&&prev(s,r);s.uniforms.uLF=U.lf;s.uniforms.uLFh=U.lfh;s.uniforms.uLFs=U.lfs;s.uniforms.uFl=U.fl;s.uniforms.uFlc=U.flc;s.uniforms.uFln=U.fln;Object.assign(s.uniforms,ENV);
    s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      #ifdef USE_BATCHING
      q=batchingMatrix*q;
      #endif
      vWp=(modelMatrix*q).xyz;}`);
    s.fragmentShader=head(o)+'#define LFOG\nvarying vec3 vWp;uniform sampler2D uLF;uniform sampler2D uLFh;uniform vec3 uLFs;uniform vec4 uFl[4];uniform vec3 uFlc[4];uniform float uFln;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 wn=inverseTransformDirection(normal,viewMatrix);vec2 q=(vWp.xz+wn.xz*4.5)*uLFs.x+.5;
       vec4 L4=texture2D(uLF,q),L5=texture2D(uLFh,q);vec3 L=L4.rgb;L=mix(vec3(dot(L,vec3(.3,.5,.2))),L,.72);L*=L*1.5+.5;float hf=exp(-max(vWp.y-3.-L4.a*uLFs.y,0.)/(${(o.fall||11).toFixed(1)}+L4.a*uLFs.y*.6));L=L*hf;if(uLFs.y>0.){vec3 B=textureLod(uLF,vWp.xz*uLFs.x+.5,4.2).rgb;float bm=dot(B,vec3(.33));L+=max(mix(vec3(bm),B,1.7),0.)*.75*exp(-max(vWp.y-6.,0.)/26.);}L=L+L5.rgb*L5.rgb*1.6*exp(-abs(vWp.y-L5.a*64.)/13.);
       totalEmissiveRadiance+=diffuseColor.rgb*L*${(o.k||2.6).toFixed(2)};
       if(uFln>0.)for(int i=0;i<4;i++){vec3 d=uFl[i].xyz-vWp;float q2=dot(d,d);totalEmissiveRadiance+=diffuseColor.rgb*uFlc[i]*max(dot(wn,d)/sqrt(q2+.01)*.85+.15,0.)/(1.+q2*uFl[i].w);}
       ${o.spec?`{vec3 V=normalize(cameraPosition-vWp),rd=reflect(-V,wn);float fz=${o.spec.toFixed(2)}*(.05+.95*pow(1.-clamp(dot(V,wn),0.,1.),4.))*(1.-smoothstep(.15,.6,roughnessFactor));
        vec3 a=texture2D(uLF,(vWp.xz+rd.xz*9.)*uLFs.x+.5).rgb,b=texture2D(uLF,(vWp.xz+rd.xz*22.)*uLFs.x+.5).rgb;float up=clamp(rd.y*2.2,0.,1.);float strp=.8+.35*sin(rd.y*7.+vWp.z*.35);
        totalEmissiveRadiance+=(a*1.6+b)*2.6*fz*mix(strp,.25,up)*(uPl>0.?.3:1.);}`:''}}`).replace('#include <opaque_fragment>','if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=vec3(0.);\n#include <opaque_fragment>');   // one bad pixel would spread through the blur passes
  relief(s,o);};const k=m.customProgramCacheKey();m.customProgramCacheKey=()=>'lit'+(o.k||'')+(o.fall||'')+(o.key||'')+k;return m;}

// ---------- the city material ----------
export const LAY=[[14,8,1.5,3.8],[6,6,2.4,3.2],[6,6,2.4,3.3],[6,6,2.3,3.2],[16,12,1.25,3.6],[16,8,1.35,3.8],[8,12,3,3],[12,12,2.3,3.4],[12,12,2.6,3.4],[16,10,1.6,3.6],[1,1,6,6]];
export async function cityMaterial(ren){
  const [C,M,N,Q]=await Promise.all(['color','mask','normal','rooms'].map(n=>load({color:'assets/facade-color.webp',mask:'assets/facade-mask.webp',normal:'assets/facade-normal.webp',rooms:'assets/facade-rooms.webp'}[n])));
  const arr=(img,s,alpha,srgb)=>{const c=document.createElement('canvas');c.width=s;c.height=s*11;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,s,s*11);const d=g.getImageData(0,0,s,s*11).data;
    if(alpha){g.drawImage(alpha,0,0,s,s*11);const a=g.getImageData(0,0,s,s*11).data;for(let i=3;i<d.length;i+=4)d[i]=a[i-3];}
    const t=new T.DataArrayTexture(new Uint8Array(d.buffer),s,s,11);t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
  const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:1});
  const u={tC:{value:arr(C,1024,M,true)},tN:{value:arr(N,512)},tR:{value:arr(Q,512,null,true)},uLay:{value:LAY.map(a=>new T.Vector4(...a))},uT:U.time};
  m.defines={USE_UV:''};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader='attribute vec4 aI;attribute vec4 aT;flat varying vec4 vI;flat varying vec4 vT;flat varying float vB;varying vec3 vF;varying vec3 vLn;\n'+s.vertexShader.replace('#include <uv_vertex>',`
      vI=aI;vT=aT;vLn=normalize(mat3(instanceMatrix)*normal);float bf=floor(aI.z/2.+.01);vB=normal.x>.5?mod(bf,2.):normal.x<-.5?mod(floor(bf/2.),2.):normal.z>.5?mod(floor(bf/4.),2.):normal.z<-.5?mod(floor(bf/8.),2.):0.;vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 lp=position*sc;vF=abs(normal.y)>.5?vec3(lp.xz,-1.):vec3(abs(normal.x)>.5?lp.z*-sign(normal.x):lp.x*sign(normal.z),position.y*sc.y+instanceMatrix[3].y,abs(normal.x)>.5?sc.z:sc.x);`);
    s.fragmentShader=`flat varying vec4 vI;flat varying vec4 vT;flat varying float vB;varying vec3 vF;varying vec3 vLn;uniform highp sampler2DArray tC,tN,tR;uniform vec4 uLay[11];uniform float uT;
      float h1(float n){return fract(sin(n*91.345)*47453.5453);}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 gEm;float gRo;vec3 gNm;
      `+s.fragmentShader.replace('#include <map_fragment>',`{
      float ly=vI.x;bool roof=vF.z<0.;vec4 L=uLay[int(ly+.5)];gEm=vec3(0.);gRo=.85;gNm=vec3(0.,0.,1.);vec3 col;
      if(roof){ // felt, paint or gravel, with seams, stains and ponding along the low side
        vec2 q=vF.xy/5.;float kd=h1(vI.y+3.);vec3 base=kd<.34?vec3(.30,.42,.36):kd<.6?vec3(.40,.40,.41):kd<.8?vec3(.52,.52,.50):vec3(.36,.30,.27);col=texture(tC,vec3(q,10.)).rgb*base*.95;
        float st=texture(tC,vec3(vF.xy/17.+vI.y,10.)).g,s2=texture(tC,vec3(vF.xy/1.3,10.)).g;col*=.45+st*1.1;vec2 j=abs(fract(vF.xy/vec2(1.05,8.))-.5)*vec2(1.05,8.);float fw=fwidth(vF.x)+fwidth(vF.y);float jl=max(1.-smoothstep(0.,.03+fw,.525-j.x),1.-smoothstep(0.,.04+fw,4.-j.y));col*=1.-.3*jl/(1.+fw*14.);
        float pond=smoothstep(.40,.27,st);col*=1.-.45*pond;gNm=mix(texture(tN,vec3(q,10.)).xyz*2.-1.,vec3(0.,0.,1.),pond);gRo=mix(.55+.3*s2,.06,pond);}
      else{
        float bays=max(1.,floor(vF.z/L.z+.5));float bw=vF.z/bays;vec2 g=vec2((vF.x+vF.z*.5)/bw,(vF.y-${SHOP.toFixed(1)})/L.w);
        vec2 q=g/L.xy+vec2(floor(vI.y*7.)/L.x*3.,floor(vI.y*5.));vec4 c=texture(tC,vec3(q,ly));float mask=c.a,nb=texture(tC,vec3(q,ly),3.2).a;
        // the glass sits back in the wall: shift the look-up along the view and show the side of the opening
        vec3 wN=normalize(vLn),tX=normalize(cross(vec3(0.,1.,0.),wN)),vd=normalize(vWp-cameraPosition);vec2 of=clamp(vec2(dot(vd,tX),vd.y)/max(-dot(vd,wN),.12),-2.5,2.5)*.17/vec2(bw,L.w)/L.xy;
        vec4 c2=texture(tC,vec3(q+of,ly));float rev=mask*(1.-c2.a);
        vec2 id=floor(g);float wk=vT.w;vec3 wall=c.rgb*vT.rgb;gNm=texture(tN,vec3(q,ly)).xyz*2.-1.;vec2 px=fwidth(vF.xy);float fp=max(px.x,px.y);
        if(wk>.5){ // the scan keeps its windows; the wall between them is another material
          float keep=smoothstep(.10,.42,nb),lo=texture(tC,vec3(vF.x/7.+vI.y,vF.y/9.,10.)).g;vec3 w2;vec3 n2=vec3(0.,0.,1.);
          if(wk<1.5){vec2 t=vF.xy/vec2(.108,.054);vec2 ti=floor(t),tf=abs(fract(t)-.5);float gr=max(smoothstep(.44,.48,tf.x),smoothstep(.40,.46,tf.y)),nr=exp(-fp*26.);w2=vT.rgb*(.40+.07*(h2(ti*.137+vI.y)-.5)*nr*2.2)*(1.-.4*gr*nr)*(.86+.28*lo);gRo=.42;}
          else if(wk<2.5){float dr=texture(tC,vec3(vF.x/2.1+vI.y,vF.y/31.,10.)).g;w2=vT.rgb*.42*(.55+.9*mix(lo,dr,.5));n2=texture(tN,vec3(vF.xy/2.,10.)).xyz*2.-1.;}
          else if(wk<3.5){w2=texture(tC,vec3(vF.xy/4.,10.)).rgb*(.62+.6*lo);vec2 t=vF.xy/vec2(1.8,.9),d=abs(fract(t)-.5)*vec2(1.8,.9);float jn=max(1.-smoothstep(.0,.012+fp,.9-d.x),1.-smoothstep(0.,.012+fp,.45-d.y));w2*=1.-.35*jn/(1.+fp*30.);vec2 h=(abs(fract(vF.xy/vec2(.9,.9))-.5))*.9-vec2(.22);w2*=1.-.5*(1.-smoothstep(.015,.03+fp,length(h)))/(1.+fp*20.);n2=texture(tN,vec3(vF.xy/4.,10.)).xyz*2.-1.;}
          else{float r=vF.x/.24,tr=abs(fract(r)-.5),nr=exp(-fp*9.);w2=vT.rgb*.40*(1.-.35*smoothstep(.34,.46,tr)*nr)*(.8+.4*lo);n2=normalize(vec3(clamp((fract(r)-.5)*3.,-1.,1.)*.4*nr,0.,1.));gRo=.45;}
          vec3 fr=vec3(dot(c.rgb,vec3(.33)))*mix(vec3(1.),vT.rgb,.5);wall=mix(w2,fr,keep);gNm=mix(n2,gNm,keep);}
        float grime=texture(tC,vec3(vF.x/9.+vI.y,vF.y/23.,10.)).g;wall*=.55+grime*.9;
        float gl=mask*c2.a;col=mix(wall,mix(wall*.42,c2.rgb,c2.a),mask);
        float r0=gRo;gRo=mix(gRo==.85?.82:r0,.07,gl);gNm=mix(gNm,texture(tN,vec3(q+of,ly)).xyz*2.-1.,gl);
        // light by floor, then by tenant, then by window: how offices and flats actually look after dark
        float fl=h2(vec2(id.y,vI.y*31.)),ten=h2(vec2(floor(id.x/(3.+floor(h1(vI.y+id.y)*5.))),id.y+vI.y*17.)),wn=h2(id+vI.y*53.);
        float on=step(1.-vI.w,ten*.62+fl*.38)*step(.1,wn);on=max(on,step(.975,wn));
        if(fract(id.y/11.+vI.y)<.09)on=0.;                                              // plant floors
        vec3 room=texture(tR,vec3(q+of*2.2,ly),1.1).rgb;float warm=step(.62,h2(vec2(floor(id.x/4.),id.y*3.+vI.y*9.)));
        vec3 lampc=mix(vec3(.86,1.,.98),vec3(1.,.72,.42),ly>.5&&ly<3.5||ly>5.5&&ly<6.5?mix(.35,1.,warm):warm*.45);
        gEm=min(pow(room,vec3(1.35)),vec3(.6))*lampc*gl*on*(1.7+1.9*wn);
        if(vB>.5||(vF.y<${SHOP.toFixed(1)}&&mod(vI.z,2.)<.5)){ // blank party wall, or the ground floor between the shops
          gEm=vec3(0.);if(vB>.5){float dr=texture(tC,vec3(vF.x/1.7+vI.y,vF.y/37.,10.)).g,lo=texture(tC,vec3(vF.x/6.,vF.y/6.+vI.y,10.)).g;col=mix(vec3(.36,.35,.33),vT.rgb*.42,.5)*(.4+1.15*mix(lo,dr,.55));float f=abs(fract((vF.y-4.4)/L.w)-.5)*L.w;col*=1.-.3*(1.-smoothstep(0.,.03+fp,L.w*.5-f))/(1.+fp*14.);gNm=texture(tN,vec3(vF.xy/3.,10.)).xyz*2.-1.;gRo=.85;}
          else{vec2 t=vF.xy/vec2(.2,.1),tf=abs(fract(t)-.5);float nr=exp(-fp*14.);col=mix(vec3(.10),vT.rgb*.22,.6)*(1.-.5*max(smoothstep(.45,.48,tf.x),smoothstep(.42,.46,tf.y))*nr)*(.7+.5*grime);gNm=vec3(0.,0.,1.);gRo=.3;}}
      }
      diffuseColor.rgb*=col;}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;')
      .replace('#include <normal_fragment_maps>',`{vec3 wn=normalize(vLn);vec3 tx=abs(wn.y)>.5?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),wn)),ty=cross(wn,tx);vec3 w=normalize(tx*gNm.x+ty*gNm.y+wn*max(gNm.z,.2));normal=normalize((viewMatrix*vec4(w,0.)).xyz);}`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;\n#include <emissivemap_fragment>');
  };m.customProgramCacheKey=()=>'city';return lit(m,{k:2.1,fall:10,key:'c',spec:1.1});}

// ---------- instance builder ----------
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_p=new T.Vector3(),_s=new T.Vector3();
class Inst{constructor(){this.M=[];this.A={};}
  add(x,y,z,sx,sy,sz,ry=0,attrs={}){_m.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(0,ry,0)),_s.set(sx,sy,sz));this.M.push(..._m.elements);for(const k in attrs)(this.A[k]=this.A[k]||[]).push(...attrs[k]);return this.M.length/16-1;}
  build(geo,mat){const n=this.M.length/16,g=geo.clone();for(const k in this.A)g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(this.A[k]),this.A[k].length/n));const m=new T.InstancedMesh(g,mat,n);m.instanceMatrix.array.set(this.M);m.computeBoundingSphere();m.computeBoundingBox();return m;}}
export {Inst};

export const buildings=[];   // {x0,x1,z0,z1,h[,y0]} for collision
export {buildCity} from './city.js';
export function finishLight(){const t=new T.CanvasTexture(lf);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;U.lf.value=t;}
