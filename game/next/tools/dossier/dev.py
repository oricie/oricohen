# darkroom: colour render -> silver print. dev.py names...
import sys,numpy as np
from PIL import Image,ImageFilter
rng=np.random.default_rng(4)
def bl(a,r):return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float)/255
def dev(n,mono=True):
    im=Image.open(f'p/{n}.png').convert('RGB');w,h=im.size;a=np.asarray(im,float)/255
    if mono:a=(a@np.array([.42,.42,.16]))
    a=a**.92;lo,hi=np.percentile(a,1),np.percentile(a,99.3);a=np.clip((a-lo)/(hi-lo),0,1);a=a**1.18;a=a*.86+.03;a=a+.3*(a-a**2)*(a-.42)*2      # paper curve
    if mono:
        a=bl(a,.8);a=np.maximum(a,a*.8+bl(a,9)*.24)
        g=bl(rng.normal(.5,.22,a.shape),.75)-.5;a=a+g*.2*(1-np.abs(a-.45))
        yy,xx=np.mgrid[0:h,0:w];a*=1-.32*(((xx/w-.5)**2+(yy/h-.5)**2)*2)
        for _ in range(3):
            x,y,l=rng.integers(0,w),rng.integers(0,h),rng.integers(4,46);a[y:y+l,x:x+1]+=.16
        a=.045+.90*np.clip(a,0,1);a=np.stack([a*1.0,a*.985,a*.945],-1)
    return Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
for n in sys.argv[1:]:dev(n).save(f'p/{n}_bw.png')
