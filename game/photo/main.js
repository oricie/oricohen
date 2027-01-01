// Real photographs of Tokyo one can step into. layers.py gives each its depth and what stands behind; here they are set up in true metres and walked through,
// and each leads into the next.  ?s=<metres> starts there, window.__at(s,yaw,pitch,side) sets the eye for pictures.
import * as T from 'three';
const A=window.ASSETS||{},url=n=>A[n]||'scenes/'+n;
const SC=[{id:'a',name:'Omoide Yokocho',sub:'Shinjuku, after closing',t0:1.35,t1:4.7,g:1.35},{id:'b',name:'Omoide Yokocho',sub:'Under the maple',t0:1.35,t1:4.5,g:1.1},{id:'c',name:'Omoide Yokocho',sub:'Rain',t0:.7,t1:2.7,rain:1,g:1.1},{id:'d',name:'Omoide Yokocho',sub:'The south end',t0:1.3,t1:4.2,g:.5}],BL=1.1;
let at=0;for(const s of SC){s.s0=at;at+=s.t1-s.t0-BL;}const END=at+BL-.05;
const ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});document.body.prepend(ren.domElement);ren.outputColorSpace=T.LinearSRGBColorSpace;ren.autoClear=true;
const cam=new T.PerspectiveCamera(45,1,.05,140),time={value:0};
const img=async n=>{const i=new Image();i.src=url(n);await i.decode();return i;};
const inv=(i,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});g.drawImage(i,0,0,w,h);const p=g.getImageData(0,0,w,h).data,o=new Float32Array(w*h);for(let k=0;k<o.length;k++)o[k]=(p[k*4]*256+p[k*4+1])/65535;o.e=Uint8Array.from({length:o.length},(_,k)=>p[k*4+2]>127);return o;};
const tex=i=>{const t=new T.Texture(i);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t;};
const mat=(map,dark)=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{map:{value:map},time,dark:{value:dark}},vertexShader:`attribute float k;varying vec2 u;varying float q;void main(){u=uv;q=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D map;uniform float time,dark;varying vec2 u;varying float q;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 void main(){vec3 c=texture2D(map,u).rgb;float l=dot(c,vec3(.3,.59,.11));vec2 g=floor(u*vec2(9.,13.));float n=h(g),f=sin(time*(5.+n*9.)+n*40.)*sin(time*(2.3+n*3.)+n*9.);c*=1.+smoothstep(.25,.8,l)*smoothstep(0.,.25,c.r-c.b)*.07*f*step(.35,n);
 c+=c*smoothstep(.35,1.,l)*1.5;gl_FragColor=vec4(c*mix(dark,1.,smoothstep(.45,.9,l)*step(dark,1.))*(1.-.72*q),1.);}`});
function sheet(z,m,tear){const{w,h,vh,fov,asp}=m,k=2*Math.tan(fov*Math.PI/360),n=w*h,P=[],U=[],K=[],I=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=i/(w-1),v=j/(h-1),d=1/z[j*w+i];P.push((u-.5)*asp*k*d,(vh-v)*k*d,-d);U.push(u,1-v);K.push(0);}
  const ok=(a,b,c)=>{if(!tear)return true;const x=Math.max(z[a],z[b],z[c]),y=Math.min(z[a],z[b],z[c]);return x-y<.05*x||!(z.e[a]||z.e[b]||z.e[c]);};
  for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i,b=a+1,c=a+w,d=c+1;if(ok(a,c,b))I.push(a,c,b);if(ok(b,c,d))I.push(b,c,d);}
  // walls, floor and roof go on past the edge of the photograph, towards and behind the eye
  if(!tear){const edge=(N,ix,mu)=>{const s=P.length/3,R=[];for(let q=0;q<N;q++){let a=0,c=0;for(let e=-6;e<=6;e++){const f=Math.min(N-1,Math.max(0,q+e));a+=1/z[ix(f)];c++;}R.push(a/c);}
      for(let q=0;q<N;q++){const o=ix(q),u=U[o*2],v=U[o*2+1],d0=1/z[o],d=R[q];for(let e=0;e<=6;e++){const f=e/6,g=e?d:d0;P.push(P[o*3]/d0*g,P[o*3+1]/d0*g,e?-(d*(1-f)-1.5*f):-d0);const[a,b]=mu(u,v,f*.34);U.push(a,b);K.push(f);}}
      for(let q=0;q<N-1;q++)for(let e=0;e<6;e++){const a=s+q*7+e,b=a+7;I.push(a,a+1,b,b,a+1,b+1);}};
    edge(h,q=>q*w,(u,v,f)=>[u+f,v]);edge(h,q=>q*w+w-1,(u,v,f)=>[u-f,v]);edge(w,q=>(h-1)*w+q,(u,v,f)=>[u,v+f*.5]);edge(w,q=>q,(u,v,f)=>[u,v-f*.5]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('k',new T.Float32BufferAttribute(K,1));g.setIndex(new T.BufferAttribute(new Uint32Array(I),1));return g;}
async function load(s){const m=A[s.id+'/m.json']||await(await fetch(url(s.id+'/m.json'))).json(),[f,b,fd,bd]=await Promise.all(['front.webp','back.webp','fd.webp','bd.webp'].map(n=>img(s.id+'/'+n)));
  const gn=s.g;s.g=new T.Scene();s.g.background=new T.Color(0x020304);const B=new T.Mesh(sheet(inv(bd,m.w,m.h),m,false),mat(tex(b),gn)),F=new T.Mesh(sheet(inv(fd,m.w,m.h),m,true),mat(tex(f),gn));B.position.z=-.03;F.frustumCulled=B.frustumCulled=false;s.g.add(B,F);
  if(s.rain){const N=1400,p=new Float32Array(N*6),e=new Float32Array(N*2);for(let i=0;i<N;i++){const x=(Math.random()-.5)*5,y=Math.random(),z=-Math.random()*13;p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1;}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('e',new T.BufferAttribute(e,1));
    const r=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time},vertexShader:`attribute float e;uniform float time;varying float a;void main(){vec3 p=position;float y=fract(p.y-time*(1.05+fract(p.x*7.)*.3));p.y=-1.5+y*5.+e*.13;p.x+=e*.008;a=(.25+.75*e)*smoothstep(-13.,-3.,p.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`varying float a;void main(){gl_FragColor=vec4(vec3(.55,.66,.8)*.16*a,1.);}`}));r.frustumCulled=false;s.g.add(r);}}
// ---------- picture ----------
const RT=(w,h,s=0)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:s,depthBuffer:!!s}),VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',tri=new T.Mesh(new T.PlaneGeometry(2,2)),fs=new T.Scene(),oc=new T.OrthographicCamera();tri.frustumCulled=false;fs.add(tri);
const pass=(m,t)=>{tri.material=m;ren.setRenderTarget(t);ren.render(fs,oc);},M=(f,u)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 u;'+f,uniforms:u,depthTest:false,depthWrite:false});
const mix=M(`uniform sampler2D a,b;uniform float k;void main(){vec3 x=texture2D(a,u).rgb,y=texture2D(b,u).rgb;float l=dot(y,vec3(.33));float w=smoothstep(0.,1.,k*1.6-.6*(1.-smoothstep(0.,.5,l)));gl_FragColor=vec4(mix(x,y,clamp(w,0.,1.)),1.);}`,{a:{value:null},b:{value:null},k:{value:0}});
const dn=M(`uniform sampler2D a;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(a,u+px*(vec2(i&1,i>>1)*2.-1.)).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*(th>0.?smoothstep(th,th*3.,l):1.),1.);}`,{a:{value:null},px:{value:new T.Vector2()},th:{value:0}});
const up=M(`uniform sampler2D a,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<9;i++){vec2 o=vec2(i%3-1,i/3-1);c+=texture2D(a,u+px*o).rgb*(2.-abs(o.x))*(2.-abs(o.y));}gl_FragColor=vec4(c/16.+texture2D(b,u).rgb,1.);}`,{a:{value:null},b:{value:null},px:{value:new T.Vector2()}});
const fin=M(`uniform sampler2D a,g;uniform float time,asp,fade;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){vec2 d=u-.5;vec3 c=texture2D(a,u).rgb;vec3 b=texture2D(g,u).rgb;c+=b*vec3(.085,.062,.055);c*=1.-.55*smoothstep(.25,.95,length(d*vec2(1.,.8))*1.25);c=c*(1.+c*.12)/(1.+c*.42);c=pow(max(c,0.),vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c+=(h(gl_FragCoord.xy+fract(time)*619.)-.5)*.045*(1.-.6*l);gl_FragColor=vec4(c*fade,1.);}`,{a:{value:null},g:{value:null},time,asp:{value:1},fade:{value:1}});
let ra,rb,rm,G=[];function size(){const w=innerWidth,h=innerHeight,p=Math.min(devicePixelRatio||1,Math.sqrt(8.3e6/(w*h)));ren.setPixelRatio(1);ren.setSize(w*p|0,h*p|0,false);[ra,rb,rm,...G].forEach(t=>t&&t.dispose());const W=w*p|0,H=h*p|0;ra=RT(W,H,4);rb=RT(W,H,4);rm=RT(W,H);G=[];for(let i=1;i<7;i++)G.push(RT(Math.max(2,W>>i),Math.max(2,H>>i)),RT(Math.max(2,W>>i),Math.max(2,H>>i)));
  cam.aspect=w/h;const hf=w>h?.56:.40;cam.fov=2*Math.atan(Math.min(hf/cam.aspect,.75))*180/Math.PI;cam.updateProjectionMatrix();}
addEventListener('resize',size);
// ---------- the walk ----------
const E={s:+(new URLSearchParams(location.search).get('s')||0),v:0,yaw:0,pit:0,ty:0,tp:0,x:0,vx:0,ph:0},K={};let held=false,auto=true;const $=q=>document.querySelector(q);
addEventListener('keydown',e=>{K[e.code]=1;if(/Arrow|Space|Key[WASD]/.test(e.code)){auto=false;$('#h').style.opacity=0;e.preventDefault();}});addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0;held=false;});
let px=0,py=0,pt=0;const C=ren.domElement;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){E.ty=-(e.clientX/innerWidth-.5)*.78;E.tp=-(e.clientY/innerHeight-.5)*.55;}else if(held){E.ty+=(e.clientX-px)*.0022;E.tp+=(e.clientY-py)*.0018;px=e.clientX;py=e.clientY;}});
C.addEventListener('pointerdown',e=>{held=true;pt=performance.now();px=e.clientX;py=e.clientY;auto=false;if(e.pointerType!=='mouse')$('#h').style.opacity=0;});addEventListener('pointerup',()=>held=false);addEventListener('pointercancel',()=>held=false);addEventListener('wheel',e=>{auto=false;E.v+=-Math.sign(e.deltaY)*.35;},{passive:true});
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),find=s=>{let i=0;while(i<SC.length-1&&s>=SC[i+1].s0)i++;return i;};let shown=-1;
function step(dt){const go=(K.KeyW||K.ArrowUp||auto||held&&performance.now()-pt>220?1:0)-(K.KeyS||K.ArrowDown?1:0),sd=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0);
  E.v+=(go*(auto?.42:.95)-E.v)*(1-Math.exp(-3*dt));E.s=cl(E.s+E.v*dt,0,END);E.vx+=(sd*.5-E.vx)*(1-Math.exp(-5*dt));E.x=cl(E.x+E.vx*dt,-.42,.42);E.ty=cl(E.ty,-.42,.42);E.tp=cl(E.tp,-.24,.3);E.yaw+=(E.ty-E.yaw)*(1-Math.exp(-5*dt));E.pit+=(E.tp-E.pit)*(1-Math.exp(-5*dt));E.ph+=Math.abs(E.v)*dt*4.6;}
function eye(sc){const t=sc.t0+E.s-sc.s0,b=Math.min(1,Math.abs(E.v)),n=time.value;cam.position.set(E.x+Math.sin(E.ph*.5)*.018*b+Math.sin(n*.7)*.004,Math.sin(E.ph)*.016*b+Math.sin(n*.9+1)*.004,-t);cam.rotation.set(E.pit+Math.sin(n*.53)*.0022,E.yaw+Math.sin(n*.41+2)*.003,Math.sin(E.ph*.5)*.0025*b,'YXZ');}
function draw(){const i=find(E.s),c=SC[i],p=SC[i-1],k=p?cl((E.s-c.s0)/BL,0,1):1;if(i!==shown&&k>.5){shown=i;$('#t b').textContent=c.name;$('#t span').textContent=c.sub;}
  eye(c);ren.setRenderTarget(ra);ren.render(c.g,cam);let src=ra;if(k<1){eye(p);ren.setRenderTarget(rb);ren.render(p.g,cam);mix.uniforms.a.value=rb.texture;mix.uniforms.b.value=ra.texture;mix.uniforms.k.value=k;pass(mix,rm);src=rm;}
  let s=src;for(let q=0;q<6;q++){dn.uniforms.a.value=s.texture;dn.uniforms.px.value.set(.5/s.width,.5/s.height);dn.uniforms.th.value=q?0:.32;pass(dn,G[q*2]);s=G[q*2];}
  for(let q=4;q>=0;q--){up.uniforms.a.value=s.texture;up.uniforms.b.value=G[q*2].texture;up.uniforms.px.value.set(1/s.width,1/s.height);pass(up,G[q*2+1]);s=G[q*2+1];}
  fin.uniforms.a.value=src.texture;fin.uniforms.g.value=s.texture;pass(fin,null);}
size();
(async()=>{const L=$('#l');let n=0;for(const s of SC){await load(s);L.textContent='TOKYO  '+Math.round(++n/SC.length*100);await new Promise(r=>setTimeout(r));}
  window.__at=(s,y=0,p=0,x=0,t=3)=>{window.__still=true;Object.assign(E,{s,yaw:y,pit:p,x,v:0});time.value=t;draw();};window.__END=END;window.__SC=SC;
  L.style.opacity=0;let was=performance.now();setTimeout(()=>$('#h').style.opacity=0,14000);const f=now=>{requestAnimationFrame(f);if(window.__still)return;const dt=Math.min(.05,(now-was)/1000);was=now;time.value+=dt;step(dt);draw();};draw();window.__ready=true;requestAnimationFrame(f);})().catch(e=>{window.__err=String(e.stack||e);$('#l').textContent=window.__err;});
