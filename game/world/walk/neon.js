// Sign H: a neon sign as a real thing. An open tray of black sheet, letters of bent glass tube that stand 45 mm off its back, each tube bent back into porcelain at both ends, glass posts, a transformer below and its cables.
// Paths of the tubes: ../neon/glyphs.js. Its light on its own parts is worked out here once, corner by corner; on the street it is the fifth lamp of uX/uXc (main.js); the wet ground mirrors it by itself.
import {GLYPHS} from '../neon/glyphs.js';
export function neonSign({T,text='酒場',w=1.62,h=.80,size=.60,gap=.10,y=1.27,z=-17.93,amb=[.012,.010,.009],red=[1,.085,.03]}){
  const G=new T.Group(),SEG=[],R=.0062,Z=.045,V=(x,a,b)=>new T.Vector3(x,a,b),n=text.length,W=n*size+(n-1)*gap,paths=[],ends=[],posts=[];
  [...text].forEach((c,i)=>{const [S]=GLYPHS.big[c],ox=-W/2+i*(size+gap),k=size/1000;S.forEach((s,j)=>{const zz=Z+(j%2)*.014,P=s.map(p=>V(ox+p[0]*k,(p[1]-365)*k,zz)),Q=[P[0]];for(const p of P)if(p.distanceTo(Q.at(-1))>.011)Q.push(p);if(Q.length<2)Q.push(P.at(-1));
    // both ends go back into the tray
    const a=Q[0],b=Q.at(-1),da=a.clone().sub(Q[1]).normalize(),db=b.clone().sub(Q.at(-2)).normalize(),bend=(p,d)=>[p.clone().addScaledVector(d,.007).setZ(zz-.004),p.clone().addScaledVector(d,.010).setZ(zz-.014),p.clone().addScaledVector(d,.010).setZ(.012)];
    paths.push([...bend(a,da).reverse(),...Q,...bend(b,db)]);for(const [p,d] of [[a,da],[b,db]])ends.push(p.clone().addScaledVector(d,.010));
    let L=0;for(let q=1;q<Q.length;q++){const l=Q[q].distanceTo(Q[q-1]);L+=l;SEG.push([(Q[q].x+Q[q-1].x)/2,(Q[q].y+Q[q-1].y)/2,zz,l]);if(L>.21&&q<Q.length-4){L=0;posts.push([Q[q].x,Q[q].y,zz]);}}});});
  // light that a point with a normal gets from all the glass
  const light=(p,m)=>{let e=0;for(const s of SEG){const x=s[0]-p.x,b=s[1]-p.y,c=s[2]-p.z,r=x*x+b*b+c*c+.00006;const d=(x*m.x+b*m.y+c*m.z)/Math.sqrt(r);if(d>0)e+=s[3]*d/r;}return e;};
  const parts=[],add=(g,alb,gain=1)=>{const g2=g.index?g.toNonIndexed():g,p=g2.attributes.position,m=g2.attributes.normal,c=new Float32Array(p.count*3),a=V(0,0,0),b=V(0,0,0);for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i);b.fromBufferAttribute(m,i);const e=light(a,b)*.022*gain,sky=.55+.45*b.y;for(let j=0;j<3;j++){c[i*3+j]=alb[j]*e*red[j];c[i*3+j]+=alb[j]*amb[j]*sky*6;}}g2.setAttribute('color',new T.BufferAttribute(c,3));parts.push(g2);};
  const box=(a,b,c,x,q,d,alb,sx=1,sy=1)=>add(new T.BoxGeometry(a,b,c,sx,sy,1).translate(x,q,d),alb),D=.10,t=.012,BK=[.20,.19,.19],IRON=[.34,.33,.31];
  add(new T.PlaneGeometry(w,h,Math.round(w/.011),Math.round(h/.011)).translate(0,0,.004),BK,1);
  for(const s of [-1,1]){box(w+t*2,t,D,0,s*(h/2+t/2),D/2,BK,60,1);box(t,h,D,s*(w/2+t/2),0,D/2,BK,1,30);}
  // porcelain: a stepped knob where the glass goes in; and thin glass posts that carry the long runs
  for(const e of ends)for(const [r,l,q] of [[.0135,.012,.010],[.0105,.012,.020]])add(new T.CylinderGeometry(r*.92,r,l,12).rotateX(Math.PI/2).translate(e.x,e.y,q),[.80,.78,.72]);
  for(const p of posts)add(new T.CylinderGeometry(.0028,.0045,p[2]-R,8).rotateX(Math.PI/2).translate(p[0],p[1],(p[2]-R)/2),[.55,.58,.58]);
  // transformer in its box under the sign, a plate on it, two high tension leads up to the tray, the feed down the wall
  const tx=.46,ty=-h/2-.27;box(.30,.19,.13,tx,ty,.066,IRON,6,4);box(.32,.012,.145,tx,ty+.10,.070,IRON,6,1);box(.11,.055,.004,tx-.05,ty-.01,.134,[.75,.70,.55]);for(let i=0;i<5;i++)box(.045,.006,.004,tx+.095,ty-.045+i*.018,.133,[.03,.03,.03]);
  const wire=(L,r,alb)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(L.map(p=>V(...p))),28,r,7),alb);wire([[tx-.09,ty+.10,.06],[tx-.10,ty+.16,.075],[tx-.16,ty+.20,.06],[tx-.17,-h/2-.005,.05]],.0055,[.10,.09,.09]);wire([[tx+.09,ty+.10,.06],[tx+.10,ty+.17,.08],[tx+.06,ty+.21,.06],[tx+.05,-h/2-.005,.05]],.0055,[.10,.09,.09]);wire([[tx+.10,ty-.09,.05],[tx+.10,ty-.30,.014],[tx+.10,ty-.66,.012]],.008,[.22,.21,.20]);for(const q of [-.22,-.45])box(.034,.010,.024,tx+.10,ty+q,.012,IRON);
  for(const x of [tx-.17,tx+.05])add(new T.CylinderGeometry(.011,.015,.03,12).translate(x,-h/2-.022,.05),[.80,.78,.72]);
  const merge=L=>{let c=0;for(const g of L)c+=g.attributes.position.count;const o=new T.BufferGeometry();for(const k of ['position','color']){const A=new Float32Array(c*3);let i=0;for(const g of L){A.set(g.attributes[k].array,i);i+=g.attributes[k].array.length;}o.setAttribute(k,new T.BufferAttribute(A,3));}return o;};
  const body=new T.Mesh(merge(parts),new T.MeshBasicMaterial({vertexColors:true}));G.add(body);
  // the glass: gas burns through its whole width, so the middle is hottest; the last centimetres at the ends are painted black
  const uK={value:1},glass=new T.ShaderMaterial({uniforms:{k:uK},vertexShader:'attribute float aE;varying vec3 n,v;varying float e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;e=aE;gl_Position=projectionMatrix*p;}',fragmentShader:`varying vec3 n,v;varying float e;uniform float k;void main(){vec3 N=normalize(n),V=normalize(v);float f=max(dot(N,V),0.);vec3 g=mix(vec3(1.5,.045,.012),vec3(5.2,.62,.20),smoothstep(.25,.95,f))*k;float s=pow(max(dot(reflect(-V,N),normalize(vec3(.15,.9,.4))),0.),40.);vec3 off=vec3(.05,.035,.032)*(.4+f)+s*.25;gl_FragColor=vec4(mix(vec3(.012)+s*.05,g+off,smoothstep(.0,1.,e)),1.);}`});
  const tubes=paths.map(P=>{const L=P.length,seg=Math.min(420,L*3),g=new T.TubeGeometry(new T.CatmullRomCurve3(P,false,'centripetal'),seg,R,9),a=new Float32Array(g.attributes.position.count);for(let i=0;i<a.length;i++)a[i]=Math.max(0,Math.min(1,(g.attributes.position.getZ(i)-Z+.020)/.008));g.setAttribute('aE',new T.BufferAttribute(a,1));const m=new T.Mesh(g,glass);G.add(m);return m;});
  G.position.set(0,y,z);G.traverse(o=>{o.updateMatrix();});
  let hurt=0;return{G,body,tubes,at:[0,y,z+.30],red,
    // dim: how much light this stretch of the lane has. The gas trembles a little all the time; now and then it goes out for a blink
    update(t,dim){const s=Math.sin(t*.37)+Math.sin(t*.83+1);hurt=s>1.86&&Math.sin(t*61)+Math.sin(t*37)>.15?.18:1;const k=dim*hurt*(.965+.035*Math.sin(t*23)*Math.sin(t*7.1));uK.value=k;body.material.color.setScalar(.12+.88*k);return k;}};
}
