// The whole picture chain: scene (HDR, multisampled) -> ambient occlusion -> glow pyramid -> grade -> edges, upscale, sharpen, grain.
import * as T from 'three';
const VS='out vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD='precision highp float;in vec2 uv0;';
const mk=(fs,uniforms,defines={})=>new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,uniforms,defines,vertexShader:'in vec3 position;'+VS,fragmentShader:HEAD+fs});
const U=(o)=>{const r={};for(const k in o)r[k]={value:o[k]};return r;};
export class Post{
  constructor(ren,scene,cam){Object.assign(this,{ren,scene,cam,aoK:0,aoOn:true,n:0,first:true});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));this.q=new T.Mesh(g);this.q.frustumCulled=false;this.s=new T.Scene();this.s.matrixWorldAutoUpdate=false;this.s.add(this.q);this.c=new T.Camera();
    const v2=()=>new T.Vector2(),v4=()=>new T.Vector4();
    // ---- occlusion: spiral samples of the depth buffer around each point, normals rebuilt from depth. out: ao, linear depth in two bytes ----
    this.mAO=mk(`uniform highp sampler2D tD;uniform vec2 px,nf;uniform vec4 pr;out vec4 o;
      float lz(vec2 u){float z=textureLod(tD,u,0.).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
      vec3 P(vec2 u,float z){return vec3((u*2.-1.)*pr.xy*z,-z);}
      void main(){vec2 u=uv0;float z=lz(u);vec2 e=vec2(clamp(z/220.,0.,1.),0.);e=vec2(floor(e.x*255.)/255.,fract(e.x*255.));if(z>200.){o=vec4(1.,e,1.);return;}
        vec3 p=P(u,z);float r=lz(u+vec2(px.x,0.)),l=lz(u-vec2(px.x,0.)),t=lz(u+vec2(0.,px.y)),b=lz(u-vec2(0.,px.y));
        vec3 dx=abs(r-z)<abs(l-z)?P(u+vec2(px.x,0.),r)-p:p-P(u-vec2(px.x,0.),l),dy=abs(t-z)<abs(b-z)?P(u+vec2(0.,px.y),t)-p:p-P(u-vec2(0.,px.y),b);vec3 n=normalize(cross(dx,dy));
        const float R=2.6;vec2 s=min(vec2(R/z)/pr.xy*.5,vec2(.16,.22));float a=0.;ivec2 q=ivec2(gl_FragCoord.xy)&3;float j=float((q.x*5+q.y*3+(q.x*q.y)*7)&15)/16.,ph=j*6.2831853;
        for(int i=0;i<TAPS;i++){float k=(float(i)+.35+.65*j)/float(TAPS),an=ph+float(i)*2.399963;vec2 v=u+vec2(cos(an),sin(an))*k*s;vec3 d=P(v,lz(v))-p;float dd=dot(d,d);
          a+=max(dot(d,n)-.015*z*.35-.03,0.)/(dd+.08)*max(0.,1.-dd/(R*R));}
        a=clamp(1.-a*2.7/float(TAPS),0.,1.);o=vec4(a,e,1.);}`,U({tD:null,px:v2(),nf:v2(),pr:v4()}),{TAPS:10});
    this.mAB=mk(`uniform sampler2D tA;uniform vec2 px;out vec4 o;void main(){vec4 c=textureLod(tA,uv0,0.);float z=c.g+c.b/255.,s=0.,w=0.;
        for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec3 t=textureLod(tA,uv0+(vec2(x,y)+.5)*px+px*vec2(0.),0.).rgb;float k=max(0.,1.-abs(t.g+t.b/255.-z)*(28./(z+.02)))+1e-4;s+=t.r*k;w+=k;}o=vec4(s/w,c.gb,1.);}`,U({tA:null,px:v2()}));
    // ---- glow: soft-knee first step (alpha carries log luminance for the exposure), five-tap down, tent up ----
    this.mD0=mk(`uniform sampler2D t;uniform vec2 px;out vec4 o;vec4 f(vec2 u){vec3 c=min(textureLod(t,u,0.).rgb,vec3(40.));float l=dot(c,vec3(.2,.7,.1)),m=max(c.r,max(c.g,c.b)),k=clamp(m-.55,0.,1.);k=max(k*k*.5,m-1.05)/max(m,1e-4);return vec4(c*k,log2(max(l,.004)))*vec4(vec3(1./(1.+m*.28)),1.);}
        void main(){vec4 s=f(uv0+px*vec2(-1,-1))+f(uv0+px*vec2(1,-1))+f(uv0+px*vec2(-1,1))+f(uv0+px*vec2(1,1));o=s*.25;}`,U({t:null,px:v2()}));
    this.mD=mk(`uniform sampler2D t;uniform vec2 px;out vec4 o;void main(){vec4 s=textureLod(t,uv0,0.)*4.;s+=textureLod(t,uv0+px*vec2(-1.,-1.),0.)+textureLod(t,uv0+px*vec2(1.,-1.),0.)+textureLod(t,uv0+px*vec2(-1.,1.),0.)+textureLod(t,uv0+px,0.);o=s*.125;}`,U({t:null,px:v2()}));
    this.mUp=mk(`uniform sampler2D t,b;uniform vec2 px;uniform vec2 k;out vec4 o;void main(){vec3 s=textureLod(t,uv0+px*vec2(-1.,0.),0.).rgb+textureLod(t,uv0+px*vec2(1.,0.),0.).rgb+textureLod(t,uv0+px*vec2(0.,1.),0.).rgb+textureLod(t,uv0-px*vec2(0.,1.),0.).rgb;s*=2.;
        s+=textureLod(t,uv0+px*vec2(-.5,-.5),0.).rgb+textureLod(t,uv0+px*vec2(.5,-.5),0.).rgb+textureLod(t,uv0+px*vec2(-.5,.5),0.).rgb+textureLod(t,uv0+px*.5,0.).rgb;o=vec4(textureLod(b,uv0,0.).rgb*k.x+s/12.*k.y,1.);}`,U({t:null,b:null,px:v2(),k:v2()}));
    this.mEx=mk(`uniform sampler2D t,p;uniform float k;out vec4 o;void main(){float s=0.;for(int y=0;y<4;y++)for(int x=0;x<6;x++)s+=textureLod(t,(vec2(x,y)+.5)/vec2(6.,4.),0.).a;s/=24.;float l=textureLod(p,vec2(.5),0.).r;o=vec4(mix(l,s,k),0.,0.,1.);}`,U({t:null,p:null,k:1}));
    // ---- grade ----
    this.mG=mk(`uniform sampler2D tS,tB,tH,tA,tE;uniform highp sampler2D tD;uniform vec2 ap,nf;uniform float aoK,asp,bK,ex,tm;uniform vec4 hz[4];out vec4 o;
      // hot air and pressure: xy place on the screen, z size (negative: hot air, positive: the ring of a blast), w strength
      vec2 bend(vec2 u){vec2 s=u;for(int i=0;i<4;i++){vec4 h=hz[i];if(h.w<=0.)continue;vec2 d=(u-h.xy)*vec2(asp,1.);float r=length(d)+1e-4;if(h.z>0.){float e=(r-h.z)/(.018+h.z*.16);s-=d/r*exp(-e*e)*h.w/vec2(asp,1.);}else{float k=smoothstep(-h.z,0.,r)*h.w;s+=vec2(sin(u.y*190.-tm*11.+sin(u.x*90.+tm*4.)*1.7),cos(u.x*150.+u.y*70.-tm*8.))*k;}}return clamp(s,0.,1.);}
      vec3 film(vec3 x){x=max(x,0.);x=mat3(.905,.045,.055,.065,.895,.075,.030,.060,.870)*x;                         // dye crosstalk: strong neon burns towards white, not to flat colour
        vec3 y=pow(x,vec3(1.22))*2.25;y=y*(1.+y/9.)/(1.+y);return y;}
      void main(){vec2 uh=bend(uv0);vec3 c=min(textureLod(tS,uh,0.).rgb,vec3(60.));
        if(aoK>0.){float zz=texelFetch(tD,ivec2(gl_FragCoord.xy),0).r*2.-1.;float z=2.*nf.x*nf.y/(nf.y+nf.x-zz*(nf.y-nf.x));if(z<200.){
          #ifdef AOFULL
          float a=texelFetch(tA,ivec2(gl_FragCoord.xy),0).r;
          #else
          vec2 g=uv0/ap-.5,f=fract(g);ivec2 i=ivec2(floor(g)),mx=ivec2(1./ap+.5)-1;float s=0.,w=0.,zn=z/220.;for(int k=0;k<4;k++){ivec2 q=ivec2(k&1,k>>1);vec3 t=texelFetch(tA,clamp(i+q,ivec2(0),mx),0).rgb;vec2 b=mix(1.-f,f,vec2(q));float v=b.x*b.y*max(0.,1.-abs(t.g+t.b/255.-zn)*(24./(zn+.02)))+1e-4;s+=t.r*v;w+=v;}float a=s/w;
          #endif
          a=mix(1.,a,aoK*(1.-smoothstep(90.,200.,z))*(1.-smoothstep(.35,1.6,max(c.r,max(c.g,c.b)))));c*=mix(vec3(a),vec3(1.),c/(c+.6)*(1.-a)*.6);}}
        vec3 b=textureLod(tB,uv0,0.).rgb,h=textureLod(tH,uv0,0.).rgb;c+=b*bK;c+=vec3(1.,.17,.03)*dot(h,vec3(.45,.45,.1))*.10;
        vec3 st=vec3(0.);for(int i=1;i<6;i++){float x=float(i)*.021;st+=(textureLod(tH,uv0+vec2(x,0.),0.).rgb+textureLod(tH,uv0-vec2(x,0.),0.).rgb)*(1.-float(i)/6.);}float sl=max(dot(st,vec3(.33))/5.-.55,0.);c+=vec3(.10,.42,.50)*sl*.10;   // the anamorphic lens draws bright lamps into a flat cyan streak
               // halation: light scattered back through the film base
        float av=textureLod(tE,vec2(.5),0.).r;c*=ex*clamp(exp2((-3.6-av)*.30),.80,1.30);
        vec2 v=(uv0-.5)*vec2(mix(1.,asp,.45),1.);c*=1.-.62*smoothstep(.20,1.05,dot(v,v)*2.1);
        c=film(c);float l=dot(c,vec3(.24,.68,.08));
        // THE LOOK (ART.md): tungsten film pushed at night. Pink and violet do not exist on this stock: they fall to vermilion or to cyan. Blacks sink into bottle green, lamps rise to amber.
        float mg=max(min(c.r,c.b)-c.g,0.);c-=mg*(c.r>c.b?vec3(.06,-.10,.78):vec3(.72,-.16,.04));l=dot(c,vec3(.24,.68,.08));
        c=mix(vec3(l),c,1.22);c=max(c,0.);c=c*c*(3.-2.*min(c,1.))*.38+c*.66;c*=mix(vec3(.80,1.04,1.02),vec3(1.05,1.,.86),smoothstep(.03,.55,l));c+=vec3(.0004,.0030,.0036)*(1.-smoothstep(0.,.10,l));
        c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));o=vec4(c,dot(c,vec3(.299,.587,.114)));}`,
      U({tS:null,tB:null,tH:null,tA:null,tE:null,tD:null,ap:v2(),nf:v2(),aoK:0,asp:1.7,bK:.52,ex:1,tm:0,hz:[0,1,2,3].map(v4)}),{AOFULL:1});
    // ---- edges (directional blend along the contour), bicubic upscale when the scene is smaller than the screen, limited sharpening, grain ----
    this.mF=mk(`uniform sampler2D t;uniform vec2 px,rs;uniform float sh,gr;uniform uint fr;out vec4 o;
      vec3 rnd(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return vec3(v>>8u)/16777216.;}
      #ifdef UP
      vec3 cub(vec2 u){vec2 p=u*rs,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;vec2 a=(c+w2/w)*px,b=(c-1.)*px,d=(c+2.)*px;
        vec3 s=textureLod(t,a,0.).rgb*w.x*w.y+textureLod(t,vec2(a.x,b.y),0.).rgb*w.x*w0.y+textureLod(t,vec2(a.x,d.y),0.).rgb*w.x*w3.y+textureLod(t,vec2(b.x,a.y),0.).rgb*w0.x*w.y+textureLod(t,vec2(d.x,a.y),0.).rgb*w3.x*w.y;
        return s/(w.x*w.y+w.x*w0.y+w.x*w3.y+w0.x*w.y+w3.x*w.y);}
      #endif
      void main(){vec2 u=uv0;vec4 M=textureLod(t,u,0.),N=textureLod(t,u+vec2(0.,px.y),0.),S=textureLod(t,u-vec2(0.,px.y),0.),E=textureLod(t,u+vec2(px.x,0.),0.),W=textureLod(t,u-vec2(px.x,0.),0.);
        float ne=textureLod(t,u+px*.5,0.).a,sw=textureLod(t,u-px*.5,0.).a,nw=textureLod(t,u+px*vec2(-.5,.5),0.).a,se=textureLod(t,u+px*vec2(.5,-.5),0.).a;
        float lo=min(M.a,min(min(N.a,S.a),min(E.a,W.a))),hi=max(M.a,max(max(N.a,S.a),max(E.a,W.a))),ct=hi-lo;
        #ifdef UP
        vec3 c=clamp(cub(u),min(M.rgb,min(min(N.rgb,S.rgb),min(E.rgb,W.rgb))),max(M.rgb,max(max(N.rgb,S.rgb),max(E.rgb,W.rgb))));
        #else
        vec3 c=M.rgb;
        #endif
        // sharpen against the cross, held back where contrast is already high so nothing rings
        vec3 mn=min(M.rgb,min(min(N.rgb,S.rgb),min(E.rgb,W.rgb))),mx=max(M.rgb,max(max(N.rgb,S.rgb),max(E.rgb,W.rgb)));vec3 am=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.));float k=-sh*dot(am,vec3(.25,.5,.25));
        c=clamp((c+(N.rgb+S.rgb+E.rgb+W.rgb)*k)/(1.+4.*k),mn*.94,min(vec3(1.),mx*1.06));
        if(ct>max(.045,hi*THR)){vec2 d=vec2(sw+se-nw-ne,sw+nw-se-ne);d.x=-(nw+ne-sw-se);d.y=(nw+sw)-(ne+se);float r=max((nw+ne+sw+se)*.03,.0078);d=clamp(d/(min(abs(d.x),abs(d.y))+r),-6.,6.)*px;
          vec4 a=.5*(textureLod(t,u-d*.1667,0.)+textureLod(t,u+d*.1667,0.)),b=a*.5+.25*(textureLod(t,u-d*.5,0.)+textureLod(t,u+d*.5,0.));vec3 z=(b.a<lo||b.a>hi)?a.rgb:b.rgb;c=mix(c,z,FXK);}
        // grain: two overlapping random layers, strongest in the mid tones, never a fixed pattern; it also dithers the gradients
        float l=dot(c,vec3(.3,.6,.1));vec3 n=rnd(uvec3(gl_FragCoord.xy,fr)),n2=rnd(uvec3(gl_FragCoord.xy*.5,fr+7u));float g=(n.x+n.y-1.)*.75+(n2.x-.5)*.5;
        c+=(g+(n-.5)*.3)*(gr*(.35+2.2*l*(1.-l))+.0022);o=vec4(c,1.);}`,U({t:null,px:v2(),rs:v2(),sh:.1,gr:.014,fr:0}),{THR:'.10',FXK:'.85'});
    this.ex=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}));this.mips=[];this.levels=6;
  }
  configure(o){Object.assign(this,o);} // samples, fmt, aoScale, aoTaps, bloomDiv, sharp
  setSize(w,h,W,H){w=Math.max(16,w|0);h=Math.max(16,h|0);const same=this.w===w&&this.h===h;this.w=w;this.h=h;this.W=W;this.H=H;
    const key=this.samples+this.fmt;if(!this.sc||this.key!==key){if(this.sc){this.sc.depthTexture.dispose();this.sc.dispose();}this.key=key;const hf=this.fmt==='16';
      this.sc=new T.WebGLRenderTarget(w,h,{type:hf?T.HalfFloatType:T.UnsignedInt101111Type,format:hf?T.RGBAFormat:T.RGBFormat,internalFormat:hf?undefined:'R11F_G11F_B10F',samples:this.samples,depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.sc.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
    }else if(!same)this.sc.setSize(w,h);
    const f=(o)=>({depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});if(!this.ldr)this.ldr=new T.WebGLRenderTarget(w,h,f({}));else this.ldr.setSize(w,h);
    const aw=Math.ceil(w*this.aoScale),ah=Math.ceil(h*this.aoScale);if(!this.a0){this.a0=new T.WebGLRenderTarget(aw,ah,f({minFilter:T.NearestFilter,magFilter:T.NearestFilter}));this.a1=this.a0.clone();}else{this.a0.setSize(aw,ah);this.a1.setSize(aw,ah);}
    let bw=Math.ceil(w/this.bloomDiv),bh=Math.ceil(h/this.bloomDiv);const n=this.bloomDiv>2?5:6;while(this.mips.length<n)this.mips.push([new T.WebGLRenderTarget(4,4,f({type:T.HalfFloatType})),new T.WebGLRenderTarget(4,4,f({type:T.HalfFloatType}))]);this.levels=n;
    for(let i=0;i<n;i++){this.mips[i][0].setSize(Math.max(4,bw),Math.max(4,bh));if(i<n-1)this.mips[i][1].setSize(Math.max(4,bw),Math.max(4,bh));bw=Math.ceil(bw/2);bh=Math.ceil(bh/2);}
    const def=(m,k,v)=>{if(m.defines[k]!==v){if(v===undefined)delete m.defines[k];else m.defines[k]=v;m.needsUpdate=true;}};def(this.mG,'AOFULL',this.aoScale===1?1:undefined);def(this.mF,'UP',w<W-2?1:undefined);def(this.mAO,'TAPS',this.aoTaps);def(this.mF,'THR',this.samples?'.16':'.09');def(this.mF,'FXK',this.samples?'.7':'.9');
  }
  pass(m,rt){this.q.material=m;this.ren.setRenderTarget(rt);this.ren.render(this.s,this.c);}
  render(dt,mark){const{ren,scene,cam,sc}=this,u=(m,o)=>{for(const k in o){const q=m.uniforms[k].value;if(q&&q.isVector2)q.copy(o[k]);else m.uniforms[k].value=o[k];}};
    ren.setRenderTarget(sc);ren.clear();ren.render(scene,cam);mark&&mark('scene');const D=sc.depthTexture,nf=this._nf||(this._nf=new T.Vector2()),v=this._v||(this._v=new T.Vector2());nf.set(cam.near,cam.far);
    this.aoK+=((this.aoOn?1:0)-this.aoK)*Math.min(1,dt*3);const ao=this.aoK>.02;
    if(ao){const m=this.mAO;u(m,{tD:D,nf,px:v.set(1/this.a0.width,1/this.a0.height)});const th=Math.tan(cam.fov*Math.PI/360);m.uniforms.pr.value.set(th*cam.aspect,th,0,0);this.pass(m,this.a0);u(this.mAB,{tA:this.a0.texture,px:v});this.pass(this.mAB,this.a1);mark&&mark('ao');}
    const M=this.mips,n=this.levels;const bs=this.bloomDiv*.25;u(this.mD0,{t:sc.texture,px:v.set(bs/this.w,bs/this.h)});this.pass(this.mD0,M[0][0]);
    for(let i=1;i<n;i++){u(this.mD,{t:M[i-1][0].texture,px:v.set(1/M[i-1][0].width,1/M[i-1][0].height)});this.pass(this.mD,M[i][0]);}
    for(let i=n-2;i>=0;i--){const s=i===n-2?M[n-1][0]:M[i+1][1];u(this.mUp,{t:s.texture,b:M[i][0].texture,px:v.set(1/s.width,1/s.height)});this.mUp.uniforms.k.value.set(.48,.80);this.pass(this.mUp,M[i][1]);}
    const e=this.n&1;u(this.mEx,{t:M[n-1][0].texture,p:this.ex[1-e].texture,k:this.first?1:1-Math.exp(-dt*1.3)});this.first=false;this.pass(this.mEx,this.ex[e]);mark&&mark('bloom');
    const g=this.mG;u(g,{tS:sc.texture,tB:M[0][1].texture,tH:M[2][0].texture,tA:this.a1.texture,tE:this.ex[e].texture,tD:D,nf,ap:v.set(1/this.a0.width,1/this.a0.height),aoK:ao?this.aoK:0,asp:cam.aspect});this.pass(g,this.ldr);mark&&mark('grade');
    const f=this.mF;u(f,{t:this.ldr.texture,px:v.set(1/this.w,1/this.h),sh:this.sharp,fr:this.n&1023});f.uniforms.rs.value.set(this.w,this.h);this.pass(f,null);mark&&mark('final');this.n++;}
}
