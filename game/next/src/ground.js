// Wet asphalt and pavers: scanned surfaces, painted Japanese markings, a mirrored render of the street broken up by the surface.
import * as T from 'three';import {U,lit,SX,SZ,SIZE,loadImage} from './world.js';
const f1=v=>v.toFixed(1),B=(i,j)=>{const x=SX[i],y=SX[i+1],a=SZ[j],b=SZ[j+1];return[x.p+x.w+x.s,y.p-y.w-y.s,a.p+a.w+a.s,b.p-b.w-b.s].map(f1);};
// raked gravel and a swept path in the shrine, sand in the park, mud on the building site
const EARTH=(()=>{const s=B(2,4),m=B(5,2),i=r=>`w.x>${r[0]}&&w.x<${r[1]}&&w.y>${r[2]}&&w.y<${r[3]}`,cx=f1((+s[0]+ +s[1])/2),zm=f1(+s[2]+(s[3]-s[2])*.56);return`if(${i(s)}){float g=hh(floor(w*26.)),pth=1.-smoothstep(2.1,2.5,abs(w.x-(${cx})));float park=step(${cx},w.x-6.)*step(${zm},w.y);vec3 e=mix(vec3(.25,.235,.21)*(.6+.7*g),vec3(.34,.27,.18)*(.75+.35*ns(w*3.)+.15*g),park);e*=.6+.7*ns(w*.21);c=mix(e,c*1.5,pth*(1.-park));gP*=mix(.25*smoothstep(.75,.9,big),.6,pth);wt*=.35+.65*pth;gX=mix(.12,.8,max(pth,gP));}
  if(${i(m)}){c=vec3(.17,.125,.085)*(.55+.8*ns(w*1.7))*(.8+.3*hh(floor(w*18.)));gP=smoothstep(.60,.66,big);wt=.5;gX=.15+.85*gP;}`;})();
// past the last street: the same city goes on. Streets every 46 m with lamplight in them, roofs' dark between
const FAR=`if(abs(w.x)>411.||abs(w.y)>424.){vec2 q=fract(w/46.)*46.-23.;vec2 a=23.-abs(q);float st=1.-smoothstep(4.,5.5,min(a.x,a.y));float fz=clamp(1.-fwidth(w.x+w.y)/14.,0.,1.);vec2 l=abs(fract(w/23.)-.5)*23.;float lp=exp(-min(dot(a.x<a.y?vec2(a.x,l.y):vec2(l.x,a.y),a.x<a.y?vec2(a.x,l.y):vec2(l.x,a.y)),400.)/13.);float hu=hh(floor(w/46.+.5));gF=mix(vec3(1.,.55,.24),hu>.86?vec3(1.,.42,.36):vec3(.8,.95,.86),step(.62,hu))*mix(vec3(.10),c*st*(.35+5.5*lp),fz);c=mix(vec3(.05,.05,.055),c*.6,st);gP*=.3*st;wt*=.6;gX=.06;}`;
export async function buildGround(scene,ren,slab,box){
  const tx=async(u,srgb)=>{const t=new T.Texture(await loadImage(u));t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
  const [ac,an,pc,pn]=await Promise.all([tx('assets/asphalt-c.webp',1),tx('assets/asphalt-n.webp'),tx('assets/pavers-c.webp',1),tx('assets/pavers-n.webp')]);
  const wet=(c,n,scale,road)=>{const m=new T.MeshStandardMaterial({roughness:.6,metalness:0,envMapIntensity:.55});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tCo:{value:c},tNo:{value:n},tRe:U.refl,uRM:U.reflM,uW:U.wet,uT:U.time,uSX:{value:SX.map(a=>new T.Vector3(a.p,a.w,a.s))},uSZ:{value:SZ.map(a=>new T.Vector3(a.p,a.w,a.s))}});
      s.vertexShader='varying vec4 vRp;uniform mat4 uRM;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        {vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;
        #endif
        vRp=uRM*modelMatrix*q;}`);
      s.fragmentShader=`varying vec4 vRp;uniform sampler2D tCo,tNo,tRe;uniform float uW,uT;uniform vec3 uSX[${SX.length}],uSZ[${SZ.length}];float gR,gP;vec3 gN,gF=vec3(0.);float gX;
        float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
        float ln(float d,float w){float a=fwidth(d)*.7+.004;return 1.-smoothstep(w-a,w+a,abs(d));}
        `+s.fragmentShader.replace('#include <map_fragment>',`{vec2 w=vWp.xz;vec2 q=w/${scale.toFixed(1)};vec3 c=texture2D(tCo,q).rgb;vec3 n=texture2D(tNo,q).rgb;vec3 n2=texture2D(tNo,q*.23+.37).rgb;
          float big=ns(w*.09)*.6+ns(w*.31)*.3+ns(w*1.3)*.1;
          ${road?`c*=mix(.36,.62,texture2D(tCo,q*.11).g)*mix(.82,1.12,ns(w*.05));
          float patchy=step(.80,hh(floor(w/vec2(5.5,8.))))*step(.12,fract(w.x/5.5))*step(.1,fract(w.y/8.));c*=1.-.22*patchy;
          // markings
          float paint=0.,yel=0.;float wear=smoothstep(.30,.62,texture2D(tCo,q*1.7).g+.32*ns(w*2.1));
          for(int i=0;i<${SX.length};i++){vec3 a=uSX[i];float d=w.x-a.x;if(abs(d)<a.y){float cr=1e3;for(int j=0;j<${SZ.length};j++)cr=min(cr,abs(w.y-uSZ[j].x)-uSZ[j].y);
             if(cr>7.){if(a.y>8.){yel=max(yel,max(ln(d-.14,.06),ln(d+.14,.06)));paint=max(paint,ln(abs(d)-4.3,.07)*step(fract(w.y/10.),.5));}else if(a.y>5.)paint=max(paint,ln(d,.07)*step(fract(w.y/10.),.5));paint=max(paint,ln(abs(d)-(a.y-.45),.07));}
             if(cr>2.&&cr<5.6&&a.y>3.)paint=max(paint,step(fract(d/.9+.25),.5)*step(abs(d),a.y-.5));if(a.y>3.)paint=max(paint,ln(cr-6.6,.2)*step(0.,d*sign(-1.))*step(abs(d),a.y-.5));}}
          for(int i=0;i<${SZ.length};i++){vec3 a=uSZ[i];float d=w.y-a.x;if(abs(d)<a.y){float cr=1e3;for(int j=0;j<${SX.length};j++)cr=min(cr,abs(w.x-uSX[j].x)-uSX[j].y);
             if(cr>7.){if(a.y>5.)yel=max(yel,ln(d,.07));paint=max(paint,ln(abs(d)-(a.y-.45),.07));}
             if(cr>2.&&cr<5.6)paint=max(paint,step(fract(d/.9+.25),.5)*step(abs(d),a.y-.5));}}
          {vec2 a=abs(w-vec2(0.,14.));if(a.x<8.5&&a.y<6.2){vec2 d=w-vec2(0.,14.);float k=0.;for(int i=0;i<2;i++){vec2 e=normalize(i==0?vec2(8.5,6.2):vec2(8.5,-6.2));float al=dot(d,e),ac=dot(d,vec2(-e.y,e.x));k=max(k,step(abs(ac),1.9)*step(fract(al/.95),.5));}paint=max(paint,k);}}
          c=mix(c,vec3(.52,.53,.5),paint*wear*.9);c=mix(c,vec3(.5,.32,.04),yel*wear*.9);`:`c*=.5;{float e=1e3,o=0.;for(int i=0;i<${SX.length};i++){float d=abs(w.x-uSX[i].x)-uSX[i].y;if(d>0.&&uSX[i].z>3.)e=min(e,abs(d-1.1));}if(e<.16){c=vec3(.42,.27,.03)*(.7+.5*step(.5,fract(w.y*3.3)));}}`}
          gP=smoothstep(.52,.70,big)*uW;float wt=uW;gX=1.;${road?FAR:EARTH}                                                   // standing water in the low spots
          gR=mix(mix(n.b,.32,wt*.75),.03,gP);c*=mix(1.,.62,wt*.6+gP*.3);
          gN=normalize(vec3((n.xy*2.-1.)*mix(1.,.06,gP)+(n2.xy*2.-1.)*.4*(1.-gP),1.));
          if(gP>.2&&cameraPosition.y<14.){vec2 rc=floor(w/1.7),rl=(fract(w/1.7)-.5)*1.7-(vec2(hh(rc),hh(rc+7.))-.5)*.9;float ph=fract(uT*.55+hh(rc+3.)),rd=length(rl),rg=sin((rd-ph*.7)*46.)*exp(-pow((rd-ph*.7)*9.,2.))*(1.-ph)*step(.45,hh(rc+floor(uT*.55+hh(rc+3.))));gN=normalize(gN+vec3(rl/max(rd,.01)*rg*.10*gP,0.));}/* drips from cables and signs */diffuseColor.rgb*=c;}`)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')
        .replace('#include <normal_fragment_maps>','if(vWp.y>-.5){vec3 g0=inverseTransformDirection(normal,viewMatrix);if(g0.y>.5)normal=normalize((viewMatrix*vec4(gN.x,gN.z,gN.y,0.)).xyz);}')
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          totalEmissiveRadiance+=gF;{vec3 vd=normalize(cameraPosition-vWp);float cs=clamp(vd.y,0.,1.),fr=.045+.955*pow(1.-cs,4.2);vec2 r=vRp.xy/vRp.w;vec2 o=gN.xy*vec2(.05,.075)*(1.-gP*.9);float lod=mix(2.6,.4,gP);
           vec3 rf=vec3(0.);for(int i=0;i<4;i++){float k=(float(i)-1.5)*.022*(1.-gP);rf+=textureLod(tRe,r+o+vec2(0.,k),lod+abs(float(i)-1.5)*.5*(1.-gP)).rgb;}rf*=.25;
           totalEmissiveRadiance+=min(rf,vec3(14.))*fr*mix(.55,1.05,gP)*uW*gX;}`);};
    m.customProgramCacheKey=()=>'wet'+road;return lit(m,{k:3.6,fall:30,key:'g'+road});};
  const g=new T.Mesh(new T.PlaneGeometry(4000,4000).rotateX(-Math.PI/2),wet(ac,an,3.2,1));g.receiveShadow=true;
  const sl=slab.build(box,wet(pc,pn,2.2,0));sl.receiveShadow=true;
  // plane beyond the grid is dark city floor; keep the shader but sink it a hair under the slabs
  scene.add(g,sl);return{ground:[g,sl]};
}
export class Mirror{constructor(ren,scene,hide){this.r=ren;this.s=scene;this.hide=hide;this.cam=new T.PerspectiveCamera();this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});U.refl.value=this.rt.texture;}
  size(w,h){this.rt.setSize(Math.max(2,w|0),Math.max(2,h|0));}
  render(cam){const c=this.cam;c.fov=cam.fov;c.aspect=cam.aspect;c.near=cam.near;c.far=700;c.updateProjectionMatrix();
    const S=new T.Matrix4().makeScale(1,-1,1);c.matrixAutoUpdate=false;c.matrixWorldAutoUpdate=false;
    // mirror position and look target, keep it a proper rotation so winding stays correct
    const p=cam.getWorldPosition(new T.Vector3()),d=cam.getWorldDirection(new T.Vector3()),up=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);p.y*=-1;d.y*=-1;up.y*=-1;
    const e=new T.Matrix4().lookAt(p,p.clone().add(d),up);e.setPosition(p);c.matrixWorld.copy(e);c.matrixWorldInverse.copy(e).invert();
    U.reflM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.hide.forEach(o=>o.visible=false);const o=this.r.getRenderTarget(),sh=this.r.shadowMap.autoUpdate;this.r.shadowMap.autoUpdate=false;this.r.setRenderTarget(this.rt);this.r.clear();this.r.render(this.s,c);this.r.setRenderTarget(o);this.r.shadowMap.autoUpdate=sh;this.hide.forEach(o=>o.visible=true);}}
