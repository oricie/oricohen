// Kit for the landmarks: a mesh builder that sorts everything into map cells, one material for all solid parts, "sticks" (lattice members and wires that never shimmer), smooth paths.
import * as T from 'three';import {U,lit} from './world.js';
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
export const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>x<a?a:x>b?b:x;
// materials of the solid mesh (byte in aE.a). aC = sqrt(albedo) + occlusion, aE = sqrt(light/6): baked floodlight for the plain ones, parameters for the patterned ones
export const M={PLAIN:0,BRICK:1,CONCRETE:2,TILE:3,OFFICE:4,LAMP:5,TRACK:6,ROAD:7,SHOP:8,GRASS:9,GRAVEL:10,CURTAIN:11,STONE:12,SIGN:13,GRANITE:14,PLATFORM:15};
const u8=v=>v<=0?0:v>=1?255:Math.round(v*255),sq=v=>u8(Math.sqrt(v)),sl=v=>u8(Math.sqrt(v/6));
export class Builder{ // quads and triangles in world metres; flat normals unless given. o: {c:[r,g,b] linear, ao: number or per corner, m, l:[r,g,b] light or e:[a,b,c] raw parameters, uv, n}
  constructor(cell=890){this.cell=cell;this.cells=new Map();}
  at(x,z){const k=Math.floor((x+1780)/this.cell)+'_'+Math.floor((z+1780)/this.cell);let q=this.cells.get(k);if(!q)this.cells.set(k,q={P:[],N:[],V:[],C:[],E:[],I:[]});return q;}
  poly(ps,o){const q=this.at(ps[0][0],ps[0][2]),b=q.P.length/3,n=ps.length;let N=o.n;if(!N){const a=ps[0],c=ps[1],d=ps[2],e=ps[n-1],ux=c[0]-a[0],uy=c[1]-a[1],uz=c[2]-a[2];let vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;if(x*x+y*y+z*z<1e-9){const f=e;vx=f[0]-d[0];vy=f[1]-d[1];vz=f[2]-d[2];const wx=c[0]-d[0],wy=c[1]-d[1],wz=c[2]-d[2];x=vy*wz-vz*wy;y=vz*wx-vx*wz;z=vx*wy-vy*wx;}const l=Math.hypot(x,y,z)||1;N=[x/l,y/l,z/l];}
    const c=o.c||[.5,.5,.5],e=o.l?[sl(o.l[0]),sl(o.l[1]),sl(o.l[2])]:o.e?[u8(o.e[0]),u8(o.e[1]),u8(o.e[2])]:[0,0,0],many=Array.isArray(N[0]);
    for(let i=0;i<n;i++){const p=ps[i],m=many?N[i]:N;q.P.push(p[0],p[1],p[2]);q.N.push(Math.round(m[0]*127),Math.round(m[1]*127),Math.round(m[2]*127),0);const w=o.uv?o.uv[i]:Math.abs(m[1])>.7?[p[0],p[2]]:[(p[0]*-m[2]+p[2]*m[0]),p[1]];q.V.push(w[0],w[1]);const ao=o.ao==null?1:o.ao.length?o.ao[i]:o.ao;q.C.push(sq(c[0]),sq(c[1]),sq(c[2]),u8(ao));
      const L=o.lv?o.lv[i]:null;if(L)q.E.push(sl(L[0]),sl(L[1]),sl(L[2]),o.m||0);else q.E.push(e[0],e[1],e[2],o.m||0);}
    for(let i=1;i+1<n;i++)q.I.push(b,b+i,b+i+1);}
  // box standing at (x,y,z) (centre of its foot), turned by a. faces: string of sides to leave out: 't','b','n','s','e','w'
  box(x,y,z,w,h,d,a,o,skip='b'){const c=Math.cos(a||0),s=Math.sin(a||0),X=w/2,Z=d/2,f=(u,v,t)=>[x+u*c+t*s,v,z-u*s+t*c],A=o.ao==null?1:o.ao,g=(p,k)=>this.poly(p,{...o,ao:k});const lo=A*.62,y1=y+h;
    if(!skip.includes('s'))g([f(-X,y,Z),f(X,y,Z),f(X,y1,Z),f(-X,y1,Z)],[lo,lo,A,A]);if(!skip.includes('n'))g([f(X,y,-Z),f(-X,y,-Z),f(-X,y1,-Z),f(X,y1,-Z)],[lo,lo,A,A]);
    if(!skip.includes('e'))g([f(X,y,Z),f(X,y,-Z),f(X,y1,-Z),f(X,y1,Z)],[lo,lo,A,A]);if(!skip.includes('w'))g([f(-X,y,-Z),f(-X,y,Z),f(-X,y1,Z),f(-X,y1,-Z)],[lo,lo,A,A]);
    if(!skip.includes('t'))g([f(-X,y1,Z),f(X,y1,Z),f(X,y1,-Z),f(-X,y1,-Z)],A);if(!skip.includes('b'))g([f(-X,y,-Z),f(X,y,-Z),f(X,y,Z),f(-X,y,Z)],A*.6);}
  // stacked rings: [[radius or [rx,rz], y, optionsOfTheBandAbove],...] with n sides, or a footprint function ring(k,r)->[x,z]
  loft(x,z,rings,n,a,o,shape){const P=(r,i)=>{if(shape){const q=shape(i,r);return[x+q[0],z+q[1]];}const t=(i+.5)/n*6.28318+(a||0);return[x+Math.cos(t)*r,z+Math.sin(t)*r];};
    for(let k=0;k+1<rings.length;k++){const A=rings[k],B=rings[k+1],q={...o,...(A[2]||{})};for(let i=0;i<n;i++){const a0=P(A[0],i),a1=P(A[0],(i+1)%n),b0=P(B[0],i),b1=P(B[0],(i+1)%n);const L=Math.hypot(a1[0]-a0[0],a1[1]-a0[1]);
        const oo={...q};if(q.win)oo.uv=[[Math.round(L/q.win),0],[0,0],[0,1],[Math.round(L/q.win),1]].map(w=>[w[0]+i*31,w[1]+k*7+Math.round(A[1])]);this.poly([[a1[0],A[1],a1[1]],[a0[0],A[1],a0[1]],[b0[0],B[1],b0[1]],[b1[0],B[1],b1[1]]],oo);}}}
  cyl(x,y,z,r,h,n,o,r2){r2=r2==null?r:r2;for(let i=0;i<n;i++){const a=i/n*6.28318,b=(i+1)/n*6.28318,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);this.poly([[x+cb*r,y,z+sb*r],[x+ca*r,y,z+sa*r],[x+ca*r2,y+h,z+sa*r2],[x+cb*r2,y+h,z+sb*r2]],{...o,n:[[cb,0,sb],[ca,0,sa],[ca,0,sa],[cb,0,sb]],uv:o.uv});}if(r2>.05){const t=[];for(let i=n-1;i>=0;i--){const a=i/n*6.28318;t.push([x+Math.cos(a)*r2,y+h,z+Math.sin(a)*r2]);}this.poly(t,o);}}
  // a flat outline (array of [x,z]) at height y
  flat(pts,y,o){const C=pts.map(p=>new T.Vector2(p[0],p[1])),F=T.ShapeUtils.triangulateShape(C,[]);for(const f of F){const t=f.map(i=>[pts[i][0],y,pts[i][1]]),k=(t[1][0]-t[0][0])*(t[2][2]-t[0][2])-(t[1][2]-t[0][2])*(t[2][0]-t[0][0]);if(k>0)t.reverse();this.poly(t,{...o,n:[0,1,0]});}}
  // walls of an outline from y0 to y1, looking outwards
  walls(pts,y0,y1,o){let A=0;for(let i=0,j=pts.length-1;i<pts.length;j=i++)A+=pts[j][0]*pts[i][1]-pts[i][0]*pts[j][1];const P=A>0?pts:pts.slice().reverse();let run=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;let uv;if(o.bay){const n=Math.max(1,Math.round(L/o.bay)),f=(y1-y0)/Math.max(1,Math.round((y1-y0)/(o.floor||3.7)));uv=[[run+n,0],[run,0],[run,Math.round((y1-y0)/f)],[run+n,Math.round((y1-y0)/f)]];run+=n;}else{uv=[[run+L,y0],[run,y0],[run,y1],[run+L,y1]];run+=L;}
      this.poly([[b[0],y0,b[1]],[a[0],y0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]]],{...o,uv,ao:o.ao||[.6,.6,1,1]});}}
  // lay a baked model into the map: p Float32 xyz, others as in the cells; turn a, place at x,y,z
  model(m,x,y,z,a){const q=this.at(x,z),b=q.P.length/3,c=Math.cos(a),s=Math.sin(a);for(let i=0;i<m.nv;i++){const X=m.P[i*3],Z=m.P[i*3+2],nx=m.N[i*4],nz=m.N[i*4+2];q.P.push(x+X*c+Z*s,y+m.P[i*3+1],z-X*s+Z*c);q.N.push(Math.round(nx*c+nz*s),m.N[i*4+1],Math.round(-nx*s+nz*c),0);q.V.push(m.V[i*2],m.V[i*2+1]);for(let j=0;j<4;j++){q.C.push(m.C[i*4+j]);q.E.push(m.E[i*4+j]);}}for(let i=0;i<m.I.length;i++)q.I.push(b+m.I[i]);}
  build(scene,mat,name){const out=[];for(const [k,q] of this.cells){const n=q.P.length/3,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(q.P),3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(q.N),4,true));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(q.V),2));g.setAttribute('aC',new T.BufferAttribute(new Uint8Array(q.C),4,true));g.setAttribute('aE',new T.BufferAttribute(new Uint8Array(q.E),4,true));g.setIndex(new T.BufferAttribute(n>65535?new Uint32Array(q.I):new Uint16Array(q.I),1));g.computeBoundingSphere();g.computeBoundingBox();
      const m=new T.Mesh(g,mat);m.name=(name||'landmarks')+k;m.matrixAutoUpdate=false;m.receiveShadow=true;scene.add(m);out.push(m);}this.cells.clear();return out;}
}
export const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float ln(float d,float w){float a=fwidth(d)*.7+.003;return (1.-smoothstep(w-a,w+a,abs(d)))*min(1.,w*2./a);}`;
export function solidMaterial(signs,hole){const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:1});const un={uSg:{value:signs},uT:U.time};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,un);s.vertexShader='attribute vec4 aC,aE;varying vec4 vC,vE;varying vec2 vV;\n'+s.vertexShader.replace('#include <uv_vertex>','vC=aC;vE=aE;vV=uv;');
    if(hole)s.uniforms.uHole=hole.uniform;s.fragmentShader='varying vec4 vC,vE;varying vec2 vV;uniform sampler2D uSg;uniform float uT;\n'+(hole?'uniform sampler2D uHole;\n'+hole.glsl:'')+NOISE+`vec3 gEm;float gRo,gAo;vec3 gNm;\n`+s.fragmentShader.replace('#include <map_fragment>',`{
      int k=int(vE.a*255.+.5);vec3 c=vC.rgb*vC.rgb,L=vE.rgb*vE.rgb*6.;gAo=vC.a;gRo=.82;gNm=vec3(0.,0.,1.);gEm=vec3(0.);vec2 q=vV,fw=fwidth(q);float fp=max(fw.x,fw.y);
      if(k==0||k==14){float n=n2(q*.6)*.6+n2(q*2.7)*.4,dr=n2(vec2(q.x*1.6,q.y*.12));c*=.72+.3*n+.22*dr;if(k==14){vec2 b=vec2(q.x/1.1+.5*step(1.,mod(q.y/.55,2.)),q.y/.55),f=abs(fract(b)-.5);c*=(.86+.28*h2(floor(b)))*(1.-.45*max(smoothstep(.47,.49,f.x),smoothstep(.45,.485,f.y))*exp(-fp*7.));}gEm=c*L;}
      else if(k==1){vec2 b=vec2(q.x/.23+.5*step(1.,mod(q.y/.075,2.)),q.y/.075),f=abs(fract(b)-.5);float nr=exp(-fp*34.),j=max(smoothstep(.44,.48,f.x),smoothstep(.38,.46,f.y)),so=n2(q*.35)*.55+n2(vec2(q.x*1.3,q.y*.16))*.45;c*=(1.+(h2(floor(b))-.5)*.75*nr);c=mix(c,vec3(.30,.27,.24),j*.55*nr);c*=.42+.95*so;gEm=c*L;}
      else if(k==2){float n=n2(q*.5)*.5+n2(q*3.1)*.2+n2(vec2(q.x*2.2,q.y*.1))*.45;vec2 d=abs(fract(q/vec2(1.8,.9))-.5)*vec2(1.8,.9);float jn=max(ln(.9-d.x,.012),ln(.45-d.y,.01));c*=(.42+.72*n)*(1.-.35*jn);gEm=c*L;}
      else if(k==3){float r=fract(q.x/.32)-.5,nr=exp(-fp*7.);float rib=smoothstep(.30,.12,abs(r)),row=smoothstep(.0,.16,fract(q.y/.27));c*=(.8+.4*n2(q*.8))*mix(1.,.5+.7*rib,nr)*mix(1.,.62+.38*row,nr);gNm=normalize(vec3(-clamp(r*4.,-1.,1.)*.7*nr*step(abs(r),.3),.12*nr,1.));gRo=.42;gEm=c*L*(.7+.6*rib*nr);}
      else if(k==4||k==11){ // windows: uv counts bays and floors. e = glass width, glass height, share of lit rooms
        vec2 id=floor(q),f=fract(q)-.5;vec2 aa=fw*.75+.002;float gx=1.-smoothstep(vE.r*.5-aa.x,vE.r*.5+aa.x,abs(f.x)),gy=1.-smoothstep(vE.g*.5-aa.y,vE.g*.5+aa.y,abs(f.y));float gl=mix(gx*gy,vE.r*vE.g,smoothstep(.45,1.1,fp));
        float fl=h2(vec2(id.y*.37,3.1)),te=h2(vec2(floor(id.x/5.),id.y)),w=h2(id*.71+.3);float on=step(1.-vE.b,te*.55+fl*.25+w*.2)*step(.08,w);vec3 tint=mix(vec3(.80,.95,.88),vec3(1.,.74,.44),step(k==4?.72:.84,h2(vec2(floor(id.x/5.),id.y+9.))));
        float ceil_=smoothstep(-.5,.5,f.y/max(vE.g,.1));float far=smoothstep(.35,.9,fp);float bl=step(.62,h2(id+4.))*step(.1,f.y/vE.g+.2);
        gEm=tint*on*gl*mix((.22+.95*ceil_*ceil_)*(.6+.7*w)*(1.-.45*bl),.62,far)*1.15;vec3 gc=vec3(.012,.018,.024);float mul=k==4?ln(f.x,.02):0.;c=mix(c*(.75+.4*n2(q*vec2(.7,.3))),gc,gl*(1.-mul));gEm*=1.-mul;gRo=mix(.75,.08,gl);}
      else if(k==5){gEm=c*L.r*4.;c*=.1;}
      else if(k==6){float g=.53+.19*vE.r,a=abs(q.x);float nr=exp(-fp*16.),bal=h2(floor(q*17.));vec3 b=vec3(.30,.245,.205)*(.6+.55*mix(.5,bal,nr))*(.7+.6*n2(q*.31));float sl=smoothstep(.13,.11,abs(fract(q.y/.62)-.5)*.62)*step(a,g+.45);b=mix(b,vec3(.17,.155,.14)*.8,sl*.8*nr);b=mix(b,vec3(.13,.07,.045),exp(-pow((a-g)*5.,2.))*.6);float rl=ln(a-g,.038);c=mix(b,vec3(.42,.42,.44),rl);gRo=mix(.95,.18,rl);c*=c.r>9.?0.:1.;gEm=vec3(0.);}
      else if(k==7){float hw=vE.r*25.5,a=abs(q.x);float n=n2(q*.8)*.5+n2(q*vec2(1.3,.07))*.5;c=vec3(.060,.060,.064)*(.6+.8*n);float pt=max(ln(a-hw+.55,.075),ln(q.x,.07)*step(fract(q.y/12.),.5)*step(3.,hw));c=mix(c,vec3(.6),pt*.8);gRo=.42;gEm=c*vec3(1.,.58,.2)*vE.g*1.6*(1.+.4*n);gEm*=.55+.9*pow(.5+.5*cos(q.y*6.28318/36.),2.);}
      else if(k==8){ // a small bar under the arches: lit paper windows, cloth over the door, people inside. e.r = variety, e.g = brightness
        float v=floor(vE.r*255.+.5)*.0731;vec2 p=q;float u=p.x+floor(v*3.)*2.;vec3 warm=mix(vec3(1.,.50,.17),vec3(1.,.70,.38),h2(vec2(v,2.)));float nr=exp(-fp*7.);
        float in_=n2(vec2(u*1.3,p.y*1.6+v));vec3 e=warm*(.30+.75*in_)*(.45+.75*smoothstep(.4,2.6,p.y));float mod_=step(.5,vE.b),pap=step(.45,h2(vec2(floor(u/1.8),v)))*(1.-mod_);if(mod_>.5){float sh=h2(vec2(floor(u/2.7),v+2.));vec3 tn=sh<.35?vec3(1.,.96,.88):sh<.6?vec3(.80,.95,1.):sh<.8?vec3(1.,.80,.62):vec3(1.,.72,.80);e=tn*(.45+.5*in_)*(.55+.55*smoothstep(.3,2.7,p.y));float sf=step(.4,h2(vec2(floor(u/.9),floor(p.y/.42)+v)));e*=1.-.55*sf*step(p.y,1.9)*step(.8,p.y)*smoothstep(.42,.36,abs(fract(u/.9)-.5));e*=1.-.5*ln(fract(p.y/.42)-.5,.05)*step(p.y,1.95)*nr;}vec2 g=vec2(fract(u/.45)-.5,fract(p.y/.46)-.5);float gr=max(ln(g.x,.05),ln(g.y,.05));e=mix(e,warm*1.05*(1.-.7*gr*mix(.45,1.,nr)),pap*step(.75,p.y));
        e*=1.-.85*ln(fract(u/1.8)-.5,.028);{vec2 id=vec2(floor(u/.62),v);float hh=h2(id+3.),on=step(.42,hh)*(1.-pap);vec2 d=vec2((fract(u/.62)-.5)*.62-(hh-.6)*.25,p.y-1.22-hh*.22);float dy=-.10-d.y,bod=smoothstep(.03,-.03,min(length(d*vec2(1.,.85))-.105,max(abs(d.x)-.205*sqrt(clamp(dy/.16,0.,1.)),-dy)));e*=1.-.9*bod*on;}
        if(p.y<.62)e=warm*.10;float no=step(1.86,p.y)*step(p.y,2.42)*(1.-mod_);vec3 cl=h2(vec2(v,7.))>.5?vec3(.02,.035,.12):vec3(.30,.02,.012);float hem=ln(fract(u/.62)-.5,.02);e=mix(e,cl*(1.+.6*warm)*(.8+.4*sin(u*13.)),no*(1.-hem)*step(.25,h2(vec2(floor(u/3.),v+1.))));
        gEm=e*vE.g*2.1;c=vec3(.10,.07,.05);gRo=.5;}
      else if(k==9||k==16){${hole?'if(holed(vWp.xz))discard;':''}float n=n2(q*.12)*.5+n2(q*.9)*.3+n2(q*7.)*.2;c*=.5+.9*n;c=mix(c,vec3(.20,.13,.05)*.55,smoothstep(.58,.75,n2(q*.23+7.))*.7);gRo=.95;gEm=c*L;}
      else if(k==10){float n=n2(q*.4)*.5+mix(.5,h2(floor(q*24.)),exp(-fp*9.))*.5;c*=.6+.75*n;gRo=.95;gEm=c*L;}
      else if(k==12){vec2 b=q/vec2(1.25,.82);b.x+=.5*step(1.,mod(b.y,2.))+.35*sin(floor(b.y)*4.1);b.y+=.10*sin(b.x*2.3);vec2 i=floor(b),f=abs(fract(b)-.5);float nr=exp(-fp*2.4);c*=(.62+.65*h2(i))*(.7+.5*n2(q*1.7))*(1.-.7*max(smoothstep(.42,.49,f.x),smoothstep(.38,.48,f.y))*nr);c*=mix(.55,1.,smoothstep(-2.2,-.4,vWp.y));gEm=c*L;gRo=.8;}
      else if(k==13){vec4 t=texture2D(uSg,q);gEm=t.rgb*vE.r*8.*c;c=t.rgb*.4;gRo=.5;}
      else if(k==15){float n=n2(q*.7);c*=.6+.5*n;float a=abs(q.x);c=mix(c,vec3(.55,.36,.03),ln(a-vE.r*25.5+.9,.15)*.9);gEm=c*vE.g*2.*vec3(.92,1.,.93);gRo=.5;}
      diffuseColor.rgb=c*mix(.35,1.,gAo);gEm*=1.;}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;')
      .replace('#include <normal_fragment_maps>','if(gNm.z<.999){vec3 wn=inverseTransformDirection(normal,viewMatrix),tx=normalize(vec3(-wn.z,0.,wn.x)+1e-4),ty=cross(wn,tx);normal=normalize((viewMatrix*vec4(tx*gNm.x+ty*gNm.y+wn*gNm.z,0.)).xyz);}')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;\n#include <emissivemap_fragment>')
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gAo;reflectedLight.indirectSpecular*=gAo*gAo;');};
  m.customProgramCacheKey=()=>'lm-solid'+!!hole;return lit(m,{k:2.2,fall:16,key:'lm',spec:.8});}
// ---------- sticks: every lattice bar, wire, rail and pole. Two draws per group: real square bars where they are wider than a pixel, and one-pixel ribbons with the lost width taken from the opacity where they are thinner.
const sU={uPx:{value:1/450}};export const stickUniforms=sU;
export class Sticks{constructor(){this.A=[];this.B=[];this.C=[];}
  // l: strength of the light the bar gives back (0..1 -> 0..6), w width in metres
  add(ax,ay,az,bx,by,bz,w,c,l=0){this.A.push(ax,ay,az,w);this.B.push(bx,by,bz,l);this.C.push(sq(c[0]),sq(c[1]),sq(c[2]),255);}
  get n(){return this.A.length/4;}
  build(scene,o={}){const n=this.n;if(!n)return null;const A=new T.InstancedBufferAttribute(new Float32Array(this.A),4),B=new T.InstancedBufferAttribute(new Float32Array(this.B),4),C=new T.InstancedBufferAttribute(new Uint8Array(this.C),4,true);
    const box=new T.Box3();for(let i=0;i<n;i++){box.expandByPoint(_a.set(this.A[i*4],this.A[i*4+1],this.A[i*4+2]));box.expandByPoint(_a.set(this.B[i*4],this.B[i*4+1],this.B[i*4+2]));}
    const mk=(P,N,I,mat,A,B,C,n,box)=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3));g.setIndex(I);g.setAttribute('iA',A);g.setAttribute('iB',B);g.setAttribute('iC',C);g.instanceCount=n;g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new T.Sphere());const m=new T.Mesh(g,mat);m.matrixAutoUpdate=false;scene.add(m);return m;};
    const P=[],N=[],I=[];[[0,1],[1,0],[0,-1],[-1,0]].forEach((d,i)=>{const t=[d[1],-d[0]];for(const [u,v] of [[0,-1],[0,1],[1,1],[1,-1]]){P.push(u,d[0]*.5+t[0]*v*.5,d[1]*.5+t[1]*v*.5);N.push(0,d[0],d[1]);}const b=i*4;I.push(b,b+2,b+1,b,b+3,b+2);});
    const k=o.tower?1:0,far=mk([0,-.5,0,0,.5,0,1,.5,0,1,-.5,0],[0,0,1,0,0,1,0,0,1,0,0,1],[0,1,2,0,2,3],matF[k]||(matF[k]=stickMat(true,k)),A,B,C,n,box);far.renderOrder=3;far.name='threads';
    // the thick version only near the camera: one draw per map cell
    const cs=new Map(),cz=o.cell||1e9;for(let i=0;i<n;i++){const q=Math.floor((this.A[i*4]+2400)/cz)+'_'+Math.floor((this.A[i*4+2]+2400)/cz);(cs.get(q)||cs.set(q,[]).get(q)).push(i);}
    const out=[];for(const l of cs.values()){const a=new Float32Array(l.length*4),b=new Float32Array(l.length*4),c=new Uint8Array(l.length*4),bx=new T.Box3();l.forEach((i,j)=>{for(let u=0;u<4;u++){a[j*4+u]=this.A[i*4+u];b[j*4+u]=this.B[i*4+u];c[j*4+u]=this.C[i*4+u];}bx.expandByPoint(_a.set(a[j*4],a[j*4+1],a[j*4+2]));bx.expandByPoint(_a.set(b[j*4],b[j*4+1],b[j*4+2]));});
      const near=mk(P,N,I,matN[k]||(matN[k]=stickMat(false,k)),new T.InstancedBufferAttribute(a,4),new T.InstancedBufferAttribute(b,4),new T.InstancedBufferAttribute(c,4,true),l.length,bx);near.name='bars';out.push({near,far,box:bx,reach:o.reach||500});}
    this.A=this.B=this.C=null;return out;}
}
const _a=new T.Vector3(),matN=[],matF=[];
// the tower's own floodlight (sodium, from below and from inside) is worked out in the shader from the height: bright at the foot of each stage, thinning upwards, dark right over the decks
export const TOWER={x:-846,z:622};
const TL=`vec3 paint(float y){float b=floor(clamp(y,0.,332.9)/47.571);return mod(b,2.)<.5?vec3(.80,.105,.018):vec3(.80,.74,.62);}
 vec3 sodium(float y){float b=floor(clamp(y,0.,332.9)/47.571);return mod(b,2.)<.5?vec3(.74,.185,.010):vec3(1.,.50,.115);}
 float stage(float y){float a=y<141.?mix(1.20,.80,y/141.)*(1.-.35*exp(-y*.25)):y<248.?mix(1.18,.72,(y-150.)/98.):mix(1.05,.62,(y-254.)/79.);return a+.55*exp(-max(141.-y,0.)*.13)*step(y,141.);}`;
function stickMat(thin,tower){const m=new T.MeshStandardMaterial({roughness:.62,metalness:0,envMapIntensity:1,transparent:thin,depthWrite:!thin,side:thin?T.DoubleSide:T.FrontSide});if(thin)m.forceSinglePass=true;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,sU);s.vertexShader='attribute vec4 iA,iB,iC;uniform float uPx;varying vec4 vC;varying float vA,vH;varying vec3 vN2;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`vec3 ax=iB.xyz-iA.xyz;float len=max(length(ax),1e-4);ax/=len;vec3 su=normalize(abs(ax.y)>.93?cross(ax,vec3(.28,0.,.96)):cross(ax,vec3(0.,1.,0.))),sv=cross(su,ax);
      vec3 mid=iA.xyz+(iB.xyz-iA.xyz)*position.x;float dist=length(mid-cameraPosition),px=dist*uPx/projectionMatrix[1][1],pm=length((iA.xyz+iB.xyz)*.5-cameraPosition)*uPx/projectionMatrix[1][1];float w=iA.w;vA=1.;vH=fract(dot(iA.xyz,vec3(3.17,5.31,7.77)));
      ${thin?`vec3 vw=normalize(cameraPosition-mid);vec3 sd=normalize(cross(ax,vw)+1e-5);float keep=step(w,pm);vA=clamp(w/px,0.,1.)*1.0;w=px*1.02*keep;vec3 objectNormal=vw;vec3 off=sd*position.y*w;`
      :`float keep=step(pm,w);w*=keep;vec3 objectNormal=su*normal.y+sv*normal.z;vec3 off=(su*position.y+sv*position.z)*w;`}
      vC=vec4(iC.rgb*iC.rgb,iB.w);vN2=objectNormal;`).replace('#include <begin_vertex>','vec3 transformed=mid*1.+off;if(keep<.5)transformed=vec3(0.,-9000.,0.);');
    s.fragmentShader='varying vec4 vC;varying float vA,vH;varying vec3 vN2;\n'+TL+'\n'+s.fragmentShader.replace('#include <map_fragment>',tower?`diffuseColor=vec4(paint(vWp.y),vA);`:`diffuseColor=vec4(vC.rgb,vA);`)
      .replace('#include <emissivemap_fragment>',(tower?`{vec3 r=vec3(vWp.x-(${TOWER.x.toFixed(1)}),0.,vWp.z-(${TOWER.z.toFixed(1)}));vec3 o=normalize(r+1e-3);float up=-vN2.y*.5+.5,out_=dot(normalize(vN2),o)*.5+.5;float R=length(r),dep=smoothstep(.30,1.05,R/(1.45*exp(-vWp.y/62.)*32.+4.));
        float sh=${thin?'.70':'(.10+.62*up*up+.55*out_*out_)'}*(.8+.4*vH)*mix(.42,1.,dep);totalEmissiveRadiance+=sodium(vWp.y)*sh*stage(vWp.y)*vC.a*2.0;}`:`totalEmissiveRadiance+=diffuseColor.rgb*vC.a*6.;`)+'\n#include <emissivemap_fragment>')
      .replace('#include <fog_fragment>',tower?'{float keepA=gl_FragColor.a;vec3 raw=gl_FragColor.rgb;\n#include <fog_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,raw,.45);}':'#include <fog_fragment>');};
  m.customProgramCacheKey=()=>'stick'+thin+tower;return lit(m,{k:1.6,fall:16,key:'st'+thin+tower});}
// ---------- paths ----------
export class Path{ // polyline [x,z,...] made smooth and measured; pos(s) works without garbage
  constructor(p,smooth=true,step=4,ext=0){let q=[];const n=p.length/2;for(let i=0;i<n;i++){if(q.length&&Math.hypot(p[i*2]-q[q.length-1][0],p[i*2+1]-q[q.length-1][1])<.4)continue;q.push([p[i*2],p[i*2+1]]);}
    if(ext){const e=(a,b)=>{const d=Math.hypot(a[0]-b[0],a[1]-b[1])||1;return[a[0]+(a[0]-b[0])/d*ext,a[1]+(a[1]-b[1])/d*ext];};q=[e(q[0],q[1]),...q,e(q[q.length-1],q[q.length-2])];}
    const o=[];if(smooth&&q.length>2){const g=i=>q[Math.max(0,Math.min(q.length-1,i))];for(let i=0;i+1<q.length;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),L=Math.hypot(c[0]-b[0],c[1]-b[1]),l0=Math.hypot(b[0]-a[0],b[1]-a[1])||L,l2=Math.hypot(d[0]-c[0],d[1]-c[1])||L,m=Math.max(1,Math.round(L/step));
        const T0=[0,1].map(k=>((c[k]-b[k])/L*l0+(b[k]-a[k])/l0*L)/(L+l0)*L),T1=[0,1].map(k=>((d[k]-c[k])/l2*L+(c[k]-b[k])/L*l2)/(L+l2)*L);for(let j=0;j<m;j++){const t=j/m,t2=t*t,t3=t2*t;o.push([0,1].map(k=>(2*t3-3*t2+1)*b[k]+(t3-2*t2+t)*T0[k]+(3*t2-2*t3)*c[k]+(t3-t2)*T1[k]));}}o.push(q[q.length-1]);}else o.push(...q);
    this.n=o.length;this.x=new Float32Array(o.map(a=>a[0]));this.z=new Float32Array(o.map(a=>a[1]));this.y=new Float32Array(this.n);this.s=new Float32Array(this.n);for(let i=1;i<this.n;i++)this.s[i]=this.s[i-1]+Math.hypot(this.x[i]-this.x[i-1],this.z[i]-this.z[i-1]);this.len=this.s[this.n-1];}
  seg(s){let a=0,b=this.n-1;while(b-a>1){const m=a+b>>1;if(this.s[m]<=s)a=m;else b=m;}return a;}
  pos(s,o){s=clamp(s,0,this.len);const i=this.seg(s),t=(s-this.s[i])/((this.s[i+1]-this.s[i])||1),dx=this.x[i+1]-this.x[i],dz=this.z[i+1]-this.z[i],l=Math.hypot(dx,dz)||1;o.x=this.x[i]+dx*t;o.z=this.z[i]+dz*t;o.y=this.y[i]+(this.y[i+1]-this.y[i])*t;o.dx=dx/l;o.dz=dz/l;return o;}
  near(x,z){if(!this.ml){let m=0;for(let i=0;i+1<this.n;i++)m=Math.max(m,Math.hypot(this.x[i+1]-this.x[i],this.z[i+1]-this.z[i]));this.ml=m+.01;}
    let bd=1e18,bs=0,sg=1,lim=1e30;for(let i=0;i+1<this.n;i++){const ax=this.x[i],az=this.z[i];if((ax-x)*(ax-x)+(az-z)*(az-z)>lim)continue;const dx=this.x[i+1]-ax,dz=this.z[i+1]-az,l=dx*dx+dz*dz||1,t=clamp(((x-ax)*dx+(z-az)*dz)/l,0,1),px=ax+dx*t-x,pz=az+dz*t-z,d=px*px+pz*pz;if(d<bd){bd=d;lim=(Math.sqrt(d)+this.ml)**2;bs=this.s[i]+Math.sqrt(l)*t;sg=dx*(z-az)-dz*(x-ax)>0?1:-1;}}this.d=Math.sqrt(bd);this.side=sg;return bs;}
}
