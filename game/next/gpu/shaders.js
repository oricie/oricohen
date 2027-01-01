// The light of the WebGPU trial: every ray here is really traced through the street, on the card, in every frame.
export const COMMON=/*wgsl*/`
struct Car{a:vec4f,b:vec4f};              // a: x, z, direction (+1/-1), first node of its boxes   b: colour, half length
struct Frame{vp:mat4x4f,pvp:mat4x4f,ivp:mat4x4f,eye:vec4f,peye:vec4f,res:vec4f,t:vec4f,spot:vec4f,sdir:vec4f,boom:vec4f,opt:vec4f,cars:array<Car,18>};   // t: frame, time, exposure, lit signs   opt: probes a frame part, rays, reset, cars
struct Lamp{c:vec4f,e1:vec4f,e2:vec4f,L:vec4f};
struct Probe{a:array<vec4f,4>,b:array<vec4f,4>};
@group(0) @binding(0) var<uniform> F:Frame;
@group(0) @binding(1) var<storage,read> V:array<u32>;
@group(0) @binding(2) var<storage,read> I:array<u32>;
@group(0) @binding(3) var<storage,read> N:array<vec4f>;
@group(0) @binding(4) var<storage,read> LS:array<Lamp>;
@group(0) @binding(5) var<storage,read> CE:array<u32>;
@group(0) @binding(6) var sW:sampler;
@group(0) @binding(7) var sC:sampler;
@group(0) @binding(8) var tC:texture_2d_array<f32>;
@group(0) @binding(9) var tN:texture_2d_array<f32>;
@group(0) @binding(10) var tSign:texture_2d<f32>;
@group(0) @binding(11) var tRoom:texture_2d<f32>;
@group(0) @binding(12) var tProp:texture_2d<f32>;
@group(0) @binding(13) var tCar:texture_2d<f32>;
const PI=3.14159265;const PER=88.;const X0=-36.;
fn h21(p0:vec2f)->f32{var p=fract(p0*vec2f(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
fn ns(p:vec2f)->f32{let i=floor(p);var f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2f(1,0)),f.x),mix(h21(i+vec2f(0,1)),h21(i+vec2f(1,1)),f.x),f.y);}
fn fbm(p:vec2f)->f32{return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3)*.08;}
var<private> seed:u32;
fn rnd()->f32{seed=seed*747796405u+2891336453u;let w=((seed>>((seed>>28u)+4u))^seed)*277803737u;return f32((w>>22u)^w)*2.3283064e-10;}
fn seedAt(p:vec2u,k:u32){seed=p.x*1973u+p.y*9277u+u32(F.t.x)*26699u+k*7919u;_=rnd();}
fn basis(n:vec3f)->mat3x3f{let s=select(-1.,1.,n.z>=0.);let a=-1./(s+n.z);let b=n.x*n.y*a;return mat3x3f(vec3f(1.+s*n.x*n.x*a,s*b,-s*n.x),vec3f(b,s+n.y*n.y*a,-n.y),n);}
fn lum(c:vec3f)->f32{return dot(c,vec3f(.25,.65,.10));}
// ---------- what a surface is made of ----------
struct Surf{alb:vec3f,rough:f32,emi:vec3f,metal:f32,n:vec3f};
const SZ=array<f32,15>(2.4,2.,2.4,1.1,1.,1.4,2.4,3.,1.6,2.,2.,2.6,3.4,1.2,1.);
fn inside(c:vec2f,v:vec3f,id:f32,dx:vec2f,dy:vec2f)->vec3f{let p=fract(c);let d=vec3f(v.xy/vec2f(4.2,2.9),max(-v.z,.05)/3.6);let k=(step(vec2f(0.),d.xy)-p)/(d.xy+select(vec2f(-1e-5),vec2f(1e-5),d.xy>=vec2f(0.)));let t=min(1./d.z,min(k.x,k.y));let h=vec3f(p,0.)+d*t;let q=.5+(h.xy-.5)/(1.+clamp(h.z,0.,1.));
  let g=vec2f(id%4.,3.-floor(id/4.));var u=(g+clamp(q,vec2f(.004),vec2f(.996)))/4.;u.y=1.-u.y;return textureSampleGrad(tRoom,sC,u,dx*.12,dy*.12).rgb;}
fn surf(m:u32,uv:vec2f,tint:vec3f,w:vec3f,nw:vec3f,V3:vec3f,dx:vec2f,dy:vec2f,body:vec3f,near:f32)->Surf{
  var s:Surf;let la=m&255u;let kd=(m>>8u)&255u;let z=f32((m>>16u)&255u);let vw=f32(m>>24u);s.n=nw;s.emi=vec3f(0.);s.metal=0.;s.rough=.6;s.alb=tint*tint;
  var tx=normalize(vec3f(nw.z,0.,-nw.x)+vec3f(1e-5,0.,0.));if(abs(nw.y)>.7){tx=vec3f(1.,0.,0.);}let ty=cross(nw,tx);
  if(kd==0u){let k=SZ[la];let q=uv/k;let big=ns(w.xz*.35+w.y*.27)*.6+ns(w.xz*1.7+w.y*1.3)*.4;
    if(la<14u){let c=textureSampleGrad(tC,sW,vec2f(q.x,-q.y),la,dx/k,dy/k).rgb;let b=textureSampleGrad(tN,sW,vec2f(q.x,-q.y),la,dx/k,dy/k).rgb;s.alb*=c*mix(.60,1.12,big);
      let run=smoothstep(.55,.95,ns(vec2f(dot(w,tx)*1.9,w.y*.13)))*(1.-abs(nw.y));s.alb*=1.-.45*run;s.rough=clamp(b.b*mix(1.05,.75,big),.10,1.);let e=(b.rg*2.-1.)*near;s.n=normalize(nw+(tx*e.x+ty*e.y)*.9);}
    else{s.rough=mix(.25,.5,ns(uv*3.));s.metal=.6;s.alb*=mix(.7,1.1,ns(uv*vec2f(9.,2.)));s.alb=mix(s.alb,vec3f(.10,.045,.02),smoothstep(.68,.86,ns(uv*2.3+7.)*.7+ns(uv*11.)*.3)*.8);}}
  else if(kd==1u){let c=textureSampleGrad(tSign,sC,vec2f(uv.x,1.-uv.y),dx,dy).rgb;var f=1.;if(vw>.5){f=.93+.07*sin(F.t.y*97.+vw*3.);}s.emi=c*z/62.*f*F.t.w;s.alb=vec3f(.05)+c*.3;s.rough=.18;}
  else if(kd==2u){let v=vec3f(dot(V3,tx),V3.y,dot(V3,nw));let st=floor(vw/40.);let sd=vw-st*40.;let on=z/255.;var r=inside(uv,v,f32(la),dx,dy);let p=fract(uv);let cl=mix(vec3f(.80,.78,.70),vec3f(.62,.70,.66),fract(sd*.37));let lv=.5+.3*sin(uv.y*2.9*125.);
    if(st==1.||st==2.){let dn=select(.9,.35+.013*sd,st==1.);if(p.y>1.-dn){r=mix(r*.55,cl*select(.1,.42,on>0.),.55+.45*lv);}}else if(st==3.){let e=.18+.2*fract(sd*.61);if(p.x<e||p.x>1.-e*.8){r=cl*.5*(.65+.35*sin(p.x*140.));}}else if(st==4.){r=cl*.62*(.75+.25*r);}
    s.emi=r*(on*.62+.005)*mix(.12,1.,F.t.w);s.alb=vec3f(.03);s.rough=.04;}
  else if(kd==3u){s.emi=s.alb*z*.25*mix(.05,1.,F.t.w);s.rough=.4;}
  else if(kd==4u){s.alb=textureSampleGrad(tSign,sC,vec2f(uv.x,1.-uv.y),dx,dy).rgb*(.45+.3*ns(w.xz*9.+w.y*8.));s.rough=.5;}
  else if(kd==6u){s.alb=max(textureSampleGrad(tProp,sW,vec2f(uv.x,1.-uv.y),dx,dy).rgb,vec3f(.012))*(.55+.45*smoothstep(0.,.5,w.y));s.rough=.55;}
  else if(kd==7u){ // the carriageway: laid, mended, worn in the wheel tracks, wet where the water stands
    let q=w.xz;let g=fbm(q*.55);let fine=ns(q*38.)*.6+ns(q*90.)*.4;var a=vec3f(.030,.031,.034)*(.72+.5*g)*(.72+.56*mix(.5,fine,near));
    let pt=vec2f(floor(q.x/11.),floor((q.y+8.)/3.1));let f=vec2f(fract(q.x/11.)*11.,fract((q.y+8.)/3.1)*3.1);let ph=h21(pt+3.);var edge=0.;if(ph>.62){let wd=vec2f(2.5+4.*h21(pt),2.2);let i=f-vec2f(1.,.4);let e=min(min(i.x,i.y),min(wd.x-i.x,wd.y-i.y));if(e>0.){a*=mix(.62,1.25,h21(pt+9.));}edge=1.-smoothstep(.0,.06,abs(e));}
    let track=exp(-pow((abs(fract(q.y/3.55)-.5)*3.55-.75)/.28,2.));a*=1.-.22*track;a*=1.-.5*edge;let cr=smoothstep(.018,.0,abs(fbm(q*.8+11.)-.5)-.002)*step(.52,ns(q*.21));a*=1.-.6*cr*near;let oil=smoothstep(.66,.82,ns(q*1.3+40.));a*=1.-.45*oil;
    let worn=smoothstep(.25,.62,fbm(q*2.3+5.)+.12);var ln=0.;let az=abs(q.y);if(abs(az-3.55)<.075&&fract(q.x/10.)<.5){ln=1.;}if(az<.09||abs(az-.32)<.0){ln=1.;}if(abs(az-6.9)<.075){ln=1.;}let xx=fract((q.x+36.)/88.)*88.;if(xx>76.&&xx<80.&&fract(q.y/.9)<.5&&az<6.8){ln=1.;}if(abs(xx-74.)<.2&&q.y<0.&&az<6.8){ln=1.;}
    a=mix(a,vec3f(.50,.49,.45)*(.6+.4*fine),ln*worn*.85);let wet=smoothstep(.50,.66,fbm(q*.23+vec2f(2.7,0.))+.10*smoothstep(5.2,7.1,az));s.alb=a*mix(1.,.55,wet);s.rough=mix(.24+.16*fine-.09*track-.08*oil,.04,wet);
    let b=vec2f(ns(q*21.)-ns(q*21.+vec2f(.6,0.)),ns(q*21.)-ns(q*21.+vec2f(0.,.6)))*near;s.n=normalize(vec3f(b.x*mix(.38,.012,wet),1.,b.y*mix(.38,.012,wet)));}
  else if(kd==9u){let q=w.xz;let sl=vec2f(.6,.6);let c=floor(q/sl);let f=abs(fract(q/sl)-.5);let gr=smoothstep(.475,.492,max(f.x,f.y))*near;let k=h21(c);let d=fbm(q*1.1);s.alb=mix(vec3f(.095,.092,.088),vec3f(.066,.067,.072),k)*(.55+.75*d)*(1.-.6*gr);s.alb*=1.-.35*smoothstep(.62,.95,ns(q*3.1+9.))*near;s.alb*=.8+.4*ns(q*23.);
    if(abs(abs(q.y)-8.35)<.15){s.alb=vec3f(.42,.27,.03)*(.5+.6*d);}s.rough=mix(.62,.16,smoothstep(.52,.70,fbm(q*.4+20.)));}
  else if(kd==8u){let k=la;let t=textureSampleGrad(tCar,sC,vec2f(uv.x,1.-uv.y),dx,dy).rgb;if(k<2u){s.alb=body*select(1.,.75,k==1u);s.rough=.16;}else if(k==3u){s.alb=t;s.rough=.12;s.metal=.9;}else if(k==12u){s.alb=vec3f(.01);s.rough=.05;}else{s.alb=t;s.rough=.5;}
    if(k==5u){s.emi=t*t*vec3f(1.,.86,.62)*9.;s.alb*=.3;}if(k==6u){s.emi=t*t*2.4;s.alb*=.4;}if(k==9u){s.emi=t*1.35;}if(k==7u||k==8u||k==10u||k==11u||k>12u){s.emi=t*.05;s.alb*=.4;}}
  return s;}
// ---------- rays ----------
struct Hit{t:f32,tri:u32,u:f32,v:f32,car:i32,off:f32};
fn vp(i:u32)->vec3f{let k=i*8u;return vec3f(bitcast<f32>(V[k]),bitcast<f32>(V[k+1u]),bitcast<f32>(V[k+2u]));}
fn slab(k:u32,o:vec3f,iv:vec3f,t:f32)->f32{let a=(N[k].xyz-o)*iv;let b=(N[k+1u].xyz-o)*iv;let n=min(a,b);let f=max(a,b);let t0=max(max(n.x,n.y),max(n.z,0.));let t1=min(min(f.x,f.y),min(f.z,t));return select(1e9,t0,t0<=t1);}
fn walk(root:u32,o:vec3f,d:vec3f,h:ptr<function,Hit>,any:bool)->bool{
  let iv=1./(d+select(vec3f(-1e-7),vec3f(1e-7),d>=vec3f(0.)));if(slab(root*2u,o,iv,(*h).t)>1e8){return false;}var st:array<u32,28>;var sp=0u;var n=root;var got=false;
  for(var g=0;g<400;g++){let a=N[n*2u];let cnt=bitcast<u32>(N[n*2u+1u].w);let first=bitcast<u32>(a.w);
    if(cnt>0u){for(var i=first;i<first+cnt;i++){let p0=vp(I[i*3u]);let e1=vp(I[i*3u+1u])-p0;let e2=vp(I[i*3u+2u])-p0;let q=cross(d,e2);let det=dot(e1,q);if(abs(det)<1e-9){continue;}let f=1./det;let s=o-p0;let u=dot(s,q)*f;if(u<0.||u>1.){continue;}let r=cross(s,e1);let v=dot(d,r)*f;if(v<0.||u+v>1.){continue;}let t=dot(e2,r)*f;if(t>1e-4&&t<(*h).t){(*h).t=t;(*h).tri=i;(*h).u=u;(*h).v=v;got=true;if(any){return true;}}}
      if(sp==0u){break;}sp--;n=st[sp];continue;}
    let l=first;let r=first+1u;let tl=slab(l*2u,o,iv,(*h).t);let tr=slab(r*2u,o,iv,(*h).t);
    if(tl>1e8&&tr>1e8){if(sp==0u){break;}sp--;n=st[sp];continue;}
    if(tl<=tr){n=l;if(tr<1e8&&sp<28u){st[sp]=r;sp++;}}else{n=r;if(tl<1e8&&sp<28u){st[sp]=l;sp++;}}}
  return got;}
fn trace(o:vec3f,d:vec3f,tm:f32,any:bool)->Hit{var h=Hit(tm,0u,0.,0.,-1,0.);let c0=round((o.x-8.)/PER);
  for(var k=0;k<3;k++){let c=c0+select(select(-1.,1.,k==1),0.,k==0);if(abs(c)>1.){continue;}let off=c*PER;if(walk(0u,o-vec3f(off,0.,0.),d,&h,any)){h.car=-1;h.off=off;if(any){return h;}}}
  let nc=i32(F.opt.w);for(var i=0;i<nc;i++){let c=F.cars[i];let s=vec3f(c.a.z,1.,c.a.z);if(walk(u32(c.a.w),(o-vec3f(c.a.x,-.14,c.a.y))*s,d*s,&h,any)){h.car=i;h.off=0.;if(any){return h;}}}
  return h;}
fn un8(x:u32)->vec3f{return unpack4x8snorm(x).xyz;}
struct At{p:vec3f,n:vec3f,s:Surf,back:bool};
fn hitAt(h:Hit,o:vec3f,d:vec3f)->At{var r:At;let a=I[h.tri*3u]*8u;let b=I[h.tri*3u+1u]*8u;let c=I[h.tri*3u+2u]*8u;let w=1.-h.u-h.v;var n=normalize(un8(V[a+3u])*w+un8(V[b+3u])*h.u+un8(V[c+3u])*h.v);var body=vec3f(.3);if(h.car>=0){let q=F.cars[h.car];n*=vec3f(q.a.z,1.,q.a.z);body=q.b.rgb;}
  let ua=vec2f(bitcast<f32>(V[a+4u]),bitcast<f32>(V[a+5u]));let ub=vec2f(bitcast<f32>(V[b+4u]),bitcast<f32>(V[b+5u]));let uc=vec2f(bitcast<f32>(V[c+4u]),bitcast<f32>(V[c+5u]));let uv=ua*w+ub*h.u+uc*h.v;let m=V[a+6u];
  r.p=o+d*h.t;r.back=dot(n,d)>0.;let kd=(m>>8u)&255u;let ft=select(.03,.0025,kd==1u||kd==4u||kd>=6u);r.s=surf(m,uv,unpack4x8unorm(V[a+7u]).rgb,r.p-vec3f(h.off,0.,0.)*select(1.,0.,kd==7u||kd==9u),n,d,vec2f(ft,0.),vec2f(0.,ft),body,0.);r.n=n;return r;}
// ---------- lamps: a few are drawn by lot from those that matter here, the best one gets a shadow ray ----------
struct Pick{L:vec3f,dir:vec3f,d:f32};
fn cell(p:vec3f)->u32{let x=u32(clamp((fract((p.x-X0)/PER))*22.,0.,21.));let y=u32(clamp(p.y/4.,0.,11.));let z=u32(clamp((p.z+20.)/4.,0.,9.));return((y*10u+z)*22u+x)*33u;}
fn lampLight(p:vec3f,n:vec3f,M:i32)->Pick{var best:Pick;best.L=vec3f(0.);var ws=0.;let base=cell(p);let cn=CE[base];let shift=floor((p.x-X0)/PER)*PER;
  if(cn>0u){for(var i=0;i<M;i++){let e=CE[base+1u+min(u32(rnd()*f32(cn)),cn-1u)];let l=LS[e&0xffffu];let q=l.c.xyz+l.e1.xyz*rnd()+l.e2.xyz*rnd()+vec3f((f32(e>>16u)-1.)*PER+shift,0.,0.);let v=q-p;let d2=max(dot(v,v),.04);let d=sqrt(d2);let w=v/d;let ln=normalize(cross(l.e1.xyz,l.e2.xyz));let c=2.6*l.L.rgb*mix(select(.12,0.,l.L.w>.5),1.,F.t.w)*(max(dot(n,w),0.)*max(-dot(ln,w),0.)*l.c.w/(PI*d2));let k=lum(c);ws+=k;if(k>0.&&rnd()*ws<k){best.L=c/k;best.dir=w;best.d=d;}}
    ws*=f32(cn)/f32(M);}
  // the lamps that move
  var w2=0.;var b2:Pick;let nc=i32(F.opt.w);for(var j=0;j<2;j++){let i=min(i32(rnd()*f32(nc)),nc-1);let c=F.cars[i];let head=j==0;let q=vec3f(c.a.x+c.a.z*c.b.w*select(-1.05,1.05,head),.55,c.a.y+select(-.6,.6,rnd()<.5));let v=q-p;let d2=dot(v,v)+.05;let d=sqrt(d2);let w=v/d;let f=-w.x*c.a.z;var L=vec3f(1.,.80,.55)*26.*pow(max(f,0.),14.)*smoothstep(.25,-.02,-w.y-.12);if(!head){L=vec3f(1.,.045,.02)*1.1*max(-f,0.);}L*=max(dot(n,w),0.)/d2*f32(nc);let k=lum(L);w2+=k;if(k>0.&&rnd()*w2<k){b2.L=L/k;b2.dir=w;b2.d=d;}}
  {let v=F.spot.xyz-p;let d2=dot(v,v);let d=sqrt(d2);let w=v/d;let f=dot(-w,F.sdir.xyz);let L=vec3f(.86,.95,1.)*F.spot.w*smoothstep(.985,.9945,f)*max(dot(n,w),0.)/d2;let k=lum(L);w2+=k;if(k>0.&&rnd()*w2<k){b2.L=L/k;b2.dir=w;b2.d=d;}}
  if(F.boom.w>.001){let r=normalize(vec3f(rnd(),rnd(),rnd())-.5)*1.6;let v=F.boom.xyz+r-p;let d2=dot(v,v)+.5;let d=sqrt(d2);let w=v/d;let L=vec3f(1.,.42,.12)*F.boom.w*max(dot(n,w),0.)/d2;let k=lum(L);w2+=k;if(k>0.&&rnd()*w2<k){b2.L=L/k;b2.dir=w;b2.d=d;}}
  let tot=ws+w2;if(rnd()*tot<w2){best=b2;}best.L*=tot;return best;}
fn direct(p:vec3f,n:vec3f,M:i32)->vec3f{let l=lampLight(p,n,M);if(lum(l.L)<=1e-6){return vec3f(0.);}let h=trace(p+n*.012,l.dir,max(l.d*.99-.10,.01),true);return select(vec3f(0.),l.L,h.t>=max(l.d*.99-.10,.01));}
fn sky(d:vec3f)->vec3f{return mix(vec3f(.013,.015,.022),vec3f(.0022,.0038,.0095),smoothstep(-.05,.55,d.y));}
// the towers beyond the end of the street, far off in the damp air
fn city(d:vec3f)->vec3f{var c=sky(d);let az=atan2(d.z,abs(d.x))*select(1.,-1.,d.x<0.)+select(0.,40.,d.x<0.);for(var k=3;k>=1;k--){let f=f32(k);let w=.030+.012*f;let i=floor(az/w+f*7.3);let h=(.05+.30*h21(vec2f(i,f)))*(1.15-.18*f);let e=d.y/max(length(d.xz),.05);let u=fract(az/w+f*7.3);if(e<h&&u>.04&&u<.96){c=mix(vec3f(.0035,.0045,.0065),sky(vec3f(1.,.0,0.)),.18+.17*f);let g=vec2f(u*9.,e/(.0085/f*1.6));let q=floor(g);let l=fract(g);if(h21(q+vec2f(i*3.1,f))>.70&&l.x>.2&&l.x<.8&&l.y>.3&&l.y<.75){let m=h21(q+i);c+=mix(vec3f(.10,.062,.026),vec3f(.055,.075,.075),step(.6,m))*(.35+m)*F.t.w;}if(e>h-.004&&h21(vec2f(i,9.))>.5&&abs(u-.5)<.03){c+=vec3f(.5,.015,.01)*step(.4,fract(F.t.y*.6+m1(i)));}}}return c;}
fn m1(i:f32)->f32{return h21(vec2f(i,3.));}
// ---------- light meters hung through the whole street: a = what comes back from surfaces, b = everything ----------
const PN=vec3i(30,12,12);const PO=vec3f(X0,.9,-16.5);const PS=vec3f(PER/30.,3.,3.);
fn pid(c:vec3i)->u32{let q=vec3i(((c.x%30)+30)%30,clamp(c.yz,vec2i(0),PN.yz-1));return u32((q.y*12+q.z)*30+q.x);}
`;
export const PROBEREAD=/*wgsl*/`
struct Field{a:vec3f,b:vec3f,g:vec3f};
fn field(p:vec3f,n:vec3f)->Field{let q=(p+n*.45-PO)/PS;let c=vec3i(floor(q));let f=q-floor(q);var o:Field;var ws=0.;
  for(var i=0;i<8;i++){let k=vec3i(i&1,(i>>1)&1,(i>>2)&1);let P=PR[pid(c+k)];let t=mix(1.-f,f,vec3f(k));let to=normalize((vec3f(k)-f)*PS+vec3f(1e-4));let fc=dot(to,n)*.5+.5;let w=(t.x*t.y*t.z+1e-4)*P.a[0].w*(fc*fc+.04);o.a+=w*(P.a[0].rgb+.667*(P.a[1].rgb*n.x+P.a[2].rgb*n.y+P.a[3].rgb*n.z));o.b+=w*(P.b[0].rgb+.667*(P.b[1].rgb*n.x+P.b[2].rgb*n.y+P.b[3].rgb*n.z));o.g+=w*P.b[0].rgb;ws+=w;}
  let k=1./max(ws,1e-4);o.a=max(o.a*k,vec3f(0.));o.b=max(o.b*k,vec3f(0.));o.g*=k;return o;}
`;
export const PROBES=COMMON+/*wgsl*/`
@group(1) @binding(0) var<storage,read_write> PR:array<Probe>;
`+PROBEREAD+/*wgsl*/`
@compute @workgroup_size(16) fn main(@builtin(global_invocation_id) id:vec3u){let i=id.x*u32(F.opt.x)+u32(F.t.x)%u32(F.opt.x);if(i>=4320u){return;}seedAt(vec2u(i,3u),5u);let c=vec3i(i32(i%30u),i32(i/360u),i32((i/30u)%12u));let o=PO+vec3f(c)*PS;
  var a:array<vec3f,4>;var b:array<vec3f,4>;var bad=0.;let R=i32(F.opt.y);let ro=rnd();let r2=rnd();
  for(var k=0;k<R;k++){let z=1.-2.*(f32(k)+ro)/f32(R);let ph=6.2831853*fract(f32(k)*.61803399+r2);let s=sqrt(max(0.,1.-z*z));let d=vec3f(cos(ph)*s,z,sin(ph)*s);let h=trace(o,d,90.,false);var L=vec3f(0.);var E=vec3f(0.);
    if(h.t>=90.){L=sky(d);}else{let q=hitAt(h,o,d);if(q.back){bad+=1.;}else{L=q.s.alb*(1.-q.s.metal*.5)*(direct(q.p,q.n,3)+field(q.p,q.n).a);E=q.s.emi;}}
    L=min(L,vec3f(6.));let e=L+min(E,vec3f(9.));a[0]+=L;a[1]+=L*d.x*3.;a[2]+=L*d.y*3.;a[3]+=L*d.z*3.;b[0]+=e;b[1]+=e*d.x*3.;b[2]+=e*d.y*3.;b[3]+=e*d.z*3.;}
  let P=PR[i];let n=min(P.a[1].w+1.,select(26.,5.,F.boom.w>.02||F.opt.z>.5));let k=1./n;let ok=select(0.,1.,bad<f32(R)*.22);
  for(var j=0;j<4;j++){PR[i].a[j]=vec4f(mix(P.a[j].rgb,a[j]/f32(R),k),select(select(0.,n,j==1),ok,j==0));PR[i].b[j]=vec4f(mix(P.b[j].rgb,b[j]/f32(R),k),0.);}}
`;
export const GBUF=COMMON+/*wgsl*/`
struct VO{@builtin(position) pos:vec4f,@location(0) w:vec3f,@location(1) n:vec3f,@location(2) uv:vec2f,@location(3) @interpolate(flat) m:u32,@location(4) tint:vec3f,@location(5) now:vec4f,@location(6) was:vec4f,@location(7) @interpolate(flat) car:i32,@location(8) q:vec3f};
@vertex fn vs(@location(0) p:vec3f,@location(1) n:vec4f,@location(2) uv:vec2f,@location(3) m:u32,@location(4) t:vec4f,@builtin(instance_index) i:u32)->VO{var o:VO;var w=p;var pw=p;var nn=n.xyz;o.car=-1;
  if(i<3u){w.x+=(f32(i)-1.)*PER;pw=w;}else{let c=F.cars[i-3u];o.car=i32(i)-3;w=vec3f(p.x*c.a.z+c.a.x,p.y-.14,p.z*c.a.z+c.a.y);nn*=vec3f(c.a.z,1.,c.a.z);pw=w;pw.x-=F.res.z*c.a.z*select(8.,9.5,c.a.z>0.);}
  o.w=w;o.q=select(w,p,i<3u);o.n=nn;o.uv=uv;o.m=m;o.tint=t.rgb;o.pos=F.vp*vec4f(w,1.);o.now=o.pos;o.was=F.pvp*vec4f(pw,1.);let j=vec2f(F.res.w,F.peye.w);o.pos.x+=j.x*o.pos.w;o.pos.y+=j.y*o.pos.w;return o;}
struct GO{@location(0) a:vec4f,@location(1) n:vec4f,@location(2) e:vec4f,@location(3) v:vec2f};
@fragment fn fs(i:VO,@builtin(front_facing) ff:bool)->GO{var o:GO;let dx=dpdx(i.uv);let dy=dpdy(i.uv);let V3=normalize(i.w-F.eye.xyz);var n=normalize(i.n);let kd=(i.m>>8u)&255u;if(kd==8u&&dot(n,V3)>0.){n=-n;}var body=vec3f(.3);if(i.car>=0){body=F.cars[i.car].b.rgb;}let d=length(i.w-F.eye.xyz);
  let s=surf(i.m,i.uv,i.tint,select(i.q,i.w,kd==7u||kd==9u),n,V3,dx,dy,body,1.-smoothstep(18.,60.,d));o.a=vec4f(sqrt(clamp(s.alb,vec3f(0.),vec3f(1.))),s.rough);o.n=vec4f(s.n,s.metal);o.e=vec4f(s.emi,1.);let a=i.now.xy/i.now.w;let b=i.was.xy/i.was.w;o.v=(a-b)*vec2f(.5,-.5);return o;}
`;
const GB=/*wgsl*/`
@group(1) @binding(1) var gA:texture_2d<f32>;@group(1) @binding(2) var gN:texture_2d<f32>;@group(1) @binding(3) var gE:texture_2d<f32>;@group(1) @binding(4) var gV:texture_2d<f32>;@group(1) @binding(5) var gD:texture_depth_2d;
fn world(px:vec2f,z:f32)->vec3f{let q=px*F.res.xy;let c=vec4f(q.x*2.-1.-F.res.w,1.-q.y*2.-F.peye.w,z,1.);let w=F.ivp*c;return w.xyz/w.w;}
fn hammer(n:vec3f,v:vec3f,ro:f32)->vec3f{let a=ro*ro;let u=rnd();let ph=6.2831853*rnd();let c=sqrt((1.-u*.93)/(1.+(a*a-1.)*u*.93));let s=sqrt(max(0.,1.-c*c));let h=basis(n)*vec3f(cos(ph)*s,sin(ph)*s,c);return reflect(v,h);}
`;
// one look per 2 x 2 pixels: what lamp reaches this place, and what this place mirrors
export const TRACE=COMMON+GB+/*wgsl*/`
@group(1) @binding(0) var<storage,read> PR:array<Probe>;
@group(1) @binding(6) var oD:texture_storage_2d<rgba16float,write>;@group(1) @binding(7) var oS:texture_storage_2d<rgba16float,write>;@group(1) @binding(8) var oG:texture_storage_2d<rgba16float,write>;
`+PROBEREAD+/*wgsl*/`
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){let hs=textureDimensions(oD);if(any(id.xy>=hs)){return;}let f=u32(F.t.x);let px=min(id.xy*2u+vec2u(f&1u,(f>>1u)&1u),textureDimensions(gD)-1u);let z=textureLoad(gD,px,0);if(z>=1.){textureStore(oD,id.xy,vec4f(0.));textureStore(oS,id.xy,vec4f(0.));textureStore(oG,id.xy,vec4f(0.,0.,0.,-1.));return;}
  seedAt(px,1u);let p=world(vec2f(px)+.5,z);let N4=textureLoad(gN,px,0);let n=normalize(N4.xyz);let ro=textureLoad(gA,px,0).a;let v=normalize(p-F.eye.xyz);let dist=length(p-F.eye.xyz);let q=p+n*(.008+dist*.0004);
  var L=direct(q,n,7);let k=lum(L);L*=min(1.,14./max(k,1e-4));
  var S=vec3f(0.);var ht=0.;let fl=field(p,n);if(ro<.62){var r=hammer(n,v,ro);if(dot(r,n)<=0.){r=reflect(v,n);}let h=trace(q,r,140.,false);ht=h.t;if(h.t>=140.){S=city(r);}else{let a=hitAt(h,q,r);if(!a.back){S=a.s.emi+a.s.alb*field(a.p,a.n).b;}S=mix(S,field(q,r).g*.6,1.-exp(-h.t*.008));}S*=min(1.,16./max(lum(S),1e-4));}else{S=field(p,reflect(v,n)).b;ht=30.;}
  textureStore(oD,id.xy,vec4f(L,1.));textureStore(oS,id.xy,vec4f(S,ht));textureStore(oG,id.xy,vec4f(n,dist));}
`;
export const TEMPORAL=COMMON+GB+/*wgsl*/`
@group(1) @binding(6) var rD:texture_2d<f32>;@group(1) @binding(7) var rS:texture_2d<f32>;@group(1) @binding(8) var rG:texture_2d<f32>;@group(1) @binding(9) var hD:texture_2d<f32>;@group(1) @binding(10) var hS:texture_2d<f32>;@group(1) @binding(11) var hG:texture_2d<f32>;@group(1) @binding(12) var oD:texture_storage_2d<rgba16float,write>;@group(1) @binding(13) var oS:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){let hs=textureDimensions(oD);if(any(id.xy>=hs)){return;}let g=textureLoad(rG,id.xy,0);if(g.w<0.){textureStore(oD,id.xy,vec4f(0.));textureStore(oS,id.xy,vec4f(0.));return;}
  let D=textureLoad(rD,id.xy,0);let S=textureLoad(rS,id.xy,0);let px=min(id.xy*2u,textureDimensions(gD)-1u);let mv=textureLoad(gV,px,0).xy;let u=(vec2f(id.xy)+.5)/vec2f(hs)-mv;let q=u*vec2f(hs)-.5;let b=vec2i(floor(q));let fr=fract(q);var A=vec4f(0.);var B=vec4f(0.);var w=0.;let p=world(vec2f(px)+.5,textureLoad(gD,px,0));let pd=length(p-F.peye.xyz);
  if(all(u>vec2f(0.))&&all(u<vec2f(1.))&&F.opt.z<.5){for(var i=0;i<4;i++){let c=b+vec2i(i&1,i>>1);if(any(c<vec2i(0))||any(c>=vec2i(hs))){continue;}let t=mix(1.-fr,fr,vec2f(f32(i&1),f32(i>>1)));let o=textureLoad(hG,c,0);if(o.w<0.||abs(o.w-pd)>.06*pd+.25||dot(o.xyz,g.xyz)<.8){continue;}let k=t.x*t.y+1e-3;A+=textureLoad(hD,c,0)*k;B+=textureLoad(hS,c,0)*k;w+=k;}}
  // the neighbourhood keeps the memory honest when a lamp goes on or off
  var m=vec3f(0.);var m2=vec3f(0.);var s1=vec3f(0.);var s2=vec3f(0.);for(var y=-2;y<=2;y++){for(var x=-2;x<=2;x++){let c=clamp(vec2i(id.xy)+vec2i(x,y),vec2i(0),vec2i(hs)-1);let e=textureLoad(rD,c,0).rgb;m+=e;m2+=e*e;let k=textureLoad(rS,c,0).rgb;s1+=k;s2+=k*k;}}m/=25.;m2/=25.;s1/=25.;s2/=25.;let sd=sqrt(max(m2-m*m,vec3f(0.)));let ss=sqrt(max(s2-s1*s1,vec3f(0.)));
  var n=1.;var L=D.rgb;var R=S.rgb;if(w>.01){A/=w;B/=w;n=min(A.w+1.,select(32.,6.,F.boom.w>.02));let a=clamp(A.rgb,m-sd*1.6-.01,m+sd*1.6+.01);L=mix(a,L,1./n);let r=clamp(B.rgb,s1-ss*1.4-.01,s1+ss*1.4+.01);let ro=textureLoad(gA,px,0).a;R=mix(r,R,max(1./n,mix(.16,.07,smoothstep(.05,.35,ro))));}
  textureStore(oD,id.xy,vec4f(L,n));textureStore(oS,id.xy,vec4f(R,S.a));}
`;
export const ATROUS=/*wgsl*/`
@group(0) @binding(0) var<uniform> st:vec4f;@group(0) @binding(1) var iD:texture_2d<f32>;@group(0) @binding(2) var iS:texture_2d<f32>;@group(0) @binding(3) var iG:texture_2d<f32>;@group(0) @binding(4) var iA:texture_2d<f32>;@group(0) @binding(5) var oD:texture_storage_2d<rgba16float,write>;@group(0) @binding(6) var oS:texture_storage_2d<rgba16float,write>;
fn lum(c:vec3f)->f32{return dot(c,vec3f(.25,.65,.10));}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){let hs=textureDimensions(oD);if(any(id.xy>=hs)){return;}let g=textureLoad(iG,id.xy,0);let d0=textureLoad(iD,id.xy,0);let s0=textureLoad(iS,id.xy,0);if(g.w<0.){textureStore(oD,id.xy,d0);textureStore(oS,id.xy,s0);return;}
  let ro=textureLoad(iA,min(id.xy*2u,textureDimensions(iA)-1u),0).a;let stp=i32(st.x);var A=d0.rgb;var wa=1.;var B=s0.rgb;var wb=1.;let l0=lum(d0.rgb);let k0=lum(s0.rgb);let young=1.+6./max(d0.w,1.);let rs=smoothstep(.03,.30,ro);
  for(var y=-2;y<=2;y++){for(var x=-2;x<=2;x++){if(x==0&&y==0){continue;}let c=vec2i(id.xy)+vec2i(x,y)*stp;if(any(c<vec2i(0))||any(c>=vec2i(hs))){continue;}let q=textureLoad(iG,c,0);if(q.w<0.){continue;}let gw=exp(-f32(x*x+y*y)*.35)*pow(max(dot(q.xyz,g.xyz),0.),48.)*exp(-abs(q.w-g.w)/(.012*g.w*f32(stp)+.02));let e=textureLoad(iD,c,0).rgb;let w=gw*exp(-abs(lum(e)-l0)/((l0*.55+.012)*young));A+=e*w;wa+=w;let r=textureLoad(iS,c,0).rgb;let v=gw*rs*exp(-abs(lum(r)-k0)/((k0*.9+.02)*young));B+=r*v;wb+=v;}}
  textureStore(oD,id.xy,vec4f(A/wa,d0.w));textureStore(oS,id.xy,vec4f(B/wb,s0.w));}
`;
// ---------- the air: 160 x 90 columns, 64 slices ----------
export const AIR=COMMON+/*wgsl*/`
@group(1) @binding(0) var<storage,read> PR:array<Probe>;@group(1) @binding(1) var hA:texture_3d<f32>;@group(1) @binding(2) var oA:texture_storage_3d<rgba16float,write>;
`+PROBEREAD+/*wgsl*/`
fn n3(p:vec3f)->f32{let i=floor(p.y);let f=p.y-i;return mix(ns(p.xz+i*17.3),ns(p.xz+(i+1.)*17.3),f*f*(3.-2.*f));}
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){seedAt(id.xy,id.z+11u);let jz=fract(rnd()+F.t.x*.618);let uv=(vec2f(id.xy)+.5)/vec2f(160.,90.);let s=(f32(id.z)+jz)/64.;let dist=130.*s*s+.2;let a=F.ivp*vec4f(uv.x*2.-1.,1.-uv.y*2.,.9,1.);let d=normalize(a.xyz/a.w-F.eye.xyz);let p=F.eye.xyz+d*dist;
  let wind=vec3f(F.t.y*.35,-F.t.y*.12,0.);var den=.0009+.0022*exp(-max(p.y,0.)/5.);let nz=n3((p+wind)*vec3f(.11,.17,.11))*.65+n3((p+wind)*.42)*.35;den*=.35+1.5*nz*nz*2.;for(var i=0;i<3;i++){let c=vec3f(-20.+f32(i)*31.,0.,select(-7.6,7.4,i==1));let q=p-c-vec3f(p.y*.12,0.,0.);let r=.35+p.y*.22;den+=.35*exp(-dot(q.xz,q.xz)/(r*r))*exp(-p.y*.42)*smoothstep(.25,.8,n3(vec3f(q.x*1.7,p.y*1.1-F.t.y*1.9,q.z*1.7+f32(i)*9.)));}
  var L=field(p,vec3f(0.,.001,0.)).g*1.15;
  {let v=F.spot.xyz-p;let d2=dot(v,v);let w=v/sqrt(d2);let f=smoothstep(.985,.9945,dot(-w,F.sdir.xyz));if(f>0.){let h=trace(p,w,sqrt(d2)-.5,true);if(h.t>=sqrt(d2)-.51){L+=vec3f(.86,.95,1.)*F.spot.w*f/d2*.05;}}}
  let nc=i32(F.opt.w);for(var i=0;i<nc;i++){let c=F.cars[i];let v=vec3f(c.a.x+c.a.z*c.b.w,.55,c.a.y)-p;let d2=dot(v,v)+.3;let w=v/sqrt(d2);L+=vec3f(1.,.80,.55)*1.5*pow(max(-w.x*c.a.z,0.),18.)/d2;}
  if(F.boom.w>.001){let v=F.boom.xyz-p;L+=vec3f(1.,.42,.12)*F.boom.w/(dot(v,v)+2.)*.10;}
  var o=vec4f(L*den,den);let c=F.pvp*vec4f(p,1.);let q=c.xy/c.w*vec2f(.5,-.5)+.5;let pd=length(p-F.peye.xyz);let ps=sqrt(max(pd-.2,0.)/130.);if(F.opt.z<.5&&c.w>0.&&all(q>vec2f(0.))&&all(q<vec2f(1.))&&ps<1.){o=mix(textureSampleLevel(hA,sC,vec3f(q,ps),0.),o,select(.08,.35,F.boom.w>.02));}textureStore(oA,id,o);}
`;
export const AIRSUM=/*wgsl*/`
@group(0) @binding(0) var i:texture_3d<f32>;@group(0) @binding(1) var o:texture_storage_3d<rgba16float,write>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){var T=1.;var L=vec3f(0.);for(var k=0u;k<64u;k++){let a=f32(k)/64.;let b=f32(k+1u)/64.;let dz=130.*(b*b-a*a);let s=textureLoad(i,vec3u(id.xy,k),0);let e=exp(-s.a*dz);L+=T*s.rgb/max(s.a,1e-5)*(1.-e);T*=e;textureStore(o,vec3u(id.xy,k),vec4f(L,T));}}
`;
const TRI=/*wgsl*/`@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32((i<<1u)&2u)*2.-1.,f32(i&2u)*2.-1.,0.,1.);}
`;
export const COMPOSE=COMMON+GB+TRI+/*wgsl*/`
@group(1) @binding(0) var<storage,read> PR:array<Probe>;@group(1) @binding(6) var iD:texture_2d<f32>;@group(1) @binding(7) var iS:texture_2d<f32>;@group(1) @binding(8) var iG:texture_2d<f32>;@group(1) @binding(9) var tAir:texture_3d<f32>;
`+PROBEREAD+/*wgsl*/`
fn n3(p:vec3f)->f32{let i=floor(p.y);let f=p.y-i;return mix(ns(p.xz+i*17.3),ns(p.xz+(i+1.)*17.3),f*f*(3.-2.*f));}
fn fire(o:vec3f,d:vec3f,tm:f32)->vec4f{let age=F.sdir.w;if(age>5.){return vec4f(0.,0.,0.,1.);}let c=F.boom.xyz+vec3f(0.,age*1.6,0.);let R=1.2+6.2*(1.-exp(-age*2.6))+age*.5;let q=o-c;let b=dot(q,d);let h=b*b-dot(q,q)+R*R;if(h<0.){return vec4f(0.,0.,0.,1.);}let t0=max(-b-sqrt(h),0.);let t1=min(-b+sqrt(h),tm);if(t1<=t0){return vec4f(0.,0.,0.,1.);}var T=1.;var L=vec3f(0.);let dt=(t1-t0)/26.;var t=t0+dt*rnd();
  for(var i=0;i<26;i++){let p=o+d*t-c;let r=length(p)/R;let w=p*.42+vec3f(0.,-age*1.4,0.);let n=n3(w)*.5+n3(w*2.1+4.)*.28+n3(w*4.4)*.16+n3(w*9.)*.08;let e=clamp((.80-r+(n-.5)*3.1)*2.2,0.,1.);if(e>0.){let heat=clamp((n*2.3-.86+.75*(1.-r))*exp(-age*.85)*1.35,0.,1.);let dn=e*1.1;let a=exp(-dn*dt);let hot=vec3f(1.,.34,.055)*pow(heat,2.2)*5.+vec3f(1.,.72,.34)*pow(heat,6.)*9.;let amb=vec3f(.015,.013,.013)+vec3f(.10,.035,.01)*exp(-age);L+=T*(1.-a)*(hot+amb);T*=a;}t+=dt;}
  return vec4f(L,T);}
@fragment fn fs(@builtin(position) at:vec4f)->@location(0) vec4f{let px=vec2u(at.xy);seedAt(px,9u);let z=textureLoad(gD,px,0);let far=world(at.xy,.9);let dir=normalize(far-F.eye.xyz);var C:vec3f;var dist=400.;
  if(z>=1.){C=city(dir);}else{let p=world(at.xy,z);dist=length(p-F.eye.xyz);let A=textureLoad(gA,px,0);let al=A.rgb*A.rgb;let N4=textureLoad(gN,px,0);let n=normalize(N4.xyz);let hs=vec2i(textureDimensions(iD));let q=at.xy*.5-.5;let b=vec2i(floor(q));let fr=fract(q);var D=vec3f(0.);var S=vec3f(0.);var w=0.;
    for(var i=0;i<4;i++){let c=clamp(b+vec2i(i&1,i>>1),vec2i(0),hs-1);let g=textureLoad(iG,c,0);if(g.w<0.){continue;}let t=mix(1.-fr,fr,vec2f(f32(i&1),f32(i>>1)));let k=(t.x*t.y+.002)*(pow(max(dot(g.xyz,n),0.),24.)+1e-3)*exp(-abs(g.w-dist)/(.01*dist+.02))+1e-6;D+=textureLoad(iD,c,0).rgb*k;S+=textureLoad(iS,c,0).rgb*k;w+=k;}D/=max(w,1e-6);S/=max(w,1e-6);
    let v=-dir;let nv=clamp(dot(n,v),0.02,1.);let ro=A.a;let f0=mix(vec3f(.04),al,N4.a);let c1=vec4f(-1.,-.0275,-.572,.022);let c2=vec4f(1.,.0425,1.04,-.04);let r=ro*c1+c2;let a4=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;let ab=vec2f(-1.04,1.04)*a4+r.zw;C=textureLoad(gE,px,0).rgb+al*(1.-N4.a)*(D+field(p,n).a)+S*(f0*ab.x+ab.y);}
  let s=sqrt(clamp((dist-.2)/130.,0.,1.));let j=(vec2f(rnd(),rnd())-.5)/vec2f(160.,90.);let air=textureSampleLevel(tAir,sC,vec3f(at.xy*F.res.xy+j,s-.5/64.),0.);C=C*air.a+air.rgb;
  let f=fire(F.eye.xyz,dir,dist);C=C*f.a+f.rgb;return vec4f(C,1.);}
`;
export const TAA=TRI+/*wgsl*/`
@group(0) @binding(0) var c:texture_2d<f32>;@group(0) @binding(1) var h:texture_2d<f32>;@group(0) @binding(2) var v:texture_2d<f32>;@group(0) @binding(3) var s:sampler;@group(0) @binding(4) var<uniform> k:vec4f;@group(0) @binding(5) var gD:texture_depth_2d;
fn tm(x:vec3f)->vec3f{return x/(1.+max(x.r,max(x.g,x.b)));}fn it(x:vec3f)->vec3f{return x/max(1.-max(x.r,max(x.g,x.b)),1e-3);}
@fragment fn fs(@builtin(position) at:vec4f)->@location(0) vec4f{let sz=vec2f(textureDimensions(c));let p=vec2i(at.xy);let o=tm(textureLoad(c,p,0).rgb);var a=o;var b=o;var bz=1.;var bp=p;for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let q=clamp(p+vec2i(x,y),vec2i(0),vec2i(sz)-1);let e=tm(textureLoad(c,q,0).rgb);a=min(a,e);b=max(b,e);let z=textureLoad(gD,q,0);if(z<bz){bz=z;bp=q;}}}
  let m=textureLoad(v,bp,0).xy;let u=at.xy/sz-m;if(any(u<vec2f(0.))||any(u>vec2f(1.))||k.x>.5){return vec4f(it(o),1.);}let e=clamp(tm(textureSampleLevel(h,s,u,0.).rgb),a,b);return vec4f(it(mix(e,o,mix(.10,.22,clamp(length(m*sz)*.08,0.,1.)))),1.);}
`;
export const DOWN=TRI+/*wgsl*/`
@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var<uniform> k:vec4f;
@fragment fn fs(@builtin(position) at:vec4f)->@location(0) vec4f{let d=1./vec2f(textureDimensions(t));let u=at.xy*2.*d;var c=vec3f(0.);for(var i=0;i<4;i++){let e=textureSampleLevel(t,s,u+(vec2f(f32(i&1),f32(i>>1))*2.-1.)*d,0.).rgb;c+=min(e,vec3f(40.));}return vec4f(c*.25,1.);}
`;
export const UP=TRI+/*wgsl*/`
@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var<uniform> k:vec4f;
@fragment fn fs(@builtin(position) at:vec4f)->@location(0) vec4f{let d=1./vec2f(textureDimensions(t));let u=at.xy*.5*d;var c=vec3f(0.);for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){c+=textureSampleLevel(t,s,u+vec2f(f32(x),f32(y))*d,0.).rgb*f32((2-abs(x))*(2-abs(y)))/16.;}}return vec4f(c*k.x,1.);}
`;
// the eye: how bright the picture is, slowly
export const METER=/*wgsl*/`
@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var<storage,read_write> e:array<f32>;@group(0) @binding(2) var<uniform> k:vec4f;
@compute @workgroup_size(1) fn main(){let s=vec2f(textureDimensions(t));var a=0.;for(var y=0;y<16;y++){for(var x=0;x<28;x++){let c=textureLoad(t,vec2i((vec2f(f32(x),f32(y))+.5)/vec2f(28.,16.)*s),0).rgb;a+=log2(max(dot(c,vec3f(.25,.65,.1)),.0015));}}a/=448.;let g=clamp(exp2((-4.15-a)*.62),.35,5.);e[0]=select(mix(e[0],g,1.-exp(-k.x*1.4)),g,k.y>.5||e[0]<=0.);}
`;
// ---------- film: lens, negative, print ----------
export const FILM=TRI+/*wgsl*/`
@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var<uniform> k:vec4f;@group(0) @binding(3) var b1:texture_2d<f32>;@group(0) @binding(4) var b2:texture_2d<f32>;@group(0) @binding(5) var<storage,read> e:array<f32>;
fn h(p:vec2f)->f32{var q=fract(p*vec2f(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
// density of each layer against the light it got: a toe that keeps the dark, a straight run, a long shoulder. Layers stain each other, so a strong red goes to orange and then to white
fn curve(x:vec3f)->vec3f{let l=log2(max(x,vec3f(1e-5))/.18);return 1./(1.+exp(-(l*vec3f(1.00,1.04,1.02)+vec3f(-.02,-.08,-.14))));}
@fragment fn fs(@builtin(position) at:vec4f)->@location(0) vec4f{let sz=vec2f(textureDimensions(t));let u=at.xy/sz;let px=1./sz;let c0=textureSampleLevel(t,s,u,0.).rgb;let cr=(textureSampleLevel(t,s,u+vec2f(px.x,0.),0.).rgb+textureSampleLevel(t,s,u-vec2f(px.x,0.),0.).rgb+textureSampleLevel(t,s,u+vec2f(0.,px.y),0.).rgb+textureSampleLevel(t,s,u-vec2f(0.,px.y),0.).rgb)*.25;
  var c=max(c0+(c0-cr)*.35*exp(-dot(c0,vec3f(.4))),min(c0,cr)*.9);let g=e[0]*k.z;let near=textureSampleLevel(b1,s,u,0.).rgb;let wide=textureSampleLevel(b2,s,u,0.).rgb;c=c*.93+near*.050+wide*.032;c+=vec3f(1.,.20,.05)*max(dot(near,vec3f(.4,.4,.1))-.10,0.)*.10;let v=(u-.5)*vec2f(1.15,1.);c*=g*(1.-.55*dot(v,v)*1.4);
  c=mat3x3f(.92,.05,.03,.05,.90,.05,.03,.05,.92)*c;var d=curve(c*1.35);let l=dot(d,vec3f(.3,.6,.1));d=pow(d,vec3f(1.62));d=mix(vec3f(dot(d,vec3f(.3,.6,.1))),d,1.30);d*=mix(vec3f(.90,.97,1.12),vec3f(1.04,1.,.94),smoothstep(.03,.40,l));d=d+vec3f(.0016,.0022,.0036);
  let r=h(at.xy*.731+k.x*1.37)+h(at.xy*.391+k.x*2.11)-1.;var o=pow(clamp(d,vec3f(0.),vec3f(1.)),vec3f(1./2.2));o+=r*.035*(.35+1.6*l*(1.-l));return vec4f(o,1.);}
`;
