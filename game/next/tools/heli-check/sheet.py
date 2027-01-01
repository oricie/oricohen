# python3 tools/heli-check/sheet.py <folder of photographs> <prefix of render.py> <out.png> : photo beside model, and the side view laid over the photo
import sys,json,os
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/';ref,pre,out=sys.argv[1:4];C=json.load(open(D+'cams.json'));N={k:v for k,v in json.load(open(D+'truth.json'))['photos'].items()}
o=Image.new('RGB',(1960,4000));y=0
for k,q in C.items():
    if not os.path.exists(f'{pre}_{k}.png'):continue
    a=Image.open(os.path.join(ref,N[k])).convert('RGB').crop(q['crop']);b=Image.open(f'{pre}_{k}.png').convert('RGB');h=round(980*b.height/b.width);a,b=a.resize((980,h)),b.resize((980,h))
    o.paste(a,(0,y));o.paste(b,(980,y));y+=h
    if k=='side':
        o.paste(Image.blend(a,b,.5).resize((1960,2*h)),(0,y));y+=2*h
o.crop((0,0,1960,y)).save(out);print(out,y)
