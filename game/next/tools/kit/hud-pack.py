# grades the card and writes the sheet: python hud-pack.py <render.png> <out.webp> [patch.png x,y ...]
import sys,os,numpy as np
from PIL import Image
a=Image.open(sys.argv[1]).convert('RGBA')
for f,at in zip(sys.argv[3::2],sys.argv[4::2]):x,y=map(int,at.split(','));q=Image.open(f).convert('RGBA');a.paste(q,(x*2,y*2))
b=np.asarray(a,float).copy();r=b[392:760,0:684,:3]/255;l=r.mean(-1,keepdims=True);r=np.clip((r*np.array([1.13,1.085,.985]))+.02*l,0,1);b[392:760,0:684,:3]=r*255
Image.fromarray(b.astype('uint8')).save(sys.argv[2],quality=84,method=6,alpha_quality=85);print(a.size,os.path.getsize(sys.argv[2]))
