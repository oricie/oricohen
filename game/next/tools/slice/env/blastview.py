import sys,numpy as np
from PIL import Image
o=np.load(sys.argv[1]).astype(np.float32)/255;Q=o.shape[1]//8;L=[]
for n in(1,4,8,12,17,23,30,38,47,58):
    y,x=divmod(n,8);p=o[:,y*Q:y*Q+Q,x*Q:x*Q+Q];un=lambda a:a*a/(1-np.minimum(a*a,.985));f=un(p[1])[...,None];gl=un(p[6])[...,None];d=p[0][...,None]
    fire=np.array([1.,.30,.05])*f*3.2+np.array([1,.62,.22])*np.clip(f-.6,0,None)*3+np.array([1.,.9,.7])*np.clip(f-2,0,None)*3
    smoke=np.array([.055,.05,.047])*(p[2]*.5+p[3]*1.+p[4]*.6+p[5]*.8)[...,None]+np.array([1.,.26,.06])*gl*.35;c=fire+smoke*d+np.array([.03,.035,.05])*(1-d);c=c*1.1;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);L.append((np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8))
h=[np.hstack(L[i:i+5]) for i in(0,5)];Image.fromarray(np.vstack(h)).save(sys.argv[2])
