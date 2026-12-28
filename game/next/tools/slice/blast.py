# A fuel fire ball worked out as a real gas: fuel burns, swells, cools, rises and leaves soot.   python blast.py <workdir> <assets> [grid] [picture]
# (Blender's own fluid solver stops with an error in the bpy module, so the solver is here.)  Film: 8 x 8 pictures; sheets (grey, 2 x 4):
# density, fire | light from the right, left | from above, below | smoke lit by its own fire
import sys,os,time,numpy as np,scipy.fft as sf
from numba import njit,prange
from scipy.ndimage import gaussian_filter as gf,zoom
from PIL import Image
W,A=sys.argv[1:3];N=int(sys.argv[3]) if len(sys.argv)>3 else 128;Q=int(sys.argv[4]) if len(sys.argv)>4 else 256;F=64;E=np.float32;rng=np.random.default_rng(11)
@njit(parallel=True,fastmath=True)
def adv(a,u,dt,o,lo,hi):
    n=a.shape[0]
    for i in prange(n):
        for j in range(n):
            for k in range(n):
                x=i-dt*u[0,i,j,k];y=j-dt*u[1,i,j,k];z=k-dt*u[2,i,j,k];x=min(max(x,0.),n-1.001);y=min(max(y,0.),n-1.001);z=min(max(z,0.),n-1.001);p=int(x);q=int(y);r=int(z);x-=p;y-=q;z-=r
                c0=a[p,q,r];c1=a[p+1,q,r];c2=a[p,q+1,r];c3=a[p+1,q+1,r];c4=a[p,q,r+1];c5=a[p+1,q,r+1];c6=a[p,q+1,r+1];c7=a[p+1,q+1,r+1]
                o[i,j,k]=((c0*(1-x)+c1*x)*(1-y)+(c2*(1-x)+c3*x)*y)*(1-z)+((c4*(1-x)+c5*x)*(1-y)+(c6*(1-x)+c7*x)*y)*z;lo[i,j,k]=min(c0,c1,c2,c3,c4,c5,c6,c7);hi[i,j,k]=max(c0,c1,c2,c3,c4,c5,c6,c7)
b1,b2,lo,hi,l2,h2=[np.zeros((N,)*3,E) for _ in range(6)]
def mac(a,u,dt):                                                                                # there and back again, so that the fine folds survive
    adv(a,u,dt,b1,lo,hi);adv(b1,u,-dt,b2,l2,h2);return np.clip(b1+.5*(a-b2),lo,hi)
k=sf.fftfreq(N)*2*np.pi;KX,KY,KZ=np.meshgrid(k,k,sf.rfftfreq(N)*2*np.pi,indexing='ij');KX,KY,KZ=[np.sin(q).astype(E) for q in(KX,KY,KZ)];K2=KX**2+KY**2+KZ**2;K2[K2<1e-6]=1e9
def proj(u,div):
    f=[sf.rfftn(c,workers=4) for c in u];p=(1j*(KX*f[0]+KY*f[1]+KZ*f[2])-sf.rfftn(div,workers=4))/K2;return np.stack([sf.irfftn(f[i]+1j*q*p,s=(N,)*3,workers=4) for i,q in enumerate((KX,KY,KZ))]).astype(E)
def noise(s,seed):
    r=np.random.default_rng(seed);o=np.zeros((N,)*3,E)
    for q,w in((s,1),(s*2,.55),(s*4,.3),(s*8,.16)):
        if q<=N:o+=w*zoom(r.standard_normal((q,)*3).astype(E),N/q,order=1,mode='grid-wrap')[:N,:N,:N]
    return o
g=np.stack(np.meshgrid(*[np.arange(N)/N]*3,indexing='ij')).astype(E);GR=.10                    # axes: right, away, up; the ground at GR
fuel=np.zeros((N,)*3,E);n1=noise(6,1)
for i in range(26):
    a,r=rng.uniform(0,6.28),rng.uniform(.02,.125)*(i>0);c=(.5+np.cos(a)*r,.5+np.sin(a)*r,GR+rng.uniform(.02,.15));q=rng.uniform(.022,.05);fuel=np.maximum(fuel,np.clip((q+n1*.020-np.sqrt(sum((g[j]-c[j])**2 for j in range(3))))/.014,0,1))
n2=noise(12,2);heat=fuel*np.clip(.60+.42*n2,.05,1.4);soot=fuel*np.clip(.22-.22*n2,.02,1);d=g-np.array([.5,.5,GR],E)[:,None,None,None];r=np.sqrt((d**2).sum(0))+.03;u=d/r*fuel*N*1.9+np.stack([noise(7,20+i) for i in range(3)])*fuel*N*.62
curl=proj(np.stack([noise(9,30+i) for i in range(3)]),fuel*0);floor=g[2]<GR;side=np.clip((np.minimum(np.minimum(g[0],1-g[0]),np.minimum(g[1],1-g[1]))-.02)/.05,0,1)*np.clip((1-g[2])/.06,0,1)
T=4.2*np.linspace(0,1,F)**1.7+.03;t=0;out=np.zeros((7,8*Q,8*Q),np.uint8);t0=time.time()
def film(n):
    # what is drawn: the soot, seen from the side; every light falls along an axis, so the light in the smoke is a running sum
    s=soot;f=np.clip(heat-.16,0,None)*1.1;ex=np.clip(s,0,None)*62/N;cs=np.cumsum(ex,1);view=np.exp(-(cs-ex*.5));w=view*(1-np.exp(-ex));al=1-np.exp(-cs[:,-1]);L=lambda q:(w*q).sum(1)/np.maximum(al,2e-3)
    def sh(a,r):c=np.cumsum(ex,a);c=(c.max(a,keepdims=True)-c) if r else c;return .75*np.exp(-.5*c)+.25*np.exp(-.09*c)
    em=(f**2*view).sum(1)*46/N;gl=gf(f,N/60)*.9+gf(f,N/22)*1.6
    for k,I in enumerate((al,em,L(sh(0,1)),L(sh(0,0)),L(sh(2,1)),L(sh(2,0)),L(gl))):
        I=np.sqrt(I/(1+I)) if k in(1,6) else I;I=np.array(Image.fromarray(np.flipud(I.T).astype(E)).resize((Q,Q),Image.BICUBIC));y,x=divmod(n,8);out[k,y*Q:y*Q+Q,x*Q:x*Q+Q]=np.clip(I,0,1)*255
for n in range(F):
    while t<T[n]-1e-6:
        vm=float(np.percentile(np.abs(u[:,::3,::3,::3]),99.95))+1;dt=min(T[n]-t,2.6/vm,.06);t+=dt
        w=np.stack([np.gradient(u[2],axis=1)-np.gradient(u[1],axis=2),np.gradient(u[0],axis=2)-np.gradient(u[2],axis=0),np.gradient(u[1],axis=0)-np.gradient(u[0],axis=1)]);m=np.sqrt((w**2).sum(0));q=np.stack(np.gradient(m));q/=np.sqrt((q**2).sum(0))+1e-3;act=np.clip(soot*3,0,1)
        u+=dt*7.5*act*np.stack([q[1]*w[2]-q[2]*w[1],q[2]*w[0]-q[0]*w[2],q[0]*w[1]-q[1]*w[0]]).astype(E);u[2]+=dt*N*((.62*heat)-.035*soot);u+=curl*act*dt*N*.55*np.exp(-t*1.1);u*=np.exp(-dt*(.25+1.9*np.exp(-t*2.5)))
        br=np.minimum(fuel,fuel*(1-np.exp(-dt*5.5))+dt*.12);fuel-=br;heat+=br*1.9;soot+=br*1.15
        u*=side;u[2][floor]=0;u=proj(u,br/dt*3.9);u[2][floor]=np.maximum(u[2][floor],0);v=u.copy();u=np.stack([mac(c,v,dt) for c in v]);fuel,heat,soot=[mac(c,v,dt) for c in(fuel,heat,soot)]
        heat=heat/(1+3*heat**3*dt*1.1)**(1/3)*np.exp(-dt*(.35+3.4*np.clip(1-gf(soot,N/30)*1.25,0,1)));soot*=np.exp(-dt*.10)*(side**.05);fuel=np.clip(fuel,0,None)
    film(n)
    if n%9==0:s=soot>.03;print(n,round(t,2),'s heat',heat.max().round(2),'soot',soot.max().round(2),'box',[(round(float(g[i][s].min()),2),round(float(g[i][s].max()),2)) for i in range(3)],round(time.time()-t0),'s',flush=True)
np.save(W+'/blast.npy',out);S=8*Q;im=Image.new('L',(2*S,4*S))
for k in range(7):im.paste(Image.fromarray(out[k]),((k%2)*S,(k//2)*S))
im.save(A+'/blast.webp',quality=72,method=5);print(os.path.getsize(A+'/blast.webp')//1024,'KB')
