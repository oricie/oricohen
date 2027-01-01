# The three materials of the glove and the flight suit, modelled thread by thread in true size and rendered from above in Cycles (game/next/tools/matter/model.py): knitted Nomex, glove leather, woven Nomex.
# python matter.py <game/next/tools/matter> <out dir>  -> knit, skin, weave: -c.npy colour with its own shade, -n.npy slope, -q.npy roughness; all repeat without a seam. Scene unit = 1 mm
import sys;sys.path.insert(0,sys.argv[1]);import numpy as np;from model import *
OUT=sys.argv[2];PX=768;rg=np.random.default_rng(5)
def tubes(C,r,col,ro,m,k=6,close=False):   # C: n lines x points x 3
    n,p,_=C.shape;t=np.gradient(C,axis=1);t/=np.linalg.norm(t,axis=2,keepdims=True);b=np.cross(t,[0,0,1.]);b/=np.linalg.norm(b,axis=2,keepdims=True)+1e-9;u=np.cross(b,t);a=np.arange(k)/k*2*np.pi
    V=(C[:,:,None]+r*(b[:,:,None]*np.cos(a)[:,None]+u[:,:,None]*np.sin(a)[:,None])).reshape(-1,3);i=np.arange(n*p*k).reshape(n,p,k);j=np.roll(i,-1,2);f=np.stack([i[:,:-1],i[:,1:],j[:,1:],j[:,:-1]],-1).reshape(-1,4)
    c=np.broadcast_to(np.repeat(col,p*k,0),V.shape);q=np.stack([np.full(len(V),ro),np.zeros(len(V)),np.zeros(len(V))],1);return mesh('t',V,f,c,q,m,True)
def save(n,R):
    for k in 'cnq':np.save(f'{OUT}/{n}-{k}.npy',R[k][...,:3].astype('f4'))
    print(n,R['c'][...,:3].mean((0,1)).round(3),'cover',R['c'][...,3].mean().round(3))
def wrap(X,L):   # copies round the tile so that the edges meet
    return np.concatenate([X+np.array([a*L,b*L,0]) for a in(-1,0,1) for b in(-1,0,1)])
fleck=lambda n,base,v:np.array(base)*(1+v*(rg.random((n,1))-.5))*(1+.05*(rg.random((n,3))-.5))
def ground(L,c,m):mesh('g',[[-L,-L,-.35],[L,-L,-.35],[L,L,-.35],[-L,L,-.35]],[[0,1,2,3]],c,(.9,0,0),m)
# 1. jersey: every loop is drawn through the one below it
start(40);m,M=material(.5,.12);L=16.;nw,nc=20,26;dw,dc=L/nw,L/nc;t=np.linspace(0,1,22)*2*np.pi;X=[]
for i in range(nw):
    for j in range(nc):
        x=(t/(2*np.pi)-.5)*dw+.235*dw*np.sin(2*t);y=-np.cos(t)*dc*.80+dc*.1;z=.135*np.cos(2*t)
        X.append(np.stack([x+(i+.5)*dw-L/2+.035*rg.standard_normal(),y+(j+.5)*dc-L/2+.03*rg.standard_normal(),z],1))
X=np.array(X);c=fleck(len(X),(.235,.262,.175),.16);tubes(wrap(X,L)[:],.155,np.tile(c,(9,1)),.88,m);ground(L,(.09,.10,.07),m)
# loose fibres, which make it cloth and not wire
n=2600;a=rg.random(n)*6.283;q=(rg.random((n,1,2))-.5)*L;s=np.linspace(-1,1,7)[None,:,None];l=.25+.5*rg.random((n,1,1));d=np.stack([np.cos(a),np.sin(a)],1)[:,None];b=np.stack([-np.sin(a),np.cos(a)],1)[:,None];F=q+d*s*l+b*(s*s-.4)*l*(rg.random((n,1,1))-.5);F=np.concatenate([F,np.full((n,7,1),.27)+.10*(1-s*s)*rg.random((n,1,1))],2);tubes(wrap(F,L),.014,np.tile(fleck(n,(.30,.33,.23),.2),(9,1)),.9,m,3)
save('knit',shoot([M],L,PX,OUT+'/_k'))
# 2. thin sheepskin, grain side out: small plump cells with fine furrows, pores in the furrows, longer creases over them
start(32);m,M=material(.6,.25);L=24.;N=1024;gx,gy=np.meshgrid(np.arange(N)/N,np.arange(N)/N)
def cells(k,seed,st=1.):
    r=np.random.default_rng(seed);pt=(np.stack(np.meshgrid(np.arange(k),np.arange(k)),-1)+.5+.85*(r.random((k,k,2))-.5))/k;F1=np.full((N,N),9.);F2=F1.copy();I=np.zeros((N,N),int);cx,cy=(gx*k).astype(int),(gy*k).astype(int)
    for a in range(-2,3):
        for b in range(-2,3):
            p=pt[(cy+b)%k,(cx+a)%k];dx=(gx-p[...,0]+.5)%1-.5;dy=(gy-p[...,1]+.5)%1-.5;e=np.hypot(dx*st,dy)*k;n=e<F1;F2=np.where(n,F1,np.minimum(F2,e));I=np.where(n,((cy+b)%k)*k+(cx+a)%k,I);F1=np.minimum(F1,e)
    return F1,F2-F1,I
def noise(k,seed):
    r=np.random.default_rng(seed).random((k,k));X,Y=gx*k,gy*k;i,j=X.astype(int),Y.astype(int);f=X-i;g=Y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);R=lambda a,b:r[(j+b)%k,(i+a)%k];return (R(0,0)*(1-f)+R(1,0)*f)*(1-g)+(R(0,1)*(1-f)+R(1,1)*f)*g
wx=noise(9,1)*.05+noise(31,2)*.012;gx,gy=(gx+wx)%1,(gy+noise(9,3)*.05+noise(31,4)*.012)%1
f1,e1,i1=cells(38,11);f2,e2,i2=cells(13,12);f3,e3,_=cells(5,13,.55);gx,gy=np.meshgrid(np.arange(N)/N,np.arange(N)/N);pl=np.random.default_rng(3).random(38*38)[i1]
h=.045*np.clip(e1*3.2,0,1)**.6*(.6+.8*pl)+.035*np.clip(e2*5,0,1)**.5+.07*np.clip(e3*9,0,1)**.5*(noise(6,9)*.8+.2)+.03*noise(60,7)+.10*noise(7,8);po=np.clip(1-e1*6,0,1)*(noise(90,15)>.74);h-=.05*po
fur=np.clip(1-e1*3.,0,1)*.35+np.clip(1-e2*5,0,1)*.25+np.clip(1-e3*8,0,1)*.3;c=np.array([.255,.258,.215])*(1+.20*(pl-.5)+.20*(noise(11,21)-.5))[...,None]*(1-.55*fur)[...,None];ro=.56+.16*fur-.07*pl*np.clip(e1*2,0,1)
v,f=grid(h,L);mesh('s',v,f,c.reshape(-1,3),np.stack([ro.ravel(),0*ro.ravel(),0*ro.ravel()],1),m,True);save('skin',shoot([M],L,PX,OUT+'/_s'))
# 3. the cloth of the suit: plain weave of spun yarn
start(40);m,M=material(.35,.15);L=12.;n=30;d=L/n;s=np.linspace(-L*.75,L*.75,int(n*1.5*6)+1);A=[]
for w in(0,1):
    for i in range(-8,n+8):
        wv=.085*np.cos(np.pi*(s/d-.5+i+w))*(1 if w else 1);o=(i+.5)*d-L/2;r=np.random.default_rng(1000*w+i%n);ph=r.random(3)*6.283;j=sum(.018*np.sin(2*np.pi*k*s/L+p) for k,p in zip((2,5,9),ph));A.append(np.stack([s,o+j,wv],1) if w else np.stack([o+j,s,-wv*-1*-1],1))
A=np.array(A);C=np.concatenate([np.stack([np.array((.150,.172,.105))*(1+.22*(np.random.default_rng(77+1000*w+i%n).random()-.5)) for i in range(-8,n+8)]) for w in(0,1)]);tubes(A,.155,C,.84,m,8);ground(L,(.05,.057,.035),m)
q=1500;a=rg.random(q)*6.283;p=(rg.random((q,1,2))-.5)*L;s=np.linspace(-1,1,5)[None,:,None];D=np.stack([np.cos(a),np.sin(a)],1)[:,None];F=np.concatenate([p+D*s*(.15+.3*rg.random((q,1,1))),np.full((q,5,1),.20)+.05*(1-s*s)],2);tubes(wrap(F,L),.012,np.tile(fleck(q,(.20,.225,.14),.2),(9,1)),.9,m,3)
save('weave',shoot([M],L,PX,OUT+'/_w'))
