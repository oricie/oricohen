// Beyond the map: the plain with its lights, the bay with ships, Shinjuku, Ikebukuro, mountains. Two draws. True places, but with a haze of its own: it fades into whatever sky stands behind it, and nothing is cut by the far plane.
import * as T from 'three';import {U} from './world.js';import {HORIZON} from './sky.js';import {rng,NOISE,stickUniforms} from './lm-kit.js';
const R=rng(35),rr=(a,b)=>a+R()*(b-a);
const sea=(x,z)=>Math.min(x-(380-.28*(z-1500)),z-(900+.45*Math.max(0,x-1780)),x>1000?1e9:z-1500);   // > 0 on the water
const SEA='float sea(vec2 p){return min(min(p.x-(380.-.28*(p.y-1500.)),p.y-(900.+.45*max(0.,p.x-1780.))),p.x>1000.?1e9:p.y-1500.);}';
// same haze as sky.js cityAir, so the edge of the map does not show
const HAZE=`uniform float uD;${HORIZON}
#define fogColor skyH(w-cameraPosition)
float vis(float d){float a=d/2850.;return max(exp(-a*a-d*1.5e-5),.10*exp(-d*.00010));}`;
const FAR='gl_Position.z=min(gl_Position.z,gl_Position.w*.99998);';
export function buildHorizon(scene){const un={t:U.time,uPx:stickUniforms.uPx,fogColor:{value:scene.fog?scene.fog.color:new T.Color(.02,.02,.04)},uD:{value:.00062}};
  // ---- the plain and the sea
  const P=[],I=[],rs=[0,2600,4200,7000,12000,22000,45000],n=48;for(const r of rs)for(let i=0;i<n;i++){const a=i/n*6.28319;P.push(Math.cos(a)*r,-2.1,Math.sin(a)*r);}for(let j=0;j+1<rs.length;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;I.push(a,b,d,a,d,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);
  const pm=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:un,vertexShader:`varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);${FAR}}`,
    fragmentShader:`varying vec3 w;uniform float t;${HAZE}\n${NOISE}\n${SEA}
      float dots(vec2 p,float s,float k){vec2 q=p/s,i=floor(q),f=fract(q)-.5;float a=length(fwidth(q));vec2 o=vec2(h2(i),h2(i+7.))-.5;float r=.05+a*.8;float d=smoothstep(r,0.,length(f-o*.7));return step(k,h2(i+3.))*d*min(1.,.012/(r*r));}
      void main(){vec2 p=w.xz;if(abs(p.x)<1780.&&abs(p.y)<1580.)discard;float d=distance(cameraPosition,w),v=vis(d),s=sea(p);vec3 c;vec3 V=normalize(cameraPosition-w);
        if(s>0.){float f=pow(1.-max(V.y,0.),5.);float wv=n2(p*.02+t*.05)*.5+n2(p*vec2(.11,.05)-t*.1)*.5;c=mix(vec3(.006,.010,.014),fogColor*vec3(.9,1.1,1.5)+vec3(.012,.014,.03),f*.75)*(.75+.5*wv);float gl=exp(-s*.004)*.10;c+=vec3(1.,.55,.22)*gl*wv*f;}
        else{float big=n2(p*.0016)*.6+n2(p*.006)*.4,near=exp(-d*.00022);vec2 q=mat2(.8,.6,-.6,.8)*p;float st=ln(fract(q.x/210.+.2*sin(q.y*.003))-.5,.02)+ln(fract(q.y/160.)-.5,.02);
          c=vec3(.011,.011,.015)*(.6+big)+vec3(1.,.50,.17)*st*.10*(.4+big);
          vec3 l=vec3(1.,.62,.28)*dots(p,34.,.55)+vec3(.82,1.,.90)*dots(p+13.,41.,.62)+vec3(1.,.82,.55)*dots(p*1.03+5.,150.,.45)*2.5*smoothstep(1500.,4500.,d);c+=l*1.5*(.35+big);c+=vec3(.9,.52,.26)*(.020+.050*smoothstep(1500.,6000.,d))*(.3+big);}
        float far=smoothstep(2500.,26000.,d);gl_FragColor=vec4(mix(fogColor,c,v)+c*.35*(1.-v),1.-.92*far);}`});
  const pl=new T.Mesh(g,pm);pl.frustumCulled=false;pl.renderOrder=-3;pl.matrixAutoUpdate=false;pl.name='plain';
  // ---- everything that stands on it. a: x z yaw kind, s: w h d lit, c: colour
  const A=[],S=[],C=[],add=(x,z,w,h,d,yaw,lit,c=[.05,.048,.055],k=0,y=-2)=>{A.push(x,y,z,yaw);S.push(w,h,d,lit);C.push(c[0],c[1],c[2],k);};
  const L=[];const city=(m,r0,r1,smin,smax)=>{for(let i=0;i<m;i++){const a=R()*6.28319,r=Math.sqrt(rr(r0*r0,r1*r1)),x=Math.cos(a)*r,z=Math.sin(a)*r;if((Math.abs(x)<1815&&Math.abs(z)<1615)||sea(x,z)>-25)continue;const core=Math.exp(-Math.hypot(x+200,z+1800)/2600),q=R();const h=q<.72?rr(8,24):q<.95?rr(22,46)*(1+.4*core):rr(45,85)*(1+.4*core),g=rr(.03,.085);L.push([x,z,rr(smin,smax),h,rr(smin,smax),R()*1.57,rr(.12,.5),[g*1.05,g,g*1.02]]);}};
  city(1700,1600,3300,18,46);city(1500,3000,5600,30,90);city(700,5200,10000,60,190);
  // Shinjuku's west side, November 1989; the new city hall is still a dark frame with cranes
  const X=-5675,Z=-2860;for(const [x,z,w,d,h,l,c] of[[0,0,46,46,210,.6],[70,120,58,44,225,.55,[.03,.03,.035]],[-60,150,62,38,223,.55],[150,-60,40,52,210,.55],[190,40,60,44,200,.5],[180,190,74,26,180,.55,[.10,.095,.085]],[-160,30,56,40,165,.45],[-60,-90,44,44,134,.6],[-190,170,50,32,120,.5],[-230,-40,40,28,125,.5],[-300,250,60,24,110,.5],[40,300,52,30,118,.5],[330,0,40,40,110,.55]])add(X+x,Z+z,w,h,d,.35,l,c);
  add(X-170,Z+250,60,196,46,.35,.05,[.035,.032,.03]);add(X-150,Z+225,4,232,4,.35,0);add(X-190,Z+275,4,226,4,.35,0);
  add(-3323,-7243,58,240,40,.2,.55);add(-1950,-2750,50,88,36,.4,.5);add(-2300,-2600,60,140,38,.5,.5,[.07,.065,.06]);add(-2350,900,46,96,32,.3,.5);add(-4300,1900,40,110,40,.1,.5);
  for(const [x,z,h] of[[900,-2400,110],[1050,-2550,98],[640,-2250,100],[1500,-2300,86],[-400,-2500,120]])add(x,z,44,h,36,.65,.55);
  // Harumi: exhibition halls, silos, gas holders of Toyosu; stacks of the Shinagawa power station
  for(const [x,z,w,h,d] of[[2080,250,150,22,80],[2230,420,110,18,90],[1960,560,90,26,60],[2380,150,60,31,60]])add(x,z,w,h,d,-.75,.2,[.12,.115,.105]);for(let i=0;i<3;i++)add(3150+i*85,350+i*30,62,34,62,i*.5,.02,[.13,.14,.13]);for(let i=0;i<3;i++)add(120+i*60,3560+i*46,9,150,9,0,0,[.24,.12,.10],2);
  for(let i=0;i<7;i++){add(560+i*70,5200+i*44,6,58,22,.5,.0,[.25,.09,.05],2);add(560+i*70,5200+i*44,8,5,74,.5,0,[.25,.09,.05],0,44);}
  // ships at anchor and under way
  for(const [x,z,l,a,k] of[[1120,2100,92,.4,1],[1900,2350,130,-.3,1],[950,3100,150,1.1,1],[2600,2500,70,.2,1],[1700,3900,190,.9,1],[2900,3600,150,-.5,1],[820,2550,46,1.3,1],[1500,1850,34,.6,1],[2150,1750,40,-.9,1],[3600,4300,210,.3,1]]){const c=Math.cos(a),s=Math.sin(a);add(x,z,l,l*.07+2,l*.15,a,.0,[.09,.03,.025],1);add(x-c*l*.34,z+s*l*.34,l*.13,l*.12+3,l*.13,a,.75,[.22,.21,.2],1,l*.07);add(x+c*l*.2,z-s*l*.2,1.2,l*.13+4,1.2,a,0,[.2,.2,.18],2,l*.06);}
  for(const q of L)add(...q);
  // front to back seen from the middle of the map, so that every pixel mixes with the sky only once
  const o=[...Array(A.length/4).keys()].sort((a,b)=>Math.hypot(A[a*4],A[a*4+2])-Math.hypot(A[b*4],A[b*4+2])),re=B=>{const q=new Float32Array(B.length);o.forEach((i,j)=>{for(let k=0;k<4;k++)q[j*4+k]=B[i*4+k];});return new T.InstancedBufferAttribute(q,4);};
  const b=new T.BoxGeometry(1,1,1).translate(0,.5,0),h=new T.InstancedBufferGeometry();h.index=b.index;h.setAttribute('position',b.attributes.position);h.setAttribute('normal',b.attributes.normal);h.setAttribute('uv',b.attributes.uv);h.setAttribute('iA',re(A));h.setAttribute('iS',re(S));h.setAttribute('iC',re(C));h.instanceCount=A.length/4;
  const bm=new T.ShaderMaterial({transparent:true,uniforms:un,vertexShader:`attribute vec4 iA,iS,iC;varying vec3 w,nn;varying vec2 q;varying vec4 cc;varying float lit,top,hi;void main(){hi=smoothstep(70.,120.,iS.y);float c=cos(iA.w),s=sin(iA.w);vec3 p=position*iS.xyz;p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c);w=p+iA.xyz;nn=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c);float wd=abs(normal.x)>.5?iS.z:iS.x;q=vec2(floor(wd/3.2+.5)*uv.x+floor(iA.x)*.0+floor(fract(iA.x*.37)*90.),iS.y/3.7*position.y+floor(fract(iA.z*.31)*90.));cc=iC;lit=iS.w;top=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);${FAR}}`,
    fragmentShader:`varying vec3 w,nn;varying vec2 q;varying vec4 cc;varying float lit,top,hi;uniform float t;${HAZE}\n${NOISE}
      void main(){float d=distance(cameraPosition,w),v=vis(d);vec3 c=cc.rgb;if(cc.a>1.5)c=mix(c,vec3(.32,.30,.28),step(.5,fract(top*3.5)));float west=max(0.,-nn.x*.9+nn.z*.1);c*=.10+.30*max(nn.y,0.)+west*vec3(.95,.42,.36)*.55+vec3(.16,.13,.10)*(1.-top)*.8;
        if(abs(nn.y)<.5&&lit>0.){vec2 fw=fwidth(q);float fp=max(fw.x,fw.y);vec2 id=floor(q),f=abs(fract(q)-.5);float on=step(1.-lit,h2(vec2(floor(id.x/4.),id.y))*.6+h2(id)*.4),sh=step(f.x,.38)*step(f.y,.27);float m=smoothstep(.35,1.1,fp);vec2 bl=floor(q/3.);float av=lit*lit*(.10+.55*step(.55,h2(bl+2.)));vec3 tn=mix(vec3(.82,.96,.88),vec3(1.,.72,.42),step(.6,h2(floor(id/vec2(5.,1.)))));c+=tn*mix(on*sh,av,m)*.85;}
        float a=mix(1.,mix(.42,.86,hi),smoothstep(2200.,9000.,d));v=max(v,.55*hi*exp(-d*.00006));vec3 glow=vec3(.9,.45,.2)*.045*(1.-top);gl_FragColor=vec4(mix(fogColor,c+glow,v)+c*.30*(1.-v),a);}`});
  const m=new T.Mesh(h,bm);m.frustumCulled=false;m.renderOrder=-2;m.matrixAutoUpdate=false;m.name='far city';
  // ---- mountains: a strip round the eye, Fuji in the west-south-west, Tanzawa before it, Okutama and Chichibu to the north-west
  const MP=[],MI=[],mn=300,ridge=a=>{let q=0;const az=(a*57.2958+720)%360;const bump=(c,w,k)=>{const d=((az-c+540)%360)-180;return k*Math.max(0,1-Math.abs(d)/w);};const fu=Math.abs(((az-245+540)%360)-180);q=Math.max(0,.0400*Math.pow(Math.max(0,1-fu/6.5),1.55));if(fu<.55)q=Math.min(q,.0372);const wide=Math.max(0,Math.min(1,(az-205)/25))*Math.max(0,Math.min(1,(345-az)/50));return Math.max(q,wide*(.0100+.0052*Math.sin(az*.41)+.0036*Math.sin(az*1.13+1)+.0022*Math.sin(az*2.9)+.0012*Math.sin(az*7.1)));};
  for(let i=0;i<=mn;i++){const a=i/mn*6.28319,x=Math.sin(a),z=-Math.cos(a),y=ridge(a);MP.push(x,-.004,z,0,x,y,z,1);if(i<mn){const k=i*2;MI.push(k,k+2,k+1,k+1,k+2,k+3);}}
  const mg=new T.BufferGeometry(),ib=new T.InterleavedBuffer(new Float32Array(MP),4);mg.setAttribute('position',new T.InterleavedBufferAttribute(ib,4,0));mg.setIndex(MI);
  const mm=new T.Mesh(mg,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:un,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(position*1000.),1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:'varying vec3 p;void main(){vec3 d=normalize(p);float w=max(0.,-d.x);gl_FragColor=vec4(mix(vec3(.045,.040,.085),vec3(.085,.045,.080),w),.80*smoothstep(-.004,.010,p.y));}'}));mm.frustumCulled=false;mm.renderOrder=-4;mm.matrixAutoUpdate=false;mm.name='mountains';
  scene.add(mm,pl,m);return{mountains:mm,plain:pl,city:m,update(){if(scene.fog){un.fogColor.value=scene.fog.color;un.uD.value=scene.fog.density;}}};}
