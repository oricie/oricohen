// The whole picture chain: scene (HDR) -> motion of moving things -> occlusion and contact shadows -> mix -> temporal anti-aliasing -> motion blur -> glow pyramid -> grade -> upscale, sharpen, grain.
import * as T from 'three';import {Motion} from './motion.js';import {U as G} from './world.js';import {ENV} from './surface.js';
const VS='out vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD='precision highp float;in vec2 uv0;';
const mk=(fs,uniforms,defines={})=>new T.RawShaderMaterial({name:'post',glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,uniforms,defines,vertexShader:'in vec3 position;'+VS,fragmentShader:HEAD+fs});
const U=(o)=>{const r={};for(const k in o)r[k]={value:o[k]};return r;};
// how far a point on the screen has moved since the last frame: things that move by themselves have it written down, the rest follows from its depth. hold: what is fixed to the camera (cockpit)
const VEL=`uniform highp sampler2D tD;uniform sampler2D tV;uniform mat4 uRe;uniform vec2 jt,nf;uniform float hold;float lz(float d){return 2.*nf.x*nf.y/(nf.y+nf.x-(d*2.-1.)*(nf.y-nf.x));}
      vec2 vel(ivec2 p,vec2 u,float d){vec2 m=texelFetch(tV,p,0).rg;if(m.x<8.)return m.x>2.?m-vec2(4.,0.):m;if(lz(d)<hold)return vec2(0.);vec4 c=uRe*vec4((u+jt)*2.-1.,d*2.-1.,1.);return u+jt-(c.xy/c.w*.5+.5);}`;
const VELU=()=>({tD:null,tV:null,uRe:new T.Matrix4(),jt:new T.Vector2(),nf:new T.Vector2(),hold:0});
const HAL=(()=>{const h=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};return Array.from({length:32},(_,i)=>[h(i+1,2)-.5,h(i+1,3)-.5]);})();
export class Post{
  constructor(ren,scene,cam){Object.assign(this,{ren,scene,cam,aoK:0,aoOn:true,n:0,first:true,taa:true,blur:1,hold:0,haze:1,wpx:new T.Vector2(),apx:new T.Vector2()});this.motion=new Motion(ren,scene);this.hud=[];this.fc=new T.PerspectiveCamera();this.kits=0;this.fc.matrixAutoUpdate=this.fc.matrixWorldAutoUpdate=false;this.fc.layers.set(8);this.vp=new T.Matrix4();this.vq=new T.Matrix4();this.re=new T.Matrix4();this.at=new T.Vector3(1e9,0,0);this.dir=new T.Vector3();this.still=matchMedia('(prefers-reduced-motion: reduce)');
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));this.q=new T.Mesh(g);this.q.frustumCulled=false;this.s=new T.Scene();this.s.matrixWorldAutoUpdate=false;this.s.add(this.q);this.c=new T.Camera();
    const v2=()=>new T.Vector2(),v4=()=>new T.Vector4();
    // ---- occlusion: spiral samples of the depth buffer around each point, normals rebuilt from depth. out: ao, linear depth in two bytes, contact shadow ----
    // the contact shadow walks a short way towards the light. In this city that is the nearest lamp or shop: the slope of the light map tells where it stands; where there is none, the sky light
    this.mAO=mk(`uniform highp sampler2D tD;uniform sampler2D tL;uniform vec2 px,nf,jt;uniform vec4 pr;uniform vec3 uS,uM;uniform mat4 cw;uniform float ph0;uniform int TP,ST;out vec4 o;
      float lz(vec2 u){float z=textureLod(tD,u,0.).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
      vec3 P(vec2 u,float z){return vec3((u*2.-1.)*pr.xy*z,-z);}
      float lum(vec2 q){return dot(textureLod(tL,q,3.).rgb,vec3(.4,.5,.1));}
      void main(){vec2 u=uv0;float z=lz(u);vec2 e=vec2(clamp(z/220.,0.,1.),0.);e=vec2(floor(e.x*255.)/255.,fract(e.x*255.));if(z>200.){o=vec4(1.,e,1.);return;}
        vec3 p=P(u,z);float r=lz(u+vec2(px.x,0.)),l=lz(u-vec2(px.x,0.)),t=lz(u+vec2(0.,px.y)),b=lz(u-vec2(0.,px.y));
        vec3 dx=abs(r-z)<abs(l-z)?P(u+vec2(px.x,0.),r)-p:p-P(u-vec2(px.x,0.),l),dy=abs(t-z)<abs(b-z)?P(u+vec2(0.,px.y),t)-p:p-P(u-vec2(0.,px.y),b);vec3 n=normalize(cross(dx,dy));
        const float R=2.6;vec2 s=min(vec2(R/z)/pr.xy*.5,vec2(.16,.22));float a=0.;ivec2 q=ivec2(gl_FragCoord.xy)&3;float j=fract(float((q.x*5+q.y*3+(q.x*q.y)*7)&15)/16.+ph0),ph=j*6.2831853;
        for(int i=0;i<TP;i++){float k=(float(i)+.35+.65*j)/float(TP),an=ph+float(i)*2.399963;vec2 v=u+vec2(cos(an),sin(an))*k*s;vec3 d=P(v,lz(v))-p;float dd=dot(d,d);
          a+=max(dot(d,n)-.015*z*.35-.03,0.)/(dd+.08)*max(0.,1.-dd/(R*R));}
        a=clamp(1.-a*2.7/float(TP),0.,1.);float c=1.;
        if(ST>0&&z<130.){vec3 w=(cw*vec4(p,1.)).xyz;vec2 m=w.xz*uS.x+.5;float h=5.*uS.x,x0=lum(m-vec2(h,0.)),x1=lum(m+vec2(h,0.)),y0=lum(m-vec2(0.,h)),y1=lum(m+vec2(0.,h)),su=x0+x1+y0+y1;vec2 g=vec2(x1-x0,y1-y0)/max(su*.25,.01);
          float k=smoothstep(.06,.30,su*.25)*smoothstep(40.,12.,w.y);vec3 lw=normalize(mix(uM,normalize(vec3(g.x*1.7,1.,g.y*1.7)),k)),L=(vec4(lw,0.)*cw).xyz;float nl=dot(n,L);
          if(nl>.02){float len=min(.55+z*.035,2.6),st=1./float(ST);vec3 q0=p+n*(.012+z*.0016);float hit=0.;
            for(int i=0;i<ST;i++){float f=(float(i)+.25+.75*j)*st;f*=f;vec3 s3=q0+L*len*f;if(s3.z>-nf.x)break;vec2 v=s3.xy/(-s3.z*pr.xy)*.5+.5;if(v.x<0.||v.x>1.||v.y<0.||v.y>1.)break;float dz=-s3.z-lz(v);if(dz>.010+z*.0022&&dz<.35+len*.45){hit=1.-f*.8;break;}}
            c=1.-hit*smoothstep(.02,.25,nl)*smoothstep(130.,70.,z);}}
        o=vec4(a,e,c);}`,U({tD:null,tL:null,px:v2(),nf:v2(),jt:v2(),pr:v4(),uS:G.lfs.value,uM:new T.Vector3(-.50,.80,-.33).normalize(),cw:new T.Matrix4(),ph0:0,TP:10,ST:8}));
    this.mAB=mk(`uniform sampler2D tA;uniform vec2 px;out vec4 o;void main(){vec4 c=textureLod(tA,uv0,0.);float z=c.g+c.b/255.,w=0.;vec2 s=vec2(0.);
        for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec4 t=textureLod(tA,uv0+(vec2(x,y)+.5)*px,0.);float k=max(0.,1.-abs(t.g+t.b/255.-z)*(28./(z+.02)))+1e-4;s+=t.ra*k;w+=k;}o=vec4(s.x/w,c.gb,s.y/w);}`,U({tA:null,px:v2()}));
    // ---- mix: shade the scene with occlusion and contact shadows. Lamps and signs are light themselves and stay as they are ----
    // ---- lit air, at a quarter of the size: a few steps along each ray through the map of lamps and signs (the same that lights the walls) and a layer of drifting damp.
    // Every frame looks at other depths and is laid over the last one, moved along with the camera. alpha: distance / 400 m ----
    this.mV=mk(`uniform highp sampler2D tD;uniform sampler2D tL,tR,tH;uniform vec2 nf;uniform vec4 pr;uniform vec3 lfs;uniform mat4 cw,pv;uniform float tm,fr,keep,amt,fn,AIR;uniform vec4 fl[4];uniform vec3 fc[4];out vec4 o;
      float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){float zz=texture(tD,uv0).r*2.-1.,z=2.*nf.x*nf.y/(nf.y+nf.x-zz*(nf.y-nf.x));vec3 e=cw[3].xyz,r=mat3(cw)*vec3((uv0*2.-1.)*pr.xy,-1.);float zl=min(z,260.),j=fract(52.9829189*fract(dot(gl_FragCoord.xy+fr*5.588238,vec2(.06711056,.00583715)))),t0=0.,rl=length(r),far=smoothstep(520.,60.,e.y);vec3 c=vec3(0.);
        // above the damp the ray starts where it enters it
        float top=62.;if(e.y>top){t0=r.y<-1e-4?(top-e.y)/r.y:1e9;}zl=max(zl,min(z,t0+260.));if(t0<zl){float sp=zl-t0;for(float i=0.;i<AIR;i++){float a=i/AIR,b=(i+1.)/AIR;a*=a;b*=b;float t=t0+sp*mix(a,b,j),dl=sp*(b-a)*rl;vec3 p=e+r*t;float y=max(p.y,0.),d=exp(-y/17.);
            d*=.45+1.1*ns(p*vec3(.045,.075,.045)+vec3(tm*.10,tm*.02,tm*.05));vec2 q=p.xz*lfs.x+.5;vec4 L=textureLod(tL,q,1.),H=textureLod(tR,q,1.);vec3 g=L.rgb*L.rgb*exp(-max(y-3.-L.a*lfs.y,0.)/(7.+L.a*lfs.y*.5))*1.5+H.rgb*H.rgb*1.4*exp(-abs(p.y-H.a*64.)/8.)*exp(y/40.);
            if(fn>0.)for(int k=0;k<4;k++){vec3 w=fl[k].xyz-p;g+=fc[k]*.5/(1.+dot(w,w)*fl[k].w*2.);}
            c+=g*d*dl;}}
        c=min(c*amt*far,vec3(3.));
        float zm=min(z*.6,50.);vec4 q=pv*vec4(e+r*zm,1.);vec2 u=q.xy/q.w*.5+.5;float k=keep*step(0.,min(min(u.x,u.y),min(1.-u.x,1.-u.y)))*step(0.,q.w);if(k>0.){vec4 b=texture(tH,u);k*=.90*smoothstep(.5,.1,abs(b.a*400.-min(z,400.))/min(z,400.));c=mix(c,b.rgb,k);}
        o=vec4(c,min(z,400.)/400.);}`,U({tD:null,tL:null,tR:null,tH:null,nf:v2(),pr:new T.Vector4(),lfs:null,cw:new T.Matrix4(),pv:new T.Matrix4(),tm:0,fr:0,keep:0,amt:.02,fn:0,fl:null,fc:null,AIR:10}));
    this.mM=mk(`uniform sampler2D tS,tA,tW;uniform highp sampler2D tD;uniform vec2 ap,nf,wp;uniform float aoK,air;out vec4 o;
      void main(){vec3 c=min(texelFetch(tS,ivec2(gl_FragCoord.xy),0).rgb,vec3(60.));float zz=texelFetch(tD,ivec2(gl_FragCoord.xy),0).r*2.-1.;float z=2.*nf.x*nf.y/(nf.y+nf.x-zz*(nf.y-nf.x));if(z<200.){
          vec2 g=uv0/ap-.5,f=fract(g),s=vec2(0.);ivec2 i=ivec2(floor(g)),mx=ivec2(1./ap+.5)-1;float w=0.,zn=z/220.;for(int k=0;k<4;k++){ivec2 q=ivec2(k&1,k>>1);vec4 t=texelFetch(tA,clamp(i+q,ivec2(0),mx),0);vec2 b=mix(1.-f,f,vec2(q));float v=b.x*b.y*max(0.,1.-abs(t.g+t.b/255.-zn)*(24./(zn+.02)))+1e-4;s+=t.ra*v;w+=v;}s/=w;
          float a=s.x*mix(1.,s.y,.8);a=mix(1.,a,aoK*(1.-smoothstep(90.,200.,z))*(1.-smoothstep(.35,1.6,max(c.r,max(c.g,c.b)))));c*=mix(vec3(a),vec3(1.),c/(c+.6)*(1.-a)*.6);}
        if(air>0.){vec2 g=uv0/wp-.5,f=fract(g);ivec2 i=ivec2(floor(g)),mx=ivec2(1./wp+.5)-1;float w=0.,zn=min(z,400.)/400.;vec3 s=vec3(0.);for(int k=0;k<4;k++){ivec2 q=ivec2(k&1,k>>1);vec4 t=texelFetch(tW,clamp(i+q,ivec2(0),mx),0);vec2 b=mix(1.-f,f,vec2(q));float v=(b.x*b.y+.01)*(1./(.02+abs(t.a-zn)/(zn+.01)));s+=t.rgb*v;w+=v;}c+=s/w*air;}
        o=vec4(c,1.);}`,U({tS:null,tA:null,tW:null,tD:null,ap:v2(),nf:v2(),wp:v2(),aoK:0,air:0}));
    // ---- temporal anti-aliasing: the camera is shaken by parts of a pixel, and each frame adds to a kept picture that is moved along with the motion.
    // What the neighbours do not allow is cut away in luma and chroma, so nothing that has left can linger. Works on squeezed light, so one bright lamp does not outvote its surroundings.
    // alpha keeps the distance of every pixel: reflections (surface.js) walk through this picture ----
    this.mT=mk(`uniform sampler2D tC,tH;uniform vec2 px;uniform float keep,up;${VEL}out vec4 o;
      vec3 en(vec3 c){c=min(c,vec3(60.));c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
      vec3 de(vec3 y){float t=y.x-y.z;vec3 c=max(vec3(t+y.y,y.x+y.z,t-y.y),0.);return c/max(1.-max(c.r,max(c.g,c.b)),.012);}
      vec3 hist(vec2 u){vec2 s=1./px,p=u*s,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(c+w2/w)*px,b=(c-1.)*px,d=(c+2.)*px;
        vec4 r=vec4(en(textureLod(tH,a,0.).rgb),1.)*w.x*w.y+vec4(en(textureLod(tH,vec2(a.x,b.y),0.).rgb),1.)*w.x*w0.y+vec4(en(textureLod(tH,vec2(a.x,d.y),0.).rgb),1.)*w.x*w3.y+vec4(en(textureLod(tH,vec2(b.x,a.y),0.).rgb),1.)*w0.x*w.y+vec4(en(textureLod(tH,vec2(d.x,a.y),0.).rgb),1.)*w3.x*w.y;return r.rgb/r.a;}
      // The kept picture has the size of the screen; the scene may be smaller. Each frame lands its samples somewhere else between the pixels, and a sample counts for a pixel by how close it fell
      void main(){vec2 lp=1./vec2(textureSize(tC,0));ivec2 p=ivec2(uv0/lp),mx=textureSize(tC,0)-1;float zc=texelFetch(tD,p,0).r,zn=zc,z=lz(zc);if(keep<.5){o=vec4(textureLod(tC,uv0-jt,0.).rgb,z);return;}ivec2 q=p;vec3 m1=vec3(0.),m2=m1,cu=m1,lo=vec3(9.),hi=vec3(-9.);float wt=1e-5,wm=0.;
        for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 k=clamp(p+ivec2(x,y),ivec2(0),mx);if(x*y!=0){float d=texelFetch(tD,k,0).r;if(d<zn){zn=d;q=k;}}vec3 c=en(texelFetch(tC,k,0).rgb);m1+=c;m2+=c*c;lo=min(lo,c);hi=max(hi,c);vec2 e=((vec2(p+ivec2(x,y))+.5)*lp+jt-uv0)/px;float w=exp(-2.3*dot(e,e))+1e-5;cu+=c*w;wt+=w;wm=max(wm,w);}
        cu/=wt;m1/=9.;m2=sqrt(max(m2/9.-m1*m1,0.));vec2 v=vel(q,(vec2(q)+.5)*lp,zn),h=uv0-v;float sp=length(v/px);
        if(h.x<0.||h.y<0.||h.x>1.||h.y>1.){o=vec4(de(cu),z);return;}
        // a still picture may remember more than a moving one: thin wires and small letters live between the pixels
        float still=1.-smoothstep(.02,1.5,sp),gm=mix(1.05,1.9,still);vec3 a=max(m1-m2*gm,lo),b=min(m1+m2*gm,hi);a=min(a,cu);b=max(b,cu);
        vec3 H=hist(h),c0=(a+b)*.5,ex=(b-a)*.5+1e-4,d=H-c0,u=abs(d/ex);float r=max(u.x,max(u.y,u.z));vec3 Hc=r>1.?c0+d/r:H;
        bool whirl=abs(texelFetch(tV,q,0).r-4.)<2.;if(whirl){r=0.;Hc=clamp(H,m1-m2*4.-.02,m1+m2*4.+.02);}float al=mix(.11,.055,still);al=mix(al,.22,smoothstep(6.,40.,sp));al=mix(al,.30,smoothstep(1.5,5.,r)*(1.-still*.6));
        al*=mix(1.,clamp(wm*1.6,.06,1.),up);o=vec4(de(mix(Hc,cu,al)),z);}`,U({tC:null,tH:null,px:v2(),keep:0,up:0,...VELU()}));
    // ---- motion blur: a short shutter along each point's own path. A near, still thing (the aircraft we follow) never smears into the street behind it ----
    this.mB=mk(`uniform sampler2D tC;uniform vec2 px;uniform float k,mxl;uniform uint fr;uniform int TP;uniform vec4 own,pr;${VEL}out vec4 o;
      // own: the player's aircraft (in view space, with its reach). It is followed by the eye and stays sharp however the camera swings
      vec2 vl(vec2 u){ivec2 s=textureSize(tD,0),p=clamp(ivec2(u*vec2(s)),ivec2(0),s-1);if(own.w>0.){ivec2 q=p;float n=texelFetch(tD,p,0).r;for(int i=0;i<4;i++){ivec2 k=p+ivec2(i&1,i>>1)*2-1;float d=texelFetch(tD,k,0).r;if(d<n){n=d;q=k;}}if(texelFetch(tV,q,0).r<8.){float z=lz(n);if(distance(vec3((u*2.-1.)*pr.xy,-1.)*z,own.xyz)<own.w)return vec2(0.);}}return vel(p,(vec2(p)+.5)/vec2(s),texelFetch(tD,p,0).r);}
      void main(){vec4 c=textureLod(tC,uv0,0.);vec2 v=vl(uv0)*k;float l=length(v/px);if(l<1.2){o=vec4(c.rgb,1.);return;}v*=min(1.,mxl/l);l=min(l,mxl);
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+float(fr&7u)*5.588,vec2(.06711056,.00583715)))),w=1.;vec3 s=c.rgb/(1.+max(c.r,max(c.g,c.b))*.35);w=1./(1.+max(c.r,max(c.g,c.b))*.35);
        for(int i=0;i<TP;i++){float t=(float(i)+j)/float(TP)-.5;vec2 u=uv0+v*t;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;vec4 q=textureLod(tC,u,0.);float a=1.;if(q.a<c.a*.92){float n=length(vl(u)*k/px);a=smoothstep(.25,.8,n/l);}a/=1.+max(q.r,max(q.g,q.b))*.35;s+=q.rgb*a;w+=a;}
        o=vec4(s/w,1.);}`,U({tC:null,px:v2(),k:0,mxl:40,fr:0,own:new T.Vector4(),pr:new T.Vector4(),TP:8,...VELU()}));
    // ---- glow: soft-knee first step (alpha carries log luminance for the exposure), five-tap down, tent up ----
    this.mD0=mk(`uniform sampler2D t;uniform vec2 px;out vec4 o;vec4 f(vec2 u){vec3 c=min(textureLod(t,u,0.).rgb,vec3(40.));float l=dot(c,vec3(.2,.7,.1)),m=max(c.r,max(c.g,c.b)),k=clamp(m-.55,0.,1.);k=max(k*k*.5,m-1.05)/max(m,1e-4);return vec4(c*k,log2(max(l,.004)))*vec4(vec3(1./(1.+m*.28)),1.);}
        void main(){vec4 s=f(uv0+px*vec2(-1,-1))+f(uv0+px*vec2(1,-1))+f(uv0+px*vec2(-1,1))+f(uv0+px*vec2(1,1));o=s*.25;}`,U({t:null,px:v2()}));
    this.mD=mk(`uniform sampler2D t;uniform vec2 px;out vec4 o;void main(){vec4 s=textureLod(t,uv0,0.)*4.;s+=textureLod(t,uv0+px*vec2(-1.,-1.),0.)+textureLod(t,uv0+px*vec2(1.,-1.),0.)+textureLod(t,uv0+px*vec2(-1.,1.),0.)+textureLod(t,uv0+px,0.);o=s*.125;}`,U({t:null,px:v2()}));
    this.mUp=mk(`uniform sampler2D t,b;uniform vec2 px;uniform vec2 k;out vec4 o;void main(){vec3 s=textureLod(t,uv0+px*vec2(-1.,0.),0.).rgb+textureLod(t,uv0+px*vec2(1.,0.),0.).rgb+textureLod(t,uv0+px*vec2(0.,1.),0.).rgb+textureLod(t,uv0-px*vec2(0.,1.),0.).rgb;s*=2.;
        s+=textureLod(t,uv0+px*vec2(-.5,-.5),0.).rgb+textureLod(t,uv0+px*vec2(.5,-.5),0.).rgb+textureLod(t,uv0+px*vec2(-.5,.5),0.).rgb+textureLod(t,uv0+px*.5,0.).rgb;o=vec4(textureLod(b,uv0,0.).rgb*k.x+s/12.*k.y,1.);}`,U({t:null,b:null,px:v2(),k:v2()}));
    this.mEx=mk(`uniform sampler2D t,p;uniform float k;out vec4 o;void main(){float s=0.;for(int y=0;y<4;y++)for(int x=0;x<6;x++)s+=textureLod(t,(vec2(x,y)+.5)/vec2(6.,4.),0.).a;s/=24.;float l=textureLod(p,vec2(.5),0.).r;o=vec4(mix(l,s,k),0.,0.,1.);}`,U({t:null,p:null,k:1}));
    // ---- grade ----
    // halation (light scattered back through the film base) and the flat cyan streaks of the anamorphic lens are soft: they are made once, small
    this.mS=mk(`uniform sampler2D tH;out vec4 o;void main(){vec3 h=textureLod(tH,uv0,0.).rgb,c=vec3(1.,.17,.03)*dot(h,vec3(.45,.45,.1))*.10;vec3 st=vec3(0.);for(int i=1;i<6;i++){float x=float(i)*.021;st+=(textureLod(tH,uv0+vec2(x,0.),0.).rgb+textureLod(tH,uv0-vec2(x,0.),0.).rgb)*(1.-float(i)/6.);}float sl=max(dot(st,vec3(.33))/5.-.55,0.);c+=vec3(.10,.42,.50)*sl*.10;o=vec4(c,1.);}`,U({tH:null}));
    this.mG=mk(`uniform sampler2D tS,tB,tH,tE;uniform float asp,bK,ex,tm;uniform vec4 hz[4];out vec4 o;
      // hot air and pressure: xy place on the screen, z size (negative: hot air, positive: the ring of a blast), w strength
      vec2 bend(vec2 u){vec2 s=u;for(int i=0;i<4;i++){vec4 h=hz[i];if(h.w<=0.)continue;vec2 d=(u-h.xy)*vec2(asp,1.);float r=length(d)+1e-4;if(h.z>0.){float e=(r-h.z)/(.018+h.z*.16);s-=d/r*exp(-e*e)*h.w/vec2(asp,1.);}else{float k=smoothstep(-h.z,0.,r)*h.w;s+=vec2(sin(u.y*190.-tm*11.+sin(u.x*90.+tm*4.)*1.7),cos(u.x*150.+u.y*70.-tm*8.))*k;}}return clamp(s,0.,1.);}
      vec3 film(vec3 x){x=max(x,0.);x=mat3(.905,.045,.055,.065,.895,.075,.030,.060,.870)*x;                         // dye crosstalk: strong neon burns towards white, not to flat colour
        vec3 y=pow(x,vec3(1.22))*2.25;y=y*(1.+y/9.)/(1.+y);return y;}
      void main(){vec2 uh=bend(uv0);vec3 c=min(textureLod(tS,uh,0.).rgb,vec3(60.));
        vec3 b=textureLod(tB,uv0,0.).rgb,h=textureLod(tH,uv0,0.).rgb;c+=b*bK+h;
                float av=textureLod(tE,vec2(.5),0.).r;c*=ex*clamp(exp2((-3.6-av)*.46),.50,1.26);
        vec2 v=(uv0-.5)*vec2(mix(1.,asp,.45),1.);c*=1.-.62*smoothstep(.20,1.05,dot(v,v)*2.1);
        c=film(c);float l=dot(c,vec3(.24,.68,.08));
        // THE LOOK (ART.md): tungsten film pushed at night. Pink and violet do not exist on this stock: they fall to vermilion or to cyan. Blacks sink into bottle green, lamps rise to amber.
        float mg=max(min(c.r,c.b)-c.g,0.);c-=mg*(c.r>c.b?vec3(.04,-.10,.96):vec3(.72,-.16,.04));l=dot(c,vec3(.24,.68,.08));
        c=mix(vec3(l),c,1.22);c=max(c,0.);c=c*c*(3.-2.*min(c,1.))*.38+c*.66;c*=mix(vec3(.80,1.04,1.02),vec3(1.05,1.,.86),smoothstep(.03,.55,l));c+=vec3(.0004,.0030,.0036)*(1.-smoothstep(0.,.10,l));
        c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));o=vec4(c,dot(c,vec3(.299,.587,.114)));}`,
      U({tS:null,tB:null,tH:null,tE:null,asp:1.7,bK:.52,ex:1,tm:0,hz:[0,1,2,3].map(()=>new T.Vector4(0,0,0,0))}));
    // ---- edges (directional blend along the contour), limited sharpening, grain ----
    this.mF=mk(`uniform sampler2D t;uniform vec2 px;uniform float sh,gr;uniform uint fr;out vec4 o;
      vec3 rnd(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return vec3(v>>8u)/16777216.;}
      void main(){vec2 u=uv0;vec4 M=textureLod(t,u,0.),N=textureLod(t,u+vec2(0.,px.y),0.),S=textureLod(t,u-vec2(0.,px.y),0.),E=textureLod(t,u+vec2(px.x,0.),0.),W=textureLod(t,u-vec2(px.x,0.),0.);
        float ne=textureLod(t,u+px*.5,0.).a,sw=textureLod(t,u-px*.5,0.).a,nw=textureLod(t,u+px*vec2(-.5,.5),0.).a,se=textureLod(t,u+px*vec2(.5,-.5),0.).a;
        float lo=min(M.a,min(min(N.a,S.a),min(E.a,W.a))),hi=max(M.a,max(max(N.a,S.a),max(E.a,W.a))),ct=hi-lo;
        vec3 c=M.rgb;
        // sharpen against the cross, held back where contrast is already high so nothing rings
        vec3 mn=min(M.rgb,min(min(N.rgb,S.rgb),min(E.rgb,W.rgb))),mx=max(M.rgb,max(max(N.rgb,S.rgb),max(E.rgb,W.rgb)));vec3 am=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.));float k=-sh*dot(am,vec3(.25,.5,.25));
        c=clamp((c+(N.rgb+S.rgb+E.rgb+W.rgb)*k)/(1.+4.*k),mn*.94,min(vec3(1.),mx*1.06));
        if(ct>max(.045,hi*.2)){vec2 d=vec2(sw+se-nw-ne,sw+nw-se-ne);d.x=-(nw+ne-sw-se);d.y=(nw+sw)-(ne+se);float r=max((nw+ne+sw+se)*.03,.0078);d=clamp(d/(min(abs(d.x),abs(d.y))+r),-6.,6.)*px;
          vec4 a=.5*(textureLod(t,u-d*.1667,0.)+textureLod(t,u+d*.1667,0.)),b=a*.5+.25*(textureLod(t,u-d*.5,0.)+textureLod(t,u+d*.5,0.));vec3 z=(b.a<lo||b.a>hi)?a.rgb:b.rgb;c=mix(c,z,.35);}
        // grain: two overlapping random layers, strongest in the mid tones, never a fixed pattern; it also dithers the gradients
        float l=dot(c,vec3(.3,.6,.1));vec3 n=rnd(uvec3(gl_FragCoord.xy,fr)),n2=rnd(uvec3(gl_FragCoord.xy*.5,fr+7u));float g=(n.x+n.y-1.)*.75+(n2.x-.5)*.5;
        c+=(g+(n-.5)*.3)*(gr*(.35+2.2*l*(1.-l))+.0022);o=vec4(c,1.);}`,U({t:null,px:v2(),sh:.1,gr:.014,fr:0}));
    this.ex=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}));this.mips=[];this.levels=6;
  }
  configure(o){for(const k of ['samples','fmt','taa','aoScale','aoTaps','contact','blurTaps','ssr','air','bloomDiv','sharp','frontAA'])this[k]=o[k];this.aoOn=o.aoOn??o.ao;}
  setSize(w,h,W,H){w=Math.max(16,w|0);h=Math.max(16,h|0);const same=this.w===w&&this.h===h,big=this.W!==W||this.H!==H;W=Math.round(W);H=Math.round(H);this.hal=w<W-2?32:16;this.w=w;this.h=h;this.W=W;this.H=H;
    const key=this.samples+this.fmt;if(!this.sc||this.key!==key){if(this.sc){this.sc.depthTexture.dispose();this.sc.dispose();}this.key=key;const hf=this.fmt==='16';
      this.sc=new T.WebGLRenderTarget(w,h,{type:hf?T.HalfFloatType:T.UnsignedInt101111Type,format:hf?T.RGBAFormat:T.RGBFormat,internalFormat:hf?undefined:'R11F_G11F_B10F',samples:this.samples,depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.sc.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
    }else if(!same)this.sc.setSize(w,h);
    if(big)this.first=true;this.skip=true;const full=(n,o,w=W,h=H)=>{if(!this[n])this[n]=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});else this[n].setSize(w,h);};
    if(this.taa){full('h0');full('h1');full('mb');const fk=this.frontAA||4;if(!this.mf||this.mf.samples!==fk){if(this.mf)this.mf.dispose();this.mf=new T.WebGLRenderTarget(W,H,{type:T.UnsignedInt101111Type,format:T.RGBFormat,internalFormat:'R11F_G11F_B10F',samples:fk,depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter});}else this.mf.setSize(W,H);}full('mx',{},w,h);this.motion.size(this.taa?w:4,this.taa?h:4);const f=(o)=>({depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});if(!this.ldr)this.ldr=new T.WebGLRenderTarget(W,H,f({}));else this.ldr.setSize(W,H);
    const aw=Math.ceil(w*this.aoScale),ah=Math.ceil(h*this.aoScale);if(!this.a0){this.a0=new T.WebGLRenderTarget(aw,ah,f({minFilter:T.NearestFilter,magFilter:T.NearestFilter}));this.a1=this.a0.clone();}else{this.a0.setSize(aw,ah);this.a1.setSize(aw,ah);}
    {const x=Math.ceil(w/4),y=Math.ceil(h/4);if(!this.w0){this.w0=new T.WebGLRenderTarget(x,y,f({type:T.HalfFloatType}));this.w1=this.w0.clone();}else{this.w0.setSize(x,y);this.w1.setSize(x,y);}}
    let bw=Math.ceil(w/this.bloomDiv),bh=Math.ceil(h/this.bloomDiv);const n=this.bloomDiv>2?5:6;while(this.mips.length<n)this.mips.push([new T.WebGLRenderTarget(4,4,f({type:T.HalfFloatType})),new T.WebGLRenderTarget(4,4,f({type:T.HalfFloatType}))]);this.levels=n;
    for(let i=0;i<n;i++){this.mips[i][0].setSize(Math.max(4,bw),Math.max(4,bh));if(i<n-1)this.mips[i][1].setSize(Math.max(4,bw),Math.max(4,bh));bw=Math.ceil(bw/2);bh=Math.ceil(bh/2);}
    if(!this.st)this.st=new T.WebGLRenderTarget(4,4,f({type:T.HalfFloatType}));this.st.setSize(this.mips[1][0].width,this.mips[1][0].height);
    this.mAO.uniforms.TP.value=this.aoTaps;this.mAO.uniforms.ST.value=this.contact||0;this.mB.uniforms.TP.value=this.blurTaps||8;
  }
  // symbols on the visor and the panels at its edge hang in front of everything (transparent, no depth test). They are drawn onto the finished picture, after the history and the blur, so they are always sharp
  signs(){const n=this.scene.children.length;if(n===this.sn&&this.n%90)return;this.sn=n;this.hud.length=0;this.scene.traverse(o=>{const m=o.material;if(o.isMesh&&m&&m.transparent&&m.depthTest===false){o.layers.set(this.taa?8:0);this.hud.push(o);}});if(!this.bk){this.bk=new T.Mesh(this.q.geometry,this.mB);this.bk.frustumCulled=false;this.bk.renderOrder=-1000;this.bk.layers.set(8);this.bk.visible=false;this.bk.matrixAutoUpdate=false;this.scene.add(this.bk);this.sn++;}}
  front(rt){const{ren,scene,cam}=this,c=this.fc,a=ren.autoClear,w=scene.matrixWorldAutoUpdate;c.matrixWorld.copy(cam.matrixWorld);c.matrixWorldInverse.copy(cam.matrixWorldInverse);c.projectionMatrix.copy(cam.projectionMatrix);c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);c.near=cam.near;c.far=cam.far;scene.matrixWorldAutoUpdate=false;ren.autoClear=false;ren.setRenderTarget(rt);if(rt===this.mf){ren.clearDepth();this.bk.visible=true;}ren.render(scene,c);this.bk.visible=false;ren.autoClear=a;scene.matrixWorldAutoUpdate=w;}
  shown(){for(const o of this.hud){let p=o;while(p&&p.visible)p=p.parent;if(!p)return true;}return false;}
  // hand every pass to the card's compiler at once, so that they are built side by side while the start waits for the scene
  warm(){const{ren}=this,o=ren.getRenderTarget();for(const k in this){const m=this[k];if(!m||!m.isRawShaderMaterial)continue;ren.setRenderTarget(m===this.mF?null:this.st);this.q.material=m;ren.compile(this.s,this.c);}ren.setRenderTarget(o);}
  pass(m,rt){this.q.material=m;this.ren.setRenderTarget(rt);this.ren.render(this.s,this.c);}
  render(dt,mark){const{ren,scene,cam,sc}=this,u=(m,o)=>{for(const k in o){const q=m.uniforms[k].value;if(q&&(q.isVector2||q.isMatrix4))q.copy(o[k]);else m.uniforms[k].value=o[k];}};const E=cam.projectionMatrix.elements,p8=E[8],p9=E[9],taa=this.taa;
    // ---- this frame's camera, last frame's camera, and a shake of less than a pixel
    const j=this._j||(this._j=new T.Vector2());j.set(0,0);const now=this.vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),W=cam.matrixWorld.elements,dir=this.dir;{const dx=W[12]-this.at.x,dy=W[13]-this.at.y,dz=W[14]-this.at.z,c=dir.x*-W[8]+dir.y*-W[9]+dir.z*-W[10];if(dx*dx+dy*dy+dz*dz>900||c<.86||this.fov!==undefined&&Math.abs(this.fov-cam.fov)>4)this.first=true;this.at.set(W[12],W[13],W[14]);dir.set(-W[8],-W[9],-W[10]);this.fov=cam.fov;this.go=Math.hypot(dx,dy,dz)*.05+Math.acos(Math.min(1,c));}
    if(this.first)this.vq.copy(now);this.re.copy(now).invert().premultiply(this.vq);if(taa){const q=HAL[this.n%this.hal];j.set(q[0]/this.w,q[1]/this.h);E[8]+=j.x*2;E[9]+=j.y*2;}
    const sw=ENV.uSsr.value;if(taa&&this.ssr&&!this.first&&this.seen){sw.set(this.ssr,130,this.n&15,1);ENV.tPrev.value=this.seen.texture;ENV.uPrevM.value.copy(this.vq);}else sw.w=0;
    this.signs();const face=taa&&this.shown();
    ren.setRenderTarget(sc);ren.clear();ren.render(scene,cam);sw.w=0;mark&&mark('scene');const D=sc.depthTexture,nf=this._nf||(this._nf=new T.Vector2()),v=this._v||(this._v=new T.Vector2());nf.set(cam.near,cam.far);
    const V={tD:D,tV:this.motion.rt.texture,uRe:this.re,jt:j,nf,hold:this.hold};if(taa){this.motion.render(cam,D,now,this.vq,G.time.value,dt);mark&&mark('motion');}
    this.aoK+=((this.aoOn?1:0)-this.aoK)*Math.min(1,dt*3);const ao=this.aoK>.02;let pic=sc.texture;
    if(ao){const m=this.mAO;u(m,{tD:D,tL:G.lf.value,nf,px:v.set(1/this.a0.width,1/this.a0.height),cw:cam.matrixWorld,ph0:taa?(this.n&15)*.618034%1:0});const th=Math.tan(cam.fov*Math.PI/360);m.uniforms.pr.value.set(th*cam.aspect,th,0,0);this.pass(m,this.a0);u(this.mAB,{tA:this.a0.texture,px:v});this.pass(this.mAB,this.a1);mark&&mark('ao');}
    const to=this.haze>0?this.air:0;this.airK=(this.airK||0)+((to>0?1:0)-(this.airK||0))*Math.min(1,dt*2);if(to>0)this.airN=to;const air=this.airK>.02&&!!this.w0;let wt=null;if(air){const m=this.mV,a=this.n&1?this.w0:this.w1,b=this.n&1?this.w1:this.w0,th=Math.tan(cam.fov*Math.PI/360);u(m,{tD:D,tL:G.lf.value,tR:G.lfh.value,tH:b.texture,nf,lfs:G.lfs.value,cw:cam.matrixWorld,pv:this.vq,tm:G.time.value%1e4,fr:this.n&15,keep:this.first||this.skip?0:1,amt:this.haze*.0013,AIR:this.airN||8,fn:G.fln.value,fl:G.fl.value,fc:G.flc.value});m.uniforms.pr.value.set(th*cam.aspect,th,0,0);this.pass(m,a);wt=a.texture;mark&&mark('air');}
    if(ao||air){u(this.mM,{tW:wt,wp:this.wpx.set(1/Math.ceil(this.w/4),1/Math.ceil(this.h/4)),air:air?this.airK:0,tS:pic,tA:this.a1.texture,tD:D,nf,ap:this.apx.set(1/this.a0.width,1/this.a0.height),aoK:ao?this.aoK:0});this.pass(this.mM,this.mx);pic=this.mx.texture;mark&&mark('mix');}
    if(taa){const a=this.n&1?this.h0:this.h1,b=this.n&1?this.h1:this.h0;u(this.mT,{up:this.w<this.W-2?1:0,tC:pic,tH:b.texture,px:v.set(1/this.W,1/this.H),keep:this.first?0:1,...V});this.pass(this.mT,a);pic=a.texture;this.seen=a;mark&&mark('taa');
      const k=this.still.matches?0:this.blur*.5*Math.min(2,.01667/Math.max(dt,.004));if((k>0||face)&&(!this.first&&this.go*this.H*k>1.5||face||this.n<3)){ // the first frames run it behind the loading screen, so nothing compiles in flight
      u(this.mB,{tC:pic,px:v.set(1/this.W,1/this.H),k,mxl:this.H*.035,fr:this.n&7,...V});const th=Math.tan(cam.fov*Math.PI/360),q=this.mB.uniforms.own.value;this.mB.uniforms.pr.value.set(th*cam.aspect,th,0,0);if(this.own){const e=this._e||(this._e=new T.Vector3());e.copy(this.own).applyMatrix4(cam.matrixWorldInverse);q.set(e.x,e.y,e.z,11);}else q.w=0;if(this.hold&&face)pic=this.mf.texture;else{this.pass(this.mB,this.mb);pic=this.mb.texture;}}mark&&mark('blur');}
    E[8]=p8;E[9]=p9;if(face)this.front(this.hold?this.mf:this.mb);this.vq.copy(now);
    const M=this.mips,n=this.levels;const bs=this.bloomDiv*.25;u(this.mD0,{t:pic,px:v.set(bs/this.w,bs/this.h)});this.pass(this.mD0,M[0][0]);
    for(let i=1;i<n;i++){u(this.mD,{t:M[i-1][0].texture,px:v.set(1/M[i-1][0].width,1/M[i-1][0].height)});this.pass(this.mD,M[i][0]);}
    for(let i=n-2;i>=0;i--){const s=i===n-2?M[n-1][0]:M[i+1][1];u(this.mUp,{t:s.texture,b:M[i][0].texture,px:v.set(1/s.width,1/s.height)});this.mUp.uniforms.k.value.set(.48,.80);this.pass(this.mUp,M[i][1]);}
    const e=this.n&1;u(this.mEx,{t:M[n-1][0].texture,p:this.ex[1-e].texture,k:this.first?1:1-Math.exp(-dt*1.3)});this.first=false;this.pass(this.mEx,this.ex[e]);mark&&mark('bloom');
    this.mS.uniforms.tH.value=M[2][0].texture;this.pass(this.mS,this.st);const g=this.mG;u(g,{tS:pic,tB:M[0][1].texture,tH:this.st.texture,tE:this.ex[e].texture,asp:cam.aspect});this.pass(g,this.ldr);mark&&mark('grade');
    const f=this.mF;u(f,{t:this.ldr.texture,px:v.set(1/this.W,1/this.H),sh:this.sharp,fr:this.n&1023});this.pass(f,null);mark&&mark('final');this.n++;this.skip=false;}
}
