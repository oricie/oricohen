// What drives and walks close to the eye: the period models of vehicles.js and the baked people of people.js take over from the plain far shapes of plan.js
// at the same place and the same moment, because both read the same paths. Nothing is allocated per frame.
import * as T from 'three';import {U} from './world.js';import {buildBodies} from './traffic.js';import {PEOPLE,loadPeople} from './people.js';
const fr=x=>x-Math.floor(x),C=(r,g,b)=>new T.Color(r,g,b),WHITE=C(.78,.71,.58),BOX=[C(1.,.86,.62),C(1.,.86,.62),C(.85,.58,.16),C(.62,.12,.06),C(.20,.34,.30)],BLACK=C(.006,.007,.009),TAXI=[[C(.62,.045,.02),C(.62,.045,.02)],[C(.66,.36,.02),C(.66,.36,.02)],[C(.62,.045,.02),C(.70,.62,.48)],[C(.02,.20,.09),C(.66,.42,.02)]],COL=[WHITE,C(.50,.51,.50),C(.26,.28,.29),BLACK,C(.03,.05,.13),C(.16,.02,.02),C(.55,.03,.02),C(.42,.36,.26)];
export class StreetLife{
  static async create(scene,flow,near){const s=new StreetLife();s.B=buildBodies(scene,420,5);s.F=flow;s.near=near;s.P=PEOPLE||await loadPeople(scene);const B=s.B;
    Object.assign(s,{m:new T.Matrix4(),q:new T.Quaternion(),e:new T.Euler(),v:new T.Vector3(),o:new T.Vector3(1,1,1),was:new Int32Array(420).fill(-1),wg:new Int32Array(B.GM).fill(-1),lv:new Uint8Array(420),lg:new Uint8Array(B.GM),n:0,g:0,pn:0,mn:0,mg:0,R:115,Rw:58,O:new Float64Array(5)});
    const H=s.P.H,by=[];H.forEach((h,i)=>{for(let k=0;k<Math.round(h.w*(i<4?2.2:1));k++)by.push(i);});s.by=by;s.col=H.map(h=>h.pal.map(c=>new T.Color(c)));return s;}
  put(k,x,z,yaw,d2,a,b,st,ang,sx,sz,hw,sa){const B=this.B;if(this.n>=B.MAX)return;const i=this.n++,near=d2<(k.L<2.5?900:3400),ge=near?k.gn:k.gf;if(this.was[i]!==ge){B.M.setGeometryIdAt(i,ge);this.was[i]=ge;}
    this.m.compose(this.v.set(x,.02,z),this.q.setFromEuler(this.e.set(0,yaw,0)),this.o);B.M.setMatrixAt(i,this.m);const D=B.D,o=i*16;D[o]=a.r;D[o+1]=a.g;D[o+2]=a.b;D[o+3]=st;D[o+4]=b.r;D[o+5]=b.g;D[o+6]=b.b;D[o+7]=ang;D[o+8]=0;D[o+9]=0;D[o+10]=0;D[o+12]=sx;D[o+13]=sz;D[o+14]=-hw;D[o+15]=sa;
    if(near&&k.gg>=0&&this.g<B.GM){const j=this.g++;if(this.wg[j]!==k.gg){B.GL.setGeometryIdAt(j,k.gg);this.wg[j]=k.gg;}B.GL.setMatrixAt(j,this.m);const G=B.GD;G[j*4]=sx;G[j*4+1]=sz;G[j*4+2]=-hw;G[j*4+3]=sa;}
    if(this.pn<B.PN&&d2<24000){const j=this.pn++;B.p0.setXYZW(j,x,.02,z,yaw);B.p1.setXYZW(j,k.L,k.W,st&8?1:0,st&1);}}
  // which model, in which colours: the same draw of numbers that paints the far shape
  car(y,h,park,x,z,dx,dz,d2,cx,cz,hw,ang){const K=this.B.K,f=fr(h*37.7+y*11.3);let k,a,b;
    if(y>.93){k=f<.30&&hw>5&&!park?K.bus:f<.7?K.truck:K.van;a=k===K.bus?C0:BOX[fr(h*91.3+y*5.1)*5|0];b=k===K.bus?C1:a;}
    else if(y<.018){k=K.police;a=WHITE;b=BLACK;}
    else if(h<.34&&!park){k=K.taxi;[a,b]=TAXI[h<.26?(f<.6?0:f<.8?2:3):1];}
    else{k=h>.76&&h<.86?K.exec:f<.42?K.saloon:f<.58?K.kei:f<.74?K.coupe:f<.88?K.van:K.ktruck;a=b=h<.66?WHITE:h<.76?COL[1+(f*2|0)]:h<.86?BLACK:h<.92?COL[4]:COL[5+(f*3|0)];}
    this.put(k,x,z,Math.atan2(-dx,-dz),d2,a,b,park?0:8|(k===K.taxi&&f<.55?16:0),ang/(k.r||.3),cx,cz,hw,Math.atan2(dx,dz));}
  update(dt,t){this.dt=dt;const w=U.view||U.eye.value,F=this.F,B=this.B,y2=w.y*w.y,on=w.y<150,R=this.R,O=this.O;F.uni.uNear.value=on?R:0;this.n=this.g=this.pn=0;
    if(on){const I=F.IA,D=F.D,N=F.N;for(let j=0;j<F.paths.length;j++){const p=F.paths[j],b=p.b;if(b[0]>w.x+R||b[1]<w.x-R||b[2]>w.z+R||b[3]<w.z-R)continue;
        for(let i=p.i0;i<p.i1;i+=6){const oz=I[i+2],L=I[i+3],v=7.6+fr(j*.61+Math.floor(oz*1.7)*.37)*2.2,s=fr(I[i+1]+t*v/L);F.along(D,N,j,s,O);const x=O[0]-O[3]*oz,z=O[1]+O[2]*oz,d=(x-w.x)**2+(z-w.z)**2;if(d>=R*R||Math.min(s,1-s)*L<2.5||!U.vis(x,z,4))continue;this.car(I[i+4],I[i+5],0,x,z,O[2],O[3],d+y2,O[0],O[1],p.w+3.4,-t*v);}}
      F.each(F.PK,w.x,w.z,R,this.pk||(this.pk=(a,i)=>{const w=U.view||U.eye.value,x=a[i+1],z=a[i+2],d=(x-w.x)**2+(z-w.z)**2;if(d<this.R*this.R&&U.vis(x,z,3))this.car(a[i+4],a[i+5],1,x,z,Math.sin(a[i+3]),Math.cos(a[i+3]),d+w.y*w.y,x,z,7,0);}));
      if(this.near)for(const o of this.near.live.values())for(const q of o.cars||[]){const d=(q[0]-w.x)**2+(q[1]-w.z)**2;if(d<R*R*.7&&U.vis(q[0],q[1],3))this.car(q[3],q[4],1,q[0],q[1],Math.sin(q[2]),Math.cos(q[2]),d+y2,q[0],q[1],4.5,0);}if(this.extra)this.extra(this);}
    const {M,GL,lv,lg}=this.B?{M:B.M,GL:B.GL,lv:this.lv,lg:this.lg}:0;for(let i=0;i<Math.max(this.n,this.mn);i++){const a=i<this.n?1:0;if(a!==lv[i]){M.setVisibleAt(i,!!a);lv[i]=a;}}for(let i=0;i<Math.max(this.g,this.mg);i++){const a=i<this.g?1:0;if(a!==lg[i]){GL.setVisibleAt(i,!!a);lg[i]=a;}}this.mn=this.n;this.mg=this.g;M.visible=this.n>0;GL.visible=this.g>0;B.td.needsUpdate=B.gt.needsUpdate=true;
    this.people(w,t);if(B.p0.array.length){B.pg.instanceCount=this.pn;B.p0.needsUpdate=B.p1.needsUpdate=true;}}
  blob(x,y,z,a){if(this.pn<this.B.PN){this.B.p0.setXYZW(this.pn,x,y,z,a);this.B.p1.setXYZW(this.pn++,.4,.3,0,0);}}
  one(x,y,z,ry,sd,d,clip,t,v){const o=this.hole;if(o&&(x-o.x)**2+(z-o.z)**2<o.r*o.r)return;const P=this.P,k=this.by[fr(sd*91.7)*this.by.length|0],h=P.H[k],c=h.clips[clip],pal=this.col[k];P.put(k,x,y,z,ry,clip,clip==='walk'?t*v/((c[3]||1.25)*c[2])+sd*7:t/c[2]+sd*7,pal.length?pal[fr(sd*53.3)*pal.length|0]:null,.96+fr(sd*17)*.08);if(d<900)this.blob(x,y,z,ry);}
  people(w,t){const F=this.F,P=this.P,W=F.W,O=this.O,R=this.Rw;F.uni.uW.value=R;P.begin();const R2=R*R;
    if(w.y<R){for(let j=0;j<W.R.length;j++){const q=W.R[j],b=q.bb;if(b[0]>w.x+R||b[1]<w.x-R||b[2]>w.z+R||b[3]<w.z-R)continue;for(let i=q.w0;i<q.w1;i+=6){const I=W.I,L=I[i+3],dir=I[i+5]>.5?1:-1,v=.9+I[i+4]*.6,s=fr(I[i+1]+dir*t*v/L);F.along(W.D,W.N,I[i],s,O);const x=O[0]-O[3]*I[i+2],z=O[1]+O[2]*I[i+2],d=(x-w.x)**2+(z-w.z)**2+w.y*w.y;if(d>=R2||Math.min(s,1-s)*L<.8||!U.vis(x,z,1.5))continue;this.one(x,0,z,Math.atan2(O[2]*dir,O[3]*dir),I[i+5],d,'walk',t,v);}}}
    F.each(F.SP,w.x,w.z,R,this.sp||(this.sp=(a,i)=>{const w=U.view||U.eye.value,x=a[i+1],z=a[i+2],y=a[i+4],d=(x-w.x)**2+(z-w.z)**2+(y-w.y)**2,s=a[i+5];if(d<this.Rw*this.Rw&&U.vis(x,z,1.5))this.one(x,y,z,a[i+3],s,d,s<.5?'talk':s<.8?'idle':'look',U.time.value,0);}));
    const n=P.count();P.crowdDone(!this.dt);this.Rw+=(n>330?-1:n<250&&R<74?.5:0)*(window.__shot?4:1);if(this.Rw<14)this.Rw=14;}
}
const C0=C(.86,.72,.46),C1=C(.45,.03,.02);
