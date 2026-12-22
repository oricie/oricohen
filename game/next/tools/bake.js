import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MeshoptSimplifier as M} from 'meshoptimizer';
window.bake=async(files,TRI)=>{await M.ready;const L=new GLTFLoader(),out=[];
 for(const f of files){const g=await L.loadAsync('/'+f);g.scene.updateMatrixWorld(true);const ms=[];g.scene.traverse(m=>{if(m.isSkinnedMesh&&!/phone/i.test(m.name+m.material.name))ms.push(m);});
  const V=[],I=[],C=[],src=[];const cv=document.createElement('canvas');
  for(const m of ms){const ge=m.geometry,n=ge.attributes.position.count,uv=ge.attributes.uv,map=m.material.map;let px=null,W=0,H=0;if(map&&map.image){W=Math.min(512,map.image.width);H=Math.min(512,map.image.height);cv.width=W;cv.height=H;const x=cv.getContext('2d',{willReadFrequently:true});x.clearRect(0,0,W,H);x.drawImage(map.image,0,0,W,H);px=x.getImageData(0,0,W,H).data;}
   const b=V.length/3,mc=m.material.color.clone().convertLinearToSRGB(),v=new T.Vector3();
   for(let i=0;i<n;i++){m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);V.push(v.x,v.y,v.z);let c=[mc.r,mc.g,mc.b];if(px&&uv){const u=((uv.getX(i)%1)+1)%1,w=((uv.getY(i)%1)+1)%1,o=((Math.min(H-1,w*H|0))*W+Math.min(W-1,u*W|0))*4;c=[c[0]*px[o]/255,c[1]*px[o+1]/255,c[2]*px[o+2]/255];}C.push(...c);src.push([m,i]);}
   const ix=ge.index;for(let i=0;i<ix.count;i++)I.push(b+ix.getX(i));}
  // weld by position+colour so simplification can cross uv seams
  const key=new Map(),rm=[];const n=V.length/3;for(let i=0;i<n;i++){const k=[V[i*3],V[i*3+1],V[i*3+2]].map(x=>x.toFixed(3)).join();if(!key.has(k))key.set(k,i);rm[i]=key.get(k);}
  const idx=new Uint32Array(I.map(i=>rm[i]));const pos=new Float32Array(V);let r,err,q=TRI;for(let k=0;k<14;k++){[r,err]=M.simplifySloppy(idx,pos,3,null,Math.floor(q)*3,1);if(r.length>=TRI*3*.7)break;q*=1.35;}
  const skin=m=>/skin|body|eye|teeth|human|tongue/i.test(m.material.name+m.name),gar=[];src.forEach(([m,i],o)=>{if(!skin(m))gar.push(o);});if(!window._n){window._n=1;console.log('MATS '+ms.map(m=>m.name+'/'+m.material.name).join(' , '));}
  const fix=o=>{if(!skin(src[o][0]))return o;let b=o,d=.045*.045;for(const q of gar){const e=(V[q*3]-V[o*3])**2+(V[q*3+1]-V[o*3+1])**2+(V[q*3+2]-V[o*3+2])**2;if(e<d){d=e;b=q;}}return b;};
  const used=[...new Set(r)],mp=new Map(used.map((o,i)=>[o,i]));const mix=new T.AnimationMixer(g.scene),frames=[];const v=new T.Vector3();
  const snap=()=>{g.scene.updateMatrixWorld(true);ms.forEach(m=>m.skeleton.update());const P=[];for(const o of used){const [m,i]=src[o];m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);P.push(v.x,v.y,v.z);}frames.push(P);};
  const clip=n=>g.animations.find(a=>a.name.toLowerCase().replace(/[^a-z]/g,'').startsWith(n));const names=g.animations.map(a=>a.name);
  const play=(n,k)=>{const c=clip(n);if(!c)return;mix.stopAllAction();const a=mix.clipAction(c);a.reset().play();for(let i=0;i<k;i++){mix.setTime(c.duration*i/k);snap();}};play('walk',12);play('idle',1);play('idle',1);
  out.push({n:used.length,idx:r.map?Array.from(r).map(o=>mp.get(o)):[],col:used.map(fix).flatMap(o=>[C[o*3],C[o*3+1],C[o*3+2]]),frames,err,names,dur:clip('walk')?.duration});}
 return out;};window.ok=1;
