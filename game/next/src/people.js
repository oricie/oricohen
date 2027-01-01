// Everybody on the ground: 27 baked characters (tools/cast.py, tools/bake.js), three levels each, skinned on the GPU, all in one draw.
import * as T from 'three';import {U,lit,loadImage} from './world.js';import {buf,vcol} from './util.js';
const NB=22,MAX=760;
export let PEOPLE=null;
async function open(){const z=new Uint8Array(await buf('assets/people.bin'));const b=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),l=new DataView(b).getUint32(0,true);return{b:new Uint8Array(b,4+l),H:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l)))};}
const col=(b,o,n,w,un)=>{const N=n*w,out=new Int32Array(N);for(let c=0;c<w;c++){let l=0;for(let i=0;i<n;i++){const k=o+c*n+i,q=b[k]|b[k+N]<<8;l=l+((q>>>1)^-(q&1))<<16>>16;out[i*w+c]=un?l&65535:l;}}return out;};
export async function loadPeople(scene){
  const [{b,H},img]=await Promise.all([open(),loadImage('assets/people.webp')]);
  let F=0,nv=0,ni=0;for(const h of H){h.row=F;F+=h.f;for(const l of h.lv){nv+=l.n;ni+=l.t;}}
  // clips: one row per frame, a 3x4 matrix per bone
  const XR=72;/* room for movements made here (exit.js) */let xr=F;const B=new Float32Array(NB*3*(F+XR)*4);for(const h of H){const f=col(b,h.fr,h.f,NB*7);for(let r=0;r<h.f;r++)for(let j=0;j<NB;j++){const o=(r*NB+j)*7,x=f[o]/32767,y=f[o+1]/32767,z=f[o+2]/32767,w=f[o+3]/32767,k=((h.row+r)*NB*3+j*3)*4;
    B[k]=1-2*(y*y+z*z);B[k+1]=2*(x*y-z*w);B[k+2]=2*(x*z+y*w);B[k+3]=f[o+4]/8192;B[k+4]=2*(x*y+z*w);B[k+5]=1-2*(x*x+z*z);B[k+6]=2*(y*z-x*w);B[k+7]=f[o+5]/8192;B[k+8]=2*(x*z-y*w);B[k+9]=2*(y*z+x*w);B[k+10]=1-2*(x*x+y*y);B[k+11]=f[o+6]/8192;}}
  const tb=new T.DataTexture(B,NB*3,F+XR,T.RGBAFormat,T.FloatType);tb.needsUpdate=true;
  const D=new Float32Array(MAX*8),td=new T.DataTexture(D,2,MAX,T.RGBAFormat,T.FloatType);td.needsUpdate=true;
  const map=new T.Texture(img);map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;map.needsUpdate=true;
  const m=lit(new T.MeshStandardMaterial({roughness:.85,map,side:T.DoubleSide,envMapIntensity:.7}),{k:3.1,fall:60,key:'ppl'});m.userData.noDepthFirst=true;
  vcol(m,s=>{Object.assign(s.uniforms,{tB:{value:tb},tD:{value:td}});
    s.vertexShader=`attribute vec4 aJ,aW;uniform sampler2D tB,tD;varying vec4 vT;varying float vA;flat varying int vK;varying vec3 vB;vec3 gp,gn;
      void pose(){int id=int(getIndirectIndex(gl_DrawID)+.5);vec4 d=texelFetch(tD,ivec2(0,id),0);vec4 A=vec4(0.),B=vec4(0.),C=vec4(0.);
        for(int i=0;i<3;i++){float w=aW[i];if(w<.004)continue;int j=int(aJ[i]+.5)*3;ivec2 a=ivec2(j,int(d.x)),b=ivec2(j,int(d.y));
          A+=w*mix(texelFetch(tB,a,0),texelFetch(tB,b,0),d.z);B+=w*mix(texelFetch(tB,a+ivec2(1,0),0),texelFetch(tB,b+ivec2(1,0),0),d.z);C+=w*mix(texelFetch(tB,a+ivec2(2,0),0),texelFetch(tB,b+ivec2(2,0),0),d.z);}
        vec4 p=vec4(position,1.);gp=vec3(dot(A,p),dot(B,p),dot(C,p));gn=vec3(dot(A.xyz,normal),dot(B.xyz,normal),dot(C.xyz,normal));vT=texelFetch(tD,ivec2(1,id),0);vA=aW.w;vK=int(aJ.w+.5);vB=position;}
      `+s.vertexShader.replace('#include <beginnormal_vertex>','pose();vec3 objectNormal=normalize(gn+1e-5);').replace('#include <begin_vertex>','vec3 transformed=gp;').replace('vec4 q=vec4(transformed,1.);','vec4 q=batchingMatrix*vec4(transformed,1.);');
    s.vertexShader=s.vertexShader.replace('attribute vec4 aJ,aW;','').replace('#include <batching_pars_vertex>','#include <batching_pars_vertex>\n#define PPL\n');
    // the helper needs the batching functions above it
    {const i=s.vertexShader.indexOf('uniform sampler2D tB,tD;'),j=s.vertexShader.indexOf('}\n',s.vertexShader.indexOf('vK=int('))+2,h=s.vertexShader.slice(i,j);s.vertexShader='attribute vec4 aJ,aW;\n'+s.vertexShader.slice(0,i)+s.vertexShader.slice(j).replace('#define PPL\n',h);}
    s.fragmentShader='float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float fn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}varying vec3 vB;varying vec4 vT;varying float vA;flat varying int vK;\n'+s.fragmentShader.replace('#include <map_fragment>',`{vec4 t=texture2D(map,vMapUv);if(vK==3&&t.a<.42)discard;vec3 c=t.rgb;if(vK==1)c*=vT.rgb*1.35;if(vK==5||vK==2)c*=vec3(1.05,1.,.97);diffuseColor.rgb=c*mix(vK==5?.6:.35,1.,vA);float mx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));diffuseColor.rgb*=mix(1.,.5,smoothstep(.12,.7,mx));if(vT.a>.5&&(vK==0||vK==4)){float g=dot(diffuseColor.rgb,vec3(.3,.55,.15)),w=fn(vB*vec3(11.,8.,11.)+3.);diffuseColor.rgb=mix(vec3(g),diffuseColor.rgb,.50)*vec3(.55,.61,.52)*(.74+.5*w);}if(vT.a>.5&&vB.y<.13)diffuseColor.rgb=vec3(.016,.015,.014)*(.8+.6*vB.y/.13);/* black boots */if(vT.a>.5&&(vK==5||vK==2))diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.62);/* the crew's flying suits: sage green aramid, washed out, not grass */}`)
      .replace('#include <normal_fragment_maps>',`if(vK<2){ // cloth falls in soft folds: slanted value noise over the bind pose, fading with distance
        float f=fn(vB*vec3(15.,6.5,15.)+vB.y*vec3(4.,0.,-4.))+.45*fn(vB*vec3(34.,17.,34.)+7.);if(vT.a>.5){float y=vB.y,x=abs(vB.x),arm=smoothstep(.20,.26,x)*smoothstep(1.0,1.1,y),z=(1.-arm)*(exp(-pow((y-.55)/.075,2.))+.8*exp(-pow((y-.90)/.055,2.))+1.1*exp(-pow((y-.20)/.085,2.))+.8*exp(-pow((y-1.06)/.05,2.)))+arm*(exp(-pow((x-.355)/.055,2.))+.9*exp(-pow((x-.46)/.03,2.)));/* cloth gathers over boot, knee, groin, belt, elbow, cuff */f+=z*.42*sin((arm>.5?x:y)*88.+fn(vB*vec3(19.,13.,19.))*9.);}float dz=length(vViewPosition),k=.011*smoothstep(26.,2.,dz)+.012*smoothstep(10.,3.,dz);vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(normal-sign(dt)*k*(dFdx(f)*r1+dFdy(f)*r2)/max(abs(dt),1e-9));}`)
      .replace('#include <opaque_fragment>','if(vT.a>.5){float g=dot(outgoingLight,vec3(.3,.55,.15));outgoingLight=mix(vec3(g),outgoingLight,vK==0||vK==4?.52:.80);}\n#include <opaque_fragment>')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=vK==4?.32:vK==3?.5:vK==5||vK==2?.56:.88;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        {vec3 V=normalize(cameraPosition-vWp),wn=inverseTransformDirection(normal,viewMatrix);float ndv=clamp(dot(V,wn),0.,1.);vec3 bk=texture2D(uLF,(vWp.xz-V.xz*7.)*uLFs.x+.5).rgb,sd=texture2D(uLF,(vWp.xz+reflect(-V,wn).xz*9.)*uLFs.x+.5).rgb;
         totalEmissiveRadiance+=(diffuseColor.rgb*.75+.035)*bk*pow(1.-ndv,2.6)*2.6*vA;                      // light from behind catches the edges
         if(vK>=3)totalEmissiveRadiance+=sd*(vK==4?.16:vK==5?.045:.05)*(.25+.75*pow(1.-ndv,3.))*vA;          // sheen on leather, visor, hair, skin
         if(vK==5||vK==2)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.055,.04)*vA;}`);});
  m.customProgramCacheKey=()=>'ppl';
  const M=new T.BatchedMesh(MAX,nv,ni,m);M.frustumCulled=false;M.name='people';
  for(const h of H)h.g=h.lv.map(l=>{const g=new T.BufferGeometry(),n=l.n,p=col(b,l.p,n,3),u=col(b,l.u,n,2,1),r=col(b,l.nr,n,3),a=col(b,l.ao,n,1),k=col(b,l.k,n,1),j=col(b,l.j,n,3),w=col(b,l.w,n,3),J=new Uint8Array(n*4),W=new Uint8Array(n*4);for(let i=0;i<n;i++){for(let q=0;q<3;q++){J[i*4+q]=j[i*3+q];W[i*4+q]=w[i*3+q];}J[i*4+3]=k[i];W[i*4+3]=a[i];}
    g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,x=>x/8192),3));g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(r),3,true));g.setAttribute('uv',new T.BufferAttribute(Uint16Array.from(u),2,true));g.setAttribute('aJ',new T.BufferAttribute(J,4));g.setAttribute('aW',new T.BufferAttribute(W,4,true));g.setIndex(new T.BufferAttribute(Uint32Array.from(col(b,l.ix,l.t,1,1)),1));return M.addGeometry(g);});
  const slots=[];for(let i=0;i<MAX;i++){slots.push(M.addInstance(H[0].g[2]));M.setVisibleAt(i,false);}scene.add(M);
  const mt=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),s=new T.Vector3(),live=new Uint8Array(MAX),was=new Int32Array(MAX).fill(-1);let n=0,max=0;
  // immediate mode: each frame begin(), put() everyone who may be seen, end(). ph: 0..1 through the clip
  // whoever the game adds after the crowd is remembered, so that a paused frame (dt 0, no game.update) can draw them again
  const EX=Array.from({length:40},()=>[]);let ne=0,late=false;
  PEOPLE={mesh:M,H,
    // a movement of our own: rows of 22 bones x 12 numbers (the top three lines of each matrix). row(): one that is there already
    // where a bone is now, for things that hang on it
    bone(k,clip,ph,j,m){const h=H[k],a=h.clips[clip],f=(ph-Math.floor(ph))*a[1],r=Math.floor(f),u=f-r,o=((h.row+a[0]+r)*NB+j)*12,q=((h.row+a[0]+(r+1)%a[1])*NB+j)*12,e=m.elements;for(let i=0;i<3;i++)for(let c=0;c<4;c++)e[c*4+i]=B[o+i*4+c]*(1-u)+B[q+i*4+c]*u;e[3]=e[7]=e[11]=0;e[15]=1;return m;},
    row:(k,r)=>B.subarray((H[k].row+r)*NB*12,(H[k].row+r+1)*NB*12),clip(k,name,rows,dur){if(xr+rows.length>F+XR)return;H[k].clips[name]=[xr-H[k].row,rows.length,dur];for(const r of rows)B.set(r,xr++*NB*12);tb.needsUpdate=true;},
    by:Object.fromEntries(H.map((h,i)=>[h.n,i])),begin(){n=0;late=false;},again(){const m=ne;for(let i=0;i<m;i++){const e=EX[i];ne=i;this.put(e[0],e[1],e[2],e[3],e[4],e[5],e[6],e[7],e[8],e[9]);}ne=m;this.end();},room:()=>n<MAX,count:()=>n,
    put(k,x,y,z,ry,clip,ph,c,sc=1,near=0){if(n>=MAX)return;if(late&&ne<40){const e=EX[ne++];e[0]=k;e[1]=x;e[2]=y;e[3]=z;e[4]=ry;e[5]=clip;e[6]=ph;e[7]=c;e[8]=sc;e[9]=near;}const h=H[k],a=h.clips[clip]||h.clips.idle,i=n++;const cx=U.view?U.view.x:U.eye.value.x,cy=U.view?U.view.y:U.eye.value.y,cz=U.view?U.view.z:U.eye.value.z,d=(x-cx)**2+(z-cz)**2+(y-cy)**2;const lv=d<(near>1?3600:near?1600:625)?0:d<(near>1?1e5:3600)?1:2,g=h.g[lv];if(was[i]!==g){M.setGeometryIdAt(i,g);was[i]=g;}
      mt.compose(v.set(x,y,z),q.setFromEuler(e.set(0,ry,0)),s.setScalar(sc));M.setMatrixAt(i,mt);const f=(ph-Math.floor(ph))*a[1],r=Math.floor(f),o=i*8;D[o]=h.row+a[0]+r;D[o+1]=h.row+a[0]+(r+1)%a[1];D[o+2]=f-r;D[o+3]=0;D[o+7]=near>1?1:0;if(c){D[o+4]=c.r;D[o+5]=c.g;D[o+6]=c.b;}},
    crowdDone(hold){this.end();late=true;if(hold)this.again();else ne=0;},
    end(){for(let i=0;i<Math.max(n,max);i++){const w=i<n?1:0;if(w!==live[i]){M.setVisibleAt(i,!!w);live[i]=w;}}max=n;M.visible=n>0;td.needsUpdate=true;}};
  return PEOPLE;}
