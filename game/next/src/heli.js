// The player's AH-64A. Model: tools/heli-model.mjs. Skin, wear and moving parts: airframe.js.
import * as T from 'three';import {U,lit} from './world.js';import {vcol} from './util.js';import {loadAir,paintSkin,airMat,blurDisc} from './airframe.js';import {HUB,TAIL} from './heli-mats.js';import {createFX} from './fx.js';import {createGunship} from './gunship.js';
if(typeof window!=='undefined'&&window.__shot)window.FXT={createFX,createGunship};   // for the screenshot tools only
export async function buildHeli(scene){
  const A=await loadAir(),H=new T.Group(),mat=airMat(paintSkin(),'h'),u=mat.userData.u,B=u.uB.value;
  const body=new T.Mesh(A.body,mat);body.castShadow=true;H.add(body);
  const glass=new T.Mesh(A.glass,lit(new T.MeshPhysicalMaterial({color:0x05090a,roughness:.045,metalness:0,transparent:true,opacity:.4,envMapIntensity:2.6,side:T.DoubleSide,depthWrite:false}),{k:.4,fall:30,key:'gl',spec:1.5}));
  vcol(glass.material,s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{
    // two clear panes: the street stands in them at a glancing angle, the crew shows through them head on; a film of dust catches the lamps
    vec3 V=normalize(cameraPosition-vWp),N=inverseTransformDirection(normal,viewMatrix);float nv=abs(dot(N,V)),F=min(.075+1.25*pow(1.-nv,4.2),.92);
    vec3 r=uPl>0.?min(cityProbe(reflect(-V,N),uPl*.05),vec3(9.)):outgoingLight,fl=min(outgoingLight,vec3(.05))*.22;float a=clamp(.15+F*.85,0.,.94);
    outgoingLight=(r*F+fl)/a;diffuseColor.a=a;}\n#include <opaque_fragment>`);});glass.renderOrder=2;H.add(glass);
  // main rotor: hub, links and blades turn as solid metal; at speed the blades give way to their own smear
  const rot=new T.Group();rot.position.set(...HUB);const hub=new T.Mesh(A.rotor,mat);hub.frustumCulled=false;
  // grips and links whirl too: at speed only the round middle stays solid, the rest goes into the smear with the blades (bone 8 folds away with them)
  {const g=A.rotor,p=g.attributes.position,x=g.attributes.aX,v=new T.Vector3();for(let i=0;i<p.count;i++)if(v.fromBufferAttribute(p,i).setY(0).length()>.285&&Math.round(x.getW(i)*(x.normalized?255:1))===0)x.setW(i,x.normalized?8/255:8);}
  const disc=blurDisc({n:4,r0:.27,root:1.16,r1:7.315,chord:.533,arc:.62,cone:.045});rot.add(hub,disc);H.add(rot);
  const tr=new T.Group();tr.position.set(...TAIL);const th=new T.Mesh(A.tail,mat);const td=blurDisc({n:4,r0:.34,r1:1.397,chord:.254,arc:.95,off:[0,55,180,235].map(d=>d*Math.PI/180),tip:[.12,.03,.02],gain:.75});td.rotation.z=Math.PI/2;tr.add(th,td);H.add(tr);
  // anti-collision beacon: a lens and a soft halo; its flash also paints the tail through the skin shader
  const halo=(c,s)=>{const m=new T.Mesh(new T.PlaneGeometry(s,s),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,uniforms:{c:{value:new T.Color(...c)}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xyz+=normalize(-v.xyz)*.25;v.xy+=position.xy;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec2 q;uniform vec3 c;void main(){float r=length(q);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(c*(a*a*a*.5+exp(-r*26.)*6.),0.);}'}));m.frustumCulled=false;m.renderOrder=4;return m;};
  const st=new T.Mesh(new T.SphereGeometry(.05,10,8),new T.MeshBasicMaterial({color:new T.Color(14,.5,.25)}));st.position.set(0,2.18,9.35);st.add(halo([.8,.03,.018],2.4));H.add(st);u.uSt.value.set(0,2.3,9.35,0);
  // position lights: three halos in one draw
  {const g=new T.PlaneGeometry(1,1),I=new T.InstancedBufferGeometry();I.index=g.index;I.attributes={...g.attributes};I.setAttribute('aP',new T.InstancedBufferAttribute(new Float32Array([-2.62,-.01,.08,1.1, 2.62,-.01,.08,1.1, 0,1.14,9.20,.7]),4));I.setAttribute('aC',new T.InstancedBufferAttribute(new Float32Array([1,.04,.02,.03,1,.25,.9,.85,.7]),3));I.instanceCount=3;
    const m=new T.Mesh(I,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,vertexShader:'attribute vec4 aP;attribute vec3 aC;varying vec2 q;varying vec3 c;void main(){q=uv*2.-1.;c=aC;vec4 v=modelViewMatrix*vec4(aP.xyz,1.);v.xyz+=normalize(-v.xyz)*.12;v.xy+=position.xy*aP.w;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec2 q;varying vec3 c;void main(){float r=length(q);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(c*(a*a*a*.42+exp(-r*24.)*4.),0.);}'}));m.frustumCulled=false;m.renderOrder=4;H.add(m);}
  const spot=new T.SpotLight(0xfff0d8,900,120,.26,.55,1.7);spot.position.set(0,-.9,-3.4);spot.target.position.set(0,-14,-26);H.add(spot,spot.target);
  const fill=new T.PointLight(0xd9e6d2,7,16,1.6);fill.position.set(0,5,5);H.add(fill);
  // the landing light shows in the wet air
  const beam=new T.Mesh(new T.CylinderGeometry(.09,3.6,15,28,1,true).translate(0,-7.5,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,premultipliedAlpha:true,uniforms:{k:{value:1}},vertexShader:'varying vec3 n,v;varying float h;void main(){h=-position.y/15.;vec4 e=modelViewMatrix*vec4(position,1.);v=-e.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*e;}',fragmentShader:'varying vec3 n,v;varying float h;uniform float k;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(1.,.93,.8)*k*.036*pow(f,1.8)*pow(1.-h,2.4)/(h*2.+.35),0.);}'}));
  beam.position.set(0,-.93,-3.89);beam.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),new T.Vector3(0,-13.1,-22.6).normalize());beam.renderOrder=3;H.add(beam);
  scene.add(H);
  // ---------- moving parts, driven from the clock and the aircraft's own attitude; idempotent, so mirror and main passes agree
  const piv={1:[0,-.48,-4.85],2:[0,-.04,-4.77],3:[0,-.93,-2.7],4:[0,.31,-2.98],5:[0,.71,-1.67],6:[0,-.18,8.58]},e=new T.Euler(),q=new T.Quaternion(),p=new T.Vector3(),o=new T.Vector3(),ONE=new T.Vector3(1,1,1),mx=new T.Matrix4();
  const set=(i,x,y,z)=>{const v=piv[i];q.setFromEuler(e.set(x,y,z,'YXZ'));o.set(...v).applyQuaternion(q);p.set(...v).sub(o);B[i].compose(p,q,ONE);};
  const h={g:H,rot,tr,st,spot,t:0,aim:null,speed:0,blur:1,body,disc,update:null};let lt=-1,ly=0,yr=0,lz=0,lx=0;
  // aim: optional {yaw,pitch} in aircraft axes for sight and gun. blur: 0 = blades stopped, 1 = flight speed (call setBlur)
  h.setBlur=k=>{h.blur=k;disc.material.uniforms.uK.value=k;td.material.uniforms.uK.value=k;disc.visible=td.visible=k>.02;for(const i of[7,8])k>.5?B[i].makeScale(0,0,0):B[i].identity();u.uCone.value=k>.5?.045:.045*k*2-.03*(1-k*2);};h.setBlur(1);
  const tick=()=>{const t=U.time.value;if(t===lt)return;const dt=Math.min(.1,Math.max(1e-3,t-lt));lt=t;let d=H.rotation.y-ly;ly=H.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));yr+=(d/dt-yr)*(1-Math.exp(-5*dt));const vx=H.position.x-lx,vz=H.position.z-lz;lx=H.position.x;lz=H.position.z;const sp=Math.min(1,Math.hypot(vx,vz)/dt/50);
    const n=(a,b)=>Math.sin(t*a+b)*.6+Math.sin(t*a*2.37+b*3.1)*.4;const look=Math.max(-.75,Math.min(.75,yr*.7));
    const g=v=>Math.round(v*2.2)/2.2,scan=g(n(.31,1))*.55,ps=g(n(.23,4))*.45;h.sy=(h.sy||0)+((h.aim?h.aim.yaw:scan)-(h.sy||0))*Math.min(1,dt*5);h.sp=(h.sp||0)+((h.aim?h.aim.pitch:-.08+.08*n(.4,2))-(h.sp||0))*Math.min(1,dt*5);h.py=(h.py||0)+((h.aim?h.aim.yaw*.8:look*.7+ps)-(h.py||0))*Math.min(1,dt*4);
    const sy=Math.max(-1.1,Math.min(1.1,h.sy));set(1,0,sy,0);set(2,h.sp*.5,Math.max(-1.3,Math.min(1.3,h.py)),0);set(3,Math.max(-.5,Math.min(.15,h.sp-.05)),sy,0);set(4,-.12+.10*n(.7,0)+h.sp*.4,h.sy*.7+.12*n(.5,2),.04*n(.9,1)-H.rotation.z*.35);set(5,.04*n(.8,5)+H.rotation.x*-.4,h.py*.85+.10*n(.6,7),.03*n(1.1,2)-H.rotation.z*.4);set(6,.24-.3*sp+.02*n(1.3,0),0,0);
    u.uSt.value.w=st.visible?3.2:0;beam.material.uniforms.k.value=spot.visible?Math.min(1.5,spot.intensity/900):0;h.t=t;};
  body.onBeforeRender=tick;h.update=tick;return h;}
