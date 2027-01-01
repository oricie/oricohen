# pictures of the people: body and head side by side (colour; normal with the sheen in blue), and the loose hair with its cut-out.  python3 tools/folk.py <microsoft-rocketbox/Assets>
# Men of the night: suits go black, shirts get their colour, faces get sun, tiredness and a day's beard.
import sys,glob,os,numpy as np
from PIL import Image,ImageFilter
from concurrent.futures import ProcessPoolExecutor
R=sys.argv[1]+'/Avatars/';O=os.path.dirname(os.path.abspath(__file__))+'/../walk/assets/'
P=dict(tanaka='Professions/Business_Male_02',mori='Professions/Business_Male_03',goro='Professions/Business_Male_05',ken='Adults/Male_Adult_09',clerk='Professions/Business_Male_01',old='Adults/Male_Adult_03',yuki='Adults/Female_Adult_03',bull='Professions/Military_Male_02')
HEAD=dict(mori='Adults/Male_Adult_10',goro='Adults/Male_Adult_09')
SUIT=dict(tanaka=(1.0,.93,.74),mori=(.95,.66,.72),goro=None)      # colour of the shirt
FACE=dict(tanaka=(.92,.55,.0),mori=(.98,.5,.85),goro=(.88,.75,.35),ken=(.95,.25,.0))   # tan, stubble, moustache
# (sol, the prisoner of the geisha house, is painted by house_textures.py)
def sm(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def go(a):
    n,d=a;g=lambda k,d=d:(sorted(glob.glob(R+d+'/Textures/*'+k+'*.tga'))+[None])[0];S=1536 if n in FACE or n in('old','yuki') else 1024;hd=HEAD.get(n,d)
    c=Image.new('RGB',(S*2,S));m=Image.new('RGB',(S*2,S));y,x=np.mgrid[0:S,0:S]/S
    for i,k in enumerate(('body','head')):
        D=hd if i else d;q=np.array(Image.open(g(k+'_color',D)).convert('RGB').resize((S,S),Image.LANCZOS)).astype(np.float32)/255
        if not i and n in SUIT:
            l=q@np.array([.3,.59,.11],np.float32);sh=sm(.30,.40,l)*(y<.60);su=(1-sm(.26,.36,l))*(y<.82);t=SUIT[n]
            if t:q=q*(1-sh[...,None])+np.clip(l[...,None]*1.12,0,1)*np.array(t)*sh[...,None]
            if n=='tanaka':   # there is no shirt behind this tie: it stays, in black silk
                ti=((y>.852)&(x>.36)&(x<.61))[...,None]*1.;q=q*(1-ti)+(.035+l*.10)[...,None]*ti
            q=q*(1-su[...,None])+(l*.88)[...,None]*np.array([1,.99,1.02])*su[...,None]
        if i and n in FACE:
            tan,st,mu=FACE[n];r=np.random.default_rng(5);nz=lambda s:np.array(Image.fromarray((r.random((s,s))*255).astype(np.uint8)).resize((S,S),Image.BICUBIC))/255.
            face=(q[...,0]>.38)*1.;face=np.array(Image.fromarray((face*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)))/255.*(y<.70)
            l=q.mean(-1,keepdims=True);blur=np.stack([np.array(Image.fromarray((q[...,k]*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(S/90)))/255. for k in range(3)],-1)
            w=np.clip(q+(q-blur)*.9,0,1)*np.array([tan,tan*.93,tan*.86])*(.97+.06*nz(60)[...,None]*1.)
            # tired: a little shade under the eyes and in the hollow of the cheek
            for cx in(.41,.575):w*=1-.16*np.exp(-(((x-cx)/.035)**2+((y-.305)/.016)**2))[...,None]
            be=np.exp(-(np.abs((x-.493)/.135)**3+np.abs((y-.455)/.075)**3))*(1-.9*np.exp(-(((x-.493)/.045)**2+((y-.402)/.016)**2)**2));dots=sm(.52,.75,nz(S//2))
            w*=1-(be*st*(.30+.45*dots))[...,None]*np.array([1,.94,.86])
            mo=np.exp(-(np.abs((x-.493)/.052)**4+np.abs((y-.378-.10*np.abs(x-.493))/.0105)**4));w*=1-(mo*mu*(.62+.34*dots))[...,None]
            q=q*(1-face[...,None])+w*face[...,None]
        c.paste(Image.fromarray((np.clip(q,0,1)*255).astype(np.uint8)),(i*S,0))
        q=np.array(Image.open(g(k+'_normal',D)).convert('RGB').resize((S,S),Image.LANCZOS));s=g(k+'_specular',D);q[...,2]=np.array(Image.open(s).convert('L').resize((S,S),Image.LANCZOS)) if s else 60;m.paste(Image.fromarray(q),(i*S,0))
    c.save(O+f'f-{n}-c.webp',quality=84,method=6);m.save(O+f'f-{n}-n.webp',quality=80,method=6)
    o=g('opacity_color',hd);r=''
    if o:
        t=Image.open(o);r=t.mode+str(t.size);t.convert('RGBA').resize((1024,1024) if n in FACE else (512,512),Image.LANCZOS).save(O+f'f-{n}-h.webp',quality=80,method=6)
    return n,r,[os.path.getsize(O+f'f-{n}-{k}.webp')//1024 for k in 'cn']
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e:
        for r in e.map(go,P.items()):print(r)
