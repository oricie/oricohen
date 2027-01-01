// Tokyo Tower, 333 m, as it stood in 1989 under the then new Landmark Light: bars from the kit, decks and foot building in the solid mesh.
import * as T from 'three';import {M,lerp,TOWER,rng} from './lm-kit.js';
const tab=(t)=>h=>{let i=0;while(i<t.length-2&&t[i+1][0]<h)i++;const g=j=>t[Math.max(0,Math.min(t.length-1,j))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),u=(h-b[0])/(c[0]-b[0]),L=c[0]-b[0],m0=b===a?(c[1]-b[1])/L:(c[1]-a[1])/(c[0]-a[0]),m1=c===d?(c[1]-b[1])/L:(d[1]-b[1])/(d[0]-b[0]),v=u*u,w=v*u;return(2*w-3*v+1)*b[1]+(w-2*v+u)*L*m0+(3*v-2*w)*c[1]+(w-v)*L*m1;};
const W=tab([[0,44],[10,36.8],[20,31],[30,26.4],[40,22.8],[60,17.4],[80,13.7],[100,11.1],[125,8.9],[145,7.7],[165,6.5],[200,5.1],[240,3.9],[252,3.5]]),Lg=tab([[0,7.6],[20,6.8],[40,6.1],[60,5.6],[80,5.1],[100,4.6],[125,4.1],[145,3.8]]);
export const YAW=.52;
export function buildTower(B,S,signs){const {x:X,z:Z}=TOWER,ca=Math.cos(YAW),sa=Math.sin(YAW),w3=(x,y,z)=>[X+x*ca+z*sa,y,Z-x*sa+z*ca],W_=[.5,.5,.5];
  const bar=(a,b,w,l=1)=>{const p=w3(...a),q=w3(...b);S.add(p[0],p[1],p[2],q[0],q[1],q[2],w,W_,l);};
  const mid=(a,b,t=.5)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
  const X2=(a,b,c,d,w,l)=>{bar(a,c,w,l);bar(b,d,w,l);}; // a b bottom, c d top (c over b)
  // ---- the four legs: tapering box girders of angle iron
  const lv=[0,5.5,11,16.5,22,27.5,33,38.5,42.5,48,53.5,59,64,69,74,79,84,88.5,93,97.5,102,106.5,111,115,119,123,127,131,135,139,143];
  for(const sx of[-1,1])for(const sz of[-1,1]){const cn=h=>{const o=W(h),i=o-Lg(h);return[[sx*o,h,sz*o],[sx*i,h,sz*o],[sx*i,h,sz*i],[sx*o,h,sz*i]];};
    for(let k=0;k+1<lv.length;k++){const a=cn(lv[k]),b=cn(lv[k+1]),t=1-lv[k]/150,cw=lerp(.62,1.15,t),bw=lerp(.22,.36,t);for(let i=0;i<4;i++){const j=(i+1)%4,out=i===0||i===3;bar(a[i],b[i],i===2?cw*.75:cw,i===2?.75:1);bar(b[i],b[j],bw*1.15,out?1:.7);
        const m0=mid(a[i],a[j]),m1=mid(b[i],b[j]);X2(a[i],a[j],b[j],b[i],bw,out?1:.66);if(lv[k]<60){const c=mid(mid(a[i],b[j]),mid(a[j],b[i]));bar(mid(a[i],b[i]),c,bw*.7,.8);bar(mid(a[j],b[j]),c,bw*.7,.8);}}
      if(k%2===0){bar(b[0],b[2],bw*.8,.6);bar(b[1],b[3],bw*.8,.6);}}
    // feet: concrete shoes
    const f=w3(sx*40.4,0,sz*40.4);B.box(f[0],0,f[2],11.5,2.4,11.5,YAW,{c:[.42,.40,.37],m:M.CONCRETE,l:[.9,.45,.14]});}
  // ---- faces between the legs: belt girders, the arch under the first belt, crossed bracing above it
  const face=(q,f)=>{const c=[1,0,-1,0][q],s=[0,1,0,-1][q];return(u,h,o=0)=>[(f(h)-o)*c-u*s,h,(f(h)-o)*s+u*c];};
  for(let q=0;q<4;q++){const P=face(q,W),I=h=>W(h)-Lg(h);
    const belts=[[38.5,42.5],[64,69],[97.5,102]];for(const [h0,h1] of belts){const n=Math.max(4,Math.round(I(h0)*2/4.4)),a=I(h0),b=I(h1);bar(P(-a,h0),P(a,h0),.55);bar(P(-b,h1),P(b,h1),.6);for(let i=0;i<n;i++){const u0=lerp(-a,a,i/n),u1=lerp(-a,a,(i+1)/n),v0=lerp(-b,b,i/n),v1=lerp(-b,b,(i+1)/n);X2(P(u0,h0),P(u1,h0),P(v1,h1),P(v0,h1),.24);if(i)bar(P(u0,h0),P(v0,h1),.26);}
      // second girder on the inner side, seen through the first
      bar(P(-a,h0,Lg(h0)),P(a,h0,Lg(h0)),.4,.55);bar(P(-b,h1,Lg(h1)),P(b,h1,Lg(h1)),.4,.55);for(let i=0;i<n;i++)bar(P(lerp(-a,a,(i+(i%2))/n),h0,Lg(h0)),P(lerp(-b,b,(i+1-(i%2))/n),h1,Lg(h1)),.2,.5);}
    // arch
    {const N=18,arc=(t,g)=>{const h=17+ (38.5-17-g)*Math.sin(Math.PI*t)**.62;const e=I(Math.min(h,38.4))*(1-2*t);return[t===0?I(17):t===1?-I(17):lerp(e,I(17)*Math.cos(Math.PI*t),.72),h];};for(let i=0;i<N;i++){const a=arc(i/N,1.2),b=arc((i+1)/N,1.2),c=arc(i/N,4.2),d=arc((i+1)/N,4.2);bar(P(...a),P(...b),.46);bar(P(...c),P(...d),.42);bar(P(...c),P(...b),.2);bar(P(...a),P(...d),.2);bar(P(a[0],a[1]),P(a[0],38.5),.17,.8);}}
    // crossed bracing: panels split by a middle post
    const pan=[42.5,53.5,64];const up=[69,79,88.5,97.5],up2=[102,111,119,127,135,143];const X4=(L,w,post)=>{for(let k=0;k+1<L.length;k++){const h0=L[k],h1=L[k+1],a=I(h0),b=I(h1);if(k)bar(P(-a,h0),P(a,h0),w*1.2);if(post){bar(P(0,h0),P(0,h1),w*1.1);X2(P(-a,h0),P(0,h0),P(0,h1),P(-b,h1),w);X2(P(0,h0),P(a,h0),P(b,h1),P(0,h1),w);const m=(h0+h1)/2,c=I(m);bar(P(-c,m),P(c,m),w*.7,.8);}else X2(P(-a,h0),P(a,h0),P(b,h1),P(-b,h1),w);}};
    X4(pan,.34,1);X4(up,.30,1);X4(up2,.27,1);
    // ---- upper shaft 154 to 248: one square tower, corner posts, a middle post, small crosses
    let h=154,k=0;while(h<246){const d=Math.max(3.1,W(h)*.86),g=Math.min(248,h+d),a=W(h),b=W(g),bw=lerp(.27,.18,(h-154)/94);if(q<4){bar(P(-a,h),P(-b,g),lerp(.62,.42,(h-154)/94));bar(P(0,h),P(0,g),bw*1.15,.9);X2(P(-a,h),P(0,h),P(0,g),P(-b,g),bw);X2(P(0,h),P(a,h),P(b,g),P(0,g),bw);bar(P(-b,g),P(b,g),bw*1.25);if(k%3===0){bar(P(-b,g),P(0,g,b),bw*.8,.6);}}h=g;k++;}
    // ---- aerial, 254 to 333: three slender stages
    const st=[[256,283,2.15,1.95],[283,306,1.55,1.35],[306,324,.92,.72]];for(const [y0,y1,r0,r1] of st){const n=Math.round((y1-y0)/((r0+r1)*.95)),F=face(q,y=>lerp(r0,r1,(y-y0)/(y1-y0)));for(let i=0;i<n;i++){const a=lerp(y0,y1,i/n),b=lerp(y0,y1,(i+1)/n),ra=lerp(r0,r1,i/n),rb=lerp(r0,r1,(i+1)/n);bar(F(-ra,a),F(-rb,b),r0*.13);X2(F(-ra,a),F(ra,a),F(rb,b),F(-rb,b),r0*.062);bar(F(-rb,b),F(rb,b),r0*.075);
        if(y0<300&&i%2===0){const m=(a+b)/2;for(const u of[-.5,.5])bar(F(u*ra,m,-.0),F(u*ra,m,-1.5),.13,.9);bar(F(-ra*.9,m,-1.5),F(ra*.9,m,-1.5),.16,.95);}}   // dipole panels
      B.box(X,y1-.3,Z,r0*2.3,.5,r0*2.3,YAW,{c:[.8,.7,.6],l:[2.2,1.2,.4]},'');}}
  // mast head
  {const lamp=[.9,.45,.16];B.cyl(X,324,Z,.42,6,6,{c:[.8,.12,.02],l:[2.4,1.3,.45]});B.cyl(X,330,Z,.16,3,5,{c:[.8,.12,.02],l:lamp});}
  // lift shaft and the stairs around it, from the foot building to the deck
  {const r=3.6;for(let h=20;h<140;h+=6){for(let q=0;q<4;q++){const F=face(q,()=>r);bar(F(-r,h),F(-r,h+6),.34,.8);bar(F(-r,h+6),F(r,h+6),.22,.7);X2(F(-r,h),F(r,h),F(r,h+6),F(-r,h+6),.18,.6);}}const o={c:[.40,.33,.26],m:M.CONCRETE,l:[.62,.29,.08],ao:.6};B.box(X,20,Z,3.6,122,3.6,YAW,o);B.box(X,154,Z,2.3,92,2.3,YAW,{...o,l:[.5,.22,.06]});
    for(let h=22,k=0;h<138;h+=3,k++){const a=5.1;const c=[[a,a],[a,-a],[-a,-a],[-a,a]],p=c[k%4],q=c[(k+1)%4];bar([p[0],h,p[1]],[q[0],h+3,q[1]],.24,.75);bar([p[0],h+1.1,p[1]],[q[0],h+4.1,q[1]],.07,.7);}}
  // ---- main deck: two glazed floors with slanting panes, cream walls, the corners cut off
  const oct=(cut)=>(i,r)=>{const c=r*cut,p=[[r,-c],[r,c],[c,r],[-c,r],[-r,c],[-r,-c],[-c,-r],[c,-r]][i%8];return[p[0]*ca+p[1]*sa,-p[0]*sa+p[1]*ca];};
  const cream=[.78,.74,.66],hot={c:cream,l:[1.5,.72,.19]},soft={c:cream,l:[.72,.39,.15]},glass={c:[.25,.2,.15],m:M.OFFICE,e:[.86,.92,1],win:1.6};
  B.loft(X,Z,[[7.2,139.5,hot],[10.2,141.6,hot],[12.2,143.2,soft],[12.35,144.5,{...glass}],[12.95,147.3,soft],[12.75,148.6,soft],[12.75,149.3,{...glass}],[13.2,152.0,soft],[12.9,153.2,soft],[12.2,153.6,{c:[.3,.28,.26],l:[.3,.16,.05]}],[.3,153.7]],8,0,{},oct(.62));
  B.loft(X,Z,[[9.4,153.6,{c:[.6,.55,.48],l:[.9,.5,.18]}],[9.4,156.4,{c:[.35,.32,.3],l:[.3,.16,.05]}],[.3,156.5]],8,0,{},oct(.62));
  for(let i=0;i<8;i++){const a=oct(.62)(i,12.5),b=oct(.62)((i+1)%8,12.5);S.add(X+a[0],154.9,Z+a[1],X+b[0],154.9,Z+b[1],.1,W_,.9);}
  // ---- special deck, 250 m
  B.loft(X,Z,[[3.7,244.6,hot],[5.2,246.4,hot],[5.7,247.6,{...glass,win:1.2}],[5.95,250.2,soft],[5.7,251.3,soft],[4.4,252.2,soft],[4.3,254.6,{c:[.4,.35,.3],l:[.5,.27,.09]}],[.3,254.8]],12,.2,{});
  // ---- foot building: five floors of 1958 between the legs, shops lit below, a sign on the roof edge
  {const ow={c:[.62,.60,.55],m:M.OFFICE,e:[.8,.5,.72]};const r=(hx,hz)=>[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(p=>{const q=w3(p[0],0,p[1]);return[q[0],q[2]];});
    B.walls(r(31,23.5),0,4.2,{c:[.5,.45,.4],m:M.OFFICE,e:[.9,.8,1],bay:3.2,floor:4.2});B.walls(r(32.2,24.7),4.2,5.1,{c:cream,l:[.9,.55,.25],ao:1});B.flat(r(32.2,24.7),5.1,{c:[.2,.2,.2]});B.walls(r(30.5,23),5.1,19.6,{...ow,bay:3.1,floor:3.65});B.walls(r(31,23.5),19.6,21,{c:cream,l:[1.3,.75,.3],ao:1});B.flat(r(31,23.5),20.6,{c:[.28,.27,.26],m:M.CONCRETE,l:[.8,.4,.12]});
    B.box(...w3(-16,20.6,8),16,4.2,10,YAW,{c:[.5,.48,.45],m:M.CONCRETE,l:[.7,.36,.12]});B.box(...w3(18,20.6,-10),9,3,8,YAW,{c:[.45,.45,.45],m:M.CONCRETE,l:[.7,.36,.12]});for(const [x,z] of [[8,12],[13,12],[24,8],[-6,-14]])B.box(...w3(x,20.6,z),3,1.8,2.2,YAW,{c:[.45,.45,.45],l:[.7,.36,.12]});}
  // beacons (blinking is done by the light points), forecourt
  const red=[];for(const [h,r] of [[332.6,0],[306,1.6],[283,2.4],[254.6,4.4],[200,5.2],[153.8,12.4],[100,11.2]])for(let q=0;q<(r?4:1);q++){const a=q*Math.PI/2+Math.PI/4+0,p=w3(Math.cos(a)*r*1.414,h,Math.sin(a)*r*1.414);red.push([p[0],p[1]+.6,p[2]]);}
  return{red,h:333,solids:towerSolids(w3)};}
function towerSolids(w3){const o=[],add=(hx,hz,y0,h,cx=0,cz=0)=>{const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(s=>w3(cx+s[0]*hx,0,cz+s[1]*hz)),x=p.map(a=>a[0]),z=p.map(a=>a[2]);o.push({x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),y0,h});};
  add(23,17,0,21);for(let y=0;y<140;y+=10){const w=W(y+5),l=Lg(y+5)/2;if(w-l*2>4)for(const sx of[-1,1])for(const sz of[-1,1])add(l*.72,l*.72,y,y+10,sx*(w-l),sz*(w-l));else add(w*.72,w*.72,y,y+10);}add(3,3,20,140);add(9.5,9.5,139.5,157);for(let y=157;y<246;y+=15)add(W(y)*.74,W(y)*.74,y,y+15);add(4.5,4.5,244.5,255);add(1.4,1.4,255,306);add(.6,.6,306,333);return o;}

// the lit air around it: one soft sheet turned to the eye
export function towerHaze(scene){const m=new T.Mesh(new T.PlaneGeometry(1,1,1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:`varying vec2 q;void main(){vec3 c=vec3(${TOWER.x.toFixed(1)},150.,${TOWER.z.toFixed(1)}),d=normalize(vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z));q=vec2(position.x*300.,position.y*430.+165.);vec3 p=vec3(c.x,q.y,c.z)+vec3(d.z,0.,-d.x)*q.x+d*8.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 q;void main(){float y=q.y,w=y<150.?mix(46.,9.,pow(clamp(y/150.,0.,1.),.45)):mix(9.,2.,clamp((y-150.)/180.,0.,1.));float x=max(abs(q.x)-w*.6,0.);float a=exp(-x/26.)*.042+exp(-x/7.)*.045;a*=smoothstep(-30.,20.,y)*smoothstep(375.,300.,y)*smoothstep(150.,90.,abs(q.x));a*=1.+.7*exp(-abs(y-140.)/16.);gl_FragColor=vec4(vec3(1.,.40,.10)*a,0.);}`}));m.frustumCulled=false;m.renderOrder=4;m.name='towerhaze';scene.add(m);return m;}
