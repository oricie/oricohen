import * as T from 'three';import {U,lit,SX,SZ,R,Inst,loadImage} from './world.js';import {buf,vcol} from './util.js';
// ---------- cars: smooth late-80s saloons and boxy vans, lofted ----------
function carGeo(kind){const van=kind===1,L=van?4.3:4.65,W=van?1.66:1.69,Ht=van?1.92:1.4;const P=[],N=[],C=[],I=[];
  // stations: z, floor, belt, top (roof line; equal to belt outside the cabin), half width at belt
  const st=van?[[-.5,.45,.8,.8,.74],[-.485,.3,.95,.98,.80],[-.46,.24,1.02,1.12,.83],[-.36,.22,1.05,1.86,.83],[-.2,.22,1.05,1.92,.83],[.2,.22,1.05,1.92,.83],[.45,.22,1.05,1.9,.83],[.49,.28,1.05,1.2,.82],[.5,.45,.95,.95,.78]]
   :[[-.5,.42,.62,.62,.72],[-.485,.27,.7,.7,.80],[-.44,.2,.76,.77,.835],[-.22,.18,.86,.88,.845],[-.17,.18,.88,.92,.845],[-.03,.18,.9,1.36,.845],[.08,.18,.9,1.4,.845],[.2,.18,.9,1.38,.845],[.335,.18,.9,.98,.845],[.40,.2,.9,.93,.84],[.485,.26,.88,.89,.82],[.5,.42,.72,.72,.76]];
  const ring=(z,f,b,t,w)=>{const o=[],r=.09,tw=w-(t-b)*.34;o.push([-w+.08,f],[-w,f+r],[-w-.012,(f+b)*.5],[-w,b-.02],[-w+.03,b+.012],[-tw-.0,t-.07],[-tw+.09,t],[0,t+.025],[tw-.09,t],[tw,t-.07],[w-.03,b+.012],[w,b-.02],[w+.012,(f+b)*.5],[w,f+r],[w-.08,f]);return o.map(q=>[q[0],q[1],z*L]);};
  const rs=st.map(s=>ring(...s)),n=rs[0].length;const quad=(a,b,c,d,part)=>{const A=new T.Vector3(...a),e=new T.Vector3(...b).sub(A),f=new T.Vector3(...d).sub(A),nn=e.cross(f).normalize();const i=P.length/3;for(const q of [a,b,c,d]){P.push(...q);N.push(nn.x,nn.y,nn.z);C.push(part);}I.push(i,i+1,i+2,i,i+2,i+3);};
  for(let i=0;i<rs.length-1;i++)for(let j=0;j<n-1;j++){const cab=Math.max(st[i][3]-st[i][2],st[i+1][3]-st[i+1][2])>.2,side=j===4||j===9,scr=(j>=5&&j<=8)&&Math.abs(st[i+1][3]-st[i][3])>.28;const pillar=van?false:false;const part=cab&&(side||scr)&&!pillar?1:0;quad(rs[i][j],rs[i][j+1],rs[i+1][j+1],rs[i+1][j],part);}
  const cap=(r,s)=>{for(let j=1;j<n-1;j++)s>0?quad(r[0],r[j],r[j+1],r[j+1],0):quad(r[0],r[j+1],r[j],r[j],0);};cap(rs[0],-1);cap(rs[rs.length-1],1);
  const bx=(x,y,z,w,h,d,p)=>{const a=[x-w/2,y-h/2,z-d/2],b=[x+w/2,y+h/2,z+d/2];const V=(i,j,k)=>[i?b[0]:a[0],j?b[1]:a[1],k?b[2]:a[2]];quad(V(0,0,1),V(1,0,1),V(1,1,1),V(0,1,1),p);quad(V(1,0,0),V(0,0,0),V(0,1,0),V(1,1,0),p);quad(V(1,0,1),V(1,0,0),V(1,1,0),V(1,1,1),p);quad(V(0,0,0),V(0,0,1),V(0,1,1),V(0,1,0),p);quad(V(0,1,1),V(1,1,1),V(1,1,0),V(0,1,0),p);};
  for(const s of [-1,1]){bx(s*W*.34,van?.72:.6,-L*.497,.36,.15,.06,3);bx(s*W*.36,van?.8:.72,L*.497,.36,.17,.06,4);bx(s*W*.2,van?.72:.72,L*.499,.14,.12,.05,6);bx(s*(W*.5+.06),van?1.12:.95,-L*.17,.16,.12,.08,2);}
  bx(0,van?.7:.6,-L*.497,.7,.13,.05,2);bx(0,.42,L*.503,.33,.165,.02,5);bx(0,.42,-L*.503,.33,.165,.02,5);bx(0,.36,-L*.492,W*.98,.14,.12,2);bx(0,.36,L*.492,W*.98,.14,.12,2);if(kind===2)bx(0,1.49,.1,.42,.14,.18,7);
  for(const s of [-1,1])for(const z of [-.31,.29]){const g=new T.CylinderGeometry(.31,.31,.2,12).rotateZ(Math.PI/2).translate(s*(W/2-.09),.31,z*L).toNonIndexed(),h=new T.CylinderGeometry(.19,.17,.03,10).rotateZ(Math.PI/2).translate(s*(W/2+.015),.31,z*L).toNonIndexed();for(const [q,p] of [[g,2],[h,5]]){const i0=P.length/3;P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);for(let i=0;i<q.attributes.position.count;i++){C.push(p);I.push(i0+i);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aP',new T.Float32BufferAttribute(C,1));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);
  // smooth body normals across the loft, keep hard props
  const key=new Map(),pos=g.attributes.position,nr=g.attributes.normal;for(let i=0;i<pos.count;i++){if(C[i]>1)continue;const k=pos.getX(i).toFixed(3)+pos.getY(i).toFixed(3)+pos.getZ(i).toFixed(3);(key.get(k)||key.set(k,[]).get(k)).push(i);}
  const out=nr.array.slice();for(const l of key.values())for(const i of l){const v=new T.Vector3(),a=new T.Vector3().fromBufferAttribute(nr,i);for(const j of l){const b=new T.Vector3().fromBufferAttribute(nr,j);if(a.dot(b)>.55)v.add(b);}v.normalize();out.set([v.x,v.y,v.z],i*3);}nr.array.set(out);return g;}
export function buildTraffic(scene,glow){
  const m=lit(new T.MeshStandardMaterial({roughness:.22,metalness:.15,envMapIntensity:1.8,side:T.DoubleSide}),{k:2.8,key:'car',spec:3.2});
  vcol(m,s=>{s.vertexShader='attribute float aP;attribute vec4 aC;varying float vP;varying vec4 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=aP;vC=aC;');
    s.fragmentShader='varying float vP;varying vec4 vC;float gr;\n'+s.fragmentShader.replace('#include <map_fragment>',`{int p=int(vP+.5);gr=.22;vec3 c=vC.rgb;if(p==1){c=vec3(.012,.016,.018);gr=.03;}if(p==2){c=vec3(.015);gr=.7;}if(p==5){c=vec3(.55);gr=.35;}if(p>2&&p!=5)c=vec3(.4);diffuseColor.rgb=c;}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=gr;')
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {int p=int(vP+.5);if(p==3)totalEmissiveRadiance+=vec3(1.,.86,.62)*11.;if(p==4)totalEmissiveRadiance+=vec3(1.,.02,.01)*mix(1.6,7.,vC.a);if(p==6)totalEmissiveRadiance+=vec3(1.,.4,.04)*.5;if(p==7)totalEmissiveRadiance+=vec3(1.,.72,.25)*4.;}`);});m.customProgramCacheKey=()=>'car';
  const COL=['#e9e9e6','#d9dadb','#8d9196','#1b1d20','#f1f0ec','#28324a','#5b1418','#b9b3a4','#e4e3df','#6f7a80'];const cars=[],K=[[],[],[]];
  const put=(axis,s,lane,dir,o,spd)=>{const k=R()<.34?2:R()<.3?1:0,c=new T.Color(k===2?(R()<.5?'#e8a712':R()<.6?'#d8341c':'#2f7d4a'):COL[R()*COL.length|0]);const q={axis,p:s.p+lane,dir,o,spd,v:spd,k,i:K[k].length,c,br:0};K[k].push(q);cars.push(q);};
  SX.forEach(s=>{if(s.w<5)return;const lanes=s.w>8?[2.2,6.2]:[3];for(const l of lanes)for(const dir of [1,-1])for(let z=-390;z<390;z+=s.p===0?rrr(8,17):rrr(14,46))put('z',s,-dir*l,dir,z,s.p===0?7:10);});
  SZ.forEach(s=>{if(s.w<5)return;for(const dir of [1,-1])for(let x=-385;x<385;x+=rrr(14,44))put('x',s,dir*3.1,dir,x,9);});
  function rrr(a,b){return a+R()*(b-a);}
  const M=K.map((l,k)=>{const g=carGeo(k);g.setAttribute('aC',new T.InstancedBufferAttribute(new Float32Array(l.length*4),4));const im=new T.InstancedMesh(g,m,l.length);im.frustumCulled=false;im.castShadow=true;scene.add(im);l.forEach((c,i)=>g.attributes.aC.setXYZW(i,c.c.r,c.c.g,c.c.b,0));return im;});
  const mt=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),one=new T.Vector3(1,1,1);
  const lanes={};cars.forEach(c=>(lanes[c.axis+c.p+c.dir]=lanes[c.axis+c.p+c.dir]||[]).push(c));
  // signals: whole city on one 30 s cycle; z-streets go first
  return{cars,update(dt,t){const ph=(t%34)/34,go={z:ph<.46,x:ph>.5&&ph<.96};
    for(const l of Object.values(lanes)){l.sort((a,b)=>(a.o-b.o)*a.dir);for(let i=0;i<l.length;i++){const c=l[i],nx=l[(i+1)%l.length];let gap=(nx.o-c.o)*c.dir;if(gap<=0)gap+=800;let tgt=c.spd;if(l.length>1)tgt=Math.min(tgt,Math.max(0,(gap-6.6)*.9));
        if(!go[c.axis])for(const s of (c.axis==='z'?SZ:SX)){const d=(s.p-c.o)*c.dir-s.w-7.6;if(d>-1.5&&d<26)tgt=Math.min(tgt,Math.max(0,d*.6));}
        const a=tgt<c.v?-6:2.2;c.v=Math.max(0,a<0?Math.max(tgt,c.v+a*dt):Math.min(tgt,c.v+a*dt));c.br=tgt<c.v-.1||c.v<.3?1:0;c.o+=c.v*c.dir*dt;if(c.o*c.dir>398)c.o=-398*c.dir;}}
    const cp=U.eye.value,cnt=[0,0,0];for(const c of cars){const X=c.axis==='z'?c.p:c.o,Z=c.axis==='z'?c.o:c.p;if((X-cp.x)**2+(Z-cp.z)**2>90000||(U.vis&&!U.vis(X,Z,9)))continue;const ci=cnt[c.k]++;if(c.axis==='z')p.set(c.p,.02,c.o);else p.set(c.o,.02,c.p);e.set(0,c.axis==='z'?(c.dir>0?Math.PI:0):(c.dir>0?-Math.PI/2:Math.PI/2),0);mt.compose(p,q.setFromEuler(e),one);M[c.k].setMatrixAt(ci,mt);M[c.k].geometry.attributes.aC.setXYZW(ci,c.c.r,c.c.g,c.c.b,c.br);}
    M.forEach((m,k)=>{m.count=cnt[k];m.instanceMatrix.needsUpdate=true;m.geometry.attributes.aC.needsUpdate=true;});}};}
export function glowPoints(scene,list,cars){ // lamp and headlight halos in one draw
  const n=list.length+cars.length*2,P=new Float32Array(n*3),C=new Float32Array(n*3),S=new Float32Array(n);list.forEach((g,i)=>{P.set(g.slice(0,3),i*3);S[i]=g[3];C.set([g[4]*.32,g[5]*.32,g[6]*.32],i*3);});
  const o=list.length;cars.forEach((c,i)=>{S[o+i*2]=1.5;S[o+i*2+1]=.9;C.set([.5,.42,.3,.5,.02,.01],(o+i*2)*3);});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('aC',new T.BufferAttribute(C,3));g.setAttribute('aS',new T.BufferAttribute(S,1));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,uniforms:{h:{value:700}},vertexShader:'attribute vec3 aC;attribute float aS;varying vec3 c;uniform float h;void main(){vec4 v=modelViewMatrix*vec4(position,1.);c=aC*exp(v.z*.0035);gl_Position=projectionMatrix*v;gl_PointSize=min(160.,aS*h*projectionMatrix[1][1]/-v.z);}',fragmentShader:'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(c*(a*a*a*1.4+pow(a,12.)*3.),0.);}'});
  const pts=new T.Points(g,m);pts.frustumCulled=false;scene.add(pts);
  return{m,pts,update(){cars.forEach((c,i)=>{const a=c.dir*2.3;const f=(o+i*2)*3;if(c.axis==='z')P.set([c.p,.62,c.o+a,c.p,.72,c.o-a],f);else P.set([c.o+a,.62,c.p,c.o-a,.72,c.p],f);});g.attributes.position.needsUpdate=true;}};}

