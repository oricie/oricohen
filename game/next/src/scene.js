// Culling and the two extra views of the city: chunked static instances, street mirror, cached shadow map.
import * as T from 'three';import {U} from './world.js';
const _b=new T.Box3(),_m=new T.Matrix4(),_v=new T.Vector3();
export class City{ // splits every big static instanced mesh into cells so that each pass draws only the blocks it can see
  constructor(scene){this.list=[];
    // big walls are laid down as depth first, so the costly facade shader runs once per pixel however many blocks stand behind each other.
    // A material that moves its vertices or cuts holes must set userData.noDepthFirst.
    const pre=new T.MeshBasicMaterial({colorWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4});this.scene=scene;const S=[];scene.traverse(o=>{if(o.isInstancedMesh&&o.count>1000)S.push(o);});
    for(const m of S){const n=m.count,w=m.castShadow&&n<15000?216:290,M=m.instanceMatrix.array,cells=new Map();
      for(let i=0;i<n;i++){const x=M[i*16+12],z=M[i*16+14];let k;if(Math.abs(x)<420&&Math.abs(z)<435)k=Math.floor((x+430)/w)+'_'+Math.floor((z+435)/w);else k='o'+Math.floor((Math.atan2(z,x)/6.28319+.5)*4);(cells.get(k)||cells.set(k,[]).get(k)).push(i);}
      m.geometry.computeBoundingBox();const small=n>15000||m.material.isMeshBasicMaterial;
      for(const [k,ix] of cells){const g=new T.BufferGeometry();g.index=m.geometry.index;for(const a in m.geometry.attributes){const A=m.geometry.attributes[a];if(A.isInstancedBufferAttribute){const s=A.itemSize,d=new A.array.constructor(ix.length*s);ix.forEach((i,j)=>{for(let q=0;q<s;q++)d[j*s+q]=A.array[i*s+q];});g.setAttribute(a,new T.InstancedBufferAttribute(d,s,A.normalized));}else g.setAttribute(a,A);}
        const c=new T.InstancedMesh(g,m.material,ix.length),box=new T.Box3();ix.forEach((i,j)=>{for(let q=0;q<16;q++)c.instanceMatrix.array[j*16+q]=M[i*16+q];box.union(_b.copy(m.geometry.boundingBox).applyMatrix4(_m.fromArray(M,i*16)));});
        c.boundingBox=box;c.boundingSphere=box.getBoundingSphere(new T.Sphere());c.matrixAutoUpdate=false;c.receiveShadow=m.receiveShadow;c.renderOrder=m.renderOrder;c.name=m.name;
        const far=k[0]==='o';if(m.castShadow&&!far)c.layers.enable(2);c.userData.cast=m.castShadow&&!far;c.castShadow=false;m.parent.add(c);let d=null;if(m.castShadow&&!small&&!m.material.userData.noDepthFirst){d=new T.InstancedMesh(g,pre,ix.length);d.instanceMatrix=c.instanceMatrix;d.boundingBox=box;d.boundingSphere=c.boundingSphere;d.matrixAutoUpdate=false;d.renderOrder=-50;d.name='depth';m.parent.add(d);}this.list.push({c,d,box,small});}
      m.removeFromParent();m.userData.chunks=true;}
    this.f=new T.Frustum();this.p=new T.Matrix4();
    // everybody may ask whether a thing on the street can be seen this frame
    U.vis=(x,z,r=1)=>{const p=this.f.planes;for(let i=0;i<4;i++){const q=p[i];if(q.normal.x*x+q.normal.z*z+q.constant+q.normal.y*(q.normal.y>0?4:0)<-r)return false;}return true;};}
  cull(cam,opt){const f=this.f.setFromProjectionMatrix(this.p.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)),e=cam.matrixWorld.elements;_v.set(e[12],e[13],e[14]);
    for(const q of this.list){let v=f.intersectsBox(q.box);if(v&&q.small)v=!opt&&q.box.distanceToPoint(_v)<this.detail;q.c.visible=v;if(q.d)q.d.visible=v;}}
  all(v){for(const q of this.list){q.c.visible=v;if(q.d)q.d.visible=v;}}
}
City.prototype.detail=420;

export class Mirror{ // the street seen from below. Only the part of the screen where ground shows is rendered, so its pixels are all useful.
  constructor(ren,scene,city,hide){Object.assign(this,{r:ren,s:scene,city,hide,far:700});const c=this.cam=new T.PerspectiveCamera();c.matrixAutoUpdate=c.matrixWorldAutoUpdate=false;
    this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});U.refl.value=this.rt.texture;this.lp=new T.Vector3(1e9,0,0);this.ld=new T.Vector3();this.p=new T.Vector3();this.d=new T.Vector3();this.u=new T.Vector3();this.t=new T.Vector3();this.B=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);this.top=1;}
  size(w,h){this.rt.setSize(Math.max(2,w|0),Math.max(2,h|0));this.lp.x=1e9;}
  ground(cam){ // highest screen row (ndc) that can show ground
    const e=cam.matrixWorld.elements,t=Math.tan(cam.fov*Math.PI/360),a=t*cam.aspect;if(e[5]<.08)return 1;let y=-9;for(const x of [-1,1])y=Math.max(y,(e[9]-e[1]*a*x)/(e[5]*t));return Math.min(1,y+.05);}
  moved(cam){cam.getWorldPosition(this.p);cam.getWorldDirection(this.d);return this.p.distanceToSquared(this.lp)>16||this.d.dot(this.ld)<.985;}
  render(cam,crop=true){let top=this.ground(cam);if(top<=-.98)return false;const{cam:c,p,d,u}=this;cam.getWorldPosition(p);cam.getWorldDirection(d);this.lp.copy(p);this.ld.copy(d);
    c.fov=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*1.06)*57.29578;c.aspect=cam.aspect;c.near=cam.near;c.far=this.far;c.updateProjectionMatrix();
    if(crop&&top<.96){top=Math.min(1,Math.ceil(top/1.06*16+.5)/16);const P=c.projectionMatrix.elements,s=(top+1)/2,k=(top-1)/2;for(let i=0;i<4;i++)P[i*4+1]=(P[i*4+1]-k*P[i*4+3])/s;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();}
    u.set(0,1,0).applyQuaternion(cam.quaternion);p.y*=-1;d.y*=-1;u.y*=-1;c.matrixWorld.lookAt(p,this.t.copy(p).add(d),u);c.matrixWorld.setPosition(p);c.matrixWorldInverse.copy(c.matrixWorld).invert();
    U.reflM.value.copy(this.B).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.city.cull(c,this.p.y<-14||!!this.city.near);for(const o of this.hide)o.visible=false;const r=this.r,o=r.getRenderTarget();r.setRenderTarget(this.rt);r.clear();const L=this.lampH,h0=L&&L.value;if(L)L.value=this.rt.height*.5;r.render(this.s,c);if(L)L.value=h0;r.setRenderTarget(o);for(const o of this.hide)o.visible=true;return true;}
}

export class Shadow{ // static buildings are drawn into a kept depth map only when the window moves; cars and aircraft are added on top of a copy of it
  constructor(ren,scene,light,city,dir){Object.assign(this,{r:ren,s:scene,l:light,city,dir:dir.clone().normalize(),ext:130,at:new T.Vector3(1e9,0,0),keep:null,ok:true,refreshes:0});light.layers.enable(4);this.nc=new T.PerspectiveCamera();this.nc.layers.set(4);this.one=new T.WebGLRenderTarget(1,1);this.c=new T.Vector3();
    this.x=new T.Vector3(0,1,0).cross(this.dir).normalize();this.y=this.dir.clone().cross(this.x);
    // three clears the shadow map before filling it: at that moment put the kept buildings in instead
    const cl=ren.clear;ren.clear=(a,b,c)=>{const m=light.shadow.map;if(this.lay&&m&&ren.getRenderTarget()===m){this.lay=false;this.blit(this.keep,m);ren.state.bindFramebuffer(ren.getContext().FRAMEBUFFER,ren.properties.get(m).__webglFramebuffer);}else cl.call(ren,a,b,c);};}
  setup(size,ext){const l=this.l.shadow;this.ext=ext;if(l.mapSize.x!==size){l.mapSize.set(size,size);if(this.keep){this.keep.depthTexture.dispose();this.keep.dispose();this.keep=null;}}Object.assign(l.camera,{left:-ext,right:ext,top:ext,bottom:-ext,near:10,far:900});l.camera.updateProjectionMatrix();l.bias=-.0005;l.normalBias=ext/size*4;this.at.x=1e9;}
  blit(a,b){const r=this.r,g=r.getContext(),p=r.properties,n=a.width;r.state.bindFramebuffer(g.READ_FRAMEBUFFER,p.get(a).__webglFramebuffer);r.state.bindFramebuffer(g.DRAW_FRAMEBUFFER,p.get(b).__webglFramebuffer);g.disable(g.SCISSOR_TEST);g.blitFramebuffer(0,0,n,n,0,0,n,n,g.DEPTH_BUFFER_BIT,g.NEAREST);}
  update(q,ahead){const{l,r,c}=this;c.copy(q);if(ahead)c.addScaledVector(ahead,this.ext*.35);const step=this.ext*.22;
    if(Math.abs(c.x-this.at.x)>step||Math.abs(c.z-this.at.z)>step||Math.abs(c.y-this.at.y)>60){ // move the window by whole texels, so edges do not crawl
      const tx=2*this.ext/l.shadow.mapSize.x,a=Math.round(c.dot(this.x)/tx)*tx,b=Math.round(c.dot(this.y)/tx)*tx,w=c.dot(this.dir);this.at.copy(c);l.target.position.copy(this.x).multiplyScalar(a).addScaledVector(this.y,b).addScaledVector(this.dir,w);l.position.copy(l.target.position).addScaledVector(this.dir,420);l.updateMatrixWorld();l.target.updateMatrixWorld();this.fixed();}
    this.lay=!!this.keep;r.shadowMap.needsUpdate=true;}
  fixed(){const{l,r,city}=this;this.lay=false;this.refreshes++;const fr=l.shadow.camera;l.shadow.updateMatrices(l);const f=l.shadow.getFrustum(0);if(city.shade)city.shade(f);for(const q of city.list){q.v=q.c.visible;if(city.shade){q.c.castShadow=q.c.userData.cast;q.c.visible=q.v&&q.c.castShadow;continue;}q.c.visible=q.c.userData.cast&&f.intersectsBox(q.box);q.c.castShadow=q.c.userData.cast;}
    fr.layers.set(2);const o=r.getRenderTarget();r.setRenderTarget(this.one);r.shadowMap.needsUpdate=true;r.render(this.s,this.nc);fr.layers.set(0);const m=l.shadow.map;
    if(!this.keep){this.keep=new T.WebGLRenderTarget(m.width,m.height);const d=this.keep.depthTexture=new T.DepthTexture(m.width,m.height,T.UnsignedIntType);d.format=T.DepthFormat;d.minFilter=d.magFilter=T.NearestFilter;r.initRenderTarget(this.keep);}
    this.blit(m,this.keep);r.setRenderTarget(o);for(const q of city.list){q.c.visible=q.v;q.c.castShadow=false;}if(city.shaded)city.shaded();}
}
