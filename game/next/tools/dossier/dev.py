# darkroom: colour render -> silver print. dev.py <folder> names...
import sys,numpy as np
D=sys.argv[1]
from PIL import Image,ImageFilter
rng=np.random.default_rng(4)
def bl(a,r):return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float)/255
def dev(n,mono=True):
    im=Image.open(f'{D}/{n}.png').convert('RGB');w,h=im.size;a=np.asarray(im,float)/255
    if mono:a=(a@np.array([.42,.42,.16]))
    a=a**.92;lo,hi=np.percentile(a,1),np.percentile(a,99.3);a=np.clip((a-lo)/(hi*1.06-lo),0,1.1);a=np.where(a>.55,.55+.36*np.tanh((a-.55)/.36),a);a=a**(.86 if n=='rosie' else 1.18);a=a*.86+.03;a=a+.3*(a-a**2)*(a-.42)*2      # paper curve
    if mono:
        a=bl(a,.8*w/480);a=np.maximum(a,a*.8+bl(a,9*w/480)*.24)
        k=w/480;g=bl(rng.normal(.5,.25,a.shape),.7*k)-.5;g2=bl(rng.normal(.5,.25,a.shape),1.7*k)-.5;a=a+(g*.22+g2*.38)*(1-1.2*np.abs(a-.45));u=np.asarray(Image.fromarray(rng.normal(0,1,(7,6)).astype('float32')).resize((w,h),Image.BICUBIC));a=a+u*.018
        yy,xx=np.mgrid[0:h,0:w];a*=1-.32*(((xx/w-.5)**2+(yy/h-.5)**2)*2)
        for _ in range(3):
            x,y,l=rng.integers(0,w),rng.integers(0,h),rng.integers(4,46);a[y:y+l,x:x+1]+=.16
        
        for _ in range(26):
            x,y=rng.integers(2,w-2),rng.integers(2,h-2);r=rng.uniform(.5,1.6)*k;e=np.hypot(xx-x,yy-y);a=a+np.clip(r-e+.5,0,1)*(.4 if rng.random()<.7 else -.3)
        d=np.minimum(np.minimum(xx,w-xx),np.minimum(yy,h-yy))/w;a=a+.10*np.exp(-d/.03)*(a<.35);x0=w*rng.uniform(-.1,.12);ln=np.abs((xx-x0)+(yy-h*.08)*1.0-w*.16*0)/1.2;a=a+.28*np.exp(-ln**2/k**2)*(yy<h*.13)
        a=.085+.83*np.clip(a,0,1);a=np.stack([a*1.0,a*.972,a*.905],-1)
    return Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
for n in sys.argv[2:]:dev(n).save(f'{D}/{n}_bw.png')
