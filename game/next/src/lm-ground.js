// Where the ground has a hole: water and the sunken expressway. One texture of signed distances that the fabric's ground shader asks (L.hole.glsl: bool holed(vec2 xz)).
import * as T from 'three';
export const HB=1800,HN=2048;const RANGE=8;
export class HoleMap{constructor(){this.d=new Uint8Array(HN*HN*2);this.f=[new Float32Array(HN*HN).fill(-RANGE),new Float32Array(HN*HN).fill(-RANGE)];}
  // polygon [x,z,...] into channel 0
  poly(p){const n=p.length/2,f=this.f[0],S=HN/(2*HB),inside=new Set();const D=new Map();for(let i=0,j=n-1;i<n;j=i++)this.band(p[j*2],p[j*2+1],p[i*2],p[i*2+1],0,(k,d)=>{const o=D.get(k);if(o===undefined||d<o)D.set(k,d);});
    let z0=1e9,z1=-1e9;for(let i=1;i<p.length;i+=2){z0=Math.min(z0,p[i]);z1=Math.max(z1,p[i]);}const X=[];for(let r=Math.max(0,Math.ceil((z0+HB)*S-.5));r<HN;r++){const z=(r+.5)/S-HB;if(z>z1)break;X.length=0;for(let i=0,k=n-1;i<n;k=i++){const a=p[i*2+1],c=p[k*2+1];if(a>z!==c>z)X.push(p[i*2]+(z-a)/(c-a)*(p[k*2]-p[i*2]));}X.sort((a,b)=>a-b);for(let q=0;q+1<X.length;q+=2)for(let c=Math.max(0,Math.ceil((X[q]+HB)*S-.5));c<HN&&(c+.5)/S-HB<=X[q+1];c++){const k=r*HN+c,d=D.get(k);f[k]=Math.max(f[k],d===undefined?RANGE:d);D.delete(k);}}
    for(const [k,d] of D)f[k]=Math.max(f[k],-d);}
  band(ax,az,bx,bz,h,cb){const S=HN/(2*HB),R=RANGE+h,dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1;const c0=Math.max(0,Math.floor((Math.min(ax,bx)-R+HB)*S)),c1=Math.min(HN-1,Math.ceil((Math.max(ax,bx)+R+HB)*S)),r0=Math.max(0,Math.floor((Math.min(az,bz)-R+HB)*S)),r1=Math.min(HN-1,Math.ceil((Math.max(az,bz)+R+HB)*S));for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const x=(c+.5)/S-HB,z=(r+.5)/S-HB,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<R)cb(r*HN+c,d);}}
  strip(ax,az,bx,bz,h){const f=this.f[1];this.band(ax,az,bx,bz,h,(k,d)=>{f[k]=Math.max(f[k],Math.min(RANGE,h-d));});}
  // distance to the shore in metres, positive on the water
  water(x,z){const S=HN/(2*HB),c=Math.floor((x+HB)*S),r=Math.floor((z+HB)*S);return c<0||r<0||c>=HN||r>=HN?-RANGE:this.f[0][r*HN+c];}
  cut(x,z){const S=HN/(2*HB),c=Math.floor((x+HB)*S),r=Math.floor((z+HB)*S);return c<0||r<0||c>=HN||r>=HN?-RANGE:this.f[1][r*HN+c];}
  finish(){const d=this.d;for(let i=0;i<HN*HN;i++){d[i*2]=Math.round((this.f[0][i]/RANGE*.5+.5)*255);d[i*2+1]=Math.round((this.f[1][i]/RANGE*.5+.5)*255);}const t=this.tex=new T.DataTexture(d,HN,HN,T.RGFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;this.uniform={value:t};
    this.glsl=`bool holed(vec2 p){vec2 h=texture2D(uHole,p/${(2*HB).toFixed(1)}+.5).rg;return max(h.x,h.y)>.5&&max(abs(p.x),abs(p.y))<${HB.toFixed(1)};}\n`;return this;}
}
