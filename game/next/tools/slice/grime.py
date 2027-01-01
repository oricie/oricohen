# Eight runs of dirty water, 128 x 512 each, side by side: what rain leaves under a sill in thirty years.   grime.py out.png
import sys,numpy as np
from PIL import Image
g=np.random.default_rng(7);W,H=128,512;out=[]
for k in range(8):
    a=np.zeros((H,W),np.float32);x=np.arange(W);y=np.arange(H)/H
    for _ in range(26+k*5):
        c=np.clip(g.normal(64,20),8,120);L=g.beta(1.4,2.2);w=g.uniform(.8,4.5);wob=np.cumsum(g.normal(0,.12,H));s=g.uniform(.15,.5)
        a+=np.exp(-((x[None]-c-wob[:,None])/(w*(1+y[:,None]*1.2)))**2)*(s*np.clip(1-y/L,0,1)**.7)[:,None]
    n=np.kron(g.random((64,16)),np.ones((8,8)));a+=.35*np.exp(-y*7)[:,None]*np.exp(-((x-64)/34)**4)[None]*(.6+.6*n);a*=.75+.5*g.random((H,W));a*=np.exp(-((x-64)/50)**8)[None]
    out.append(np.clip(a,0,1))
Image.fromarray((np.concatenate(out,1)*255).astype(np.uint8)).save(sys.argv[1])
