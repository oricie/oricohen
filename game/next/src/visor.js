// The helmet sight over the right eye: green symbols drawn as one batch of thin quads, so they are sharp, glow through the same lens as the city, and cost one draw.
// Units are pixels of a 720 line picture; x to the right and y down from the centre of the view.
import * as T from 'three';
const N=640,CH=" !%-+./0123456789:<>ABCDEFGHIJKLMNOPQRSTUVWXYZ°×?'",CW=32,CHH=44,COL=16;
export function createVisor(){const c=document.createElement('canvas');c.width=512;c.height=CHH*4;const g=c.getContext('2d');g.font='600 38px "Barlow Semi Condensed","Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';const adv=new Float32Array(CH.length),ix=new Map();for(let i=0;i<CH.length;i++){ix.set(CH.charCodeAt(i),i);adv[i]=Math.min(1,g.measureText(CH[i]).width/CW);g.fillText(CH[i],(i%COL+.5)*CW,((i/COL|0)+.54)*CHH);}
  const tx=new T.CanvasTexture(c);tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;const P=new Float32Array(N*16),C=new Float32Array(N*16),I=new Uint16Array(N*6);for(let i=0;i<N;i++)I.set([0,1,2,0,2,3].map(k=>i*4+k),i*6);
  const geo=new T.BufferGeometry(),ap=new T.BufferAttribute(P,4),ac=new T.BufferAttribute(C,4);ap.setUsage(T.DynamicDrawUsage);ac.setUsage(T.DynamicDrawUsage);geo.setAttribute('aP',ap);geo.setAttribute('aC',ac);geo.setIndex(new T.BufferAttribute(I,1));
  const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{t:{value:tx}},
    vertexShader:'attribute vec4 aP;attribute vec4 aC;varying vec2 u;varying vec4 c;void main(){u=aP.zw;c=aC;gl_Position=vec4(aP.xy,-.999,1.);}',
    fragmentShader:'uniform sampler2D t;varying vec2 u;varying vec4 c;void main(){float w=fwidth(u.y),a=texture2D(t,abs(u)).a;if(u.x<-1.5){vec2 q=vec2(u.x+3.,u.y);a=max(0.,1.-dot(q*q,q*q))*c.a;gl_FragColor=vec4(0.,0.,0.,a);return;}if(u.x<-.5)a=1.-smoothstep(1.-w*1.5,1.,abs(u.y));a*=c.a;gl_FragColor=vec4(c.rgb*a,a*.5);}'});
const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=90;let n=0,sx=1,sy=1,R=.3,G=1,B=.5,A=1;
  const v={mesh,W:640,H:360,begin(aspect){n=0;v.H=360;v.W=360*aspect;sx=1/v.W;sy=1/v.H;v.ink(0);},end(){geo.setDrawRange(0,n*6);ap.needsUpdate=ac.needsUpdate=true;},
    ink(k,a=1){A=a;if(k===0){R=.22;G=1.05;B=.42;}else if(k===1){R=1.5;G=.62;B=.10;}else if(k===2){R=1.9;G=.16;B=.08;}else{R=.75;G=1.3;B=.9;}},rgb(r,g,b,a){R=r;G=g;B=b;A=a;},
    quad(x0,y0,x1,y1,x2,y2,x3,y3,u0,v0,u1,v1){if(n>=N)return;const o=n*16;P[o]=x0*sx;P[o+1]=-y0*sy;P[o+2]=u0;P[o+3]=v0;P[o+4]=x1*sx;P[o+5]=-y1*sy;P[o+6]=u1;P[o+7]=v0;P[o+8]=x2*sx;P[o+9]=-y2*sy;P[o+10]=u1;P[o+11]=v1;P[o+12]=x3*sx;P[o+13]=-y3*sy;P[o+14]=u0;P[o+15]=v1;for(let k=0;k<16;k+=4){C[o+k]=R;C[o+k+1]=G;C[o+k+2]=B;C[o+k+3]=A;}n++;},
    line(x0,y0,x1,y1,w=1.7){const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,h=(w+1.2)/2,a=-dy/l*h,b=dx/l*h;v.quad(x0+a,y0+b,x1+a,y1+b,x1-a,y1-b,x0-a,y0-b,-1,1,-1,-1);},
    shade(x,y,a,b){const k=A;A=.62;v.quad(x-a,y-b,x+a,y-b,x+a,y+b,x-a,y+b,-4,1,-2,-1);A=k;},
    tri(x,y,r,a,w){const s=Math.sin(a),c=Math.cos(a),X=(p,q)=>x+p*c-q*s,Y=(p,q)=>y+p*s+q*c;v.line(X(0,-r),Y(0,-r),X(r*.8,r*.6),Y(r*.8,r*.6),w);v.line(X(r*.8,r*.6),Y(r*.8,r*.6),X(-r*.8,r*.6),Y(-r*.8,r*.6),w);v.line(X(-r*.8,r*.6),Y(-r*.8,r*.6),X(0,-r),Y(0,-r),w);},
    circle(x,y,r,w,k=24,f=1){let px=x,py=y-r;for(let i=1;i<=k*f;i++){const a=i/k*6.28319,qx=x+Math.sin(a)*r,qy=y-Math.cos(a)*r;v.line(px,py,qx,qy,w);px=qx;py=qy;}},
    corners(x,y,r,l,w){for(let a=-1;a<2;a+=2)for(let b=-1;b<2;b+=2){v.line(x+a*r,y+b*r,x+a*(r-l),y+b*r,w);v.line(x+a*r,y+b*r,x+a*r,y+b*(r-l),w);}},
    text(s,x,y,h=17,al=0){let w=0;const k=h/CHH*1.45;for(let i=0;i<s.length;i++){const j=ix.get(s.charCodeAt(i));w+=(j===undefined?.4:adv[j]*1.08)*CW*k;}x-=al*w;for(let i=0;i<s.length;i++){const j=ix.get(s.charCodeAt(i));if(j===undefined){x+=.4*CW*k;continue;}const a=adv[j]*CW*k*1.08,m=x+a/2,q=CW*k/2,p=CHH*k/2,u=(j%COL)/COL,t=1-((j/COL|0))/4;if(j)v.quad(m-q,y-p,m+q,y-p,m+q,y+p,m-q,y+p,u,t,u+1/COL,t-.25);x+=a;}},
    // whole numbers without making strings
    num(d,x,y,h=17,al=0,pad=0){d=Math.max(0,Math.round(d));let t=1,q=1;while(q*10<=d){q*=10;t++;}if(t<pad){t=pad;q=10**(pad-1);}const k=h/CHH*1.45,a=adv[8]*CW*k*1.14;x-=al*a*t;for(let i=0;i<t;i++){const j=ix.get(48+Math.floor(d/q)%10);q/=10;const m=x+a/2,qx=CW*k/2,p=CHH*k/2,u=(j%COL)/COL,s=1-((j/COL|0))/4;v.quad(m-qx,y-p,m+qx,y-p,m+qx,y+p,m-qx,y+p,u,s,u+1/COL,s-.25);x+=a;}return x;}};
  return v;}
