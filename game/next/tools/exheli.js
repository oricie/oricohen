const {launch,open}=require('/home/user/oricohen/game/qa/lib');const fs=require('fs');
(async()=>{const b=await launch();const p=await open(b,'/home/user/oricohen/game/index.html',{vp:{width:320,height:180}});
const r=await p.evaluate(()=>{heli.position.set(0,0,0);heli.rotation.set(0,0,0);rotor.rotation.set(0,0,0);tailRotor.rotation.set(0,0,0);heli.updateMatrixWorld(true);
 const G={};const add=(k,m,inv)=>{let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(inv?new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld):m.matrixWorld);if(m.matrixWorld.determinant()<0){const q=g.attributes.position.array;for(let i=0;i<q.length;i+=9)for(let j=0;j<3;j++){const t=q[i+3+j];q[i+3+j]=q[i+6+j];q[i+6+j]=t;}g.computeVertexNormals();}
   const o=G[k]=G[k]||{p:[],n:[],c:[]};const c=m.material.color||{r:.1,g:.1,b:.1};const P=g.attributes.position.array,N=g.attributes.normal.array;for(let i=0;i<P.length;i++){o.p.push(+P[i].toFixed(3));o.n.push(+N[i].toFixed(2));}for(let i=0;i<P.length/3;i++)o.c.push(+c.r.toFixed(3),+c.g.toFixed(3),+c.b.toFixed(3));};
 const ri=rotor.matrixWorld.clone().invert(),ti=tailRotor.matrixWorld.clone().invert();
 heli.traverse(m=>{if(!m.isMesh||m===disc)return;let a=m,w='body',inv=null;while(a){if(a===rotor){w='rotor';inv=ri;}if(a===tailRotor){w='tail';inv=ti;}a=a.parent;}
  if(w==='body'){if(m===navR||m===navG||m===strobe)return;if(m.geometry.type==='PlaneGeometry')return;if(m.material.type==='MeshPhysicalMaterial')w='glass';}add(w,m,inv);});
 const v=o=>{const q=new THREE.Vector3();o.getWorldPosition(q);return q.toArray();};return {G,rotor:v(rotor),tail:v(tailRotor),navR:v(navR),navG:v(navG),strobe:v(strobe)};});
fs.writeFileSync('/home/user/oricohen/game/next/assets/heli.json',JSON.stringify(r));for(const k in r.G)console.log(k,r.G[k].p.length/9,'tris');console.log(r.rotor,r.tail);await b.close();})();
