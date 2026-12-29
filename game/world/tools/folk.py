# pictures of the people: body and head side by side (colour; normal with the sheen in blue), and the loose hair with its cut-out.  python3 tools/folk.py <microsoft-rocketbox/Assets>
import sys,glob,os,numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
R=sys.argv[1]+'/Avatars/';O=os.path.dirname(os.path.abspath(__file__))+'/../walk/assets/'
P=dict(tanaka='Professions/Business_Male_02',mori='Professions/Business_Male_03',goro='Professions/Business_Male_05',ken='Adults/Male_Adult_09',clerk='Professions/Business_Male_01',old='Adults/Male_Adult_03',yuki='Adults/Female_Adult_03',bull='Professions/Military_Male_02')
def go(a):
    n,d=a;g=lambda k:(sorted(glob.glob(R+d+'/Textures/*'+k+'*.tga'))+[None])[0];S=1024
    c=Image.new('RGB',(S*2,S));m=Image.new('RGB',(S*2,S))
    for i,k in enumerate(('body','head')):
        c.paste(Image.open(g(k+'_color')).convert('RGB').resize((S,S),Image.LANCZOS),(i*S,0))
        q=np.array(Image.open(g(k+'_normal')).convert('RGB').resize((S,S),Image.LANCZOS));s=g(k+'_specular');q[...,2]=np.array(Image.open(s).convert('L').resize((S,S),Image.LANCZOS)) if s else 60;m.paste(Image.fromarray(q),(i*S,0))
    c.save(O+f'f-{n}-c.webp',quality=86,method=6);m.save(O+f'f-{n}-n.webp',quality=84,method=6)
    o=g('opacity_color');r=''
    if o:
        t=Image.open(o);r=t.mode+str(t.size);t.convert('RGBA').resize((512,512),Image.LANCZOS).save(O+f'f-{n}-h.webp',quality=84,method=6)
    return n,r,[os.path.getsize(O+f'f-{n}-{k}.webp')//1024 for k in 'cn']
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e:
        for r in e.map(go,P.items()):print(r)
