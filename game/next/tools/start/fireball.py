# The cover's fuel fire ball as a real gas (the solver of tools/slice/blast.py, without numba and scipy, larger): soot and heat on a grid, as OpenVDB for cover.py.
#   python tools/start/fireball.py <workdir> [grid=176] [times .5,.9,1.3,1.8]
import sys,os,time,ctypes,subprocess,numpy as np
W=sys.argv[1];N=int(sys.argv[2]) if len(sys.argv)>2 else 176;TS=[float(v) for v in(sys.argv[3] if len(sys.argv)>3 else '.5,.9,1.3,1.8').split(',')];E=np.float32
SRC=r'''
#include <math.h>
#include <stddef.h>
#define I(i,j,k) (((size_t)(i)*n+(j))*n+(k))
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
void adv(const float*a,const float*u,float dt,float*o,float*lo,float*hi,int n){size_t M=(size_t)n*n*n;
#pragma omp parallel for
 for(int i=0;i<n;i++)for(int j=0;j<n;j++)for(int k=0;k<n;k++){size_t c=I(i,j,k);float x=cl(i-dt*u[c],0,n-1.001f),y=cl(j-dt*u[M+c],0,n-1.001f),z=cl(k-dt*u[2*M+c],0,n-1.001f);int p=x,q=y,r=z;x-=p;y-=q;z-=r;
  float v[8];for(int e=0;e<8;e++)v[e]=a[I(p+(e&1),q+((e>>1)&1),r+(e>>2))];float l=v[0],h=v[0];for(int e=1;e<8;e++){if(v[e]<l)l=v[e];if(v[e]>h)h=v[e];}
  o[c]=((v[0]*(1-x)+v[1]*x)*(1-y)+(v[2]*(1-x)+v[3]*x)*y)*(1-z)+((v[4]*(1-x)+v[5]*x)*(1-y)+(v[6]*(1-x)+v[7]*x)*y)*z;lo[c]=l;hi[c]=h;}}
void conf(const float*u,const float*act,float f,float*w,float*m,float*o,int n){size_t M=(size_t)n*n*n,s[3]={(size_t)n*n,(size_t)n,1};
#pragma omp parallel for
 for(int i=1;i<n-1;i++)for(int j=1;j<n-1;j++)for(int k=1;k<n-1;k++){size_t c=I(i,j,k);
#define D(q,a) (.5f*(u[q*M+c+s[a]]-u[q*M+c-s[a]]))
  float x=D(2,1)-D(1,2),y=D(0,2)-D(2,0),z=D(1,0)-D(0,1);w[c]=x;w[M+c]=y;w[2*M+c]=z;m[c]=sqrtf(x*x+y*y+z*z);}
#pragma omp parallel for
 for(int i=2;i<n-2;i++)for(int j=2;j<n-2;j++)for(int k=2;k<n-2;k++){size_t c=I(i,j,k);float g[3],l=1e-5f;for(int a=0;a<3;a++){g[a]=.5f*(m[c+s[a]]-m[c-s[a]]);l+=g[a]*g[a];}l=f*act[c]/sqrtf(l);
  float x=w[c],y=w[M+c],z=w[2*M+c];o[c]+=l*(g[1]*z-g[2]*y);o[M+c]+=l*(g[2]*x-g[0]*z);o[2*M+c]+=l*(g[0]*y-g[1]*x);}}
'''
so=os.path.join(W,'fluid.so');open(W+'/fluid.c','w').write(SRC);subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC','-o',so,W+'/fluid.c','-lm']);C=ctypes.CDLL(so)
P=lambda a:a.ctypes.data_as(ctypes.c_void_p);fl=ctypes.c_float
b1,b2,lo,hi,l2,h2,mm=[np.zeros((N,)*3,E) for _ in range(7)];ww=np.zeros((3,N,N,N),E)
def mac(a,u,dt):
    a=np.ascontiguousarray(a,E);C.adv(P(a),P(u),fl(dt),P(b1),P(lo),P(hi),N);C.adv(P(b1),P(u),fl(-dt),P(b2),P(l2),P(h2),N);return np.clip(b1+.5*(a-b2),lo,hi)
k=np.fft.fftfreq(N)*2*np.pi;kz=np.fft.rfftfreq(N)*2*np.pi
KX,KY,KZ=[q.astype(E) for q in(np.sin(k)[:,None,None],np.sin(k)[None,:,None],np.sin(kz)[None,None,:])];K2=KX**2+KY**2+KZ**2;K2[K2<1e-6]=1e9;G2=((k**2)[:,None,None]+(k**2)[None,:,None]+(kz**2)[None,None,:]).astype(E)
rf=lambda a:np.fft.rfftn(a);ir=lambda a:np.fft.irfftn(a,s=(N,)*3,axes=(0,1,2)).astype(E)
gf=lambda a,s:ir(rf(a)*np.exp(-.5*s*s*G2))
def proj(u,div):
    f=[rf(c) for c in u];p=(1j*(KX*f[0]+KY*f[1]+KZ*f[2])-rf(div))/K2;return np.ascontiguousarray(np.stack([ir(f[i]+1j*q*p) for i,q in enumerate((KX,KY,KZ))]))
def zoom(r):
    q=r.shape[0];x=np.arange(N)*q/N;i=x.astype(int);f=(x-i).astype(E);f=f*f*(3-2*f)
    for a in range(3):s=[1,1,1];s[a]=N;w=f.reshape(s);r=np.take(r,i%q,a)*(1-w)+np.take(r,(i+1)%q,a)*w
    return r
def noise(s,seed):
    r=np.random.default_rng(seed);o=np.zeros((N,)*3,E)
    for q,w in((s,1),(s*2,.55),(s*4,.3),(s*8,.16)):o+=w*zoom(r.standard_normal((q,)*3).astype(E))
    return o
rng=np.random.default_rng(11);g=np.stack(np.meshgrid(*[np.arange(N)/N]*3,indexing='ij')).astype(E);GR=.10
fuel=np.zeros((N,)*3,E);n1=noise(6,1)
for i in range(26):
    a,r=rng.uniform(0,6.28),rng.uniform(.02,.125)*(i>0);c=(.5+np.cos(a)*r,.5+np.sin(a)*r,GR+rng.uniform(.02,.15));q=rng.uniform(.022,.05);fuel=np.maximum(fuel,np.clip((q+n1*.020-np.sqrt(sum((g[j]-c[j])**2 for j in range(3))))/.014,0,1))
n2=noise(12,2);heat=fuel*np.clip(.60+.42*n2,.05,1.4);soot=fuel*np.clip(.22-.22*n2,.02,1);d=g-np.array([.5,.5,GR],E)[:,None,None,None];r=np.sqrt((d**2).sum(0))+.03;u=(d/r*fuel*N*1.9+np.stack([noise(9,20+i) for i in range(3)])*fuel*N*1.05).astype(E)
curl=proj(np.stack([noise(9,30+i) for i in range(3)]),fuel*0);floor=g[2]<GR;side=(np.clip((np.minimum(np.minimum(g[0],1-g[0]),np.minimum(g[1],1-g[1]))-.02)/.05,0,1)*np.clip((1-g[2])/.06,0,1)).astype(E)
import bpy;bpy.utils.expose_bundled_modules();import openvdb as V
def save(n):
    gs=[]
    for nm,a in(('density',soot),('heat',np.clip(heat-.16,0,None))):
        q=V.FloatGrid();q.copyFromArray(np.where(a>.004,a,0).astype(E),tolerance=0);q.name=nm;q.gridClass=V.GridClass.FOG_VOLUME;q.transform=V.createLinearTransform(1/N);gs.append(q)
    V.write(f'{W}/ball{n}.vdb',grids=gs)
t=0;t0=time.time();st=0
for n,T in enumerate(TS):
    while t<T-1e-6:
        vm=float(np.percentile(np.abs(u[:,::3,::3,::3]),99.95))+1;dt=min(T-t,2.6/vm,.06);t+=dt;st+=1
        act=np.clip(soot*3,0,1).astype(E);C.conf(P(u),P(act),fl(dt*17),P(ww),P(mm),P(u),N)
        u[2]+=dt*N*(.62*heat-.035*soot);u+=curl*act*dt*N*.8*np.exp(-t*1.1);u*=np.exp(-dt*(.25+1.9*np.exp(-t*2.5)))
        br=np.minimum(fuel,fuel*(1-np.exp(-dt*5.5))+dt*.12);fuel-=br;heat+=br*1.9;soot+=br*1.15
        u*=side;u[2][floor]=0;u=proj(u,br/dt*3.9);u[2][floor]=np.maximum(u[2][floor],0);v=u.copy();u=np.ascontiguousarray(np.stack([mac(c,v,dt) for c in v]));fuel,heat,soot=[mac(c,v,dt) for c in(fuel,heat,soot)]
        heat=(heat/(1+3*np.clip(heat,0,None)**3*dt*1.1)**(1/3)*np.exp(-dt*(.40+6.0*np.clip(1-gf(soot,N/34)*1.15,0,1)))).astype(E);soot=(soot*np.exp(-dt*.10)*side**.05).astype(E);fuel=np.clip(fuel,0,None)
    save(n);soot[soot<0]=0;s=soot>.03;print(n,round(t,2),st,'steps heat',heat.max().round(2),'soot',soot.max().round(2),[(round(float(g[i][s].min()),2),round(float(g[i][s].max()),2)) for i in range(3)],round(time.time()-t0),'s',flush=True)
