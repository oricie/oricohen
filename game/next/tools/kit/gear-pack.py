# Grades and packs the small things, the helmet and the bunk.   python gear-pack.py <folder with gr.png hm_up.png hm_down.png bk.png> <assets>
import sys,os
from PIL import Image
s,A=sys.argv[1:3];g=Image.open(s+'/gr.png').crop((0,0,1100,500));z=g.crop((842,68,1002,296));g.paste((0,0,0,0),(842,68,1002,296));w=Image.open(s+'/gr.png').crop((644,0,842,90));g.paste(w,(644,0));g.paste(z,(940,68),z)
S=Image.new('RGBA',(1280,640));[S.paste(Image.open(f'{s}/hm_{n}.png'),(i*640,0)) for i,n in enumerate(('up','down'))]
for n,i,k in(('kit-gear',g,dict(quality=78,alpha_quality=80)),('helmet',S.resize((1040,520),3),dict(quality=78,alpha_quality=80)),('bunk',Image.open(s+'/bk.png').convert('RGB'),dict(quality=62))):p=f'{A}/{n}.webp';i.save(p,method=6,**k);print(n,i.size,os.path.getsize(p))
