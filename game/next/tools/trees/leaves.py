# python -I leaves.py <dir: LeafSet022, LeafSet005, LeafSet007 (ambientCG), bark (Poly Haven)> <assets>: twigs full of real leaves, and bark.
# tree-c.webp colour and alpha, tree-n.webp slope (and roughness in blue): 4 x 2 cells of 512. Upper row: ginkgo a, b, zelkova a, b. Lower: evergreen oak a, b, bark old, bark smooth
import sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
d,o=sys.argv[1:3];Z=512;r=np.random.default_rng(7)
def cut(s,tint=(1,1,1)):
    g=lambda k:np.asarray(Image.open(f'{d}/{s}/{s}_1K-PNG_{k}.png').convert('RGB')).astype('f4')/255
    c,n,a,ro=g('Color')*np.array(tint,'f4'),g('NormalGL'),g('Opacity')[...,0],g('Roughness')[...,0];q=a[::8,::8]>.5;lab=np.zeros(q.shape,int);k=0;L=[]
    for y,x in zip(*np.nonzero(q)):
        if lab[y,x]:continue
        k+=1;st=[(y,x)];lab[y,x]=k;P=[]
        while st:
            v,u=st.pop();P.append((v,u))
            for e,f in((v+1,u),(v-1,u),(v,u+1),(v,u-1)):
                if 0<=e<q.shape[0] and 0<=f<q.shape[1] and q[e,f] and not lab[e,f]:lab[e,f]=k;st.append((e,f))
        if len(P)<60:continue
        P=np.array(P)*8;y0,x0=np.maximum(P.min(0)-10,0);y1,x1=P.max(0)+18;L.append(np.dstack([c,a,n,ro])[y0:y1,x0:x1])
    print(s,len(L),[l.shape[:2] for l in L]);return L
def upright(L,turn):   # stalk down
    return[np.rot90(l,turn) if turn==0 else turned(l,turn) for l in L]
def turned(l,t):
    m=np.rot90(l,t).copy();x,y=m[...,4]-.5,m[...,5]-.5;c,s=[(1,0),(0,1),(-1,0),(0,-1)][t%4];m[...,4]=x*c-y*s+.5;m[...,5]=x*s+y*c+.5;return m
def ginkgo(hue):
    n=220;y,x=np.mgrid[0:n,0:n]/(n-1);x=(x-.5)*2.1;y=(1-y)*1.25-.22;R=np.hypot(x,y);A=np.arctan2(x,y);w=.98
    edge=.92+.035*np.sin(A*9+hue*9)+.022*np.sin(A*23)-.34*np.exp(-(A/.07)**2)*(hue>.3)-.05*np.abs(A)
    a=((R<edge)&(np.abs(A)<w+.12*np.sin(R*3))&(R>.03)).astype('f4');st=(np.abs(x+.05*np.sin(y*6))<.022)&(y<.06);a=np.maximum(a,st)
    v=np.sin(A*95)*np.clip(R*1.6,0,1);f=np.clip(R/edge,0,1)[...,None];c=(1-f)*np.array([.60,.60,.16])+f*np.array([.90,.70,.10]);c=c*(1-.28*hue*(f**6))*(1+.05*v[...,None])*(.92+.14*hue);c[st]=(.66,.58,.2)
    nx=.5+.10*np.cos(A*95)*np.cos(A)+.10*np.sin(A*2);ny=.5-.10*np.cos(A*95)*np.sin(A);a=np.asarray(Image.fromarray((a*255).astype('u1')).filter(ImageFilter.GaussianBlur(.8)))/255.
    return np.dstack([c,a,nx,ny,np.full((n,n),.85),np.full((n,n),.55)]).astype('f4')
def twig(L,size,n,droop,bunch,wood):
    K=2;W=Z*K;col=np.zeros((W,W,3),'f4');col[:]=np.mean([(l[...,:3]*l[...,3:4]).sum((0,1))/l[...,3].sum() for l in L],0);al=np.zeros((W,W),'f4');nm=np.zeros((W,W,3),'f4');nm[:]=(.5,.5,.6)
    def line(P,w):
        im=Image.new('L',(W,W));g=ImageDraw.Draw(im);g.line([tuple(p) for p in P],fill=255,width=int(w),joint='curve');m=(np.asarray(im)/255.)[...,None];col[:]=col*(1-m)+np.array(wood)*m;al[:]=np.maximum(al,m[...,0])
    def leaf(l,x,y,s,a,tilt,sh):   # foot of the leaf at x,y; a: 0 is up
        h,w=l.shape[:2];k=s/h;b=int(s*1.5)+2;X,Y=np.meshgrid(np.arange(-b,b),np.arange(-b,b));ca,sa=math.cos(a),math.sin(a);u=(X*ca+Y*sa)/tilt;v=-X*sa+Y*ca;u=u/k+w/2;v=v/k+h-1;ok=(u>=0)&(u<w-1)&(v>=0)&(v<h-1);ui=np.clip(u,0,w-1).astype(int);vi=np.clip(v,0,h-1).astype(int);q=l[vi,ui]*ok[...,None]
        x0,y0=int(x)-b,int(y)-b;A0,B0,A1,B1=max(x0,0),max(y0,0),min(x0+2*b,W),min(y0+2*b,W)
        if A1<=A0 or B1<=B0:return
        q=q[B0-y0:B1-y0,A0-x0:A1-x0];m=q[...,3:4];S_=(slice(B0,B1),slice(A0,A1))
        # its shadow on what lies below
        sm=np.roll(m,(7,5),(0,1));col[S_]*=1-.30*sm;nx,ny=q[...,4]-.5,q[...,5]-.5;t=(1-tilt)*(.9 if sh>.5 else -.9);nx=nx+t*.5;N=np.dstack([nx*ca+ny*sa+.5,-nx*sa+ny*ca+.5,q[...,7]])
        col[S_]=col[S_]*(1-m)+q[...,:3]*(.72+.42*sh)*m;nm[S_]=nm[S_]*(1-m)+N*m;al[S_]=np.maximum(al[S_],m[...,0])
    P=[];x,y,a=W/2,W-2,0.
    for i in range(24):P.append((x,y));a+=r.normal(0,.05);x+=math.sin(a)*W*.034;y-=math.cos(a)*W*.034
    side=[]
    for i in range(3,22,3):
        for sg in(-1,1):
            p=P[i];b=sg*(.75+.3*r.random());l=W*(.30-.008*i)*r.uniform(.6,1.1);q=[p]
            for j in range(8):b-=sg*.03;q.append((q[-1][0]+math.sin(b)*l/8,q[-1][1]-math.cos(b)*l/8*(1-droop*.5)))
            side.append(q)
    for q in side:line(q,4)
    line(P,8)
    at=[(q[j],math.atan2(q[j][0]-q[j-1][0],-(q[j][1]-q[j-1][1]))) for q in side+[P] for j in range(2 if q is not P else 6,len(q))];r.shuffle(at);at=at[:n]
    for i,(p,b) in enumerate(at):
        for j in range(bunch):leaf(L[r.integers(len(L))],p[0]+r.normal(0,3),p[1]+r.normal(0,3),size*K*r.uniform(.75,1.15),b+r.uniform(-1.25,1.25)+droop*(math.pi-abs(b))*.15*np.sign(b+1e-3),r.uniform(.45,1),(i+r.random()*.5)/len(at))
    f=lambda a:np.asarray(Image.fromarray((a.clip(0,1)*255).astype('u1')).resize((Z,Z),Image.LANCZOS)).astype('f4')/255
    c,a,n_=f(col),f(al),f(nm);e=4;a[:,:e]=0;a[:,-e:]=0;a[:e]=0;print('cover',a.mean().round(2));return c,a,n_
G=[ginkgo(h) for h in(.05,.35,.6,.9)];O=upright(cut('LeafSet022',(.60,.66,.58)),0)
Zk=[l for s,t in(('LeafSet007',(.60,.48,.44)),) for l in cut(s,t)];Zk=[turned(l,1) for l in Zk]
C=np.zeros((Z*2,Z*4,4),'f4');N=np.zeros((Z*2,Z*4,3),'f4')
for i,(L,s,n,dr,bu,wd) in enumerate([(G,64,44,.1,3,(.30,.25,.19)),(G,60,34,.3,3,(.30,.25,.19)),(Zk,62,95,.2,1,(.24,.19,.15)),(Zk,58,75,.5,1,(.24,.19,.15)),(O,92,78,.15,1,(.20,.19,.12)),(O,88,62,.4,1,(.20,.19,.12))]):
    c,a,n=twig(L,s,n,dr,bu,wd);y,x=(0,i) if i<4 else (1,i-4);S=(slice(y*Z,y*Z+Z),slice(x*Z,x*Z+Z));C[S]=np.dstack([c,a]);N[S]=n
for i,b in enumerate(('tree_bark_03','japanese_sycamore')):
    g=lambda k:np.asarray(Image.open(f'{d}/bark/{b}_{k}.jpg').convert('RGB').resize((Z,Z),Image.LANCZOS)).astype('f4')/255
    S=(slice(Z,2*Z),slice((2+i)*Z,(3+i)*Z));c=g('diff');c=c*.3+.7*c.mean(2,keepdims=True)*np.array((1.04,1.,.93));n=g('nor_gl');n[...,2]=.9;C[S]=np.dstack([c*(.85,.84,.82),np.ones((Z,Z))]);N[S]=n
Image.fromarray((C.clip(0,1)*255).round().astype('u1')).save(o+'/tree-c.webp',quality=82,alpha_quality=80,method=6,exact=True);Image.fromarray((N.clip(0,1)*255).round().astype('u1')).save(o+'/tree-n.webp',quality=74,method=6)
V=Image.new('RGB',(Z*4,Z*2),(40,44,60));m=Image.fromarray((C.clip(0,1)*255).astype('u1'));V.paste(m,(0,0),m);V.save(d+'/atlas.jpg',quality=85)
