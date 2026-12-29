# The ground of the city, MODELLED and rendered like the walls (skins.py): asphalt of real stones in tar, and the four pavements of 1989.
#   python ground.py <dir> [first] [last]   then   python ground.py <dir> pack <assets>  -> ground.webp, five tiles of 1024 one below the other
# Red = brightness (mean .5), green and blue = slope along x and along z. src/plan.js, tP; the sizes and the stones there must agree: ZS, z in pave()
import sys,os
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import skins as K
from skins import fr,st,sm,dots,tiles
K.N=2048;N=K.N;K.SIZE=[1.6,1.2,.9,2.4,1.05]
def stones(R,s,d):                                     # a stone in every cell: distance to its edge, its number
    n=round(s/d);P=R.rand(n,n,2)*.86+.07;a=(np.arange(N)+.5)/N*n;x,y=np.meshgrid(a,a);i,j=x.astype(int),y.astype(int);b1=np.full((N,N),9.);b2=b1.copy();w=np.zeros((N,N),int)
    for q in(-1,0,1):
        for p in(-1,0,1):
            c,r=(i+p)%n,(j+q)%n;e=np.hypot(i+p+P[r,c,0]-x,j+q+P[r,c,1]-y);m=e<b1;b2=np.where(m,b1,np.minimum(b2,e));w=np.where(m,r*n+c,w);b1=np.where(m,e,b1)
    return b2-b1,w,n*n
def make(k):
    R=np.random.RandomState(70+k);s=K.SIZE[k]
    if k==0:   # stones of 5 to 12 mm, worn flat on top, tar between them; here and there one is torn out
        e,w,n=stones(R,s,.0095);u=R.rand(n)[w];e2,w2,n2=stones(R,s,.0045);u2=R.rand(n2)[w2];t=sm(.02,.34,e);big=u>.30;out=u>.972
        z=np.where(big,t*(.0021+.0009*u),sm(.02,.3,e2)*(.0011+.0007*u2));z=np.where(out,-.0016*t,z)+fr(R,2,12,1.6)*.0006+fr(R,120,900,.4)*.00012;tone=np.where(big,u,u2)
        c=.33+.30*np.where(big,t,.75*sm(.02,.3,e2))*(.45+.95*(tone*7.3%1)**1.6);c=np.where(out,.24,c)+.018*fr(R,2,14,1.2)
    elif k==1: # concrete flags of 30 cm, washed face
        z,c,t=tiles(R,s,.3,.3,.005,b=.005,th=.006);g=np.maximum(fr(R,90,330,.2),0);z+=t*(g*.00045+fr(R,3,40,1.4)*.0002);h=dots(R,s,500,.0008,.0026);z-=h*.0015;c=c+t*(.028*np.clip(g,0,2.5)+.02*fr(R,2,40,1.2))-.10*h
    elif k==2: # interlocking blocks, sand in the joints
        z,c,t=tiles(R,s,.225,.1125,.004,bond=.5,b=.006,th=.006);g=np.maximum(fr(R,110,420,.2),0);z+=t*(g*.0005+fr(R,4,60,1.4)*.0002);c=c+t*(.03*np.clip(g,0,2.5)+.02*fr(R,3,60,1.2))
    elif k==3: # granite slabs: flat, flamed, three kinds of grain
        z,c,t=tiles(R,s,.6,.4,.006,bond=.5,b=.003,th=.006);e,w,n=stones(R,s,.006);u=R.rand(n)[w];z+=t*(fr(R,120,700,.3)*.00016+fr(R,3,30,1.4)*.0002);c=c+t*(np.where(u>.84,-.17,np.where(u<.25,.10,.0))*sm(0,.25,e)+.015*fr(R,3,40,1.2))
    else:      # small setts, split by hand: round shoulders, no two level
        z,c,t=tiles(R,s,.105,.105,.011,bond=.5,b=.022,th=.013);z+=t*(fr(R,14,120,1.3)*.0009+fr(R,120,600,.4)*.0002);e,w,n=stones(R,s,.0055);u=R.rand(n)[w];c=c+t*(np.where(u>.82,-.11,np.where(u<.2,.07,0.))+.02*fr(R,8,120,1.))
    return z.astype(np.float32),np.clip(c,.05,.95).astype(np.float32)
K.make=make
def pack(dst):
    from PIL import Image
    O=np.zeros((K.Z*5,K.Z,3),np.uint8)
    for k in range(5):c,x,y=K.read(k);O[k*K.Z:(k+1)*K.Z]=(np.clip(np.stack([c,x*.5+.5,.5-y*.5],-1),0,1)*255).round()
    Image.fromarray(O).save(dst+'/ground.webp',quality=52,method=6);print(os.path.getsize(dst+'/ground.webp'));Image.fromarray(np.concatenate([O[k*K.Z:k*K.Z+512,:512,0] for k in range(5)],1)).save(K.D+'/look.jpg',quality=90)
if sys.argv[2:3]==['pack']:pack(sys.argv[3])
else:K.render(int(sys.argv[2]) if len(sys.argv)>2 else 0,int(sys.argv[3]) if len(sys.argv)>3 else 5)
