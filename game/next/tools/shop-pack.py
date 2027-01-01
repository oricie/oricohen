# shop renders + ray-cast depth -> assets/shops-c.webp, shops-d.webp (two columns, layer order of SHOPS in signs.js). python shop-pack.py <work> <assets> [quality]
import sys,os,numpy as np
from PIL import Image
O='ramen izakaya record pharmacy pachinko electronics conveni books kissa greengrocer boutique restaurant stairwell shutter arcade florist optician lobby'.split();w,h=1024,592;R=(len(O)+1)//2;A=Image.new('RGB',(2*w,R*h));B=Image.new('L',(w,R*h//2))
for i,n in enumerate(O):
    A.paste(Image.open(f'{sys.argv[1]}/shop/{n}.png').convert('RGB').resize((w,h),Image.LANCZOS),(i%2*w,i//2*h));d=np.load(f'{sys.argv[1]}/shop/{n}.npy');t=np.clip(d/(d+5)/.5454,0,1)
    B.paste(Image.fromarray((t*255).round().astype('uint8')),(i%2*w//2,i//2*h//2))
A.save(sys.argv[2]+'/shops-c.webp',quality=int(sys.argv[3]) if len(sys.argv)>3 else 80,method=6);B.save(sys.argv[2]+'/shops-d.webp',quality=92,method=6)
print(*[os.path.getsize(f'{sys.argv[2]}/shops-{k}.webp') for k in 'cd'])
