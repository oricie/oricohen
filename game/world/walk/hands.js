// The player's own pistol and hands, as a shooter shows them: the thin Nomex and leather gloves of an army pilot and the sleeves of a flight suit (tools/hand/), posed round the pistol by a solver; cloth and leather modelled thread by thread.
// Space of the pistol: barrel +x, up +y, right +z, metres. It is drawn with its own narrower lens and in front of everything, so it never cuts into a wall.
// Nothing here knows of the rules of the game: update() is told what is happening and moves to match.
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export const LENS=1.30;   // how much longer the lens of the weapon is than that of the street
export async function viewmodel({T,buf,tex,lit,env,lamps,cam,FP,calm}){
  const B=await buf('vm.bin.gz'),hl=new DataView(B).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(B,4,hl))),O=4+hl,ar=(C,[a,n])=>new C(B.slice(O+a,O+a+n*C.BYTES_PER_ELEMENT)),F=(a,s)=>Float32Array.from(a,x=>x/s);
  const geo=q=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(F(ar(Int16Array,q.p),q.sc),3));g.setAttribute('normal',new T.BufferAttribute(F(ar(Int8Array,q.n),127),3));g.setAttribute('uv',new T.BufferAttribute(F(ar(Uint16Array,q.u),65535),2));g.setIndex(new T.BufferAttribute(ar(Uint16Array,q.i),1));return g;};
  const uF={value:new T.Vector4()},US=[];
  const away={value:0};   // how far the left hand has left the grip: the shade it throws goes with it
  const mat=async(n,key,more={},ao=0)=>{const pic=async(k,c)=>{const t=await tex('vm-'+n+'-'+k,c);t.flipY=false;t.needsUpdate=true;return t;},m=new T.MeshPhysicalMaterial(more);if(n){m.map=await pic('d',1);m.normalMap=await pic('n');m.roughnessMap=m.metalnessMap=await pic('r');m.metalness=1;m.roughness=1;if(ao)m.aoMap=m.roughnessMap;}m.envMap=env;
    const U={L:{value:new T.Vector4()}},dm={value:1};lit(m,lamps,{man:1,key,hook:s=>{s.uniforms.aL=U.L;U.o=s.uniforms;s.uniforms.uF=uF;if(ao){s.uniforms.uAw=away;s.vertexShader='attribute vec2 aAO;uniform float uAw;varying float vA;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvA=mix(aAO.x,aAO.y,uAw);');s.fragmentShader='varying float vA;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(.16,1.,vA*vA*(1.6-.6*vA));').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(1.,roughnessFactor,vA);');}
      s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;').replace('#include <project_vertex>',`#include <project_vertex>\ngl_Position.xy*=${LENS.toFixed(3)};gl_Position.z=gl_Position.z*.08-.92*gl_Position.w;`);}},dm);US.push({U,dm});return m;};
  const mg=await mat('gun','vmg',{envMapIntensity:1.15,color:0xc9d6cb}),mh=await mat('hand','vmh2',{envMapIntensity:.55},1),mc=await mat('','vmc',{color:0x6b4f22,metalness:1,roughness:.36,envMapIntensity:.7});
  const G=new T.Group(),add=(g,m,p=G)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;p.add(o);return o;},[,slide,,mag]=H.g.map(q=>add(geo(q),mg));
  // ---------- the hands: bones without a turn of their own at rest, so a pose is one rotation each ----------
  const hg=geo(H.h);hg.setAttribute('aAO',new T.BufferAttribute(ar(Uint8Array,H.h.o),2,true));hg.setAttribute('skinIndex',new T.BufferAttribute(ar(Uint8Array,H.h.j),4));hg.setAttribute('skinWeight',new T.BufferAttribute(ar(Uint8Array,H.h.w),4,true));
  const hand=new T.SkinnedMesh(hg,mh);hand.frustumCulled=false;const P0=H.b.map(b=>new T.Vector3(...b.p)),bones=H.b.map((b,i)=>{const o=new T.Bone();o.position.copy(P0[i]);if(b.q>=0)o.position.sub(P0[b.q]);return o;});H.b.forEach((b,i)=>(b.q>=0?bones[b.q]:hand).add(bones[i]));
  hand.bind(new T.Skeleton(bones,P0.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z))),new T.Matrix4());G.add(hand);
  const pose=o=>Object.entries(o).map(([k,v])=>({b:+k,q:new T.Quaternion(v[0],v[1],v[2],v[3]),p:v.length>4?new T.Vector3(v[4],v[5],v[6]):null})),PO={};for(const k in H.pose)PO[k]=pose(H.pose[k]);for(const e of PO.R){bones[e.b].quaternion.copy(e.q);if(e.p)bones[e.b].position.copy(e.p);}
  const tip=H.b.findIndex(b=>b.n==='R_point2'),tip3=H.b.findIndex(b=>b.n==='R_point3'),tq=PO.R.find(e=>e.b===tip).q,tq3=PO.R.find(e=>e.b===tip3).q,open=new Map(PO.O.map(e=>[e.b,e.q])),OFF=new T.Vector3(...H.off),UP=OFF.clone().normalize().negate(),dv=new T.Vector3(),hv=new T.Vector3();
  // the left hand: h = from the grip (0) to under the magazine (1), o = how open the fingers are, d = where the hand has gone
  const left=(h,o,d)=>{for(let i=0;i<PO.L.length;i++){const a=PO.L[i],c=PO.H[i],b=bones[a.b];b.quaternion.slerpQuaternions(a.q,c.q,h);if(a.p)b.position.lerpVectors(a.p,c.p,h).add(d);else if(o>0){const z=open.get(a.b);if(z)b.quaternion.slerp(z,o);}}};
  // ---------- springs, stepped finely so that they move alike at every frame rate ----------
  const sp=(k,c)=>({x:0,v:0,t:0,k,c}),S={pit:sp(230,19),back:sp(330,25),roll:sp(190,15),yaw:sp(210,17),lx:sp(95,15),ly:sp(95,15),bump:sp(260,19)},step=dt=>{const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;for(let i=0;i<n;i++)for(const k in S){const s=S[k];s.v+=((s.t-s.x)*s.k-s.v*s.c)*h;s.x+=s.v*h;}};
  // ---------- spent cases ----------
  const cg=new T.CylinderGeometry(.0049,.0049,.019,10,1),CS=[0,1,2,3].map(()=>{const o=add(cg,mc,cam);o.visible=false;o.v=new T.Vector3();o.w=new T.Vector3();o.t=0;return o;});let cn=0;
  let ts=9,was=0,empty=false,rl=0,bob=0,vs=0,y0=null,p0=0,id=0;const e1=new T.Euler(0,0,0,'YZX'),port=new T.Vector3(.055,.072,.008);
  const V={G,slide,US,uF,cases:CS,
    shot(last){ts=0;empty=last;const r=()=>Math.random()-.5;S.pit.v+=3.9+r()*.5;S.back.v+=1.05;S.roll.v+=-1.0+r()*.9;S.yaw.v+=-.45+r()*.8;
      const c=CS[cn++%4];G.updateMatrix();c.position.copy(port).applyMatrix4(G.matrix);c.v.set(1.15+Math.random()*.45,1.35+Math.random()*.4,.30+Math.random()*.25);c.w.set(r()*30,r()*40,18+r()*20);c.rotation.set(0,0,1.57);c.t=.7;},
    // a = {up 0..1 how far it is drawn, rl seconds of loading left, am rounds, v speed, yaw, pitch}
    update(dt,a){const t=a.rl>0?1.35-a.rl:9;if(a.rl>0&&!(rl>0)){empty=a.am===0;was=0;}rl=a.rl;ts+=dt;const ll=a.rl>0;
      // what the left hand and the magazine do while loading: under it, strip it out and away, bring the next, push it home with the palm, back to the grip
      const e=ss(0,.16,t)*(1-ss(.98,1.20,t)),out=ss(.22,.44,t)*(1-ss(.52,.76,t)),ins=ll?ss(.80,.875,t):0,drop=ll?ss(.13,.20,t):0,mv=ll?drop-ins:0;dv.set(-.085,-.30,-.13).multiplyScalar(ll?out:0);
      mag.position.copy(OFF).multiplyScalar(mv).add(dv);mag.rotation.set(ll?out*.35:0,0,ll?-out*.5:0);hv.copy(dv).addScaledVector(UP,ll?ins*.022*e-.012*Math.sin(cl((t-.76)/.05,0,1)*Math.PI)*e:0);const reach=Math.sin(cl(t/.16,0,1)*Math.PI)*.5+Math.sin(cl((t-.98)/.24,0,1)*Math.PI)*.65,draw=1-ss(.55,1,a.up);
      hv.x-=draw*.05;hv.y-=draw*.14+(ll?Math.sin(cl((t-.98)/.22,0,1)*Math.PI)*.012:0);hv.z-=draw*.07;away.value=ll?e:draw;left(ll?e:0,cl((ll?Math.max(reach,ins*e*.8):0)+draw*.8,0,1),hv);
      if(ll){if(was<1&&t>.87){was=1;S.bump.v+=.55;S.pit.v+=1.1;}if(was<2&&t>1.0&&empty){was=2;S.pit.v-=1.5;S.back.v-=.32;S.roll.v+=.5;}}
      // the slide: back in a thirtieth of a second, home a little slower; stays back on an empty magazine until it is let go
      let s=ts<.03?ts/.03:ts<.045?1:1-ss(.045,.095,ts);if(empty&&(ll?t<1.0:ts>.03&&ts<.2))s=1;else if(ll&&empty)s=1-ss(1.0,1.04,t);slide.position.x=-s*.040;
      const tr=ts<.09?1-ts/.09:0;bones[tip].quaternion.copy(tq);bones[tip3].quaternion.copy(tq3).slerp(open.get(tip3)||tq3,.10*(1-tr));
      // it lags behind the look, rides on the step and breathes
      if(y0===null){y0=a.yaw;p0=a.pitch;}const k=dt>0?1/dt:0,wy=cl(Math.atan2(Math.sin(a.yaw-y0),Math.cos(a.yaw-y0))*k,-5,5),wp=cl((a.pitch-p0)*k,-4,4);y0=a.yaw;p0=a.pitch;S.lx.t=wy;S.ly.t=wp;step(dt);vs+=(a.v-vs)*(1-Math.exp(-7*dt));const m=calm?0:Math.min(1.25,vs*.62);bob+=a.v*dt*4.1;id+=calm?0:dt;
      const bx=Math.cos(bob)*.0075*m,by=-Math.abs(Math.sin(bob))*.0085*m,br=Math.sin(bob)*.018*m,ix=Math.sin(id*.9)*.0011,iy=Math.sin(id*1.55)*.0021,lx=S.lx.x,ly=S.ly.x;
      const tl=ll?ss(0,.20,t)*(1-ss(1.06,1.33,t)):0,u=1-a.up,dr=u*u;
      G.position.set(.092+bx+ix+lx*.0075-tl*.050,-.122+by+iy-ly*.0065-dr*.30+tl*.052+S.bump.x*.5,-.405+S.back.x+dr*.05+tl*.015);
      e1.set(br*.8+lx*.030+S.roll.x*.35+tl*.52,Math.PI/2+.085+lx*.022+S.yaw.x*.35+tl*.34,S.pit.x*.62+ly*.020-dr*1.05+tl*.34+iy*1.6+S.bump.x*.6,'YZX');G.quaternion.setFromEuler(e1);
      const f=FP.value;uF.value.set(f.x,f.y,f.z,f.w*.16);
      for(const c of CS)if(c.t>0){c.t-=dt;c.v.y-=9.8*dt;c.position.addScaledVector(c.v,dt);c.rotation.x+=c.w.x*dt;c.rotation.y+=c.w.y*dt;c.rotation.z+=c.w.z*dt;c.visible=c.t>0&&G.visible;}},
    // where the muzzle appears to be, in the lens of the street
    muzzle(v){G.updateMatrix();v.set(.176,.060,0).applyMatrix4(G.matrix);v.x*=LENS;v.y*=LENS;cam.updateMatrixWorld();return v.applyMatrix4(cam.matrixWorld);}};
  return V;}
