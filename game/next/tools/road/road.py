# python -I road.py <dir with one folder per ambientCG set (1K-JPG or 2K-JPG, unpacked)> <out.webp>: four scans of asphalt as one grey sheet of 4 x 4 pictures of 1024:
# a row is a layer (0 stones 1.25 m, 1 old and cracked 1.85 m, 2 and 3 mended carriageway), a column a channel: brightness around .5, slope x, slope z, roughness
import sys,glob,numpy as np
from PIL import Image
d,o=sys.argv[1:3];Z=1024;A=['Asphalt023S','Asphalt022','Road013C','Road015C'];W=np.zeros((Z*4,Z*4),'u1')
g=lambda a,k:np.asarray(Image.open(glob.glob(f'{d}/{a}/*_{k}.jpg')[0]).convert('RGB').resize((Z,Z),Image.LANCZOS)).astype('f4')/255
for i,a in enumerate(A):
    c=(g(a,'Color')**2.2)@np.array([.3,.55,.15]);n=g(a,'NormalGL');r=g(a,'Roughness')[...,0];m=c.mean()
    print(a,'mean',round(float(m),3),'spread',round(float(c.std()/m),3),'rough',r.mean().round(2),r.std().round(3),'slope',n[...,:2].std((0,1)).round(3))
    for j,q in enumerate([(c/m*.25)**.5,n[...,0],n[...,1],r]):W[i*Z:i*Z+Z,j*Z:j*Z+Z]=(q.clip(0,1)*255).round()
Image.fromarray(W).save(o,quality=56,method=6)
