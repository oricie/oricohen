// Where every moving thing was one frame ago. The still city needs nothing: its motion follows from the depth picture and the two cameras.
// What moves by itself (aircraft, cars, trains, people) is drawn once more into a small-format target, only where it is really seen, with its own vertex shader
// so that bones, paths and packed instances land on the same pixels.
import * as T from 'three';
const LAYER=7,FS=`uniform float uSp;varying vec4 vCq,vPq;uniform highp sampler2D tVD;void main(){float d=texelFetch(tVD,ivec2(gl_FragCoord.xy),0).r;if(gl_FragCoord.z>d+fwidth(gl_FragCoord.z)*1.5+2e-7)discard;gl_FragColor=vec4((vCq.xy/vCq.w-vPq.xy/vPq.w)*.5+vec2(uSp,0.),0.,1.);}`;
const NO={value:0},SPIN={value:4}; // rotors carry a mark in their motion (x+4): post.js then lets the kept picture blend their turning
export class Motion{
  constructor(ren,scene){Object.assign(this,{ren,scene,list:[],seen:new WeakSet(),kids:-1,left:0});this.u={tVD:{value:null},uVPc:{value:new T.Matrix4()},uVPp:{value:new T.Matrix4()},uT0:{value:0},uT1:{value:0}};this.t=null;this.warm=4;this.idle=0;this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,format:T.RGFormat,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
    this.nine=new Float32Array([9,9,0,0]);this.cam=new T.PerspectiveCamera();this.cam.matrixAutoUpdate=this.cam.matrixWorldAutoUpdate=false;this.cam.layers.set(LAYER);this.on=true;this.c=new T.Vector3();}
  size(w,h){this.rt.setSize(w,h);}
  // the twin of a material: same vertices, other output
  twin(m,uPM,timed,kind){const k=m.isShaderMaterial?new T.ShaderMaterial({uniforms:m.uniforms,vertexShader:m.vertexShader,fragmentShader:'',defines:{...m.defines}}):new T.MeshStandardMaterial(),u=this.u;k.side=m.side;k.depthTest=k.depthWrite=false;k.fog=false;k.blending=T.NoBlending;k.name='motion';if(m.defines&&!m.isShaderMaterial)k.defines={...k.defines,...m.defines};if(!m.isShaderMaterial&&m.map){k.map=m.map;}k.vertexColors=m.vertexColors;
    const own=m.onBeforeCompile;k.onBeforeCompile=(s,r)=>{own.call(m,s,r);Object.assign(s.uniforms,u,{uPM,uSp:uPM.sp||NO});let v=s.vertexShader;
      const PRE=kind==='batch'?`uniform highp sampler2D uPB;vec3 prevStep(){int i=int(getIndirectIndex(gl_DrawID)+.5);int n=textureSize(uPB,0).x;return texelFetch(uPB,ivec2(i%n,i/n),0).xyz;}\n`:kind==='inst'?'attribute vec3 aStep;\nvec3 prevStep(){return aStep;}\n':'vec3 prevStep(){return vec3(0.);}\n';
      v=v.replace('#include <batching_pars_vertex>','#include <batching_pars_vertex>\n'+PRE);
      v=v.replace('#include <project_vertex>',`#include <project_vertex>
        {vec4 qm=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        qm=instanceMatrix*qm;
        #endif
        #ifdef USE_BATCHING
        qm=batchingMatrix*qm;
        #endif
        vCq=uVPc*(modelMatrix*qm);vPq=uVPp*(uPM*vec4(qm.xyz-prevStep(),1.));}`);
      v='varying vec4 vCq,vPq;uniform mat4 uVPc,uVPp,uPM;\n'+v;
      if(timed)v=v.replace('uniform float t;','uniform float uT0,uT1;float t;').replace(/void main\(\)\s*\{/,'void main1(){')+'\nvoid main(){t=uT0;main1();vec4 p=vPq;t=uT1;main1();vPq=p;}';
      s.vertexShader=v;s.fragmentShader=FS;if(kind==='batch')s.uniforms.uPB=uPM.tex;};
    const key=m.customProgramCacheKey();k.customProgramCacheKey=()=>'mv'+kind+(timed?1:0)+key;return k;}
  // whoever joins after loading (rescued people, slung loads) moves as one piece and shares this one shader, so that nothing is compiled in flight; a point no camera sees has it built with the rest
  plain(uPM){return this.twin(new T.MeshStandardMaterial({side:T.DoubleSide}),uPM,false,'rigid');}
  first(){const g=new T.BufferGeometry();for(const k of['position','normal'])g.setAttribute(k,new T.BufferAttribute(new Float32Array(9),3));const m=this.dot=new T.Mesh(g,this.plain({value:new T.Matrix4()}));m.name='motion dot';m.frustumCulled=false;m.layers.set(LAYER);this.seen.add(m);this.scene.add(m);}
  add(o,timed=false){if(this.seen.has(o))return;this.seen.add(o);const kind=o.isBatchedMesh?'batch':o.isInstancedMesh?'inst':'rigid',e={o,kind,timed,pm:new T.Matrix4().copy(o.matrixWorld),uPM:{value:new T.Matrix4()},live:kind!=='rigid'||timed,fresh:true};
    if(kind==='batch'){const n=Math.ceil(Math.sqrt(o._maxInstanceCount||o.maxInstanceCount)),d=new Float32Array(n*n*4),t=new T.DataTexture(d,n,n,T.RGBAFormat,T.FloatType);t.needsUpdate=true;e.d=d;e.was=new Float32Array(n*n*3);e.nw=0;e.uPM.tex={value:t};e.max=o._maxInstanceCount||o.maxInstanceCount;}
    if(kind==='inst'){const n=o.instanceMatrix.count;e.d=new Float32Array(n*3);e.was=new Float32Array(n*3);e.a=new T.InstancedBufferAttribute(e.d,3);e.a.setUsage(T.DynamicDrawUsage);o.geometry.setAttribute('aStep',e.a);e.nw=0;}
    e.m=this.twin(o.material,e.uPM,timed,kind);this.list.push(e);}
  // a: aircraft and other solid groups; everything under them that writes depth. The cockpit room (no normals) hangs on the camera and needs none: post.hold
  body(g,own=false,spin=[]){g.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o.material.depthWrite!==false&&!o.isInstancedMesh&&o.geometry.attributes.normal){this.add(o);const e=this.list[this.list.length-1];if(own)e.own=true;if(spin.some(q=>q===o.parent)){e.spin=g;e.uPM.sp=SPIN;}}});}
  // looks for the known movers; cheap, and only when the scene has grown
  find(){const n=this.scene.children.length;if(n===this.kids&&++this.idle<90)return;this.idle=0;this.kids=n;for(const o of this.scene.children){if(this.seen.has(o))continue;if(/^(flow|walkers|expressway cars)$/.test(o.name))this.add(o,true);else if(o.name==='trains'&&o.isInstancedMesh)this.add(o);else if(o.isBatchedMesh&&o.name!=='props')this.add(o);else if(o.isGroup)this.body(o);}}
  // instances are packed anew each frame, so match them with last frame's list: the same order with a few come and gone
  match(e){const o=e.o,M=e.kind==='batch'?o._matricesTexture.image.data:o.instanceMatrix.array,n=Math.min(e.max||o.count,e.kind==='batch'?o._instanceInfo.length:o.count),W=e.was,D=e.d,s=e.kind==='batch'?4:3,L=this.left;let j=0;
    for(let i=0;i<n;i++){const x=M[i*16+12],y=M[i*16+13],z=M[i*16+14];let hit=-1;for(let q=0;q<14;q++){const k=j+(q&1?-(q+1>>1):q>>1);if(k<0||k>=e.nw)continue;const a=W[k*3]-x,b=W[k*3+1]-y,c=W[k*3+2]-z;if(a*a+b*b+c*c<L){hit=k;break;}}
      if(hit>=0){D[i*s]=x-W[hit*3];D[i*s+1]=y-W[hit*3+1];D[i*s+2]=z-W[hit*3+2];j=hit+1;}else{D[i*s]=D[i*s+1]=D[i*s+2]=0;j=Math.min(j+1,e.nw);}}
    for(let i=0;i<n;i++){W[i*3]=M[i*16+12];W[i*3+1]=M[i*16+13];W[i*3+2]=M[i*16+14];}e.nw=n;if(e.a)e.a.needsUpdate=true;else e.uPM.tex.value.needsUpdate=true;}
  // cam carries the shaken projection of this frame; now and was: view-projection without the shake
  render(cam,D,now,was,time,dt){const{ren,u,rt}=this,g=ren.getContext();if(!this.dot)this.first();this.find();const old=this.t===null||time<this.t||time-this.t>.25;u.tVD.value=D;u.uVPc.value.copy(now);u.uVPp.value.copy(was);u.uT1.value=time;u.uT0.value=old?time:this.t;this.t=time;this.left=Math.max(.2,(dt*75)**2);let any=0;this.warm--;this.dot.visible=this.warm>=0;
    for(const e of this.list){const o=e.o;let vis=o.visible,p=o.parent;while(vis&&p){vis=p.visible;p=p.parent;}
      if(e.kind==='rigid'&&!e.timed){const a=e.pm.elements,b=o.matrixWorld.elements;let d=0;for(let i=0;i<16;i++)d+=Math.abs(a[i]-b[i]);if(e.spin){ // rotors: the eye follows the aircraft, not the blade. Handing on only the motion of the aircraft lets the kept picture blend their turning into a soft whirl
          const w=e.spin.matrixWorld,q=e.sp||(e.sp=w.clone()),k=e.sq||(e.sq=new T.Matrix4());k.copy(w).invert().premultiply(q).multiply(o.matrixWorld);e.uPM.value.copy(e.fresh||old?o.matrixWorld:k);q.copy(w);e.pm.copy(o.matrixWorld);e.fresh=!vis;}else{
        e.uPM.value.copy(e.fresh||old||d>40?o.matrixWorld:e.pm);e.pm.copy(o.matrixWorld);e.fresh=!vis;}if(d<1e-6&&this.warm<=0&&!e.own)vis=false;}
      else{e.uPM.value.copy(o.matrixWorld);if(!e.timed&&vis)this.match(e);}
      e.go=vis;if(vis){any++;if(!e.drawn){e.drawn=true;if(this.warm<=0&&e.kind==='rigid'&&!e.timed&&!o.isSkinnedMesh)e.m=this.plain(e.uPM);}e.keep=o.material;o.material=e.m;o.layers.enable(LAYER);}}
    ren.setRenderTarget(rt);g.clearBufferfv(g.COLOR,0,this.nine);
    if(any||this.dot.visible){const c=this.cam,s=this.scene,au=s.matrixWorldAutoUpdate,ac=ren.autoClear;c.matrixWorld.copy(cam.matrixWorld);c.matrixWorldInverse.copy(cam.matrixWorldInverse);c.projectionMatrix.copy(cam.projectionMatrix);c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);c.near=cam.near;c.far=cam.far;s.matrixWorldAutoUpdate=false;ren.autoClear=false;ren.render(s,c);ren.autoClear=ac;s.matrixWorldAutoUpdate=au;for(const e of this.list)if(e.go){e.o.material=e.keep;e.o.layers.disable(LAYER);}}}
}
