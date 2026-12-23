# Grades and packs the small things, the helmet and the bunk.   python gear-pack.py <folder with gr.png hm_up.png hm_down.png bk.png> <assets>
import sys,os
from PIL import Image
s,A=sys.argv[1:3];only=sys.argv[3:]
def gear():
    G=Image.open(s+'/gr.png');q=G.width/620;B=lambda *b:tuple(round(v*q) for v in b);g=G.crop(B(0,0,550,250));z=G.crop(B(421,34,501,148));z.paste((0,0,0,0),(0,0,z.width,round(4*q)));g.paste((0,0,0,0),B(421,34)+(g.width,B(0,148)[1]));w=G.crop(B(322,0,421,45));g.paste(w,B(322,0));g.paste(z,B(470,34),z);return g
def helm():a=[Image.open(f'{s}/hm_{n}.png') for n in('up','down')];S=Image.new('RGBA',(a[0].width*2,a[0].width));[S.paste(v,(i*v.width,0)) for i,v in enumerate(a)];return S
for n,f,k in(('kit-gear',gear,dict(quality=70,alpha_quality=60)),('helmet',helm,dict(quality=72,alpha_quality=70)),('bunk',lambda:Image.open(s+'/bk.png').convert('RGB'),dict(quality=58))):
    if only and n not in only:continue
    i=f();p=f'{A}/{n}.webp';i.save(p,method=6,**k);print(n,i.size,os.path.getsize(p))
