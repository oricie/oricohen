# shots.sh <out.jpg> <w> <h> <cols> <views1> <views2>: two browsers side by side, one sheet
: ${S:?set S to the scratch folder}; rm -rf $S/yard; mkdir -p $S/yard; export VW=$2 VH=$3
(timeout 280 node shot.js $S/yard/a "$5" 2>&1|tail -4|cut -c1-300)& (timeout 280 node shot.js $S/yard/b "$6" 2>&1|tail -4|cut -c1-300)& wait
python3 -c "
from PIL import Image;import os
f=['$S/yard/a/'+v.replace(':','_')+'.png' for v in '$5'.split(',')]+['$S/yard/b/'+v.replace(':','_')+'.png' for v in '$6'.split(',')]
w,h,c=$2,$3,$4;W=Image.new('RGB',(w*c,h*((len(f)+c-1)//c)))
for i,p in enumerate(f):
    if os.path.exists(p):W.paste(Image.open(p).convert('RGB'),(w*(i%c),h*(i//c)))
W.save('$1',quality=88)"
