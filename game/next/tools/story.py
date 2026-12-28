# The seven stills of the story, one grade for all: near black, cold shadows, the warm and the red left alone.  python story.py <folder of photographs> <assets>
import sys,numpy as np
from PIL import Image
P=[('30970419',(0,.18,1,.86)),('18439629',(0,.05,1,.80)),('28315328',(0,.12,1,1)),('18868533',(0,.14,1,1)),('11688877',(.10,0,1,1)),('28608382',(0,.20,1,.94)),('3779201',(.06,0,1,1))]
for i,(n,c) in enumerate(P):
    im=Image.open(f'{sys.argv[1]}/p{n}_2200.jpg').convert('RGB');w,h=im.size;im=im.crop((int(c[0]*w),int(c[1]*h),int(c[2]*w),int(c[3]*h)));k=1180/im.height;im=im.resize((round(im.width*k),1180),3)
    a=np.asarray(im).astype('f4')/255;l=a@np.array([.3,.59,.11],'f4');warm=np.clip((a[...,0]-a[...,2])*3,0,1)[...,None];g=l[...,None]+(a-l[...,None])*(.55+.55*warm);sh=np.clip(1-l*2.2,0,1)[...,None]
    g=g*(1-sh*np.array([.16,.03,-.05],'f4'));g=np.clip(g,0,1);g=g*g*(3-2*g)*.55+g*.45;Image.fromarray((np.clip(g,0,1)*255).astype('u1')).save(f'{sys.argv[2]}/story-{i+1}.webp',quality=80,method=6)
