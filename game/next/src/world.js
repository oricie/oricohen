// The district: streets, blocks, buildings, signs, lamps, cars. Everything repeated is instanced; all facades are one material.
import * as T from 'three';
import {AD_PORTRAIT,AD_WIDE,GOTHIC,MINCHO} from './ads.js';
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
export const U={lf:{value:null},time:{value:0},refl:{value:null},reflM:{value:new T.Matrix4()},heli:{value:new T.Vector3(0,40,0)},wet:{value:1},eye:{value:new T.Vector3()},
  fl:{value:[0,1,2,3].map(()=>new T.Vector4(0,0,0,1))},flc:{value:[0,1,2,3].map(()=>new T.Vector3())},fln:{value:0}};   // up to four flashes (fx.js): xyz + falloff, colour, count
// lit(): any material picks up the light field by world position and facing
export function lit(m,o={}){const prev=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{prev&&prev(s,r);s.uniforms.uLF=U.lf;s.uniforms.uFl=U.fl;s.uniforms.uFlc=U.flc;s.uniforms.uFln=U.fln;
    s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vWp=(modelMatrix*q).xyz;}`);
    s.fragmentShader='varying vec3 vWp;uniform sampler2D uLF;uniform vec4 uFl[4];uniform vec3 uFlc[4];uniform float uFln;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 wn=inverseTransformDirection(normal,viewMatrix);vec2 q=(vWp.xz+wn.xz*4.5)/${SIZE.toFixed(1)}+.5;
       vec3 L=texture2D(uLF,q).rgb;L=mix(vec3(dot(L,vec3(.3,.5,.2))),L,.72);L*=L*1.5+.5;float hf=exp(-max(vWp.y-3.,0.)/${(o.fall||11).toFixed(1)});
       totalEmissiveRadiance+=diffuseColor.rgb*L*hf*${(o.k||2.6).toFixed(2)};
       if(uFln>0.)for(int i=0;i<4;i++){vec3 d=uFl[i].xyz-vWp;float q2=dot(d,d);totalEmissiveRadiance+=diffuseColor.rgb*uFlc[i]*max(dot(wn,d)/sqrt(q2+.01)*.85+.15,0.)/(1.+q2*uFl[i].w);}
       ${o.spec?`{vec3 V=normalize(cameraPosition-vWp),rd=reflect(-V,wn);float fz=${o.spec.toFixed(2)}*(.05+.95*pow(1.-clamp(dot(V,wn),0.,1.),4.))*(1.-smoothstep(.15,.6,roughnessFactor));
        vec3 a=texture2D(uLF,(vWp.xz+rd.xz*9.)/${SIZE.toFixed(1)}+.5).rgb,b=texture2D(uLF,(vWp.xz+rd.xz*22.)/${SIZE.toFixed(1)}+.5).rgb;float up=clamp(rd.y*2.2,0.,1.);float strp=.8+.35*sin(rd.y*7.+vWp.z*.35);
        totalEmissiveRadiance+=(a*1.6+b)*2.6*fz*mix(strp,.25,up);}`:''}}`);
  };const k=m.customProgramCacheKey();m.customProgramCacheKey=()=>'lit'+(o.k||'')+(o.fall||'')+(o.key||'')+k;return m;}

// ---------- the city material ----------
const LAY=[[14,8,1.5,3.8],[6,6,2.4,3.2],[6,6,2.4,3.3],[6,6,2.3,3.2],[16,12,1.25,3.6],[16,8,1.35,3.8],[8,12,3,3],[12,12,2.3,3.4],[12,12,2.6,3.4],[16,10,1.6,3.6],[1,1,6,6]];
export async function cityMaterial(ren){
  const [C,M,N,Q]=await Promise.all(['color','mask','normal','rooms'].map(n=>load({color:'assets/facade-color.webp',mask:'assets/facade-mask.webp',normal:'assets/facade-normal.webp',rooms:'assets/facade-rooms.webp'}[n])));
  const arr=(img,s,alpha,srgb)=>{const c=document.createElement('canvas');c.width=s;c.height=s*11;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,s,s*11);const d=g.getImageData(0,0,s,s*11).data;
    if(alpha){g.drawImage(alpha,0,0,s,s*11);const a=g.getImageData(0,0,s,s*11).data;for(let i=3;i<d.length;i+=4)d[i]=a[i-3];}
    const t=new T.DataArrayTexture(new Uint8Array(d.buffer),s,s,11);t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
  const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:1});
  const u={tC:{value:arr(C,1024,M,true)},tN:{value:arr(N,512)},tR:{value:arr(Q,512,null,true)},uLay:{value:LAY.map(a=>new T.Vector4(...a))},uT:U.time};
  m.defines={USE_UV:''};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader='attribute vec4 aI;attribute vec3 aT;flat varying vec4 vI;flat varying vec3 vT;varying vec3 vF;varying vec3 vLn;\n'+s.vertexShader.replace('#include <uv_vertex>',`
      vI=aI;vT=aT;vLn=normal;vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 lp=position*sc;vF=abs(normal.y)>.5?vec3(lp.xz,-1.):vec3(abs(normal.x)>.5?lp.z*-sign(normal.x):lp.x*sign(normal.z),position.y*sc.y+instanceMatrix[3].y,abs(normal.x)>.5?sc.z:sc.x);`);
    s.fragmentShader=`flat varying vec4 vI;flat varying vec3 vT;varying vec3 vF;varying vec3 vLn;uniform highp sampler2DArray tC,tN,tR;uniform vec4 uLay[11];uniform float uT;
      float h1(float n){return fract(sin(n*91.345)*47453.5453);}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 gEm;float gRo;vec3 gNm;
      `+s.fragmentShader.replace('#include <map_fragment>',`{
      float ly=vI.x;bool roof=vF.z<0.;vec4 L=uLay[int(ly+.5)];gEm=vec3(0.);gRo=.85;gNm=vec3(0.,0.,1.);vec3 col;
      if(roof){vec2 q=vF.xy/5.;col=texture(tC,vec3(q,10.)).rgb*.42*mix(vec3(1.),vec3(.62,.9,.78),step(.6,h1(vI.y+3.)));vec2 j=abs(fract(vF.xy/3.1)-.5);col*=1.-.4*smoothstep(.485,.497,max(j.x,j.y));gNm=texture(tN,vec3(q,10.)).xyz*2.-1.;gRo=.6;}
      else{
        float bays=max(1.,floor(vF.z/L.z+.5));float bw=vF.z/bays;vec2 g=vec2((vF.x+vF.z*.5)/bw,(vF.y-${SHOP.toFixed(1)})/L.w);
        vec2 q=g/L.xy+vec2(floor(vI.y*7.)/L.x*3.,floor(vI.y*5.));vec4 c=texture(tC,vec3(q,ly));float mask=c.a;
        vec2 id=floor(g);col=c.rgb*mix(vT,vec3(1.),mask);
        float grime=texture(tC,vec3(vF.x/9.+vI.y,vF.y/23.,10.)).g;col*=mix(.55+grime*.9,1.,mask);
        gNm=texture(tN,vec3(q,ly)).xyz*2.-1.;gRo=mix(.82,.07,mask);
        // light by floor, then by tenant, then by window: how offices and flats actually look after dark
        float fl=h2(vec2(id.y,vI.y*31.)),ten=h2(vec2(floor(id.x/(3.+floor(h1(vI.y+id.y)*5.))),id.y+vI.y*17.)),wn=h2(id+vI.y*53.);
        float on=step(1.-vI.w,ten*.62+fl*.38)*step(.1,wn);on=max(on,step(.975,wn));
        if(fract(id.y/11.+vI.y)<.09)on=0.;                                              // plant floors
        vec3 room=texture(tR,vec3(q,ly),1.1).rgb;float warm=step(.62,h2(vec2(floor(id.x/4.),id.y*3.+vI.y*9.)));
        vec3 lampc=mix(vec3(.86,1.,.98),vec3(1.,.72,.42),ly>.5&&ly<3.5||ly>5.5&&ly<6.5?mix(.35,1.,warm):warm*.45);
        gEm=min(pow(room,vec3(1.35)),vec3(.6))*lampc*mask*on*(1.7+1.9*wn);
        if(vF.y<${SHOP.toFixed(1)}&&vI.z<.5){col=vec3(.05);mask=0.;gRo=.5;gNm=vec3(0.,0.,1.);gEm=vec3(0.);}
      }
      diffuseColor.rgb*=col;}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;')
      .replace('#include <normal_fragment_maps>',`{vec3 wn=normalize(vLn);vec3 tx=abs(wn.y)>.5?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),wn)),ty=cross(wn,tx);vec3 w=normalize(tx*gNm.x+ty*gNm.y+wn*max(gNm.z,.2));normal=normalize((viewMatrix*vec4(w,0.)).xyz);}`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;\n#include <emissivemap_fragment>');
  };m.customProgramCacheKey=()=>'city';return lit(m,{k:2.1,fall:10,key:'c',spec:1.1});}

// ---------- sign artwork: one atlas ----------
const KJ=['居酒屋 鳥よし','スナック 藍','麻雀 白龍','喫茶 ロマン','焼肉 大将','寿司 金太郎','カラオケ 館','酒場 夕凪','薬','質 丸福','ビリヤード','サウナ 泉','ラーメン 一番星','洋酒 BAR 青','歯科 三階','囲碁 将棋','パブ 赤い鳥','天ぷら 銀八','書店','写真 現像','英会話','鍼灸院','中華 萬来軒','時計 眼鏡','純喫茶 街','うなぎ 川波','金融 24時','靴 かばん','貸ビル','旅行 切符','珈琲 蘭','小料理 雪'];
const SC=[['#f4efe2','#b3121c'],['#c8141e','#fff6e0'],['#1240a0','#ffffff'],['#fbd21a','#1a1206'],['#0d6b3c','#fffbe8'],['#fafafa','#101418'],['#e85a10','#fff'],['#241a40','#ffd9f0'],['#fff','#0a3f9a'],['#ffeccc','#7a2408']];
export function signAtlas(){const W=4096,H=3072,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,H);
  const rects={v:[],h:[],p:[],w:[],neon:[]};let x=0,y=0,rh=0;
  const place=(w,h,k,fn,avg)=>{if(x+w>W){x=0;y+=rh+4;rh=0;}g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);const mr=Math.random;Math.random=R;try{fn(g,w,h);}finally{Math.random=mr;}g.restore();
    const d=g.getImageData(x+w*.2|0,y+h*.2|0,w*.6|0,h*.6|0).data;let a=[0,0,0],n=0;for(let i=0;i<d.length;i+=64){a[0]+=d[i];a[1]+=d[i+1];a[2]+=d[i+2];n++;}
    rects[k].push({r:[x/W,1-(y+h)/H,w/W,h/H],a:w/h,c:avg||new T.Color(a[0]/n/255,a[1]/n/255,a[2]/n/255).convertSRGBToLinear()});x+=w+4;rh=Math.max(rh,h);};
  const tate=(g,s,w,h,col,font)=>{const ch=[...s.replace(' ','　')],k=Math.min(w*.74,h*.94/ch.length);g.font=`900 ${k}px ${font}`;g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';ch.forEach((q,i)=>{const yy=h/2+(i-(ch.length-1)/2)*h*.94/ch.length*Math.min(1,k*1.12/(h*.94/ch.length));if(q==='ー'){g.save();g.translate(w/2,yy);g.rotate(Math.PI/2);g.fillText(q,0,0);g.restore();}else g.fillText(q,w/2,yy);});};
  for(let i=0;i<34;i++){const s=KJ[i%KJ.length],[bg,fg]=SC[(i*7+(i/10|0))%SC.length];place(110,460,'v',(g,w,h)=>{const l=g.createLinearGradient(0,0,w,0);g.fillStyle=bg;g.fillRect(0,0,w,h);l.addColorStop(0,'rgba(0,0,0,.35)');l.addColorStop(.25,'rgba(255,255,255,.12)');l.addColorStop(.75,'rgba(255,255,255,.12)');l.addColorStop(1,'rgba(0,0,0,.35)');tate(g,s,w,h*.93,fg,i%3?GOTHIC:MINCHO);g.fillStyle=l;g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=5;g.strokeRect(0,0,w,h);});}
  for(let i=0;i<12;i++){const s=KJ[(i*5+3)%KJ.length],col=['#ff2f55','#28e0ff','#ff7a1a','#5cff8a','#ff4fd0','#ffd23a'][i%6];place(120,460,'neon',(g,w,h)=>{g.fillStyle='#07060a';g.fillRect(0,0,w,h);g.shadowColor=col;g.shadowBlur=22;for(let k=0;k<2;k++)tate(g,s,w*.95,h*.86,col,GOTHIC);g.shadowBlur=6;g.lineWidth=5;g.strokeStyle=col;g.strokeRect(9,9,w-18,h-18);g.shadowBlur=0;tate(g,s,w*.95,h*.86,'rgba(255,255,255,.55)',GOTHIC);},new T.Color(col));}
  for(let i=0;i<26;i++){const s=KJ[(i*3+1)%KJ.length],[bg,fg]=SC[(i*3+1)%SC.length];place(480,92,'h',(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let k=66;g.font=`900 ${k}px ${i%2?GOTHIC:MINCHO}`;while(g.measureText(s).width>w*.7)g.font=`900 ${--k}px ${GOTHIC}`;g.fillText(s,w*.45,h*.52);g.font=`700 20px ${GOTHIC}`;g.fillText('☎'+(3200+i*37)+'-'+(1000+i*311%9000),w*.88,h*.7);const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(0,0,0,.3)');l.addColorStop(.3,'rgba(255,255,255,.1)');l.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=l;g.fillRect(0,0,w,h);});}
  Object.values(AD_WIDE).forEach(f=>place(600,300,'w',(g,w,h)=>f(g,w,h)));
  Object.values(AD_PORTRAIT).forEach(f=>place(270,382,'p',(g,w,h)=>f(g,w,h)));
  // shopfronts: lit interiors behind glass, goods, noren, shutters
  rects.s=[];for(let i=0;i<14;i++)place(400,190,'s',(g,w,h)=>{const wm=i%3===0,l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,wm?'#ffe0a8':'#f2fffb');l.addColorStop(1,wm?'#b86a24':'#9fb8b4');g.fillStyle=l;g.fillRect(0,0,w,h);
    if(i%7===6){g.fillStyle='#6d7378';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=7){g.fillStyle=y%14?'#5a6065':'#858c92';g.fillRect(0,y,w,4);}}
    else{for(let r=0;r<3;r++)for(let x=0;x<w;){const q=5+R()*13,hh=12+R()*24;g.fillStyle=`hsl(${R()*360},${wm?35:60}%,${30+R()*35}%)`;g.globalAlpha=.8;g.fillRect(x,64+r*42-hh,q,hh);x+=q+1+R()*4;}g.globalAlpha=1;g.fillStyle='rgba(50,30,20,.8)';for(let r=0;r<3;r++)g.fillRect(0,64+r*42,w,4);
      for(let k=0;k<3;k++){const x=R()*w;g.fillStyle='rgba(18,14,18,.85)';g.beginPath();g.arc(x,92,9,0,7);g.fill();g.beginPath();g.roundRect(x-14,102,28,90,9);g.fill();}
      g.fillStyle='rgba(255,255,255,.95)';for(let k=0;k<5;k++)g.fillRect(k*w/5+16,7,w/5-32,5);
      if(i%2===0){const c=pick(['#19305e','#8a1420','#20402c']);for(let k=0;k<5;k++){g.fillStyle=c;g.fillRect(w*.3+k*32,16,30,48);}g.fillStyle='#f3ead8';g.font=`900 32px ${MINCHO}`;g.textAlign='center';[...pick(['おでん','やきとり','そば処','ラーメン'])].forEach((q,k)=>g.fillText(q,w*.3+15+k*32,52));}}
    g.fillStyle='#121417';for(let k=0;k<=4;k++)g.fillRect(k*w/4-3,0,6,h);g.fillRect(0,h-20,w,20);});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return{tex:t,rects,used:y+rh};}

// ---------- instance builder ----------
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_p=new T.Vector3(),_s=new T.Vector3();
class Inst{constructor(){this.M=[];this.A={};}
  add(x,y,z,sx,sy,sz,ry=0,attrs={}){_m.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(0,ry,0)),_s.set(sx,sy,sz));this.M.push(..._m.elements);for(const k in attrs)(this.A[k]=this.A[k]||[]).push(...attrs[k]);return this.M.length/16-1;}
  build(geo,mat){const n=this.M.length/16,g=geo.clone();for(const k in this.A)g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(this.A[k]),this.A[k].length/n));const m=new T.InstancedMesh(g,mat,n);m.instanceMatrix.array.set(this.M);m.computeBoundingSphere();m.computeBoundingBox();return m;}}
export {Inst};

export const buildings=[];   // {x0,x1,z0,z1,h} for collision
export async function buildCity(scene,ren){
  const box=new T.BoxGeometry(1,1,1);box.translate(0,.5,0);
  const city=new Inst(),sign=new Inst(),slab=new Inst(),metal=new Inst(),lampI=new Inst(),AT=signAtlas(),glow=[];
  const TINT=['#d8d6cf','#b9bcbd','#e4e2dc','#9aa0a3','#c7c0b2','#8b9095','#cfd3d4','#b0a898','#6f757a'].map(c=>new T.Color(c));
  const inBlock=(a,i)=>[a[i].p+a[i].w,a[i+1].p-a[i+1].w];
  const signBox=(x,y,z,w,h,d,ry,q,k)=>sign.add(x,y,z,w,h,d,ry,{aR:q.r,aK:[k,R()]});
  const building=(x0,x1,z0,z1,h,face)=>{ // face: list of [nx,nz,hot] street sides
    const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,sd=R();
    const ly=h>85?pick([0,4,5,7,8,9,0,5]):h>36?pick([0,1,2,3,4,6,7,8]):pick([1,2,3,6,7,1,2]);const t=pick(TINT),stor=LAY[ly][3];h=SHOP+Math.max(2,Math.round((h-SHOP)/stor))*stor;
    const lt=ly===0||ly===5||ly===9||ly===4?rr(.42,.72):rr(.3,.6);const at={aI:[ly,sd,0,lt],aT:[t.r,t.g,t.b]};
    city.add(cx,0,cz,w,h,d,0,at);buildings.push({x0,x1,z0,z1,h});
    const cr={aI:[10,sd,1,0],aT:[t.r*.9,t.g*.9,t.b*.9]};
    // parapet, lift house, tanks, condensers
    for(const [px,pz,pw,pd] of [[cx,z0+.15,w,.3],[cx,z1-.15,w,.3],[x0+.15,cz,.3,d],[x1-.15,cz,.3,d]])city.add(px,h,pz,pw,1.1,pd,0,cr);
    if(w>7&&d>7){const a=rr(3,Math.min(6,w*.4)),b=rr(3,Math.min(6,d*.4)),qx=rr(x0+a/2+1,x1-a/2-1),qz=rr(z0+b/2+1,z1-b/2-1),qh=rr(2.8,h>80?8:4.4);city.add(qx,h,qz,a,qh,b,0,cr);
      if(R()<.6)metal.add(qx+rr(-1,1),h+qh,qz,1.9,2.2,1.9,0,{aC:[.62,.6,.54]});
      for(let i=0,n=2+R()*6;i<n;i++)metal.add(rr(x0+1.5,x1-1.5),h+.1,rr(z0+1.5,z1-1.5),.95,.8,.38,R()<.5?0:Math.PI/2,{aC:[.6,.6,.56]});
      if(h>60){metal.add(qx,h+qh,qz,.22,rr(6,16),.22,0,{aC:[.5,.1,.08]});glow.push([x0+.6,h+1.6,z0+.6,1.1,1,.06,.03,1],[x1-.6,h+1.6,z1-.6,1.1,1,.06,.03,1]);}
      else if(R()<.33){const q=pick(AT.rects.w),s=Math.min(w*.95,12),ry=R()<.5?0:Math.PI/2;signBox(cx,h+2.2,cz,s,s/2,.5,ry,q,1.5);for(const o of [-.35,.35])metal.add(cx+(ry?0:o*s),h,cz+(ry?o*s:0),.16,2.4,.16,0,{aC:[.2,.2,.21]});}}
    // street sides
    for(const [nx,nz,hot] of face){const L=nx?d:w,ry=nx?(nx>0?Math.PI/2:-Math.PI/2):(nz>0?0:Math.PI);const ox=nx?(nx>0?x1:x0):cx,oz=nz?(nz>0?z1:z0):cz;const tx=nx?0:1,tz=nx?1:0;
      // shopfront bays
      const n=Math.max(1,Math.round(L/5.2)),bw=L/n;for(let i=0;i<n;i++){const o=-L/2+(i+.5)*bw,q=pick(AT.rects.s);const X=ox+tx*o,Z=oz+tz*o;
        signBox(X+nx*.06,.32,Z+nz*.06,bw-.35,2.75,.12,ry,q,hot?2.3:1.5);splat(X+nx*3,Z+nz*3,hot?13:9,q.c,hot?.42:.26);
        const f=pick(AT.rects.h);if(R()<.85)signBox(X+nx*.4,3.2,Z+nz*.4,bw-.4,(bw-.4)/f.a>1?1:.95,.45,ry,f,1.7);
        if(R()<.4)metal.add(X+nx*.8,2.95,Z+nz*.8,nx?1.3:bw-.6,.07,nx?bw-.6:1.3,0,{aC:pick([[.35,.05,.05],[.05,.12,.3],[.3,.28,.22],[.04,.2,.12]])});}
      // projecting vertical signs, the texture of a Tokyo street
      const m=hot?Math.round(L/5):R()<.6?1:0;for(let i=0;i<m;i++){const o=(i+.5)/m*L-L/2+rr(-.6,.6),neon=R()<.32,q=pick(neon?AT.rects.neon:AT.rects.v),sh=Math.min(rr(4,9.5),h-SHOP-1),sw=sh*q.a,y=rr(SHOP+.4,Math.max(SHOP+.6,Math.min(h-sh,20)));const X=ox+tx*o+nx*(sw/2+.45),Z=oz+tz*o+nz*(sw/2+.45);
        signBox(X,y,Z,sw,sh,.34,nx?0:Math.PI/2,q,neon?4.6:2.2);metal.add(X-nx*sw/2,y+sh*.85,Z-nz*sw/2,nx?.9:.07,.07,nx?.07:.9,0,{aC:[.1,.1,.1]});splat(X+nx*3,Z+nz*3,neon?17:12,q.c,neon?.5:.2);}
      if(hot&&R()<.55&&L>9&&h>20){const wide=R()<.5,q=pick(wide?AT.rects.w:AT.rects.p),s=wide?Math.min(L*.85,13):Math.min(L*.5,7.5),y=rr(12,Math.max(12.5,h-s/q.a-2));signBox(ox+nx*.3,y,oz+nz*.3,s,s/q.a,.4,ry,q,1.7);splat(ox+nx*8,oz+nz*8,22,q.c,.22);}
      // condensers and ducts on the wall
      if(ly<4)for(let k=0;k<h/6;k++){const o=rr(-L/2+1,L/2-1),y=SHOP+Math.floor(rr(1,(h-SHOP)/stor))*stor;metal.add(ox+tx*o+nx*.28,y+.1,oz+tz*o+nz*.28,nx?.42:.85,.62,nx?.85:.42,0,{aC:[.58,.58,.54]});}
    }};
  for(let i=0;i<SX.length-1;i++)for(let j=0;j<SZ.length-1;j++){const [X0,X1]=inBlock(SX,i),[Z0,Z1]=inBlock(SZ,j);
    slab.add((X0+X1)/2,0,(Z0+Z1)/2,X1-X0,.16,Z1-Z0);
    const x0=X0+SX[i].s,x1=X1-SX[i+1].s,z0=Z0+SZ[j].s,z1=Z1-SZ[j+1].s;
    const tower=i<=1&&j<=2;                                                     // the high-rise cluster in the north-west
    if(tower){for(let a=0;a<2;a++){const w=(x1-x0)/2-3,cx=x0+(a+.5)*(x1-x0)/2,h=rr(105,205),d=(z1-z0)*rr(.42,.6),cz=(z0+z1)/2+rr(-8,8);building(cx-w*.42,cx+w*.42,cz-d/2,cz+d/2,h,[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]]);}continue;}
    // perimeter lots, then a lower core
    const D=Math.min((x1-x0)*.36,17);
    const side=(vert,at,dir)=>{let a=vert?z0:x0+D+.3;const e=vert?z1:x1-D-.3;while(e-a>5){let w=rr(7,at.hot?17:21);if(e-a-w<7)w=e-a;const near=at.hot?rr(22,46):rr(12,32),h=R()<.08?near*1.8:near;const b=a+w-rr(.12,.5),dd=D*rr(.82,1);
        const f=vert?[[dir,0,at.hot]]:[[0,dir,at.hot]];if(vert){if(a<=z0+.1)f.push([0,-1,0]);if(b>=z1-1)f.push([0,1,0]);}
        if(vert)dir<0?building(x0,x0+dd,a,b,h,f):building(x1-dd,x1,a,b,h,f);else dir<0?building(a,b,z0,z0+dd,h,f):building(a,b,z1-dd,z1,h,f);a+=w;}};
    side(true,{hot:SX[i].p===0},-1);side(true,{hot:SX[i+1].p===0},1);side(false,{hot:false},-1);side(false,{hot:false},1);
    for(let x=x0+D+3;x<x1-D-8;x+=13)for(let z=z0+D+3;z<z1-D-9;z+=14)if(R()<.75)building(x,x+rr(8,11.5),z,z+rr(8,12),rr(8,17),[]);
  }
  // beyond the district: a carpet of blocks fading into haze, same material
  for(let k=0;k<1500;k++){const a=R()*6.283,r=470+Math.pow(R(),.7)*1300;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<415&&Math.abs(z)<430)continue;const cl=Math.hypot(x+900,z+500)<330||Math.hypot(x-1000,z-300)<220,h=cl?rr(70,190):rr(9,38);const ly=h>70?pick([0,4,5,7,8]):pick([1,2,3,6,7]),t=pick(TINT);city.add(x,0,z,rr(12,34),h,rr(12,34),Math.floor(R()*4)*.4,{aI:[ly,R(),1,rr(.35,.65)],aT:[t.r,t.g,t.b]});}
  // street lamps, poles and wires
  const wires=[];const lampAt=(x,z,dx,dz,merc)=>{metal.add(x,0,z,.13,7.6,.13,0,{aC:[.28,.3,.3]});metal.add(x+dx*.8,7.5,z+dz*.8,dx?1.7:.09,.09,dz?1.7:.09,0,{aC:[.28,.3,.3]});const c=merc?[.72,1,.9]:[1,.58,.22];lampI.add(x+dx*1.6,7.36,z+dz*1.6,.62,.13,.3,dx?0:Math.PI/2,{aC:c});glow.push([x+dx*1.6,7.3,z+dz*1.6,2.4,...c,0]);splat(x+dx*2.4,z+dz*2.4,17,new T.Color(...c),.34);};
  for(const s of SX)for(let z=-396;z<405;z+=26){if(SZ.some(q=>Math.abs(z-q.p)<q.w+q.s+1))continue;const hot=s.p===0;lampAt(s.p-s.w-.5,z,1,0,hot);if(s.w>5)lampAt(s.p+s.w+.5,z+13,-1,0,hot);
    if(s.w<5){const px=s.p+s.w+.45;metal.add(px,0,z+8,.3,11,.3,0,{aC:[.42,.41,.39]});metal.add(px,8.2,z+8,.62,1.1,.62,0,{aC:[.5,.5,.48]});metal.add(px,9.7,z+8,2,.1,.1,0,{aC:[.3,.3,.3]});for(const [o,y] of [[-.9,9.85],[0,9.85],[.9,9.85],[-.2,7.6],[.1,7.1],[.2,6.7]])for(let k=0;k<10;k++){const a=k/10,b=(k+1)/10,c=t=>y-Math.sin(t*Math.PI)*(y>9?.55:.9);wires.push(px+o,c(a),z+8+a*26,px+o,c(b),z+8+b*26);}}}
  for(const s of SZ)for(let x=-388;x<388;x+=30){if(SX.some(q=>Math.abs(x-q.p)<q.w+q.s+1))continue;lampAt(x,s.p-s.w-.5,0,1,false);}
  // materials
  const cm=await cityMaterial(ren);const M=city.build(box,cm);M.castShadow=M.receiveShadow=true;scene.add(M);
  const sm=lit(new T.MeshStandardMaterial({color:0x34373a,roughness:.35,metalness:.2}),{k:2.2,key:'s'});const sp0=sm.onBeforeCompile;sm.onBeforeCompile=s=>{sp0(s);s.uniforms.tA={value:AT.tex};s.uniforms.uT=U.time;
    s.vertexShader='attribute vec4 aR;attribute vec2 aK;varying vec2 vU;flat varying vec2 vK;varying float vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvU=aR.xy+uv*aR.zw;vK=aK;vS=step(.5,abs(normal.z));');
    s.fragmentShader='uniform sampler2D tA;uniform float uT;varying vec2 vU;flat varying vec2 vK;varying float vS;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 a=texture2D(tA,vU).rgb;float f=1.;if(vK.y>.955)f=.55+.45*step(.35,fract(sin(floor(uT*9.)+vK.y*99.)*43758.5));totalEmissiveRadiance+=mix(a*a,a,.25)*vK.x*vS*f;}`).replace('#include <map_fragment>','diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(tA,vU).rgb*.5,vS);');};
  sm.customProgramCacheKey=()=>'sign';const SM=sign.build(box,sm);scene.add(SM);
  const mm=lit(new T.MeshStandardMaterial({roughness:.55,metalness:.25}),{k:2.4});const pv=mm.onBeforeCompile;mm.onBeforeCompile=(s,r)=>{pv(s,r);s.vertexShader='attribute vec3 aC;varying vec3 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC;');s.fragmentShader='varying vec3 vC;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=vC;');};mm.customProgramCacheKey=()=>'metal';
  const MM=metal.build(box,mm);MM.castShadow=true;scene.add(MM);
  const lm=new T.MeshBasicMaterial();lm.onBeforeCompile=s=>{s.vertexShader='attribute vec3 aC;varying vec3 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC;');s.fragmentShader='varying vec3 vC;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=vC*9.;');};scene.add(lampI.build(box,lm));
  const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(wires,3));scene.add(new T.LineSegments(wg,new T.LineBasicMaterial({color:0x0a0b0d})));
  return{slab,box,glow,city:M,signs:SM};
}
export function finishLight(){const t=new T.CanvasTexture(lf);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;U.lf.value=t;}
