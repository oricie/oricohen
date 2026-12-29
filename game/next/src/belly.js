// The eye under the belly: when the helicopter comes over someone who is to be picked up, the picture looks straight down past the hook, nose up.
// The cross is the place right under the hook, the ring is the person. Cross in ring = above him. Same night-sight language as scope.js; one small canvas, no filter.
import * as T from 'three';
const GR='104,255,164',AM='255,178,66',v=new T.Vector3(),f=new T.Vector3(),r=new T.Vector3();
export function createBelly({S,hud}){
  const c=document.createElement('canvas'),g=c.getContext('2d');c.id='dn';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none';hud.prepend(c);let on=false,fov=50,old=55;
  const shut=cam=>{if(!on)return;on=false;c.style.display='none';document.body.classList.remove('dn');cam.fov=old;cam.updateProjectionMatrix();};
  return{get on(){return on;},
    // q = {c: where he stands, d, alt, t: what is wrong, f: how far the job is, ok, n: name}
    view(cam,dt,q){const lim=q?Math.min(16.5,5+.75*q.alt):0;if(!q||q.alt<2.5||q.d>lim+(on?4:0)){shut(cam);return false;}
      const alt=Math.max(3,q.alt-1.4),want=Math.min(88,Math.max(20,2*Math.atan(Math.max(4.6,q.d*1.3+3)/alt)*57.3,q.f>.4?74:0));if(!on){on=true;old=cam.fov;fov=want;c.style.display='block';document.body.classList.add('dn');}
      fov+=(want-fov)*Math.min(1,dt*3);f.set(-Math.sin(S.yaw),0,-Math.cos(S.yaw));r.set(-f.z,0,f.x);cam.position.copy(S.p).addScaledVector(f,-Math.min(2.4,alt*.22));cam.position.y-=1.5;cam.up.copy(f);cam.lookAt(S.p.x,q.c.y,S.p.z);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix();}cam.updateMatrixWorld();
      this.draw(cam,q);return true;},
    draw(cam,q){const D=Math.min(2,devicePixelRatio),W=innerWidth,H=innerHeight;if(c.width!==Math.round(W*D)||c.height!==Math.round(H*D)){c.width=Math.round(W*D);c.height=Math.round(H*D);}g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
      const z=Math.min(W/1440,H/810)*1.15,X=W/2,Y=H/2,col=q.ok?GR:AM;v.set(q.c.x,q.c.y+.9,q.c.z).project(cam);let x=(v.x*.5+.5)*W,y=(.5-v.y*.5)*H;
      const ink=(w,k,a=1)=>{g.lineWidth=w*3.4;g.strokeStyle=`rgba(0,14,7,${a*.5})`;g.stroke();g.lineWidth=w;g.strokeStyle=`rgba(${k},${a})`;g.stroke();},tx=(s,a,b,h,k,al='center')=>{g.font='700 '+h*z+'px "Barlow Semi Condensed","Arial Narrow",sans-serif';g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=4*z;g.strokeStyle='rgba(0,12,6,.9)';g.strokeText(s,a,b);g.fillStyle=`rgb(${k})`;g.fillText(s,a,b);};
      // the frame of the sight
      const R=Math.min(W*.4,H*.36),l=30*z;{const q=g.createRadialGradient(X,Y,R*1.05,X,Y,R*2.1);q.addColorStop(0,'rgba(0,8,4,0)');q.addColorStop(.35,'rgba(0,8,4,.62)');q.addColorStop(1,'rgba(0,8,4,.9)');g.fillStyle=q;g.fillRect(0,0,W,H);}   // walls and signs beside the shaft step back
      for(const i of[-1,1])for(const j of[-1,1]){g.beginPath();g.moveTo(X+i*R,Y+j*(R-l));g.lineTo(X+i*R,Y+j*R);g.lineTo(X+i*(R-l),Y+j*R);ink(2.5*z,GR,.9);}
      // the hook: a cross that stays in the middle, and round it how far the lift is
      const a=13*z,b=34*z;g.beginPath();for(const [i,j] of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(X+i*a,Y+j*a);g.lineTo(X+i*b,Y+j*b);}ink(3*z,col);if(q.f>.01){g.beginPath();g.arc(X,Y,50*z,-Math.PI/2,-Math.PI/2+Math.PI*2*q.f);ink(6*z,GR);}
      // the person: a ring, and while it is not under the hook an arrow that says which way to fly
      const up=q.f>.42,m=R*.92,o=Math.max(Math.abs(x-X),Math.abs(y-Y));if(o>m){x=X+(x-X)*m/o;y=Y+(y-Y)*m/o;}if(!up){g.beginPath();g.arc(x,y,25*z,0,7);ink(3*z,col);tx(q.n,x,y-41*z,20,col);}
      const L=Math.hypot(x-X,y-Y);if(!up&&q.d>2.5&&L>95*z){const ux=(x-X)/L,uy=(y-Y)/L,e=L-34*z;g.beginPath();g.moveTo(X+ux*46*z,Y+uy*46*z);g.lineTo(X+ux*e,Y+uy*e);g.moveTo(X+ux*(e-15*z)-uy*11*z,Y+uy*(e-15*z)+ux*11*z);g.lineTo(X+ux*e,Y+uy*e);g.lineTo(X+ux*(e-15*z)+uy*11*z,Y+uy*(e-15*z)-ux*11*z);ink(3.5*z,AM);}
      tx(q.ok?up?q.n+' IS COMING UP':'ABOVE '+q.n+' - HOLD':q.t,X,Y+R-26*z,30,col);tx(Math.round(q.alt)+' M UP',X-R+16*z,Y+R-26*z,19,GR,'left');tx(Math.round(q.d)+' M OFF',X+R-16*z,Y+R-26*z,19,GR,'right');},
    off(cam){shut(cam);}};}
