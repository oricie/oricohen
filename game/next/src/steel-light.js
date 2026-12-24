// The steel on the glass stands in the same light as the aircraft. The light field of the city (lightmap.js) is read back once, small, at the start; from it follows, a few times
// a second and without asking the graphics card, how much reaches her from the left, from the right and from the street below, warm and cold apart. Gun, rockets and explosions
// (U.fl, the same four flashes that light the walls) are added in every frame. Each part of the light fades one still (assets/kit-light.webp: one direction in each channel).
// Only opacity and transform are written, so nothing is laid out or painted again.
import * as T from 'three';import {U,loadImage} from './world.js';
const N=256,SPAN=3700,DIR=['l','r','b'],HUE={w:[255,146,70],c:[160,200,255]};
// the two maps in one small table: linear colour and height
function readField(ren){const m=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:U.lf,b:U.lfh,k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D a,b;uniform float k;void main(){vec4 c=k<.5?textureLod(a,u,3.):textureLod(b,u,2.);gl_FragColor=vec4(sqrt(c.rgb),c.a);}'});
  const q=new T.Mesh(new T.PlaneGeometry(2,2),m),s=new T.Scene(),c=new T.Camera(),rt=new T.WebGLRenderTarget(N,N,{depthBuffer:false}),was=ren.getRenderTarget(),out=[];q.frustumCulled=false;s.add(q);
  for(const k of [0,1]){m.uniforms.k.value=k;ren.setRenderTarget(rt);ren.render(s,c);const o=new Uint8Array(N*N*4);ren.readRenderTargetPixels(rt,0,0,N,N,o);out.push(o);}ren.setRenderTarget(was);rt.dispose();m.dispose();q.geometry.dispose();return out;}
const blob=d=>{const t=atob(d.slice(22)),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return URL.createObjectURL(new Blob([u],{type:'image/png'}));};
// the stills: from grey light to a see-through picture of one colour
export async function cutLight(path,w,cut,names){const im=await loadImage(path),s=im.width/w,c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),st=document.documentElement.style;
  for(const n of names){const [x,y,a,b]=cut[n],W=c.width=Math.round(a*s),H=c.height=Math.round(b*s);g.drawImage(im,x*s,y*s,a*s,b*s,0,0,W,H);const p=g.getImageData(0,0,W,H).data;
    // every part takes the same share of light wherever it lay under the lamp, more of it on edges and scratches than on flat paint
    for(let d=0;d<3;d++){let m=0,z=0;for(let i=d;i<p.length;i+=4)if(p[i]>3){m+=p[i];z++;}const K=Math.min(4,46/Math.max(1,m/z)),A=new Uint8ClampedArray(256);for(let i=0;i<256;i++){const v=i*K/255;A[i]=255*Math.min(.92,v*(.10+2.1*v));}
    for(const h in HUE){const o=g.createImageData(W,H),q=o.data,k=HUE[h];for(let i=0;i<p.length;i+=4){q[i]=k[0];q[i+1]=k[1];q[i+2]=k[2];q[i+3]=A[p[i+d]];}g.putImageData(o,0,0);st.setProperty('--l-'+n+'-'+DIR[d]+h,'url("'+blob(c.toDataURL('image/png'))+'")');}}
    await new Promise(r=>setTimeout(r));}}
export function steelLight(hosts,glass){const L=[];for(const [e,first] of hosts)for(const d of DIR)for(const h in HUE){const i=document.createElement('em');i.className='lx '+d+h;first?e.prepend(i):e.append(i);L.push({s:i.style,k:DIR.indexOf(d)*2+(h==='w'?0:1),v:0});}
  const G=glass.map(e=>{const i=document.createElement('em'),j=document.createElement('em');i.className='rf';i.append(j);e.append(i);return{s:j.style,o:i.style,v:0,x:-1};});
  const want=new Float32Array(6),now=new Float32Array(6),R=new T.Vector3(),UP=new T.Vector3(),f=new T.Vector3(),c=[0,0,0];let F=null,n=0,last=0;
  // light at a place: street light dies away with height, roof signs count near their own height
  const at=(x,y,z,w,k)=>{let u=(x/SPAN+.5)*N|0,v=(z/SPAN+.5)*N|0;if(u<0||v<0||u>=N||v>=N)return;const i=(v*N+u)*4,a=F[0],b=F[1],h=a[i+3]/255*25,e=Math.exp(-Math.max(y-6-h,0)/(16+h*.6))*w,g=Math.exp(-Math.abs(y-b[i+3]/255*64)/14)*w;
    for(let q=0;q<3;q++)c[q]=Math.pow(a[i+q]/255,2)*e+Math.pow(b[i+q]/255,2)*g;put(k);},
    put=k=>{const cold=Math.min(c[2],Math.max(c[1],c[2])),warm=Math.max(0,c[0]-cold*.8);want[k*2]+=warm;want[k*2+1]+=cold;};
  const step=t=>{requestAnimationFrame(step);const W=window.G3,S=window.S;if(!W||!S||!U.lf.value||document.body.classList.contains('fp'))return;if(!F){if(!window.__ready||W.ren.getContext().isContextLost())return;F=readField(W.ren);}
    const dt=Math.min(.1,(t-last)/1000);last=t;R.setFromMatrixColumn(W.cam.matrixWorld,0);UP.setFromMatrixColumn(W.cam.matrixWorld,1);const p=S.p;
    if(t-n>120){n=t;want.fill(0);const x=p.x,y=p.y,z=p.z;for(const [r,w] of [[8,.9],[20,.7],[38,.4]]){at(x-R.x*r,y,z-R.z*r,w,0);at(x+R.x*r,y,z+R.z*r,w,1);}at(x,y,z,1,2);at(x+R.z*12,y,z-R.x*12,.7,2);
      const far=.10*Math.exp(-Math.max(0,y-20)/120);want[4]+=far;want[5]+=far*.6;for(let i=0;i<6;i++)want[i]=1-Math.exp(-want[i]*1.1);
      // the eye adapts: together never more than so much, and what both sides have in common counts less than what sets them apart
      for(let h=0;h<2;h++){const m=Math.min(want[h],want[h+2])*.65;want[h]-=m;want[h+2]-=m;want[h+4]*=.6;}let sum=0;for(let i=0;i<6;i++)sum+=want[i];if(sum>1.7)for(let i=0;i<6;i++)want[i]*=1.7/sum;
      const g=Math.min(.17,.04+.12*(want[0]+want[1]+want[2]+want[3]+want[4]));for(const q of G)if(Math.abs(q.v-g)>.015){q.v=g;q.o.opacity=g.toFixed(2);}}
    // the glass mirrors what is behind the pilot: a full turn runs the strip through four times
    const sl=(((S.yaw||0)/(Math.PI*2)*4)%1+1)%1;for(const q of G)if(Math.abs(q.x-sl)>.0008){q.x=sl;q.s.transform='translateX('+(-50*sl).toFixed(2)+'%)';}
    let fl=[0,0,0];if(U.fln.value)for(let i=0;i<4;i++){const a=U.fl.value[i],b=U.flc.value[i];if(b.x+b.y<=0)continue;f.set(a.x-p.x,a.y-p.y,a.z-p.z);const q=f.lengthSq(),k=(b.x+b.y)*.30/(1+q*a.w*.35);if(k<.01)continue;f.multiplyScalar(1/Math.sqrt(q+.5));const s=f.dot(R),u=f.dot(UP);fl[0]+=k*(.35+Math.max(0,-s));fl[1]+=k*(.35+Math.max(0,s));fl[2]+=k*(.35+Math.max(0,-u));}
    const e=1-Math.exp(-dt*5);for(let i=0;i<6;i++)now[i]+=(want[i]-now[i])*e;for(const q of L){const v=Math.min(1,now[q.k]+(q.k&1?.45:1)*fl[q.k>>1]);if(Math.abs(v-q.v)>.012||v===0&&q.v){q.v=v;q.s.opacity=v.toFixed(3);}}};
  requestAnimationFrame(step);return{now,want};}
// where the stills lie: the same cuts and places as the steel itself in kneeboard.js
export const LIGHT='.lx,.rf,.rf em { position:absolute; pointer-events:none; } .lx { inset:0; opacity:0; will-change:opacity; } .rf { inset:0; overflow:hidden; opacity:0; } .rf em { left:0; top:0; height:100%; width:1000px; background:var(--k-rfl) 0 0/500px 100%; will-change:transform; } #kl .rf em { width:480px; background-size:240px 100%; } #kl .gs .rf,#kl .ga .rf { inset:6px; border-radius:50%; } #kl .mg { left:16px; top:10px; width:140px; height:140px; border-radius:50%; overflow:hidden; } #rd .gg { position:absolute; left:120px; right:130px; top:29px; height:76px; } .touch #rd .gg { left:104px; right:16px; } #kl .lx { inset:-10px 0 0; z-index:1; } #ax .lx { z-index:-1; } .fp .lx,.fp .rf { display:none; }'+
  DIR.flatMap(d=>Object.keys(HUE).map(h=>{const c=d+h,v=n=>'var(--l-'+n+'-'+c+')',cap=[0,1,2,3,4].map(i=>v('off')+' '+(-1+i*52.6)+'px 182px/54px 28px no-repeat').join(',');
    return`#kb .lx.${c} { border:solid transparent; border-width:48px 140px 24px 184px; border-image:${v('hs')} 30.77% 33.33% 15.38% 43.81% fill/48px 140px 24px 184px stretch; } #rd .lx.${c} { border:solid transparent; border-width:64px 122px 64px 112px; border-image:${v('radio')} 50% 27.73% 50% 25.45% fill/64px 122px 64px 112px stretch; } #ax .lx.${c} { border:26px solid transparent; border-image:${v('panel')} 15.66% 12.62% fill/26px stretch; } .touch #kb .lx.${c},.touch #rd .lx.${c} { border-width:20px; border-image:${v('plate')} 28.57% 16.67% fill/20px stretch; }
#kl .lx.${c} { background:${v('ring')} 2px 6px/168px 168px no-repeat,${v('spd')} 174px 0/90px 90px no-repeat,${v('alt')} 174px 89px/90px 90px no-repeat,${cap}; } .touch #kl .lx.${c} { background:${v('ring')} 2px 6px/168px 168px no-repeat,${cap}; } #kt .lx.${c} { inset:-1px 0 0; background:${v('moff')} 0 0/92px 41px no-repeat,${v('count')} 94px 1px/116px 38px no-repeat,${v('rail')} 0 43px/210px 30px no-repeat; }`;})).join('');
