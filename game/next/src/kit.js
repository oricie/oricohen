// Everything on the roofs and walls that is made of simple solids: boxes, drums and leaf masses, instanced with 32 bytes each.
// Each cell keeps its pieces sorted by size, so a far cell draws only the big ones and nothing pops: a piece shrinks away as it reaches a pixel.
import * as T from 'three';import {U,lit} from './world.js';
export const K={plain:0,louvre:1,lattice:2,mesh:3,panel:4,fan:5,leaf:6,wood:7,rust:8,cloth:9,glow:200};   // glow + strength: 200..249, 250 red lamp that breathes
const G={};G.box=(()=>{const g=new T.BoxGeometry(1,1,1).translate(0,.5,0),i=[...g.index.array];i.splice(18,6);g.setIndex(i);return g;})();   // no underside
G.cyl=(()=>{const g=new T.CylinderGeometry(.5,.5,1,10,1).translate(0,.5,0),i=[...g.index.array];g.setIndex(i.slice(0,90));return g;})();
G.leaf=(()=>{const g=new T.OctahedronGeometry(.5,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=1+.22*Math.sin(x*9+z*7)*Math.cos(y*8);p.setXYZ(i,x*q,y*q+.5,z*q);}g.computeVertexNormals();return g;})();
export class Solids{constructor(){this.k={box:null,cyl:null,leaf:null};for(const k in this.k)this.k[k]={n:0,f:new Float32Array(6*64),b:new Int16Array(2*64),c:new Uint8Array(4*64)};}
  put(k,x,y,z,sx,sy,sz,ry,c,m=0){const q=this.k[k];if((q.n+1)*6>q.f.length)for(const e of ['f','b','c']){const a=new q[e].constructor(q[e].length*2);a.set(q[e]);q[e]=a;}const n=q.n++;q.f[n*6]=x;q.f[n*6+1]=y;q.f[n*6+2]=z;q.f[n*6+3]=sx;q.f[n*6+4]=sy;q.f[n*6+5]=sz;q.b[n*2]=Math.cos(ry)*32767;q.b[n*2+1]=Math.sin(ry)*32767;q.c[n*4]=c[0];q.c[n*4+1]=c[1];q.c[n*4+2]=c[2];q.c[n*4+3]=m;}
  box(...a){this.put('box',...a);}cyl(...a){this.put('cyl',...a);}leaf(...a){this.put('leaf',...a);}
  meshes(m,dm,sort=true){const out=[];for(const k in this.k){const q=this.k[k],n=q.n;if(!n)continue;const ix=new Uint32Array(n),w=new Float32Array(n);for(let i=0;i<n;i++){ix[i]=i;const a=q.f[i*6+3],b=q.f[i*6+4],c=q.f[i*6+5];w[i]=Math.sqrt(Math.max(a*b,b*c,a*c))*(q.c[i*4+3]>=200?4:1);}if(sort)ix.sort((a,b)=>w[b]-w[a]);
      const f=new Float32Array(n*6),b=new Int16Array(n*2),c=new Uint8Array(n*4);for(let i=0;i<n;i++){const j=ix[i];for(let e=0;e<6;e++)f[i*6+e]=q.f[j*6+e];b[i*2]=q.b[j*2];b[i*2+1]=q.b[j*2+1];for(let e=0;e<4;e++)c[i*4+e]=q.c[j*4+e];}
      const g=new T.InstancedBufferGeometry();g.index=G[k].index;g.setAttribute('position',G[k].attributes.position);g.setAttribute('normal',G[k].attributes.normal);const F=new T.InstancedInterleavedBuffer(f,6);g.setAttribute('aP',new T.InterleavedBufferAttribute(F,3,0));g.setAttribute('aQ',new T.InterleavedBufferAttribute(F,3,3));g.setAttribute('aR',new T.InstancedBufferAttribute(b,2,true));g.setAttribute('aC',new T.InstancedBufferAttribute(c,4,false));g.instanceCount=n;
      const o=new T.Mesh(g,m);o.customDepthMaterial=dm;o.matrixAutoUpdate=false;o.userData.size=sort?Float32Array.from(ix,i=>w[i]):null;o.userData.n=n;o.name=k;out.push(o);}this.k=null;return out;}}
// how many of the sorted pieces are worth drawing at this distance
export const cut=(o,d)=>{const s=o.userData.size;if(!s)return;const t=d*.0016;let a=0,b=s.length;while(a<b){const m=a+b>>1;if(s[m]>t)a=m+1;else b=m;}o.geometry.instanceCount=a;return a;};
const VP='attribute vec3 aP,aQ;attribute vec2 aR;attribute vec4 aC;\n';
export function solidDepth(){const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.onBeforeCompile=s=>{s.vertexShader=VP+s.vertexShader.replace('#include <begin_vertex>','vec3 q0=position*aQ;vec3 transformed=aP+vec3(q0.x*aR.x+q0.z*aR.y,q0.y,q0.z*aR.x-q0.x*aR.y);');};return m;}
export function solidMaterial(u){const m=new T.MeshStandardMaterial({roughness:.6,metalness:.05});
  m.onBeforeCompile=s=>{s.uniforms.tG=u.tG;s.uniforms.uT=U.time;
    s.vertexShader=VP+'flat varying vec4 vC;varying vec3 vQ;flat varying vec3 vQs;varying vec3 vQn;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 n0=normalize(normal/max(aQ,vec3(1e-3))*min(min(aQ.x,aQ.y),aQ.z));vec3 objectNormal=vec3(n0.x*aR.x+n0.z*aR.y,n0.y,n0.z*aR.x-n0.x*aR.y);')
      .replace('#include <begin_vertex>',`vec3 q0=position*aQ;float bg=max(aQ.x,max(aQ.y,aQ.z)),ds=distance(aP,cameraPosition),kp=aC.a>=200.?1.:smoothstep(.0011,.0022,sqrt(max(aQ.x*aQ.y,max(aQ.y*aQ.z,aQ.x*aQ.z)))/ds);q0*=kp;vec3 transformed=aP+vec3(q0.x*aR.x+q0.z*aR.y,q0.y,q0.z*aR.x-q0.x*aR.y);vC=vec4(aC.rgb*aC.rgb/65025.,aC.a);vQ=position*aQ;vQs=aQ;vQn=normal;`);
    s.fragmentShader='flat varying vec4 vC;varying vec3 vQ;flat varying vec3 vQs;varying vec3 vQn;uniform sampler2D tG;uniform float uT;float gE;\n'+s.fragmentShader.replace('#include <map_fragment>',`{float k=floor(vC.a+.5);vec3 an=abs(vQn);vec2 q=an.y>.6?vQ.xz:an.x>an.z?vQ.zy:vQ.xy;vec2 qs=an.y>.6?vQs.xz:an.x>an.z?vQs.zy:vQs.xy;float fp=max(fwidth(q.x),fwidth(q.y));vec3 c=vC.rgb;gE=0.;vec4 g=texture2D(tG,q/2.3+vC.rg);
        if(k>=200.){gE=k>249.5?.3+14.*smoothstep(.1,.9,sin(uT*2.2+vWp.x)*.5+.5):(k-199.)*.35;}
        else if(k<.5)c*=.68+.55*g.r;
        else if(k<1.5){float r=fract(q.y/.11),e=exp(-fp*14.);vec2 b=min(q+vec2(qs.x*.5,0.),vec2(qs.x*.5,qs.y)-q);c*=mix(.62,an.y>.6?.9:.35+.75*step(.45,r),e)*(.7+.5*g.r);if(an.y<.6&&min(b.x,b.y)<.05)c=vC.rgb*.8;}
        else if(k<2.5){vec2 p=vec2(q.x+qs.x*.5,q.y);float n=max(1.,floor(qs.x/1.6+.5)),cw=qs.x/n,m=max(1.,floor(qs.y/cw+.5)),ch=qs.y/m;vec2 t=vec2(p.x/cw,p.y/ch),f=fract(t);float w=.05+fp*.6,d=min(min(min(f.x,1.-f.x)*cw,min(f.y,1.-f.y)*ch),min(abs(f.x-f.y),abs(f.x-1.+f.y))*min(cw,ch)*.7);if(d>w)discard;c*=.7+.4*g.r;}
        else if(k<3.5){vec2 t=abs(fract(q/.12)-.5);float e=exp(-fp*22.);if(e>.35&&min(t.x,t.y)<.36&&max(t.x,t.y)<.36)discard;c*=.8;}
        else if(k<4.5){vec2 t=abs(fract((q+vec2(qs.x*.5,0.))/1.)-.5);float e=exp(-fp*7.);c*=(.72+.45*g.r)*(1.-.45*smoothstep(.45,.48,max(t.x,t.y))*e+.18*smoothstep(.32,.0,max(t.x,t.y))*e);}
        else if(k<5.5){if(an.y>.6){vec2 p=vQ.xz/vQs.xz*2.;float r=length(p),a=atan(p.y,p.x)+uT*2.*step(0.,vC.r);c*=r<.86?.10+.35*smoothstep(.2,.5,fract(a/1.5708))+.4*step(r,.16):1.;}else c*=.7+.4*step(.4,fract(q.y/.18))*exp(-fp*8.)+.2*g.r;}
        else if(k<6.5){vec3 w=vWp*2.1;float n=fract(sin(dot(floor(w*1.9),vec3(12.9,78.2,37.7)))*43758.5),e=exp(-fwidth(w.x+w.y+w.z)*.6);if(n<.36*e)discard;c*=(.35+1.1*n)*(.45+.75*clamp(vQ.y/vQs.y,0.,1.));}
        else if(k<7.5){float r=fract(q.x/.16);c*=(.6+.6*g.b)*(1.-.5*smoothstep(.4,.48,abs(r-.5))*exp(-fp*12.));}
        else if(k<8.5)c*=mix(vec3(1.),vec3(.75,.42,.25),smoothstep(.5,.35,g.r))*(.6+.7*g.b);
        else c*=.8+.35*sin(q.x*26.+q.y*2.)*exp(-fp*20.);
        diffuseColor.rgb*=c;}`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*gE;\n#include <emissivemap_fragment>');
  };m.customProgramCacheKey=()=>'solid';return lit(m,{k:1.6,fall:11,key:'sol'});}
// ---------- lamps: a crisp core with a small flare, never a ball ----------
export function lampPoints(L){const n=L.length/8,g=new T.BufferGeometry(),b=new T.InterleavedBuffer(new Float32Array(L),8);g.setAttribute('position',new T.InterleavedBufferAttribute(b,3,0));g.setAttribute('aC',new T.InterleavedBufferAttribute(b,3,3));g.setAttribute('aS',new T.InterleavedBufferAttribute(b,2,6));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,uniforms:{h:{value:700},t:U.time},vertexShader:`attribute vec3 aC;attribute vec2 aS;varying vec3 c;varying float w;uniform float h,t;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=-v.z,px=aS.x*h*projectionMatrix[1][1]/d,q=max(px,1.7);w=max(px*7.,9.);w=min(w,64.);float br=aS.y>.5?smoothstep(.1,.9,sin(t*2.2+position.x)*.5+.5):1.;c=aC*br*min(1.,pow(px/q,1.1))*exp(-d*.00075)*smoothstep(1.5,9.,d);gl_Position=projectionMatrix*v;{vec4 e=projectionMatrix*vec4(v.xyz*(1.-min(.02,.5/d)),1.);gl_Position.z=e.z/e.w*gl_Position.w;}gl_PointSize=w;w=q/w;}`,
    fragmentShader:'varying vec3 c;varying float w;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float core=smoothstep(w*1.25,w*.55,r),f=1.-r;gl_FragColor=vec4(c*(core*5.+f*f*f*f*.10),0.);}'});
  const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=44;o.matrixAutoUpdate=false;o.name='lamps';return{pts:o,m};}
