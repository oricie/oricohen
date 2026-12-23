# python3 tools/rig-pack.py <workdir>: c.npy, l.npy from rig.py -> assets/rig-c.webp, rig-l.webp
import numpy as np,sys,os
from PIL import Image,ImageFilter
D=sys.argv[1];A=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/assets/'
c=np.clip(np.load(D+'/c.npy').astype(np.float32),0,1);Image.fromarray((np.power(c,1/2.2)*255+.5).astype(np.uint8)).save(A+'rig-c.webp',quality=80,method=6)
l=np.load(D+'/l.npy').astype(np.float32);l=np.clip(l/np.array([1.5,1.5,1.0]),0,1);im=Image.fromarray((np.sqrt(l)*255+.5).astype(np.uint8)).filter(ImageFilter.MedianFilter(3));im.save(A+'rig-l.webp',quality=88,method=6)
for n in('rig-c.webp','rig-l.webp','rig.bin'):print(n,os.path.getsize(A+n)//1024,'KB')
