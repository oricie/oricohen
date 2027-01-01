# Packs the sewn patches: atlas + outlines for the needle.   python patch-pack.py <work> <folder> <out.webp> <src/sewn.js> [cell] [quality]
import sys,os,json,numpy as np;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import designs as Q
from PIL import Image,ImageFilter
wk,src,out,js=sys.argv[1:5];C=int(sys.argv[5]) if len(sys.argv)>5 else 208;q=int(sys.argv[6]) if len(sys.argv)>6 else 72;Q.D.wk=wk
L=list(Q.P);N=7;R=-(-len(L)//N);S=Image.new('RGBA',(N*C,R*C));O={}
for i,n in enumerate(L):
    a=Image.open(f'{src}/{n}.png').convert('RGBA');b=np.asarray(a.convert('RGBa'),float);a=Image.fromarray(b.astype('uint8'),'RGBa').resize((C,C),Image.LANCZOS).convert('RGBA');S.paste(a,(i%N*C,i//N*C));p=np.array(Q.P[n]().shape)
    c=p.mean(0) if len(p)<200 else np.array([50,50]);k=max(1,len(p)//28);p=c+(p-c)*.955;O[n]=' '.join(f'{x:.0f},{y:.0f}' for x,y in p[::k])
S.save(out,quality=q,method=6,alpha_quality=80);print(S.size,os.path.getsize(out))
g={};[g.setdefault(v,[]).append(k) for k,v in O.items()]
open(js,'w').write('// Made by tools/kit/patch-pack.py: order of the patches in assets/patches.webp and the path of the needle round each.\nexport const COLS=%d,ROWS=%d,ORDER=%s,RIM=%s;\n'%(N,R,json.dumps(L),json.dumps([[' '.join(v),k] for k,v in g.items()])))
