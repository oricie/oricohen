import sys,glob,os
from PIL import Image,ImageDraw
L=sorted(glob.glob(sys.argv[1]+'/*.png'));n=4;W=Image.new('RGB',(480*n,360*((len(L)+n-1)//n)))
for i,p in enumerate(L):
    m=Image.open(p).convert('RGB');ImageDraw.Draw(m).text((6,4),os.path.basename(p)[:8],fill=(255,0,0));W.paste(m,(480*(i%n),360*(i//n)))
W.save(sys.argv[2],quality=85)
