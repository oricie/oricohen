# python3 tools/bake-smoke.py -> assets/smoke.webp
# A real 3D fluid run (buoyant fireball, vorticity confinement, pressure projection) ray-marched to an 8x8 flipbook.
# Six grey atlases in one image: density, heat / light from right, left / top, bottom. fx.js relights it per particle.
import numpy as np,sys
from scipy.ndimage import map_coordinates as mc,zoom,gaussian_filter as gf
from PIL import Image
rng=np.random.default_rng(3);N=80;Q=144;F=64;SUB=2
z,y,x=np.meshgrid(*[np.arange(N)]*3,indexing='ij');G=np.stack([z,y,x]).astype(np.float32)   # y index grows upward
def noise(n,s,seed):
    r=np.random.default_rng(seed);a=np.zeros((n,)*3,np.float32)
    for o,w in((s,1),(s*2,.5),(s*4,.25),(s*8,.12)):
        k=min(o,n);b=r.standard_normal((k,)*3).astype(np.float32);a+=w*zoom(b,n/k,order=1 if k>n//2 else 3,mode='grid-wrap')[:n,:n,:n]
    return a
k=np.fft.fftfreq(N)*2*np.pi;kz,ky,kx=np.meshgrid(k,k,np.fft.rfftfreq(N)*2*np.pi,indexing='ij');K2=kx**2+ky**2+kz**2;K2[0,0,0]=1
def project(u,div=None):
    f=[np.fft.rfftn(c) for c in u];d=1j*(kz*f[0]+ky*f[1]+kx*f[2])
    if div is not None:d=d-np.fft.rfftn(div)
    p=-d/K2;return np.stack([np.fft.irfftn(f[i]-1j*q*p,s=(N,)*3) for i,q in enumerate((kz,ky,kx))]).astype(np.float32)
def adv(a,u,dt):return mc(a,G-u*dt,order=1,mode='constant',cval=0.)
c=N/2;den=np.zeros((N,)*3,np.float32);heat=den.copy();u=np.zeros((3,)+(N,)*3,np.float32);n1=noise(N,4,1)
# fuel: a cluster of uneven lobes near the lower centre
for i in range(14):
    p=np.array([c,N*.47,c])+rng.normal(0,1,3)*np.array([5.4,4.6,5.4]);r=rng.uniform(3.0,5.0);d=np.sqrt(((G-p[:,None,None,None])**2).sum(0))+n1*1.6
    b=np.clip((r-d)/2.5,0,1);den=np.maximum(den,b);heat=np.maximum(heat,b)
uvw=G.copy();frames=[]
curl=project(np.stack([noise(N,5,10+i) for i in range(3)])*1.0)
for s in range(F*SUB):
    t=s/(F*SUB);dt=1.
    div=heat*np.exp(-t*20)*.40
    u[1]+=(heat*.05)*dt;u+=curl*(.055*np.exp(-t*7)+.0035)*(den>.02)
    # vorticity confinement keeps the rolls crisp
    g=lambda a,ax:np.gradient(a,axis=ax);w=np.stack([g(u[1],2)-g(u[2],1),g(u[2],0)-g(u[0],2),g(u[0],1)-g(u[1],0)]);m=np.sqrt((w**2).sum(0));e=np.stack(np.gradient(m));e/=np.sqrt((e**2).sum(0))+1e-4
    u+=.34*np.stack([e[1]*w[2]-e[2]*w[1],e[2]*w[0]-e[0]*w[2],e[0]*w[1]-e[1]*w[0]])[[0,1,2]]*-1.
    u=project(u,div);u*=.972;q=den.sum()+1e-3
    for a_ in range(3):u[a_]-=(u[a_]*den).sum()/q+(((G[a_]*den).sum()/q)-c)*.02      # stay centred in the tile
    v=u.copy();u=np.stack([adv(q,v,dt) for q in u]);den=adv(den,v,dt);heat=adv(heat,v,dt);uvw=np.stack([mc(q,G-v*dt,order=1,mode='nearest') for q in uvw])
    heat=np.maximum(heat*(1-.010)-.0045*(1-heat*.6),0);den=np.maximum(den*.9992,0)
    if s%SUB==0:frames.append((den.astype(np.float16),heat.astype(np.float16),uvw.astype(np.float16)))
    if s%16==0:print(s,float(den.max()),float(np.abs(u).max()),flush=True)
D=noise(N*2,10,77);D/=D.std()
M=112;gr=np.stack(np.meshgrid(*[np.linspace(1,N-2,M)]*3,indexing='ij')).astype(np.float32)
A=[np.zeros((Q*8,Q*8),np.float32) for _ in range(6)]
for i,(d,h,w) in enumerate(frames):
    S=lambda a:mc(a.astype(np.float32),gr,order=1);W=[mc(q.astype(np.float32),gr,order=1)*2 for q in w];nz=mc(D,W,order=1,mode='wrap')
    d=S(d);h=S(h);t=i/F;d=np.clip(d*(1.3+2.2*t)-(.10+.26*t)*np.clip(.75-nz*.8,0,2)*(1-np.clip(d,0,1)*.6),0,1);h=np.clip(h*1.5*(1+.25*nz)-.04,0,1.5)*(d>.01)
    d=d*np.clip(1-((np.abs(gr-N/2)/(N/2)).max(0)-.8)/.18,0,1)                        # never touch the tile edge
    sig=d*.30*(1-.55*t);T=np.exp(-np.cumsum(sig,0));a=sig*np.concatenate([np.ones((1,M,M)),T[:-1]]) # camera looks along +z index
    L=lambda ax,rev:np.exp(-.55*(np.flip(np.cumsum(np.flip(sig,ax),ax),ax) if rev else np.cumsum(sig,ax)))
    al=1-T[-1];nrm=np.maximum(a.sum(0),1e-4);out=[al,(a*h).sum(0)/nrm,(a*L(2,True)).sum(0)/nrm,(a*L(2,False)).sum(0)/nrm,(a*L(1,True)).sum(0)/nrm,(a*L(1,False)).sum(0)/nrm]
    for k_,o in enumerate(out):
        if k_:  # bleed colour outward so filtering never picks up the empty background
            wt=gf(al,3)+1e-4;m_=np.clip(al/.2,0,1);o=o*m_+gf(o*al,3)/wt*(1-m_)
        im=zoom(o,Q/M,order=1)[::-1];A[k_][i//8*Q:i//8*Q+Q,i%8*Q:i%8*Q+Q]=im
img=np.block([[A[0],A[1]],[A[2],A[3]],[A[4],A[5]]]);Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8)).convert('RGB').save('assets/smoke.webp',quality=int(sys.argv[1]) if len(sys.argv)>1 else 78,method=6)
import os;print(img.shape,os.path.getsize('assets/smoke.webp')//1024,'KB')
