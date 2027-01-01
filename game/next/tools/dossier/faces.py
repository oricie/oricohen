# the eleven faces of the radio and the kit: five service prints, six colour snapshots.   python faces.py <folder of portraits> <out.webp>   (PYTHONPATH: tools/kit)
import sys,os,numpy as np,truth as T
from PIL import Image,ImageFilter
D,out=sys.argv[1:3];C=256;rng=np.random.default_rng(6);S=Image.new('RGB',(11*C,C))
def crop(n):
    im=Image.open(f'{D}/{n}.png').convert('RGB');k=im.width/480;z=330;return im.crop([int(v*k) for v in(240-z/2,48,240+z/2,48+z)]).resize((C,C),Image.LANCZOS)
for i,n in enumerate('dusty sparks bull rosie doc'.split()):S.paste(crop(n+'_bw').filter(ImageFilter.UnsharpMask(1.2,60,2)),(i*C,0))
for i,n in enumerate('cook taxi tinker priest foreman boss'.split()):                # colour negative film of 1989, printed at the corner shop
    a=np.asarray(crop(n),float)/255;a=np.clip((a-.05)*1.12,0,1);h=np.stack([T.blur(a[...,c],4) for c in range(3)],-1);a=np.maximum(a,a*.86+h*.16);l=a.mean(-1,keepdims=True);a=l+(a-l)*.84;a=a**np.array([.94,1.,1.06]);a=a*np.array([.93,.90,.80])+np.array([.035,.045,.05])
    g=T.blur(rng.normal(0,1,(C,C)),.7)[...,None]*.05+np.stack([T.blur(rng.normal(0,1,(C,C)),1.) for _ in range(3)],-1)*.05;yy,xx=T.grid(C,C);a=(a+g)*(1-.42*((xx/C-.5)**2+(yy/C-.5)**2)*2)[...,None];S.paste(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')),((5+i)*C,0))
S.save(out,quality=68,method=6);print(S.size,os.path.getsize(out))
