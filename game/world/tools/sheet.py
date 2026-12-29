import sys
from PIL import Image
# sheet.py out cols width files...
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[Image.open(f).convert('RGB') for f in sys.argv[4:]];I=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in I]
R=[I[k:k+c] for k in range(0,len(I),c)];H=[max(i.height for i in r) for r in R];S=Image.new('RGB',(w*c,sum(H)));y=0
for r,h in zip(R,H):
    for x,i in enumerate(r):S.paste(i,(x*w,y))
    y+=h
S.save(o,quality=90)
