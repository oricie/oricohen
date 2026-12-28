# render of steel.py + its painted layers -> the sheet: python steel-pack.py <work> <render.png> <out.webp> [quality]
import sys,os,json,numpy as np
from PIL import Image
wk,src,out=sys.argv[1:4];q=int(sys.argv[4]) if len(sys.argv)>4 else 66;PL=json.load(open(wk+'/s_pl.json'));a=Image.open(src).convert('RGBA');s=a.width/1148
b=np.asarray(a,float).copy();b[b[...,3]<3]=0;a=Image.fromarray(b.astype('uint8'));R=lambda k:[round(v*s) for v in PL[k]]
def lay(k,f,box=None,under=False):
    x,y,w,h=box or R(k);i=Image.open(f'{wk}/s_{f}.png').convert('RGBA').resize((w,h),Image.LANCZOS);t=a.crop((x,y,x+w,y+h));a.paste(Image.alpha_composite(i,t) if under else Image.alpha_composite(t,i),(x,y))
lay('dig','dig');lay('rfl','rfl');lay('gls','gls');lay('pho','pho',under=True);x,y,w,h=PL['ring'];lay('ring','glringp',[round(v*s) for v in(x+11,y+11,146,146)],True)
a.save(out,quality=q,method=6,alpha_quality=60);print(a.size,os.path.getsize(out))
# with three more renders (LIT=l, r, b): the light sheet, one direction in each channel: ... <quality> <l.png> <r.png> <b.png> <light.webp>
if len(sys.argv)>8:
    L=[np.asarray(Image.open(f).convert('RGBA'),float) for f in sys.argv[5:8]];L=np.dstack([(i[...,:3]@[.3,.5,.2])*i[...,3]/255 for i in L]);L=np.clip((L-3)*1.06,0,255)
    Image.fromarray(L.astype('uint8')).save(sys.argv[8],quality=62,method=6);print('light',L.shape,os.path.getsize(sys.argv[8]))
