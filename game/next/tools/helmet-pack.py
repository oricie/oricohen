# python3 tools/helmet-pack.py <workdir>: helmet.png -> assets/helmet.webp, out of focus, premultiplied so that its edges stay dark
import sys,os,numpy as np
from PIL import Image,ImageFilter
a=np.asarray(Image.open(sys.argv[1]+'/helmet.png')).astype(np.float32)/255;a[...,:3]*=a[...,3:]
b=[np.asarray(Image.fromarray((np.clip(a[...,i],0,1)*255+.5).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(np.float32)/255 for i in range(4)];b=np.stack(b,-1);b[...,:3]=b[...,:3]/np.maximum(b[...,3:],1e-3)
p=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/assets/helmet.webp';Image.fromarray((np.clip(b,0,1)*255+.5).astype(np.uint8)).resize((645,465),Image.LANCZOS).save(p,quality=82,method=6);print(os.path.getsize(p)//1024,'KB')
